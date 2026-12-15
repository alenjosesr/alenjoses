import { readdirSync, readFileSync } from 'node:fs';

const DIR = 'src/content/blog';

/** Slugs of every post that gets built for production, so new posts are tested without editing the specs. */
export const POSTS = readdirSync(DIR)
  .filter((file) => /\.mdx?$/.test(file))
  .filter((file) => {
    const frontmatter = readFileSync(`${DIR}/${file}`, 'utf8').split(/^---\s*$/m)[1] ?? '';
    return !/^draft:\s*true\b/m.test(frontmatter);
  })
  .map((file) => file.replace(/\.mdx?$/, ''));
