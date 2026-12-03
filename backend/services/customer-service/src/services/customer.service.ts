import { ConflictError, NotFoundError, ForbiddenError } from '@banking/shared';
import { CustomerRepository } from '../repositories/customer.repository.js';
import { KycStatus } from '../../generated/prisma/index.js';

export interface CreateCustomerDto {
  userId: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  phoneNumber: string;
  street: string;
  city: string;
  state?: string;
  postalCode: string;
  country: string;
  taxId?: string;
}

export class CustomerService {
  constructor(private readonly customerRepo: CustomerRepository = new CustomerRepository()) {}

  async createProfile(dto: CreateCustomerDto) {
    const existing = await this.customerRepo.findByUserId(dto.userId);
    if (existing) {
      throw new ConflictError('A customer profile already exists for this user account');
    }

    return this.customerRepo.create({
      userId: dto.userId,
      firstName: dto.firstName,
      lastName: dto.lastName,
      dateOfBirth: new Date(dto.dateOfBirth),
      phoneNumber: dto.phoneNumber,
      street: dto.street,
      city: dto.city,
      state: dto.state,
      postalCode: dto.postalCode,
      country: dto.country,
      taxId: dto.taxId,
      kycStatus: KycStatus.PENDING,
    });
  }

  async getProfileByUserId(userId: string) {
    const customer = await this.customerRepo.findByUserId(userId);
    if (!customer) {
      throw new NotFoundError('Customer profile not found for this user');
    }
    return customer;
  }

  async getProfileById(id: string, requestingUserId: string, userRole: string) {
    const customer = await this.customerRepo.findById(id);
    if (!customer) {
      throw new NotFoundError(`Customer with id ${id} not found`);
    }

    // Role check: Customers can only access their own profile; Admins/Tellers can access any
    if (userRole === 'CUSTOMER' && customer.userId !== requestingUserId) {
      throw new ForbiddenError('You do not have permission to view this customer profile');
    }

    return customer;
  }

  async updateProfile(id: string, requestingUserId: string, userRole: string, data: Partial<CreateCustomerDto>) {
    const customer = await this.getProfileById(id, requestingUserId, userRole);

    return this.customerRepo.update(customer.id, {
      firstName: data.firstName,
      lastName: data.lastName,
      phoneNumber: data.phoneNumber,
      street: data.street,
      city: data.city,
      state: data.state,
      postalCode: data.postalCode,
      country: data.country,
    });
  }

  async updateKycStatus(id: string, status: KycStatus, notes?: string, changedBy: string = 'ADMIN') {
    const customer = await this.customerRepo.findById(id);
    if (!customer) {
      throw new NotFoundError(`Customer with id ${id} not found`);
    }

    return this.customerRepo.updateKycStatus(id, status, notes, changedBy);
  }

  async listCustomers(page: number = 1, limit: number = 20) {
    const skip = (page - 1) * limit;
    const { customers, total } = await this.customerRepo.list(skip, limit);

    return {
      customers,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}
