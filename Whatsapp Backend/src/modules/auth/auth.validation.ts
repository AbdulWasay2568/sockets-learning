import { z } from "zod";
import { Role } from "../../shared/interfaces/enum.interface";

export const registerSchema = z.object({
  body: z.object({
    username: z.string().min(2, 'Username must be at least 2 characters').max(30).trim(),
    phone: z.string().regex(/^\+?[\d\s-]{7,15}$/, 'Invalid phone number format'),
    email: z.string().email('Invalid email format').trim().toLowerCase(),
    password: z.string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
      .regex(/[0-9]/, 'Password must contain at least one number'),
    role: z.nativeEnum(Role).optional(),
  }),
});

export const loginSchema = z.object({
  body: z.object({
    email: z.string().email('Invalid email format').trim().toLowerCase(),
    password: z.string().min(1, 'Password is required'),
  }),
});
