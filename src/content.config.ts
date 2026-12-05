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

export const collections = { work };
