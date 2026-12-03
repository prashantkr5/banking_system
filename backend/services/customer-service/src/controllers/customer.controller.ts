import { Request, Response } from 'express';
import { CustomerService } from '../services/customer.service.js';
import { ApiResponse, UnauthorizedError } from '@banking/shared';
import { KycStatus } from '../../generated/prisma/index.js';

export class CustomerController {
  constructor(private readonly customerService: CustomerService = new CustomerService()) {}

  createProfile = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedError('Unauthorized');
    }

    const customer = await this.customerService.createProfile({
      userId: req.user.userId,
      ...req.body,
    });

    const response: ApiResponse = {
      success: true,
      message: 'Customer profile created successfully',
      data: { customer },
    };
    res.status(201).json(response);
  };

  getMyProfile = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedError('Unauthorized');
    }

    const customer = await this.customerService.getProfileByUserId(req.user.userId);

    const response: ApiResponse = {
      success: true,
      data: { customer },
    };
    res.status(200).json(response);
  };

  getProfileById = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedError('Unauthorized');
    }

    const { id } = req.params;
    const customer = await this.customerService.getProfileById(
      id!,
      req.user.userId,
      req.user.role
    );

    const response: ApiResponse = {
      success: true,
      data: { customer },
    };
    res.status(200).json(response);
  };

  updateProfile = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedError('Unauthorized');
    }

    const { id } = req.params;
    const updated = await this.customerService.updateProfile(
      id!,
      req.user.userId,
      req.user.role,
      req.body
    );

    const response: ApiResponse = {
      success: true,
      message: 'Customer profile updated successfully',
      data: { customer: updated },
    };
    res.status(200).json(response);
  };

  updateKycStatus = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedError('Unauthorized');
    }

    const { id } = req.params;
    const { status, notes } = req.body;

    const updated = await this.customerService.updateKycStatus(
      id!,
      status as KycStatus,
      notes,
      req.user.userId
    );

    const response: ApiResponse = {
      success: true,
      message: `Customer KYC status updated to ${status}`,
      data: { customer: updated },
    };
    res.status(200).json(response);
  };

  listCustomers = async (req: Request, res: Response): Promise<void> => {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;

    const result = await this.customerService.listCustomers(page, limit);

    const response: ApiResponse = {
      success: true,
      data: { customers: result.customers },
      meta: result.meta,
    };
    res.status(200).json(response);
  };
}
