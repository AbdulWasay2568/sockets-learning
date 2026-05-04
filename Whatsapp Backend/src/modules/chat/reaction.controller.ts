import { Request, Response, NextFunction } from 'express';
import * as reactionService from './reaction.service';
import { asyncHandler } from '../../shared/utils/asyncHandler.utils';

/**
 * POST /api/reactions - Add reaction to message
 */
export const createReaction = asyncHandler(async (req: Request, res: Response) => {
  const data = req.body;
  const reaction = await reactionService.createReaction(data);
  res.status(201).json({ success: true, data: reaction });
});

/**
 * GET /api/messages/:messageId/reactions - Get all reactions for a message
 */
export const getMessageReactions = asyncHandler(async (req: Request, res: Response) => {
  const messageId = parseInt(req.params.messageId as string);
  const reactions = await reactionService.getMessageReactions(messageId);
  res.status(200).json({ success: true, data: reactions });
});

/**
 * GET /api/messages/:messageId/reactions/grouped - Get reactions grouped by emoji
 */
export const getReactionsGrouped = asyncHandler(async (req: Request, res: Response) => {
  const messageId = parseInt(req.params.messageId as string);
  const grouped = await reactionService.getReactionsGrouped(messageId);
  res.status(200).json({ success: true, data: grouped });
});

/**
 * DELETE /api/reactions/:id - Delete reaction by ID
 */
export const deleteReaction = asyncHandler(async (req: Request, res: Response) => {
  const reactionId = parseInt(req.params.id as string);
  await reactionService.deleteReaction(reactionId);
  res.status(200).json({ success: true, message: 'Reaction deleted successfully' });
});

/**
 * DELETE /api/messages/:messageId/reactions/:userId - Delete reaction by user
 */
export const deleteReactionByUser = asyncHandler(async (req: Request, res: Response) => {
  const messageId = parseInt(req.params.messageId as string);
  const userId = parseInt(req.params.userId as string);
  await reactionService.deleteReactionByUser(messageId, userId);
  res.status(200).json({ success: true, message: 'Reaction deleted successfully' });
});
