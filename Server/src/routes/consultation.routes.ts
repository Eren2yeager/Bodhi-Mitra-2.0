// src/routes/consultation.routes.ts
import { Router } from 'express';
import {
  getConsultationHistory,
  getConsultationById,
  getConsultationMessages,
  updateConsultationNotes
} from '../controllers/consultation.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { allowRoles } from '../middlewares/role.middleware';

const router = Router();

// All consultation routes require authentication
router.use(authenticate);

// Routes
router.get('/history', getConsultationHistory);
router.get('/:id', getConsultationById);
router.get('/:id/messages', getConsultationMessages);
router.patch('/:id/notes', allowRoles('psychologist'), updateConsultationNotes);

export default router;
