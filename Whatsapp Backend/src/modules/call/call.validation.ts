import { z } from 'zod';

export const createCallSchema = z.object({
  body: z.object({
    chatId: z.number().int().positive('chatId is required'),
    callerId: z.number().int().positive('callerId is required'),
    calleeId: z.number().int().positive('calleeId is required'),
    status: z.enum(['Ringing', 'Accepted', 'Rejected', 'Missed', 'Ended']).default('Ringing'),
  }),
});

export const updateCallSchema = z.object({
  params: z.object({
    id: z.string().transform(Number).pipe(z.number().int().positive()),
  }),
  body: z.object({
    status: z.enum(['Ringing', 'Accepted', 'Rejected', 'Missed', 'Ended']).optional(),
    startedAt: z.string().datetime().optional(),
    endedAt: z.string().datetime().optional(),
    duration: z.string().optional(),
  }),
});

export const getCallSchema = z.object({
  params: z.object({
    id: z.string().transform(Number).pipe(z.number().int().positive()),
  }),
});

export const deleteCallSchema = z.object({
  params: z.object({
    id: z.string().transform(Number).pipe(z.number().int().positive()),
  }),
});
