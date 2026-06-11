// src/controllers/auth.controller.ts
import { Request, Response } from 'express';
import { User } from '../models/User.model';
import ApiError from '../utils/apiError.utils';
import ApiResponse from '../utils/apiResponse.utils';
import asyncHandler from '../utils/asyncHandler.utils';
import { signAccessToken, signRefreshToken, verifyToken } from '../utils/jwt.utils';
import { env } from '../config/env';

/**
 * Register a new user
 */
export const register = asyncHandler(async (req: Request, res: Response) => {
  const { name, email, password, role } = req.body;

  // Check if user already exists
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new ApiError(409, 'User already exists with this email');
  }

  // Create new user
  const user = await User.create({
    name,
    email,
    password,
    role: role || 'patient'
  });

  // Generate tokens
  const accessToken = signAccessToken(user._id);
  const refreshToken = signRefreshToken(user._id);

  // Save refresh token to user
  user.refreshToken = refreshToken;
  await user.save({ validateBeforeSave: false });

  // Set refresh token as httpOnly cookie
  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
  });

  // Return response
  res.status(201).json(
    new ApiResponse(201, {
      accessToken,
      user
    }, 'User registered successfully')
  );
});

/**
 * Login user
 */
export const login = asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = req.body;

  // Check if user exists
  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password');
  }

  // Check if password is correct
  const isPasswordCorrect = await user.isPasswordCorrect(password);
  if (!isPasswordCorrect) {
    throw new ApiError(401, 'Invalid email or password');
  }

  // Generate tokens
  const accessToken = signAccessToken(user._id);
  const refreshToken = signRefreshToken(user._id);

  // Save refresh token to user
  user.refreshToken = refreshToken;
  await user.save({ validateBeforeSave: false });

  // Set refresh token as httpOnly cookie
  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
  });

  // Return response
  res.status(200).json(
    new ApiResponse(200, {
      accessToken,
      user
    }, 'Login successful')
  );
});

/**
 * Logout user
 */
export const logout = asyncHandler(async (req: Request, res: Response) => {
  // Clear refresh token cookie
  res.clearCookie('refreshToken');

  // Remove refresh token from user
  if (req.user) {
    await User.findByIdAndUpdate(req.user._id, {
      $unset: { refreshToken: 1 }
    });
  }

  res.status(200).json(
    new ApiResponse(200, null, 'Logout successful')
  );
});

/**
 * Refresh access token using refresh token
 */
export const refreshAccessToken = asyncHandler(async (req: Request, res: Response) => {
  // Get refresh token from cookie
  const { refreshToken } = req.cookies;
  if (!refreshToken) {
    throw new ApiError(401, 'Unauthorized - No refresh token provided');
  }

  try {
    // Verify refresh token
    const decoded = verifyToken(refreshToken, env.JWT_REFRESH_SECRET);

    // Find user by decoded _id
    const user = await User.findById(decoded._id).select('+refreshToken');
    if (!user) {
      throw new ApiError(401, 'Unauthorized - User not found');
    }

    // Check if refresh token matches
    if (user.refreshToken !== refreshToken) {
      throw new ApiError(401, 'Unauthorized - Invalid refresh token');
    }

    // Generate new tokens
    const newAccessToken = signAccessToken(user._id);
    const newRefreshToken = signRefreshToken(user._id);

    // Save new refresh token to user
    user.refreshToken = newRefreshToken;
    await user.save({ validateBeforeSave: false });

    // Set new refresh token as httpOnly cookie
    res.cookie('refreshToken', newRefreshToken, {
      httpOnly: true,
      secure: env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
    });

    // Return response
    res.status(200).json(
      new ApiResponse(200, {
        accessToken: newAccessToken
      }, 'Access token refreshed successfully')
    );
  } catch (error: any) {
    throw new ApiError(401, 'Unauthorized - Invalid or expired refresh token');
  }
});
