import { Router } from 'express';
import { organizationController } from './organization.controller.js';
import { validate } from '../../middleware/validate.middleware.js';
import { authenticateOrganization } from '../../middleware/auth.middleware.js';
import { authRateLimiter } from '../../middleware/rateLimit.middleware.js';
import { uploadSingleImage } from '../../middleware/upload.middleware.js';
import {
  registerOrganizationSchema,
  loginOrganizationSchema,
  updateOrganizationSchema
} from './organization.validator.js';

const authRouter = Router();

authRouter.post(
  '/register',
  authRateLimiter,
  uploadSingleImage('logo'),
  validate(registerOrganizationSchema),
  organizationController.register
);

authRouter.post(
  '/login',
  authRateLimiter,
  validate(loginOrganizationSchema),
  organizationController.login
);

authRouter.post('/logout', authenticateOrganization, organizationController.logout);
authRouter.get('/me', authenticateOrganization, organizationController.getMe);

const organizationRouter = Router();

organizationRouter.get('/me', authenticateOrganization, organizationController.getMe);
organizationRouter.patch(
  '/me',
  authenticateOrganization,
  uploadSingleImage('logo'),
  validate(updateOrganizationSchema),
  organizationController.updateMe
);

export { authRouter, organizationRouter };
