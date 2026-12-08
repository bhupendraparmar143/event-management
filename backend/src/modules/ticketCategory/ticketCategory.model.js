import mongoose from 'mongoose';

const ticketCategorySchema = new mongoose.Schema(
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
    name: {
      type: String,
      required: [true, 'Ticket category name is required'],
      trim: true,
      minlength: [2, 'Category name must be at least 2 characters'],
      maxlength: [100, 'Category name cannot exceed 100 characters']
    },
    description: {
      type: String,
      trim: true,
      maxlength: [400, 'Description cannot exceed 400 characters'],
      default: ''
    },
    capacity: {
      type: Number,
      required: [true, 'Ticket capacity is required'],
      min: [1, 'Capacity must be at least 1']
    },
    registeredCount: {
      type: Number,
      default: 0,
      min: 0
    },
    registrationStartDate: {
      type: Date,
      required: [true, 'Registration start date is required']
    },
    registrationEndDate: {
      type: Date,
      required: [true, 'Registration end date is required']
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true
  }
);

ticketCategorySchema.index({ eventId: 1, isActive: 1 });
ticketCategorySchema.index({ organizationId: 1, eventId: 1 });

export const TicketCategory = mongoose.model('TicketCategory', ticketCategorySchema);
