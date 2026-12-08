import { Router } from 'express';
import { publicController } from './public.controller.js';
import { uploadParticipantFiles } from '../../middleware/upload.middleware.js';
import { authRateLimiter } from '../../middleware/rateLimit.middleware.js';

const router = Router();

router.get('/events/:slug', publicController.getPublicEvent);
router.post(
  '/events/:slug/register',
  authRateLimiter,
  uploadParticipantFiles(),
  publicController.registerParticipant
);
router.get('/registrations/:registrationCode', publicController.getConfirmation);

export default router;
