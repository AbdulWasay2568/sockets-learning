import { z } from "zod";
import { Role } from "../../shared/interfaces/enum.interface";

export const createUserSchema = z.object({
  body: z.object({
    username: z.string().min(2, 'Username must be at least 2 characters').max(30).trim(),
    email: z.string().email({ message: 'Invalid email format' }).trim().toLowerCase(),
    phone: z.string().regex(/^\+?[\d\s-]{7,15}$/, 'Invalid phone format'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    role: z.nativeEnum(Role).optional(),
  }),
});

export const updateUserSchema = z.object({
  params: z.object({
    id: z.string().transform(Number).pipe(z.number().int().positive()),
  }),
  body: z.object({
    username: z.string().min(2, 'Username must be at least 2 characters').max(30).trim().optional(),
    email: z.string().email({ message: 'Invalid email format' }).trim().toLowerCase().optional(),
    phone: z.string().regex(/^\+?[\d\s-]{7,15}$/, 'Invalid phone format').optional(),
    role: z.nativeEnum(Role).optional(),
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
