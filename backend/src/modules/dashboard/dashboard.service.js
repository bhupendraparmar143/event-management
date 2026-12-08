import { eventRepository } from '../event/event.repository.js';
import { formatEvent } from '../event/event.service.js';
import { Registration } from '../registration/registration.model.js';

export const dashboardService = {
  async getOverview(organizationId) {
    const [eventStats, totalRegistrations, recentRegistrations] = await Promise.all([
      eventRepository.getOrgStats(organizationId),
      Registration.countDocuments({ organizationId, status: 'confirmed' }),
      Registration.find({ organizationId })
        .sort({ createdAt: -1 })
        .limit(8)
        .populate('eventId', 'title slug eventDate')
        .lean()
    ]);

    return {
      stats: {
        totalEvents: eventStats.totalEvents,
        activeEvents: eventStats.activeEvents,
        totalRegistrations,
        upcomingEventsCount: eventStats.upcomingEventsCount,
        pastEventsCount: eventStats.pastEventsCount
      },
      upcomingEvents: eventStats.upcomingEvents.map(formatEvent),
      pastEvents: eventStats.pastEvents.map(formatEvent),
      recentRegistrations: recentRegistrations.map((reg) => ({
        id: reg._id.toString(),
        registrationCode: reg.registrationCode,
        participantName: reg.participantName,
        participantEmail: reg.participantEmail,
        ticketCategoryName: reg.ticketCategoryName,
        status: reg.status,
        createdAt: reg.createdAt,
        event: reg.eventId
          ? {
              id: reg.eventId._id?.toString(),
              title: reg.eventId.title,
              slug: reg.eventId.slug,
              eventDate: reg.eventId.eventDate
            }
          : null
      }))
    };
  }
};
