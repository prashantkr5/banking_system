import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller.js';
import { validateRequest } from '../middleware/validate.middleware.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { asyncHandler } from '@banking/shared';
import {
  registerSchema,
  loginSchema,
  refreshTokenSchema,
  logoutSchema,
} from '../validators/auth.validator.js';

export const createAuthRouter = (): Router => {
  const router = Router();
  const controller = new AuthController();

  router.post(
    '/register',
    validateRequest(registerSchema),
    asyncHandler(controller.register)
  );

  router.post(
    '/login',
    validateRequest(loginSchema),
    asyncHandler(controller.login)
  );

  router.post(
    '/refresh',
    validateRequest(refreshTokenSchema),
    asyncHandler(controller.refreshToken)
  );

  router.post(
    '/logout',
    authenticate,
    validateRequest(logoutSchema),
    asyncHandler(controller.logout)
  );

  router.get(
    '/me',
    authenticate,
    asyncHandler(controller.getMe)
  );

  router.get(
    '/validate',
    asyncHandler(controller.validateToken)
  );

  return router;
};
