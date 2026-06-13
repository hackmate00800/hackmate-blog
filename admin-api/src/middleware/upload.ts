import multer from 'multer';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import sharp from 'sharp';
import fs from 'fs';

const UPLOAD_DIR = process.env.UPLOAD_DIR || 'uploads';

const fullUploadPath = path.resolve(UPLOAD_DIR);

if (!fs.existsSync(fullUploadPath)) {
  fs.mkdirSync(fullUploadPath, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, fullUploadPath);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const uniqueName = `${uuidv4()}${ext}`;
    cb(null, uniqueName);
  },
});

const fileFilter = (_req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const allowedMimes = [
    'image/jpeg',
    'image/png',
    'image/svg+xml',
    'image/gif',
    'image/webp',
  ];
  if (allowedMimes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Only image files (jpg, png, svg, gif, webp) are allowed'));
  }
};

export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024,
  },
});

export async function generateThumbnail(filePath: string, width: number = 300): Promise<string | null> {
  try {
    const ext = path.extname(filePath).toLowerCase();
    if (ext === '.svg') return null;

    const thumbnailName = `thumb_${path.basename(filePath)}`;
    const thumbnailPath = path.join(path.dirname(filePath), thumbnailName);

    await sharp(filePath)
      .resize(width, undefined, { fit: 'cover', withoutEnlargement: true })
      .toFile(thumbnailPath);

    return thumbnailName;
  } catch (error) {
    console.error('Thumbnail generation failed:', error);
    return null;
  }
}

export async function getImageDimensions(filePath: string): Promise<{ width: number; height: number } | null> {
  try {
    const metadata = await sharp(filePath).metadata();
    if (metadata.width && metadata.height) {
      return { width: metadata.width, height: metadata.height };
    }
    return null;
  } catch {
    return null;
  }
}
