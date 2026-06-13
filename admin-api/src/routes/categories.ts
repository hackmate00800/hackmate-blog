import { Router, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate, authorize, createActivityLog, AuthRequest } from '../middleware/auth.js';

const router = Router();
const prisma = new PrismaClient();

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

async function generateUniqueSlug(baseSlug: string, excludeId?: string): Promise<string> {
  let slug = baseSlug;
  let counter = 1;
  while (true) {
    const existing = await prisma.category.findUnique({ where: { slug } });
    if (!existing || (excludeId && existing.id === excludeId)) return slug;
    slug = `${baseSlug}-${counter}`;
    counter++;
  }
}

router.get('/', authenticate, async (_req: AuthRequest, res: Response) => {
  try {
    const categories = await prisma.category.findMany({
      include: {
        _count: { select: { articles: true, children: true } },
        parent: { select: { id: true, name: true } },
      },
      orderBy: { name: 'asc' },
    });

    res.json({ categories });
  } catch (error) {
    console.error('List categories error:', error);
    res.status(500).json({ message: 'Failed to fetch categories' });
  }
});

router.get('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const category = await prisma.category.findUnique({
      where: { id: req.params.id },
      include: {
        _count: { select: { articles: true, children: true } },
        parent: { select: { id: true, name: true, slug: true } },
        children: { select: { id: true, name: true, slug: true, _count: { select: { articles: true } } } },
      },
    });

    if (!category) {
      res.status(404).json({ message: 'Category not found' });
      return;
    }

    res.json({ category });
  } catch (error) {
    console.error('Get category error:', error);
    res.status(500).json({ message: 'Failed to fetch category' });
  }
});

router.post('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { name, description, icon, parentId, seoTitle, seoDesc } = req.body;

    if (!name) {
      res.status(400).json({ message: 'Category name is required' });
      return;
    }

    const baseSlug = slugify(name);
    if (!baseSlug) {
      res.status(400).json({ message: 'Invalid category name' });
      return;
    }

    const slug = await generateUniqueSlug(baseSlug);

    if (parentId) {
      const parent = await prisma.category.findUnique({ where: { id: parentId } });
      if (!parent) {
        res.status(400).json({ message: 'Parent category not found' });
        return;
      }
    }

    const category = await prisma.category.create({
      data: {
        name,
        slug,
        description,
        icon,
        parentId: parentId || null,
        seoTitle,
        seoDesc,
      },
    });

    await createActivityLog(
      req.user!.id,
      'CREATE_CATEGORY',
      'Category',
      category.id,
      `Created category: ${name}`,
      req.ip
    );

    res.status(201).json({ message: 'Category created', category });
  } catch (error) {
    console.error('Create category error:', error);
    res.status(500).json({ message: 'Failed to create category' });
  }
});

router.put('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const existing = await prisma.category.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      res.status(404).json({ message: 'Category not found' });
      return;
    }

    const { name, description, icon, parentId, seoTitle, seoDesc } = req.body;

    const data: Record<string, any> = {};

    if (name !== undefined) {
      data.name = name;
      const baseSlug = slugify(name);
      if (baseSlug) {
        data.slug = await generateUniqueSlug(baseSlug, req.params.id);
      }
    }
    if (description !== undefined) data.description = description;
    if (icon !== undefined) data.icon = icon;
    if (seoTitle !== undefined) data.seoTitle = seoTitle;
    if (seoDesc !== undefined) data.seoDesc = seoDesc;

    if (parentId !== undefined) {
      if (parentId === req.params.id) {
        res.status(400).json({ message: 'Category cannot be its own parent' });
        return;
      }
      if (parentId) {
        const parentExists = await prisma.category.findUnique({ where: { id: parentId } });
        if (!parentExists) {
          res.status(400).json({ message: 'Parent category not found' });
          return;
        }
      }
      data.parentId = parentId || null;
    }

    const category = await prisma.category.update({
      where: { id: req.params.id },
      data,
    });

    await createActivityLog(
      req.user!.id,
      'UPDATE_CATEGORY',
      'Category',
      req.params.id,
      `Updated category: ${data.name || existing.name}`,
      req.ip
    );

    res.json({ message: 'Category updated', category });
  } catch (error) {
    console.error('Update category error:', error);
    res.status(500).json({ message: 'Failed to update category' });
  }
});

router.delete('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const existing = await prisma.category.findUnique({
      where: { id: req.params.id },
      include: { _count: { select: { articles: true, children: true } } },
    });

    if (!existing) {
      res.status(404).json({ message: 'Category not found' });
      return;
    }

    if (existing._count.articles > 0) {
      res.status(400).json({
        message: `Cannot delete category with ${existing._count.articles} associated articles. Reassign articles first.`,
      });
      return;
    }

    if (existing._count.children > 0) {
      res.status(400).json({
        message: `Cannot delete category with ${existing._count.children} subcategories. Remove or reassign them first.`,
      });
      return;
    }

    await prisma.category.delete({ where: { id: req.params.id } });

    await createActivityLog(
      req.user!.id,
      'DELETE_CATEGORY',
      'Category',
      req.params.id,
      `Deleted category: ${existing.name}`,
      req.ip
    );

    res.json({ message: 'Category deleted' });
  } catch (error) {
    console.error('Delete category error:', error);
    res.status(500).json({ message: 'Failed to delete category' });
  }
});

export default router;
