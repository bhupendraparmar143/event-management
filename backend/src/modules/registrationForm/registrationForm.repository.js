import { RegistrationForm } from './registrationForm.model.js';

export const registrationFormRepository = {
  findByEventAndOrg(eventId, organizationId) {
    return RegistrationForm.findOne({ eventId, organizationId }).lean();
  },

  findByEventId(eventId) {
    return RegistrationForm.findOne({ eventId }).lean();
  },

  upsertByEventAndOrg(eventId, organizationId, fields) {
    return RegistrationForm.findOneAndUpdate(
      { eventId, organizationId },
      { $set: { fields, eventId, organizationId } },
      { new: true, upsert: true, runValidators: true }
    ).lean();
  },

  deleteByEventAndOrg(eventId, organizationId) {
    return RegistrationForm.deleteOne({ eventId, organizationId });
  }
};
