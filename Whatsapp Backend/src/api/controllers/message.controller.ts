import { Request, Response, NextFunction } from 'express';
import * as messageService from '../services/message.service';
import { asyncHandler } from '../utils/asyncHandler';

/**
 * POST /api/messages - Create a new message
 */
export const createMessage = asyncHandler(async (req: Request, res: Response) => {
  const data = req.body;
  const message = await messageService.createMessage(data);
  res.status(201).json({ success: true, data: message });
});

/**
 * GET /api/chats/:chatId/messages - Get all messages in a chat
 */
export const getChatMessages = asyncHandler(async (req: Request, res: Response) => {
  const chatId = parseInt(req.params.chatId);
  const skip = parseInt(req.query.skip as string) || 0;
  const take = parseInt(req.query.take as string) || 50;
  const messages = await messageService.getChatMessages(chatId, skip, take);
  res.status(200).json({ success: true, data: messages });
});

/**
 * GET /api/messages/:id - Get message by ID
 */
export const getMessageById = asyncHandler(async (req: Request, res: Response) => {
  const messageId = parseInt(req.params.id);
  const message = await messageService.getMessageById(messageId);
  res.status(200).json({ success: true, data: message });
});

/**
 * PUT /api/messages/:id - Update message
 */
export const updateMessage = asyncHandler(async (req: Request, res: Response) => {
  const messageId = parseInt(req.params.id);
  const data = req.body;
  const message = await messageService.updateMessage(messageId, data);
  res.status(200).json({ success: true, data: message });
});

/**
 * DELETE /api/messages/:id/soft - Soft delete message
 */
export const softDeleteMessage = asyncHandler(async (req: Request, res: Response) => {
  const messageId = parseInt(req.params.id);
  await messageService.softDeleteMessage(messageId);
  res.status(200).json({ success: true, message: 'Message soft deleted successfully' });
});

/**
 * DELETE /api/messages/:id - Hard delete message (permanent)
 */
export const hardDeleteMessage = asyncHandler(async (req: Request, res: Response) => {
  const messageId = parseInt(req.params.id);
  await messageService.hardDeleteMessage(messageId);
  res.status(200).json({ success: true, message: 'Message permanently deleted' });
});

/**
 * PATCH /api/messages/:id/read - Mark message as read
 */
export const markAsRead = asyncHandler(async (req: Request, res: Response) => {
  const messageId = parseInt(req.params.id);
  const message = await messageService.markAsRead(messageId);
  res.status(200).json({ success: true, data: message });
});

/**
 * PATCH /api/messages/:id/delivered - Mark message as delivered
 */
export const markAsDelivered = asyncHandler(async (req: Request, res: Response) => {
  const messageId = parseInt(req.params.id);
  const message = await messageService.markAsDelivered(messageId);
  res.status(200).json({ success: true, data: message });
});
