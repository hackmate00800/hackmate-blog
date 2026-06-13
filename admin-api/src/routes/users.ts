import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { authenticate, authorize, createActivityLog, AuthRequest } from '../middleware/auth.js';

const router = Router();
const prisma = new PrismaClient();

router.get('/', authenticate, authorize('SUPER_ADMIN', 'EDITOR'), async (req: AuthRequest, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const skip = (page - 1) * limit;

    const where: Record<string, any> = {};
    if (req.query.role) where.role = req.query.role;
    if (req.query.isActive === 'true') where.isActive = true;
    if (req.query.isActive === 'false') where.isActive = false;
    if (req.query.search) {
      where.OR = [
        { name: { contains: req.query.search as string } },
        { email: { contains: req.query.search as string } },
        { username: { contains: req.query.search as string } },
      ];
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          email: true,
          username: true,
          name: true,
          role: true,
          bio: true,
          avatar: true,
          isActive: true,
          createdAt: true,
          updatedAt: true,
          _count: {
            select: {
              articles: true,
              comments: true,
              media: true,
            },
          },
        },
      }),
      prisma.user.count({ where }),
    ]);

    res.json({
      users,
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
    console.error('List users error:', error);
    res.status(500).json({ message: 'Failed to fetch users' });
  }
});

router.get('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.params.id },
      select: {
        id: true,
        email: true,
        username: true,
        name: true,
        role: true,
        bio: true,
        avatar: true,
        isTwoFactorEnabled: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: {
            articles: true,
            comments: true,
            media: true,
            activityLogs: true,
          },
        },
      },
    });

    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    const recentArticles = await prisma.article.findMany({
      where: { authorId: req.params.id },
      orderBy: { createdAt: 'desc' },
      take: 5,
      select: { id: true, title: true, slug: true, status: true, createdAt: true, viewCount: true },
    });

    res.json({ user, recentArticles });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ message: 'Failed to fetch user' });
  }
});

router.post('/', authenticate, authorize('SUPER_ADMIN'), async (req: AuthRequest, res: Response) => {
  try {
    const { email, username, password, name, role } = req.body;

    if (!email || !username || !password || !name) {
      res.status(400).json({ message: 'Email, username, password, and name are required' });
      return;
    }

    const existingEmail = await prisma.user.findUnique({ where: { email } });
    if (existingEmail) {
      res.status(409).json({ message: 'Email already in use' });
      return;
    }

    const existingUsername = await prisma.user.findUnique({ where: { username } });
    if (existingUsername) {
      res.status(409).json({ message: 'Username already taken' });
      return;
    }

    if (password.length < 6) {
      res.status(400).json({ message: 'Password must be at least 6 characters' });
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: {
        email,
        username,
        password: hashedPassword,
        name,
        role: role || 'AUTHOR',
      },
      select: {
        id: true,
        email: true,
        username: true,
        name: true,
        role: true,
        avatar: true,
        isActive: true,
        createdAt: true,
      },
    });

    await createActivityLog(
      req.user!.id,
      'CREATE_USER',
      'User',
      user.id,
      `Created user: ${user.email}`,
      req.ip
    );

    res.status(201).json({ message: 'User created', user });
  } catch (error) {
    console.error('Create user error:', error);
    res.status(500).json({ message: 'Failed to create user' });
  }
});

router.put('/:id', authenticate, authorize('SUPER_ADMIN'), async (req: AuthRequest, res: Response) => {
  try {
    const existing = await prisma.user.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    const { email, username, name, bio, avatar, role } = req.body;

    const data: Record<string, any> = {};

    if (email !== undefined) {
      const emailExists = await prisma.user.findFirst({
        where: { email, NOT: { id: req.params.id } },
      });
      if (emailExists) {
        res.status(409).json({ message: 'Email already in use' });
        return;
      }
      data.email = email;
    }

    if (username !== undefined) {
      const usernameExists = await prisma.user.findFirst({
        where: { username, NOT: { id: req.params.id } },
      });
      if (usernameExists) {
        res.status(409).json({ message: 'Username already taken' });
        return;
      }
      data.username = username;
    }

    if (name !== undefined) data.name = name;
    if (bio !== undefined) data.bio = bio;
    if (avatar !== undefined) data.avatar = avatar;
    if (role !== undefined) data.role = role;

    const user = await prisma.user.update({
      where: { id: req.params.id },
      data,
      select: {
        id: true,
        email: true,
        username: true,
        name: true,
        role: true,
        bio: true,
        avatar: true,
        isActive: true,
        updatedAt: true,
      },
    });

    await createActivityLog(
      req.user!.id,
      'UPDATE_USER',
      'User',
      req.params.id,
      `Updated user: ${user.email}`,
      req.ip
    );

    res.json({ message: 'User updated', user });
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({ message: 'Failed to update user' });
  }
});

router.delete('/:id', authenticate, authorize('SUPER_ADMIN'), async (req: AuthRequest, res: Response) => {
  try {
    const existing = await prisma.user.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    if (existing.id === req.user!.id) {
      res.status(400).json({ message: 'Cannot delete your own account' });
      return;
    }

    await prisma.user.delete({ where: { id: req.params.id } });

    await createActivityLog(
      req.user!.id,
      'DELETE_USER',
      'User',
      req.params.id,
      `Deleted user: ${existing.email}`,
      req.ip
    );

    res.json({ message: 'User deleted' });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ message: 'Failed to delete user' });
  }
});

router.patch('/:id/suspend', authenticate, authorize('SUPER_ADMIN'), async (req: AuthRequest, res: Response) => {
  try {
    const existing = await prisma.user.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    if (existing.id === req.user!.id) {
      res.status(400).json({ message: 'Cannot suspend your own account' });
      return;
    }

    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: { isActive: !existing.isActive },
      select: {
        id: true,
        email: true,
        name: true,
        isActive: true,
      },
    });

    const action = user.isActive ? 'activated' : 'suspended';

    await createActivityLog(
      req.user!.id,
      user.isActive ? 'ACTIVATE_USER' : 'SUSPEND_USER',
      'User',
      req.params.id,
      `${action} user: ${user.email}`,
      req.ip
    );

    res.json({ message: `User ${action}`, user });
  } catch (error) {
    console.error('Suspend user error:', error);
    res.status(500).json({ message: 'Failed to update user status' });
  }
});

export default router;
