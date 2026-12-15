import { expect, test } from 'vitest';
import { resume } from '../../src/data/resume';

test('public email is the gmail address', () => {
  expect(resume.email).toBe('alenjosesr@gmail.com');
});

test('resume data contains no phone number', () => {
  expect(JSON.stringify(resume)).not.toMatch(/\+?\d[\d\s-]{8,}\d/);
});

test('roles are newest first, with the current one at Red Hat', () => {
  expect(resume.roles.map((r) => r.company)).toEqual(['Red Hat', 'Comcast', 'Comcast', 'Comcast']);
  expect(resume.roles[0].title).toBe('Senior AI Engineer');
  expect(resume.roles[0].end).toBeNull();
  expect(resume.roles[0].bullets.slice(0, 2).map((b) => b.label)).toEqual(['Crafting reliable production agents', 'Enterprise agent platform']);
});

test('earlier builds come from LinkedIn, newest first', () => {
  expect(resume.earlierBuilds).toHaveLength(6);
  expect(resume.earlierBuilds.map((b) => b.title)).toContain('Versatile Land Rover');
  expect(resume.earlierBuilds[0].title).toBe('Gesture recognition with AI/ML and IoT');
});
