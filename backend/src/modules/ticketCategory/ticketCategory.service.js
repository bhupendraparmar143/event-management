import { eventRepository } from '../event/event.repository.js';
import { ticketCategoryRepository } from './ticketCategory.repository.js';
import { ApiError } from '../../utils/ApiError.js';

export const formatTicketCategory = (ticket) => ({
  id: ticket._id.toString(),
  organizationId: ticket.organizationId.toString(),
  eventId: ticket.eventId.toString(),
  name: ticket.name,
  description: ticket.description || '',
  capacity: ticket.capacity,
  registeredCount: ticket.registeredCount || 0,
  remainingSeats: Math.max(0, ticket.capacity - (ticket.registeredCount || 0)),
  registrationStartDate: ticket.registrationStartDate,
  registrationEndDate: ticket.registrationEndDate,
  isActive: Boolean(ticket.isActive),
  createdAt: ticket.createdAt,
  updatedAt: ticket.updatedAt
});

export const ticketCategoryService = {
  async listForEvent(organizationId, eventId) {
    const event = await eventRepository.findOneByOrg(eventId, organizationId);
    if (!event) {
      throw new ApiError(404, 'Event not found');
    }

    const categories = await ticketCategoryRepository.findManyByEventAndOrg(
      eventId,
      organizationId
    );
    return categories.map(formatTicketCategory);
  },

  async create(organizationId, eventId, payload) {
    const event = await eventRepository.findOneByOrg(eventId, organizationId);
    if (!event) {
      throw new ApiError(404, 'Event not found');
    }

    const created = await ticketCategoryRepository.create({
      organizationId,
      eventId,
      name: payload.name,
      description: payload.description || '',
      capacity: payload.capacity,
      registrationStartDate: new Date(payload.registrationStartDate),
      registrationEndDate: new Date(payload.registrationEndDate),
      isActive: payload.isActive ?? true
    });

    return formatTicketCategory(created);
  },

  async update(organizationId, eventId, ticketId, payload) {
    const existing = await ticketCategoryRepository.findOneByEventAndOrg(
      ticketId,
      eventId,
      organizationId
    );
    if (!existing) {
      throw new ApiError(404, 'Ticket category not found');
    }

    const nextStart = payload.registrationStartDate
      ? new Date(payload.registrationStartDate)
      : new Date(existing.registrationStartDate);
    const nextEnd = payload.registrationEndDate
      ? new Date(payload.registrationEndDate)
      : new Date(existing.registrationEndDate);

    if (nextEnd < nextStart) {
      throw new ApiError(400, 'Validation failed', [
        {
          field: 'registrationEndDate',
          message: 'Registration end date must be on or after start date'
        }
      ]);
    }

    if (
      payload.capacity !== undefined &&
      payload.capacity < (existing.registeredCount || 0)
    ) {
      throw new ApiError(400, 'Validation failed', [
        {
          field: 'capacity',
          message: `Capacity cannot be less than already registered count (${existing.registeredCount})`
        }
      ]);
    }

    const updates = {};
    if (payload.name !== undefined) updates.name = payload.name;
    if (payload.description !== undefined) updates.description = payload.description;
    if (payload.capacity !== undefined) updates.capacity = payload.capacity;
    if (payload.registrationStartDate !== undefined) updates.registrationStartDate = nextStart;
    if (payload.registrationEndDate !== undefined) updates.registrationEndDate = nextEnd;
    if (payload.isActive !== undefined) updates.isActive = payload.isActive;

    const updated = await ticketCategoryRepository.updateOneByEventAndOrg(
      ticketId,
      eventId,
      organizationId,
      updates
    );

    return formatTicketCategory(updated);
  },

  async remove(organizationId, eventId, ticketId) {
    const existing = await ticketCategoryRepository.findOneByEventAndOrg(
      ticketId,
      eventId,
      organizationId
    );
    if (!existing) {
      throw new ApiError(404, 'Ticket category not found');
    }

    if ((existing.registeredCount || 0) > 0) {
      throw new ApiError(
        400,
        'Cannot delete a ticket category that already has registrations. Please deactivate it instead.'
      );
    }

    await ticketCategoryRepository.deleteOneByEventAndOrg(
      ticketId,
      eventId,
      organizationId
    );

    return { id: ticketId };
  }
};
