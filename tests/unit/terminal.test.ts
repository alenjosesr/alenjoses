import { describe, expect, test } from 'vitest';
import { completeCommand, runCommand } from '../../src/lib/terminal';

describe('runCommand', () => {
  test('whoami introduces Alen', () => {
    expect(runCommand('whoami').lines[0].text).toContain('Alen Joses R');
  });
  test('navigation commands are trimmed and case-insensitive', () => {
    expect(runCommand('  WORK ').navigate).toBe('/work/');
    expect(runCommand('writing').navigate).toBe('/blog/');
    expect(runCommand('blog').navigate).toBe('/blog/');
    expect(runCommand('play').navigate).toBe('/play/');
    expect(runCommand('resume').navigate).toBe('/resume/');
  });
  test('subscribe opens the newsletter page', () => {
    expect(runCommand('subscribe').navigate).toBe('/subscribe/');
    expect(runCommand('help').lines.map((l) => l.text).join(' ')).toContain('subscribe');
  });
  test('contact links the email', () => {
    expect(runCommand('contact').lines.some((l) => l.href === 'mailto:alenjosesr@gmail.com')).toBe(true);
  });
  test('unknown commands explain themselves', () => {
    expect(runCommand('sudo rm -rf /').lines[0].text).toBe('command not found: sudo. Try "help".');
  });
  test('empty input prints nothing', () => {
    expect(runCommand('   ').lines).toHaveLength(0);
  });
  test('clear and theme set flags', () => {
    expect(runCommand('clear').clear).toBe(true);
    expect(runCommand('theme').toggleTheme).toBe(true);
  });
  test('help lists every command', () => {
    const text = runCommand('help').lines.map((l) => l.text).join(' ');
    for (const c of ['whoami', 'work', 'blog', 'play', 'resume', 'contact', 'theme', 'clear']) expect(text).toContain(c);
  });
});

describe('completeCommand', () => {
  test('completes a unique prefix', () => {
    expect(completeCommand('wh')).toBe('whoami');
    expect(completeCommand('RES')).toBe('resume');
  });
  test('returns null when ambiguous or unknown', () => {
    expect(completeCommand('w')).toBeNull();
    expect(completeCommand('zz')).toBeNull();
    expect(completeCommand('')).toBeNull();
  });
});

test('build asks the page to replay its build, and help lists it', () => {
  expect(runCommand('build').build).toBe(true);
  expect(runCommand('help').lines.some((l) => l.text.includes('build'))).toBe(true);
  expect(completeCommand('bu')).toBe('build');
});
