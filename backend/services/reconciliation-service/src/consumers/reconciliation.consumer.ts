import { Kafka, Consumer, EachMessagePayload } from 'kafkajs';
import axios from 'axios';
import { env } from '../config/env.js';
import { KAFKA_TOPICS } from '@banking/shared';

export interface ReconciliationReport {
  transferId: string;
  isBalanced: boolean;
  totalDebitsMinor: number;
  totalCreditsMinor: number;
  reconciledAt: string;
  status: 'RECONCILED' | 'DISCREPANCY_DETECTED';
}

export class ReconciliationConsumer {
  private consumer: Consumer | null = null;
  private readonly reports: Map<string, ReconciliationReport> = new Map();

  async start(): Promise<void> {
    if (process.env.NODE_ENV === 'test') return;

    try {
      const kafka = new Kafka({
        clientId: 'reconciliation-service',
        brokers: env.KAFKA_BROKERS.split(','),
      });

      this.consumer = kafka.consumer({ groupId: env.KAFKA_GROUP_ID });
      await this.consumer.connect();

      await this.consumer.subscribe({
        topics: [KAFKA_TOPICS.TRANSFER_COMPLETED],
        fromBeginning: false,
      });

      await this.consumer.run({
        eachMessage: async (payload: EachMessagePayload) => {
          await this.reconcileMessage(payload);
        },
      });

      console.info('[Reconciliation Service] Kafka consumer connected and listening');
    } catch (err) {
      console.warn(`[Reconciliation Consumer Warning]: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  async stop(): Promise<void> {
    if (this.consumer) {
      await this.consumer.disconnect();
    }
  }

  getRecentReports(): ReconciliationReport[] {
    return Array.from(this.reports.values()).slice(-50);
  }

  private async reconcileMessage({ message }: EachMessagePayload): Promise<void> {
    if (!message.value) return;

    try {
      const event = JSON.parse(message.value.toString());
      const transferId = event.payload?.transferId;
      if (!transferId) return;

      // Verify double-entry ledger balance from Ledger Service
      const response = await axios.get(
        `${env.LEDGER_SERVICE_URL}/v1/ledger/audit/verify-balance/${transferId}`,
        {
          headers: { 'x-internal-service': 'banking-internal-mesh' },
          timeout: 5000,
        }
      );

      const verification = response.data.data;
      const report: ReconciliationReport = {
        transferId,
        isBalanced: verification.isBalanced,
        totalDebitsMinor: verification.totalDebitsMinor,
        totalCreditsMinor: verification.totalCreditsMinor,
        reconciledAt: new Date().toISOString(),
        status: verification.isBalanced ? 'RECONCILED' : 'DISCREPANCY_DETECTED',
      };

      this.reports.set(transferId, report);

      if (!verification.isBalanced) {
        console.error(
          `[CRITICAL FINANCIAL ALERT] Reconciliation discrepancy detected for transfer ${transferId}! Debits: ${verification.totalDebitsMinor}, Credits: ${verification.totalCreditsMinor}`
        );
      } else {
        console.info(`[Financial Reconciliation] Transfer ${transferId} verified balanced.`);
      }
    } catch (err) {
      console.warn(
        `[Reconciliation Verify Warning]: ${err instanceof Error ? err.message : String(err)}`
      );
    }
  }
}
