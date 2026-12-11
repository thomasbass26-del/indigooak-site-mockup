import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const regions = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/regions' }),
  schema: z.object({
    name: z.string(),
    order: z.number(),
    summary: z.string(),
    photo: z.string().optional(),
    photoAlt: z.string().optional(),
    photoCredit: z.string().optional(),
    mls: z.string(),
    servedBy: z.string(),
    alsoNote: z.string().optional(),
    intro: z.string().optional(),
  }),
});

const offices = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/offices' }),
  schema: z.object({
    name: z.string(),
    order: z.number(),
    status: z.enum(['open', 'opening']),
    statusLabel: z.string(),
    region: z.string(),
    brand: z.enum(['indigooak', 'litchfield', 'blackstream']),
    address: z.array(z.string()).optional(),
    phone: z.string().optional(),
    email: z.string().optional(),
    hours: z.string().optional(),
    leadership: z.array(z.string()).optional(),
    intro: z.string(),
    photo: z.string().optional(),
    photoAlt: z.string().optional(),
    sources: z.array(z.string()),
    needs: z.array(z.string()).default([]),
  }),
});

const communities = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/communities' }),
  schema: z.object({
    name: z.string(),
    region: z.string(),
    office: z.string().optional(),
    mls: z.string(),
    search: z.string().optional(),
    photo: z.string().optional(),
    photoAlt: z.string().optional(),
    photoCredit: z.string().optional(),
    photoPos: z.string().optional(),
    status: z.enum(['published', 'draft']).default('draft'),
    neighborhoods: z.array(z.string()).default([]),
    area: z.string().optional(),
    neighborhoodsNote: z.string().optional(),
    sources: z.array(z.string()).default([]),
    needs: z.array(z.string()).default([]),
  }),
});

const journal = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/journal' }),
  schema: z.object({
    title: z.string(),
    date: z.date(),
    summary: z.string(),
    author: z.string(),
    status: z.enum(['published', 'draft']).default('draft'),
    link: z.string().optional(),
    office: z.string().optional(),
    sources: z.array(z.string()).default([]),
  }),
});

const people = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/people' }),
  schema: z.object({
    name: z.string(),
    title: z.string(),
    group: z.enum(['leadership', 'administrative', 'marketing', 'advisors']),
    office: z.string(),
    order: z.number(),
    photo: z.string().optional(),
    bio: z.string().optional(),
    phone: z.string().optional(),
    email: z.string().optional(),
    sources: z.array(z.string()).default([]),
    needs: z.array(z.string()).default([]),
  }),
});

const sources = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/sources' }),
  schema: z.object({
    claim: z.string(),
    source: z.string(),
    url: z.string().optional(),
    checked: z.string(),
    status: z.enum(['verified', 'needs-confirmation', 'placeholder']),
    note: z.string().optional(),
  }),
});

export const collections = { regions, offices, communities, journal, people, sources };
