import { passwordsMatch, sessionCookie } from './auth.js';

export default function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Chỉ hỗ trợ POST.' });
  const password = req.body?.password || '';
  const expected = process.env.DASHBOARD_ACCESS_PASSWORD;
  if (!expected || !process.env.DASHBOARD_SESSION_SECRET) return res.status(503).json({ error: 'Chưa cấu hình bảo mật Dashboard.' });
  if (!passwordsMatch(password, expected)) return res.status(401).json({ error: 'Mật khẩu chưa đúng.' });
  res.setHeader('Set-Cookie', sessionCookie());
  return res.status(200).json({ ok: true });
}
