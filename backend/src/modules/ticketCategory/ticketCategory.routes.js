import { Router } from 'express';
import { ticketCategoryController } from './ticketCategory.controller.js';
import { authenticateOrganization } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import {
  createTicketCategorySchema,
  updateTicketCategorySchema
} from './ticketCategory.validator.js';

const router = Router({ mergeParams: true });

router.use(authenticateOrganization);

router.get('/', ticketCategoryController.list);
router.post('/', validate(createTicketCategorySchema), ticketCategoryController.create);
router.patch(
  '/:ticketId',
  validate(updateTicketCategorySchema),
  ticketCategoryController.update
);
router.delete('/:ticketId', ticketCategoryController.remove);

export default router;
