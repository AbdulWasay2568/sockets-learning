import { apiClient } from './axios';
import {
    CreateCallDto,
    UpdateCallDto,
    CallResponse,
} from '../../interfaces/call.interface';

/**
 * POST /chat/calls - Create a new call
 */
export const createCall = async (data: CreateCallDto): Promise<CallResponse> => {
    const res = await apiClient.post('/chat/calls', data);
    return res.data.data;
};

/**
 * GET /chat/calls/:id - Get call by ID
 */
export const getCallById = async (callId: number): Promise<CallResponse> => {
    const res = await apiClient.get(`/chat/calls/${callId}`);
    return res.data.data;
};

/**
 * GET /chat/chats/:chatId/calls - Get all calls in a chat
 */
export const getChatCalls = async (chatId: number): Promise<CallResponse[]> => {
    const res = await apiClient.get(`/chat/chats/${chatId}/calls`);
    return res.data.data;
};

/**
 * GET /chat/users/:userId/calls/made - Get all calls made by user
 */
export const getUserCallsMade = async (userId: number): Promise<CallResponse[]> => {
    const res = await apiClient.get(`/chat/users/${userId}/calls/made`);
    return res.data.data;
};

/**
 * GET /chat/users/:userId/calls/received - Get all calls received by user
 */
export const getUserCallsReceived = async (userId: number): Promise<CallResponse[]> => {
    const res = await apiClient.get(`/chat/users/${userId}/calls/received`);
    return res.data.data;
};

/**
 * PUT /chat/calls/:id - Update call (status, times, duration)
 */
export const updateCall = async (callId: number, data: UpdateCallDto): Promise<CallResponse> => {
    const res = await apiClient.put(`/chat/calls/${callId}`, data);
    return res.data.data;
};

/**
 * PATCH /chat/calls/:id/accept - Accept a call
 */
export const acceptCall = async (callId: number): Promise<CallResponse> => {
    const res = await apiClient.patch(`/chat/calls/${callId}/accept`);
    return res.data.data;
};

/**
 * PATCH /chat/calls/:id/end - End a call
 */
export const endCall = async (callId: number): Promise<CallResponse> => {
    const res = await apiClient.patch(`/chat/calls/${callId}/end`);
    return res.data.data;
};

/**
 * PATCH /chat/calls/:id/reject - Reject a call
 */
export const rejectCall = async (callId: number): Promise<CallResponse> => {
    const res = await apiClient.patch(`/chat/calls/${callId}/reject`);
    return res.data.data;
};

/**
 * DELETE /chat/calls/:id - Delete call
 */
export const deleteCall = async (callId: number): Promise<void> => {
    await apiClient.delete(`/chat/calls/${callId}`);
};
