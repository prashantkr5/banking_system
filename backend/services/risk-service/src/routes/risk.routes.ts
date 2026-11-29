import { Router } from 'express';
import { RiskController } from '../controllers/risk.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { validateRequest } from '../middleware/validate.middleware.js';
import { asyncHandler } from '@banking/shared';
import { evaluateRiskSchema } from '../validators/risk.validator.js';

export const createRiskRouter = (): Router => {
  const router = Router();
  const controller = new RiskController();

  router.use(authenticate);

  router.post(
    '/evaluate',
    validateRequest(evaluateRiskSchema),
    asyncHandler(controller.evaluate)
  );

  router.get(
    '/rules',
    asyncHandler(controller.listRules)
  );

  router.get(
    '/evaluations',
    asyncHandler(controller.listEvaluations)
  );

  return router;
};
