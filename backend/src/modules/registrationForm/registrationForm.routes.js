import { Router } from 'express';
import { registrationFormController } from './registrationForm.controller.js';
import { authenticateOrganization } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import { updateRegistrationFormSchema } from './registrationForm.validator.js';

const router = Router({ mergeParams: true });

router.use(authenticateOrganization);

router.get('/', registrationFormController.get);
router.put('/', validate(updateRegistrationFormSchema), registrationFormController.save);

export default router;
