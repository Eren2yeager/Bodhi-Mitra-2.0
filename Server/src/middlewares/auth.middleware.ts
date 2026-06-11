// src/middlewares/auth.middleware.ts
import { Request, Response, NextFunction } from 'express';
import { env } from '../config/env';
import { User } from '../models/User.model';
import ApiError from '../utils/apiError.utils';
import asyncHandler from '../utils/asyncHandler.utils';
import { verifyToken } from '../utils/jwt.utils';

/**
 * Middleware to authenticate requests using JWT
 */
export const authenticate = asyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    // Get token from Authorization header
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new ApiError(401, 'Unauthorized - No token provided');
    }

    const token = authHeader.split(' ')[1];

    try {
      // Verify token
      const decoded = verifyToken(token, env.JWT_ACCESS_SECRET);

      // Find user by decoded _id
      const user = await User.findById(decoded._id).select('-password -refreshToken');
      if (!user) {
        throw new ApiError(401, 'Unauthorized - User not found');
      }

      // Attach user to request
      req.user = user;
      next();
    } catch (error: any) {
      throw new ApiError(401, 'Unauthorized - Invalid or expired token');
    }
  }
);
