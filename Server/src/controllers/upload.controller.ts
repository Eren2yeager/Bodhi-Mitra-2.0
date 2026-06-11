// src/controllers/upload.controller.ts
import { Request, Response } from 'express';
import ApiResponse from '../utils/apiResponse.utils';
import asyncHandler from '../utils/asyncHandler.utils';
import ApiError from '../utils/apiError.utils';

/**
 * Upload a chat file (image or document)
 */
export const uploadChatFile = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new ApiError(401, 'Unauthorized');
  }

  if (!req.fileUrl) {
    throw new ApiError(400, 'No file uploaded');
  }

  // Return the file URL and original name
  res.status(200).json(
    new ApiResponse(
      200,
      {
        fileUrl: req.fileUrl,
        fileName: req.file?.originalname
      },
      'File uploaded successfully'
    )
  );
});
