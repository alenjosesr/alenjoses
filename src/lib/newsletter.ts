import { createHmac, randomUUID } from 'node:crypto';

// Shared by the subscribe and confirm functions and the draft script.
export const SITE = 'https://alenjoses.com';
export const FROM = 'Alen Joses R <newsletter@alenjoses.com>';
export const REPLY_TO = 'info@alenjoses.com';
export { BOTS } from './bots.ts';

/** A confirm link works for a week. */
export const WEEK = 7 * 864e5;
/** One confirm email per address per hour, so nobody can flood an inbox. */
export const COOLDOWN = 36e5;
/** Resend's free plan sends 100 emails a day; keep some for everything else. */
export const DAILY_CAP = 80;
/** More new articles than this in one deploy looks like a mistake: they wait as drafts instead. */
export const MAX_AUTO_SEND = 2;

/** One entry of /newsletter/articles.json, which the build writes for the deploy-succeeded function. */
export type Article = { slug: string; title: string; description: string; tags: string[]; minutes: number; newsletter: boolean };

export function isArticleList(value: unknown): value is Article[] {
  return Array.isArray(value) && value.every((a) =>
    a && typeof a === 'object' && /^[a-z0-9-]+$/.test(a.slug) && typeof a.title === 'string' && typeof a.description === 'string'
    && Array.isArray(a.tags) && Number.isInteger(a.minutes) && typeof a.newsletter === 'boolean');
}

export function isEmail(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const v = value.trim();
  return v.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
}

export const normalizeEmail = (value: string) => value.trim().toLowerCase();

// The confirm link carries a time and a random id. Never the email address.
export const newToken = (now = Date.now()) => `${now.toString(36)}-${randomUUID()}`;

/** Milliseconds since the token was made, or null if it isn't one of ours. */
export function tokenAge(token: string, now = Date.now()): number | null {
  const m = /^([0-9a-z]{6,12})-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.exec(token);
  if (!m) return null;
  const age = now - parseInt(m[1], 36);
  return age >= 0 ? age : null;
}

/** Stored instead of the address, to remember who was sent a confirm email. */
export const addressKey = (email: string, secret: string) => createHmac('sha256', secret).update(email).digest('hex');

/** Light "printout" colours: dark emails break in Gmail and Outlook. */
export const MAIL = { bg: '#f4f5f0', card: '#ffffff', rule: '#c8cec4', ink: '#0f1210', text: '#1d231f', small: '#5f6a62', accent: '#2f6b00' };
const MONO = "'JetBrains Mono',Menlo,Consolas,monospace";
const SANS = "Archivo,'Helvetica Neue',Arial,sans-serif";

export function confirmEmail(link: string): { subject: string; html: string; text: string } {
  const subject = 'Confirm your subscription';
  const html = `<!doctype html><html><body style="margin:0;background:${MAIL.bg};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${MAIL.bg};padding:24px 12px;"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;border:1px solid ${MAIL.rule};background:${MAIL.bg};font-family:${MONO};color:${MAIL.text};">
<tr><td style="padding:14px 20px;border-bottom:1px solid ${MAIL.rule};font-size:12px;color:${MAIL.small};">alenjoses.com / newsletter</td></tr>
<tr><td style="padding:22px 20px;">
<p style="margin:0 0 10px;font-family:${SANS};font-weight:800;font-size:22px;line-height:1.2;color:${MAIL.ink};">One click and you're in</p>
<p style="margin:0 0 18px;font-size:14px;line-height:1.6;">Confirm your email to get my next article the day it's published.</p>
<a href="${link}" style="display:inline-block;background:${MAIL.accent};color:#ffffff;padding:10px 16px;font-size:14px;text-decoration:none;">Confirm</a>
<p style="margin:18px 0 0;font-size:12px;color:${MAIL.small};">If this wasn't you, ignore this email.</p>
</td></tr></table></td></tr></table></body></html>`;
  const text = `One click and you're in\n\nConfirm your email to get my next article the day it's published:\n${link}\n\nIf this wasn't you, ignore this email.\n\nAlen Joses R · alenjoses.com`;
  return { subject, html, text };
}
