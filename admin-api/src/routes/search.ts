import { Router, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate, AuthRequest } from '../middleware/auth.js';

const router = Router();
const prisma = new PrismaClient();

router.get('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const q = (req.query.q as string) || '';
    const type = (req.query.type as string) || 'all';
    const limit = parseInt(req.query.limit as string) || 10;

    if (!q.trim()) {
      res.status(400).json({ message: 'Search query is required' });
      return;
    }

    const results: Record<string, any[]> = {};
    const counts: Record<string, number> = {};

    if (type === 'all' || type === 'articles') {
      const [articles, articleCount] = await Promise.all([
        prisma.article.findMany({
          where: {
            OR: [
              { title: { contains: q } },
              { content: { contains: q } },
              { excerpt: { contains: q } },
            ],
          },
          take: limit,
          select: {
            id: true,
            title: true,
            slug: true,
            excerpt: true,
            status: true,
            createdAt: true,
            author: { select: { id: true, name: true } },
          },
          orderBy: { createdAt: 'desc' },
        }),
        prisma.article.count({
          where: {
            OR: [
              { title: { contains: q } },
              { content: { contains: q } },
              { excerpt: { contains: q } },
            ],
          },
        }),
      ]);
      results.articles = articles;
      counts.articles = articleCount;
    }

    if (type === 'all' || type === 'categories') {
      const [categories, categoryCount] = await Promise.all([
        prisma.category.findMany({
          where: {
            OR: [
              { name: { contains: q } },
              { description: { contains: q } },
            ],
          },
          take: limit,
          include: {
            _count: { select: { articles: true } },
          },
        }),
        prisma.category.count({
          where: {
            OR: [
              { name: { contains: q } },
              { description: { contains: q } },
            ],
          },
        }),
      ]);
      results.categories = categories;
      counts.categories = categoryCount;
    }

    if (type === 'all' || type === 'tags') {
      const [tags, tagCount] = await Promise.all([
        prisma.tag.findMany({
          where: { name: { contains: q } },
          take: limit,
          include: { _count: { select: { articles: true } } },
        }),
        prisma.tag.count({
          where: { name: { contains: q } },
        }),
      ]);
      results.tags = tags;
      counts.tags = tagCount;
    }

    if (type === 'all' || type === 'users') {
      const [users, userCount] = await Promise.all([
        prisma.user.findMany({
          where: {
            OR: [
              { name: { contains: q } },
              { email: { contains: q } },
              { username: { contains: q } },
            ],
          },
          take: limit,
          select: {
            id: true,
            email: true,
            username: true,
            name: true,
            role: true,
            avatar: true,
            isActive: true,
          },
        }),
        prisma.user.count({
          where: {
            OR: [
              { name: { contains: q } },
              { email: { contains: q } },
              { username: { contains: q } },
            ],
          },
        }),
      ]);
      results.users = users;
      counts.users = userCount;
    }

    res.json({ query: q, type, results, counts });
  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({ message: 'Search failed' });
  }
});

export default router;
