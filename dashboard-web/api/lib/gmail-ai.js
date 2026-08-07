import { createHash } from 'node:crypto';
import OpenAI from 'openai';

const cache = new Map();
const CACHE_MS = 30 * 60 * 1000;

function compactMessage(message) {
  return {
    id: String(message.id || '').slice(0, 100),
    from: String(message.from || '').slice(0, 160),
    subject: String(message.subject || '').slice(0, 220),
    snippet: String(message.snippet || '').slice(0, 420),
    unread: Boolean(message.unread),
    important: Boolean(message.important),
    needsActionLabel: Boolean(message.needsActionLabel),
  };
}

export function gmailTriageCacheKey(messages) {
  return createHash('sha256').update(JSON.stringify(messages.map(compactMessage))).digest('hex');
}

export async function classifyGmailMessages(messages, options = {}) {
  const selected = (messages || []).slice(0, 15).map(compactMessage).filter(message => message.id);
  if (!selected.length) return { enabled: true, items: [], model: options.model || 'gpt-5-mini' };
  const key = gmailTriageCacheKey(selected);
  const cached = cache.get(key);
  if (cached && Date.now() - cached.createdAt < CACHE_MS) return cached.value;

  const client = options.client || new OpenAI({ apiKey: options.apiKey || process.env.OPENAI_API_KEY });
  const model = options.model || process.env.OPENAI_GMAIL_MODEL || 'gpt-5-mini';
  const response = await client.responses.create({
    model,
    store: false,
    instructions: 'Bạn phân loại hộp thư công việc của hai nhà giáo Việt Nam. Chỉ dựa trên metadata và đoạn trích được cung cấp. Ưu tiên thư có hạn xử lý, yêu cầu phản hồi, hành chính nhà trường, bảo mật hoặc tài khoản. Không suy đoán dữ liệu không có trong thư. Không tự động thực hiện hành động.',
    input: JSON.stringify(selected),
    text: {
      format: {
        type: 'json_schema',
        name: 'gmail_triage',
        strict: true,
        schema: {
          type: 'object',
          additionalProperties: false,
          properties: {
            items: {
              type: 'array',
              items: {
                type: 'object',
                additionalProperties: false,
                properties: {
                  id: { type: 'string' },
                  needsAction: { type: 'boolean' },
                  priority: { type: 'string', enum: ['Cao', 'Trung bình', 'Thấp'] },
                  suggestedLabel: { type: 'string', enum: ['Cần xử lý', 'Tham khảo', 'Bỏ qua'] },
                  reason: { type: 'string' },
                },
                required: ['id', 'needsAction', 'priority', 'suggestedLabel', 'reason'],
              },
            },
          },
          required: ['items'],
        },
      },
    },
  });
  const parsed = JSON.parse(response.output_text || '{"items":[]}');
  const allowedIds = new Set(selected.map(message => message.id));
  const items = (parsed.items || []).filter(item => allowedIds.has(item.id)).map(item => ({
    id: item.id,
    needsAction: Boolean(item.needsAction),
    priority: ['Cao', 'Trung bình', 'Thấp'].includes(item.priority) ? item.priority : 'Thấp',
    suggestedLabel: ['Cần xử lý', 'Tham khảo', 'Bỏ qua'].includes(item.suggestedLabel) ? item.suggestedLabel : 'Tham khảo',
    reason: String(item.reason || '').slice(0, 220),
  }));
  const value = { enabled: true, model, items };
  cache.set(key, { createdAt: Date.now(), value });
  if (cache.size > 30) cache.delete(cache.keys().next().value);
  return value;
}
