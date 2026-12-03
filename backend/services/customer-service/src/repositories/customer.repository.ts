import { prisma } from '../config/database.js';
import { Customer, KycStatus, Prisma } from '../../generated/prisma/index.js';

export class CustomerRepository {
  async findById(id: string): Promise<Customer | null> {
    return prisma.customer.findUnique({
      where: { id },
    });
  }

  async findByUserId(userId: string): Promise<Customer | null> {
    return prisma.customer.findUnique({
      where: { userId },
    });
  }

  async create(data: Prisma.CustomerCreateInput): Promise<Customer> {
    return prisma.customer.create({
      data,
    });
  }

  async update(id: string, data: Prisma.CustomerUpdateInput): Promise<Customer> {
    return prisma.customer.update({
      where: { id },
      data,
    });
  }

  async updateKycStatus(
    id: string,
    status: KycStatus,
    notes?: string,
    changedBy: string = 'SYSTEM'
  ): Promise<Customer> {
    return prisma.$transaction(async (tx) => {
      const customer = await tx.customer.update({
        where: { id },
        data: {
          kycStatus: status,
          kycNotes: notes,
          verifiedAt: status === KycStatus.VERIFIED ? new Date() : undefined,
        },
      });

      await tx.customerAuditLog.create({
        data: {
          customerId: id,
          action: `KYC_STATUS_CHANGE_TO_${status}`,
          changedBy,
          details: { notes, timestamp: new Date().toISOString() },
        },
      });

      return customer;
    });
  }

  async list(skip: number = 0, take: number = 20) {
    const [customers, total] = await Promise.all([
      prisma.customer.findMany({
        skip,
        take,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.customer.count(),
    ]);

    return { customers, total };
  }
}
