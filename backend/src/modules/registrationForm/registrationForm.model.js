import mongoose from 'mongoose';

export const FORM_FIELD_TYPES = [
  'short_text',
  'long_text',
  'email',
  'phone',
  'number',
  'dropdown',
  'radio',
  'checkbox',
  'date',
  'file'
];

const formFieldSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      trim: true,
      lowercase: true
    },
    label: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120
    },
    type: {
      type: String,
      required: true,
      enum: FORM_FIELD_TYPES
    },
    placeholder: {
      type: String,
      default: '',
      trim: true,
      maxlength: 200
    },
    helpText: {
      type: String,
      default: '',
      trim: true,
      maxlength: 300
    },
    required: {
      type: Boolean,
      default: false
    },
    options: {
      type: [String],
      default: []
    },
    validation: {
      minLength: { type: Number, default: null },
      maxLength: { type: Number, default: null },
      min: { type: Number, default: null },
      max: { type: Number, default: null }
    },
    order: {
      type: Number,
      required: true,
      min: 0
    }
  },
  { _id: false }
);

const registrationFormSchema = new mongoose.Schema(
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
    fields: {
      type: [formFieldSchema],
      default: []
    }
  },
  {
    timestamps: true
  }
);

registrationFormSchema.index({ organizationId: 1, eventId: 1 });

export const RegistrationForm = mongoose.model(
  'RegistrationForm',
  registrationFormSchema
);
