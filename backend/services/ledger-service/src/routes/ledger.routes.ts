import { Router } from 'express';
import { LedgerController } from '../controllers/ledger.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { validateRequest } from '../middleware/validate.middleware.js';
import { asyncHandler } from '@banking/shared';
import { recordTransactionSchema } from '../validators/ledger.validator.js';

export const createLedgerRouter = (): Router => {
  const router = Router();
  const controller = new LedgerController();

  router.use(authenticate);

  router.post(
    '/transactions',
    validateRequest(recordTransactionSchema),
    asyncHandler(controller.recordTransaction)
  );

  router.get(
    '/transactions/:transferId',
    asyncHandler(controller.getTransaction)
  );

  router.get(
    '/accounts/:accountId/entries',
    asyncHandler(controller.getAccountEntries)
  );

  router.get(
    '/audit/verify-balance/:transferId',
    asyncHandler(controller.verifyBalance)
  );

  return router;
};
