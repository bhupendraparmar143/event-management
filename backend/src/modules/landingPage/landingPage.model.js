import mongoose from 'mongoose';

export const SECTION_TYPES = [
  'about',
  'schedule',
  'speakers',
  'sponsors',
  'venue',
  'faqs',
  'contact'
];

export const TEMPLATE_IDS = [
  'modern_conference',
  'tech_workshop',
  'community_meetup'
];

export const FONT_FAMILIES = [
  'Inter',
  'Poppins',
  'Plus Jakarta Sans',
  'Merriweather',
  'Space Grotesk'
];

const landingSectionSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, trim: true },
    type: { type: String, required: true, enum: SECTION_TYPES },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    visible: { type: Boolean, default: true },
    order: { type: Number, required: true, min: 0 },
    data: { type: mongoose.Schema.Types.Mixed, default: {} }
  },
  { _id: false }
);

const highlightSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, default: '', trim: true, maxlength: 300 }
  },
  { _id: false }
);

const landingPageSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
      index: true
    },
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
      unique: true
    },
    templateId: {
      type: String,
      enum: TEMPLATE_IDS,
      default: 'modern_conference'
    },
    hero: {
      heading: { type: String, required: true, trim: true, maxlength: 180 },
      subheading: { type: String, default: '', trim: true, maxlength: 600 },
      bannerUrl: { type: String, default: '', trim: true },
      ctaText: { type: String, default: 'Register Now', trim: true, maxlength: 50 }
    },
    highlights: {
      type: [highlightSchema],
      default: []
    },
    sections: {
      type: [landingSectionSchema],
      default: []
    },
    theme: {
      primaryColor: { type: String, default: '#4f46e5' },
      accentColor: { type: String, default: '#0ea5e9' },
      backgroundColor: { type: String, default: '#f8fafc' },
      surfaceColor: { type: String, default: '#ffffff' },
      textColor: { type: String, default: '#0f172a' },
      fontFamily: { type: String, enum: FONT_FAMILIES, default: 'Inter' },
      layoutStyle: {
        type: String,
        enum: ['classic', 'modern', 'minimal'],
        default: 'modern'
      },
      heroStyle: {
        type: String,
        enum: ['banner', 'centered', 'split'],
        default: 'banner'
      },
      buttonRadius: {
        type: String,
        enum: ['rounded-lg', 'rounded-full', 'rounded-none'],
        default: 'rounded-lg'
      }
    }
  },
  {
    timestamps: true
  }
);

landingPageSchema.index({ organizationId: 1, eventId: 1 });

export const LandingPage = mongoose.model('LandingPage', landingPageSchema);
