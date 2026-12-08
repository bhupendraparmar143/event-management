import mongoose from 'mongoose';

const registrationSchema = new mongoose.Schema(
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
      index: true
    },
    ticketCategoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TicketCategory',
      required: true,
      index: true
    },
    ticketCategoryName: {
      type: String,
      required: true,
      trim: true
    },
    registrationCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true
    },
    participantName: {
      type: String,
      required: true,
      trim: true
    },
    participantEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true
    },
    participantPhone: {
      type: String,
      default: '',
      trim: true
    },
    responses: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    },
    attachments: [
      {
        fieldKey: String,
        originalName: String,
        url: String,
        publicId: String
      }
    ],
    status: {
      type: String,
      enum: ['confirmed', 'cancelled'],
      default: 'confirmed'
    },
    submissionKey: {
      type: String,
      default: null
    }
  },
  {
    timestamps: true
  }
);

registrationSchema.index({ organizationId: 1, createdAt: -1 });
registrationSchema.index({ organizationId: 1, eventId: 1, createdAt: -1 });
registrationSchema.index({ eventId: 1, participantEmail: 1, ticketCategoryId: 1 });
registrationSchema.index(
  { eventId: 1, submissionKey: 1 },
  { unique: true, partialFilterExpression: { submissionKey: { $type: 'string' } } }
);

export const Registration = mongoose.model('Registration', registrationSchema);
