import mongoose from 'mongoose';
import { z } from 'zod';
import { eventRepository } from '../event/event.repository.js';
import { ticketCategoryRepository } from '../ticketCategory/ticketCategory.repository.js';
import { registrationFormRepository } from '../registrationForm/registrationForm.repository.js';
import { Registration } from './registration.model.js';
import { ApiError } from '../../utils/ApiError.js';

export const participantsQuerySchema = z.object({
  search: z.string().trim().optional().default(''),
  ticketCategoryId: z.string().trim().optional().default(''),
  startDate: z.string().trim().optional().default(''),
  endDate: z.string().trim().optional().default(''),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(15)
});

const buildParticipantFilter = (organizationId, eventId, query) => {
  const filter = {
    organizationId: new mongoose.Types.ObjectId(organizationId),
    eventId: new mongoose.Types.ObjectId(eventId)
  };

  if (query.ticketCategoryId && mongoose.isValidObjectId(query.ticketCategoryId)) {
    filter.ticketCategoryId = new mongoose.Types.ObjectId(query.ticketCategoryId);
  }

  if (query.search) {
    const regex = new RegExp(
      query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
      'i'
    );
    filter.$or = [
      { participantName: regex },
      { participantEmail: regex },
      { participantPhone: regex },
      { registrationCode: regex }
    ];
  }

  if (query.startDate || query.endDate) {
    filter.createdAt = {};
    if (query.startDate && !Number.isNaN(Date.parse(query.startDate))) {
      const start = new Date(query.startDate);
      start.setHours(0, 0, 0, 0);
      filter.createdAt.$gte = start;
    }
    if (query.endDate && !Number.isNaN(Date.parse(query.endDate))) {
      const end = new Date(query.endDate);
      end.setHours(23, 59, 59, 999);
      filter.createdAt.$lte = end;
    }
    if (Object.keys(filter.createdAt).length === 0) {
      delete filter.createdAt;
    }
  }

  return filter;
};

const escapeCsvCell = (value) => {
  if (value === null || value === undefined) return '';
  let str = Array.isArray(value) ? value.join('; ') : String(value);
  // Guard against CSV formula injection in spreadsheet tools
  if (/^[=+\-@]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

export const eventManagementService = {
  async getEventAnalytics(organizationId, eventId) {
    const event = await eventRepository.findOneByOrg(eventId, organizationId);
    if (!event) {
      throw new ApiError(404, 'Event not found');
    }

    const [tickets, timelineAgg] = await Promise.all([
      ticketCategoryRepository.findManyByEventAndOrg(eventId, organizationId),
      Registration.aggregate([
        {
          $match: {
            organizationId: new mongoose.Types.ObjectId(organizationId),
            eventId: new mongoose.Types.ObjectId(eventId),
            status: 'confirmed'
          }
        },
        {
          $group: {
            _id: {
              $dateToString: { format: '%Y-%m-%d', date: '$createdAt' }
            },
            count: { $sum: 1 }
          }
        },
        { $sort: { _id: 1 } }
      ])
    ]);

    const ticketBreakdown = tickets.map((t) => ({
      id: t._id.toString(),
      name: t.name,
      capacity: t.capacity,
      registeredCount: t.registeredCount || 0,
      remainingSeats: Math.max(0, t.capacity - (t.registeredCount || 0)),
      isActive: Boolean(t.isActive)
    }));

    const totalTicketCapacity = ticketBreakdown.reduce((sum, t) => sum + t.capacity, 0);
    const eventRemainingSeats =
      event.maxCapacity != null
        ? Math.max(0, event.maxCapacity - (event.registeredCount || 0))
        : ticketBreakdown.reduce((sum, t) => sum + t.remainingSeats, 0);

    return {
      totalRegistrations: event.registeredCount || 0,
      maxCapacity: event.maxCapacity ?? null,
      totalTicketCapacity,
      seatsRemaining: eventRemainingSeats,
      ticketBreakdown,
      registrationsOverTime: timelineAgg.map((row) => ({
        date: row._id,
        registrations: row.count
      }))
    };
  },

  async listParticipants(organizationId, eventId, query) {
    const event = await eventRepository.findOneByOrg(eventId, organizationId);
    if (!event) {
      throw new ApiError(404, 'Event not found');
    }

    const filter = buildParticipantFilter(organizationId, eventId, query);
    const skip = (query.page - 1) * query.limit;

    const [items, total] = await Promise.all([
      Registration.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(query.limit)
        .lean(),
      Registration.countDocuments(filter)
    ]);

    return {
      participants: items.map((reg) => ({
        id: reg._id.toString(),
        registrationCode: reg.registrationCode,
        participantName: reg.participantName,
        participantEmail: reg.participantEmail,
        participantPhone: reg.participantPhone,
        ticketCategoryId: reg.ticketCategoryId?.toString(),
        ticketCategoryName: reg.ticketCategoryName,
        responses: reg.responses || {},
        attachments: reg.attachments || [],
        status: reg.status,
        createdAt: reg.createdAt
      })),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit) || 1
      }
    };
  },

  async exportParticipantsCsv(organizationId, eventId, query) {
    const event = await eventRepository.findOneByOrg(eventId, organizationId);
    if (!event) {
      throw new ApiError(404, 'Event not found');
    }

    const [participants, formDoc] = await Promise.all([
      Registration.find(buildParticipantFilter(organizationId, eventId, query))
        .sort({ createdAt: -1 })
        .lean(),
      registrationFormRepository.findByEventAndOrg(eventId, organizationId)
    ]);

    const dynamicFields = [...(formDoc?.fields || [])].sort((a, b) => a.order - b.order);

    const headers = [
      'Registration ID',
      'Participant Name',
      'Email',
      'Phone',
      'Ticket Category',
      'Status',
      'Registered At',
      ...dynamicFields.map((f) => f.label)
    ];

    const rows = participants.map((reg) => {
      const base = [
        reg.registrationCode,
        reg.participantName,
        reg.participantEmail,
        reg.participantPhone,
        reg.ticketCategoryName,
        reg.status,
        new Date(reg.createdAt).toISOString()
      ];
      const dynamicValues = dynamicFields.map((f) => reg.responses?.[f.key] ?? '');
      return [...base, ...dynamicValues].map(escapeCsvCell).join(',');
    });

    const csvContent = [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');

    return {
      filename: `${event.slug}-participants.csv`,
      csv: csvContent
    };
  }
};
