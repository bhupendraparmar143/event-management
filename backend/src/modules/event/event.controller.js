import { eventService } from './event.service.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/ApiResponse.js';

export const eventController = {
  create: asyncHandler(async (req, res) => {
    const event = await eventService.createEvent(
      req.user.organizationId,
      req.body,
      req.files || {}
    );

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Event created successfully',
      data: { event }
    });
  }),

  list: asyncHandler(async (req, res) => {
    const result = await eventService.listEvents(req.user.organizationId, req.query);

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Events fetched successfully',
      data: result
    });
  }),

  getOne: asyncHandler(async (req, res) => {
    const event = await eventService.getEventById(
      req.user.organizationId,
      req.params.eventId
    );

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Event fetched successfully',
      data: { event }
    });
  }),

  update: asyncHandler(async (req, res) => {
    const event = await eventService.updateEvent(
      req.user.organizationId,
      req.params.eventId,
      req.body,
      req.files || {}
    );

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Event updated successfully',
      data: { event }
    });
  }),

  cancel: asyncHandler(async (req, res) => {
    const event = await eventService.cancelEvent(
      req.user.organizationId,
      req.params.eventId
    );

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Event cancelled successfully',
      data: { event }
    });
  }),

  publish: asyncHandler(async (req, res) => {
    const event = await eventService.publishEvent(
      req.user.organizationId,
      req.params.eventId
    );

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Event published successfully',
      data: { event }
    });
  }),

  unpublish: asyncHandler(async (req, res) => {
    const event = await eventService.unpublishEvent(
      req.user.organizationId,
      req.params.eventId
    );

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Event unpublished and moved to draft',
      data: { event }
    });
  }),

  setRegistrationStatus: asyncHandler(async (req, res) => {
    const event = await eventService.setRegistrationStatus(
      req.user.organizationId,
      req.params.eventId,
      req.body.isRegistrationOpen
    );

    return sendSuccess(res, {
      statusCode: 200,
      message: req.body.isRegistrationOpen
        ? 'Registrations reopened'
        : 'Registrations closed',
      data: { event }
    });
  }),

  remove: asyncHandler(async (req, res) => {
    const result = await eventService.deleteEvent(
      req.user.organizationId,
      req.params.eventId
    );

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Event deleted successfully',
      data: result
    });
  })
};
