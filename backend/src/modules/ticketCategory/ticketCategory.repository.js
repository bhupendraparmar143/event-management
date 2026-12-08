import { TicketCategory } from './ticketCategory.model.js';

export const ticketCategoryRepository = {
  findManyByEventAndOrg(eventId, organizationId) {
    return TicketCategory.find({ eventId, organizationId }).sort({ createdAt: 1 }).lean();
  },

  findPublicActiveByEvent(eventId) {
    return TicketCategory.find({ eventId, isActive: true }).sort({ createdAt: 1 }).lean();
  },

  findOneByEventAndOrg(ticketId, eventId, organizationId) {
    return TicketCategory.findOne({ _id: ticketId, eventId, organizationId }).lean();
  },

  create(payload) {
    return TicketCategory.create(payload).then((doc) => doc.toObject());
  },

  updateOneByEventAndOrg(ticketId, eventId, organizationId, updates) {
    return TicketCategory.findOneAndUpdate(
      { _id: ticketId, eventId, organizationId },
      { $set: updates },
      { new: true, runValidators: true }
    ).lean();
  },

  deleteOneByEventAndOrg(ticketId, eventId, organizationId) {
    return TicketCategory.findOneAndDelete({ _id: ticketId, eventId, organizationId }).lean();
  },

  deleteByEventAndOrg(eventId, organizationId) {
    return TicketCategory.deleteMany({ eventId, organizationId });
  }
};
