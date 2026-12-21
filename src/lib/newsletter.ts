import { createHmac, timingSafeEqual } from 'node:crypto';

// Shared by the subscribe and confirm functions and the draft script.
export const SITE = 'https://alenjoses.com';
export const FROM = 'Alen Joses R <newsletter@alenjoses.com>';
export const REPLY_TO = 'info@alenjoses.com';
export const BOTS = /bot|crawl|spider|preview|headless|lighthouse|^$/i;

const WEEK = 7 * 864e5;

export function isEmail(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const v = value.trim();
  return v.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
}

// The confirm link carries the Resend contact id, a time and a signature. Never the email address.
const sign = (body: string, secret: string) => createHmac('sha256', secret).update(body).digest('base64url');

export function signToken(contactId: string, secret: string, now = Date.now()): string {
  const body = `${contactId}.${now}`;
  return `${body}.${sign(body, secret)}`;
}

export function verifyToken(token: string, secret: string, now = Date.now(), maxAgeMs = WEEK): string | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [id, ts, sig] = parts;
  const want = Buffer.from(sign(`${id}.${ts}`, secret));
  const got = Buffer.from(sig);
  if (!id || got.length !== want.length || !timingSafeEqual(got, want)) return null;
  const age = now - Number(ts);
  return age >= 0 && age <= maxAgeMs ? id : null;
}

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
