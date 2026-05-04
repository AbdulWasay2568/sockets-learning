import { z } from 'zod';
 
export const createChatSchema = z.object({
  body: z.object({
    userAId: z.number().int().positive('userAId must be a positive integer'),
    userBId: z.number().int().positive('userBId must be a positive integer'),
  }),
});

export const getChatSchema = z.object({
  params: z.object({
    id: z.string().transform(Number).pipe(z.number().int().positive()),
  }),
});

export const deleteChatSchema = z.object({
  params: z.object({
    id: z.string().transform(Number).pipe(z.number().int().positive()),
  }),
});

// ======================== MESSAGE SCHEMAS ========================
export const createMessageSchema = z.object({
  body: z.object({
    chatId: z.number().int().positive('chatId is required'),
    senderId: z.number().int().positive('senderId is required'),
    content: z.string().min(1, 'Content is required for text messages').optional(),
    fileUrl: z.string().url('Invalid file URL').optional(),
    messageType: z.enum(['Text', 'Image', 'Video', 'Audio', 'Document']).default('Text'),
    parentMessageId: z.number().int().positive().optional(),
  }).refine(
    (data) => data.messageType === 'Text' ? !!data.content : true,
    { message: 'Content is required for text messages', path: ['content'] }
  ),
});

export const updateMessageSchema = z.object({
  params: z.object({
    id: z.string().transform(Number).pipe(z.number().int().positive()),
  }),
  body: z.object({
    content: z.string().min(1, 'Content cannot be empty').optional(),
    status: z.enum(['Sent', 'Delivered', 'Read']).optional(),
  }),
});

export const getMessageSchema = z.object({
  params: z.object({
    id: z.string().transform(Number).pipe(z.number().int().positive()),
  }),
});

export const deleteMessageSchema = z.object({
  params: z.object({
    id: z.string().transform(Number).pipe(z.number().int().positive()),
  }),
});

// ======================== REACTION SCHEMAS ========================
export const createReactionSchema = z.object({
  body: z.object({
    messageId: z.number().int().positive('messageId is required'),
    userId: z.number().int().positive('userId is required'),
    emoji: z.string().min(1, 'Emoji is required').max(10, 'Emoji too long'),
  }),
});

export const deleteReactionSchema = z.object({
  params: z.object({
    id: z.string().transform(Number).pipe(z.number().int().positive()),
  }),
});
