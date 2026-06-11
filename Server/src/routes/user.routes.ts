// src/routes/user.routes.ts
import { Router } from 'express';
import {
  getCurrentUser,
  updateCurrentUser,
  getPsychologists,
  getPsychologistById,
  updateAvatar
} from '../controllers/user.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { uploadFile } from '../middlewares/upload.middleware';

const router = Router();

// Public routes
router.get('/psychologists', getPsychologists);
router.get('/psychologists/:id', getPsychologistById);

// Private routes (require authentication)
router.get('/me', authenticate, getCurrentUser);
router.patch('/me', authenticate, updateCurrentUser);
router.patch('/me/avatar', authenticate, uploadFile('avatar', 2 * 1024 * 1024), updateAvatar); // 2MB max

export default router;
