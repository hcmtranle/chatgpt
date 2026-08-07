import { isAuthenticated } from './auth.js';

const escapeText = text => String(text || '')
  .replace(/<!\[CDATA\[|\]\]>/g, '')
  .replace(/&nbsp;/g, ' ')
  .replace(/&amp;/g, '&')
  .replace(/&#39;|&apos;/g, "'")
  .replace(/&quot;/g, '"')
  .replace(/&lt;/g, '<')
  .replace(/&gt;/g, '>')
  .replace(/<[^>]*>/g, ' ')
  .replace(/\s+/g, ' ')
  .trim();
const tag = (xml, name) => (xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)<\\/${name}>`, 'i')) || [])[1] || '';

function shortSummary(value, title = '') {
  let text = escapeText(value);
  if (title && text.toLowerCase().startsWith(title.toLowerCase())) text = text.slice(title.length).replace(/^\s*[-–—:]\s*/, '');
  return (text || `Thông tin mới về: ${title}`).slice(0, 360);
}

function rssItems(xml, limit = 5) {
  return (xml.match(/<item>[\s\S]*?<\/item>/gi) || []).slice(0, limit).map(item => ({
    title: escapeText(tag(item, 'title')),
    url: escapeText(tag(item, 'link')),
    publisher: escapeText(tag(item, 'source')) || 'Nguồn web',
    publishedAt: escapeText(tag(item, 'pubDate')),
    summary: shortSummary(tag(item, 'description'), escapeText(tag(item, 'title'))),
  })).filter(item => item.title && item.url);
}

async function news(query) {
  const url = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=vi&gl=VN&ceid=VN:vi`;
  const response = await fetch(url, { headers: { 'User-Agent': 'Dashboard-Co-Huong-Thay-Tao/1.0' } });
  if (!response.ok) throw new Error(`Google News trả về ${response.status}`);
  return rssItems(await response.text());
}

async function crossref(query) {
  const url = `https://api.crossref.org/works?query=${encodeURIComponent(query)}&filter=type:journal-article&rows=5&sort=published&order=desc&mailto=hcmtranle@gmail.com`;
  const response = await fetch(url, { headers: { 'User-Agent': 'Dashboard-Co-Huong-Thay-Tao/1.0 (mailto:hcmtranle@gmail.com)' } });
  if (!response.ok) throw new Error(`Crossref trả về ${response.status}`);
  const works = (await response.json()).message?.items || [];
  return works.map(work => ({
    title: work.title?.[0] || 'Bài báo chưa có tiêu đề',
    publisher: work['container-title']?.[0] || 'Crossref',
    year: work.published?.['date-parts']?.[0]?.[0] || '',
    url: work.URL || `https://doi.org/${work.DOI}`,
    summary: shortSummary(work.abstract, work.title?.[0]) || `Bài báo khoa học thuộc nguồn ${work['container-title']?.[0] || 'Crossref'}.`,
  }));
}

async function coins() {
  const url = 'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,solana&vs_currencies=usd,vnd&include_24hr_change=true';
  const response = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error(`CoinGecko trả về ${response.status}`);
  const data = await response.json();
  return [['bitcoin','BTC'],['ethereum','ETH'],['solana','SOL']].map(([id, symbol]) => ({ symbol, id, price: data[id]?.usd || 0, vnd: data[id]?.vnd || 0, change: data[id]?.usd_24h_change || 0, url: `https://www.coingecko.com/en/coins/${id}` }));
}

export default async function handler(req, res) {
  if (!isAuthenticated(req)) return res.status(401).json({ error: 'Cần đăng nhập để xem thông tin.' });
  const query = String(req.query.q || 'giáo dục tiểu học').replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 100);
  const [headlines, videoIdeas, papers, coinData, facebook, youtube, tiktok, instagram] = await Promise.allSettled([
    news(query),
    news(`site:youtube.com ${query}`),
    crossref(query),
    coins(),
    news(`site:facebook.com ${query}`),
    news(`site:youtube.com ${query}`),
    news(`site:tiktok.com ${query}`),
    news(`site:instagram.com ${query}`),
  ]);
  const value = item => item.status === 'fulfilled' ? item.value : [];
  const social = [
    ['Facebook', facebook], ['YouTube', youtube], ['TikTok', tiktok], ['Instagram', instagram],
  ].flatMap(([platform, result]) => value(result).slice(0, 2).map(item => ({
    ...item,
    publisher: `${platform} · ${item.publisher}`,
  })));
  const stocks = [
    ['VN-Index', 'Toàn thị trường Việt Nam', 'https://www.tradingview.com/markets/stocks-vietnam/'],
    ['HOSE', 'Dữ liệu giao dịch niêm yết', 'https://www.hsx.vn/'],
    ['CafeF', 'Tin tức và dữ liệu doanh nghiệp', 'https://cafef.vn/thi-truong-chung-khoan.chn'],
    ['FireAnt', 'Biểu đồ và bộ lọc cổ phiếu', 'https://www.fireant.vn/'],
  ].map(([symbol, note, url]) => ({ symbol, note, url }));
  res.setHeader('Cache-Control', 'private, max-age=300');
  return res.status(200).json({
    query,
    headlines: value(headlines),
    videoIdeas: value(videoIdeas),
    papers: value(papers),
    coins: value(coinData),
    social,
    stocks,
    refreshedAt: new Date().toISOString(),
  });
}
