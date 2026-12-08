import { z } from 'zod';
import { FORM_FIELD_TYPES } from './registrationForm.model.js';

const keyRegex = /^[a-z][a-z0-9_]{1,49}$/;

const optionalNumber = z.preprocess((val) => {
  if (val === '' || val === null || val === undefined) return null;
  const num = Number(val);
  return Number.isNaN(num) ? val : num;
}, z.number().nullable().optional());

const fieldSchema = z
  .object({
    key: z
      .string()
      .trim()
      .toLowerCase()
      .regex(
        keyRegex,
        'Field key must start with a letter and contain only lowercase letters, numbers, and underscores'
      ),
    label: z.string().trim().min(1, 'Field label is required').max(120),
    type: z.enum(FORM_FIELD_TYPES),
    placeholder: z.string().trim().max(200).optional().default(''),
    helpText: z.string().trim().max(300).optional().default(''),
    required: z.boolean().optional().default(false),
    options: z.array(z.string().trim().min(1)).optional().default([]),
    validation: z
      .object({
        minLength: optionalNumber,
        maxLength: optionalNumber,
        min: optionalNumber,
        max: optionalNumber
      })
      .optional()
      .default({}),
    order: z.coerce.number().int().min(0)
  })
  .superRefine((field, ctx) => {
    if (
      (field.type === 'dropdown' || field.type === 'radio') &&
      (!field.options || field.options.length === 0)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `${field.label} requires at least one option`,
        path: ['options']
      });
    }

    if (
      field.validation?.minLength !== null &&
      field.validation?.minLength !== undefined &&
      field.validation?.maxLength !== null &&
      field.validation?.maxLength !== undefined &&
      field.validation.minLength > field.validation.maxLength
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `${field.label}: minLength cannot exceed maxLength`,
        path: ['validation', 'minLength']
      });
    }

    if (
      field.validation?.min !== null &&
      field.validation?.min !== undefined &&
      field.validation?.max !== null &&
      field.validation?.max !== undefined &&
      field.validation.min > field.validation.max
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `${field.label}: min value cannot exceed max value`,
        path: ['validation', 'min']
      });
    }
  });

export const updateRegistrationFormSchema = z
  .object({
    fields: z
      .array(fieldSchema)
      .min(1, 'Registration form must have at least one field')
      .max(50, 'Registration form cannot exceed 50 fields')
  })
  .superRefine((data, ctx) => {
    const seenKeys = new Set();
    data.fields.forEach((field, idx) => {
      if (seenKeys.has(field.key)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Duplicate field key "${field.key}"`,
          path: ['fields', idx, 'key']
        });
      }
      seenKeys.add(field.key);
    });
  });
