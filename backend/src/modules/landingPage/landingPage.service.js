import { eventRepository } from '../event/event.repository.js';
import { landingPageRepository } from './landingPage.repository.js';
import { buildDefaultLandingPage } from './landingPage.templates.js';
import { ApiError } from '../../utils/ApiError.js';

export const formatLandingPage = (doc, eventId, organizationId) => ({
  id: doc._id ? doc._id.toString() : null,
  eventId: eventId.toString(),
  organizationId: organizationId.toString(),
  templateId: doc.templateId,
  hero: doc.hero,
  highlights: doc.highlights || [],
  sections: [...(doc.sections || [])].sort((a, b) => a.order - b.order),
  theme: doc.theme,
  createdAt: doc.createdAt || null,
  updatedAt: doc.updatedAt || null
});

export const landingPageService = {
  async getForEvent(organizationId, eventId) {
    const event = await eventRepository.findOneByOrg(eventId, organizationId);
    if (!event) {
      throw new ApiError(404, 'Event not found');
    }

    let landingPage = await landingPageRepository.findByEventAndOrg(eventId, organizationId);
    if (!landingPage) {
      const defaults = buildDefaultLandingPage(event, 'modern_conference');
      landingPage = await landingPageRepository.upsertByEventAndOrg(
        eventId,
        organizationId,
        defaults
      );
    }

    return formatLandingPage(landingPage, eventId, organizationId);
  },

  async saveForEvent(organizationId, eventId, payload) {
    const event = await eventRepository.findOneByOrg(eventId, organizationId);
    if (!event) {
      throw new ApiError(404, 'Event not found');
    }

    const normalizedSections = [...(payload.sections || [])]
      .sort((a, b) => a.order - b.order)
      .map((sec, index) => ({
        ...sec,
        order: index
      }));

    const saved = await landingPageRepository.upsertByEventAndOrg(
      eventId,
      organizationId,
      {
        ...payload,
        sections: normalizedSections
      }
    );

    return formatLandingPage(saved, eventId, organizationId);
  },

  async applyTemplate(organizationId, eventId, templateId) {
    const event = await eventRepository.findOneByOrg(eventId, organizationId);
    if (!event) {
      throw new ApiError(404, 'Event not found');
    }

    const defaults = buildDefaultLandingPage(event, templateId);
    const saved = await landingPageRepository.upsertByEventAndOrg(
      eventId,
      organizationId,
      defaults
    );

    return formatLandingPage(saved, eventId, organizationId);
  }
};
