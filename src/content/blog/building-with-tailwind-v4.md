---
title: "Building with Tailwind CSS v4"
description: "Explore the new features and improvements in Tailwind CSS v4 and how to use its CSS-first configuration in your projects."
pubDate: 2026-06-05
author: "Hackmate"
tags: ["tailwind", "css", "design"]
---

Tailwind CSS v4 is a major rewrite that brings a modern CSS-first configuration approach and improved performance.

## What's New in v4

Tailwind v4 shifts from a JavaScript configuration file to a CSS-first setup using `@theme` directives.

### CSS-First Configuration

Instead of `tailwind.config.js`, you define your design tokens directly in CSS:

```css
@import "tailwindcss";

@theme {
  --color-primary: oklch(0.5 0.2 240);
  --color-surface: oklch(0.97 0 0);
  --font-family-display: "Inter", sans-serif;
  --breakpoint-xs: 30rem;
}
```

### Custom Variants

Define custom variants with `@custom-variant`:

```css
@custom-variant dark (&:where(.dark, .dark *));

@custom-variant portrait (&:where(portrait));
```

### Custom Utilities

Create reusable utilities with `@utility`:

```css
@utility text-balance {
  text-wrap: balance;
}

@utility scrollbar-hide {
  -ms-overflow-style: none;
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }
}
```

## Migration from v3

The upgrade from v3 to v4 requires attention to these key differences:

| v3 | v4 |
|---|---|
| `@tailwind base/components/utilities` | `@import "tailwindcss"` |
| `tailwind.config.js` | `@theme` in CSS |
| `@layer utilities` | `@utility` |
| `@variants` / `@responsive` | `@custom-variant` |

### Important Gotchas

The default border color now uses `currentColor` instead of `gray-200`. Ring width defaults to 1px instead of 3px. Stacked variants apply left-to-right, which is reverse order from v3:

```css
/* v3: dark:hover:bg-red-500 */
/* v4: hover:dark:bg-red-500 -- left to right */
```

## Using with Vite

The `@tailwindcss/vite` plugin is the recommended way to use Tailwind v4 with Vite-based frameworks:

```ts
import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [tailwindcss()],
});
```

Tailwind v4 represents a significant step forward for utility-first CSS, making configuration more intuitive and leveraging modern CSS features.
