import { ticketCategoryService } from './ticketCategory.service.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/ApiResponse.js';

export const ticketCategoryController = {
  list: asyncHandler(async (req, res) => {
    const tickets = await ticketCategoryService.listForEvent(
      req.user.organizationId,
      req.params.eventId
    );
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Ticket categories fetched successfully',
      data: { tickets }
    });
  }),

  create: asyncHandler(async (req, res) => {
    const ticket = await ticketCategoryService.create(
      req.user.organizationId,
      req.params.eventId,
      req.body
    );
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Ticket category created successfully',
      data: { ticket }
    });
  }),

  update: asyncHandler(async (req, res) => {
    const ticket = await ticketCategoryService.update(
      req.user.organizationId,
      req.params.eventId,
      req.params.ticketId,
      req.body
    );
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Ticket category updated successfully',
      data: { ticket }
    });
  }),

  remove: asyncHandler(async (req, res) => {
    const result = await ticketCategoryService.remove(
      req.user.organizationId,
      req.params.eventId,
      req.params.ticketId
    );
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Ticket category deleted successfully',
      data: result
    });
  })
};
