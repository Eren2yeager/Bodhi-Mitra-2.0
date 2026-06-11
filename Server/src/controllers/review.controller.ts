// src/controllers/review.controller.ts
import { Request, Response } from 'express';
import { Review } from '../models/Review.model';
import { Consultation } from '../models/Consultation.model';
import ApiError from '../utils/apiError.utils';
import ApiResponse from '../utils/apiResponse.utils';
import asyncHandler from '../utils/asyncHandler.utils';

/**
 * Create a new review (patient only)
 */
export const createReview = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new ApiError(401, 'Unauthorized');
  }

  if (req.user.role !== 'patient') {
    throw new ApiError(403, 'Forbidden - Only patients can create reviews');
  }

  const { consultationId, rating, comment } = req.body;

  // Check if consultation exists
  const consultation = await Consultation.findById(consultationId);
  if (!consultation) {
    throw new ApiError(404, 'Consultation not found');
  }

  // Check if user was the patient in this consultation
  if (consultation.patientId.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Forbidden - You were not a participant of this consultation');
  }

  // Check if consultation is completed
  if (consultation.status !== 'completed') {
    throw new ApiError(400, 'You can only review completed consultations');
  }

  // Check if review already exists for this consultation
  const existingReview = await Review.findOne({ consultationId });
  if (existingReview) {
    throw new ApiError(400, 'You have already reviewed this consultation');
  }

  // Create review
  const review = await Review.create({
    consultationId,
    patientId: req.user._id,
    psychologistId: consultation.psychologistId,
    rating,
    comment
  });

  // Populate
  await review.populate('patientId', 'name avatar');
  await review.populate('psychologistId', 'name avatar');

  res.status(201).json(
    new ApiResponse(201, review, 'Review created successfully')
  );
});

/**
 * Get reviews for a psychologist
 */
export const getPsychologistReviews = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;

  // Get reviews with pagination
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 10;
  const skip = (page - 1) * limit;

  const reviews = await Review.find({ psychologistId: id })
    .populate('patientId', 'name avatar')
    .populate('psychologistId', 'name avatar')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  const total = await Review.countDocuments({ psychologistId: id });

  res.status(200).json(
    new ApiResponse(200, {
      reviews,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    }, 'Reviews fetched successfully')
  );
});

/**
 * Check if patient has reviewed a consultation
 */
export const getConsultationReview = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new ApiError(401, 'Unauthorized');
  }

  const { id } = req.params;

  // Check if consultation exists
  const consultation = await Consultation.findById(id);
  if (!consultation) {
    throw new ApiError(404, 'Consultation not found');
  }

  // Check if user was a participant
  const isParticipant =
    consultation.patientId.toString() === req.user._id.toString() ||
    consultation.psychologistId.toString() === req.user._id.toString();

  if (!isParticipant) {
    throw new ApiError(403, 'Forbidden - You are not a participant of this consultation');
  }

  // Find review
  const review = await Review.findOne({ consultationId: id })
    .populate('patientId', 'name avatar')
    .populate('psychologistId', 'name avatar');

  res.status(200).json(
    new ApiResponse(200, review, 'Review fetched successfully')
  );
});
