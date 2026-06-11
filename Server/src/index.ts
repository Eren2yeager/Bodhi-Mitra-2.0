// src/index.ts
import dotenv from 'dotenv';
import { env } from './config/env';
import connectDB from './config/db';
import app from './app';
import { createServer } from 'http';
import { initializeSocket } from './socket';
import logger from './utils/logger.utils';

// Load env vars
dotenv.config();

// Validate env vars are loaded (env.ts does this on import)

// Connect to DB first
connectDB()
  .then(() => {
    // Create HTTP server
    const server = createServer(app);

    // Initialize Socket.io
    initializeSocket(server);

    // Start server
    server.listen(env.PORT, () => {
      logger.info(`Server running on http://localhost:${env.PORT} in ${env.NODE_ENV} mode`);
    });

    // Handle unhandled promise rejections
    process.on('unhandledRejection', (err: any) => {
      logger.error('UNHANDLED REJECTION! Shutting down...', err);
      server.close(() => {
        process.exit(1);
      });
    });
  })
  .catch((err) => {
    logger.error('Failed to connect to database:', err);
    process.exit(1);
  });
