// src/middlewares/upload.middleware.ts
import { Request, Response, NextFunction } from 'express';
import multer from 'multer';
import cloudinary from '../config/cloudinary';
import ApiError from '../utils/apiError.utils';
import { Readable } from 'stream';
import logger from '../utils/logger.utils';

// Configure multer to use memory storage
const storage = multer.memoryStorage();

/**
 * Filter file types based on use case
 */
const fileFilter = (useCase: 'avatar' | 'chat-image' | 'chat-document') => {
  return (req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
    let allowedTypes: string[];

    switch (useCase) {
      case 'avatar':
        allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
        break;
      case 'chat-image':
        allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
        break;
      case 'chat-document':
        allowedTypes = [
          'application/pdf',
          'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'text/plain'
        ];
        break;
      default:
        return cb(new ApiError(400, 'Invalid use case'));
    }

    logger.debug(`Checking file type: ${file.mimetype} for use case: ${useCase}`);

    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new ApiError(400, `File type not allowed for ${useCase}`));
    }
  };
};

/**
 * Upload file to Cloudinary
 */
export const uploadToCloudinary = async (
  buffer: Buffer,
  folder: string,
  publicId?: string
): Promise<{ secure_url: string; public_id: string }> => {
  logger.debug(`Uploading file to Cloudinary folder: ${folder}`);
  
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        public_id: publicId,
        resource_type: 'auto'
      },
      (error, result) => {
        if (error) {
          logger.error('Cloudinary upload error:', error);
          reject(error);
        } else if (result) {
          logger.debug(`File uploaded successfully: ${result.secure_url}`);
          resolve({ secure_url: result.secure_url, public_id: result.public_id });
        } else {
          reject(new ApiError(500, 'Failed to upload file'));
        }
      }
    );

    Readable.from(buffer).pipe(uploadStream);
  });
};

/**
 * Multer upload middleware
 */
export const createUploadMiddleware = (
  useCase: 'avatar' | 'chat-image' | 'chat-document',
  maxSize: number = 5 * 1024 * 1024 // 5MB default
) => {
  return multer({
    storage,
    fileFilter: fileFilter(useCase),
    limits: { fileSize: maxSize }
  }).single('file');
};

/**
 * Combined middleware: multer + Cloudinary upload
 */
export const uploadFile = (useCase: 'avatar' | 'chat-image' | 'chat-document', maxSize?: number) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      logger.debug(`Starting file upload for use case: ${useCase}`);
      
      // First use multer to handle the file upload
      const upload = createUploadMiddleware(useCase, maxSize);
      await new Promise<void>((resolve, reject) => {
        upload(req, res, (err) => {
          if (err) {
            logger.error('Multer upload error:', err);
            if (err instanceof multer.MulterError) {
              if (err.code === 'LIMIT_FILE_SIZE') {
                reject(new ApiError(400, `File too large. Max size: ${maxSize ? (maxSize / 1024 / 1024).toFixed(0) : '5'}MB`));
              } else {
                reject(new ApiError(400, err.message));
              }
            } else if (err) {
              reject(err);
            } else {
              resolve();
            }
          } else {
            resolve();
          }
        });
      });

      // If no file, continue
      if (!req.file) {
        logger.debug('No file uploaded');
        return next();
      }

      logger.debug(`File received: ${req.file.originalname}, size: ${req.file.size} bytes`);

      // Define folder based on use case
      let folder: string;
      switch (useCase) {
        case 'avatar':
          folder = 'bodhi-mitra/avatars';
          break;
        case 'chat-image':
          folder = 'bodhi-mitra/chat-images';
          break;
        case 'chat-document':
          folder = 'bodhi-mitra/chat-documents';
          break;
      }

      // Upload to Cloudinary
      const result = await uploadToCloudinary(req.file.buffer, folder);

      // Attach result to request
      req.fileUrl = result.secure_url;
      req.filePublicId = result.public_id;

      next();
    } catch (error) {
      next(error);
    }
  };
};
