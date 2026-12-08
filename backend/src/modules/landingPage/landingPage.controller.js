import { landingPageService } from './landingPage.service.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/ApiResponse.js';

export const landingPageController = {
  get: asyncHandler(async (req, res) => {
    const landingPage = await landingPageService.getForEvent(
      req.user.organizationId,
      req.params.eventId
    );
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Landing page configuration fetched successfully',
      data: { landingPage }
    });
  }),

  save: asyncHandler(async (req, res) => {
    const landingPage = await landingPageService.saveForEvent(
      req.user.organizationId,
      req.params.eventId,
      req.body
    );
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Landing page saved successfully',
      data: { landingPage }
    });
  }),

  applyTemplate: asyncHandler(async (req, res) => {
    const landingPage = await landingPageService.applyTemplate(
      req.user.organizationId,
      req.params.eventId,
      req.body.templateId
    );
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Template applied successfully',
      data: { landingPage }
    });
  })
};
