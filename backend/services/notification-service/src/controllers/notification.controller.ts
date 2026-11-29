import { Request, Response } from 'express';
import { NotificationRepository } from '../repositories/notification.repository.js';
import { ApiResponse, UnauthorizedError } from '@banking/shared';

export class NotificationController {
  constructor(private readonly notificationRepo: NotificationRepository = new NotificationRepository()) {}

  getMyNotifications = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedError('Unauthorized');
    }

    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const result = await this.notificationRepo.listNotifications(req.user.userId, skip, limit);

    const response: ApiResponse = {
      success: true,
      data: { notifications: result.notifications },
      meta: {
        page,
        limit,
        total: result.total,
        totalPages: Math.ceil(result.total / limit),
      },
    };
    res.status(200).json(response);
  };

  getDLQ = async (_req: Request, res: Response): Promise<void> => {
    const dlq = await this.notificationRepo.listDLQ(50);

    const response: ApiResponse = {
      success: true,
      data: { dlq },
    };
    res.status(200).json(response);
  };
}
