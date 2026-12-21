import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const work = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/work' }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    role: z.string(),
    company: z.string(),
    period: z.string(),
    tags: z.array(z.string()),
    metrics: z.array(z.object({ value: z.string(), label: z.string() })),
    order: z.number(),
    featured: z.boolean(),
  }),
});

const blog = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
    heroImage: z.string().optional(),
    heroAlt: z.string().optional(),
    ogImage: z.string().optional(), // 1200x630 PNG for link previews; falls back to heroImage
    series: z.string().optional(),
    newsletter: z.boolean().default(true), // false: publish without emailing subscribers
  }),
});

export const collections = { work, blog };
