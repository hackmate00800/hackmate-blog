---
title: "Design Principles for the Web"
description: "Timeless design principles that make websites more usable, accessible, and enjoyable to interact with."
pubDate: 2026-06-10
author: "Hackmate"
tags: ["design", "ux", "accessibility"]
---

Good web design is invisible. When done well, users focus on the content, not the container.

## 1. Typography Matters

Choose typefaces deliberately. Pair a characterful display face with a readable body face. Set a clear type scale with intentional weights, widths, and spacing.

> Typography carries the personality of the page. Make it a memorable part of the design, not a neutral delivery vehicle.

### Font Pairing Examples

| Display | Body | Use Case |
|---|---|---|
| Geist | Geist Mono | Developer blogs, technical content |
| Satoshi | JetBrains Mono | Creative tech, startups |
| Cabinet Grotesk | Inter Tight | Modern SaaS, marketing |
| Playfair Display | Plus Jakarta Sans | Editorial, magazine |

## 2. Structure is Information

Structural devices -- spacing, dividers, labels -- should encode something true about the content, not decorate it.

A numbered list (01, 02, 03) should only appear when the content actually follows a sequence. Using numbers as decoration is a common AI-generated design tell.

```css
/* Good: meaningful structure */
.section + .section {
  margin-top: 4rem;
  border-top: 1px solid var(--color-border);
}

/* Bad: decorative structure that means nothing */
.step-01,
.step-02,
.step-03 {
  /* just numbers, no actual process */
}
```

## 3. Motion Must Be Motivated

Before adding any animation, ask: "What does this communicate?"

Valid answers:
- **Hierarchy** -- Drawing attention to the right thing
- **Storytelling** -- Revealing content in sequence matching a narrative
- **Feedback** -- Acknowledging a user action
- **State transition** -- Showing something changed

Keep easing smooth and restrained. A common mistake is adding GSAP ScrollTrigger animations without asking why each one exists.

## 4. Constraints Create Creativity

A limited color palette, a tight spacing scale, and a consistent radius family force deliberate decisions. Every element must earn its place.

```css
/* Define a tight system */
@theme {
  --color-brand: oklch(0.62 0.19 260);
  --color-surface: oklch(0.97 0 0);
  --color-text: oklch(0.2 0 0);
  --spacing: 4px;
  --radius: 8px;
}
```

Max one accent color per page. Saturation below 80% by default.

## 5. Accessibility is Not Optional

Design for everyone from the start:

- **WCAG AA** contrast minimum (4.5:1 for body text)
- **Keyboard navigation** with visible focus rings
- **Reduced motion** support via `prefers-reduced-motion`
- **Screen reader** compatibility with proper landmarks

```css
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

The best designs are the ones users never notice -- because they're too busy enjoying the content.
