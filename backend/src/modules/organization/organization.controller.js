import { organizationService } from './organization.service.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/ApiResponse.js';

export const organizationController = {
  register: asyncHandler(async (req, res) => {
    const result = await organizationService.register({
      ...req.body,
      logoFile: req.file || null
    });

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Organization registered successfully',
      data: result
    });
  }),

  login: asyncHandler(async (req, res) => {
    const result = await organizationService.login(req.body);

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Login successful',
      data: result
    });
  }),

  logout: asyncHandler(async (req, res) => {
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Logged out successfully',
      data: {}
    });
  }),

  getMe: asyncHandler(async (req, res) => {
    const organization = await organizationService.getProfile(req.user.organizationId);

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Organization profile fetched successfully',
      data: { organization }
    });
  }),

  updateMe: asyncHandler(async (req, res) => {
    const organization = await organizationService.updateProfile(req.user.organizationId, {
      ...req.body,
      logoFile: req.file || null
    });

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Organization profile updated successfully',
      data: { organization }
    });
  })
};
