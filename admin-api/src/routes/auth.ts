import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';
import { body, validationResult } from 'express-validator';
import { authenticate, generateTokens, createActivityLog, AuthRequest, JwtPayload } from '../middleware/auth.js';

const router = Router();
const prisma = new PrismaClient();

function handleValidation(req: AuthRequest, res: Response): boolean {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({ message: 'Validation error', errors: errors.array() });
    return false;
  }
  return true;
}

router.post(
  '/login',
  [
    body('email').isEmail().withMessage('Valid email is required'),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  async (req: AuthRequest, res: Response) => {
    try {
      if (!handleValidation(req, res)) return;

      const { email, password } = req.body;

      const user = await prisma.user.findUnique({ where: { email } });
      if (!user) {
        res.status(401).json({ message: 'Invalid email or password' });
        return;
      }

      if (!user.isActive) {
        res.status(403).json({ message: 'Account is suspended' });
        return;
      }

      const isValid = await bcrypt.compare(password, user.password);
      if (!isValid) {
        res.status(401).json({ message: 'Invalid email or password' });
        return;
      }

      const tokens = generateTokens(user);

      await prisma.user.update({
        where: { id: user.id },
        data: { refreshToken: tokens.refreshToken },
      });

      await createActivityLog(
        user.id,
        'LOGIN',
        'User',
        user.id,
        'User logged in',
        req.ip
      );

      res.cookie('token', tokens.accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 15 * 60 * 1000,
      });

      res.cookie('refreshToken', tokens.refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });

      res.json({
        message: 'Login successful',
        tokens,
        user: {
          id: user.id,
          email: user.email,
          username: user.username,
          name: user.name,
          role: user.role,
          avatar: user.avatar,
          bio: user.bio,
        },
      });
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({ message: 'Login failed' });
    }
  }
);

router.post(
  '/register',
  authenticate,
  async (req: AuthRequest, res: Response) => {
    try {
      if (req.user?.role !== 'SUPER_ADMIN') {
        res.status(403).json({ message: 'Only super admins can register new users' });
        return;
      }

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
          createdAt: true,
        },
      });

      await createActivityLog(
        req.user!.id,
        'CREATE_USER',
        'User',
        user.id,
        `Created user ${user.email}`,
        req.ip
      );

      res.status(201).json({ message: 'User created successfully', user });
    } catch (error) {
      console.error('Register error:', error);
      res.status(500).json({ message: 'Registration failed' });
    }
  }
);

router.post('/logout', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    await prisma.user.update({
      where: { id: req.user!.id },
      data: { refreshToken: null },
    });

    res.clearCookie('token');
    res.clearCookie('refreshToken');

    await createActivityLog(
      req.user!.id,
      'LOGOUT',
      'User',
      req.user!.id,
      'User logged out',
      req.ip
    );

    res.json({ message: 'Logged out successfully' });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({ message: 'Logout failed' });
  }
});

router.post('/refresh', async (req: AuthRequest, res: Response) => {
  try {
    const refreshToken = req.cookies?.refreshToken || req.body.refreshToken;

    if (!refreshToken) {
      res.status(401).json({ message: 'Refresh token required' });
      return;
    }

    const secret = process.env.JWT_REFRESH_SECRET || 'fallback-refresh-secret';
    let decoded: JwtPayload;
    try {
      decoded = jwt.verify(refreshToken, secret) as JwtPayload;
    } catch {
      res.status(401).json({ message: 'Invalid or expired refresh token' });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
    });

    if (!user || user.refreshToken !== refreshToken) {
      res.status(401).json({ message: 'Invalid refresh token' });
      return;
    }

    if (!user.isActive) {
      res.status(403).json({ message: 'Account is suspended' });
      return;
    }

    const tokens = generateTokens(user);

    await prisma.user.update({
      where: { id: user.id },
      data: { refreshToken: tokens.refreshToken },
    });

    res.cookie('token', tokens.accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 15 * 60 * 1000,
    });

    res.cookie('refreshToken', tokens.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.json({ message: 'Tokens refreshed', tokens });
  } catch (error) {
    console.error('Refresh error:', error);
    res.status(500).json({ message: 'Token refresh failed' });
  }
});

router.post(
  '/forgot-password',
  [body('email').isEmail().withMessage('Valid email is required')],
  async (req: AuthRequest, res: Response) => {
    try {
      if (!handleValidation(req, res)) return;

      const { email } = req.body;

      const user = await prisma.user.findUnique({ where: { email } });

      if (!user) {
        res.json({ message: 'If the email exists, a reset link has been sent' });
        return;
      }

      const resetToken = uuidv4();
      const resetTokenExp = new Date(Date.now() + 60 * 60 * 1000);

      await prisma.user.update({
        where: { id: user.id },
        data: { resetToken, resetTokenExp },
      });

      // In production, send actual email here
      console.log(`Password reset token for ${email}: ${resetToken}`);

      res.json({ message: 'If the email exists, a reset link has been sent' });
    } catch (error) {
      console.error('Forgot password error:', error);
      res.status(500).json({ message: 'Failed to process request' });
    }
  }
);

router.post(
  '/reset-password',
  [
    body('token').notEmpty().withMessage('Reset token is required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  ],
  async (req: AuthRequest, res: Response) => {
    try {
      if (!handleValidation(req, res)) return;

      const { token, password } = req.body;

      const user = await prisma.user.findFirst({
        where: {
          resetToken: token,
          resetTokenExp: { gte: new Date() },
        },
      });

      if (!user) {
        res.status(400).json({ message: 'Invalid or expired reset token' });
        return;
      }

      const hashedPassword = await bcrypt.hash(password, 12);

      await prisma.user.update({
        where: { id: user.id },
        data: {
          password: hashedPassword,
          resetToken: null,
          resetTokenExp: null,
        },
      });

      res.json({ message: 'Password reset successfully' });
    } catch (error) {
      console.error('Reset password error:', error);
      res.status(500).json({ message: 'Password reset failed' });
    }
  }
);

router.post(
  '/change-password',
  authenticate,
  [
    body('currentPassword').notEmpty().withMessage('Current password is required'),
    body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters'),
  ],
  async (req: AuthRequest, res: Response) => {
    try {
      if (!handleValidation(req, res)) return;

      const { currentPassword, newPassword } = req.body;

      const user = await prisma.user.findUnique({
        where: { id: req.user!.id },
      });

      if (!user) {
        res.status(404).json({ message: 'User not found' });
        return;
      }

      const isValid = await bcrypt.compare(currentPassword, user.password);
      if (!isValid) {
        res.status(400).json({ message: 'Current password is incorrect' });
        return;
      }

      const hashedPassword = await bcrypt.hash(newPassword, 12);

      await prisma.user.update({
        where: { id: user.id },
        data: { password: hashedPassword },
      });

      await createActivityLog(
        user.id,
        'CHANGE_PASSWORD',
        'User',
        user.id,
        'User changed password',
        req.ip
      );

      res.json({ message: 'Password changed successfully' });
    } catch (error) {
      console.error('Change password error:', error);
      res.status(500).json({ message: 'Failed to change password' });
    }
  }
);

router.get('/me', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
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
          },
        },
      },
    });

    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    res.json({ user });
  } catch (error) {
    console.error('Get me error:', error);
    res.status(500).json({ message: 'Failed to get user profile' });
  }
});

router.put(
  '/me',
  authenticate,
  async (req: AuthRequest, res: Response) => {
    try {
      const { name, bio, avatar } = req.body;

      const data: Record<string, any> = {};
      if (name !== undefined) data.name = name;
      if (bio !== undefined) data.bio = bio;
      if (avatar !== undefined) data.avatar = avatar;

      if (Object.keys(data).length === 0) {
        res.status(400).json({ message: 'No fields to update' });
        return;
      }

      const user = await prisma.user.update({
        where: { id: req.user!.id },
        data,
        select: {
          id: true,
          email: true,
          username: true,
          name: true,
          role: true,
          bio: true,
          avatar: true,
          updatedAt: true,
        },
      });

      await createActivityLog(
        req.user!.id,
        'UPDATE_PROFILE',
        'User',
        req.user!.id,
        'User updated profile',
        req.ip
      );

      res.json({ message: 'Profile updated', user });
    } catch (error) {
      console.error('Update profile error:', error);
      res.status(500).json({ message: 'Failed to update profile' });
    }
  }
);

export default router;
