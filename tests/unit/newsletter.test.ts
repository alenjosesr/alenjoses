import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { confirmEmail, isEmail, signToken, verifyToken } from '../../src/lib/newsletter';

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
  test('a fresh token gives back the contact id', () => {
    expect(verifyToken(signToken('c1', secret), secret)).toBe('c1');
  });

  test('any changed part is refused', () => {
    const [id, ts, sig] = signToken('c1', secret).split('.');
    expect(verifyToken(`c2.${ts}.${sig}`, secret)).toBeNull();
    expect(verifyToken(`${id}.${Number(ts) + 1}.${sig}`, secret)).toBeNull();
    expect(verifyToken(`${id}.${ts}.${sig.slice(0, -2)}xx`, secret)).toBeNull();
    expect(verifyToken('garbage', secret)).toBeNull();
    expect(verifyToken('', secret)).toBeNull();
  });

  test('another secret is refused', () => {
    expect(verifyToken(signToken('c1', secret), 'some-other-secret-value-0000000000')).toBeNull();
  });

  test('a token older than seven days is refused', () => {
    const now = Date.UTC(2026, 11, 22);
    const token = signToken('c1', secret, now);
    expect(verifyToken(token, secret, now + 6 * 864e5)).toBe('c1');
    expect(verifyToken(token, secret, now + 8 * 864e5)).toBeNull();
  });
});

test('the confirm email links to the confirm address', () => {
  const link = 'https://alenjoses.com/api/confirm?t=abc';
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
