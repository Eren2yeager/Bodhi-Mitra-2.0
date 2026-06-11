// src/controllers/consultationRequest.controller.ts
import { Request, Response } from 'express';
import { ConsultationRequest } from '../models/ConsultationRequest.model';
import { Consultation } from '../models/Consultation.model';
import { User } from '../models/User.model';
import ApiError from '../utils/apiError.utils';
import ApiResponse from '../utils/apiResponse.utils';
import asyncHandler from '../utils/asyncHandler.utils';

/**
 * Create a new consultation request (patient only)
 */
export const createConsultationRequest = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new ApiError(401, 'Unauthorized');
  }

  if (req.user.role !== 'patient') {
    throw new ApiError(403, 'Forbidden - Only patients can create consultation requests');
  }

  const { psychologistId, type, message } = req.body;

  // Check if psychologist exists and is verified
  const psychologist = await User.findOne({
    _id: psychologistId, role: 'psychologist', isVerified: true });
  if (!psychologist) {
    throw new ApiError(404, 'Psychologist not found or not verified');
  }

  // Check if patient already has a pending request
  const existingPendingRequest = await ConsultationRequest.findOne({
    patientId: req.user._id,
    status: 'pending'
  });

  if (existingPendingRequest) {
    throw new ApiError(400, 'You already have a pending request. Cancel it before sending a new one.');
  }

  // Create request
  const consultationRequest = await ConsultationRequest.create({
    patientId: req.user._id,
    psychologistId,
    type,
    message
  });

  // Populate patient and psychologist
  await consultationRequest.populate('patientId', 'name avatar');
  await consultationRequest.populate('psychologistId', 'name avatar');

  res.status(201).json(
    new ApiResponse(201, consultationRequest, 'Consultation request created successfully')
  );
});

/**
 * Get current user's consultation requests (patient)
 */
export const getMyConsultationRequests = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new ApiError(401, 'Unauthorized');
  }

  if (req.user.role !== 'patient') {
    throw new ApiError(403, 'Forbidden');
  }

  const requests = await ConsultationRequest.find({ patientId: req.user._id })
    .populate('patientId', 'name avatar')
    .populate('psychologistId', 'name avatar')
    .sort({ createdAt: -1 });

  res.status(200).json(
    new ApiResponse(200, requests, 'Consultation requests fetched successfully')
  );
});

/**
 * Cancel a pending consultation request (patient only)
 */
export const cancelConsultationRequest = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new ApiError(401, 'Unauthorized');
  }

  if (req.user.role !== 'patient') {
    throw new ApiError(403, 'Forbidden');
  }

  const { id } = req.params;

  // Find request
  const consultationRequest = await ConsultationRequest.findById(id);
  if (!consultationRequest) {
    throw new ApiError(404, 'Consultation request not found');
  }

  // Check if request belongs to current user
  if (consultationRequest.patientId.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Forbidden');
  }

  // Check if request is pending
  if (consultationRequest.status !== 'pending') {
    throw new ApiError(400, 'Only pending requests can be cancelled');
  }

  // Update status
  consultationRequest.status = 'expired';
  await consultationRequest.save();

  res.status(200).json(
    new ApiResponse(200, null, 'Consultation request cancelled successfully')
  );
});

/**
 * Get incoming consultation requests (psychologist only)
 */
export const getIncomingConsultationRequests = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new ApiError(401, 'Unauthorized');
  }

  if (req.user.role !== 'psychologist') {
    throw new ApiError(403, 'Forbidden');
  }

  const requests = await ConsultationRequest.find({
    psychologistId: req.user._id,
    status: 'pending'
  })
    .populate('patientId', 'name avatar')
    .populate('psychologistId', 'name avatar')
    .sort({ createdAt: -1 });

  res.status(200).json(
    new ApiResponse(200, requests, 'Incoming consultation requests fetched successfully')
  );
});

/**
 * Accept a consultation request (psychologist only)
 */
export const acceptConsultationRequest = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new ApiError(401, 'Unauthorized');
  }

  if (req.user.role !== 'psychologist') {
    throw new ApiError(403, 'Forbidden');
  }

  const { id } = req.params;

  // Find request
  const consultationRequest = await ConsultationRequest.findById(id);
  if (!consultationRequest) {
    throw new ApiError(404, 'Consultation request not found');
  }

  // Check if request is for current psychologist
  if (consultationRequest.psychologistId.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Forbidden');
  }

  // Check if request is pending
  if (consultationRequest.status !== 'pending') {
    throw new ApiError(400, 'Only pending requests can be accepted');
  }

  // Update request status
  consultationRequest.status = 'accepted';
  await consultationRequest.save();

  // Create consultation
  const consultation = await Consultation.create({
    patientId: consultationRequest.patientId,
    psychologistId: consultationRequest.psychologistId,
    type: consultationRequest.type,
    status: 'pending'
  });

  // Populate consultation
  await consultation.populate('patientId', 'name avatar');
  await consultation.populate('psychologistId', 'name avatar');

  res.status(200).json(
    new ApiResponse(200, consultation, 'Consultation request accepted and consultation created')
  );
});

/**
 * Decline a consultation request (psychologist only)
 */
export const declineConsultationRequest = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new ApiError(401, 'Unauthorized');
  }

  if (req.user.role !== 'psychologist') {
    throw new ApiError(403, 'Forbidden');
  }

  const { id } = req.params;

  // Find request
  const consultationRequest = await ConsultationRequest.findById(id);
  if (!consultationRequest) {
    throw new ApiError(404, 'Consultation request not found');
  }

  // Check if request is for current psychologist
  if (consultationRequest.psychologistId.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Forbidden');
  }

  // Check if request is pending
  if (consultationRequest.status !== 'pending') {
    throw new ApiError(400, 'Only pending requests can be declined');
  }

  // Update status
  consultationRequest.status = 'declined';
  await consultationRequest.save();

  res.status(200).json(
    new ApiResponse(200, null, 'Consultation request declined successfully')
  );
});
