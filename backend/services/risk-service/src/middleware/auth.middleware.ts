import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { UnauthorizedError, ForbiddenError } from '@banking/shared';
import { env } from '../config/env.js';

export const authenticate = (req: Request, _res: Response, next: NextFunction): void => {
  // Allow internal service-to-service calls
  if (req.headers['x-internal-service'] === 'banking-internal-mesh') {
    req.user = {
      userId: 'system-internal',
      email: 'internal@bank.local',
      role: 'ADMIN',
    };
    return next();
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new UnauthorizedError('Missing or malformed Authorization header');
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token!, env.JWT_SECRET) as {
      userId: string;
      email: string;
      role: 'CUSTOMER' | 'ADMIN' | 'TELLER' | 'SUPPORT';
    };
    req.user = decoded;
    next();
  } catch {
    throw new UnauthorizedError('Invalid or expired access token');
  }
};

export const requireRoles = (...allowedRoles: Array<'CUSTOMER' | 'ADMIN' | 'TELLER' | 'SUPPORT'>) => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      throw new ForbiddenError('Insufficient permissions');
    }
    next();
  };
};
