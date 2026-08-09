import test from 'node:test';
import assert from 'node:assert/strict';
import { buildAnalytics, latestRows } from '../api/vn-market.js';

test('latestRows keeps the newest session for each symbol', () => {
  const rows = latestRows([
    { symbol: 'VNM', tradingDate: '2026/08/06', closePrice: 59 },
    { symbol: 'VNM', tradingDate: '2026/08/07', closePrice: 60 },
    { symbol: 'FPT', tradingDate: '2026/08/07', closePrice: 100 },
  ]);
  assert.equal(rows.length, 2);
  assert.equal(rows.find(row => row.symbol === 'VNM').closePrice, 60);
});

test('buildAnalytics groups sectors and separates active inflow/outflow', () => {
  const info = [
    { symbol: 'AAA', symbolNameVi: 'AAA', icbName: 'Công nghệ' },
    { symbol: 'BBB', symbolNameVi: 'BBB', icbName: 'Ngân hàng' },
  ];
  const summary = [
    { symbol: 'AAA', tradingDate: '2026/08/07', closePrice: 10, priceChange: 1, priceChangePercent: 10, totalMatch: 100, totalMatchValue: 1000, totalTradeBuy: 80, totalTradeSell: 20 },
    { symbol: 'BBB', tradingDate: '2026/08/07', closePrice: 20, priceChange: -1, priceChangePercent: -5, totalMatch: 200, totalMatchValue: 2000, totalTradeBuy: 40, totalTradeSell: 120 },
  ];
  const result = buildAnalytics(info, summary, null, ['AAA']);
  assert.equal(result.breadth.advance, 1);
  assert.equal(result.breadth.decline, 1);
  assert.equal(result.activeFlow.inflow[0].symbol, 'AAA');
  assert.equal(result.activeFlow.outflow[0].symbol, 'BBB');
  assert.equal(result.watchlist[0].symbol, 'AAA');
});
