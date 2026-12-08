import { registrationFormService } from './registrationForm.service.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/ApiResponse.js';

export const registrationFormController = {
  get: asyncHandler(async (req, res) => {
    const form = await registrationFormService.getForEvent(
      req.user.organizationId,
      req.params.eventId
    );
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Registration form fetched successfully',
      data: { form }
    });
  }),

  save: asyncHandler(async (req, res) => {
    const form = await registrationFormService.saveForEvent(
      req.user.organizationId,
      req.params.eventId,
      req.body.fields
    );
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Registration form saved successfully',
      data: { form }
    });
  })
};
