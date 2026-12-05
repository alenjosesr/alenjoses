import { expect, test } from 'vitest';
import { resume } from '../../src/data/resume';

test('public email is the gmail address', () => {
  expect(resume.email).toBe('alenjosesr@gmail.com');
});

test('resume data contains no phone number', () => {
  expect(JSON.stringify(resume)).not.toMatch(/\+?\d[\d\s-]{8,}\d/);
});

test('roles are newest first across IBM, Red Hat and Comcast', () => {
  expect(resume.roles.map((r) => r.company)).toEqual(['IBM', 'Red Hat', 'Comcast', 'Comcast', 'Comcast']);
  expect(resume.roles[0].end).toBeNull();
});
