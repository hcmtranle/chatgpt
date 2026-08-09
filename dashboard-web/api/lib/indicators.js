const numeric = value => Number.isFinite(Number(value)) ? Number(value) : null;

export function emaSeries(values, period) {
  const alpha = 2 / (period + 1);
  const result = [];
  let current = null;
  values.forEach((raw, index) => {
    const value = numeric(raw);
    if (value === null) { result[index] = null; return; }
    current = current === null ? value : value * alpha + current * (1 - alpha);
    result[index] = current;
  });
  return result;
}

export function rmaSeries(values, period) {
  const result = Array(values.length).fill(null);
  let seed = 0;
  let count = 0;
  let current = null;
  values.forEach((raw, index) => {
    const value = numeric(raw);
    if (value === null) return;
    if (current === null) {
      seed += value;
      count += 1;
      if (count === period) {
        current = seed / period;
        result[index] = current;
      }
      return;
    }
    current = (current * (period - 1) + value) / period;
    result[index] = current;
  });
  return result;
}

export function rsiSeries(values, period = 14) {
  const gains = values.map((value, index) => index ? Math.max(Number(value) - Number(values[index - 1]), 0) : null);
  const losses = values.map((value, index) => index ? Math.max(Number(values[index - 1]) - Number(value), 0) : null);
  const avgGain = rmaSeries(gains, period);
  const avgLoss = rmaSeries(losses, period);
  return values.map((_, index) => {
    if (avgGain[index] === null || avgLoss[index] === null) return null;
    if (avgLoss[index] === 0) return 100;
    const ratio = avgGain[index] / avgLoss[index];
    return 100 - (100 / (1 + ratio));
  });
}

export function macdHistogram(values, fast = 12, slow = 26, signal = 9) {
  const fastEma = emaSeries(values, fast);
  const slowEma = emaSeries(values, slow);
  const macd = values.map((_, index) => fastEma[index] - slowEma[index]);
  const signalLine = emaSeries(macd, signal);
  return macd.map((value, index) => value - signalLine[index]);
}

export function atrSeries(candles, period = 14) {
  const trueRanges = candles.map((candle, index) => {
    if (!index) return candle.high - candle.low;
    const previousClose = candles[index - 1].close;
    return Math.max(candle.high - candle.low, Math.abs(candle.high - previousClose), Math.abs(candle.low - previousClose));
  });
  return rmaSeries(trueRanges, period);
}

export function adxSeries(candles, period = 14) {
  const trueRanges = [];
  const plusDm = [];
  const minusDm = [];
  candles.forEach((candle, index) => {
    if (!index) {
      trueRanges.push(candle.high - candle.low);
      plusDm.push(null);
      minusDm.push(null);
      return;
    }
    const previous = candles[index - 1];
    const upMove = candle.high - previous.high;
    const downMove = previous.low - candle.low;
    trueRanges.push(Math.max(candle.high - candle.low, Math.abs(candle.high - previous.close), Math.abs(candle.low - previous.close)));
    plusDm.push(upMove > downMove && upMove > 0 ? upMove : 0);
    minusDm.push(downMove > upMove && downMove > 0 ? downMove : 0);
  });
  const atr = rmaSeries(trueRanges, period);
  const plus = rmaSeries(plusDm, period);
  const minus = rmaSeries(minusDm, period);
  const dx = candles.map((_, index) => {
    if (atr[index] === null || !atr[index] || plus[index] === null || minus[index] === null) return null;
    const plusDi = 100 * plus[index] / atr[index];
    const minusDi = 100 * minus[index] / atr[index];
    const total = plusDi + minusDi;
    return total ? 100 * Math.abs(plusDi - minusDi) / total : 0;
  });
  return rmaSeries(dx, period);
}

export function scoreCandles(candles, offset = 0) {
  if (!Array.isArray(candles) || candles.length < 60) throw new Error('Chưa đủ nến để tính chỉ báo.');
  const closes = candles.map(candle => candle.close);
  const emaFast = emaSeries(closes, 9);
  const emaSlow = emaSeries(closes, 21);
  const emaTrend = emaSeries(closes, 50);
  const rsi = rsiSeries(closes, 14);
  const macd = macdHistogram(closes, 12, 26, 9);
  const adx = adxSeries(candles, 14);
  const atr = atrSeries(candles, 14);
  const index = candles.length - 1 - offset;
  const close = closes[index];
  const values = {
    close,
    emaFast: emaFast[index],
    emaSlow: emaSlow[index],
    emaTrend: emaTrend[index],
    rsi: rsi[index],
    macdHistogram: macd[index],
    adx: adx[index],
    atr: atr[index],
  };
  values.long = (values.emaFast > values.emaSlow ? 8 : 0) + (close > values.emaTrend ? 7 : 0) + (values.rsi > 50 ? 5 : 0) + (values.macdHistogram > 0 ? 5 : 0);
  values.short = (values.emaFast < values.emaSlow ? 8 : 0) + (close < values.emaTrend ? 7 : 0) + (values.rsi < 50 ? 5 : 0) + (values.macdHistogram < 0 ? 5 : 0);
  return values;
}

export function buildTradeLevels(direction, entry, metrics, candles) {
  if (!['LONG', 'SHORT'].includes(direction)) return null;
  const sign = direction === 'LONG' ? 1 : -1;
  const atr5 = Math.max(Number(metrics['5m']?.atr || 0), entry * 0.0001);
  const atr15 = Math.max(Number(metrics['15m']?.atr || 0), atr5);
  const atr60 = Math.max(Number(metrics['1h']?.atr || 0), atr15);
  const recent = candles.slice(-16);
  const swing = direction === 'LONG' ? Math.min(...recent.map(candle => candle.low)) : Math.max(...recent.map(candle => candle.high));
  const structureDistance = Math.abs(entry - swing) + atr5 * 0.15;
  const distances = [
    atr5 * 1.2,
    Math.max(atr15 * 1.25, structureDistance),
    Math.max(atr60 * 0.85, atr15 * 1.8),
  ];
  const balancedRisk = distances[1];
  const round = value => Number(value.toFixed(entry >= 1000 ? 2 : entry >= 1 ? 4 : 6));
  return {
    entryZone: [round(entry - sign * atr5 * 0.2), round(entry + sign * atr5 * 0.08)].sort((a, b) => a - b),
    stopLoss: distances.map(distance => round(entry - sign * distance)),
    takeProfit: [1, 2, 3].map(multiplier => round(entry + sign * balancedRisk * multiplier)),
    balancedRisk: round(balancedRisk),
    basis: 'ATR M5/M15/H1 kết hợp swing 16 nến gần nhất',
  };
}
