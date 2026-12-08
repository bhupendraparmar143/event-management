import { Router } from 'express';
import { landingPageController } from './landingPage.controller.js';
import { authenticateOrganization } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import {
  updateLandingPageSchema,
  applyTemplateSchema
} from './landingPage.validator.js';

const router = Router({ mergeParams: true });

router.use(authenticateOrganization);

router.get('/', landingPageController.get);
router.put('/', validate(updateLandingPageSchema), landingPageController.save);
router.post(
  '/apply-template',
  validate(applyTemplateSchema),
  landingPageController.applyTemplate
);

export default router;
