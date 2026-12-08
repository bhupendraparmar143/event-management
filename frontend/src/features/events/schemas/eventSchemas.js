import { z } from 'zod';

export const EVENT_CATEGORIES = [
  'Technology',
  'Business',
  'Workshop',
  'Conference',
  'Networking',
  'Education',
  'Design',
  'Cultural',
  'Sports',
  'Other'
];

const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;
const phoneRegex = /^[+]?[\d\s()-]{7,20}$/;

export const eventFormSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, 'Event name must be at least 3 characters')
      .max(150, 'Event name cannot exceed 150 characters'),
    category: z.enum(EVENT_CATEGORIES, {
      errorMap: () => ({ message: 'Please select a category' })
    }),
    description: z
      .string()
      .trim()
      .min(10, 'Description must be at least 10 characters')
      .max(5000, 'Description cannot exceed 5000 characters'),
    eventDate: z
      .string()
      .min(1, 'Event date is required')
      .refine((val) => !Number.isNaN(Date.parse(val)), 'Please enter a valid date'),
    startTime: z
      .string()
      .regex(timeRegex, 'Start time must be in HH:MM format'),
    endTime: z
      .string()
      .regex(timeRegex, 'End time must be in HH:MM format'),
    mode: z.enum(['online', 'offline'], {
      errorMap: () => ({ message: 'Please choose online or offline' })
    }),
    venue: z
      .string()
      .trim()
      .min(2, 'Venue or meeting link is required')
      .max(300, 'Venue cannot exceed 300 characters'),
    organizerName: z
      .string()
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
      .string()
      .trim()
      .email('Please enter a valid contact email'),
    contactPhone: z
      .string()
      .trim()
      .regex(phoneRegex, 'Please enter a valid phone number'),
    maxCapacity: z
      .union([z.string(), z.number(), z.null()])
      .optional()
      .transform((val) => {
        if (val === '' || val === null || val === undefined) return '';
        return String(val);
      })
      .refine(
        (val) => val === '' || (/^\d+$/.test(val) && Number(val) >= 1),
        'Maximum capacity must be a positive whole number'
      ),
    bannerUrl: z.string().trim().optional().default(''),
    logoUrl: z.string().trim().optional().default('')
  })
  .refine((data) => data.endTime > data.startTime, {
    message: 'End time must be after start time',
    path: ['endTime']
  });

export const STEP_FIELDS = [
  ['title', 'category', 'description'],
  ['eventDate', 'startTime', 'endTime', 'mode', 'venue'],
  ['organizerName', 'organizerBio', 'contactEmail', 'contactPhone', 'maxCapacity'],
  ['bannerUrl', 'logoUrl']
];
