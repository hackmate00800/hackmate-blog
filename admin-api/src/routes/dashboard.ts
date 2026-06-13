import { Router, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate, AuthRequest } from '../middleware/auth.js';

const router = Router();
const prisma = new PrismaClient();

router.get('/stats', authenticate, async (_req: AuthRequest, res: Response) => {
  try {
    const [
      totalArticles,
      publishedArticles,
      draftArticles,
      totalViews,
      totalUsers,
      totalCategories,
      totalTags,
      totalComments,
      pendingComments,
      totalVideos,
      totalMedia,
      totalSubscribers,
    ] = await Promise.all([
      prisma.article.count(),
      prisma.article.count({ where: { status: 'PUBLISHED' } }),
      prisma.article.count({ where: { status: 'DRAFT' } }),
      prisma.article.aggregate({ _sum: { viewCount: true } }),
      prisma.user.count(),
      prisma.category.count(),
      prisma.tag.count(),
      prisma.comment.count(),
      prisma.comment.count({ where: { status: 'PENDING' } }),
      prisma.video.count(),
      prisma.media.count(),
      prisma.subscriber.count({ where: { isActive: true } }),
    ]);

    res.json({
      totalArticles,
      publishedArticles,
      draftArticles,
      totalViews: totalViews._sum.viewCount || 0,
      totalUsers,
      totalCategories,
      totalTags,
      totalComments,
      pendingComments,
      totalVideos,
      totalMedia,
      totalSubscribers,
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({ message: 'Failed to fetch dashboard stats' });
  }
});

router.get('/recent-activity', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const limit = parseInt(req.query.limit as string) || 20;

    const activities = await prisma.activityLog.findMany({
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, name: true, email: true, avatar: true } },
      },
    });

    res.json({ activities });
  } catch (error) {
    console.error('Recent activity error:', error);
    res.status(500).json({ message: 'Failed to fetch recent activity' });
  }
});

router.get('/recent-posts', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const limit = parseInt(req.query.limit as string) || 10;

    const articles = await prisma.article.findMany({
      where: { status: 'PUBLISHED' },
      take: limit,
      orderBy: { publishedAt: 'desc' },
      select: {
        id: true,
        title: true,
        slug: true,
        excerpt: true,
        viewCount: true,
        publishedAt: true,
        createdAt: true,
        author: { select: { id: true, name: true, avatar: true } },
        category: { select: { id: true, name: true, slug: true } },
        _count: { select: { comments: true } },
      },
    });

    res.json({ articles });
  } catch (error) {
    console.error('Recent posts error:', error);
    res.status(500).json({ message: 'Failed to fetch recent posts' });
  }
});

router.get('/recent-comments', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const limit = parseInt(req.query.limit as string) || 10;

    const comments = await prisma.comment.findMany({
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        article: { select: { id: true, title: true, slug: true } },
        user: { select: { id: true, name: true, avatar: true } },
      },
    });

    res.json({ comments });
  } catch (error) {
    console.error('Recent comments error:', error);
    res.status(500).json({ message: 'Failed to fetch recent comments' });
  }
});

router.get('/recent-uploads', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const limit = parseInt(req.query.limit as string) || 10;

    const media = await prisma.media.findMany({
      take: limit,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        url: true,
        thumbnailUrl: true,
        originalName: true,
        mimeType: true,
        size: true,
        createdAt: true,
        user: { select: { id: true, name: true } },
      },
    });

    res.json({ media });
  } catch (error) {
    console.error('Recent uploads error:', error);
    res.status(500).json({ message: 'Failed to fetch recent uploads' });
  }
});

export default router;
