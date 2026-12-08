import { PlatformAdmin } from './admin.model.js';

export const adminRepository = {
  findByEmail(email, { includePassword = false } = {}) {
    const q = PlatformAdmin.findOne({ email: email.toLowerCase().trim() });
    if (includePassword) q.select('+passwordHash');
    return q.lean();
  },

  findById(id) {
    return PlatformAdmin.findById(id).lean();
  },

  updateLastLogin(id) {
    return PlatformAdmin.findByIdAndUpdate(
      id,
      { $set: { lastLoginAt: new Date() } },
      { new: true }
    ).lean();
  }
};
