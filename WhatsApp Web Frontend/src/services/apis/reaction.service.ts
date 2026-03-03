import { apiClient } from './axios';
import {
    CreateReactionDto,
    ReactionResponse,
    ReactionsGroupedResponse,
} from '../../interfaces/reaction.interface';

/**
 * POST /chat/reactions - Add reaction to a message
 */
export const createReaction = async (data: CreateReactionDto): Promise<ReactionResponse> => {
    const res = await apiClient.post('/chat/reactions', data);
    return res.data.data;
};

/**
 * GET /chat/messages/:messageId/reactions - Get all reactions for a message
 */
export const getMessageReactions = async (messageId: number): Promise<ReactionResponse[]> => {
    const res = await apiClient.get(`/chat/messages/${messageId}/reactions`);
    return res.data.data;
};

/**
 * GET /chat/messages/:messageId/reactions/grouped - Get reactions grouped by emoji
 */
export const getReactionsGrouped = async (messageId: number): Promise<ReactionsGroupedResponse> => {
    const res = await apiClient.get(`/chat/messages/${messageId}/reactions/grouped`);
    return res.data.data;
};

/**
 * DELETE /chat/reactions/:id - Delete reaction by ID
 */
export const deleteReaction = async (reactionId: number): Promise<void> => {
    await apiClient.delete(`/chat/reactions/${reactionId}`);
};

/**
 * DELETE /chat/messages/:messageId/reactions/:userId - Delete reaction by user on message
 */
export const deleteReactionByUser = async (
    messageId: number,
    userId: number
): Promise<void> => {
    await apiClient.delete(`/chat/messages/${messageId}/reactions/${userId}`);
};
