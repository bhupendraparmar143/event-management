import bcrypt from 'bcryptjs';
import { adminRepository } from './admin.repository.js';
import { Organization } from '../organization/organization.model.js';
import { Event } from '../event/event.model.js';
import { Registration } from '../registration/registration.model.js';
import { signAuthToken } from '../../utils/jwt.js';
import { ApiError } from '../../utils/ApiError.js';

const sanitizeAdmin = (admin) => ({
  id: admin._id.toString(),
  name: admin.name,
  email: admin.email,
  role: admin.role,
  isActive: admin.isActive,
  lastLoginAt: admin.lastLoginAt
});

export const adminService = {
  async login({ email, password }) {
    const admin = await adminRepository.findByEmail(email, { includePassword: true });
    if (!admin) {
      throw new ApiError(401, 'Invalid admin credentials');
    }

    const valid = await bcrypt.compare(password, admin.passwordHash);
    if (!valid) {
      throw new ApiError(401, 'Invalid admin credentials');
    }

    if (!admin.isActive) {
      throw new ApiError(403, 'Admin account is deactivated');
    }

    const updated = await adminRepository.updateLastLogin(admin._id);
    const token = signAuthToken({
      adminId: admin._id.toString(),
      role: 'admin'
    });

    return {
      admin: sanitizeAdmin(updated || admin),
      token
    };
  },

  async getMe(adminId) {
    const admin = await adminRepository.findById(adminId);
    if (!admin) {
      throw new ApiError(404, 'Admin not found');
    }
    return sanitizeAdmin(admin);
  },

  async getOverview() {
    const [
      totalOrganizations,
      activeOrganizations,
      totalEvents,
      publishedEvents,
      takenDownEvents,
      totalRegistrations
    ] = await Promise.all([
      Organization.countDocuments({}),
      Organization.countDocuments({ isActive: true }),
      Event.countDocuments({}),
      Event.countDocuments({ status: 'published' }),
      Event.countDocuments({ status: 'taken_down' }),
      Registration.countDocuments({ status: 'confirmed' })
    ]);

    return {
      totalOrganizations,
      activeOrganizations,
      totalEvents,
      publishedEvents,
      takenDownEvents,
      totalRegistrations
    };
  },

  async listOrganizations(search = '') {
    const filter = {};
    if (search && search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: regex }, { email: regex }, { slug: regex }];
    }

    const [orgs, eventCounts, regCounts] = await Promise.all([
      Organization.find(filter).sort({ createdAt: -1 }).lean(),
      Event.aggregate([{ $group: { _id: '$organizationId', count: { $sum: 1 } } }]),
      Registration.aggregate([
        { $match: { status: 'confirmed' } },
        { $group: { _id: '$organizationId', count: { $sum: 1 } } }
      ])
    ]);

    const evMap = new Map(eventCounts.map((r) => [r._id.toString(), r.count]));
    const regMap = new Map(regCounts.map((r) => [r._id.toString(), r.count]));

    return orgs.map((org) => {
      const id = org._id.toString();
      return {
        id,
        name: org.name,
        slug: org.slug,
        email: org.email,
        phone: org.phone,
        isActive: org.isActive,
        eventsCount: evMap.get(id) || 0,
        registrationsCount: regMap.get(id) || 0,
        createdAt: org.createdAt
      };
    });
  },

  async setOrganizationStatus(organizationId, isActive) {
    const updated = await Organization.findByIdAndUpdate(
      organizationId,
      { $set: { isActive } },
      { new: true }
    ).lean();

    if (!updated) {
      throw new ApiError(404, 'Organization not found');
    }

    return {
      id: updated._id.toString(),
      name: updated.name,
      email: updated.email,
      isActive: updated.isActive
    };
  },

  async listEvents(search = '') {
    const filter = {};
    if (search && search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ title: regex }, { slug: regex }, { category: regex }];
    }

    const events = await Event.find(filter)
      .sort({ createdAt: -1 })
      .populate('organizationId', 'name email isActive')
      .lean();

    return events.map((ev) => ({
      id: ev._id.toString(),
      title: ev.title,
      slug: ev.slug,
      category: ev.category,
      eventDate: ev.eventDate,
      status: ev.status,
      takedownReason: ev.takedownReason || '',
      registeredCount: ev.registeredCount || 0,
      organization: ev.organizationId
        ? {
            id: ev.organizationId._id?.toString(),
            name: ev.organizationId.name,
            email: ev.organizationId.email,
            isActive: ev.organizationId.isActive
          }
        : null
    }));
  },

  async takedownEvent(eventId, reason) {
    const updated = await Event.findByIdAndUpdate(
      eventId,
      {
        $set: {
          status: 'taken_down',
          isRegistrationOpen: false,
          takedownReason: reason
        }
      },
      { new: true }
    ).lean();

    if (!updated) {
      throw new ApiError(404, 'Event not found');
    }

    return {
      id: updated._id.toString(),
      title: updated.title,
      status: updated.status,
      takedownReason: updated.takedownReason
    };
  },

  async restoreEvent(eventId) {
    const existing = await Event.findById(eventId).lean();
    if (!existing) {
      throw new ApiError(404, 'Event not found');
    }
    if (existing.status !== 'taken_down') {
      throw new ApiError(400, 'Only taken-down events can be restored');
    }

    const updated = await Event.findByIdAndUpdate(
      eventId,
      {
        $set: {
          status: 'draft',
          takedownReason: ''
        }
      },
      { new: true }
    ).lean();

    return {
      id: updated._id.toString(),
      title: updated.title,
      status: updated.status
    };
  }
};
