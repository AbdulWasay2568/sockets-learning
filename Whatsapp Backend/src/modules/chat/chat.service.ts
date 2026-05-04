import { prisma } from '../../prisma/prisma.client';
import { CreateChatDto, UpdateChatDto, ChatResponse, ChatWithMessagesResponse } from './chat.interface';
import { NotFoundError, ConflictError } from '../../shared/utils/errors.utils';

/**
 * Create a new chat between two users
 */
export const createChat = async (data: CreateChatDto): Promise<ChatResponse> => {
  // Prevent creating chat with same user
  if (data.userAId === data.userBId) {
    throw new ConflictError('Cannot create chat with the same user');
  }

  // Check if chat already exists
  const existingChat = await prisma.chat.findFirst({
    where: {
      OR: [
        { userAId: data.userAId, userBId: data.userBId },
        { userAId: data.userBId, userBId: data.userAId },
      ],
    },
  });

  if (existingChat) {
    throw new ConflictError('Chat already exists between these users');
  }

  // Verify both users exist
  const [userA, userB] = await Promise.all([
    prisma.user.findUnique({ where: { id: data.userAId } }),
    prisma.user.findUnique({ where: { id: data.userBId } }),
  ]);

  if (!userA || !userB) {
    throw new NotFoundError('One or both users not found');
  }

  const chat = await prisma.chat.create({
    data: {
      userAId: data.userAId,
      userBId: data.userBId,
    },
  });

  return formatChatResponse(chat);
};

/**
 * Get all chats for a user
 */
export const getUserChats = async (userId: number): Promise<ChatResponse[]> => {
  const chats = await prisma.chat.findMany({
    where: {
      OR: [{ userAId: userId }, { userBId: userId }],
    },
    include: {
      messages: {
        where: { isDeleted: false },
        orderBy: { createdAt: 'desc' },
        take: 1,
      },
    },
    orderBy: { updatedAt: 'desc' },
  });

  return chats.map((chat: any) => formatChatResponse(chat));
};

/**
 * Get chat by ID with messages
 */
export const getChatById = async (chatId: number, includMessages: boolean = false): Promise<ChatWithMessagesResponse> => {
  const chat = await prisma.chat.findUnique({
    where: { id: chatId },
    include: {
      userA: true,
      userB: true,
      messages: includMessages
        ? {
          where: { isDeleted: false },
          include: { reactions: true },
          orderBy: { createdAt: 'asc' },
        }
        : false,
    },
  });

  if (!chat) {
    throw new NotFoundError(`Chat with id ${chatId} not found`);
  }

  return formatChatResponse(chat);
};

/**
 * Update chat (mainly for updating lastMessageId)
 */
export const updateChat = async (chatId: number, data: UpdateChatDto): Promise<ChatResponse> => {
  const chat = await prisma.chat.findUnique({ where: { id: chatId } });
  if (!chat) {
    throw new NotFoundError(`Chat with id ${chatId} not found`);
  }

  const updated = await prisma.chat.update({
    where: { id: chatId },
    data,
  });

  return formatChatResponse(updated);
};

/**
 * Delete chat (cascade deletes messages and calls)
 */
export const deleteChat = async (chatId: number): Promise<void> => {
  const chat = await prisma.chat.findUnique({ where: { id: chatId } });
  if (!chat) {
    throw new NotFoundError(`Chat with id ${chatId} not found`);
  }

  await prisma.chat.delete({ where: { id: chatId } });
};

/**
 * Format chat response
 */
const formatChatResponse = (chat: any): ChatResponse => {
  return {
    id: chat.id,
    userAId: chat.userAId,
    userBId: chat.userBId,
    lastMessageId: chat.lastMessageId,
    createdAt: chat.createdAt,
    updatedAt: chat.updatedAt,
  };
};
