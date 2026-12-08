import { z } from 'zod';

export const adminLoginSchema = z.object({
  email: z.string().trim().email('Please provide a valid email address').toLowerCase(),
  password: z.string().min(1, 'Password is required')
});

export const toggleOrgStatusSchema = z.object({
  isActive: z.boolean()
});

export const takedownEventSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(5, 'Please provide a brief reason for taking down this event')
    .max(500)
});
