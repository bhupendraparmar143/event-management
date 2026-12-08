import { Organization } from './organization.model.js';

export const organizationRepository = {
  findByEmail(email, { includePassword = false } = {}) {
    const query = Organization.findOne({ email: email.toLowerCase().trim() });
    if (includePassword) {
      query.select('+passwordHash');
    }
    return query.lean();
  },

  findById(id) {
    return Organization.findById(id).lean();
  },

  findBySlug(slug) {
    return Organization.findOne({ slug: slug.toLowerCase().trim() }).lean();
  },

  async create(payload) {
    const org = await Organization.create(payload);
    return org.toObject();
  },

  updateById(id, updates) {
    return Organization.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true, runValidators: true }
    ).lean();
  }
};
