import { z } from 'zod';

const dateString = z
  .string({ required_error: 'Date is required' })
  .refine((val) => !Number.isNaN(Date.parse(val)), 'Please enter a valid date');

export const createTicketCategorySchema = z
  .object({
    name: z
      .string({ required_error: 'Category name is required' })
      .trim()
      .min(2, 'Category name must be at least 2 characters')
      .max(100, 'Category name cannot exceed 100 characters'),
    description: z
      .string()
      .trim()
      .max(400, 'Description cannot exceed 400 characters')
      .optional()
      .default(''),
    capacity: z.coerce
      .number({ required_error: 'Capacity is required' })
      .int('Capacity must be a whole number')
      .min(1, 'Capacity must be at least 1'),
    registrationStartDate: dateString,
    registrationEndDate: dateString,
    isActive: z.boolean().optional().default(true)
  })
  .refine(
    (data) => new Date(data.registrationEndDate) >= new Date(data.registrationStartDate),
    {
      message: 'Registration end date must be on or after start date',
      path: ['registrationEndDate']
    }
  );

export const updateTicketCategorySchema = z
  .object({
    name: z.string().trim().min(2).max(100).optional(),
    description: z.string().trim().max(400).optional(),
    capacity: z.coerce.number().int().min(1).optional(),
    registrationStartDate: dateString.optional(),
    registrationEndDate: dateString.optional(),
    isActive: z.boolean().optional()
  })
  .refine(
    (data) => {
      if (data.registrationStartDate && data.registrationEndDate) {
        return new Date(data.registrationEndDate) >= new Date(data.registrationStartDate);
      }
      return true;
    },
    {
      message: 'Registration end date must be on or after start date',
      path: ['registrationEndDate']
    }
  );
