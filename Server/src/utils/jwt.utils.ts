// src/utils/jwt.utils.ts
import jwt from 'jsonwebtoken';
import { Types } from 'mongoose';
import { env } from '../config/env';

/**
 * Sign an access token
 * @param userId - User ID to encode in the token
 * @returns Access token
 */
export const signAccessToken = (userId: string | Types.ObjectId): string => {
  return jwt.sign(
    { _id: userId.toString() },
    env.JWT_ACCESS_SECRET as jwt.Secret,
    { expiresIn: env.JWT_ACCESS_EXPIRY } as jwt.SignOptions
  );
};

/**
 * Sign a refresh token
 * @param userId - User ID to encode in the token
 * @returns Refresh token
 */
export const signRefreshToken = (userId: string | Types.ObjectId): string => {
  return jwt.sign(
    { _id: userId.toString() },
    env.JWT_REFRESH_SECRET as jwt.Secret,
    { expiresIn: env.JWT_REFRESH_EXPIRY } as jwt.SignOptions
  );
};

/**
 * Verify a JWT token
 * @param token - Token to verify
 * @param secret - Secret key to use for verification
 * @returns Decoded token payload
 * @throws Error if token is invalid or expired
 */
export const verifyToken = (token: string, secret: string): any => {
  return jwt.verify(token, secret);
};
