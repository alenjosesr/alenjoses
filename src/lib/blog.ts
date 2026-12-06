import { getCollection, type CollectionEntry } from 'astro:content';
import { isPublished, sortByDate } from './posts';

/** Posts visible in this build, newest first. Drafts only appear in dev. */
export async function getPublishedPosts(): Promise<CollectionEntry<'blog'>[]> {
  const posts = await getCollection('blog', ({ data }) => isPublished(data, import.meta.env.PROD));
  return sortByDate(posts);
}
