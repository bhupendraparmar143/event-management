import { Router } from 'express';
import { adminService } from './admin.service.js';
import { authenticateAdmin } from './admin.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import { authRateLimiter } from '../../middleware/rateLimit.middleware.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/ApiResponse.js';
import {
  adminLoginSchema,
  toggleOrgStatusSchema,
  takedownEventSchema
} from './admin.validator.js';

const router = Router();

router.post(
  '/login',
  authRateLimiter,
  validate(adminLoginSchema),
  asyncHandler(async (req, res) => {
    const data = await adminService.login(req.body);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Admin login successful',
      data
    });
  })
);

router.use(authenticateAdmin);

router.get(
  '/me',
  asyncHandler(async (req, res) => {
    const admin = await adminService.getMe(req.admin.adminId);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Admin profile fetched',
      data: { admin }
    });
  })
);

router.get(
  '/overview',
  asyncHandler(async (req, res) => {
    const overview = await adminService.getOverview();
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Platform overview fetched',
      data: overview
    });
  })
);

router.get(
  '/organizations',
  asyncHandler(async (req, res) => {
    const organizations = await adminService.listOrganizations(req.query.search || '');
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Organizations fetched',
      data: { organizations }
    });
  })
);

router.patch(
  '/organizations/:organizationId/status',
  validate(toggleOrgStatusSchema),
  asyncHandler(async (req, res) => {
    const organization = await adminService.setOrganizationStatus(
      req.params.organizationId,
      req.body.isActive
    );
    return sendSuccess(res, {
      statusCode: 200,
      message: `Organization ${req.body.isActive ? 'activated' : 'deactivated'}`,
      data: { organization }
    });
  })
);

router.get(
  '/events',
  asyncHandler(async (req, res) => {
    const events = await adminService.listEvents(req.query.search || '');
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Events fetched',
      data: { events }
    });
  })
);

router.patch(
  '/events/:eventId/takedown',
  validate(takedownEventSchema),
  asyncHandler(async (req, res) => {
    const event = await adminService.takedownEvent(
      req.params.eventId,
      req.body.reason
    );
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Event taken down successfully',
      data: { event }
    });
  })
);

router.patch(
  '/events/:eventId/restore',
  asyncHandler(async (req, res) => {
    const event = await adminService.restoreEvent(req.params.eventId);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Event restored to draft',
      data: { event }
    });
  })
);

export default router;
