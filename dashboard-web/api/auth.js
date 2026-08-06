import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

const cookieName = 'dashboard_session';

const digest = value => createHash('sha256').update(String(value || '')).digest();

export function passwordsMatch(actual, expected) {
  return timingSafeEqual(digest(actual), digest(expected));
}

export function sessionValue() {
  const secret = process.env.DASHBOARD_SESSION_SECRET;
  if (!secret) return '';
  return createHmac('sha256', secret).update('dashboard-session-v1').digest('hex');
}

export function isAuthenticated(req) {
  const expected = sessionValue();
  const cookies = Object.fromEntries(String(req.headers.cookie || '').split(';').map(value => {
    const index = value.indexOf('=');
    return index === -1 ? [] : [value.slice(0, index).trim(), decodeURIComponent(value.slice(index + 1).trim())];
  }).filter(pair => pair.length));
  return Boolean(expected && cookies[cookieName] && passwordsMatch(cookies[cookieName], expected));
}

export function sessionCookie() {
  return `${cookieName}=${sessionValue()}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=28800`;
}

export function expiredSessionCookie() {
  return `${cookieName}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;
}
