import { z } from 'zod';
import { EVENT_CATEGORIES, EVENT_MODES } from './event.model.js';

const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;
const phoneRegex = /^[+]?[\d\s()-]{7,20}$/;

const optionalPositiveInt = z.preprocess((val) => {
  if (val === '' || val === null || val === undefined) return null;
  const num = Number(val);
  return Number.isNaN(num) ? val : num;
}, z.number().int().positive('Maximum capacity must be a positive integer').nullable().optional());

const baseEventFields = {
  title: z
    .string({ required_error: 'Event name is required' })
    .trim()
    .min(3, 'Event name must be at least 3 characters')
    .max(150, 'Event name cannot exceed 150 characters'),
  description: z
    .string({ required_error: 'Event description is required' })
    .trim()
    .min(10, 'Description must be at least 10 characters')
    .max(5000, 'Description cannot exceed 5000 characters'),
  category: z.enum(EVENT_CATEGORIES, {
    errorMap: () => ({ message: 'Please select a valid event category' })
  }),
  eventDate: z
    .string({ required_error: 'Event date is required' })
    .refine((val) => !Number.isNaN(Date.parse(val)), 'Please enter a valid event date'),
  startTime: z
    .string({ required_error: 'Start time is required' })
    .regex(timeRegex, 'Start time must be in HH:MM format'),
  endTime: z
    .string({ required_error: 'End time is required' })
    .regex(timeRegex, 'End time must be in HH:MM format'),
  mode: z.enum(EVENT_MODES, {
    errorMap: () => ({ message: 'Mode must be online or offline' })
  }),
  venue: z
    .string({ required_error: 'Venue or meeting link is required' })
    .trim()
    .min(2, 'Venue or meeting link must be at least 2 characters')
    .max(300, 'Venue cannot exceed 300 characters'),
  organizerName: z
    .string({ required_error: 'Organizer name is required' })
    .trim()
    .min(2, 'Organizer name must be at least 2 characters')
    .max(120, 'Organizer name cannot exceed 120 characters'),
  organizerBio: z
    .string()
    .trim()
    .max(1000, 'Organizer details cannot exceed 1000 characters')
    .optional()
    .default(''),
  contactEmail: z
    .string({ required_error: 'Contact email is required' })
    .trim()
    .email('Please provide a valid contact email')
    .toLowerCase(),
  contactPhone: z
    .string({ required_error: 'Contact phone is required' })
    .trim()
    .regex(phoneRegex, 'Please provide a valid contact phone number'),
  maxCapacity: optionalPositiveInt,
  bannerUrl: z.string().trim().optional().default(''),
  logoUrl: z.string().trim().optional().default('')
};

export const createEventSchema = z
  .object(baseEventFields)
  .refine((data) => data.endTime > data.startTime, {
    message: 'End time must be after start time',
    path: ['endTime']
  })
  .refine(
    (data) => {
      const inputDate = new Date(data.eventDate);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const normalized = new Date(inputDate);
      normalized.setHours(0, 0, 0, 0);
      return normalized >= today;
    },
    {
      message: 'Event date cannot be in the past',
      path: ['eventDate']
    }
  );

export const updateEventSchema = z
  .object({
    title: baseEventFields.title.optional(),
    description: baseEventFields.description.optional(),
    category: baseEventFields.category.optional(),
    eventDate: baseEventFields.eventDate.optional(),
    startTime: baseEventFields.startTime.optional(),
    endTime: baseEventFields.endTime.optional(),
    mode: baseEventFields.mode.optional(),
    venue: baseEventFields.venue.optional(),
    organizerName: baseEventFields.organizerName.optional(),
    organizerBio: baseEventFields.organizerBio.optional(),
    contactEmail: baseEventFields.contactEmail.optional(),
    contactPhone: baseEventFields.contactPhone.optional(),
    maxCapacity: optionalPositiveInt,
    bannerUrl: z.string().trim().optional(),
    logoUrl: z.string().trim().optional()
  })
  .refine(
    (data) => {
      if (data.startTime && data.endTime) {
        return data.endTime > data.startTime;
      }
      return true;
    },
    {
      message: 'End time must be after start time',
      path: ['endTime']
    }
  );

export const listEventsQuerySchema = z.object({
  status: z.enum(['all', 'draft', 'published', 'cancelled', 'taken_down']).optional().default('all'),
  timeframe: z.enum(['all', 'upcoming', 'past']).optional().default('all'),
  search: z.string().trim().optional().default(''),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(12)
});

export const toggleRegistrationStatusSchema = z.object({
  isRegistrationOpen: z.boolean()
});
