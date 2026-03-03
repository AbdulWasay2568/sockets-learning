import { z } from 'zod';

// ======================== AUTH SCHEMAS ========================
export const registerSchema = z.object({
  body: z.object({
    username: z.string().min(2, 'Username must be at least 2 characters').max(30).trim(),
    phone: z.string().regex(/^\+?[\d\s-]{7,15}$/, 'Invalid phone number format'),
    email: z.string().email('Invalid email format').trim().toLowerCase(),
    password: z.string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
      .regex(/[0-9]/, 'Password must contain at least one number'),
  }),
});

export const loginSchema = z.object({
  body: z.object({
    email: z.string().email('Invalid email format').trim().toLowerCase(),
    password: z.string().min(1, 'Password is required'),
  }),
});

// ======================== USER SCHEMAS ========================
export const updateUserSchema = z.object({
  params: z.object({
    id: z.string().transform(Number).pipe(z.number().int().positive()),
  }),
  body: z.object({
    username: z.string().min(2, 'Username must be at least 2 characters').max(30).trim().optional(),
    email: z.string().email({ message: 'Invalid email format' }).trim().toLowerCase().optional(),
    phone: z.string().regex(/^\+?[\d\s-]{7,15}$/, 'Invalid phone format').optional(),
  }),
});

export const getUserByIdSchema = z.object({
  params: z.object({
    id: z.string().transform(Number).pipe(z.number().int().positive()),
  }),
});

export const deleteUserSchema = z.object({
  params: z.object({
    id: z.string().transform(Number).pipe(z.number().int().positive()),
  }),
});

// ======================== CHAT SCHEMAS ========================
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

// ======================== CALL SCHEMAS ========================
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
