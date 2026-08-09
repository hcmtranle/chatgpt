import { isAuthenticated } from './auth.js';
import { summarizePapersVietnamese } from './lib/paper-summaries.js';

export const config = { maxDuration: 60 };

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
  const response = await fetch(url, { headers: { 'User-Agent': 'Dashboard-Co-Thu-Huong/1.0' } });
  if (!response.ok) throw new Error(`Google News trả về ${response.status}`);
  return rssItems(await response.text());
}

const researchQuery = query => ({
  'giáo dục tiểu học': 'primary education teaching learning',
  'trí tuệ nhân tạo giáo dục': 'artificial intelligence in education teaching learning',
  'nghiên cứu khoa học giáo dục': 'education research teaching learning',
  'thị trường tài chính Việt Nam': 'Vietnam financial market economics',
}[query] || query);

async function crossref(query) {
  const until = new Date().toISOString().slice(0, 10);
  const filter = `type:journal-article,from-pub-date:2021-01-01,until-pub-date:${until}`;
  const url = `https://api.crossref.org/works?query.bibliographic=${encodeURIComponent(researchQuery(query))}&filter=${encodeURIComponent(filter)}&rows=40&sort=relevance&order=desc&mailto=hcmtranle@gmail.com`;
  const response = await fetch(url, { headers: { 'User-Agent': 'Dashboard-Co-Thu-Huong/1.0 (mailto:hcmtranle@gmail.com)' } });
  if (!response.ok) throw new Error(`Crossref trả về ${response.status}`);
  const works = (await response.json()).message?.items || [];
  return works.map(work => {
    const abstractEnglish = escapeText(work.abstract);
    return {
      id: work.DOI || work.URL,
      title: work.title?.[0] || 'Bài báo chưa có tiêu đề',
      publisher: work['container-title']?.[0] || 'Crossref',
      year: work.published?.['date-parts']?.[0]?.[0] || '',
      url: work.URL || `https://doi.org/${work.DOI}`,
      abstractEnglish,
      originalLanguage: 'English',
    };
  }).filter(work => work.id && work.abstractEnglish.split(/\s+/).length >= 80).slice(0, 5);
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
  const [headlines, papers, coinData, cryptoNews, facebook, youtube, tiktok, instagram] = await Promise.allSettled([
    news(query),
    crossref(query),
    coins(),
    news('Bitcoin Ethereum crypto thị trường hôm nay'),
    news(`site:facebook.com ${query}`),
    news(`site:youtube.com ${query}`),
    news(`site:tiktok.com ${query}`),
    news(`site:instagram.com ${query}`),
  ]);
  const value = item => item.status === 'fulfilled' ? item.value : [];
  const seenSocial = new Set();
  const social = [
    ['Facebook', facebook], ['YouTube', youtube], ['TikTok', tiktok], ['Instagram', instagram],
  ].flatMap(([platform, result]) => value(result).slice(0, 3).map(item => ({ ...item, platform })))
    .filter(item => {
      const key = item.title.toLowerCase().replace(/\s+/g, ' ').trim().slice(0, 160);
      if (!key || seenSocial.has(key)) return false;
      seenSocial.add(key);
      return true;
    }).slice(0, 8);

  let paperAi = { enabled: false, reason: 'Chưa cấu hình OPENAI_API_KEY.' };
  let enrichedPapers = value(papers);
  if (process.env.OPENAI_API_KEY && enrichedPapers.length) {
    try {
      const summaries = await summarizePapersVietnamese(enrichedPapers);
      const byId = new Map(summaries.items.map(item => [item.id, item]));
      enrichedPapers = enrichedPapers.map(paper => ({ ...paper, ...byId.get(paper.id) }));
      paperAi = { enabled: true, model: summaries.model, privacy: 'Chỉ gửi tiêu đề, tạp chí, năm và abstract công khai; store=false.' };
    } catch (error) {
      paperAi = { enabled: false, reason: `AI tạm thời không khả dụng: ${error.message}` };
    }
  }
  const papersForClient = enrichedPapers.map(({ abstractEnglish, ...paper }) => ({
    ...paper,
    kind: 'paper',
    summaryVi: paper.summaryVi || 'Chưa tạo được bản tóm tắt tiếng Việt. Thầy vẫn có thể mở bài gốc tiếng Anh để đọc abstract của nhà xuất bản.',
    wordCount: Number(paper.wordCount || 0),
  }));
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
    papers: papersForClient,
    paperAi,
    coins: value(coinData),
    cryptoNews: value(cryptoNews).slice(0, 4),
    social,
    stocks,
    refreshedAt: new Date().toISOString(),
  });
}
