import { Auth, Data, Config } from '@ssi.developer/ssi-sdk';
import { isAuthenticated } from './auth.js';

const INDEX_PATTERN = /^[A-Z0-9]{2,12}$/;
const DEFAULT_INDEX = 'VN100';
const DEFAULT_WATCHLIST = ['VNM', 'VCB', 'FPT', 'ACB', 'MBB', 'SSI', 'VIX', 'HCM'];
let session;

function vietnamDate(daysAgo = 0) {
  const date = new Date(Date.now() - daysAgo * 86400000);
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(date);
  const value = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return `${value.year}/${value.month}/${value.day}`;
}

function getSession() {
  if (session) return session;
  const config = new Config({
    clientId: process.env.SSI_CLIENT_ID || '',
    apiKey: process.env.SSI_API_KEY,
    apiSecret: process.env.SSI_API_SECRET,
    timeout: 12000,
    maxRetries: 2,
    rateLimitPerSecond: 8,
  });
  const auth = new Auth(config);
  session = { auth, data: new Data(auth) };
  return session;
}

export function latestRows(rows) {
  const bySymbol = new Map();
  for (const row of rows || []) {
    const current = bySymbol.get(row.symbol);
    if (!current || String(row.tradingDate) > String(current.tradingDate)) bySymbol.set(row.symbol, row);
  }
  return [...bySymbol.values()];
}

function number(value) {
  return Number.isFinite(Number(value)) ? Number(value) : 0;
}

function round(value, digits = 2) {
  return Number(number(value).toFixed(digits));
}

export function buildAnalytics(infoRows, summaryRows, indexSummary, watchlist) {
  const info = new Map((infoRows || []).map(row => [row.symbol, row]));
  const securities = latestRows(summaryRows).map(row => {
    const details = info.get(row.symbol) || {};
    return {
      symbol: row.symbol,
      name: details.symbolNameVi || details.symbolNameEn || row.symbol,
      sector: details.icbName || 'Chưa phân ngành',
      close: number(row.closePrice),
      change: round(row.priceChange),
      changePercent: round(row.priceChangePercent),
      volume: number(row.totalMatch),
      turnover: number(row.totalMatchValue),
      activeBuy: number(row.totalTradeBuy),
      activeSell: number(row.totalTradeSell),
      activeNet: number(row.totalTradeBuy) - number(row.totalTradeSell),
      tradingDate: row.tradingDate,
    };
  }).filter(row => row.symbol && row.close > 0);

  const sectors = new Map();
  for (const row of securities) {
    const sector = sectors.get(row.sector) || { name: row.sector, turnover: 0, weighted: 0, activeNet: 0, advance: 0, decline: 0, steady: 0, symbols: 0 };
    sector.turnover += row.turnover;
    sector.weighted += row.changePercent * Math.max(row.turnover, 1);
    sector.activeNet += row.activeNet;
    sector.symbols += 1;
    if (row.changePercent > 0) sector.advance += 1;
    else if (row.changePercent < 0) sector.decline += 1;
    else sector.steady += 1;
    sectors.set(row.sector, sector);
  }

  const sectorFlow = [...sectors.values()].map(sector => ({
    ...sector,
    changePercent: round(sector.weighted / Math.max(sector.turnover, 1)),
    activeNet: round(sector.activeNet, 0),
    turnover: round(sector.turnover, 0),
  })).sort((a, b) => b.turnover - a.turnover);

  const byTurnover = [...securities].sort((a, b) => b.turnover - a.turnover);
  const byNet = [...securities].sort((a, b) => b.activeNet - a.activeNet);
  const derived = {
    advance: securities.filter(row => row.changePercent > 0).length,
    decline: securities.filter(row => row.changePercent < 0).length,
    steady: securities.filter(row => row.changePercent === 0).length,
  };

  return {
    tradingDate: byTurnover[0]?.tradingDate || '',
    index: indexSummary ? {
      value: round(indexSummary.indexValue),
      change: round(indexSummary.indexChange),
      changePercent: round(indexSummary.indexChangePercent),
      turnover: round(indexSummary.totalMatchValue, 0),
    } : null,
    breadth: {
      advance: number(indexSummary?.totalAdvanceStock) || derived.advance,
      decline: number(indexSummary?.totalDeclineStock) || derived.decline,
      steady: number(indexSummary?.totalSteadyStock) || derived.steady,
      ceiling: number(indexSummary?.totalCeilingStock),
      floor: number(indexSummary?.totalFloorStock),
    },
    heatmap: byTurnover.slice(0, 60),
    sectorFlow: sectorFlow.slice(0, 18),
    activeFlow: {
      inflow: byNet.slice(0, 15),
      outflow: byNet.slice(-15).reverse(),
    },
    watchlist: watchlist.map(symbol => securities.find(row => row.symbol === symbol)).filter(Boolean),
  };
}

export default async function handler(req, res) {
  if (!isAuthenticated(req)) return res.status(401).json({ error: 'Cần đăng nhập để xem dữ liệu SSI.' });
  if (req.method !== 'GET') return res.status(405).json({ error: 'Chỉ hỗ trợ GET.' });
  if (!process.env.SSI_API_KEY || !process.env.SSI_API_SECRET) {
    return res.status(503).json({
      error: 'Chưa cấu hình SSI FastConnect Market Data trên Vercel.',
      setupRequired: ['SSI_API_KEY', 'SSI_API_SECRET'],
    });
  }

  const index = String(req.query.index || process.env.SSI_MARKET_INDEX || DEFAULT_INDEX).toUpperCase();
  if (!INDEX_PATTERN.test(index)) return res.status(400).json({ error: 'Mã chỉ số SSI không hợp lệ.' });
  const watchlist = String(process.env.SSI_WATCHLIST || DEFAULT_WATCHLIST.join(','))
    .split(',').map(value => value.trim().toUpperCase()).filter(value => /^[A-Z0-9]{2,10}$/.test(value)).slice(0, 20);

  try {
    const { auth, data } = getSession();
    await auth.ensureAuthenticated();
    const [infoRows, currentRows, indexSummary] = await Promise.all([
      data.marketData.getSecuritiesInfoByIndex(index),
      data.marketData.getSecuritiesSummaryByIndex(index, 1, 1000),
      data.marketData.getIndexSummary(index),
    ]);
    const summaryRows = currentRows.length ? currentRows : await data.marketData.getSecuritiesSummaryByIndexHistorical(index, vietnamDate(10), vietnamDate(), 1, 5000);
    const analytics = buildAnalytics(infoRows, summaryRows, indexSummary, watchlist);
    res.setHeader('Cache-Control', 'private, max-age=30, stale-while-revalidate=60');
    return res.status(200).json({
      source: 'SSI FastConnect Market Data v3',
      marketIndex: index,
      ...analytics,
      limitations: {
        activeFlow: 'Dòng tiền chủ động ước tính từ khối lượng mua/bán; không được gắn nhãn là giao dịch khối ngoại.',
        foreignFlow: 'Biểu đồ mua ròng khối ngoại cần một bộ thu SSI WebSocket chạy liên tục; Vercel không duy trì kết nối dài hạn.',
      },
      readOnly: true,
      refreshedAt: new Date().toISOString(),
    });
  } catch (error) {
    session = undefined;
    return res.status(502).json({ error: 'Không thể đọc SSI FastConnect.', detail: error.message });
  }
}
