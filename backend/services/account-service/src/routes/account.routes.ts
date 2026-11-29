import { Router } from 'express';
import { AccountController } from '../controllers/account.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { validateRequest } from '../middleware/validate.middleware.js';
import { asyncHandler } from '@banking/shared';
import {
  createAccountSchema,
  reserveFundsSchema,
  settleReleaseFundsSchema,
  creditAccountSchema,
} from '../validators/account.validator.js';

export const createAccountRouter = (): Router => {
  const router = Router();
  const controller = new AccountController();

  router.use(authenticate);

  // Customer Account management
  router.post(
    '/',
    validateRequest(createAccountSchema),
    asyncHandler(controller.createAccount)
  );

  router.get(
    '/:id',
    asyncHandler(controller.getAccountById)
  );

  router.get(
    '/customer/:customerId',
    asyncHandler(controller.getAccountsByCustomer)
  );

  router.get(
    '/:id/history',
    asyncHandler(controller.getAccountHistory)
  );

  // SAGA Transfer & Hold Endpoints
  router.post(
    '/:id/reserve-funds',
    validateRequest(reserveFundsSchema),
    asyncHandler(controller.reserveFunds)
  );

  router.post(
    '/release-funds',
    validateRequest(settleReleaseFundsSchema),
    asyncHandler(controller.releaseFunds)
  );

  router.post(
    '/settle-debit',
    validateRequest(settleReleaseFundsSchema),
    asyncHandler(controller.settleDebit)
  );

  router.post(
    '/:id/credit',
    validateRequest(creditAccountSchema),
    asyncHandler(controller.creditAccount)
  );

  return router;
};
