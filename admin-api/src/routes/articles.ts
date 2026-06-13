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

function calculateReadingTime(content: string): number {
  const wordsPerMinute = 200;
  const text = content.replace(/<[^>]*>/g, '');
  const wordCount = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(wordCount / wordsPerMinute));
}

async function generateUniqueSlug(baseSlug: string, excludeId?: string): Promise<string> {
  let slug = baseSlug;
  let counter = 1;
  while (true) {
    const existing = await prisma.article.findUnique({ where: { slug } });
    if (!existing || (excludeId && existing.id === excludeId)) return slug;
    slug = `${baseSlug}-${counter}`;
    counter++;
  }
}

router.get('/stats', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const [total, published, drafts, scheduled, archived, totalViews] = await Promise.all([
      prisma.article.count(),
      prisma.article.count({ where: { status: 'PUBLISHED' } }),
      prisma.article.count({ where: { status: 'DRAFT' } }),
      prisma.article.count({ where: { status: 'SCHEDULED' } }),
      prisma.article.count({ where: { status: 'ARCHIVED' } }),
      prisma.article.aggregate({ _sum: { viewCount: true } }),
    ]);

    res.json({
      total,
      published,
      drafts,
      scheduled,
      archived,
      totalViews: totalViews._sum.viewCount || 0,
    });
  } catch (error) {
    console.error('Article stats error:', error);
    res.status(500).json({ message: 'Failed to get article stats' });
  }
});

router.get('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const skip = (page - 1) * limit;

    const where: Record<string, any> = {};

    if (req.query.status) where.status = req.query.status;
    if (req.query.authorId) where.authorId = req.query.authorId;
    if (req.query.categoryId) where.categoryId = req.query.categoryId;
    if (req.query.tagId) {
      where.tags = { some: { tagId: req.query.tagId } };
    }
    if (req.query.search) {
      where.OR = [
        { title: { contains: req.query.search as string } },
        { content: { contains: req.query.search as string } },
      ];
    }
    if (req.query.featured === 'true') where.featured = true;

    if (req.query.dateFrom || req.query.dateTo) {
      where.createdAt = {};
      if (req.query.dateFrom) where.createdAt.gte = new Date(req.query.dateFrom as string);
      if (req.query.dateTo) where.createdAt.lte = new Date(req.query.dateTo as string);
    }

    const orderBy: Record<string, string> = {};
    const sortField = (req.query.sortBy as string) || 'createdAt';
    const sortOrder = (req.query.sortOrder as string) || 'desc';
    orderBy[sortField] = sortOrder;

    const [articles, total] = await Promise.all([
      prisma.article.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: {
          author: { select: { id: true, name: true, email: true, avatar: true } },
          category: { select: { id: true, name: true, slug: true } },
          tags: { include: { tag: { select: { id: true, name: true, slug: true } } } },
          _count: { select: { comments: true } },
        },
      }),
      prisma.article.count({ where }),
    ]);

    const transformed = articles.map((article) => ({
      ...article,
      tags: article.tags.map((at) => at.tag),
    }));

    res.json({
      articles: transformed,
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
    console.error('List articles error:', error);
    res.status(500).json({ message: 'Failed to fetch articles' });
  }
});

router.get('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const article = await prisma.article.findUnique({
      where: { id: req.params.id },
      include: {
        author: { select: { id: true, name: true, email: true, avatar: true } },
        category: { select: { id: true, name: true, slug: true } },
        tags: { include: { tag: { select: { id: true, name: true, slug: true } } } },
        comments: {
          include: { user: { select: { id: true, name: true, avatar: true } } },
          orderBy: { createdAt: 'desc' },
        },
        media: { select: { id: true, url: true, altText: true, filename: true } },
      },
    });

    if (!article) {
      res.status(404).json({ message: 'Article not found' });
      return;
    }

    const transformed = {
      ...article,
      tags: article.tags.map((at) => at.tag),
    };

    res.json({ article: transformed });
  } catch (error) {
    console.error('Get article error:', error);
    res.status(500).json({ message: 'Failed to fetch article' });
  }
});

router.post('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const {
      title,
      content,
      excerpt,
      categoryId,
      tagIds,
      metaTitle,
      metaDesc,
      metaKeywords,
      canonicalUrl,
      ogImage,
      focusKeyword,
      status,
      featured,
      allowComments,
      publishedAt,
      scheduledAt,
    } = req.body;

    if (!title || !content) {
      res.status(400).json({ message: 'Title and content are required' });
      return;
    }

    const baseSlug = slugify(title);
    if (!baseSlug) {
      res.status(400).json({ message: 'Invalid title for slug generation' });
      return;
    }

    const slug = await generateUniqueSlug(baseSlug);
    const readingTime = calculateReadingTime(content);

    const articleData: Record<string, any> = {
      title,
      slug,
      content,
      excerpt,
      categoryId: categoryId || null,
      metaTitle,
      metaDesc,
      metaKeywords,
      canonicalUrl,
      ogImage,
      focusKeyword,
      status: status || 'DRAFT',
      featured: featured || false,
      allowComments: allowComments !== false,
      readingTime,
      authorId: req.user!.id,
    };

    if (status === 'PUBLISHED') {
      articleData.publishedAt = publishedAt ? new Date(publishedAt) : new Date();
    }
    if (scheduledAt) {
      articleData.scheduledAt = new Date(scheduledAt);
      articleData.status = 'SCHEDULED';
    }

    const article = await prisma.article.create({
      data: articleData as any,
    });

    const resolvedTagIds: string[] = [];
    if (tagIds && Array.isArray(tagIds) && tagIds.length > 0) {
      resolvedTagIds.push(...tagIds);
    }
    if (req.body.tags && Array.isArray(req.body.tags) && req.body.tags.length > 0) {
      for (const name of req.body.tags) {
        if (!name || typeof name !== 'string') continue;
        const tag = await prisma.tag.upsert({
          where: { name: name.trim() },
          update: {},
          create: { name: name.trim(), slug: name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') },
        });
        if (!resolvedTagIds.includes(tag.id)) resolvedTagIds.push(tag.id);
      }
    }
    if (resolvedTagIds.length > 0) {
      for (const tagId of resolvedTagIds) {
        await prisma.articleTag.create({
          data: { articleId: article.id, tagId },
        });
      }
    }

    await createActivityLog(
      req.user!.id,
      'CREATE_ARTICLE',
      'Article',
      article.id,
      `Created article: ${title}`,
      req.ip
    );

    const created = await prisma.article.findUnique({
      where: { id: article.id },
      include: {
        author: { select: { id: true, name: true, email: true, avatar: true } },
        category: { select: { id: true, name: true, slug: true } },
        tags: { include: { tag: { select: { id: true, name: true, slug: true } } } },
      },
    });

    const transformed = created ? { ...created, tags: created.tags.map((at) => at.tag) } : null;

    res.status(201).json({ message: 'Article created', article: transformed });
  } catch (error) {
    console.error('Create article error:', error);
    res.status(500).json({ message: 'Failed to create article' });
  }
});

router.put('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const existing = await prisma.article.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      res.status(404).json({ message: 'Article not found' });
      return;
    }

    const {
      title,
      content,
      excerpt,
      categoryId,
      tagIds,
      metaTitle,
      metaDesc,
      metaKeywords,
      canonicalUrl,
      ogImage,
      focusKeyword,
      status,
      featured,
      allowComments,
      publishedAt,
      scheduledAt,
    } = req.body;

    const articleData: Record<string, any> = {};

    if (title !== undefined) {
      articleData.title = title;
      const baseSlug = slugify(title);
      if (baseSlug) {
        articleData.slug = await generateUniqueSlug(baseSlug, req.params.id);
      }
    }
    if (content !== undefined) {
      articleData.content = content;
      articleData.readingTime = calculateReadingTime(content);
    }
    if (excerpt !== undefined) articleData.excerpt = excerpt;
    if (categoryId !== undefined) articleData.categoryId = categoryId || null;
    if (metaTitle !== undefined) articleData.metaTitle = metaTitle;
    if (metaDesc !== undefined) articleData.metaDesc = metaDesc;
    if (metaKeywords !== undefined) articleData.metaKeywords = metaKeywords;
    if (canonicalUrl !== undefined) articleData.canonicalUrl = canonicalUrl;
    if (ogImage !== undefined) articleData.ogImage = ogImage;
    if (focusKeyword !== undefined) articleData.focusKeyword = focusKeyword;
    if (featured !== undefined) articleData.featured = featured;
    if (allowComments !== undefined) articleData.allowComments = allowComments;

    if (status !== undefined) {
      articleData.status = status;
      if (status === 'PUBLISHED' && !existing.publishedAt) {
        articleData.publishedAt = new Date();
      }
    }
    if (publishedAt !== undefined) articleData.publishedAt = new Date(publishedAt);
    if (scheduledAt !== undefined) {
      articleData.scheduledAt = new Date(scheduledAt);
      if (!status) articleData.status = 'SCHEDULED';
    }

    const resolvedTagIds: string[] = [];
    if (tagIds !== undefined) {
      if (Array.isArray(tagIds) && tagIds.length > 0) {
        resolvedTagIds.push(...tagIds);
      }
    }
    if (req.body.tags !== undefined) {
      if (Array.isArray(req.body.tags) && req.body.tags.length > 0) {
        for (const name of req.body.tags) {
          if (!name || typeof name !== 'string') continue;
          const tag = await prisma.tag.upsert({
            where: { name: name.trim() },
            update: {},
            create: { name: name.trim(), slug: name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') },
          });
          if (!resolvedTagIds.includes(tag.id)) resolvedTagIds.push(tag.id);
        }
      }
    }
    if (tagIds !== undefined || req.body.tags !== undefined) {
      await prisma.articleTag.deleteMany({ where: { articleId: req.params.id } });
      if (resolvedTagIds.length > 0) {
        for (const tagId of resolvedTagIds) {
          await prisma.articleTag.create({
            data: { articleId: req.params.id, tagId },
          });
        }
      }
    }

    await prisma.article.update({
      where: { id: req.params.id },
      data: articleData as any,
    });

    await createActivityLog(
      req.user!.id,
      'UPDATE_ARTICLE',
      'Article',
      req.params.id,
      `Updated article: ${articleData.title || existing.title}`,
      req.ip
    );

    const updated = await prisma.article.findUnique({
      where: { id: req.params.id },
      include: {
        author: { select: { id: true, name: true, email: true, avatar: true } },
        category: { select: { id: true, name: true, slug: true } },
        tags: { include: { tag: { select: { id: true, name: true, slug: true } } } },
      },
    });

    const transformed = updated ? { ...updated, tags: updated.tags.map((at) => at.tag) } : null;

    res.json({ message: 'Article updated', article: transformed });
  } catch (error) {
    console.error('Update article error:', error);
    res.status(500).json({ message: 'Failed to update article' });
  }
});

router.delete('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const existing = await prisma.article.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      res.status(404).json({ message: 'Article not found' });
      return;
    }

    await prisma.article.delete({ where: { id: req.params.id } });

    await createActivityLog(
      req.user!.id,
      'DELETE_ARTICLE',
      'Article',
      req.params.id,
      `Deleted article: ${existing.title}`,
      req.ip
    );

    res.json({ message: 'Article deleted' });
  } catch (error) {
    console.error('Delete article error:', error);
    res.status(500).json({ message: 'Failed to delete article' });
  }
});

router.post('/:id/duplicate', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const original = await prisma.article.findUnique({
      where: { id: req.params.id },
      include: { tags: true },
    });

    if (!original) {
      res.status(404).json({ message: 'Article not found' });
      return;
    }

    const baseSlug = slugify(`Copy of ${original.title}`);
    const slug = await generateUniqueSlug(baseSlug);

    const article = await prisma.article.create({
      data: {
        title: `Copy of ${original.title}`,
        slug,
        content: original.content,
        excerpt: original.excerpt,
        categoryId: original.categoryId,
        metaTitle: original.metaTitle,
        metaDesc: original.metaDesc,
        status: 'DRAFT',
        readingTime: original.readingTime,
        authorId: req.user!.id,
      },
    });

    for (const tag of original.tags) {
      await prisma.articleTag.create({
        data: { articleId: article.id, tagId: tag.tagId },
      });
    }

    await createActivityLog(
      req.user!.id,
      'DUPLICATE_ARTICLE',
      'Article',
      article.id,
      `Duplicated article: ${original.title}`,
      req.ip
    );

    const created = await prisma.article.findUnique({
      where: { id: article.id },
      include: {
        author: { select: { id: true, name: true, email: true, avatar: true } },
        category: { select: { id: true, name: true, slug: true } },
        tags: { include: { tag: { select: { id: true, name: true, slug: true } } } },
      },
    });

    const transformed = created ? { ...created, tags: created.tags.map((at) => at.tag) } : null;

    res.status(201).json({ message: 'Article duplicated', article: transformed });
  } catch (error) {
    console.error('Duplicate article error:', error);
    res.status(500).json({ message: 'Failed to duplicate article' });
  }
});

router.patch('/:id/status', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { status } = req.body;

    if (!status || !['DRAFT', 'PUBLISHED', 'ARCHIVED', 'SCHEDULED'].includes(status)) {
      res.status(400).json({ message: 'Valid status is required (DRAFT, PUBLISHED, ARCHIVED, SCHEDULED)' });
      return;
    }

    const existing = await prisma.article.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      res.status(404).json({ message: 'Article not found' });
      return;
    }

    const updateData: Record<string, any> = { status };
    if (status === 'PUBLISHED' && !existing.publishedAt) {
      updateData.publishedAt = new Date();
    }

    await prisma.article.update({
      where: { id: req.params.id },
      data: updateData,
    });

    await createActivityLog(
      req.user!.id,
      'UPDATE_ARTICLE_STATUS',
      'Article',
      req.params.id,
      `Changed status of "${existing.title}" to ${status}`,
      req.ip
    );

    res.json({ message: `Article status changed to ${status}` });
  } catch (error) {
    console.error('Update article status error:', error);
    res.status(500).json({ message: 'Failed to update article status' });
  }
});

export default router;
