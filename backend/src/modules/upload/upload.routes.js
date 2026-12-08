import { Router } from 'express';
import { authenticateOrganization } from '../../middleware/auth.middleware.js';
import { uploadSingleImage } from '../../middleware/upload.middleware.js';
import { uploadImageAsset } from '../../config/cloudinary.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/ApiResponse.js';
import { ApiError } from '../../utils/ApiError.js';

const router = Router();

router.post(
  '/image',
  authenticateOrganization,
  uploadSingleImage('image'),
  asyncHandler(async (req, res) => {
    if (!req.file) {
      throw new ApiError(400, 'Please select an image file to upload');
    }
    const asset = await uploadImageAsset(req.file, 'eventflow/assets');
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Image uploaded successfully',
      data: asset
    });
  })
);

export default router;
