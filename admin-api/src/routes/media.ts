import { Router, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate, createActivityLog, AuthRequest } from '../middleware/auth.js';
import { upload, generateThumbnail, getImageDimensions } from '../middleware/upload.js';
import path from 'path';
import fs from 'fs';

const router = Router();
const prisma = new PrismaClient();

const UPLOAD_DIR = process.env.UPLOAD_DIR || 'uploads';

router.get('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 30;
    const skip = (page - 1) * limit;

    const where: Record<string, any> = {};

    if (req.query.folder) {
      where.folder = req.query.folder as string;
    }
    if (req.query.mimeType) {
      where.mimeType = { startsWith: req.query.mimeType as string };
    }
    if (req.query.search) {
      where.OR = [
        { originalName: { contains: req.query.search as string } },
        { altText: { contains: req.query.search as string } },
      ];
    }

    const [media, total] = await Promise.all([
      prisma.media.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, name: true } },
          article: { select: { id: true, title: true } },
        },
      }),
      prisma.media.count({ where }),
    ]);

    const folders = await prisma.media.groupBy({
      by: ['folder'],
      _count: { id: true },
    });

    res.json({
      media,
      folders: folders.map((f) => ({
        name: f.folder,
        count: f._count.id,
      })),
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        hasNext: page * limit < total,
        hasPrev: page > 1,
      },
    });
  } catch (error) {
    console.error('List media error:', error);
    res.status(500).json({ message: 'Failed to fetch media' });
  }
});

router.post('/upload', authenticate, upload.single('file'), async (req: AuthRequest, res: Response) => {
  try {
    if (!req.file) {
      res.status(400).json({ message: 'No file uploaded' });
      return;
    }

    const file = req.file;
    const filePath = path.resolve(UPLOAD_DIR, file.filename);

    const dimensions = await getImageDimensions(filePath);
    const thumbnailName = await generateThumbnail(filePath);

    const media = await prisma.media.create({
      data: {
        filename: file.filename,
        originalName: file.originalname,
        mimeType: file.mimetype,
        size: file.size,
        width: dimensions?.width || null,
        height: dimensions?.height || null,
        altText: req.body.altText || '',
        caption: req.body.caption || '',
        folder: req.body.folder || 'default',
        url: `/${UPLOAD_DIR}/${file.filename}`,
        thumbnailUrl: thumbnailName ? `/${UPLOAD_DIR}/${thumbnailName}` : null,
        userId: req.user!.id,
        articleId: req.body.articleId || null,
      },
    });

    await createActivityLog(
      req.user!.id,
      'UPLOAD_MEDIA',
      'Media',
      media.id,
      `Uploaded file: ${file.originalname}`,
      req.ip
    );

    res.status(201).json({ message: 'File uploaded', media });
  } catch (error) {
    console.error('Upload media error:', error);
    res.status(500).json({ message: 'File upload failed' });
  }
});

router.post('/upload/bulk', authenticate, upload.array('files', 20), async (req: AuthRequest, res: Response) => {
  try {
    const files = req.files as Express.Multer.File[];
    if (!files || files.length === 0) {
      res.status(400).json({ message: 'No files uploaded' });
      return;
    }

    const results = [];
    for (const file of files) {
      const filePath = path.resolve(UPLOAD_DIR, file.filename);
      const dimensions = await getImageDimensions(filePath);
      const thumbnailName = await generateThumbnail(filePath);

      const media = await prisma.media.create({
        data: {
          filename: file.filename,
          originalName: file.originalname,
          mimeType: file.mimetype,
          size: file.size,
          width: dimensions?.width || null,
          height: dimensions?.height || null,
          folder: 'default',
          url: `/${UPLOAD_DIR}/${file.filename}`,
          thumbnailUrl: thumbnailName ? `/${UPLOAD_DIR}/${thumbnailName}` : null,
          userId: req.user!.id,
        },
      });

      results.push(media);
    }

    await createActivityLog(
      req.user!.id,
      'UPLOAD_BULK_MEDIA',
      'Media',
      null as any,
      `Uploaded ${files.length} files`,
      req.ip
    );

    res.status(201).json({ message: `${files.length} files uploaded`, media: results });
  } catch (error) {
    console.error('Bulk upload error:', error);
    res.status(500).json({ message: 'Bulk upload failed' });
  }
});

router.delete('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const existing = await prisma.media.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      res.status(404).json({ message: 'Media not found' });
      return;
    }

    const filePath = path.resolve(UPLOAD_DIR, existing.filename);
    try {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
      if (existing.thumbnailUrl) {
        const thumbPath = path.resolve(UPLOAD_DIR, path.basename(existing.thumbnailUrl));
        if (fs.existsSync(thumbPath)) {
          fs.unlinkSync(thumbPath);
        }
      }
    } catch (fsError) {
      console.error('File deletion error:', fsError);
    }

    await prisma.media.delete({ where: { id: req.params.id } });

    await createActivityLog(
      req.user!.id,
      'DELETE_MEDIA',
      'Media',
      req.params.id,
      `Deleted file: ${existing.originalName}`,
      req.ip
    );

    res.json({ message: 'Media deleted' });
  } catch (error) {
    console.error('Delete media error:', error);
    res.status(500).json({ message: 'Failed to delete media' });
  }
});

router.put('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const existing = await prisma.media.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      res.status(404).json({ message: 'Media not found' });
      return;
    }

    const { altText, caption, folder } = req.body;
    const data: Record<string, any> = {};

    if (altText !== undefined) data.altText = altText;
    if (caption !== undefined) data.caption = caption;
    if (folder !== undefined) data.folder = folder;

    const media = await prisma.media.update({
      where: { id: req.params.id },
      data,
    });

    res.json({ message: 'Media updated', media });
  } catch (error) {
    console.error('Update media error:', error);
    res.status(500).json({ message: 'Failed to update media' });
  }
});

export default router;
