import { apiClient } from './axios';
import {
    CreateChatDto,
    UpdateChatDto,
    ChatResponse,
    ChatWithMessagesResponse,
} from '../../interfaces/chat.interface';

/**
 * POST /chat/chats - Create a new chat between two users
 */
export const createChat = async (data: CreateChatDto): Promise<ChatResponse> => {
    const res = await apiClient.post('/chat/chats', data);
    return res.data.data;
};

/**
 * GET /chat/users/:userId/chats - Get all chats for a user
 */
export const getUserChats = async (userId: number): Promise<ChatResponse[]> => {
    const res = await apiClient.get(`/chat/users/${userId}/chats`);
    return res.data.data;
};

/**
 * GET /chat/chats/:id - Get chat by ID with optional messages
 */
export const getChatById = async (
    chatId: number,
    includeMessages: boolean = false
): Promise<ChatWithMessagesResponse> => {
    const res = await apiClient.get(`/chat/chats/${chatId}`, {
        params: { includeMessages: includeMessages ? 'true' : undefined },
    });
    return res.data.data;
};

/**
 * PUT /chat/chats/:id - Update chat
 */
export const updateChat = async (
    chatId: number,
    data: UpdateChatDto
): Promise<ChatResponse> => {
    const res = await apiClient.put(`/chat/chats/${chatId}`, data);
    return res.data.data;
};

/**
 * DELETE /chat/chats/:id - Delete chat
 */
export const deleteChat = async (chatId: number): Promise<void> => {
    await apiClient.delete(`/chat/chats/${chatId}`);
};
