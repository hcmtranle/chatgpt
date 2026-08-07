import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTradeLevels, scoreCandles } from '../api/lib/indicators.js';

function candles(direction = 1) {
  let close = 2000;
  return Array.from({ length: 180 }, (_, index) => {
    const acceleration = index > 100 ? (index - 100) * 0.002 : 0;
    const move = direction * (0.25 + acceleration) + Math.sin(index / 5) * 0.03;
    const open = close;
    close += move;
    return {
      time: 1700000000000 + index * 300000,
      open,
      high: Math.max(open, close) + 0.4,
      low: Math.min(open, close) - 0.4,
      close,
      volume: 100 + index,
    };
  });
}

test('MTF score identifies a strong rising sequence', () => {
  const result = scoreCandles(candles(1));
  assert.ok(result.long >= 20);
  assert.ok(result.long > result.short);
  assert.ok(result.emaFast > result.emaSlow);
  assert.ok(result.rsi > 50);
  assert.ok(result.atr > 0);
});

test('MTF score identifies a strong falling sequence', () => {
  const result = scoreCandles(candles(-1));
  assert.ok(result.short >= 20);
  assert.ok(result.short > result.long);
  assert.ok(result.emaFast < result.emaSlow);
  assert.ok(result.rsi < 50);
});

test('trade levels respect direction and three-stage exits', () => {
  const series = candles(1);
  const metric = scoreCandles(series);
  const metrics = { '5m': metric, '15m': metric, '1h': metric };
  const entry = series.at(-1).close;
  const levels = buildTradeLevels('LONG', entry, metrics, series);
  assert.equal(levels.stopLoss.length, 3);
  assert.equal(levels.takeProfit.length, 3);
  assert.ok(levels.stopLoss.every(value => value < entry));
  assert.ok(levels.takeProfit.every(value => value > entry));
  assert.ok(levels.takeProfit[2] > levels.takeProfit[1]);
});

test('no levels are emitted while waiting or sideways', () => {
  assert.equal(buildTradeLevels('WAIT', 100, {}, []), null);
  assert.equal(buildTradeLevels('SIDEWAY', 100, {}, []), null);
});
