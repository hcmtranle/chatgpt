import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyGmailMessages, gmailTriageCacheKey } from '../api/lib/gmail-ai.js';

test('gmail AI only sends compact metadata and rejects unknown IDs', async () => {
  let request;
  const client = { responses: { create: async value => {
    request = value;
    return { output_text: JSON.stringify({ items: [
      { id: 'm1', needsAction: true, priority: 'Cao', suggestedLabel: 'Cần xử lý', reason: 'Có hạn phản hồi.' },
      { id: 'unknown', needsAction: true, priority: 'Cao', suggestedLabel: 'Cần xử lý', reason: 'Không hợp lệ.' },
    ] }) };
  } } };
  const result = await classifyGmailMessages([{ id: 'm1', from: 'a@example.com', subject: 'Phản hồi', snippet: 'x'.repeat(900), body: 'không được gửi' }], { client, model: 'test-model' });
  const payload = JSON.parse(request.input);
  assert.equal(payload[0].snippet.length, 420);
  assert.equal('body' in payload[0], false);
  assert.equal(request.store, false);
  assert.equal(result.items.length, 1);
  assert.equal(result.items[0].id, 'm1');
});

test('gmail AI cache key is stable for the same compact metadata', () => {
  const first = gmailTriageCacheKey([{ id: 'm1', subject: 'A', snippet: 'B' }]);
  const second = gmailTriageCacheKey([{ id: 'm1', subject: 'A', snippet: 'B', ignored: true }]);
  assert.equal(first, second);
});
