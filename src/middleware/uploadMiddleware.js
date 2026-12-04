import multer from 'multer';
import sharp from 'sharp';
import path from 'node:path';
import fs from 'node:fs/promises';
import crypto from 'node:crypto';
import AppError from '../utils/AppError.js';

const multerStorage = multer.memoryStorage();

const multerFilter = (req, file, cb) => {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];

  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(
      new AppError('Please upload only JPEG, PNG, or WebP images.', 400),
      false,
    );
  }
};

const upload = multer({
  storage: multerStorage,
  fileFilter: multerFilter,
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },
});

export const uploadUserPhoto = upload.single('photo');

export const resizeUserPhoto = async (req, res, next) => {
  if (!req.file) return next();

  const uploadDir = path.resolve('public/img/users');

  await fs.mkdir(uploadDir, { recursive: true });

  const filename = `user-${req.user.id}-${crypto.randomUUID()}.jpeg`;

  const outputPath = path.join(uploadDir, filename);

  try {
    await sharp(req.file.buffer)
      .rotate()
      .resize(500, 500, {
        fit: 'cover',
        position: 'centre',
      })
      .jpeg({ quality: 90 })
      .toFile(outputPath);

    req.file.filename = filename;
    req.file.outputPath = outputPath;

    next();
  } catch (error) {
    await fs.unlink(outputPath).catch(() => {});
    next(new AppError('Invalid or corrupted image file.', 400));
  }
};
