import { prisma } from '../../prisma/prisma.client';
import { CreateMessageDto, UpdateMessageDto, MessageResponse, MessageWithRepliesResponse, PaginatedMessageResponse } from './message.interface';
import { MessageStatus, MessageType } from '../../shared/interfaces/enum.interface';
import { NotFoundError, UnauthorizedError } from '../../shared/utils/errors.utils';

export const createMessage = async (data: CreateMessageDto): Promise<MessageResponse> => {
  // Use a transaction to ensure atomicity and reduce database round-trips
  return await prisma.$transaction(async (tx) => {
    // 1. Verify chat exists and user is a participant using a single query
    const chat = await tx.chat.findUnique({
      where: { id: data.chatId },
      select: { userAId: true, userBId: true }
    });

    if (!chat) {
      throw new NotFoundError(`Chat with id ${data.chatId} not found`);
    }

    if (chat.userAId !== data.senderId && chat.userBId !== data.senderId) {
      throw new Error('Unauthorized to send message in this chat');
    }

    // 2. Create message and update chat lastMessageId in one atomic operation
    // We nested the update into the message.create or vice versa
    const message = await tx.message.create({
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
        parentMessage: {
          select: {
            content: true,
            sender: { select: { username: true } }
          }
        }
      },
    });

    await tx.chat.update({
      where: { id: data.chatId },
      data: { lastMessageId: message.id },
    });

    return formatMessageResponse(message);
  });
};

export const getChatMessages = async (chatId: number, cursor?: number, take: number = 50): Promise<PaginatedMessageResponse> => {
  // 1. Fetch messages using the new WhatsApp-style structure
  // We removed the 'replies' include (N+1) and added shallow 'parentMessage' for previews
  const messages = await prisma.message.findMany({
    where: { chatId, isDeleted: false },
    include: { 
      reactions: true,
      parentMessage: {
        select: {
          id: true,
          content: true,
          sender: { select: { username: true } }
        }
      }
    },
    orderBy: { createdAt: 'desc' },
    cursor: cursor ? { id: cursor } : undefined,
    skip: cursor ? 1 : 0,
    take,
  });

  // If chat doesn't exist but has no messages, findMany returns empty array. 
  // We avoid the initial 'findUnique' check to save a query.

  const nextCursor = messages.length === take ? messages[messages.length - 1].id : null;

  return {
    messages: messages.map((msg: any) => formatMessageResponse(msg)),
    nextCursor,
  };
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
    parentMessage: message.parentMessage ? {
      content: message.parentMessage.content,
      senderName: message.parentMessage.sender.username
    } : undefined,
    messageType: message.messageType,
    content: message.content,
    status: message.status,
    fileUrl: message.fileUrl,
    isDeleted: message.isDeleted,
    createdAt: message.createdAt,
    updatedAt: message.updatedAt,
    reactions: message.reactions,
  };
};
