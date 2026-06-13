import { Router, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate, authorize, createActivityLog, AuthRequest } from '../middleware/auth.js';

const router = Router();
const prisma = new PrismaClient();

router.get('/', authenticate, async (_req: AuthRequest, res: Response) => {
  try {
    const settings = await prisma.setting.findMany({
      orderBy: [{ group: 'asc' }, { key: 'asc' }],
    });

    const grouped: Record<string, any> = {};
    for (const setting of settings) {
      if (!grouped[setting.group]) {
        grouped[setting.group] = {};
      }
      grouped[setting.group][setting.key] = setting.value;
    }

    res.json({ settings: grouped });
  } catch (error) {
    console.error('Get settings error:', error);
    res.status(500).json({ message: 'Failed to fetch settings' });
  }
});

router.get('/:group', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const settings = await prisma.setting.findMany({
      where: { group: req.params.group },
      orderBy: { key: 'asc' },
    });

    const flat: Record<string, string> = {};
    for (const setting of settings) {
      flat[setting.key] = setting.value;
    }

    res.json({ group: req.params.group, settings: flat });
  } catch (error) {
    console.error('Get settings group error:', error);
    res.status(500).json({ message: 'Failed to fetch settings group' });
  }
});

router.put('/', authenticate, authorize('SUPER_ADMIN'), async (req: AuthRequest, res: Response) => {
  try {
    const settings = req.body;

    if (!settings || typeof settings !== 'object') {
      res.status(400).json({ message: 'Settings object is required' });
      return;
    }

    const updated: string[] = [];

    for (const [key, value] of Object.entries(settings)) {
      const existing = await prisma.setting.findUnique({ where: { key } });

      if (existing) {
        await prisma.setting.update({
          where: { key },
          data: { value: String(value || '') },
        });
      } else {
        await prisma.setting.create({
          data: {
            key,
            value: String(value || ''),
            group: 'general',
          },
        });
      }
      updated.push(key);
    }

    await createActivityLog(
      req.user!.id,
      'UPDATE_SETTINGS',
      'Settings',
      null as any,
      `Updated settings: ${updated.join(', ')}`,
      req.ip
    );

    res.json({ message: `${updated.length} settings updated`, updated });
  } catch (error) {
    console.error('Update settings error:', error);
    res.status(500).json({ message: 'Failed to update settings' });
  }
});

export default router;
