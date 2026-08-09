import test from 'node:test';
import assert from 'node:assert/strict';
import { paperSummaryCacheKey, summarizePapersVietnamese } from '../api/lib/paper-summaries.js';

const paper = {
  id: '10.1000/test',
  title: 'AI in primary education',
  publisher: 'Journal of Education',
  year: 2026,
  abstractEnglish: 'This study examines classroom practice and reports the methods, findings and practical implications for teachers.'.repeat(12),
  url: 'https://doi.org/10.1000/test',
};

test('paper summary sends only public scholarly metadata and disables storage', async () => {
  let request;
  const summary = Array.from({ length: 280 }, (_, index) => `từ${index + 1}`).join(' ');
  const client = { responses: { create: async value => {
    request = value;
    return { output_text: JSON.stringify({ items: [{ id: paper.id, summaryVi: summary }, { id: 'unknown', summaryVi: 'bỏ qua' }] }) };
  } } };
  const result = await summarizePapersVietnamese([{ ...paper, privateNote: 'không gửi' }], { client, model: 'test-model' });
  const payload = JSON.parse(request.input);
  assert.equal(request.store, false);
  assert.equal('privateNote' in payload[0], false);
  assert.equal('url' in payload[0], false);
  assert.equal(result.items.length, 1);
  assert.equal(result.items[0].wordCount, 280);
});

test('paper summary cache key only uses compact public source fields', () => {
  assert.equal(paperSummaryCacheKey([paper]), paperSummaryCacheKey([{ ...paper, ignored: true }]));
});
