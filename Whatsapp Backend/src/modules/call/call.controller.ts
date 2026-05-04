import { Request, Response, NextFunction } from 'express';
import * as callService from './call.service';
import { asyncHandler } from '../../shared/utils/asyncHandler.utils';
/**
 * POST /api/calls - Create a new call
 */
export const createCall = asyncHandler(async (req: Request, res: Response) => {
  const data = req.body;
  const call = await callService.createCall(data);
  res.status(201).json({ success: true, data: call });
});

/**
 * GET /api/calls/:id - Get call by ID
 */
export const getCallById = asyncHandler(async (req: Request, res: Response) => {
  const callId = parseInt(req.params.id as string);
  const call = await callService.getCallById(callId);
  res.status(200).json({ success: true, data: call });
});

/**
 * GET /api/chats/:chatId/calls - Get all calls in a chat
 */
export const getChatCalls = asyncHandler(async (req: Request, res: Response) => {
  const chatId = parseInt(req.params.chatId as string);
  const calls = await callService.getChatCalls(chatId);
  res.status(200).json({ success: true, data: calls });
});

/**
 * GET /api/users/:userId/calls/made - Get all calls made by user
 */
export const getUserCallsMade = asyncHandler(async (req: Request, res: Response) => {
  const userId = parseInt(req.params.userId as string);
  const calls = await callService.getUserCallsMade(userId);
  res.status(200).json({ success: true, data: calls });
});

/**
 * GET /api/users/:userId/calls/received - Get all calls received by user
 */
export const getUserCallsReceived = asyncHandler(async (req: Request, res: Response) => {
  const userId = parseInt(req.params.userId as string);
  const calls = await callService.getUserCallsReceived(userId);
  res.status(200).json({ success: true, data: calls });
});

/**
 * PUT /api/calls/:id - Update call
 */
export const updateCall = asyncHandler(async (req: Request, res: Response) => {
  const callId = parseInt(req.params.id as string);
  const data = req.body;
  const call = await callService.updateCall(callId, data);
  res.status(200).json({ success: true, data: call });
});

/**
 * PATCH /api/calls/:id/accept - Accept a call
 */
export const acceptCall = asyncHandler(async (req: Request, res: Response) => {
  const callId = parseInt(req.params.id as string);
  const call = await callService.acceptCall(callId);
  res.status(200).json({ success: true, data: call });
});

/**
 * PATCH /api/calls/:id/end - End a call
 */
export const endCall = asyncHandler(async (req: Request, res: Response) => {
  const callId = parseInt(req.params.id as string);
  const call = await callService.endCall(callId);
  res.status(200).json({ success: true, data: call });
});

/**
 * PATCH /api/calls/:id/reject - Reject a call
 */
export const rejectCall = asyncHandler(async (req: Request, res: Response) => {
  const callId = parseInt(req.params.id as string);
  const call = await callService.rejectCall(callId);
  res.status(200).json({ success: true, data: call });
});

/**
 * DELETE /api/calls/:id - Delete call
 */
export const deleteCall = asyncHandler(async (req: Request, res: Response) => {
  const callId = parseInt(req.params.id as string);
  await callService.deleteCall(callId);
  res.status(200).json({ success: true, message: 'Call deleted successfully' });
});
