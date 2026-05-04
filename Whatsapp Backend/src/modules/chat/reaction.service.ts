import { prisma } from '../../prisma/prisma.client';
import { CreateReactionDto, ReactionResponse, ReactionsGroupedResponse } from './reaction.interface';
import { NotFoundError, ConflictError } from '../../shared/utils/errors.utils';

/**
 * Add reaction to a message
 */
export const createReaction = async (data: CreateReactionDto): Promise<ReactionResponse> => {
  // Verify message exists and is not deleted
  const message = await prisma.message.findUnique({ where: { id: data.messageId } });
  if (!message) {
    throw new NotFoundError(`Message with id ${data.messageId} not found`);
  }

  if (message.isDeleted) {
    throw new ConflictError('Cannot add reaction to deleted message');
  }

  // Verify user exists
  const user = await prisma.user.findUnique({ where: { id: data.userId } });
  if (!user) {
    throw new NotFoundError(`User with id ${data.userId} not found`);
  }

  // Check if reaction already exists
  const existingReaction = await prisma.reaction.findUnique({
    where: {
      messageId_userId: {
        messageId: data.messageId,
        userId: data.userId,
      },
    },
  });

  if (existingReaction) {
    throw new ConflictError('User has already reacted to this message');
  }

  const reaction = await prisma.reaction.create({
    data: {
      emoji: data.emoji,
      messageId: data.messageId,
      userId: data.userId,
    },
  });

  return formatReactionResponse(reaction);
};

/**
 * Get all reactions for a message
 */
export const getMessageReactions = async (messageId: number): Promise<ReactionResponse[]> => {
  // Verify message exists
  const message = await prisma.message.findUnique({ where: { id: messageId } });
  if (!message) {
    throw new NotFoundError(`Message with id ${messageId} not found`);
  }

  const reactions = await prisma.reaction.findMany({
    where: { messageId },
    orderBy: { createdAt: 'desc' },
  });

  return reactions.map((r: any) => formatReactionResponse(r));
};

/**
 * Get reactions grouped by emoji
 */
export const getReactionsGrouped = async (messageId: number): Promise<ReactionsGroupedResponse> => {
  // Verify message exists
  const message = await prisma.message.findUnique({ where: { id: messageId } });
  if (!message) {
    throw new NotFoundError(`Message with id ${messageId} not found`);
  }

  const reactions = await prisma.reaction.findMany({
    where: { messageId },
  });

  const grouped: ReactionsGroupedResponse = {};

  reactions.forEach((reaction: any) => {
    if (!grouped[reaction.emoji]) {
      grouped[reaction.emoji] = { count: 0, userIds: [] };
    }
    grouped[reaction.emoji].count++;
    grouped[reaction.emoji].userIds.push(reaction.userId);
  });

  return grouped;
};

/**
 * Delete reaction
 */
export const deleteReaction = async (reactionId: number): Promise<void> => {
  const reaction = await prisma.reaction.findUnique({ where: { id: reactionId } });
  if (!reaction) {
    throw new NotFoundError(`Reaction with id ${reactionId} not found`);
  }

  await prisma.reaction.delete({ where: { id: reactionId } });
};

/**
 * Delete reaction by user on specific message
 */
export const deleteReactionByUser = async (messageId: number, userId: number): Promise<void> => {
  const reaction = await prisma.reaction.findUnique({
    where: {
      messageId_userId: {
        messageId,
        userId,
      },
    },
  });

  if (!reaction) {
    throw new NotFoundError('Reaction not found');
  }

  await prisma.reaction.delete({
    where: {
      messageId_userId: {
        messageId,
        userId,
      },
    },
  });
};

/**
 * Format reaction response
 */
const formatReactionResponse = (reaction: any): ReactionResponse => {
  return {
    id: reaction.id,
    emoji: reaction.emoji,
    messageId: reaction.messageId,
    userId: reaction.userId,
    createdAt: reaction.createdAt,
  };
};
