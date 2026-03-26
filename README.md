# 💬 Nexus Chat — Production-Grade Real-Time Chat App

A full-stack, WhatsApp/Instagram-level real-time messaging application built with React, Node.js, Socket.IO, MongoDB, and Redis.

---

## 🚀 Features

- **Real-time messaging** via Socket.IO (no polling, no page refresh)
- **Message status ticks** — ✓ Sent → ✓✓ Delivered → ✓✓ (blue) Read
- **Typing indicators** — animated dots shown live
- **Message requests** — Instagram-style consent system
- **Voice & Video calling** — WebRTC via SimplePeer
- **Group chats** — create groups, add members, admin controls
- **Media sharing** — images, videos, audio, documents via Cloudinary
- **Voice messages** — record & playback with waveform animation
- **Message reactions** — emoji reactions on any message
- **Reply threading** — reply to any message with preview
- **Pin messages** — pin important messages in any chat
- **Message search** — full-text search across all conversations
- **User search & discovery** — find users by name or username
- **Online presence** — real-time online/offline status via Redis
- **Profile settings** — update name, bio, status, privacy settings
- **Chat management** — pin, mute, archive, clear conversations
- **JWT authentication** — secure login/logout with token refresh
- **Email verification** — nodemailer integration
- **Password reset** — email-based secure reset flow
- **Redis pub/sub** — for horizontal Socket.IO scaling
- **Docker** — fully containerized for easy deployment

---

## 🛠 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Redux Toolkit, Tailwind CSS, lucide-react |
| Backend | Node.js, Express.js |
| Real-time | Socket.IO 4 |
| Database | MongoDB (Mongoose) |
| Cache/Presence | Redis (ioredis) |
| Media | Cloudinary |
| Calling | WebRTC (SimplePeer) |
| Auth | JWT + bcryptjs |
| Email | Nodemailer |
| Deploy | Docker + Nginx |

---

## 📦 Project Structure

```
nexus-chat/
├── backend/
│   ├── config/         # DB, Redis, Mailer
│   ├── controllers/    # Auth, Messages
│   ├── middleware/     # Auth guard
│   ├── models/         # User, Message, Conversation, etc.
│   ├── routes/         # All API routes
│   ├── sockets/        # Socket.IO event handlers
│   └── server.js
├── frontend/
│   ├── public/
│   └── src/
│       ├── components/
│       │   ├── auth/
│       │   ├── calls/    # WebRTC CallOverlay
│       │   ├── chat/     # ChatWindow, MessageBubble, Input
│       │   ├── modals/   # NewGroup, UserSearch
│       │   ├── sidebar/  # Sidebar, ConvList, Friends, Requests
│       │   └── ui/       # ProfilePanel, Notifications
│       ├── context/      # Redux store
│       ├── hooks/        # useSocket, useApi
│       └── pages/        # Login, Signup, Chat, ForgotPassword
├── docker-compose.yml
└── README.md
```

---

## ⚙️ Setup & Installation

### 1. Prerequisites
- Node.js 18+
- MongoDB (local or Atlas)
- Redis (local or Upstash)
- Cloudinary account (for media)

### 2. Backend

```bash
cd backend
cp .env.example .env
# Fill in your values in .env
npm install
npm run dev
```

### 3. Frontend

```bash
cd frontend
cp .env.example .env
# Set REACT_APP_API_URL and REACT_APP_SOCKET_URL
npm install
npm start
```

### 4. Docker (Full Stack)

```bash
cp .env.example .env
# Fill in JWT_SECRET, CLIENT_URL etc.
docker-compose up --build
```

App will be at: http://localhost:3000  
API will be at: http://localhost:5000/api

---

## 🔑 Environment Variables

### Backend (.env)
```
PORT=5000
MONGO_URI=mongodb://localhost:27017/nexus-chat
JWT_SECRET=your_jwt_secret
REDIS_URL=redis://localhost:6379
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your@email.com
SMTP_PASS=your_app_password
CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...
CLIENT_URL=http://localhost:3000
```

### Frontend (.env)
```
REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_SOCKET_URL=http://localhost:5000
```

---

## 📡 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/signup | Register |
| POST | /api/auth/login | Login |
| POST | /api/auth/logout | Logout |
| GET | /api/auth/me | Get current user |
| GET | /api/users/search?q= | Search users |
| POST | /api/users/request/:id | Send message request |
| GET | /api/conversations | Get all conversations |
| POST | /api/conversations/dm/:id | Open DM |
| POST | /api/conversations/group | Create group |
| GET | /api/messages/:convId | Get messages |
| POST | /api/messages | Send message |
| PUT | /api/messages/:id | Edit message |
| DELETE | /api/messages/:id | Delete message |
| POST | /api/messages/:id/react | React to message |
| POST | /api/uploads/image | Upload image |
| POST | /api/uploads/audio | Upload voice note |

---

## 🔌 Socket Events

| Event | Direction | Description |
|-------|-----------|-------------|
| message:send | Client → Server | Send a message |
| message:new | Server → Client | Receive a message |
| message:delivered | Server → Client | Delivery receipt |
| message:read | Bidirectional | Read receipt |
| typing:start | Client → Server | Start typing |
| typing:stop | Client → Server | Stop typing |
| user:online | Server → Client | Presence update |
| call:offer | Client → Server | WebRTC offer |
| call:answer | Client → Server | WebRTC answer |
| call:ice-candidate | Bidirectional | ICE candidate |
| call:reject | Client → Server | Reject call |
| call:end | Client → Server | End call |

---

## 🎨 UI Design

- Dark theme with deep navy background
- Animated roaming border on auth screens
- Floating orb background effects
- Plus Jakarta Sans typography
- Lucide React icons throughout
- WhatsApp-style message ticks
- Instagram-style message requests
- Discord-inspired channel layout

---

Made with ❤️ — Nexus Chat
