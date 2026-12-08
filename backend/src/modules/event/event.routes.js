import { Router } from 'express';
import { eventController } from './event.controller.js';
import { authenticateOrganization } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import { uploadEventMedia } from '../../middleware/upload.middleware.js';
import landingPageRoutes from '../landingPage/landingPage.routes.js';
import registrationFormRoutes from '../registrationForm/registrationForm.routes.js';
import ticketCategoryRoutes from '../ticketCategory/ticketCategory.routes.js';
import eventManagementRoutes from '../registration/eventManagement.routes.js';
import {
  createEventSchema,
  updateEventSchema,
  listEventsQuerySchema,
  toggleRegistrationStatusSchema
} from './event.validator.js';

const router = Router();

router.use(authenticateOrganization);

router.get('/', validate(listEventsQuerySchema, 'query'), eventController.list);
router.post(
  '/',
  uploadEventMedia(),
  validate(createEventSchema),
  eventController.create
);
router.get('/:eventId', eventController.getOne);
router.patch(
  '/:eventId',
  uploadEventMedia(),
  validate(updateEventSchema),
  eventController.update
);
router.patch('/:eventId/cancel', eventController.cancel);
router.patch('/:eventId/publish', eventController.publish);
router.patch('/:eventId/unpublish', eventController.unpublish);
router.patch(
  '/:eventId/registration-status',
  validate(toggleRegistrationStatusSchema),
  eventController.setRegistrationStatus
);
router.delete('/:eventId', eventController.remove);
router.use('/:eventId/landing-page', landingPageRoutes);
router.use('/:eventId/registration-form', registrationFormRoutes);
router.use('/:eventId/tickets', ticketCategoryRoutes);
router.use('/:eventId', eventManagementRoutes);

export default router;
