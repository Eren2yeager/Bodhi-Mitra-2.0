// src/middlewares/error.middleware.ts
import { Request, Response, NextFunction } from 'express';
import { env } from '../config/env';
import ApiError from '../utils/apiError.utils';
import logger from '../utils/logger.utils';

/**
 * Global error handling middleware
 */
export const errorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  let error = err;

  // If error is not an instance of ApiError, create one
  if (!(error instanceof ApiError)) {
    const statusCode = error.statusCode || 500;
    const message = error.message || 'Internal Server Error';
    error = new ApiError(statusCode, message, [], error.stack);
  }

  // Log the error
  logger.error(`${error.statusCode} - ${error.message} - ${req.originalUrl} - ${req.method} - ${req.ip}`);
  if (env.NODE_ENV === 'development') {
    logger.error(error.stack);
  }

  // Prepare response
  const response = {
    success: error.success,
    statusCode: error.statusCode,
    message: error.message,
    errors: error.errors,
    ...(env.NODE_ENV === 'development' && { stack: error.stack })
  };

  // Send response
  res.status(error.statusCode).json(response);
};
