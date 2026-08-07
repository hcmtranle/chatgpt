import { isAuthenticated } from './auth.js';
import { classifyGmailMessages } from './lib/gmail-ai.js';

const WRITE_ACTIONS = new Set([
  'upsertSheetTask',
  'deleteSheetTask',
  'createCalendarEvent',
  'updateCalendarEvent',
  'deleteCalendarEvent',
  'createGoogleTask',
  'updateGoogleTask',
  'completeGoogleTask',
  'deleteGoogleTask',
  'setGmailActionLabel',
  'markGmailThreadRead',
]);

const sourceEndpoint = () => {
  const endpoint = process.env.DASHBOARD_API_URL;
  if (!endpoint) throw new Error('Chưa cấu hình DASHBOARD_API_URL trên Vercel.');
  return endpoint;
};

async function readDashboard() {
  const source = new URL(sourceEndpoint());
  source.searchParams.set('token', process.env.DASHBOARD_SESSION_SECRET || '');
  const response = await fetch(source, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) throw new Error(`Nguồn dữ liệu trả về ${response.status}`);
  const dashboard = await response.json();
  const messages = Array.isArray(dashboard.gmailDigest?.messages) ? dashboard.gmailDigest.messages : [];
  if (!process.env.OPENAI_API_KEY) {
    dashboard.gmailAi = { enabled: false, reason: 'Chưa cấu hình OPENAI_API_KEY.' };
    return dashboard;
  }
  try {
    const triage = await classifyGmailMessages(messages);
    const byId = new Map(triage.items.map(item => [item.id, item]));
    dashboard.gmailDigest.messages = messages.map(message => ({ ...message, ai: byId.get(message.id) || null }));
    dashboard.gmailAi = { enabled: true, model: triage.model, analyzed: triage.items.length, privacy: 'Chỉ gửi người gửi, tiêu đề, trạng thái và tối đa 420 ký tự đoạn trích; store=false.' };
  } catch (error) {
    dashboard.gmailAi = { enabled: false, reason: `AI tạm thời không khả dụng: ${error.message}` };
    dashboard.warnings = [...(dashboard.warnings || []), 'Không thể phân loại Gmail bằng AI; dữ liệu nhãn Gmail vẫn hoạt động.'];
  }
  return dashboard;
}

async function writeDashboard(action, data) {
  if (!WRITE_ACTIONS.has(action)) throw new Error('Hành động không được hỗ trợ.');
  const response = await fetch(sourceEndpoint(), {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({
      token: process.env.DASHBOARD_SESSION_SECRET || '',
      action,
      data: data && typeof data === 'object' ? data : {},
    }),
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) throw new Error(`Nguồn dữ liệu trả về ${response.status}`);
  const result = await response.json();
  if (!result.ok) throw new Error(result.error || 'Google không nhận thay đổi.');
  return result;
}

export default async function handler(req, res) {
  if (!isAuthenticated(req)) {
    return res.status(401).json({ error: 'Cần đăng nhập để xem dữ liệu Dashboard.' });
  }
  res.setHeader('Cache-Control', 'no-store');
  try {
    if (req.method === 'GET') return res.status(200).json(await readDashboard());
    if (req.method === 'POST') {
      const action = String(req.body?.action || '');
      return res.status(200).json(await writeDashboard(action, req.body?.data));
    }
    return res.status(405).json({ error: 'Chỉ hỗ trợ GET và POST.' });
  } catch (error) {
    const status = String(error.message).startsWith('Chưa cấu hình') ? 503 : 502;
    return res.status(status).json({
      error: req.method === 'POST' ? 'Không thể ghi thay đổi lên Google.' : 'Không thể đọc dữ liệu Google.',
      detail: error.message,
    });
  }
}
