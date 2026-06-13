import { Router, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate, AuthRequest } from '../middleware/auth.js';

const router = Router();
const prisma = new PrismaClient();

router.get('/overview', authenticate, async (_req: AuthRequest, res: Response) => {
  try {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const [totalVisitors, todayVisitors, thisMonthVisitors, uniqueToday] = await Promise.all([
      prisma.analytics.count(),
      prisma.analytics.count({ where: { createdAt: { gte: todayStart } } }),
      prisma.analytics.count({ where: { createdAt: { gte: thisMonthStart } } }),
      prisma.analytics.groupBy({
        by: ['visitorIp'],
        where: { createdAt: { gte: todayStart } },
      }),
    ]);

    const totalUniqueIps = await prisma.analytics.groupBy({
      by: ['visitorIp'],
    });

    res.json({
      totalVisitors,
      todayVisitors,
      thisMonthVisitors,
      uniqueToday: uniqueToday.length,
      totalUnique: totalUniqueIps.length,
    });
  } catch (error) {
    console.error('Analytics overview error:', error);
    res.status(500).json({ message: 'Failed to fetch analytics overview' });
  }
});

router.get('/daily', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const days = parseInt(req.query.days as string) || 30;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const analytics = await prisma.analytics.findMany({
      where: { createdAt: { gte: startDate } },
      orderBy: { createdAt: 'asc' },
    });

    const dailyMap: Record<string, number> = {};
    for (const entry of analytics) {
      const dateKey = entry.createdAt.toISOString().split('T')[0];
      dailyMap[dateKey] = (dailyMap[dateKey] || 0) + 1;
    }

    const daily = [];
    const current = new Date(startDate);
    while (current <= new Date()) {
      const dateKey = current.toISOString().split('T')[0];
      daily.push({
        date: dateKey,
        count: dailyMap[dateKey] || 0,
      });
      current.setDate(current.getDate() + 1);
    }

    res.json({ daily });
  } catch (error) {
    console.error('Daily analytics error:', error);
    res.status(500).json({ message: 'Failed to fetch daily analytics' });
  }
});

router.get('/monthly', authenticate, async (_req: AuthRequest, res: Response) => {
  try {
    const twelveMonthsAgo = new Date();
    twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);

    const analytics = await prisma.analytics.findMany({
      where: { createdAt: { gte: twelveMonthsAgo } },
      orderBy: { createdAt: 'asc' },
    });

    const monthlyMap: Record<string, number> = {};
    for (const entry of analytics) {
      const date = entry.createdAt;
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      monthlyMap[key] = (monthlyMap[key] || 0) + 1;
    }

    const monthly = [];
    const current = new Date(twelveMonthsAgo);
    while (current <= new Date()) {
      const key = `${current.getFullYear()}-${String(current.getMonth() + 1).padStart(2, '0')}`;
      monthly.push({
        month: key,
        count: monthlyMap[key] || 0,
      });
      current.setMonth(current.getMonth() + 1);
    }

    res.json({ monthly });
  } catch (error) {
    console.error('Monthly analytics error:', error);
    res.status(500).json({ message: 'Failed to fetch monthly analytics' });
  }
});

router.get('/top-articles', authenticate, async (_req: AuthRequest, res: Response) => {
  try {
    const articles = await prisma.article.findMany({
      where: { status: 'PUBLISHED' },
      orderBy: { viewCount: 'desc' },
      take: 10,
      select: {
        id: true,
        title: true,
        slug: true,
        viewCount: true,
        publishedAt: true,
        author: { select: { id: true, name: true } },
      },
    });

    res.json({ articles });
  } catch (error) {
    console.error('Top articles error:', error);
    res.status(500).json({ message: 'Failed to fetch top articles' });
  }
});

router.get('/devices', authenticate, async (_req: AuthRequest, res: Response) => {
  try {
    const devices = await prisma.analytics.groupBy({
      by: ['deviceType'],
      _count: { id: true },
    });

    res.json({
      devices: devices.map((d) => ({
        type: d.deviceType || 'Unknown',
        count: d._count.id,
      })),
    });
  } catch (error) {
    console.error('Device analytics error:', error);
    res.status(500).json({ message: 'Failed to fetch device analytics' });
  }
});

router.get('/countries', authenticate, async (_req: AuthRequest, res: Response) => {
  try {
    const countries = await prisma.analytics.groupBy({
      by: ['country'],
      _count: { id: true },
      orderBy: { _count: { id: 'desc' } },
    });

    res.json({
      countries: countries.map((c) => ({
        country: c.country || 'Unknown',
        count: c._count.id,
      })),
    });
  } catch (error) {
    console.error('Country analytics error:', error);
    res.status(500).json({ message: 'Failed to fetch country analytics' });
  }
});

router.post('/track', async (req: AuthRequest, res: Response) => {
  try {
    const { pageUrl, referrer, deviceType } = req.body;

    await prisma.analytics.create({
      data: {
        date: new Date(),
        pageUrl: pageUrl || '/',
        visitorIp: req.ip || req.socket.remoteAddress || 'unknown',
        userAgent: req.headers['user-agent'] || '',
        referrer: referrer || '',
        deviceType: deviceType || 'desktop',
        country: '',
      },
    });

    res.status(201).json({ message: 'Tracked' });
  } catch (error) {
    console.error('Track analytics error:', error);
    res.status(500).json({ message: 'Failed to track' });
  }
});

export default router;
