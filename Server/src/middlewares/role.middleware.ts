// src/middlewares/role.middleware.ts
import { Request, Response, NextFunction } from 'express';
import ApiError from '../utils/apiError.utils';
import asyncHandler from '../utils/asyncHandler.utils';

/**
 * Middleware to check if user has required role(s)
 * @param roles - Array of allowed roles
 */
export const allowRoles = (...roles: string[]) => {
  return asyncHandler(
    async (req: Request, res: Response, next: NextFunction) => {
      if (!req.user) {
        throw new ApiError(401, 'Unauthorized - User not authenticated');
      }

      if (!roles.includes(req.user.role)) {
        throw new ApiError(403, 'Forbidden - Insufficient permissions');
      }

      next();
    }
  );
};
