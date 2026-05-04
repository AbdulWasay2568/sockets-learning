import { apiClient } from './axios';
import {
    CreateMessageDto,
    UpdateMessageDto,
    MessageResponse,
    MessageWithRepliesResponse,
    PaginatedMessageResponse,
} from '../../interfaces/message.interface';

/**
 * POST /chat/messages - Create a new message
 */
export const createMessage = async (data: CreateMessageDto): Promise<MessageResponse> => {
    const res = await apiClient.post('/chat/messages', data);
    return res.data.data;
};

/**
 * GET /chat/chats/:chatId/messages - Get messages in a chat (paginated)
 */
export const getChatMessages = async (
    chatId: number,
    cursor?: number,
    take: number = 50
): Promise<PaginatedMessageResponse> => {
    const res = await apiClient.get(`/chat/chats/${chatId}/messages`, {
        params: { cursor, take },
    });
    return res.data.data;
};

/**
 * GET /chat/messages/:id - Get message by ID with replies and reactions
 */
export const getMessageById = async (messageId: number): Promise<MessageWithRepliesResponse> => {
    const res = await apiClient.get(`/chat/messages/${messageId}`);
    return res.data.data;
};

/**
 * PUT /chat/messages/:id - Update message (edit content/status)
 */
export const updateMessage = async (
    messageId: number,
    data: UpdateMessageDto
): Promise<MessageResponse> => {
    const res = await apiClient.put(`/chat/messages/${messageId}`, data);
    return res.data.data;
};

/**
 * DELETE /chat/messages/:id/soft - Soft delete message
 */
export const softDeleteMessage = async (messageId: number): Promise<void> => {
    await apiClient.delete(`/chat/messages/${messageId}/soft`);
};

/**
 * DELETE /chat/messages/:id - Hard delete message (permanent)
 */
export const hardDeleteMessage = async (messageId: number): Promise<void> => {
    await apiClient.delete(`/chat/messages/${messageId}`);
};

/**
 * PATCH /chat/messages/:id/read - Mark message as read
 */
export const markAsRead = async (messageId: number): Promise<MessageResponse> => {
    const res = await apiClient.patch(`/chat/messages/${messageId}/read`);
    return res.data.data;
};

/**
 * PATCH /chat/messages/:id/delivered - Mark message as delivered
 */
export const markAsDelivered = async (messageId: number): Promise<MessageResponse> => {
    const res = await apiClient.patch(`/chat/messages/${messageId}/delivered`);
    return res.data.data;
};
