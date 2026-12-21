import { expect, test } from 'vitest';
import { shareLinks } from '../../src/lib/share';

test('share links point at LinkedIn and X with encoded url and title', () => {
  const l = shareLinks('https://alenjoses.com/blog/a b/', 'Evals & guardrails');
  expect(l.linkedin).toBe('https://www.linkedin.com/sharing/share-offsite/?url=https%3A%2F%2Falenjoses.com%2Fblog%2Fa%20b%2F');
  expect(l.x).toBe('https://x.com/intent/post?text=Evals%20%26%20guardrails&url=https%3A%2F%2Falenjoses.com%2Fblog%2Fa%20b%2F');
});

test('the WhatsApp link sends the title and the address as one message', () => {
  const l = shareLinks('https://alenjoses.com/blog/a/', 'Evals & guardrails');
  expect(l.whatsapp).toBe('https://wa.me/?text=Evals%20%26%20guardrails%20https%3A%2F%2Falenjoses.com%2Fblog%2Fa%2F');
});
