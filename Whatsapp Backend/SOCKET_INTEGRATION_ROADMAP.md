# Socket.io Integration Roadmap

Complete guide for implementing real-time features in WhatsApp Backend Clone using Socket.io

---

## 📋 Table of Contents
1. [Setup & Initialization](#setup--initialization)
2. [Connection Management](#connection-management)
3. [Real-Time Messaging](#real-time-messaging)
4. [Typing Indicators](#typing-indicators)
5. [Online Status](#online-status)
6. [Call Signaling](#call-signaling)
7. [Event Broadcasting](#event-broadcasting)
8. [Error Handling](#error-handling)

---

## 1. Setup & Initialization

### Step 1: Install Dependencies
```bash
npm install socket.io redis socket.io-redis
```

### Step 2: Create Socket Service
**File:** `src/socket/index.ts`

```typescript
import { Server } from 'socket.io';
import { createServer } from 'http';
import express, { Express } from 'express';
import { handleUserConnection } from './handlers/connection.handler';
import { handleDisconnection } from './handlers/disconnect.handler';

let ioInstance: Server;

export const initSocket = (httpServer: any): Server => {
  const io = new Server(httpServer, {
    cors: {
      origin: process.env.FRONTEND_URL || '*',
      methods: ['GET', 'POST'],
      credentials: true,
    },
    transports: ['websocket', 'polling'],
  });

  io.on('connection', async (socket) => {
    console.log(`✅ User connected: ${socket.id}`);
    
    try {
      await handleUserConnection(socket, io);
    } catch (error) {
      console.error('Connection error:', error);
      socket.emit('error', { message: 'Connection failed' });
    }
  });

  io.on('disconnect', async (socket) => {
    console.log(`❌ User disconnected: ${socket.id}`);
    await handleDisconnection(socket);
  });

  ioInstance = io;
  return io;
};

export const getIOInstance = (): Server => {
  if (!ioInstance) {
    throw new Error('Socket.io not initialized');
  }
  return ioInstance;
};
```

### Step 3: Update Main Server File
**File:** `src/index.ts`

```typescript
import { createServer } from 'http';
import { initSocket } from './socket';

const app: Express = express();
const httpServer = createServer(app);

// Initialize Socket.io
const io = initSocket(httpServer);
console.log('✅ Socket.io initialized');

// ... rest of your Express config ...

httpServer.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📡 Socket.io listening`);
});

export default app;
```

---

## 2. Connection Management

### Step 1: Create Connection Handler
**File:** `src/socket/handlers/connection.handler.ts`

```typescript
import { Socket } from 'socket.io';
import prismaClient from '../../prisma/prisma.client';
import { updateUserOnlineStatus } from '../../api/services/user.service';

export const handleUserConnection = async (socket: Socket, io: any) => {
  const userId = socket.handshake.auth.userId;
  const token = socket.handshake.auth.token;

  // Validate authentication
  if (!userId || !token) {
    socket.emit('error', { message: 'Authentication required' });
    socket.disconnect();
    return;
  }

  // Store user info in socket
  socket.data.userId = userId;
  socket.data.token = token;

  // Join user-specific room
  socket.join(`user:${userId}`);

  // Update user online status in database
  await updateUserOnlineStatus(Number(userId), true);

  // Notify friends user is online
  const user = await prismaClient.user.findUnique({
    where: { id: Number(userId) },
    include: { chats: true },
  });

  if (user?.chats) {
    user.chats.forEach((chat) => {
      const otherUserId = chat.userAId === Number(userId) ? chat.userBId : chat.userAId;
      io.to(`user:${otherUserId}`).emit('user:online', {
        userId: Number(userId),
        isOnline: true,
        timestamp: new Date(),
      });
    });
  }

  console.log(`✅ User ${userId} authenticated and online`);
};
```

### Step 2: Create Disconnect Handler
**File:** `src/socket/handlers/disconnect.handler.ts`

```typescript
import { Socket } from 'socket.io';
import prismaClient from '../../prisma/prisma.client';
import { updateUserOnlineStatus } from '../../api/services/user.service';
import { getIOInstance } from '../index';

export const handleDisconnection = async (socket: Socket) => {
  const userId = socket.data.userId;

  if (!userId) return;

  // Update user offline status
  await updateUserOnlineStatus(Number(userId), false);

  // Notify friends user is offline
  const user = await prismaClient.user.findUnique({
    where: { id: Number(userId) },
    include: { chats: true },
  });

  const io = getIOInstance();

  if (user?.chats) {
    user.chats.forEach((chat) => {
      const otherUserId = chat.userAId === Number(userId) ? chat.userBId : chat.userAId;
      io.to(`user:${otherUserId}`).emit('user:offline', {
        userId: Number(userId),
        isOnline: false,
        timestamp: new Date(),
      });
    });
  }

  console.log(`❌ User ${userId} disconnected`);
};
```

---

## 3. Real-Time Messaging

### Step 1: Create Message Handler
**File:** `src/socket/handlers/message.handler.ts`

```typescript
import { Socket } from 'socket.io';
import prismaClient from '../../prisma/prisma.client';
import * as messageService from '../../api/services/message.service';

export const handleMessageEvents = (socket: Socket, io: any) => {
  // Send message in real-time
  socket.on('message:send', async (data: { chatId: number; content: string; fileUrl?: string }) => {
    try {
      const userId = socket.data.userId;

      // Save message to database
      const message = await messageService.createMessage({
        chatId: data.chatId,
        senderId: Number(userId),
        content: data.content,
        fileUrl: data.fileUrl,
      });

      // Get chat participants
      const chat = await prismaClient.chat.findUnique({
        where: { id: data.chatId },
      });

      if (!chat) {
        socket.emit('error', { message: 'Chat not found' });
        return;
      }

      const recipientId = chat.userAId === Number(userId) ? chat.userBId : chat.userAId;

      // Broadcast to both users
      io.to(`chat:${data.chatId}`).emit('message:received', {
        id: message.id,
        chatId: message.chatId,
        senderId: message.senderId,
        content: message.content,
        fileUrl: message.fileUrl,
        status: 'sent',
        createdAt: message.createdAt,
      });

      console.log(`📨 Message sent in chat ${data.chatId}`);
    } catch (error) {
      console.error('Message error:', error);
      socket.emit('error', { message: 'Failed to send message' });
    }
  });

  // Update message status to delivered
  socket.on('message:delivered', async (data: { messageId: number; chatId: number }) => {
    try {
      await messageService.markAsDelivered(data.messageId);

      const chat = await prismaClient.chat.findUnique({
        where: { id: data.chatId },
      });

      io.to(`chat:${data.chatId}`).emit('message:status', {
        messageId: data.messageId,
        status: 'delivered',
        timestamp: new Date(),
      });

      console.log(`✅ Message ${data.messageId} delivered`);
    } catch (error) {
      console.error('Delivery error:', error);
      socket.emit('error', { message: 'Failed to update delivery status' });
    }
  });

  // Mark message as read
  socket.on('message:read', async (data: { messageId: number; chatId: number }) => {
    try {
      await messageService.markAsRead(data.messageId);

      io.to(`chat:${data.chatId}`).emit('message:status', {
        messageId: data.messageId,
        status: 'read',
        timestamp: new Date(),
      });

      console.log(`👁️ Message ${data.messageId} read`);
    } catch (error) {
      console.error('Read error:', error);
    }
  });
};
```

### Step 2: Connect Message Handler to Socket
**File:** `src/socket/handlers/connection.handler.ts` (Update)

```typescript
import { handleMessageEvents } from './message.handler';

export const handleUserConnection = async (socket: Socket, io: any) => {
  const userId = socket.handshake.auth.userId;
  const token = socket.handshake.auth.token;

  if (!userId || !token) {
    socket.emit('error', { message: 'Authentication required' });
    socket.disconnect();
    return;
  }

  socket.data.userId = userId;
  socket.data.token = token;
  socket.join(`user:${userId}`);

  // Attach event handlers
  handleMessageEvents(socket, io);
  handleTypingEvents(socket, io);
  handleCallEvents(socket, io);

  // ... rest of connection logic ...
};
```

---

## 4. Typing Indicators

### Step 1: Create Typing Handler
**File:** `src/socket/handlers/typing.handler.ts`

```typescript
import { Socket } from 'socket.io';

export const handleTypingEvents = (socket: Socket, io: any) => {
  // User starts typing
  socket.on('typing:start', (data: { chatId: number; userId: number }) => {
    try {
      io.to(`chat:${data.chatId}`).emit('typing:active', {
        userId: data.userId,
        isTyping: true,
      });

      console.log(`⌨️ User ${data.userId} typing in chat ${data.chatId}`);
    } catch (error) {
      console.error('Typing error:', error);
    }
  });

  // User stops typing
  socket.on('typing:stop', (data: { chatId: number; userId: number }) => {
    try {
      io.to(`chat:${data.chatId}`).emit('typing:active', {
        userId: data.userId,
        isTyping: false,
      });

      console.log(`⌨️ User ${data.userId} stopped typing in chat ${data.chatId}`);
    } catch (error) {
      console.error('Typing error:', error);
    }
  });
};
```

---

## 5. Online Status

### Step 1: Join Chat Room on Opening
**File:** `src/socket/handlers/connection.handler.ts` (Update)

```typescript
// After initial connection setup
socket.on('chat:open', (data: { chatId: number }) => {
  socket.join(`chat:${data.chatId}`);
  console.log(`📖 User ${socket.data.userId} opened chat ${data.chatId}`);
});

socket.on('chat:close', (data: { chatId: number }) => {
  socket.leave(`chat:${data.chatId}`);
  console.log(`📕 User ${socket.data.userId} closed chat ${data.chatId}`);
});
```

---

## 6. Call Signaling

### Step 1: Create Call Handler
**File:** `src/socket/handlers/call.handler.ts`

```typescript
import { Socket } from 'socket.io';
import * as callService from '../../api/services/call.service';

export const handleCallEvents = (socket: Socket, io: any) => {
  // Initiate call
  socket.on('call:initiate', async (data: { recipientId: number; chatId: number }) => {
    try {
      const callerId = socket.data.userId;

      // Create call record
      const call = await callService.createCall({
        initiatorId: Number(callerId),
        participantId: data.recipientId,
        chatId: data.chatId,
      });

      // Send call invitation to recipient
      io.to(`user:${data.recipientId}`).emit('call:incoming', {
        callId: call.id,
        callerId: Number(callerId),
        callerName: 'User', // Fetch from DB
        timestamp: new Date(),
      });

      console.log(`📞 Call initiated from ${callerId} to ${data.recipientId}`);
    } catch (error) {
      console.error('Call initiation error:', error);
      socket.emit('error', { message: 'Failed to initiate call' });
    }
  });

  // Accept call
  socket.on('call:accept', async (data: { callId: number }) => {
    try {
      await callService.acceptCall(data.callId);

      // Notify both parties
      io.emit('call:accepted', {
        callId: data.callId,
        timestamp: new Date(),
      });

      console.log(`✅ Call ${data.callId} accepted`);
    } catch (error) {
      console.error('Call accept error:', error);
    }
  });

  // Reject call
  socket.on('call:reject', async (data: { callId: number }) => {
    try {
      await callService.rejectCall(data.callId);

      io.emit('call:rejected', {
        callId: data.callId,
        timestamp: new Date(),
      });

      console.log(`❌ Call ${data.callId} rejected`);
    } catch (error) {
      console.error('Call reject error:', error);
    }
  });

  // End call
  socket.on('call:end', async (data: { callId: number }) => {
    try {
      await callService.endCall(data.callId);

      io.emit('call:ended', {
        callId: data.callId,
        timestamp: new Date(),
      });

      console.log(`📴 Call ${data.callId} ended`);
    } catch (error) {
      console.error('Call end error:', error);
    }
  });

  // WebRTC signaling
  socket.on('webrtc:offer', (data: { recipientId: number; offer: any }) => {
    io.to(`user:${data.recipientId}`).emit('webrtc:offer', {
      senderId: socket.data.userId,
      offer: data.offer,
    });
  });

  socket.on('webrtc:answer', (data: { recipientId: number; answer: any }) => {
    io.to(`user:${data.recipientId}`).emit('webrtc:answer', {
      senderId: socket.data.userId,
      answer: data.answer,
    });
  });

  socket.on('webrtc:ice', (data: { recipientId: number; candidate: any }) => {
    io.to(`user:${data.recipientId}`).emit('webrtc:ice', {
      senderId: socket.data.userId,
      candidate: data.candidate,
    });
  });
};
```

---

## 7. Event Broadcasting

### Step 1: Broadcast User Status
**File:** `src/socket/handlers/broadcast.handler.ts`

```typescript
import { Socket } from 'socket.io';

export const broadcastUserStatus = (io: any, userId: number, isOnline: boolean) => {
  io.emit('user:statusChanged', {
    userId,
    isOnline,
    timestamp: new Date(),
  });
};

export const broadcastMessageReaction = (io: any, chatId: number, messageId: number, emoji: string) => {
  io.to(`chat:${chatId}`).emit('message:reaction', {
    messageId,
    emoji,
    timestamp: new Date(),
  });
};

export const broadcastChatUpdate = (io: any, chatId: number, lastMessage: string) => {
  io.to(`chat:${chatId}`).emit('chat:updated', {
    chatId,
    lastMessage,
    timestamp: new Date(),
  });
};
```

---

## 8. Error Handling

### Step 1: Centralized Socket Error Handler
**File:** `src/socket/middleware/error.middleware.ts`

```typescript
import { Socket } from 'socket.io';

export const errorHandler = (socket: Socket) => {
  socket.on('error', (error) => {
    console.error(`Socket error [${socket.id}]:`, error);

    socket.emit('error:response', {
      message: 'An error occurred',
      timestamp: new Date(),
    });
  });
};
```

### Step 2: Authentication Middleware
**File:** `src/socket/middleware/auth.middleware.ts`

```typescript
import { Socket } from 'socket.io';
import jwt from 'jsonwebtoken';

export const authMiddleware = (socket: Socket, next: any) => {
  const token = socket.handshake.auth.token;
  const userId = socket.handshake.auth.userId;

  if (!token || !userId) {
    return next(new Error('Authentication error'));
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET!);
    socket.data.user = decoded;
    next();
  } catch (error) {
    next(new Error('Invalid token'));
  }
};
```

### Step 3: Apply Middleware
**File:** `src/socket/index.ts` (Update)

```typescript
import { authMiddleware } from './middleware/auth.middleware';
import { errorHandler } from './middleware/error.middleware';

export const initSocket = (httpServer: any): Server => {
  const io = new Server(httpServer, {
    // ... config ...
  });

  // Apply authentication middleware
  io.use(authMiddleware);

  io.on('connection', async (socket) => {
    console.log(`✅ User connected: ${socket.id}`);
    errorHandler(socket);

    try {
      await handleUserConnection(socket, io);
    } catch (error) {
      console.error('Connection error:', error);
      socket.emit('error', { message: 'Connection failed' });
    }
  });

  return io;
};
```

---

## 📱 Frontend Integration Example

```typescript
// Frontend: Initialize socket connection
import io from 'socket.io-client';

const socket = io('http://localhost:3000', {
  auth: {
    userId: currentUser.id,
    token: authToken,
  },
  transports: ['websocket', 'polling'],
});

// Listen for incoming messages
socket.on('message:received', (message) => {
  console.log('New message:', message);
  addMessageToChat(message);
});

// Send message
const sendMessage = (chatId: number, content: string) => {
  socket.emit('message:send', {
    chatId,
    content,
  });
};

// Handle typing indicator
socket.on('typing:active', ({ userId, isTyping }) => {
  updateTypingIndicator(userId, isTyping);
});

// Emit typing
const startTyping = (chatId: number) => {
  socket.emit('typing:start', {
    chatId,
    userId: currentUser.id,
  });
};
```

---

## 🎯 Implementation Checklist

- [ ] Install Socket.io dependencies
- [ ] Create socket folder structure
- [ ] Implement connection handler
- [ ] Implement disconnect handler
- [ ] Add message handlers
- [ ] Add typing indicators
- [ ] Add online status
- [ ] Add call signaling
- [ ] Add WebRTC support
- [ ] Implement error handling
- [ ] Add authentication middleware
- [ ] Test with frontend
- [ ] Deploy with proper CORS config

---

## 📚 Key Events Summary

| Event | Direction | Purpose |
|-------|-----------|---------|
| `connection` | Server → Client | User connects |
| `disconnect` | Server → Client | User disconnects |
| `message:send` | Client → Server | Send message |
| `message:received` | Server → Client | Receive message |
| `typing:start` | Client → Server | User typing |
| `typing:active` | Server → Client | Show typing status |
| `user:online` | Server → Client | User comes online |
| `user:offline` | Server → Client | User goes offline |
| `call:initiate` | Client → Server | Start call |
| `call:incoming` | Server → Client | Incoming call |
| `webrtc:offer` | Client → Server → Client | WebRTC offer |
| `webrtc:answer` | Client → Server → Client | WebRTC answer |

---

**Happy coding! 🚀**
