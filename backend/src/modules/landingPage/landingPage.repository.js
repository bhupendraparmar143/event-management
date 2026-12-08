import { LandingPage } from './landingPage.model.js';

export const landingPageRepository = {
  findByEventAndOrg(eventId, organizationId) {
    return LandingPage.findOne({ eventId, organizationId }).lean();
  },

  findByEventId(eventId) {
    return LandingPage.findOne({ eventId }).lean();
  },

  upsertByEventAndOrg(eventId, organizationId, payload) {
    return LandingPage.findOneAndUpdate(
      { eventId, organizationId },
      { $set: { ...payload, eventId, organizationId } },
      { new: true, upsert: true, runValidators: true }
    ).lean();
  },

  deleteByEventAndOrg(eventId, organizationId) {
    return LandingPage.deleteOne({ eventId, organizationId });
  }
};
