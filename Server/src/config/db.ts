// src/config/db.ts
import mongoose from 'mongoose';
import { env } from './env';
import logger from '../utils/logger.utils';

/**
 * Connect to MongoDB database
 */
const connectDB = async (): Promise<void> => {
  try {
    const connectionInstance = await mongoose.connect(env.MONGODB_URI);
    logger.info(`MongoDB connected! DB Host: ${connectionInstance.connection.host}`);
  } catch (error) {
    logger.error('MongoDB connection error:', error);
    process.exit(1);
  }
};

export default connectDB;
