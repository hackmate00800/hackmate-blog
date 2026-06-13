import { Router, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate, createActivityLog, AuthRequest } from '../middleware/auth.js';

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
    const existing = await prisma.tag.findUnique({ where: { slug } });
    if (!existing || (excludeId && existing.id === excludeId)) return slug;
    slug = `${baseSlug}-${counter}`;
    counter++;
  }
}

router.get('/', authenticate, async (_req: AuthRequest, res: Response) => {
  try {
    const tags = await prisma.tag.findMany({
      include: {
        _count: { select: { articles: true } },
      },
      orderBy: { name: 'asc' },
    });

    res.json({ tags });
  } catch (error) {
    console.error('List tags error:', error);
    res.status(500).json({ message: 'Failed to fetch tags' });
  }
});

router.post('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { name } = req.body;

    if (!name) {
      res.status(400).json({ message: 'Tag name is required' });
      return;
    }

    const baseSlug = slugify(name);
    if (!baseSlug) {
      res.status(400).json({ message: 'Invalid tag name' });
      return;
    }

    const slug = await generateUniqueSlug(baseSlug);

    const tag = await prisma.tag.create({ data: { name, slug } });

    await createActivityLog(
      req.user!.id,
      'CREATE_TAG',
      'Tag',
      tag.id,
      `Created tag: ${name}`,
      req.ip
    );

    res.status(201).json({ message: 'Tag created', tag });
  } catch (error) {
    console.error('Create tag error:', error);
    res.status(500).json({ message: 'Failed to create tag' });
  }
});

router.put('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const existing = await prisma.tag.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      res.status(404).json({ message: 'Tag not found' });
      return;
    }

    const { name } = req.body;

    if (!name) {
      res.status(400).json({ message: 'Tag name is required' });
      return;
    }

    const baseSlug = slugify(name);
    const slug = await generateUniqueSlug(baseSlug, req.params.id);

    const tag = await prisma.tag.update({
      where: { id: req.params.id },
      data: { name, slug },
    });

    await createActivityLog(
      req.user!.id,
      'UPDATE_TAG',
      'Tag',
      req.params.id,
      `Updated tag: ${name}`,
      req.ip
    );

    res.json({ message: 'Tag updated', tag });
  } catch (error) {
    console.error('Update tag error:', error);
    res.status(500).json({ message: 'Failed to update tag' });
  }
});

router.delete('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const existing = await prisma.tag.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      res.status(404).json({ message: 'Tag not found' });
      return;
    }

    await prisma.tag.delete({ where: { id: req.params.id } });

    await createActivityLog(
      req.user!.id,
      'DELETE_TAG',
      'Tag',
      req.params.id,
      `Deleted tag: ${existing.name}`,
      req.ip
    );

    res.json({ message: 'Tag deleted' });
  } catch (error) {
    console.error('Delete tag error:', error);
    res.status(500).json({ message: 'Failed to delete tag' });
  }
});

export default router;
