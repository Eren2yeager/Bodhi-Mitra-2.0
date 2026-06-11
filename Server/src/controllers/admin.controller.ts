// src/controllers/admin.controller.ts
import { Request, Response } from 'express';
import { User } from '../models/User.model';
import { Consultation } from '../models/Consultation.model';
import ApiError from '../utils/apiError.utils';
import ApiResponse from '../utils/apiResponse.utils';
import asyncHandler from '../utils/asyncHandler.utils';

/**
 * Get all users (admin only)
 */
export const getAllUsers = asyncHandler(async (req: Request, res: Response) => {
  const { role } = req.query;

  // Build query
  const query: any = {};
  if (role) {
    query.role = role;
  }

  // Fetch users
  const users = await User.find(query).sort({ createdAt: -1 });

  res.status(200).json(
    new ApiResponse(200, users, 'Users fetched successfully')
  );
});

/**
 * Verify a psychologist (admin only)
 */
export const verifyPsychologist = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;

  // Find user
  const user = await User.findById(id);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  // Check if user is a psychologist
  if (user.role !== 'psychologist') {
    throw new ApiError(400, 'Only psychologists can be verified');
  }

  // Update isVerified
  user.isVerified = true;
  await user.save();

  res.status(200).json(
    new ApiResponse(200, user, 'Psychologist verified successfully')
  );
});

/**
 * Suspend a user (admin only)
 */
export const suspendUser = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;

  // Find user
  const user = await User.findById(id);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  // Check if user is suspended
  if (user.isSuspended) {
    throw new ApiError(400, 'User is already suspended');
  }

  user.isSuspended = true;
  await user.save();

  res.status(200).json(
    new ApiResponse(200, user, 'User suspended successfully')
  );
});

/**
 * Delete a user (admin only)
 */
export const deleteUser = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  
  // Find user
  const user = await User.findById(id);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  // Check if user is suspended
  if (user.role === 'admin') {
    throw new ApiError(400, 'User is admin and cannot be deleted');
  }

  // Find and delete user
  const deletedUser = await User.findByIdAndDelete(id);
  if (!deletedUser) {
    throw new ApiError(404, 'User deletion failed');
  }
  



  res.status(200).json(
    new ApiResponse(200, null, 'User deleted successfully')
  );
});

/**
 * Get all consultations (admin only)
 */
export const getAllConsultations = asyncHandler(async (req: Request, res: Response) => {
  const { status, type } = req.query;

  // Build query
  const query: any = {};
  if (status) {
    query.status = status;
  }
  if (type) {
    query.type = type;
  }

  // Fetch consultations
  const consultations = await Consultation.find(query)
    .populate('patientId', 'name avatar email')
    .populate('psychologistId', 'name avatar email')
    .sort({ createdAt: -1 });

  res.status(200).json(
    new ApiResponse(200, consultations, 'Consultations fetched successfully')
  );
});

/**
 * Get admin stats (admin only)
 */
export const getAdminStats = asyncHandler(async (req: Request, res: Response) => {
  // Get counts
  const totalUsers = await User.countDocuments();
  const totalPatients = await User.countDocuments({ role: 'patient' });
  const totalPsychologists = await User.countDocuments({ role: 'psychologist' });
  const totalConsultations = await Consultation.countDocuments();
  const activeConsultations = await Consultation.countDocuments({ status: 'active' });
  const completedConsultations = await Consultation.countDocuments({ status: 'completed' });
  const onlinePsychologists = await User.countDocuments({ role: 'psychologist', isOnline: true });

  res.status(200).json(
    new ApiResponse(200, {
      totalUsers,
      totalPatients,
      totalPsychologists,
      totalConsultations,
      activeConsultations,
      completedConsultations,
      onlinePsychologists
    }, 'Stats fetched successfully')
  );
});
