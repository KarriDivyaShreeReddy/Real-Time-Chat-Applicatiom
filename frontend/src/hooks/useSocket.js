import { useEffect, useRef, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { io } from 'socket.io-client';
import { appendMessage, updateMessage, deleteMessageAction, updateUser, updateParticipant } from '../context/store';
import { setTyping, setUserOnline, addNotification, updateLastMessage } from '../context/store';
import { addIncomingRequest } from '../context/store';

let socketInstance = null;

export const useSocket = () => {
  const dispatch = useDispatch();
  const { token, user } = useSelector((s) => s.auth);
  const socketRef = useRef(null);
  const voicePeerRef = useRef(null);
  const voiceStreamRef = useRef(null);
  const realTimeVoiceMessages = useRef(new Map()); // conversationId -> messageId

  useEffect(() => {
    if (!token || !user) return;
    if (socketInstance?.connected) { socketRef.current = socketInstance; return; }

    const socket = io(process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000', {
      auth: { token },
      transports: ['websocket'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 10,
    });

    socketInstance = socket;
    socketRef.current = socket;

    socket.on('connect', () => console.log('✅ Socket connected:', socket.id));
    socket.on('disconnect', () => console.log('❌ Socket disconnected'));

    socket.on('message:new', (message) => {
      dispatch(appendMessage({ conversationId: message.conversation, message }));
      dispatch(updateLastMessage({ conversationId: message.conversation, message }));
      if (message.sender._id !== user._id) {
        dispatch(addNotification({ type: 'message', sender: message.sender, text: message.content, conversationId: message.conversation, id: Date.now() }));
      }
    });

    socket.on('message:delivered', ({ messageId, conversationId }) => {
      dispatch(updateMessage({ conversationId, messageId, update: { status: 'delivered' } }));
    });

    socket.on('message:read', ({ userId, conversationId }) => {
      // Mark messages in this conversation as read
    });

    socket.on('typing:start', ({ userId, conversationId }) => {
      dispatch(setTyping({ conversationId, userId, isTyping: true }));
    });

    socket.on('typing:stop', ({ userId, conversationId }) => {
      dispatch(setTyping({ conversationId, userId, isTyping: false }));
    });

    socket.on('message:deleted', ({ conversationId, messageId }) => {
      dispatch(deleteMessageAction({ conversationId, messageId }));
    });

    socket.on('user:updated', ({ user: updatedUser }) => {
      if (updatedUser._id === user._id) dispatch(updateUser(updatedUser));
      dispatch(updateParticipant({ user: updatedUser }));
    });

    socket.on('user:online', ({ userId, isOnline, lastSeen }) => {
      dispatch(setUserOnline({ userId, isOnline, lastSeen }));
    });

    socket.on('voice:offer', async (data) => {
      const { conversationId, content, sender, tempId } = data;
      // Handle incoming voice offer
      const offer = JSON.parse(content);
      const peer = new RTCPeerConnection({
        iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
      });

      peer.ontrack = (event) => {
        // Play incoming audio stream
        const audio = new Audio();
        audio.srcObject = event.streams[0];
        audio.play();
      };

      peer.onicecandidate = (event) => {
        if (event.candidate) {
          socket.emit('voice:answer', {
            conversationId,
            content: JSON.stringify(event.candidate),
            targetUserId: sender._id
          });
        }
      };

      await peer.setRemoteDescription(offer);
      const answer = await peer.createAnswer();
      await peer.setLocalDescription(answer);

      socket.emit('voice:answer', {
        conversationId,
        content: JSON.stringify(answer),
        targetUserId: sender._id
      });

      // Add a temporary real-time voice message to show it's active
      const messageId = `realtime-voice-${conversationId}-${tempId}`;
      realTimeVoiceMessages.current.set(conversationId, messageId);
      const tempMsg = {
        _id: messageId,
        conversation: conversationId,
        sender,
        content: '🎙 Real-time voice',
        type: 'voice',
        isRealTime: true,
        status: 'sent',
        createdAt: new Date().toISOString()
      };
      dispatch(appendMessage({ conversationId, message: tempMsg }));
    });

    socket.on('voice:answer', async (data) => {
      const { content } = data;
      const answer = JSON.parse(content);
      if (voicePeerRef?.current) {
        await voicePeerRef.current.setRemoteDescription(answer);
      }
    });

    socket.on('voice:ice', async (data) => {
      const { content } = data;
      const candidate = JSON.parse(content);
      if (voicePeerRef?.current) {
        await voicePeerRef.current.addIceCandidate(candidate);
      }
    });

    socket.on('voice:stop', (data) => {
      const { conversationId, sender } = data;
      // Handle voice stop - remove real-time voice messages
      const messageId = realTimeVoiceMessages.current.get(conversationId);
      if (messageId) {
        dispatch(deleteMessageAction({ conversationId, messageId }));
        realTimeVoiceMessages.current.delete(conversationId);
      }
      if (voicePeerRef?.current) {
        voicePeerRef.current.close();
        voicePeerRef.current = null;
      }
      if (voiceStreamRef?.current) {
        voiceStreamRef.current.getTracks().forEach(track => track.stop());
        voiceStreamRef.current = null;
      }
    });

    return () => {
      // Keep socket alive across renders
    };
  }, [token, user, dispatch]);

  const joinConversation = useCallback((conversationId) => {
    socketRef.current?.emit('join:conversation', conversationId);
  }, []);

  const leaveConversation = useCallback((conversationId) => {
    socketRef.current?.emit('leave:conversation', conversationId);
  }, []);

  const sendMessage = useCallback((data) => {
    socketRef.current?.emit('message:send', data);
  }, []);

  const startTyping = useCallback((conversationId) => {
    socketRef.current?.emit('typing:start', { conversationId });
  }, []);

  const stopTyping = useCallback((conversationId) => {
    socketRef.current?.emit('typing:stop', { conversationId });
  }, []);

  const markRead = useCallback((conversationId) => {
    socketRef.current?.emit('message:read', { conversationId });
  }, []);

  const sendCallOffer = useCallback((to, offer, callType) => {
    console.log("📞 Sending call offer", { to, offer, callType });
    socketRef.current?.emit('call:offer', { to, offer, callType });
  }, []);

  const sendCallAnswer = useCallback((to, answer) => {
    socketRef.current?.emit('call:answer', { to, answer });
  }, []);

  const sendIceCandidate = useCallback((to, candidate) => {
    socketRef.current?.emit('call:ice-candidate', { to, candidate });
  }, []);

  const rejectCall = useCallback((to) => {
    socketRef.current?.emit('call:reject', { to });
  }, []);

  const endCall = useCallback((to) => {
    socketRef.current?.emit('call:end', { to });
  }, []);

  const getSocket = useCallback(() => socketRef.current, []);

  return { joinConversation, leaveConversation, sendMessage, startTyping, stopTyping, markRead, sendCallOffer, sendCallAnswer, sendIceCandidate, rejectCall, endCall, getSocket, voicePeerRef, voiceStreamRef };
};

export default useSocket;
