import multer from 'multer';
import { ApiError } from '../utils/ApiError.js';

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/svg+xml'
]);

const ALLOWED_PARTICIPANT_FILE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
]);

const storage = multer.memoryStorage();

const imageFileFilter = (req, file, cb) => {
  if (!ALLOWED_IMAGE_MIME_TYPES.has(file.mimetype)) {
    return cb(new ApiError(400, 'Only JPEG, PNG, WebP, GIF, or SVG images are allowed'));
  }
  return cb(null, true);
};

const participantFileFilter = (req, file, cb) => {
  if (!ALLOWED_PARTICIPANT_FILE_TYPES.has(file.mimetype)) {
    return cb(
      new ApiError(400, 'Only PDF, DOC, DOCX, JPG, PNG, or WebP files are allowed')
    );
  }
  return cb(null, true);
};

export const uploadSingleImage = (fieldName) =>
  multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: imageFileFilter
  }).single(fieldName);

export const uploadEventMedia = () =>
  multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: imageFileFilter
  }).fields([
    { name: 'banner', maxCount: 1 },
    { name: 'logo', maxCount: 1 }
  ]);

export const uploadParticipantAttachment = (fieldName = 'file') =>
  multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: participantFileFilter
  }).single(fieldName);

export const uploadParticipantFiles = () =>
  multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024, files: 10 },
    fileFilter: participantFileFilter
  }).any();
