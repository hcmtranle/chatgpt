import * as crypto from 'node:crypto';
import JSONBigFactory from 'json-bigint';
import { buildTradeLevels, scoreCandles } from './lib/indicators.js';
import { isAuthenticated } from './auth.js';

const JSONBigParse = JSONBigFactory({ storeAsString: true });
const INTERVALS = new Set(['1m', '5m']);
const SYMBOL_PATTERN = /^[A-Z0-9]+-USDT$/;
const SCORE_MIN = 70;
const OPPOSITE_MAX = 40;
const ADX_MIN = 18;

const BASE = {
  'prod-live': ['https://open-api.bingx.com', 'https://open-api.bingx.pro'],
  'prod-vst': ['https://open-api-vst.bingx.com', 'https://open-api-vst.bingx.pro'],
};

function isNetworkOrTimeout(error) {
  if (error instanceof TypeError) return true;
  if (error instanceof DOMException && error.name === 'AbortError') return true;
  if (error instanceof Error && error.name === 'TimeoutError') return true;
  return false;
}

function validateParams(params) {
  const forbidden = /[&=?#\r\n]/;
  for (const [key, value] of Object.entries(params)) {
    const string = String(value);
    if (forbidden.test(string)) throw new Error(`Tham số ${key} chứa ký tự không hợp lệ.`);
  }
}

async function fetchSigned(env, apiKey, secretKey, method, path, params = {}) {
  const urls = BASE[env] ?? BASE['prod-live'];
  const all = { ...params, timestamp: Date.now() };
  validateParams(all);
  const query = Object.keys(all).sort().map(key => `${key}=${all[key]}`).join('&');
  const signature = crypto.createHmac('sha256', secretKey).update(query).digest('hex');
  const signed = `${query}&signature=${signature}`;
  for (const base of urls) {
    try {
      const url = method === 'POST' ? `${base}${path}` : `${base}${path}?${signed}`;
      const response = await fetch(url, {
        method,
        headers: {
          'X-BX-APIKEY': apiKey,
          'X-SOURCE-KEY': 'BX-AI-SKILL',
          ...(method === 'POST' ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}),
        },
        body: method === 'POST' ? signed : undefined,
        signal: AbortSignal.timeout(10000),
      });
      const json = JSONBigParse.parse(await response.text());
      if (Number(json.code) !== 0) throw new Error(`BingX ${json.code}: ${json.msg}`);
      return json.data;
    } catch (error) {
      if (!isNetworkOrTimeout(error) || base === urls[urls.length - 1]) throw error;
    }
  }
  throw new Error('Không kết nối được BingX.');
}

function normalizeCandles(raw) {
  const rows = Array.isArray(raw) ? raw : raw?.klines || raw?.data || [];
  return rows.map(row => Array.isArray(row) ? {
    time: Number(row[0]), open: Number(row[1]), high: Number(row[2]), low: Number(row[3]), close: Number(row[4]), volume: Number(row[5] || 0),
  } : {
    time: Number(row.time || row.openTime), open: Number(row.open), high: Number(row.high), low: Number(row.low), close: Number(row.close), volume: Number(row.volume || 0),
  }).filter(candle => Object.values(candle).every(Number.isFinite)).sort((a, b) => a.time - b.time);
}

async function candlesFor(symbol, interval, apiKey, secretKey) {
  const raw = await fetchSigned('prod-live', apiKey, secretKey, 'GET', '/openApi/swap/v3/quote/klines', { symbol, interval, limit: 220 });
  const candles = normalizeCandles(raw);
  if (candles.length < 80) throw new Error(`BingX chỉ trả ${candles.length} nến ${interval}; chưa đủ để phân tích.`);
  return candles.slice(0, -1);
}

function roundedMetrics(values) {
  return Object.fromEntries(Object.entries(values).map(([key, value]) => [key, typeof value === 'number' ? Number(value.toFixed(6)) : value]));
}

export default async function handler(req, res) {
  if (!isAuthenticated(req)) return res.status(401).json({ error: 'Cần đăng nhập để xem phân tích thị trường.' });
  if (req.method !== 'GET') return res.status(405).json({ error: 'Chỉ hỗ trợ GET.' });

  const symbol = String(req.query.symbol || 'BTC-USDT').toUpperCase();
  const interval = String(req.query.interval || '1m');
  if (!SYMBOL_PATTERN.test(symbol)) return res.status(400).json({ error: 'Mã futures không hợp lệ.' });
  if (!INTERVALS.has(interval)) return res.status(400).json({ error: 'Dashboard giao dịch nhanh chỉ hỗ trợ khung 1m hoặc 5m.' });

  const apiKey = process.env.BINGX_API_KEY;
  const secretKey = process.env.BINGX_SECRET_KEY;
  if (!apiKey || !secretKey) {
    return res.status(503).json({
      error: 'Chưa cấu hình khóa dữ liệu BingX trên Vercel.',
      setupRequired: ['BINGX_API_KEY', 'BINGX_SECRET_KEY'],
    });
  }

  try {
    const frames = [...new Set([interval, '5m', '15m', '30m', '1h'])];
    const data = await Promise.all(frames.map(frame => candlesFor(symbol, frame, apiKey, secretKey)));
    const candlesByFrame = Object.fromEntries(frames.map((frame, index) => [frame, data[index]]));
    const metrics = {};
    const previous = {};
    ['5m', '15m', '30m', '1h'].forEach(frame => {
      metrics[frame] = scoreCandles(candlesByFrame[frame]);
      previous[frame] = scoreCandles(candlesByFrame[frame], 1);
    });
    const longScore = Object.values(metrics).reduce((sum, value) => sum + value.long, 0);
    const shortScore = Object.values(metrics).reduce((sum, value) => sum + value.short, 0);
    const previousLong = Object.values(previous).reduce((sum, value) => sum + value.long, 0);
    const previousShort = Object.values(previous).reduce((sum, value) => sum + value.short, 0);
    const trending = metrics['15m'].adx >= ADX_MIN;
    const direction = !trending ? 'SIDEWAY' : longScore >= SCORE_MIN && shortScore <= OPPOSITE_MAX ? 'LONG' : shortScore >= SCORE_MIN && longScore <= OPPOSITE_MAX ? 'SHORT' : 'WAIT';
    const selectedCandles = candlesByFrame[interval];
    const entry = selectedCandles[selectedCandles.length - 1].close;
    const levels = buildTradeLevels(direction, entry, metrics, selectedCandles);

    res.setHeader('Cache-Control', 'private, max-age=10');
    return res.status(200).json({
      source: 'BingX USDT-M Perpetual Futures',
      symbol,
      interval,
      direction,
      scores: {
        long: longScore,
        short: shortScore,
        previousLong,
        previousShort,
        longCrossed: previousLong < SCORE_MIN && longScore >= SCORE_MIN,
        shortCrossed: previousShort < SCORE_MIN && shortScore >= SCORE_MIN,
      },
      filters: { trending, adx15m: Number(metrics['15m'].adx.toFixed(2)), adxMinimum: ADX_MIN, scoreMinimum: SCORE_MIN, oppositeMaximum: OPPOSITE_MAX },
      metrics: Object.fromEntries(Object.entries(metrics).map(([frame, value]) => [frame, roundedMetrics(value)])),
      levels,
      candles: selectedCandles.slice(-90),
      warning: 'Tín hiệu tham khảo, không phải lệnh tự động. Đòn bẩy cao có thể làm mất toàn bộ ký quỹ rất nhanh.',
      refreshedAt: new Date().toISOString(),
    });
  } catch (error) {
    return res.status(502).json({ error: 'Không thể phân tích dữ liệu BingX.', detail: error.message });
  }
}
