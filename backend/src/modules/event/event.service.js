import crypto from 'crypto';
import { eventRepository } from './event.repository.js';
import { landingPageRepository } from '../landingPage/landingPage.repository.js';
import { buildDefaultLandingPage } from '../landingPage/landingPage.templates.js';
import { registrationFormRepository } from '../registrationForm/registrationForm.repository.js';
import { buildDefaultRegistrationFields } from '../registrationForm/registrationForm.service.js';
import { ticketCategoryRepository } from '../ticketCategory/ticketCategory.repository.js';
import { Registration } from '../registration/registration.model.js';
import { ApiError } from '../../utils/ApiError.js';
import {
  uploadImageAsset,
  deleteFromCloudinary
} from '../../config/cloudinary.js';

const toSlug = (text) => {
  const base = text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base || 'event';
};

export const generateUniqueEventSlug = async (title) => {
  const baseSlug = toSlug(title);
  const exact = await eventRepository.findBySlug(baseSlug);
  if (!exact) return baseSlug;

  for (let i = 2; i <= 20; i += 1) {
    const candidate = `${baseSlug}-${i}`;
    const exists = await eventRepository.findBySlug(candidate);
    if (!exists) return candidate;
  }

  return `${baseSlug}-${crypto.randomBytes(3).toString('hex')}`;
};

export const formatEvent = (event) => {
  if (!event) return null;
  return {
    id: event._id.toString(),
    organizationId: event.organizationId.toString(),
    title: event.title,
    slug: event.slug,
    description: event.description,
    category: event.category,
    eventDate: event.eventDate,
    startTime: event.startTime,
    endTime: event.endTime,
    mode: event.mode,
    venue: event.venue,
    organizerDetails: {
      name: event.organizerDetails?.name || '',
      bio: event.organizerDetails?.bio || ''
    },
    contactInfo: {
      email: event.contactInfo?.email || '',
      phone: event.contactInfo?.phone || ''
    },
    bannerUrl: event.banner?.url || '',
    logoUrl: event.logo?.url || '',
    maxCapacity: event.maxCapacity ?? null,
    registeredCount: event.registeredCount || 0,
    status: event.status,
    isRegistrationOpen: Boolean(event.isRegistrationOpen),
    publishedAt: event.publishedAt,
    takedownReason: event.takedownReason || '',
    createdAt: event.createdAt,
    updatedAt: event.updatedAt
  };
};

export const eventService = {
  async createEvent(organizationId, payload, files = {}) {
    const slug = await generateUniqueEventSlug(payload.title);

    let banner = { url: payload.bannerUrl || '', publicId: '' };
    if (files.banner?.[0]) {
      banner = await uploadImageAsset(files.banner[0], 'eventflow/events/banners');
    }

    let logo = { url: payload.logoUrl || '', publicId: '' };
    if (files.logo?.[0]) {
      logo = await uploadImageAsset(files.logo[0], 'eventflow/events/logos');
    }

    const event = await eventRepository.create({
      organizationId,
      title: payload.title,
      slug,
      description: payload.description,
      category: payload.category,
      eventDate: new Date(payload.eventDate),
      startTime: payload.startTime,
      endTime: payload.endTime,
      mode: payload.mode,
      venue: payload.venue,
      organizerDetails: {
        name: payload.organizerName,
        bio: payload.organizerBio || ''
      },
      contactInfo: {
        email: payload.contactEmail,
        phone: payload.contactPhone
      },
      banner,
      logo,
      maxCapacity: payload.maxCapacity ?? null
    });

    return formatEvent(event);
  },

  async listEvents(organizationId, query) {
    const result = await eventRepository.findManyByOrg(organizationId, query);
    return {
      events: result.items.map(formatEvent),
      pagination: result.pagination
    };
  },

  async getEventById(organizationId, eventId) {
    const event = await eventRepository.findOneByOrg(eventId, organizationId);
    if (!event) {
      throw new ApiError(404, 'Event not found');
    }
    return formatEvent(event);
  },

  async updateEvent(organizationId, eventId, payload, files = {}) {
    const existing = await eventRepository.findOneByOrg(eventId, organizationId);
    if (!existing) {
      throw new ApiError(404, 'Event not found');
    }

    const nextStart = payload.startTime ?? existing.startTime;
    const nextEnd = payload.endTime ?? existing.endTime;
    if (nextEnd <= nextStart) {
      throw new ApiError(400, 'Validation failed', [
        { field: 'endTime', message: 'End time must be after start time' }
      ]);
    }

    if (
      payload.maxCapacity !== undefined &&
      payload.maxCapacity !== null &&
      payload.maxCapacity < (existing.registeredCount || 0)
    ) {
      throw new ApiError(400, 'Validation failed', [
        {
          field: 'maxCapacity',
          message: `Maximum capacity cannot be less than current registrations (${existing.registeredCount})`
        }
      ]);
    }

    const updates = {};
    if (payload.title !== undefined) updates.title = payload.title;
    if (payload.description !== undefined) updates.description = payload.description;
    if (payload.category !== undefined) updates.category = payload.category;
    if (payload.eventDate !== undefined) updates.eventDate = new Date(payload.eventDate);
    if (payload.startTime !== undefined) updates.startTime = payload.startTime;
    if (payload.endTime !== undefined) updates.endTime = payload.endTime;
    if (payload.mode !== undefined) updates.mode = payload.mode;
    if (payload.venue !== undefined) updates.venue = payload.venue;
    if (payload.maxCapacity !== undefined) updates.maxCapacity = payload.maxCapacity;

    if (payload.organizerName !== undefined || payload.organizerBio !== undefined) {
      updates.organizerDetails = {
        name: payload.organizerName ?? existing.organizerDetails?.name,
        bio: payload.organizerBio ?? existing.organizerDetails?.bio ?? ''
      };
    }

    if (payload.contactEmail !== undefined || payload.contactPhone !== undefined) {
      updates.contactInfo = {
        email: payload.contactEmail ?? existing.contactInfo?.email,
        phone: payload.contactPhone ?? existing.contactInfo?.phone
      };
    }

    if (files.banner?.[0]) {
      const uploadedBanner = await uploadImageAsset(
        files.banner[0],
        'eventflow/events/banners'
      );
      if (existing.banner?.publicId) {
        await deleteFromCloudinary(existing.banner.publicId).catch(() => null);
      }
      updates.banner = uploadedBanner;
    } else if (payload.bannerUrl !== undefined) {
      updates.banner = { url: payload.bannerUrl, publicId: '' };
    }

    if (files.logo?.[0]) {
      const uploadedLogo = await uploadImageAsset(
        files.logo[0],
        'eventflow/events/logos'
      );
      if (existing.logo?.publicId) {
        await deleteFromCloudinary(existing.logo.publicId).catch(() => null);
      }
      updates.logo = uploadedLogo;
    } else if (payload.logoUrl !== undefined) {
      updates.logo = { url: payload.logoUrl, publicId: '' };
    }

    const updated = await eventRepository.updateOneByOrg(eventId, organizationId, updates);
    return formatEvent(updated);
  },

  async cancelEvent(organizationId, eventId) {
    const existing = await eventRepository.findOneByOrg(eventId, organizationId);
    if (!existing) {
      throw new ApiError(404, 'Event not found');
    }

    if (existing.status === 'cancelled') {
      throw new ApiError(400, 'Event is already cancelled');
    }

    const updated = await eventRepository.updateOneByOrg(eventId, organizationId, {
      status: 'cancelled',
      isRegistrationOpen: false
    });

    return formatEvent(updated);
  },

  async publishEvent(organizationId, eventId) {
    const existing = await eventRepository.findOneByOrg(eventId, organizationId);
    if (!existing) {
      throw new ApiError(404, 'Event not found');
    }

    if (existing.status === 'cancelled' || existing.status === 'taken_down') {
      throw new ApiError(
        400,
        `Cannot publish an event that is ${existing.status.replace('_', ' ')}`
      );
    }

    const tickets = await ticketCategoryRepository.findManyByEventAndOrg(
      eventId,
      organizationId
    );
    if (!tickets.some((t) => t.isActive)) {
      throw new ApiError(
        400,
        'Please create at least one active ticket category before publishing this event.'
      );
    }

    // Ensure LandingPage & RegistrationForm are initialized before going live
    const [lp, form] = await Promise.all([
      landingPageRepository.findByEventAndOrg(eventId, organizationId),
      registrationFormRepository.findByEventAndOrg(eventId, organizationId)
    ]);

    if (!lp) {
      await landingPageRepository.upsertByEventAndOrg(
        eventId,
        organizationId,
        buildDefaultLandingPage(existing, 'modern_conference')
      );
    }
    if (!form) {
      await registrationFormRepository.upsertByEventAndOrg(
        eventId,
        organizationId,
        buildDefaultRegistrationFields()
      );
    }

    const updated = await eventRepository.updateOneByOrg(eventId, organizationId, {
      status: 'published',
      publishedAt: existing.publishedAt || new Date()
    });

    return formatEvent(updated);
  },

  async unpublishEvent(organizationId, eventId) {
    const existing = await eventRepository.findOneByOrg(eventId, organizationId);
    if (!existing) {
      throw new ApiError(404, 'Event not found');
    }

    if (existing.status !== 'published') {
      throw new ApiError(400, 'Only published events can be unpublished');
    }

    const updated = await eventRepository.updateOneByOrg(eventId, organizationId, {
      status: 'draft'
    });

    return formatEvent(updated);
  },

  async setRegistrationStatus(organizationId, eventId, isRegistrationOpen) {
    const existing = await eventRepository.findOneByOrg(eventId, organizationId);
    if (!existing) {
      throw new ApiError(404, 'Event not found');
    }

    if (existing.status === 'cancelled' || existing.status === 'taken_down') {
      throw new ApiError(400, 'Cannot reopen registrations for a cancelled or taken-down event');
    }

    const updated = await eventRepository.updateOneByOrg(eventId, organizationId, {
      isRegistrationOpen
    });

    return formatEvent(updated);
  },

  async deleteEvent(organizationId, eventId) {
    const deleted = await eventRepository.deleteOneByOrg(eventId, organizationId);
    if (!deleted) {
      throw new ApiError(404, 'Event not found');
    }

    if (deleted.banner?.publicId) {
      await deleteFromCloudinary(deleted.banner.publicId).catch(() => null);
    }
    if (deleted.logo?.publicId) {
      await deleteFromCloudinary(deleted.logo.publicId).catch(() => null);
    }

    await Promise.all([
      landingPageRepository.deleteByEventAndOrg(eventId, organizationId),
      registrationFormRepository.deleteByEventAndOrg(eventId, organizationId),
      ticketCategoryRepository.deleteByEventAndOrg(eventId, organizationId),
      Registration.deleteMany({ eventId, organizationId })
    ]);

    return { id: deleted._id.toString() };
  }
};
