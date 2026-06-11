// src/app.ts
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { env } from './config/env';

// Import middlewares
import { requestLogger } from './middlewares/logger.middleware';

// Import routes
import authRoutes from './routes/auth.routes';
import userRoutes from './routes/user.routes';
import consultationRoutes from './routes/consultation.routes';
import consultationRequestRoutes from './routes/consultationRequest.routes';
import reviewRoutes from './routes/review.routes';
import adminRoutes from './routes/admin.routes';
import uploadRoutes from './routes/upload.routes';

// Import error middleware
import { errorHandler } from './middlewares/error.middleware';

// Initialize express app
const app = express();

// Middlewares
app.use(requestLogger);
app.use(cors({
  origin: env.CLIENT_URL,
  credentials: true
}));
app.use(express.json({ limit: '16kb' }));
app.use(express.urlencoded({ extended: true, limit: '16kb' }));
app.use(cookieParser());

// Health check
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Server is in tip top shape!'
  });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/consultations', consultationRoutes);
app.use('/api/consultation-requests', consultationRequestRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/upload', uploadRoutes);

// Global error handler (must be last middleware)
app.use(errorHandler);

export default app;
