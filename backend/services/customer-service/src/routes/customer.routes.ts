import { Router } from 'express';
import { CustomerController } from '../controllers/customer.controller.js';
import { authenticate, requireRoles } from '../middleware/auth.middleware.js';
import { validateRequest } from '../middleware/validate.middleware.js';
import { asyncHandler } from '@banking/shared';
import {
  createCustomerSchema,
  updateCustomerSchema,
  updateKycSchema,
} from '../validators/customer.validator.js';

export const createCustomerRouter = (): Router => {
  const router = Router();
  const controller = new CustomerController();

  router.use(authenticate);

  router.post(
    '/',
    validateRequest(createCustomerSchema),
    asyncHandler(controller.createProfile)
  );

  router.get(
    '/me',
    asyncHandler(controller.getMyProfile)
  );

  router.get(
    '/',
    requireRoles('ADMIN', 'TELLER', 'SUPPORT'),
    asyncHandler(controller.listCustomers)
  );

  router.get(
    '/:id',
    asyncHandler(controller.getProfileById)
  );

  router.put(
    '/:id',
    validateRequest(updateCustomerSchema),
    asyncHandler(controller.updateProfile)
  );

  router.patch(
    '/:id/kyc',
    requireRoles('ADMIN', 'TELLER'),
    validateRequest(updateKycSchema),
    asyncHandler(controller.updateKycStatus)
  );

  return router;
};
