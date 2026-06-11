// src/controllers/consultation.controller.ts
import { Request, Response } from 'express';
import { Consultation } from '../models/Consultation.model';
import { Message } from '../models/Message.model';
import ApiError from '../utils/apiError.utils';
import ApiResponse from '../utils/apiResponse.utils';
import asyncHandler from '../utils/asyncHandler.utils';

/**
 * Get current user's consultation history
 */
export const getConsultationHistory = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new ApiError(401, 'Unauthorized');
  }

  // Build query based on user role
  const query: any = {};
  if (req.user.role === 'patient') {
    query.patientId = req.user._id;
  } else if (req.user.role === 'psychologist') {
    query.psychologistId = req.user._id;
  } else {
    throw new ApiError(403, 'Forbidden');
  }

  // Fetch consultations
  const consultations = await Consultation.find(query)
    .populate('patientId', 'name avatar')
    .populate('psychologistId', 'name avatar')
    .sort({ createdAt: -1 });

  res.status(200).json(
    new ApiResponse(200, consultations, 'Consultation history fetched successfully')
  );
});

/**
 * Get consultation by ID
 */
export const getConsultationById = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new ApiError(401, 'Unauthorized');
  }

  const { id } = req.params;

  // Find consultation
  const consultation = await Consultation.findById(id)
    .populate('patientId', 'name avatar')
    .populate('psychologistId', 'name avatar');

  if (!consultation) {
    throw new ApiError(404, 'Consultation not found');
  }

  // Check if user is participant
  const isParticipant =
    consultation.patientId._id.toString() === req.user._id.toString() ||
    consultation.psychologistId._id.toString() === req.user._id.toString();

  if (!isParticipant) {
    throw new ApiError(403, 'Forbidden - You are not a participant of this consultation');
  }

  res.status(200).json(
    new ApiResponse(200, consultation, 'Consultation fetched successfully')
  );
});

/**
 * Get messages for a consultation
 */
export const getConsultationMessages = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new ApiError(401, 'Unauthorized');
  }

  const { id } = req.params;

  // Find consultation first to verify access
  const consultation = await Consultation.findById(id);
  if (!consultation) {
    throw new ApiError(404, 'Consultation not found');
  }

  // Check if user is participant
  const isParticipant =
    consultation.patientId.toString() === req.user._id.toString() ||
    consultation.psychologistId.toString() === req.user._id.toString();

  if (!isParticipant) {
    throw new ApiError(403, 'Forbidden - You are not a participant of this consultation');
  }

  // Fetch messages with pagination
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 50;
  const skip = (page - 1) * limit;

  const messages = await Message.find({ consultationId: id })
    .populate('senderId', 'name avatar')
    .sort({ createdAt: 1 })
    .skip(skip)
    .limit(limit);

  res.status(200).json(
    new ApiResponse(200, messages, 'Messages fetched successfully')
  );
});

/**
 * Update consultation notes (psychologist only)
 */
export const updateConsultationNotes = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new ApiError(401, 'Unauthorized');
  }

  const { id } = req.params;
  const { notes } = req.body;

  // Find consultation
  const consultation = await Consultation.findById(id);
  if (!consultation) {
    throw new ApiError(404, 'Consultation not found');
  }

  // Check if user is the psychologist
  if (consultation.psychologistId.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Forbidden - Only the psychologist can update notes');
  }

  // Check if consultation is active
  // if (consultation.status !== 'active') {
  //   throw new ApiError(400, 'Cannot update notes for inactive consultation');
  // }

  // Update notes
  consultation.notes = notes;
  await consultation.save();

  res.status(200).json(
    new ApiResponse(200, consultation, 'Consultation notes updated successfully')
  );
});


// i think i should check for the consultation is in active status before updating notes
// if not, throw an error
// if yes, update the notes
