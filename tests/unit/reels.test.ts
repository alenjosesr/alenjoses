import { existsSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { projects } from '../../src/data/projects';
import { reels } from '../../src/data/reels';

describe('reels on /links/', () => {
  test.each(reels.map((r, i) => ({ ...r, i })))('$project has a project and its cover', ({ project, i }) => {
    expect(projects.map((p) => p.name)).toContain(project);
    // Any Reel can be the latest or an older one, so both crops must exist.
    for (const crop of ['wide', 'tall']) expect(existsSync(`public/links/${project}-${crop}.webp`), `${crop} cover of reel ${i}`).toBe(true);
  });

  test('each project appears once, because its name is the card address', () => {
    expect(new Set(reels.map((r) => r.project)).size).toBe(reels.length);
  });
});
