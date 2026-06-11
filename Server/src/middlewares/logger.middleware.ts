// src/middlewares/logger.middleware.ts

import { Request, Response, NextFunction } from 'express';
import logger from '../utils/logger.utils';

/**
 * HTTP Request Logger Middleware
 */
export const requestLogger = (req: Request, res: Response, next: NextFunction) => {
  // Log request start
  const start = Date.now();
  
  // Log response when finished
  res.on('finish', () => {
    const duration = Date.now() - start;
    const logMessage = `${req.method} ${req.originalUrl} - ${res.statusCode} - ${duration}ms`;
    
    if (res.statusCode >= 400) {
      logger.warn(logMessage);
    } else {
      logger.http(logMessage);
    }
  });
  
  next();
};
