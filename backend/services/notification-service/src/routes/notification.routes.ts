import { Router } from 'express';
import { NotificationController } from '../controllers/notification.controller.js';
import { asyncHandler, UnauthorizedError, ForbiddenError } from '@banking/shared';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

const authenticate = (req: any, _res: any, next: any) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new UnauthorizedError('Missing Authorization header');
  }
  const token = authHeader.split(' ')[1];
  try {
    req.user = jwt.verify(token!, env.JWT_SECRET);
    next();
  } catch {
    throw new UnauthorizedError('Invalid access token');
  }
};

export const createNotificationRouter = (): Router => {
  const router = Router();
  const controller = new NotificationController();

  router.use(authenticate);

  router.get(
    '/',
    asyncHandler(controller.getMyNotifications)
  );

  router.get(
    '/dlq',
    (req: any, _res: any, next: any) => {
      if (req.user?.role !== 'ADMIN') {
        throw new ForbiddenError('Only admins can inspect DLQ');
      }
      next();
    },
    asyncHandler(controller.getDLQ)
  );

  return router;
};
