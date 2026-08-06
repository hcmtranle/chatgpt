import { isAuthenticated } from './auth.js';

export default async function handler(req, res) {
  if (!isAuthenticated(req)) return res.status(401).json({ error: 'Cần đăng nhập để xem dữ liệu Dashboard.' });
  const endpoint = process.env.DASHBOARD_API_URL;
  if (!endpoint) return res.status(503).json({ error: 'Chưa cấu hình DASHBOARD_API_URL trên Vercel.' });
  try {
    const source = new URL(endpoint);
    source.searchParams.set('token', process.env.DASHBOARD_SESSION_SECRET || '');
    const response = await fetch(source, { headers: { Accept: 'application/json' } });
    if (!response.ok) throw new Error(`Nguồn dữ liệu trả về ${response.status}`);
    const data = await response.json();
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json(data);
  } catch (error) {
    return res.status(502).json({ error: 'Không thể đọc dữ liệu Google Sheets.', detail: error.message });
  }
}
