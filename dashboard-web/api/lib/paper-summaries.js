import { createHash } from 'node:crypto';
import OpenAI from 'openai';

const cache = new Map();
const CACHE_MS = 6 * 60 * 60 * 1000;

const compactPaper = paper => ({
  id: String(paper.id || '').slice(0, 180),
  title: String(paper.title || '').slice(0, 500),
  journal: String(paper.publisher || '').slice(0, 240),
  year: String(paper.year || '').slice(0, 8),
  abstractEnglish: String(paper.abstractEnglish || '').slice(0, 8000),
});

const clampWords = (value, maximum = 340) => String(value || '')
  .replace(/\s+/g, ' ')
  .trim()
  .split(' ')
  .filter(Boolean)
  .slice(0, maximum)
  .join(' ');

export function paperSummaryCacheKey(papers) {
  return createHash('sha256').update(JSON.stringify((papers || []).map(compactPaper))).digest('hex');
}

export async function summarizePapersVietnamese(papers, options = {}) {
  const selected = (papers || []).slice(0, 5).map(compactPaper).filter(paper => paper.id && paper.abstractEnglish);
  if (!selected.length) return { enabled: true, items: [], model: options.model || 'gpt-5-mini' };

  const key = paperSummaryCacheKey(selected);
  const cached = cache.get(key);
  if (cached && Date.now() - cached.createdAt < CACHE_MS) return cached.value;

  const client = options.client || new OpenAI({ apiKey: options.apiKey || process.env.OPENAI_API_KEY });
  const model = options.model || process.env.OPENAI_PAPER_MODEL || 'gpt-5-mini';
  const response = await client.responses.create({
    model,
    store: false,
    instructions: 'Bạn là biên tập viên khoa học tiếng Việt. Với từng abstract tiếng Anh, hãy viết bản tóm tắt tiếng Việt rõ ràng khoảng 250–320 từ, gồm mục tiêu, phương pháp, kết quả chính và ý nghĩa thực tiễn nếu abstract có nêu. Chỉ dùng thông tin có trong tiêu đề và abstract; tuyệt đối không suy đoán, không thêm số liệu, tác giả, kết luận hoặc bối cảnh không có trong nguồn. Nếu abstract quá ngắn, viết ngắn hơn thay vì bịa thêm. Giữ nguyên thuật ngữ tiếng Anh quan trọng trong ngoặc khi hữu ích.',
    input: JSON.stringify(selected),
    text: {
      format: {
        type: 'json_schema',
        name: 'paper_summaries_vi',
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
                  summaryVi: { type: 'string' },
                },
                required: ['id', 'summaryVi'],
              },
            },
          },
          required: ['items'],
        },
      },
    },
  });

  const parsed = JSON.parse(response.output_text || '{"items":[]}');
  const allowedIds = new Set(selected.map(paper => paper.id));
  const items = (parsed.items || [])
    .filter(item => allowedIds.has(item.id))
    .map(item => {
      const summaryVi = clampWords(item.summaryVi);
      return { id: item.id, summaryVi, wordCount: summaryVi ? summaryVi.split(' ').length : 0 };
    })
    .filter(item => item.summaryVi);
  const value = { enabled: true, model, items };
  cache.set(key, { createdAt: Date.now(), value });
  if (cache.size > 20) cache.delete(cache.keys().next().value);
  return value;
}
