import { Request, Response, NextFunction } from 'express';

export abstract class AppError extends Error {
  abstract readonly statusCode: number;
  readonly isOperational: boolean = true;
  readonly details?: unknown;

  constructor(message: string, details?: unknown) {
    super(message);
    this.details = details;
    Object.setPrototypeOf(this, new.target.prototype);
    Error.captureStackTrace(this, this.constructor);
  }
}

export class BadRequestError extends AppError {
  readonly statusCode = 400;
}

export class ValidationError extends AppError {
  readonly statusCode = 422;
}

export class UnauthorizedError extends AppError {
  readonly statusCode = 401;
}

export class ForbiddenError extends AppError {
  readonly statusCode = 403;
}

export class NotFoundError extends AppError {
  readonly statusCode = 404;
}

export class ConflictError extends AppError {
  readonly statusCode = 409;
}

export class InsufficientFundsError extends AppError {
  readonly statusCode = 422;
  constructor(message: string = 'Insufficient available balance to complete transaction', details?: unknown) {
    super(message, details);
  }
}

export class IdempotencyConflictError extends AppError {
  readonly statusCode = 409;
  constructor(message: string = 'Concurrent request with the same idempotency key is currently processing', details?: unknown) {
    super(message, details);
  }
}

export class RateLimitError extends AppError {
  readonly statusCode = 429;
  constructor(message: string = 'Rate limit exceeded. Please try again later.') {
    super(message);
  }
}

export class InternalServerError extends AppError {
  readonly statusCode = 500;
  override readonly isOperational = false;
  constructor(message: string = 'An unexpected internal error occurred') {
    super(message);
  }
}

export interface ErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    statusCode: number;
    correlationId?: string;
    details?: unknown;
    timestamp: string;
  };
}

export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction
): void => {
  const correlationId = (req.headers['x-correlation-id'] as string) || (req.headers['x-request-id'] as string);
  const timestamp = new Date().toISOString();

  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      error: {
        code: err.constructor.name,
        message: err.message,
        statusCode: err.statusCode,
        correlationId,
        details: err.details,
        timestamp,
      },
    });
    return;
  }

  // Unhandled / internal server errors
  res.status(500).json({
    success: false,
    error: {
      code: 'InternalServerError',
      message: process.env.NODE_ENV === 'production' ? 'An unexpected internal error occurred' : err.message,
      statusCode: 500,
      correlationId,
      timestamp,
    },
  });
};
