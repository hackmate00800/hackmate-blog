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
    if (req.query.isActive === 'true') where.isActive = true;
    if (req.query.isActive === 'false') where.isActive = false;
    if (req.query.search) {
      where.OR = [
        { email: { contains: req.query.search as string } },
        { name: { contains: req.query.search as string } },
      ];
    }

    const [subscribers, total] = await Promise.all([
      prisma.subscriber.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.subscriber.count({ where }),
    ]);

    res.json({
      subscribers,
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
    console.error('List subscribers error:', error);
    res.status(500).json({ message: 'Failed to fetch subscribers' });
  }
});

router.post('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { email, name } = req.body;

    if (!email) {
      res.status(400).json({ message: 'Email is required' });
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      res.status(400).json({ message: 'Invalid email format' });
      return;
    }

    const existing = await prisma.subscriber.findUnique({ where: { email } });
    if (existing) {
      res.status(409).json({ message: 'Email already subscribed' });
      return;
    }

    const subscriber = await prisma.subscriber.create({
      data: { email, name: name || null },
    });

    await createActivityLog(
      req.user!.id,
      'ADD_SUBSCRIBER',
      'Subscriber',
      subscriber.id,
      `Added subscriber: ${email}`,
      req.ip
    );

    res.status(201).json({ message: 'Subscriber added', subscriber });
  } catch (error) {
    console.error('Create subscriber error:', error);
    res.status(500).json({ message: 'Failed to add subscriber' });
  }
});

router.post('/export', authenticate, async (_req: AuthRequest, res: Response) => {
  try {
    const subscribers = await prisma.subscriber.findMany({
      where: { isActive: true },
      orderBy: { createdAt: 'asc' },
    });

    const csvHeader = 'Email,Name,Subscribed At,Status\n';
    const csvRows = subscribers
      .map((s) => {
        const name = s.name ? `"${s.name.replace(/"/g, '""')}"` : '';
        const date = s.createdAt.toISOString();
        const status = s.isActive ? 'Active' : 'Inactive';
        return `${s.email},${name},${date},${status}`;
      })
      .join('\n');

    const csv = csvHeader + csvRows;

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=subscribers-${Date.now()}.csv`);
    res.send(csv);
  } catch (error) {
    console.error('Export subscribers error:', error);
    res.status(500).json({ message: 'Failed to export subscribers' });
  }
});

router.delete('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const existing = await prisma.subscriber.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      res.status(404).json({ message: 'Subscriber not found' });
      return;
    }

    await prisma.subscriber.delete({ where: { id: req.params.id } });

    await createActivityLog(
      req.user!.id,
      'DELETE_SUBSCRIBER',
      'Subscriber',
      req.params.id,
      `Removed subscriber: ${existing.email}`,
      req.ip
    );

    res.json({ message: 'Subscriber removed' });
  } catch (error) {
    console.error('Delete subscriber error:', error);
    res.status(500).json({ message: 'Failed to remove subscriber' });
  }
});

export default router;
