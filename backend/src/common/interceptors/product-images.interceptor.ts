import { BadRequestException } from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { diskStorage } from 'multer';
import { randomUUID } from 'node:crypto';

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const MAX_FILES = 10;

const UPLOAD_DIR = join(process.cwd(), 'uploads', 'products');
mkdirSync(UPLOAD_DIR, { recursive: true });

const ALLOWED_MIME_TYPES: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

export const ProductImagesInterceptor = FilesInterceptor('images', MAX_FILES, {
  storage: diskStorage({
    destination: UPLOAD_DIR,
    filename: (_req, file, callback) => {
      callback(null, `${randomUUID()}${ALLOWED_MIME_TYPES[file.mimetype]}`);
    },
  }),
  limits: { fileSize: MAX_FILE_SIZE, files: MAX_FILES },
  fileFilter: (_req, file, callback) => {
    if (!ALLOWED_MIME_TYPES[file.mimetype]) {
      return callback(
        new BadRequestException('Chỉ chấp nhận ảnh JPEG, PNG hoặc WebP'),
        false,
      );
    }
    callback(null, true);
  },
});
