import { registrationService } from './registration.service.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/ApiResponse.js';

export const publicController = {
  getPublicEvent: asyncHandler(async (req, res) => {
    const bundle = await registrationService.getPublicEventBundle(req.params.slug);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Public event details fetched successfully',
      data: bundle
    });
  }),

  registerParticipant: asyncHandler(async (req, res) => {
    const result = await registrationService.registerParticipant(
      req.params.slug,
      req.body,
      req.files || []
    );
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Registration confirmed successfully',
      data: result
    });
  }),

  getConfirmation: asyncHandler(async (req, res) => {
    const confirmation = await registrationService.getConfirmationByCode(
      req.params.registrationCode
    );
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Confirmation fetched successfully',
      data: confirmation
    });
  })
};
