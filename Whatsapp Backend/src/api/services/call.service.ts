import { prisma } from '../../prisma/prisma.client';
import { CreateCallDto, UpdateCallDto, CallResponse } from '../interfaces/call.interface';
import { CallStatus } from '../interfaces/enum.interface';
import { NotFoundError } from '../utils/errors';

/**
 * Create a new call
 */
export const createCall = async (data: CreateCallDto): Promise<CallResponse> => {
  // Verify chat exists
  const chat = await prisma.chat.findUnique({ where: { id: data.chatId } });
  if (!chat) {
    throw new NotFoundError(`Chat with id ${data.chatId} not found`);
  }

  // Verify caller exists
  const caller = await prisma.user.findUnique({ where: { id: data.callerId } });
  if (!caller) {
    throw new NotFoundError(`Caller with id ${data.callerId} not found`);
  }

  // Verify callee exists
  const callee = await prisma.user.findUnique({ where: { id: data.calleeId } });
  if (!callee) {
    throw new NotFoundError(`Callee with id ${data.calleeId} not found`);
  }

  const call = await prisma.call.create({
    data: {
      chatId: data.chatId,
      callerId: data.callerId,
      calleeId: data.calleeId,
      status: data.status,
    },
  });

  return formatCallResponse(call);
};

/**
 * Get call by ID
 */
export const getCallById = async (callId: number): Promise<CallResponse> => {
  const call = await prisma.call.findUnique({ where: { id: callId } });

  if (!call) {
    throw new NotFoundError(`Call with id ${callId} not found`);
  }

  return formatCallResponse(call);
};

/**
 * Get all calls in a chat
 */
export const getChatCalls = async (chatId: number): Promise<CallResponse[]> => {
  // Verify chat exists
  const chat = await prisma.chat.findUnique({ where: { id: chatId } });
  if (!chat) {
    throw new NotFoundError(`Chat with id ${chatId} not found`);
  }

  const calls = await prisma.call.findMany({
    where: { chatId },
    orderBy: { createdAt: 'desc' },
  });

  return calls.map((call: any) => formatCallResponse(call));
};

/**
 * Get all calls made by a user
 */
export const getUserCallsMade = async (userId: number): Promise<CallResponse[]> => {
  const calls = await prisma.call.findMany({
    where: { callerId: userId },
    orderBy: { createdAt: 'desc' },
  });

  return calls.map((call: any) => formatCallResponse(call));
};

/**
 * Get all calls received by a user
 */
export const getUserCallsReceived = async (userId: number): Promise<CallResponse[]> => {
  const calls = await prisma.call.findMany({
    where: { calleeId: userId },
    orderBy: { createdAt: 'desc' },
  });

  return calls.map((call: any) => formatCallResponse(call));
};

/**
 * Update call (status, times, duration)
 */
export const updateCall = async (callId: number, data: UpdateCallDto): Promise<CallResponse> => {
  const call = await prisma.call.findUnique({ where: { id: callId } });
  if (!call) {
    throw new NotFoundError(`Call with id ${callId} not found`);
  }

  // Calculate duration if endedAt and startedAt are provided
  let duration = data.duration;
  if (data.startedAt && data.endedAt && !duration) {
    const start = new Date(data.startedAt).getTime();
    const end = new Date(data.endedAt).getTime();
    const durationMs = end - start;
    const minutes = Math.floor(durationMs / 60000);
    const seconds = Math.floor((durationMs % 60000) / 1000);
    duration = `${minutes}m ${seconds}s`;
  }

  const updated = await prisma.call.update({
    where: { id: callId },
    data: {
      status: data.status ?? call.status,
      startedAt: data.startedAt ?? call.startedAt,
      endedAt: data.endedAt ?? call.endedAt,
      duration: duration ?? call.duration,
    },
  });

  return formatCallResponse(updated);
};

/**
 * Accept call
 */
export const acceptCall = async (callId: number): Promise<CallResponse> => {
  const call = await prisma.call.findUnique({ where: { id: callId } });
  if (!call) {
    throw new NotFoundError(`Call with id ${callId} not found`);
  }

  const updated = await prisma.call.update({
    where: { id: callId },
    data: {
      status: CallStatus.Accepted,
      startedAt: new Date(),
    },
  });

  return formatCallResponse(updated);
};

/**
 * End call
 */
export const endCall = async (callId: number): Promise<CallResponse> => {
  const call = await prisma.call.findUnique({ where: { id: callId } });
  if (!call) {
    throw new NotFoundError(`Call with id ${callId} not found`);
  }

  const endedAt = new Date();
  let duration: string | null = null;

  // Calculate duration if call was accepted
  if (call.startedAt) {
    const durationMs = endedAt.getTime() - call.startedAt.getTime();
    const minutes = Math.floor(durationMs / 60000);
    const seconds = Math.floor((durationMs % 60000) / 1000);
    duration = `${minutes}m ${seconds}s`;
  }

  const updated = await prisma.call.update({
    where: { id: callId },
    data: {
      status: CallStatus.Ended,
      endedAt,
      duration,
    },
  });

  return formatCallResponse(updated);
};

/**
 * Reject call
 */
export const rejectCall = async (callId: number): Promise<CallResponse> => {
  const call = await prisma.call.findUnique({ where: { id: callId } });
  if (!call) {
    throw new NotFoundError(`Call with id ${callId} not found`);
  }

  const updated = await prisma.call.update({
    where: { id: callId },
    data: {
      status: CallStatus.Rejected,
      endedAt: new Date(),
    },
  });

  return formatCallResponse(updated);
};

/**
 * Delete call
 */
export const deleteCall = async (callId: number): Promise<void> => {
  const call = await prisma.call.findUnique({ where: { id: callId } });
  if (!call) {
    throw new NotFoundError(`Call with id ${callId} not found`);
  }

  await prisma.call.delete({ where: { id: callId } });
};

/**
 * Format call response
 */
const formatCallResponse = (call: any): CallResponse => {
  return {
    id: call.id,
    chatId: call.chatId,
    callerId: call.callerId,
    calleeId: call.calleeId,
    status: call.status,
    startedAt: call.startedAt,
    endedAt: call.endedAt,
    duration: call.duration,
  };
};
