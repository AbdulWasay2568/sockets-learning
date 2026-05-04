import { Request, Response, NextFunction } from 'express';
import * as chatService from './chat.service';
import { asyncHandler } from '../../shared/utils/asyncHandler.utils';

/**
 * POST /api/chats - Create a new chat
 */
export const createChat = asyncHandler(async (req: Request, res: Response) => {
  const data = req.body;
  const chat = await chatService.createChat(data);
  res.status(201).json({ success: true, data: chat });
});

/**
 * GET /chat/users/:userId/chats - Get all chats for a user
 */
export const getUserChats = asyncHandler(async (req: Request, res: Response) => {
  const userId = parseInt(req.params.userId as string);
  const chats = await chatService.getUserChats(userId);
  res.status(200).json({ success: true, data: chats });
});
/**
 * GET /api/chats/:id - Get chat by ID with messages
 */
export const getChatById = asyncHandler(async (req: Request, res: Response) => {
  const chatId = parseInt(req.params.id as string);
  const includeMessages = req.query.includeMessages === 'true';
  const chat = await chatService.getChatById(chatId, includeMessages);
  res.status(200).json({ success: true, data: chat });
});

/**
 * PUT /api/chats/:id - Update chat
 */
export const updateChat = asyncHandler(async (req: Request, res: Response) => {
  const chatId = parseInt(req.params.id as string);
  const data = req.body;
  const chat = await chatService.updateChat(chatId, data);
  res.status(200).json({ success: true, data: chat });
});

/**
 * DELETE /api/chats/:id - Delete chat
 */
export const deleteChat = asyncHandler(async (req: Request, res: Response) => {
  const chatId = parseInt(req.params.id as string);
  await chatService.deleteChat(chatId);
  res.status(200).json({ success: true, message: 'Chat deleted successfully' });
});
