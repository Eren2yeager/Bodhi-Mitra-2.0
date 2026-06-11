// src/routes/consultationRequest.routes.ts
import { Router } from 'express';
import {
  createConsultationRequest,
  getMyConsultationRequests,
  cancelConsultationRequest,
  getIncomingConsultationRequests,
  acceptConsultationRequest,
  declineConsultationRequest
} from '../controllers/consultationRequest.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { allowRoles } from '../middlewares/role.middleware';

const router = Router();

// All routes require authentication
router.use(authenticate);

// Patient routes
router.post('/', allowRoles('patient'), createConsultationRequest);
router.get('/my', allowRoles('patient'), getMyConsultationRequests);
router.delete('/:id', allowRoles('patient'), cancelConsultationRequest);

// Psychologist routes
router.get('/incoming', allowRoles('psychologist'), getIncomingConsultationRequests);
router.patch('/:id/accept', allowRoles('psychologist'), acceptConsultationRequest);
router.patch('/:id/decline', allowRoles('psychologist'), declineConsultationRequest);

export default router;
