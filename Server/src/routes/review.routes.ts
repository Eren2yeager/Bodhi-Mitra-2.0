// src/routes/review.routes.ts
import { Router } from 'express';
import {
  createReview,
  getPsychologistReviews,
  getConsultationReview
} from '../controllers/review.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { allowRoles } from '../middlewares/role.middleware';

const router = Router();

// Public routes
router.get('/psychologist/:id', getPsychologistReviews);

// Private routes
router.get('/consultation/:id', authenticate, getConsultationReview);
router.post('/', authenticate, allowRoles('patient'), createReview);

export default router;
