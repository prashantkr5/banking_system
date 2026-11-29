import { Router } from 'express';
import { TransferController } from '../controllers/transfer.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { validateRequest } from '../middleware/validate.middleware.js';
import { checkIdempotency } from '../middleware/idempotency.middleware.js';
import { asyncHandler } from '@banking/shared';
import {
  initiateTransferSchema,
  getTransferHistorySchema,
} from '../validators/transfer.validator.js';

export const createTransferRouter = (): Router => {
  const router = Router();
  const controller = new TransferController();

  router.use(authenticate);

  router.post(
    '/',
    validateRequest(initiateTransferSchema),
    checkIdempotency,
    asyncHandler(controller.initiateTransfer)
  );

  router.get(
    '/history',
    validateRequest(getTransferHistorySchema),
    asyncHandler(controller.getTransferHistory)
  );

  router.get(
    '/:id',
    asyncHandler(controller.getTransferById)
  );

  return router;
};
