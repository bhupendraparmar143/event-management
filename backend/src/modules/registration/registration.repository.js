import { Registration } from './registration.model.js';
import { TicketCategory } from '../ticketCategory/ticketCategory.model.js';
import { Event } from '../event/event.model.js';

export const registrationRepository = {
  findByCode(registrationCode) {
    return Registration.findOne({
      registrationCode: registrationCode.toUpperCase().trim()
    })
      .populate('eventId', 'title slug eventDate startTime endTime venue mode organizerDetails')
      .lean();
  },

  findDuplicateByEmail(eventId, participantEmail) {
    if (!participantEmail) return null;
    return Registration.findOne({
      eventId,
      participantEmail: participantEmail.toLowerCase().trim(),
      status: 'confirmed'
    }).lean();
  },

  findBySubmissionKey(eventId, submissionKey) {
    if (!submissionKey) return null;
    return Registration.findOne({ eventId, submissionKey }).lean();
  },

  atomicallyReserveTicketSeat(ticketCategoryId, eventId) {
    return TicketCategory.findOneAndUpdate(
      {
        _id: ticketCategoryId,
        eventId,
        isActive: true,
        $expr: { $lt: ['$registeredCount', '$capacity'] }
      },
      { $inc: { registeredCount: 1 } },
      { new: true }
    ).lean();
  },

  releaseTicketSeat(ticketCategoryId) {
    return TicketCategory.updateOne(
      { _id: ticketCategoryId, registeredCount: { $gt: 0 } },
      { $inc: { registeredCount: -1 } }
    );
  },

  atomicallyReserveEventSeat(eventId) {
    return Event.findOneAndUpdate(
      {
        _id: eventId,
        status: 'published',
        isRegistrationOpen: true,
        $or: [
          { maxCapacity: null },
          { maxCapacity: { $exists: false } },
          { $expr: { $lt: ['$registeredCount', '$maxCapacity'] } }
        ]
      },
      { $inc: { registeredCount: 1 } },
      { new: true }
    ).lean();
  },

  releaseEventSeat(eventId) {
    return Event.updateOne(
      { _id: eventId, registeredCount: { $gt: 0 } },
      { $inc: { registeredCount: -1 } }
    );
  },

  async create(payload) {
    const doc = await Registration.create(payload);
    return doc.toObject();
  }
};
