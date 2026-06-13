import { Router, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate, createActivityLog, AuthRequest } from '../middleware/auth.js';

const router = Router();
const prisma = new PrismaClient();

function extractYoutubeId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=)([a-zA-Z0-9_-]{11})/,
    /(?:youtu\.be\/)([a-zA-Z0-9_-]{11})/,
    /(?:youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
    /(?:youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
  ];

  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  return null;
}

router.get('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const skip = (page - 1) * limit;

    const [videos, total] = await Promise.all([
      prisma.video.findMany({
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, name: true } },
        },
      }),
      prisma.video.count(),
    ]);

    res.json({
      videos,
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
    console.error('List videos error:', error);
    res.status(500).json({ message: 'Failed to fetch videos' });
  }
});

router.post('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { title, youtubeUrl, description } = req.body;

    if (!title || !youtubeUrl) {
      res.status(400).json({ message: 'Title and YouTube URL are required' });
      return;
    }

    const youtubeId = extractYoutubeId(youtubeUrl);
    if (!youtubeId) {
      res.status(400).json({ message: 'Invalid YouTube URL' });
      return;
    }

    const embedUrl = `https://www.youtube.com/embed/${youtubeId}`;
    const thumbnail = `https://img.youtube.com/vi/${youtubeId}/maxresdefault.jpg`;

    const video = await prisma.video.create({
      data: {
        title,
        description,
        youtubeId,
        youtubeUrl,
        thumbnail,
        embedUrl,
        userId: req.user!.id,
      },
    });

    await createActivityLog(
      req.user!.id,
      'ADD_VIDEO',
      'Video',
      video.id,
      `Added video: ${title}`,
      req.ip
    );

    res.status(201).json({ message: 'Video added', video });
  } catch (error) {
    console.error('Create video error:', error);
    res.status(500).json({ message: 'Failed to add video' });
  }
});

router.delete('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const existing = await prisma.video.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      res.status(404).json({ message: 'Video not found' });
      return;
    }

    await prisma.video.delete({ where: { id: req.params.id } });

    await createActivityLog(
      req.user!.id,
      'DELETE_VIDEO',
      'Video',
      req.params.id,
      `Deleted video: ${existing.title}`,
      req.ip
    );

    res.json({ message: 'Video deleted' });
  } catch (error) {
    console.error('Delete video error:', error);
    res.status(500).json({ message: 'Failed to delete video' });
  }
});

export default router;
