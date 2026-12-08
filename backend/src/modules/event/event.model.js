import mongoose from 'mongoose';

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

export const EVENT_MODES = ['online', 'offline'];
export const EVENT_STATUSES = ['draft', 'published', 'cancelled', 'taken_down'];

const eventSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
      index: true
    },
    title: {
      type: String,
      required: [true, 'Event name is required'],
      trim: true,
      minlength: [3, 'Event name must be at least 3 characters'],
      maxlength: [150, 'Event name cannot exceed 150 characters']
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },
    description: {
      type: String,
      required: [true, 'Event description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [5000, 'Description cannot exceed 5000 characters']
    },
    category: {
      type: String,
      required: [true, 'Event category is required'],
      enum: {
        values: EVENT_CATEGORIES,
        message: 'Invalid event category'
      }
    },
    eventDate: {
      type: Date,
      required: [true, 'Event date is required']
    },
    startTime: {
      type: String,
      required: [true, 'Start time is required'],
      trim: true
    },
    endTime: {
      type: String,
      required: [true, 'End time is required'],
      trim: true
    },
    mode: {
      type: String,
      required: [true, 'Event mode (online or offline) is required'],
      enum: {
        values: EVENT_MODES,
        message: 'Mode must be online or offline'
      }
    },
    venue: {
      type: String,
      required: [true, 'Venue or meeting location is required'],
      trim: true,
      maxlength: [300, 'Venue cannot exceed 300 characters']
    },
    organizerDetails: {
      name: {
        type: String,
        required: [true, 'Organizer name is required'],
        trim: true,
        maxlength: [120, 'Organizer name cannot exceed 120 characters']
      },
      bio: {
        type: String,
        trim: true,
        maxlength: [1000, 'Organizer details cannot exceed 1000 characters'],
        default: ''
      }
    },
    contactInfo: {
      email: {
        type: String,
        required: [true, 'Contact email is required'],
        lowercase: true,
        trim: true
      },
      phone: {
        type: String,
        required: [true, 'Contact phone is required'],
        trim: true,
        maxlength: [30, 'Contact phone cannot exceed 30 characters']
      }
    },
    banner: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' }
    },
    logo: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' }
    },
    maxCapacity: {
      type: Number,
      default: null,
      min: [1, 'Maximum capacity must be at least 1']
    },
    registeredCount: {
      type: Number,
      default: 0,
      min: 0
    },
    status: {
      type: String,
      enum: EVENT_STATUSES,
      default: 'draft'
    },
    isRegistrationOpen: {
      type: Boolean,
      default: true
    },
    publishedAt: {
      type: Date,
      default: null
    },
    takedownReason: {
      type: String,
      default: ''
    }
  },
  {
    timestamps: true
  }
);

eventSchema.index({ organizationId: 1, eventDate: -1 });
eventSchema.index({ organizationId: 1, status: 1, eventDate: 1 });
eventSchema.index({ status: 1, eventDate: 1 });

export const Event = mongoose.model('Event', eventSchema);
