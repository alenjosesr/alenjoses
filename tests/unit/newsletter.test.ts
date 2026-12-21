import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { addressKey, confirmEmail, isEmail, newToken, normalizeEmail, tokenAge } from '../../src/lib/newsletter';

const secret = 'a-test-secret-that-is-long-enough-123';

describe('isEmail', () => {
  test('accepts a normal address', () => {
    expect(isEmail('a@b.co')).toBe(true);
    expect(isEmail('  reader.name+news@mail.example.com ')).toBe(true);
  });

  test('rejects things that are not an address', () => {
    for (const bad of ['', 'a@b', 'a b@c.com', 'no-at.com', 'a@@b.com', `${'x'.repeat(250)}@b.co`, 42, null, undefined]) {
      expect(isEmail(bad), String(bad)).toBe(false);
    }
  });
});

describe('confirm token', () => {
  test('is a time plus a random id, never the address', () => {
    const now = Date.UTC(2026, 11, 22);
    const t = newToken(now);
    expect(t).toMatch(/^[0-9a-z]+-[0-9a-f-]{36}$/);
    expect(newToken(now)).not.toBe(t);
    expect(tokenAge(t, now + 5000)).toBe(5000);
  });

  test('anything else has no age', () => {
    for (const bad of ['', 'garbage', 'abc-123', `${newToken()}x`, '../pending/x']) expect(tokenAge(bad), bad).toBeNull();
    expect(tokenAge(newToken(Date.now() + 60_000))).toBeNull();
  });
});

describe('address key', () => {
  test('same address in any case gives the same key, and the key hides the address', () => {
    const key = addressKey(normalizeEmail(' Reader@Example.com '), secret);
    expect(key).toBe(addressKey('reader@example.com', secret));
    expect(key).not.toContain('reader');
    expect(addressKey('reader@example.com', 'some-other-secret-value-0000000000')).not.toBe(key);
  });
});

test('the confirm email links to the confirm address', () => {
  const link = 'https://alenjoses.com/newsletter/confirm/?t=abc';
  const mail = confirmEmail(link);
  expect(mail.subject).toBe('Confirm your subscription');
  expect(mail.html).toContain(link);
  expect(mail.text).toContain(link);
  expect(mail.html).not.toContain('RESEND');
});

test('local secrets stay out of git', () => {
  const lines = readFileSync('.gitignore', 'utf8').split('\n');
  expect(lines).toContain('.env');
  expect(lines).toContain('.env.*');
  expect(lines).toContain('!.env.example');
});
