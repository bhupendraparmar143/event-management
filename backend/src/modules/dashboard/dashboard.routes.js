import { Router } from 'express';
import { authenticateOrganization } from '../../middleware/auth.middleware.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/ApiResponse.js';
import { dashboardService } from './dashboard.service.js';

const router = Router();

router.get(
  '/overview',
  authenticateOrganization,
  asyncHandler(async (req, res) => {
    const overview = await dashboardService.getOverview(req.user.organizationId);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Dashboard overview fetched successfully',
      data: overview
    });
  })
);

export default router;
