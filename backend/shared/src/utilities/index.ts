import { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4, validate as uuidValidate } from 'uuid';
import { BadRequestError } from '../errors/index.js';
import { Currency } from '../contracts/index.js';

export const asyncHandler = (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

export const generateCorrelationId = (): string => {
  return uuidv4();
};

export const validateUuid = (id: string, fieldName: string = 'id'): string => {
  if (!uuidValidate(id)) {
    throw new BadRequestError(`Invalid UUID format for ${fieldName}: ${id}`);
  }
  return id;
};

/**
 * Monetary utilities:
 * In banking systems, money is ALWAYS represented in integer minor units (cents, paise).
 * $100.50 -> 10050 minor units (cents)
 * This avoids IEEE 754 floating point inaccuracies.
 */
export const MoneyUtil = {
  toMinorUnits(amountDecimal: number): number {
    if (!Number.isFinite(amountDecimal) || amountDecimal < 0) {
      throw new BadRequestError('Invalid monetary amount');
    }
    return Math.round(amountDecimal * 100);
  },

  fromMinorUnits(amountMinor: number | bigint): number {
    return Number(amountMinor) / 100;
  },

  format(amountMinor: number | bigint, currency: Currency = 'USD'): string {
    const decimal = Number(amountMinor) / 100;
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
    }).format(decimal);
  },

  validatePositive(amountMinor: number | bigint, fieldName: string = 'amount'): void {
    if (BigInt(amountMinor) <= 0n) {
      throw new BadRequestError(`${fieldName} must be strictly positive`);
    }
  },
};
