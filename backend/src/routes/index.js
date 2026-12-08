import { Router } from 'express';
import { authRouter, organizationRouter } from '../modules/organization/organization.routes.js';
import eventRoutes from '../modules/event/event.routes.js';
import dashboardRoutes from '../modules/dashboard/dashboard.routes.js';
import uploadRoutes from '../modules/upload/upload.routes.js';
import publicRoutes from '../modules/registration/public.routes.js';
import adminRoutes from '../modules/admin/admin.routes.js';
import { sendSuccess } from '../utils/ApiResponse.js';

const router = Router();

router.get('/health', (req, res) => {
  return sendSuccess(res, {
    statusCode: 200,
    message: 'API is healthy',
    data: {
      status: 'ok',
      timestamp: new Date().toISOString()
    }
  });
});

router.use('/auth', authRouter);
router.use('/organizations', organizationRouter);
router.use('/dashboard', dashboardRoutes);
router.use('/events', eventRoutes);
router.use('/uploads', uploadRoutes);
router.use('/public', publicRoutes);
router.use('/admin', adminRoutes);

export default router;
