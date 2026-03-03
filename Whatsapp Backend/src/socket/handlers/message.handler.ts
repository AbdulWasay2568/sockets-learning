import { Socket, Server } from 'socket.io';
import * as messageService from '../../api/services/message.service';
import { CreateMessageDto } from '../../api/interfaces/message.interface';

export const handleMessageEvents = (socket: Socket, io: Server) => {
  // Join chat rooms
  socket.on('join_chat', (chatId: number) => {
    socket.join(`chat_${chatId}`);
    console.log(`User ${socket.data.userId} joined chat_${chatId}`);
  });

  socket.on('leave_chat', (chatId: number) => {
    socket.leave(`chat_${chatId}`);
  });

  socket.on('send_message', async (data: Omit<CreateMessageDto, 'senderId'>) => {
    try {
      // 🔐 Use authenticated userId, NOT client-supplied senderId
      const message = await messageService.createMessage({
        chatId: data.chatId,
        senderId: socket.data.userId,
        content: data.content,
        fileUrl: data.fileUrl,
        messageType: data.messageType,
        parentMessageId: data.parentMessageId,
      });

      // Broadcast to all participants in the chat room (including sender)
      io.to(`chat_${data.chatId}`).emit('new_message', message);

    } catch (error: any) {
      console.error(`Message error for user ${socket.data.userId}:`, error.message);
      socket.emit('message_error', { error: error.message || 'Failed to send message' });
    }
  });

  // Typing indicators
  socket.on('typing_start', (chatId: number) => {
    socket.to(`chat_${chatId}`).emit('user_typing', { userId: socket.data.userId, chatId });
  });

  socket.on('typing_stop', (chatId: number) => {
    socket.to(`chat_${chatId}`).emit('user_stopped_typing', { userId: socket.data.userId, chatId });
  });

  // Read receipts via socket
  socket.on('mark_read', async (messageId: number) => {
    try {
      const updated = await messageService.markAsRead(messageId);
      socket.to(`chat_${updated.chatId}`).emit('message_read', updated);
    } catch (error: any) {
      socket.emit('message_error', { error: error.message });
    }
  });
};
