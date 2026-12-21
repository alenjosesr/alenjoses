// The published articles, for the deploy-succeeded function: it compares this list across
// deploys to find a new article. Drafts are left out, as everywhere else in production.
import { getPublishedPosts } from '../../lib/blog';
import { readingTime } from '../../lib/posts';
import type { Article } from '../../lib/newsletter';

export async function GET() {
  const posts = await getPublishedPosts();
  const list: Article[] = posts.map((p) => ({
    slug: p.id,
    title: p.data.title,
    description: p.data.description,
    tags: p.data.tags,
    minutes: readingTime(p.body ?? ''),
    newsletter: p.data.newsletter,
  }));
  return Response.json(list);
}
