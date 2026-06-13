import { Router, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate, createActivityLog, AuthRequest } from '../middleware/auth.js';

const router = Router();
const prisma = new PrismaClient();

router.get('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const skip = (page - 1) * limit;

    const where: Record<string, any> = {};

    if (req.query.status) {
      where.status = req.query.status as string;
    }
    if (req.query.articleId) {
      where.articleId = req.query.articleId as string;
    }
    if (req.query.search) {
      where.content = { contains: req.query.search as string };
    }

    const [comments, total] = await Promise.all([
      prisma.comment.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          article: { select: { id: true, title: true, slug: true } },
          user: { select: { id: true, name: true, email: true, avatar: true } },
          parent: { select: { id: true, content: true, authorName: true } },
          _count: { select: { replies: true } },
        },
      }),
      prisma.comment.count({ where }),
    ]);

    res.json({
      comments,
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
    console.error('List comments error:', error);
    res.status(500).json({ message: 'Failed to fetch comments' });
  }
});

router.patch('/:id/status', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { status } = req.body;

    if (!status || !['PENDING', 'APPROVED', 'REJECTED', 'SPAM'].includes(status)) {
      res.status(400).json({ message: 'Valid status is required (PENDING, APPROVED, REJECTED, SPAM)' });
      return;
    }

    const existing = await prisma.comment.findUnique({
      where: { id: req.params.id },
      include: { article: { select: { title: true } } },
    });

    if (!existing) {
      res.status(404).json({ message: 'Comment not found' });
      return;
    }

    await prisma.comment.update({
      where: { id: req.params.id },
      data: { status },
    });

    await createActivityLog(
      req.user!.id,
      'UPDATE_COMMENT_STATUS',
      'Comment',
      req.params.id,
      `Changed comment status to ${status}`,
      req.ip
    );

    res.json({ message: `Comment status changed to ${status}` });
  } catch (error) {
    console.error('Update comment status error:', error);
    res.status(500).json({ message: 'Failed to update comment status' });
  }
});

router.delete('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const existing = await prisma.comment.findUnique({
      where: { id: req.params.id },
      include: { article: { select: { title: true } } },
    });

    if (!existing) {
      res.status(404).json({ message: 'Comment not found' });
      return;
    }

    await prisma.comment.delete({ where: { id: req.params.id } });

    await createActivityLog(
      req.user!.id,
      'DELETE_COMMENT',
      'Comment',
      req.params.id,
      'Deleted a comment',
      req.ip
    );

    res.json({ message: 'Comment deleted' });
  } catch (error) {
    console.error('Delete comment error:', error);
    res.status(500).json({ message: 'Failed to delete comment' });
  }
});

export default router;
