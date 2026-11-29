import winston from 'winston';
import { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';

export interface LoggerOptions {
  serviceName: string;
  logLevel?: string;
}

export const createLogger = ({ serviceName, logLevel = process.env.LOG_LEVEL || 'info' }: LoggerOptions) => {
  return winston.createLogger({
    level: logLevel,
    defaultMeta: {
      service: serviceName,
      environment: process.env.NODE_ENV || 'development',
    },
    format: winston.format.combine(
      winston.format.timestamp({ format: 'YYYY-MM-DDTHH:mm:ss.SSSZ' }),
      winston.format.errors({ stack: true }),
      process.env.NODE_ENV === 'development'
        ? winston.format.combine(
            winston.format.colorize(),
            winston.format.printf(({ timestamp, level, message, service, correlationId, stack, ...meta }) => {
              const metaString = Object.keys(meta).length ? ` | ${JSON.stringify(meta)}` : '';
              const corr = correlationId ? ` [${correlationId}]` : '';
              return `[${timestamp}] [${service}] [${level}]${corr}: ${message}${metaString}${stack ? `\n${stack}` : ''}`;
            })
          )
        : winston.format.json()
    ),
    transports: [
      new winston.transports.Console(),
    ],
  });
};

export const correlationMiddleware = (req: Request, res: Response, next: NextFunction): void => {
  const correlationId = (req.headers['x-correlation-id'] as string) || (req.headers['x-request-id'] as string) || uuidv4();
  req.headers['x-correlation-id'] = correlationId;
  res.setHeader('x-correlation-id', correlationId);
  next();
};

export const requestLogger = (logger: winston.Logger) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const startTime = Date.now();
    const correlationId = req.headers['x-correlation-id'] as string;

    res.on('finish', () => {
      const duration = Date.now() - startTime;
      const { method, originalUrl, ip } = req;
      const { statusCode } = res;

      const logData = {
        method,
        url: originalUrl,
        statusCode,
        durationMs: duration,
        ip,
        correlationId,
      };

      if (statusCode >= 500) {
        logger.error(`HTTP ${method} ${originalUrl} ${statusCode} - ${duration}ms`, logData);
      } else if (statusCode >= 400) {
        logger.warn(`HTTP ${method} ${originalUrl} ${statusCode} - ${duration}ms`, logData);
      } else {
        logger.info(`HTTP ${method} ${originalUrl} ${statusCode} - ${duration}ms`, logData);
      }
    });

    next();
  };
};
