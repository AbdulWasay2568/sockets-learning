import { Router } from 'express';
import { validate } from '../middleware/validation.middleware';
import * as chatController from '../controllers/chat.controller';
import * as messageController from '../controllers/message.controller';
import * as reactionController from '../controllers/reaction.controller';
import * as callController from '../controllers/call.controller';
import {
  createChatSchema,
  getChatSchema,
  deleteChatSchema,
  createMessageSchema,
  updateMessageSchema,
  getMessageSchema,
  deleteMessageSchema,
  createReactionSchema,
  deleteReactionSchema,
  createCallSchema,
  updateCallSchema,
  getCallSchema,
  deleteCallSchema,
} from '../validations/schemas';

const router = Router();

// ======================== CHAT ROUTES ========================
/**
 * POST /api/chats - Create a new chat
 */
router.post('/chats', validate(createChatSchema), chatController.createChat);

/**
 * GET /api/users/:userId/chats - Get all chats for a user
 */
router.get('/users/:userId/chats', chatController.getUserChats);

/**
 * GET /api/chats/:id - Get chat by ID with optional messages
 */
router.get('/chats/:id', validate(getChatSchema), chatController.getChatById);

/**
 * PUT /api/chats/:id - Update chat
 */
router.put('/chats/:id', validate(getChatSchema), chatController.updateChat);

/**
 * DELETE /api/chats/:id - Delete chat
 */
router.delete('/chats/:id', validate(deleteChatSchema), chatController.deleteChat);

// ======================== MESSAGE ROUTES ========================
/**
 * POST /api/messages - Create a new message
 */
router.post('/messages', validate(createMessageSchema), messageController.createMessage);

/**
 * GET /api/chats/:chatId/messages - Get all messages in a chat (paginated)
 */
router.get('/chats/:chatId/messages', messageController.getChatMessages);

/**
 * GET /api/messages/:id - Get message by ID with replies and reactions
 */
router.get('/messages/:id', validate(getMessageSchema), messageController.getMessageById);

/**
 * PUT /api/messages/:id - Update message (edit content/status)
 */
router.put('/messages/:id', validate(updateMessageSchema), messageController.updateMessage);

/**
 * DELETE /api/messages/:id/soft - Soft delete message
 */
router.delete('/messages/:id/soft', validate(deleteMessageSchema), messageController.softDeleteMessage);

/**
 * DELETE /api/messages/:id - Hard delete message (permanent)
 */
router.delete('/messages/:id', validate(deleteMessageSchema), messageController.hardDeleteMessage);

/**
 * PATCH /api/messages/:id/read - Mark message as read
 */
router.patch('/messages/:id/read', validate(getMessageSchema), messageController.markAsRead);

/**
 * PATCH /api/messages/:id/delivered - Mark message as delivered
 */
router.patch('/messages/:id/delivered', validate(getMessageSchema), messageController.markAsDelivered);

// ======================== REACTION ROUTES ========================
/**
 * POST /api/reactions - Add reaction to message
 */
router.post('/reactions', validate(createReactionSchema), reactionController.createReaction);

/**
 * GET /api/messages/:messageId/reactions - Get all reactions for message
 */
router.get('/messages/:messageId/reactions', reactionController.getMessageReactions);

/**
 * GET /api/messages/:messageId/reactions/grouped - Get reactions grouped by emoji
 */
router.get('/messages/:messageId/reactions/grouped', reactionController.getReactionsGrouped);

/**
 * DELETE /api/reactions/:id - Delete reaction by ID
 */
router.delete('/reactions/:id', validate(deleteReactionSchema), reactionController.deleteReaction);

/**
 * DELETE /api/messages/:messageId/reactions/:userId - Delete reaction by user on message
 */
router.delete(
  '/messages/:messageId/reactions/:userId',
  reactionController.deleteReactionByUser
);

// ======================== CALL ROUTES ========================
/**
 * POST /api/calls - Create a new call
 */
router.post('/calls', validate(createCallSchema), callController.createCall);

/**
 * GET /api/calls/:id - Get call by ID
 */
router.get('/calls/:id', validate(getCallSchema), callController.getCallById);

/**
 * GET /api/chats/:chatId/calls - Get all calls in a chat
 */
router.get('/chats/:chatId/calls', callController.getChatCalls);

/**
 * GET /api/users/:userId/calls/made - Get all calls made by user
 */
router.get('/users/:userId/calls/made', callController.getUserCallsMade);

/**
 * GET /api/users/:userId/calls/received - Get all calls received by user
 */
router.get('/users/:userId/calls/received', callController.getUserCallsReceived);

/**
 * PUT /api/calls/:id - Update call (status, times, duration)
 */
router.put('/calls/:id', validate(updateCallSchema), callController.updateCall);

/**
 * PATCH /api/calls/:id/accept - Accept a call
 */
router.patch('/calls/:id/accept', validate(getCallSchema), callController.acceptCall);

/**
 * PATCH /api/calls/:id/end - End a call
 */
router.patch('/calls/:id/end', validate(getCallSchema), callController.endCall);

/**
 * PATCH /api/calls/:id/reject - Reject a call
 */
router.patch('/calls/:id/reject', validate(getCallSchema), callController.rejectCall);

/**
 * DELETE /api/calls/:id - Delete call
 */
router.delete('/calls/:id', validate(deleteCallSchema), callController.deleteCall);

export default router;
