import { Router } from 'express';
import { authenticateOrganization } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/ApiResponse.js';
import {
  eventManagementService,
  participantsQuerySchema
} from './eventManagement.service.js';

const router = Router({ mergeParams: true });

router.use(authenticateOrganization);

router.get(
  '/analytics',
  asyncHandler(async (req, res) => {
    const analytics = await eventManagementService.getEventAnalytics(
      req.user.organizationId,
      req.params.eventId
    );
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Event analytics fetched successfully',
      data: analytics
    });
  })
);

router.get(
  '/participants',
  validate(participantsQuerySchema, 'query'),
  asyncHandler(async (req, res) => {
    const result = await eventManagementService.listParticipants(
      req.user.organizationId,
      req.params.eventId,
      req.query
    );
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Participants fetched successfully',
      data: result
    });
  })
);

router.get(
  '/participants/export',
  validate(participantsQuerySchema, 'query'),
  asyncHandler(async (req, res) => {
    const { filename, csv } = await eventManagementService.exportParticipantsCsv(
      req.user.organizationId,
      req.params.eventId,
      req.query
    );

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return res.status(200).send(csv);
  })
);

export default router;
