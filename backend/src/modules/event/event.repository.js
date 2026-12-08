import { Event } from './event.model.js';

export const eventRepository = {
  create(payload) {
    return Event.create(payload).then((doc) => doc.toObject());
  },

  findBySlug(slug) {
    return Event.findOne({ slug: slug.toLowerCase().trim() }).lean();
  },

  findOneByOrg(eventId, organizationId) {
    return Event.findOne({ _id: eventId, organizationId }).lean();
  },

  updateOneByOrg(eventId, organizationId, updates) {
    return Event.findOneAndUpdate(
      { _id: eventId, organizationId },
      { $set: updates },
      { new: true, runValidators: true }
    ).lean();
  },

  deleteOneByOrg(eventId, organizationId) {
    return Event.findOneAndDelete({ _id: eventId, organizationId }).lean();
  },

  async findManyByOrg(organizationId, { status, timeframe, search, page = 1, limit = 12 } = {}) {
    const filter = { organizationId };

    if (status && status !== 'all') {
      filter.status = status;
    }

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    if (timeframe === 'upcoming') {
      filter.eventDate = { $gte: startOfToday };
      if (!status || status === 'all') {
        filter.status = { $ne: 'cancelled' };
      }
    } else if (timeframe === 'past') {
      filter.eventDate = { $lt: startOfToday };
    }

    if (search && search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ title: regex }, { category: regex }, { venue: regex }];
    }

    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      Event.find(filter).sort({ eventDate: 1, createdAt: -1 }).skip(skip).limit(limit).lean(),
      Event.countDocuments(filter)
    ]);

    return {
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1
      }
    };
  },

  async getOrgStats(organizationId) {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [
      totalEvents,
      activeEvents,
      upcomingEvents,
      pastEvents,
      upcomingEventsCount,
      pastEventsCount
    ] = await Promise.all([
      Event.countDocuments({ organizationId }),
      Event.countDocuments({
        organizationId,
        status: 'published',
        eventDate: { $gte: startOfToday }
      }),
      Event.find({
        organizationId,
        eventDate: { $gte: startOfToday },
        status: { $ne: 'cancelled' }
      })
        .sort({ eventDate: 1 })
        .limit(5)
        .lean(),
      Event.find({
        organizationId,
        eventDate: { $lt: startOfToday }
      })
        .sort({ eventDate: -1 })
        .limit(5)
        .lean(),
      Event.countDocuments({
        organizationId,
        eventDate: { $gte: startOfToday },
        status: { $ne: 'cancelled' }
      }),
      Event.countDocuments({
        organizationId,
        eventDate: { $lt: startOfToday }
      })
    ]);

    return {
      totalEvents,
      activeEvents,
      upcomingEventsCount,
      pastEventsCount,
      upcomingEvents,
      pastEvents
    };
  }
};
