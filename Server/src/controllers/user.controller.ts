// src/controllers/user.controller.ts
import { Request, Response } from 'express';
import { User } from '../models/User.model';
import ApiError from '../utils/apiError.utils';
import ApiResponse from '../utils/apiResponse.utils';
import asyncHandler from '../utils/asyncHandler.utils';
import cloudinary from '../config/cloudinary';
import logger from '../utils/logger.utils';

/**
 * Get current user profile
 */
export const getCurrentUser = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new ApiError(401, 'Unauthorized');
  }

  res.status(200).json(
    new ApiResponse(200, req.user, 'User profile fetched successfully')
  );
});

/**
 * Update current user profile
 */
export const updateCurrentUser = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new ApiError(401, 'Unauthorized');
  }

  const { name, bio, specializations } = req.body;

  // Prepare update data
  const updateData: any = {};
  if (name) updateData.name = name;
  if (bio !== undefined) updateData.bio = bio;
  if (specializations) updateData.specializations = specializations;

  logger.debug(`Updating user ${req.user._id} with data:`, updateData);

  // Update user
  const updatedUser = await User.findByIdAndUpdate(
    req.user._id,
    updateData,
    { new: true, runValidators: true }
  );

  res.status(200).json(
    new ApiResponse(200, updatedUser, 'User profile updated successfully')
  );
});

/**
 * Get all verified psychologists
 */
export const getPsychologists = asyncHandler(async (req: Request, res: Response) => {
  const { online, specialization } = req.query;

  // Build query
  const query: any = { role: 'psychologist', isVerified: true };

  if (online === 'true') {
    query.isOnline = true;
  }

  if (specialization && typeof specialization === 'string') {
    query.specializations = { $in: [specialization] };
  }

  logger.debug('Fetching psychologists with query:', query);

  // Fetch psychologists
  const psychologists = await User.find(query).sort({ averageRating: -1 });

  res.status(200).json(
    new ApiResponse(200, psychologists, 'Psychologists fetched successfully')
  );
});

/**
 * Update user avatar
 */
export const updateAvatar = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new ApiError(401, 'Unauthorized');
  }

  if (!req.fileUrl) {
    throw new ApiError(400, 'No file uploaded');
  }

  logger.debug(`Updating avatar for user ${req.user._id}`);

  // If user already has an avatar, delete the old one from Cloudinary
  if (req.user.avatar) {
    // Extract public ID from the URL
    const publicId = req.user.avatar.split('/').pop()?.split('.')[0];
    if (publicId) {
      try {
        logger.debug(`Deleting old avatar with public ID: ${publicId}`);
        await cloudinary.uploader.destroy(`bodhi-mitra/avatars/${publicId}`);
      } catch (error) {
        logger.error('Error deleting old avatar:', error);
      }
    }
  }

  // Update user with new avatar
  const updatedUser = await User.findByIdAndUpdate(
    req.user._id,
    { avatar: req.fileUrl },
    { new: true, runValidators: true }
  );

  res.status(200).json(
    new ApiResponse(200, updatedUser, 'Avatar updated successfully')
  );
});

/**
 * Get psychologist by ID
 */
export const getPsychologistById = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;

  logger.debug(`Fetching psychologist with ID: ${id}`);

  const psychologist = await User.findOne({
    _id: id,
    role: 'psychologist',
    isVerified: true
  });

  if (!psychologist) {
    throw new ApiError(404, 'Psychologist not found');
  }

  res.status(200).json(
    new ApiResponse(200, psychologist, 'Psychologist fetched successfully')
  );
});
