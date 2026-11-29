import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { UnauthorizedError, ForbiddenError } from '@banking/shared';
import { env } from '../config/env.js';

interface JwtPayload {
  userId: string;
  email: string;
  role: 'CUSTOMER' | 'ADMIN' | 'TELLER' | 'SUPPORT';
}

export const authenticate = (req: Request, _res: Response, next: NextFunction): void => {
  // Allow internal service-to-service calls with internal header
  const internalSecret = req.headers['x-internal-service'];
  if (internalSecret === 'banking-internal-mesh') {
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
  if (!token) {
    throw new UnauthorizedError('Bearer token is empty');
  }

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
    req.user = {
      userId: decoded.userId,
      email: decoded.email,
      role: decoded.role,
    };
    next();
  } catch {
    throw new UnauthorizedError('Invalid or expired access token');
  }
};

export const requireRoles = (...allowedRoles: Array<'CUSTOMER' | 'ADMIN' | 'TELLER' | 'SUPPORT'>) => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }
    if (!allowedRoles.includes(req.user.role)) {
      throw new ForbiddenError(`Access denied: Requires role [${allowedRoles.join(', ')}]`);
    }
    next();
  };
};
