import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);

test('every direct ID selector used by app.js exists in index.html', async () => {
  const [html, script] = await Promise.all([
    readFile(new URL('index.html', root), 'utf8'),
    readFile(new URL('app.js', root), 'utf8'),
  ]);
  const ids = new Set([...html.matchAll(/\sid="([A-Za-z][\w-]*)"/g)].map(match => match[1]));
  const selectors = new Set([...script.matchAll(/\$\('#([A-Za-z][\w-]*)'\)/g)].map(match => match[1]));
  const missing = [...selectors].filter(id => !ids.has(id));
  assert.deepEqual(missing, []);
});

test('index.html does not contain duplicate IDs', async () => {
  const html = await readFile(new URL('index.html', root), 'utf8');
  const ids = [...html.matchAll(/\sid="([A-Za-z][\w-]*)"/g)].map(match => match[1]);
  const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
  assert.deepEqual(duplicates, []);
});

test('Google Apps Script source is valid JavaScript syntax', async () => {
  const source = await readFile(new URL('google-apps-script-api.gs', root), 'utf8');
  assert.doesNotThrow(() => new Function(source));
});

test('source links resolve from the active Apps Script project', async () => {
  const source = await readFile(new URL('google-apps-script-api.gs', root), 'utf8');
  assert.match(source, /spreadsheet\.getUrl\(\)/);
  assert.match(source, /ScriptApp\.getScriptId\(\)/);
  assert.match(source, /github\.com\/hcmtranle\/chatgpt\/tree\/main\/dashboard-web/);
});

test('manual task entry links to the verified source spreadsheet', async () => {
  const script = await readFile(new URL('app.js', root), 'utf8');
  assert.match(script, /docs\.google\.com\/spreadsheets\/d\/1VD-CqNxP4H4YrFR14ee8a2JTAkZvuU72I00zR3ubSic/);
});

test('dashboard branding is dedicated to Cô Thu Hương', async () => {
  const html = await readFile(new URL('index.html', root), 'utf8');
  assert.match(html, /<title>Dashboard Cô Thu Hương<\/title>/);
  assert.match(html, /<h1>Dashboard Cô Thu Hương<\/h1>/);
  assert.doesNotMatch(html, /Dashboard Cô Thu Hương &amp; Thầy Tạo|Dashboard Cô Thu Hương & Thầy Tạo/);
});

test('reference dashboard conveniences are available without duplicating widgets', async () => {
  const [html, script] = await Promise.all([
    readFile(new URL('index.html', root), 'utf8'),
    readFile(new URL('app.js', root), 'utf8'),
  ]);
  assert.match(html, /id="top-sheet-link"/);
  assert.match(html, /id="gmail-unread-badge"/);
  assert.match(html, /id="keyword-list"/);
  assert.match(html, /id="coin-news-list"/);
  assert.match(html, /THÔNG TIN TÀI CHÍNH/);
  assert.match(script, /quickInsightTopics/);
  assert.match(script, /insights\.cryptoNews/);
  assert.equal((html.match(/id="social-list"/g) || []).length, 1);
});
