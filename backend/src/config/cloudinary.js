import { v2 as cloudinary } from 'cloudinary';
import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { env } from './env.js';
import { ApiError } from '../utils/ApiError.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const LOCAL_UPLOADS_DIR = path.resolve(__dirname, '../../uploads');

export const isCloudinaryConfigured = () => {
  return Boolean(
    env.CLOUDINARY_CLOUD_NAME &&
      env.CLOUDINARY_API_KEY &&
      env.CLOUDINARY_API_SECRET
  );
};

if (isCloudinaryConfigured()) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET
  });
}

const MIME_TO_EXT = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/svg+xml': '.svg',
  'application/pdf': '.pdf',
  'application/msword': '.doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx'
};

export const uploadBufferToCloudinary = (buffer, folder = 'eventflow', resourceType = 'image') => {
  return new Promise((resolve, reject) => {
    const options =
      resourceType === 'image'
        ? {
            folder,
            resource_type: 'image',
            transformation: [{ quality: 'auto', fetch_format: 'auto' }]
          }
        : {
            folder,
            resource_type: 'auto'
          };

    const stream = cloudinary.uploader.upload_stream(options, (error, result) => {
      if (error) return reject(error);
      return resolve({
        url: result.secure_url,
        publicId: result.public_id
      });
    });

    stream.end(buffer);
  });
};

export const uploadImageAsset = async (file, folder = 'eventflow', resourceType = 'image') => {
  if (!file) return null;

  if (isCloudinaryConfigured()) {
    return uploadBufferToCloudinary(file.buffer, folder, resourceType);
  }

  if (env.NODE_ENV === 'production') {
    throw new ApiError(
      503,
      'File upload service (Cloudinary) is not configured on the server.'
    );
  }

  const safeFolder = folder.replace(/[^a-zA-Z0-9/_-]/g, '');
  const targetDir = path.join(LOCAL_UPLOADS_DIR, safeFolder);
  await fs.mkdir(targetDir, { recursive: true });

  const ext = MIME_TO_EXT[file.mimetype] || '.bin';
  const filename = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
  const fullPath = path.join(targetDir, filename);

  await fs.writeFile(fullPath, file.buffer);

  const relativeUrl = `/uploads/${safeFolder}/${filename}`;
  return {
    url: relativeUrl,
    publicId: `local:${safeFolder}/${filename}`
  };
};

export const deleteFromCloudinary = async (publicId) => {
  if (!publicId) return null;

  if (publicId.startsWith('local:')) {
    const rel = publicId.slice('local:'.length);
    const fullPath = path.join(LOCAL_UPLOADS_DIR, rel);
    await fs.unlink(fullPath).catch(() => null);
    return null;
  }

  if (!isCloudinaryConfigured()) return null;
  return cloudinary.uploader.destroy(publicId);
};

export default cloudinary;
