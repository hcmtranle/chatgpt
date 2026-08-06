import { expiredSessionCookie } from './auth.js';

export default function handler(req, res) {
  res.setHeader('Set-Cookie', expiredSessionCookie());
  return res.status(200).json({ ok: true });
}
