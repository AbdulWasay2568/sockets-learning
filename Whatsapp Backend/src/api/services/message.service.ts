import { prisma } from '../../prisma/prisma.client';
import { CreateMessageDto, UpdateMessageDto, MessageResponse, MessageWithRepliesResponse } from '../interfaces/message.interface';
import { MessageStatus, MessageType } from '../interfaces/enum.interface';
import { NotFoundError, UnauthorizedError } from '../utils/errors';

export const createMessage = async (data: CreateMessageDto): Promise<MessageResponse> => {
  const chat = await prisma.chat.findUnique({ where: { id: data.chatId } });
  if (!chat) {
    throw new NotFoundError(`Chat with id ${data.chatId} not found`);
  }

  if (chat.userAId !== data.senderId && chat.userBId !== data.senderId) {
    throw new Error('Unauthorized to send message in this chat');
  }

  const sender = await prisma.user.findUnique({ where: { id: data.senderId } });
  if (!sender) {
    throw new UnauthorizedError(`User with id ${data.senderId} not found`);
  }

  // Verify parent message if provided
  if (data.parentMessageId) {
    const parentMessage = await prisma.message.findUnique({
      where: { id: data.parentMessageId },
    });
    if (!parentMessage) {
      throw new NotFoundError(`Parent message with id ${data.parentMessageId} not found`);
    }
  }

  const message = await prisma.message.create({
    data: {
      chatId: data.chatId,
      senderId: data.senderId,
      content: data.content,
      fileUrl: data.fileUrl,
      messageType: data.messageType as MessageType,
      status: MessageStatus.Sent,
      parentMessageId: data.parentMessageId,
    },
    include: {
      reactions: true,
    },
  });

  // Update chat's lastMessage
  await prisma.chat.update({
    where: { id: data.chatId },
    data: { lastMessageId: message.id },
  });

  return formatMessageResponse(message);
};

export const getChatMessages = async (chatId: number, skip: number = 0, take: number = 50): Promise<MessageResponse[]> => {
  // Verify chat exists
  const chat = await prisma.chat.findUnique({ where: { id: chatId } });
  if (!chat) {
    throw new NotFoundError(`Chat with id ${chatId} not found`);
  }

  const messages = await prisma.message.findMany({
    where: { chatId, isDeleted: false },
    include: { reactions: true, replies: true },
    orderBy: { createdAt: 'asc' },
    skip,
    take,
  });

  return messages.map((msg: any) => formatMessageResponse(msg));
};

export const getMessageById = async (messageId: number): Promise<MessageWithRepliesResponse> => {
  const message = await prisma.message.findUnique({
    where: { id: messageId },
    include: {
      reactions: true,
      replies: { where: { isDeleted: false } },
    },
  });

  if (!message) {
    throw new NotFoundError(`Message with id ${messageId} not found`);
  }

  if (message.isDeleted) {
    throw new NotFoundError(`Message with id ${messageId} is deleted`);
  }

  return formatMessageResponse(message);
};

/**
 * Update message (soft update - content/status only)
 */
export const updateMessage = async (messageId: number, data: UpdateMessageDto): Promise<MessageResponse> => {
  const message = await prisma.message.findUnique({
    where: { id: messageId },
    include: { reactions: true },
  });

  if (!message) {
    throw new NotFoundError(`Message with id ${messageId} not found`);
  }

  if (message.isDeleted) {
    throw new NotFoundError(`Cannot update deleted message`);
  }

  const updated = await prisma.message.update({
    where: { id: messageId },
    data: {
      content: data.content ?? message.content,
      status: data.status ?? message.status,
      updatedAt: new Date(),
    },
    include: { reactions: true },
  });

  return formatMessageResponse(updated);
};

/**
 * Soft delete message (set isDeleted to true)
 */
export const softDeleteMessage = async (messageId: number): Promise<void> => {
  const message = await prisma.message.findUnique({ where: { id: messageId } });
  if (!message) {
    throw new NotFoundError(`Message with id ${messageId} not found`);
  }

  if (message.isDeleted) {
    throw new NotFoundError(`Message is already deleted`);
  }

  await prisma.message.update({
    where: { id: messageId },
    data: { isDeleted: true, updatedAt: new Date() },
  });
};

/**
 * Hard delete message (permanent deletion with cascade)
 */
export const hardDeleteMessage = async (messageId: number): Promise<void> => {
  const message = await prisma.message.findUnique({ where: { id: messageId } });
  if (!message) {
    throw new NotFoundError(`Message with id ${messageId} not found`);
  }

  await prisma.message.delete({ where: { id: messageId } });
};

/**
 * Mark message as read
 */
export const markAsRead = async (messageId: number): Promise<MessageResponse> => {
  const message = await prisma.message.findUnique({
    where: { id: messageId },
    include: { reactions: true },
  });

  if (!message) {
    throw new NotFoundError(`Message with id ${messageId} not found`);
  }

  const updated = await prisma.message.update({
    where: { id: messageId },
    data: { status: MessageStatus.Read },
    include: { reactions: true },
  });

  return formatMessageResponse(updated);
};

/**
 * Mark message as delivered
 */
export const markAsDelivered = async (messageId: number): Promise<MessageResponse> => {
  const message = await prisma.message.findUnique({
    where: { id: messageId },
    include: { reactions: true },
  });

  if (!message) {
    throw new NotFoundError(`Message with id ${messageId} not found`);
  }

  const updated = await prisma.message.update({
    where: { id: messageId },
    data: { status: MessageStatus.Delivered },
    include: { reactions: true },
  });

  return formatMessageResponse(updated);
};

/**
 * Format message response
 */
const formatMessageResponse = (message: any): MessageResponse => {
  return {
    id: message.id,
    chatId: message.chatId,
    senderId: message.senderId,
    parentMessageId: message.parentMessageId,
    messageType: message.messageType,
    content: message.content,
    status: message.status,
    fileUrl: message.fileUrl,
    isDeleted: message.isDeleted,
    createdAt: message.createdAt,
    updatedAt: message.updatedAt,
  };
};
