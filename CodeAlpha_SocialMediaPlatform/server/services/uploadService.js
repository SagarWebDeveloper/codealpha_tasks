import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { cloudinary, isCloudinaryConfigured } from '../config/cloudinary.js';
import { env } from '../config/env.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadsDir = path.resolve(__dirname, '..', 'uploads');

const extensionFor = (file) => {
  const fromName = path.extname(file.originalname || '').toLowerCase();
  if (fromName) return fromName;
  const map = {
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
    'image/gif': '.gif',
    'image/avif': '.avif',
  };
  return map[file.mimetype] || '.bin';
};

const uploadToCloudinary = (buffer, { folder, resourceType = 'image' }) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: `${env.cloudinary.folder}/${folder}`, resource_type: resourceType },
      (error, result) => {
        if (error) return reject(error);
        resolve({ url: result.secure_url, publicId: result.public_id });
      },
    );
    stream.end(buffer);
  });

export const uploadBuffer = async (file, { folder = 'misc' } = {}) => {
  if (!file?.buffer) return null;

  if (isCloudinaryConfigured) {
    return uploadToCloudinary(file.buffer, { folder });
  }

  await fs.mkdir(uploadsDir, { recursive: true });
  const fileName = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${extensionFor(file)}`;
  await fs.writeFile(path.join(uploadsDir, fileName), file.buffer);
  return { url: `/uploads/${fileName}`, publicId: fileName };
};

export const deleteAsset = async ({ publicId, url } = {}) => {
  try {
    if (!publicId && !url) return;
    if (isCloudinaryConfigured && publicId && !url?.startsWith('/uploads/')) {
      await cloudinary.uploader.destroy(publicId);
      return;
    }
    const fileName = publicId || path.basename(url || '');
    if (fileName && fileName !== '.gitkeep') {
      await fs.unlink(path.join(uploadsDir, fileName));
    }
  } catch (error) {
    // Deleting a missing asset should never break the request.
    // eslint-disable-next-line no-console
    console.warn('[upload] Failed to delete asset:', error.message);
  }
};

export const uploadsDirectory = uploadsDir;
