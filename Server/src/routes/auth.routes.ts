// src/routes/auth.routes.ts
import { Router } from 'express';
import { register, login, logout, refreshAccessToken } from '../controllers/auth.controller';
import { authenticate } from '../middlewares/auth.middleware';

const router = Router();

// Public routes
router.post('/register', register);
router.post('/login', login);
router.post('/refresh-token', refreshAccessToken);

// Private routes (require authentication)
router.post('/logout', authenticate, logout);

export default router;
