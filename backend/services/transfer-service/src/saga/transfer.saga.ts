import axios from 'axios';
import { TransferRepository } from '../repositories/transfer.repository.js';
import { OutboxRepository } from '../repositories/outbox.repository.js';
import { prisma } from '../config/database.js';
import { env } from '../config/env.js';
import {
  KAFKA_TOPICS,
  MoneyUtil,
  Currency,
  AppError,
  BadRequestError,
} from '@banking/shared';
import { TransferStatus, SagaStepStatus } from '../../generated/prisma/index.js';

export interface SagaTransferContext {
  transferId: string;
  idempotencyKey: string;
  sourceAccountId: string;
  destinationAccountId: string;
  amountMinor: number;
  currency: Currency;
  customerId: string;
  description?: string;
}

export class TransferSagaOrchestrator {
  private readonly transferRepo = new TransferRepository();
  private readonly outboxRepo = new OutboxRepository();

  private readonly internalHeaders = {
    'x-internal-service': 'banking-internal-mesh',
    'Content-Type': 'application/json',
  };

  async execute(ctx: SagaTransferContext) {
    let fundsReserved = false;
    let ledgerRecorded = false;

    try {
      // ----------------------------------------------------
      // STEP 1: Risk & Transfer Limits Evaluation
      // ----------------------------------------------------
      await this.transferRepo.recordSagaStep(
        ctx.transferId,
        'RISK_EVALUATION',
        SagaStepStatus.PENDING,
        { amountMinor: ctx.amountMinor }
      );

      try {
        const riskResponse = await axios.post(
          `${env.RISK_SERVICE_URL}/v1/risk/evaluate`,
          {
            accountId: ctx.sourceAccountId,
            customerId: ctx.customerId,
            amountMinor: ctx.amountMinor,
            currency: ctx.currency,
          },
          { headers: this.internalHeaders, timeout: 5000 }
        );

        if (!riskResponse.data.data?.isApproved) {
          throw new BadRequestError(
            `Transfer rejected by Risk Service: ${riskResponse.data.data?.reason || 'Limit exceeded'}`
          );
        }

        await this.transferRepo.recordSagaStep(
          ctx.transferId,
          'RISK_EVALUATION',
          SagaStepStatus.COMPLETED,
          null,
          riskResponse.data.data
        );
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Risk evaluation failed';
        await this.transferRepo.recordSagaStep(
          ctx.transferId,
          'RISK_EVALUATION',
          SagaStepStatus.FAILED,
          null,
          { error: message }
        );
        throw new BadRequestError(`Risk check failed: ${message}`);
      }

      // ----------------------------------------------------
      // STEP 2: Reserve Source Account Funds (Atomic Hold)
      // ----------------------------------------------------
      await this.transferRepo.recordSagaStep(
        ctx.transferId,
        'RESERVE_SOURCE_FUNDS',
        SagaStepStatus.PENDING
      );

      const reserveResponse = await axios.post(
        `${env.ACCOUNT_SERVICE_URL}/v1/accounts/${ctx.sourceAccountId}/reserve-funds`,
        {
          amountMinor: ctx.amountMinor,
          referenceId: ctx.transferId,
          reason: `Transfer to ${ctx.destinationAccountId}`,
        },
        { headers: this.internalHeaders, timeout: 5000 }
      );

      fundsReserved = true;
      await this.transferRepo.recordSagaStep(
        ctx.transferId,
        'RESERVE_SOURCE_FUNDS',
        SagaStepStatus.COMPLETED,
        null,
        reserveResponse.data.data
      );

      // ----------------------------------------------------
      // STEP 3: Record Double-Entry Ledger Transaction
      // ----------------------------------------------------
      await this.transferRepo.recordSagaStep(
        ctx.transferId,
        'RECORD_LEDGER',
        SagaStepStatus.PENDING
      );

      const ledgerResponse = await axios.post(
        `${env.LEDGER_SERVICE_URL}/v1/ledger/transactions`,
        {
          transferId: ctx.transferId,
          sourceAccountId: ctx.sourceAccountId,
          destinationAccountId: ctx.destinationAccountId,
          amountMinor: ctx.amountMinor,
          currency: ctx.currency,
          description: ctx.description || 'Inter-account transfer',
        },
        { headers: this.internalHeaders, timeout: 5000 }
      );

      ledgerRecorded = true;
      await this.transferRepo.recordSagaStep(
        ctx.transferId,
        'RECORD_LEDGER',
        SagaStepStatus.COMPLETED,
        null,
        ledgerResponse.data.data
      );

      // ----------------------------------------------------
      // STEP 4: Settle Source Debit
      // ----------------------------------------------------
      await this.transferRepo.recordSagaStep(
        ctx.transferId,
        'SETTLE_SOURCE_DEBIT',
        SagaStepStatus.PENDING
      );

      await axios.post(
        `${env.ACCOUNT_SERVICE_URL}/v1/accounts/settle-debit`,
        { referenceId: ctx.transferId },
        { headers: this.internalHeaders, timeout: 5000 }
      );

      await this.transferRepo.recordSagaStep(
        ctx.transferId,
        'SETTLE_SOURCE_DEBIT',
        SagaStepStatus.COMPLETED
      );

      // ----------------------------------------------------
      // STEP 5: Credit Destination Account
      // ----------------------------------------------------
      await this.transferRepo.recordSagaStep(
        ctx.transferId,
        'CREDIT_DESTINATION',
        SagaStepStatus.PENDING
      );

      await axios.post(
        `${env.ACCOUNT_SERVICE_URL}/v1/accounts/${ctx.destinationAccountId}/credit`,
        {
          amountMinor: ctx.amountMinor,
          referenceId: ctx.transferId,
          operation: 'TRANSFER_CREDIT',
        },
        { headers: this.internalHeaders, timeout: 5000 }
      );

      await this.transferRepo.recordSagaStep(
        ctx.transferId,
        'CREDIT_DESTINATION',
        SagaStepStatus.COMPLETED
      );

      // ----------------------------------------------------
      // STEP 6: Finalize Transfer & Persist Outbox Event
      // ----------------------------------------------------
      const completedTransfer = await prisma.$transaction(async (tx) => {
        const transfer = await tx.transfer.update({
          where: { id: ctx.transferId },
          data: {
            status: TransferStatus.COMPLETED,
            completedAt: new Date(),
          },
        });

        await this.outboxRepo.createEvent(
          tx,
          ctx.transferId,
          'TRANSFER_COMPLETED',
          KAFKA_TOPICS.TRANSFER_COMPLETED,
          {
            transferId: ctx.transferId,
            sourceAccountId: ctx.sourceAccountId,
            destinationAccountId: ctx.destinationAccountId,
            amountMinor: ctx.amountMinor,
            currency: ctx.currency,
            completedAt: new Date().toISOString(),
          }
        );

        return transfer;
      });

      return completedTransfer;
    } catch (error: unknown) {
      // ----------------------------------------------------
      // SAGA COMPENSATION HANDLER
      // ----------------------------------------------------
      const errorMessage = error instanceof Error ? error.message : 'Transfer execution failed';

      // Compensate hold if funds were reserved
      if (fundsReserved) {
        try {
          await axios.post(
            `${env.ACCOUNT_SERVICE_URL}/v1/accounts/release-funds`,
            { referenceId: ctx.transferId },
            { headers: this.internalHeaders, timeout: 5000 }
          );

          await this.transferRepo.recordSagaStep(
            ctx.transferId,
            'COMPENSATE_RELEASE_FUNDS',
            SagaStepStatus.COMPENSATED
          );
        } catch (compErr) {
          console.error(`[CRITICAL] Failed to compensate hold for transfer ${ctx.transferId}:`, compErr);
        }
      }

      // Mark Transfer as FAILED and persist transfer.failed in Outbox
      await prisma.$transaction(async (tx) => {
        await tx.transfer.update({
          where: { id: ctx.transferId },
          data: {
            status: TransferStatus.FAILED,
            failureReason: errorMessage,
          },
        });

        await this.outboxRepo.createEvent(
          tx,
          ctx.transferId,
          'TRANSFER_FAILED',
          KAFKA_TOPICS.TRANSFER_FAILED,
          {
            transferId: ctx.transferId,
            sourceAccountId: ctx.sourceAccountId,
            destinationAccountId: ctx.destinationAccountId,
            amountMinor: ctx.amountMinor,
            currency: ctx.currency,
            failureReason: errorMessage,
            failedAt: new Date().toISOString(),
          }
        );
      });

      if (error instanceof AppError) {
        throw error;
      }
      throw new BadRequestError(`Transfer could not be processed: ${errorMessage}`);
    }
  }
}
