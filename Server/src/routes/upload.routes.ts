// src/routes/upload.routes.ts
import { Router } from 'express';
import { uploadChatFile } from '../controllers/upload.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { uploadFile } from '../middlewares/upload.middleware';

const router = Router();

// Private routes (require authentication)
router.post('/chat/image', authenticate, uploadFile('chat-image', 10 * 1024 * 1024), uploadChatFile); // 10MB max
router.post('/chat/document', authenticate, uploadFile('chat-document', 25 * 1024 * 1024), uploadChatFile); // 25MB max

export default router;
