import { z } from 'zod';
import { FONT_FAMILIES, SECTION_TYPES, TEMPLATE_IDS } from './landingPage.model.js';

const hexColorRegex = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/;

const highlightSchema = z.object({
  id: z.string().trim().min(1),
  title: z.string().trim().min(1, 'Highlight title is required').max(120),
  description: z.string().trim().max(300).optional().default('')
});

const sectionSchema = z.object({
  id: z.string().trim().min(1),
  type: z.enum(SECTION_TYPES),
  title: z.string().trim().min(1, 'Section title is required').max(120),
  visible: z.boolean().optional().default(true),
  order: z.coerce.number().int().min(0),
  data: z.record(z.any()).optional().default({})
});

export const updateLandingPageSchema = z.object({
  templateId: z.enum(TEMPLATE_IDS).optional().default('modern_conference'),
  hero: z.object({
    heading: z.string().trim().min(1, 'Hero heading is required').max(180),
    subheading: z.string().trim().max(600).optional().default(''),
    bannerUrl: z.string().trim().optional().default(''),
    ctaText: z.string().trim().min(1, 'CTA text is required').max(50).default('Register Now')
  }),
  highlights: z.array(highlightSchema).max(12).optional().default([]),
  sections: z.array(sectionSchema).max(30).optional().default([]),
  theme: z.object({
    primaryColor: z.string().regex(hexColorRegex, 'Invalid primary hex color'),
    accentColor: z.string().regex(hexColorRegex, 'Invalid accent hex color'),
    backgroundColor: z.string().regex(hexColorRegex, 'Invalid background hex color'),
    surfaceColor: z.string().regex(hexColorRegex, 'Invalid surface hex color'),
    textColor: z.string().regex(hexColorRegex, 'Invalid text hex color'),
    fontFamily: z.enum(FONT_FAMILIES),
    layoutStyle: z.enum(['classic', 'modern', 'minimal']),
    heroStyle: z.enum(['banner', 'centered', 'split']),
    buttonRadius: z.enum(['rounded-lg', 'rounded-full', 'rounded-none'])
  })
});

export const applyTemplateSchema = z.object({
  templateId: z.enum(TEMPLATE_IDS)
});
