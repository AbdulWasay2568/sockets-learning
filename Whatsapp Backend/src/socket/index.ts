import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { handleMessageEvents } from '../modules/chat/message.handler';

let ioInstance: Server;

export const initSocket = (httpServer: any): Server => {
  const io = new Server(httpServer, {
    cors: {
      origin: process.env.FRONTEND_URL || 'http://localhost:3001',
      methods: ['GET', 'POST'],
      credentials: true,
    },
    transports: ['websocket', 'polling'],
  });

  // 🔐 Socket Authentication Middleware
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token
      || socket.handshake.headers?.authorization?.split(' ')[1];

    if (!token) {
      return next(new Error('Authentication required'));
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET!) as { id: number; email: string };
      socket.data.userId = decoded.id;
      socket.data.email = decoded.email;
      next();
    } catch (err) {
      next(new Error('Invalid or expired token'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`✅ User ${socket.data.userId} connected: ${socket.id}`);

    // Auto-join personal room for direct messaging
    socket.join(`user_${socket.data.userId}`);

    handleMessageEvents(socket, io);

    socket.on('disconnect', () => {
      console.log(`❌ User ${socket.data.userId} disconnected: ${socket.id}`);
    });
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
