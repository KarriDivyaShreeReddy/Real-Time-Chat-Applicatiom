const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Message = require("../models/Message");
const Conversation = require("../models/Conversation");
const { getRedis } = require("../config/redis");

let io;
const userSockets = new Map(); // userId -> Set of socketIds

const initSocket = (server) => {
  io = new Server(server, {
    cors: { origin: process.env.CLIENT_URL, credentials: true },
    pingTimeout: 60000,
  });

  // Auth middleware
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) return next(new Error("Authentication error"));
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.id;
      socket.user = await User.findById(decoded.id).select("-password");
      next();
    } catch (err) {
      next(new Error("Authentication error"));
    }
  });

  io.on("connection", (socket) => {
    const userId = socket.userId.toString();
    console.log(`🔌 User connected: ${userId}`);

    // Track socket
    if (!userSockets.has(userId)) userSockets.set(userId, new Set());
    userSockets.get(userId).add(socket.id);

    // Set online in Redis
    const redis = getRedis();
    if (redis) redis.set(`online:${userId}`, "1", "EX", 300);

    // Update DB
    User.findByIdAndUpdate(userId, {
      isOnline: true,
      lastSeen: new Date(),
    }).exec();

    // Broadcast online status
    socket.broadcast.emit("user:online", { userId, isOnline: true });

    // Join own room
    socket.join(userId);

    // Join conversation rooms
    socket.on("join:conversation", (conversationId) => {
      socket.join(`conv:${conversationId}`);
    });

    // Leave conversation room
    socket.on("leave:conversation", (conversationId) => {
      socket.leave(`conv:${conversationId}`);
    });

    // Send message
    socket.on("message:send", async (data) => {
      try {
        const {
          conversationId,
          content,
          type,
          mediaUrl,
          mediaMetadata,
          replyTo,
          tempId,
        } = data;
        const conv = await Conversation.findOne({
          _id: conversationId,
          participants: userId,
        });
        if (!conv) return;
        const message = await Message.create({
          conversation: conversationId,
          sender: userId,
          content,
          type: type || "text",
          mediaUrl: mediaUrl || "",
          mediaMetadata: mediaMetadata || {},
          replyTo: replyTo || null,
        });
        await Conversation.findByIdAndUpdate(conversationId, {
          lastMessage: message._id,
          lastActivity: new Date(),
        });
        const populated = await Message.findById(message._id)
          .populate("sender", "username fullName profilePicture")
          .populate("replyTo", "content sender")
          .lean();
        // Send to all in conversation room
        io.to(`conv:${conversationId}`).emit("message:new", {
          ...populated,
          tempId,
        });
        // Mark delivered for online recipients
        conv.participants.forEach(async (pid) => {
          const pidStr = pid.toString();
          if (pidStr !== userId && userSockets.has(pidStr)) {
            await Message.findByIdAndUpdate(message._id, {
              $addToSet: { deliveredTo: pidStr },
              status: "delivered",
            });
            io.to(`conv:${conversationId}`).emit("message:delivered", {
              messageId: message._id,
              conversationId,
            });
          }
        });
      } catch (err) {
        console.error("message:send error", err);
      }
    });

    // Typing
    socket.on("typing:start", ({ conversationId }) => {
      socket
        .to(`conv:${conversationId}`)
        .emit("typing:start", { userId, conversationId });
    });
    socket.on("typing:stop", ({ conversationId }) => {
      socket
        .to(`conv:${conversationId}`)
        .emit("typing:stop", { userId, conversationId });
    });

    // Voice messages
    socket.on("voice:offer", ({ conversationId, content, tempId }) => {
      socket.to(`conv:${conversationId}`).emit("voice:offer", {
        conversationId,
        content,
        sender: socket.user,
        tempId,
      });
    });

    socket.on("voice:answer", ({ conversationId, content, targetUserId }) => {
      io.to(targetUserId).emit("voice:answer", {
        conversationId,
        content,
      });
    });

    socket.on("voice:ice", ({ conversationId, content, tempId }) => {
      socket.to(`conv:${conversationId}`).emit("voice:ice", {
        conversationId,
        content,
        sender: socket.user,
        tempId,
      });
    });

    socket.on("voice:stop", ({ conversationId, tempId }) => {
      socket.to(`conv:${conversationId}`).emit("voice:stop", {
        conversationId,
        sender: socket.user,
        tempId,
      });
    });

    // WebRTC Signaling
    socket.on("call:offer", ({ to, offer, callType }) => {
      const targetSockets = userSockets.get(String(to));

      if (!targetSockets) {
        console.log("❌ User not connected:", to);
        return;
      }

      targetSockets.forEach((socketId) => {
        io.to(socketId).emit("call:incoming", {
          from: userId,
          offer,
          callType,
          caller: socket.user,
        });
      });
      console.log("📞 Call sent from", userId, "to", to);
      console.log("Sending call to:", to);
console.log("Available sockets:", [...userSockets.keys()]);
    });

    function emitToUser(targetUserId, event, payload) {
      const sockets = userSockets.get(String(targetUserId));
      if (!sockets) {
        console.log("❌ Target user not connected:", targetUserId);
        return;
      }
console.log("Connected sockets map:", [...userSockets.keys()]);

      sockets.forEach((sid) => {
        io.to(sid).emit(event, payload);
      });
    }

    // Answer
    socket.on("call:answer", ({ to, answer }) => {
      console.log(`📞 ${userId} answered call for ${to}`);
      emitToUser(to, "call:answered", { from: userId, answer });
    });

    // ICE
    socket.on("call:ice-candidate", ({ to, candidate }) => {
      console.log(`🧊 ICE from ${userId} to ${to}`);
      emitToUser(to, "call:ice-candidate", { from: userId, candidate });
    });

    // Reject
    socket.on("call:reject", ({ to }) => {
      console.log(`❌ ${userId} rejected call to ${to}`);
      emitToUser(to, "call:rejected", { from: userId });
    });

    // End
    socket.on("call:end", ({ to }) => {
      console.log(`✋ ${userId} ended call to ${to}`);
      emitToUser(to, "call:ended", { from: userId });
    });

    // Disconnect
    socket.on("disconnect", async () => {
      userSockets.get(userId)?.delete(socket.id);
      if (!userSockets.get(userId)?.size) {
        userSockets.delete(userId);
        if (redis) redis.del(`online:${userId}`);
        await User.findByIdAndUpdate(userId, {
          isOnline: false,
          lastSeen: new Date(),
        });
        socket.broadcast.emit("user:online", {
          userId,
          isOnline: false,
          lastSeen: new Date(),
        });
      }
    });
  });

  return io;
};

const getIO = () => io;

module.exports = { initSocket, getIO };
