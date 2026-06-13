---
title: "Getting Started with Astro"
description: "A beginner's guide to building fast websites with Astro, the all-in-one web framework for content-driven sites."
pubDate: 2026-06-01
author: "Hackmate"
tags: ["astro", "web", "guide"]
---

Astro is a powerful web framework designed for content-driven websites. It delivers fast performance by shipping zero JavaScript by default.

## Why Astro?

Astro's island architecture lets you build dynamic components without bloating your entire site with JavaScript. Only the interactive parts -- the "islands" -- get hydrated.

### Key Features

- **Zero JS by default** -- Most components render to static HTML
- **Islands architecture** -- Selective hydration for interactive components
- **Content collections** -- Type-safe Markdown and MDX management
- **Framework agnostic** -- Use React, Vue, Svelte, or Solid in the same project

## Getting Started

Create a new Astro project with:

```bash
npm create astro@latest
```

Choose a starter template, install dependencies, and you're ready to build.

## Content Collections

Astro's content collections provide type-safe frontmatter validation and automatic type generation for your Markdown files.

```ts
import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    pubDate: z.date(),
    description: z.string(),
    tags: z.array(z.string()).default([]),
  }),
});

export const collections = { blog };
```

## Routing

Astro uses file-based routing. Every `.astro` file in `src/pages/` becomes a route:

```
src/pages/
  index.astro       -> /
  about.astro       -> /about
  blog/
    [slug].astro    -> /blog/:slug
```

Dynamic routes use `getStaticPaths()` to generate pages at build time:

```astro
---
export async function getStaticPaths() {
  const posts = await getCollection('blog');
  return posts.map((post) => ({
    params: { slug: post.id.replace(/\.md$/, '') },
    props: { post },
  }));
}

const { post } = Astro.props;
const { Content } = await render(post);
---

<Layout title={post.data.title}>
  <Content />
</Layout>
```

## Islands Architecture

The islands pattern lets you add interactive UI without shipping JavaScript for the entire page. Only the interactive components hydrate:

```astro
---
import AstroCard from '../components/Card.astro';
import ClientCounter from '../components/Counter.tsx';
---

<!-- Static -- no JS -->
<AstroCard title="Hello" body="World" />

<!-- Interactive -- JS only for this component -->
<ClientCounter client:load />
```

Astro makes building content sites a joy. Give it a try on your next project.
