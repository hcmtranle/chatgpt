const sampleTasks = [
  { id: 'CV-001', name: 'Hoàn thiện kế hoạch bài dạy tuần 2', owner: 'Cô', priority: 'Cao', dueDate: '2026-08-10', status: 'Đang thực hiện', progress: 60 },
  { id: 'CV-002', name: 'Rà soát hồ sơ kiểm tra nội bộ', owner: 'Thầy', priority: 'Cao', dueDate: '2026-08-12', status: 'Chưa bắt đầu', progress: 0 },
  { id: 'CV-003', name: 'Cập nhật danh sách học sinh cần hỗ trợ', owner: 'Cô', priority: 'Trung bình', dueDate: '2026-08-14', status: 'Đang thực hiện', progress: 40 },
  { id: 'CV-004', name: 'Chuẩn bị nội dung họp chuyên môn', owner: 'Thầy', priority: 'Trung bình', dueDate: '2026-08-15', status: 'Chưa bắt đầu', progress: 0 },
  { id: 'CV-005', name: 'Nộp báo cáo đầu tháng', owner: 'Cả hai', priority: 'Cao', dueDate: '2026-08-08', status: 'Hoàn thành', progress: 100 },
  { id: 'CV-006', name: 'Gọi điện trao đổi với phụ huynh', owner: 'Cô', priority: 'Trung bình', dueDate: '2026-08-11', status: 'Chờ phản hồi', progress: 50 },
];

const monthlyGoals = [
  { name: 'Hoàn thành hồ sơ kiểm tra nội bộ', owner: 'Thầy Tạo', progress: 35 },
  { name: 'Ổn định kế hoạch bài dạy tháng', owner: 'Cô Thu Hương', progress: 50 },
  { name: 'Theo dõi học sinh cần hỗ trợ', owner: 'Cả hai', progress: 0 },
];

const dashboardApps = [
  { id: 'chatgpt', name: 'ChatGPT', icon: '◉', description: 'Trợ lý AI và Codex', url: 'https://chatgpt.com/' },
  { id: 'claude', name: 'Claude', icon: '✺', description: 'Đọc, viết và phân tích', url: 'https://claude.ai/new' },
  { id: 'notebooklm', name: 'NotebookLM', icon: 'N', description: 'Nghiên cứu từ tài liệu', url: 'https://notebooklm.google.com/' },
  { id: 'gemini', name: 'Gemini', icon: '✦', description: 'Trợ lý AI Google', url: 'https://gemini.google.com/app' },
  { id: 'drive', name: 'Google Drive', icon: '△', description: 'Tệp dùng chung', url: 'https://drive.google.com/' },
  { id: 'gmail', name: 'Gmail', icon: 'M', description: 'Thư điện tử', url: 'https://mail.google.com/' },
  { id: 'calendar', name: 'Calendar', icon: '7', description: 'Lịch làm việc', url: 'https://calendar.google.com/' },
  { id: 'aistudio', name: 'Google AI Studio', icon: 'AI', description: 'Thử nghiệm mô hình', url: 'https://aistudio.google.com/' },
  { id: 'perplexity', name: 'Perplexity', icon: 'P', description: 'Tìm kiếm có nguồn', url: 'https://www.perplexity.ai/' },
  { id: 'canva', name: 'Canva', icon: 'C', description: 'Thiết kế nội dung', url: 'https://www.canva.com/' },
  { id: 'youtube', name: 'YouTube Studio', icon: '▶', description: 'Quản lý kênh', url: 'https://studio.youtube.com/' },
];

const defaultSourceLinks = [
  { key: 'sheet', name: 'Google Sheet công việc', description: 'dashboard-cong-viec-co-thay · trang Công việc', url: 'https://docs.google.com/spreadsheets/d/1VD-CqNxP4H4YrFR14ee8a2JTAkZvuU72I00zR3ubSic' },
  { key: 'apps-script', name: 'Apps Script của Dashboard', description: 'Bấm Đồng bộ để nhận đúng liên kết', url: '' },
  { key: 'github', name: 'GitHub hcmtranle/chatgpt', description: 'Mã nguồn đúng · thư mục dashboard-web', url: 'https://github.com/hcmtranle/chatgpt/tree/main/dashboard-web' },
];

const quickInsightTopics = [
  { label: 'AI trong giáo dục tiểu học', value: 'trí tuệ nhân tạo giáo dục' },
  { label: 'Giáo dục tiểu học', value: 'giáo dục tiểu học' },
  { label: 'Bài báo khoa học giáo dục', value: 'nghiên cứu khoa học giáo dục' },
  { label: 'Dòng tiền chứng khoán Việt Nam', value: 'thị trường tài chính Việt Nam' },
  { label: 'Giá Bitcoin hôm nay', value: 'giá Bitcoin hôm nay' },
  { label: 'Vàng XAUUSD hôm nay', value: 'vàng XAUUSD hôm nay' },
  { label: 'Xu hướng TikTok giáo dục', value: 'xu hướng TikTok giáo dục' },
];

let tasks = JSON.parse(localStorage.getItem('dashboard-tasks') || 'null') || sampleTasks;
let calendarEvents = [];
let googleTasks = [];
let gmailDigest = { unreadCount: 0, actionLabelCount: 0, messages: [] };
let gmailAi = { enabled: false };
let insights = null;
let marketAnalysis = null;
let vnMarket = null;
let sourceLinks = defaultSourceLinks;
let dashboardConnected = false;
let insightItems = new Map();

const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];

const isoLocal = date => {
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 10);
};
const today = () => isoLocal(new Date());
const in7 = () => { const date = new Date(); date.setDate(date.getDate() + 7); return isoLocal(date); };
const save = () => localStorage.setItem('dashboard-tasks', JSON.stringify(tasks));
const isLate = task => task.status !== 'Hoàn thành' && task.dueDate && task.dueDate < today();
const isSoon = task => task.status !== 'Hoàn thành' && task.dueDate >= today() && task.dueDate <= in7();

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>'"]/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#039;', '"': '&quot;',
  }[character]));
}

function safeUrl(value) {
  try {
    const url = new URL(String(value || ''));
    return ['http:', 'https:'].includes(url.protocol) ? url.href : '#';
  } catch {
    return '#';
  }
}

function fmt(date) {
  if (!date) return 'Chưa đặt hạn';
  const value = new Date(`${String(date).slice(0, 10)}T00:00:00`);
  return Number.isNaN(value.getTime()) ? 'Chưa đặt hạn' : new Intl.DateTimeFormat('vi-VN').format(value);
}

function fmtDateTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
  }).format(date);
}

function showToast(message, type = 'success') {
  const toast = $('#toast');
  toast.textContent = message;
  toast.dataset.type = type;
  toast.hidden = false;
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => { toast.hidden = true; }, 4200);
}

function setButtonBusy(button, busy, text = 'Đang xử lý…') {
  if (!button) return;
  if (busy) {
    button.dataset.originalText = button.textContent;
    button.textContent = text;
    button.disabled = true;
  } else {
    button.textContent = button.dataset.originalText || button.textContent;
    button.disabled = false;
  }
}

function chartRows(entries) {
  const max = Math.max(1, ...entries.map(entry => entry[1]));
  return entries.map(([label, value]) => `<div class="chart-row"><span>${escapeHtml(label)}</span><div class="bar"><span style="width:${value / max * 100}%"></span></div><b>${value}</b></div>`).join('');
}

function render() {
  const active = tasks.filter(task => task.status !== 'Hoàn thành');
  const soon = tasks.filter(isSoon);
  const late = tasks.filter(isLate);
  const completed = tasks.filter(task => task.status === 'Hoàn thành').length;
  const average = tasks.length ? Math.round(tasks.reduce((sum, task) => sum + Number(task.progress || 0), 0) / tasks.length) : 0;

  $('#total-count').textContent = tasks.length;
  $('#soon-count').textContent = soon.length;
  $('#overdue-count').textContent = late.length;
  $('#progress-count').textContent = `${average}%`;
  $('#completed-caption').textContent = `${completed} đã hoàn thành`;
  $('#sidebar-message').textContent = late.length ? `${late.length} việc cần xử lý ngay` : soon.length ? `${soon.length} việc sắp đến hạn` : 'Mọi việc đang đúng tiến độ';
  $('#donut-value').textContent = `${average}%`;
  $('#status-donut').style.background = `conic-gradient(var(--brand) ${average}%, #e9eef2 0)`;

  const query = $('#search').value.toLowerCase();
  const owner = $('#owner-filter').value;
  const status = $('#status-filter').value;
  const display = tasks.filter(task => (
    (!query || task.name.toLowerCase().includes(query)) &&
    (!owner || task.owner === owner) &&
    (!status || task.status === status)
  )).sort((a, b) => String(a.dueDate || '9999').localeCompare(String(b.dueDate || '9999')));

  $('#task-summary').textContent = `${display.length} công việc`;
  $('#task-table').innerHTML = display.map(task => `<tr><td class="task-name">${escapeHtml(task.name)}</td><td>${escapeHtml(task.owner)}</td><td>${fmt(task.dueDate)}</td><td>${escapeHtml(task.priority)}</td><td><span class="badge ${task.status === 'Hoàn thành' ? 'done' : isLate(task) ? 'late' : ''}">${escapeHtml(task.status)}</span></td><td><div class="progress"><div class="track"><div class="fill" style="width:${Number(task.progress || 0)}%"></div></div>${Number(task.progress || 0)}%</div></td><td><div class="row-actions"><button class="text-button edit-sheet-task" data-task-id="${escapeHtml(task.id)}">Sửa</button><button class="text-button danger delete-sheet-task" data-task-id="${escapeHtml(task.id)}">Xóa</button></div></td></tr>`).join('') || '<tr><td colspan="7">Không tìm thấy công việc.</td></tr>';

  const statuses = ['Chưa bắt đầu', 'Đang thực hiện', 'Chờ phản hồi', 'Hoàn thành'];
  $('#status-chart').innerHTML = chartRows(statuses.map(label => [label, tasks.filter(task => task.status === label).length]));
  $('#owner-chart').innerHTML = chartRows(['Thầy', 'Cô', 'Cả hai'].map(label => [label, active.filter(task => task.owner === label).length]));
  renderPriority(active);
  renderCalendar();
  renderGoogleTasks();
  renderGmailDigest();
  renderGoals();
}

function renderPriority(active) {
  const prioritized = [...active]
    .sort((a, b) => Number(isLate(b)) - Number(isLate(a)) || String(a.dueDate || '9999').localeCompare(String(b.dueDate || '9999')))
    .slice(0, 4);
  $('#priority-list').innerHTML = prioritized.map((task, index) => `<div class="priority-item"><span class="priority-number">0${index + 1}</span><div><div class="priority-name">${escapeHtml(task.name)}</div><div class="priority-meta">${escapeHtml(task.owner)} · ${escapeHtml(task.status)} · ${Number(task.progress || 0)}% hoàn thành</div></div><span class="date-badge ${isLate(task) ? 'late' : ''}">${isLate(task) ? 'Quá hạn' : fmt(task.dueDate)}</span></div>`).join('') || '<p class="hint">Chưa có việc cần xử lý.</p>';
}

function renderCalendar() {
  const current = new Date();
  const monday = new Date(current);
  monday.setHours(0, 0, 0, 0);
  monday.setDate(current.getDate() - ((current.getDay() + 6) % 7));
  const days = [];
  for (let index = 0; index < 7; index += 1) {
    const date = new Date(monday);
    date.setDate(monday.getDate() + index);
    const iso = isoLocal(date);
    const dueTasks = tasks.filter(task => task.dueDate === iso).slice(0, 2);
    const events = calendarEvents.filter(event => event.start?.slice(0, 10) === iso).slice(0, 3);
    days.push(`<div class="day ${iso === today() ? 'today' : ''}"><div class="day-top"><span>${['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'][index]}</span><b>${date.getDate()}</b></div>${dueTasks.map(task => `<div class="day-event">${escapeHtml(task.name)}</div>`).join('')}${events.map(event => `<div class="day-event calendar" title="${escapeHtml(event.calendarName || 'Google Calendar')}">${escapeHtml(event.title)}</div>`).join('')}</div>`);
  }
  $('#week-calendar').innerHTML = days.join('');

  const upcoming = calendarEvents.filter(event => event.start >= `${today()}T00:00`).slice(0, 14);
  $('#calendar-agenda').innerHTML = upcoming.map(event => `<article class="agenda-item"><span class="agenda-date">${fmtDateTime(event.start)}</span><div><b>${escapeHtml(event.title)}</b><small>${escapeHtml(event.calendarName || 'Google Calendar')}${event.location ? ` · ${escapeHtml(event.location)}` : ''}</small></div><div class="row-actions"><button class="text-button edit-calendar-event" data-event-id="${escapeHtml(event.id)}" data-calendar-id="${escapeHtml(event.calendarId || '')}">Sửa</button><button class="text-button danger delete-calendar-event" data-event-id="${escapeHtml(event.id)}" data-calendar-id="${escapeHtml(event.calendarId || '')}">Xóa</button></div></article>`).join('') || '<p class="hint">Không có sự kiện sắp tới.</p>';
  $('#sync-summary').textContent = calendarEvents.length || googleTasks.length
    ? `Đã đọc ${calendarEvents.length} sự kiện Calendar và ${googleTasks.length} nhiệm vụ Google Tasks.`
    : 'Lịch đang hiển thị các hạn công việc từ Google Sheets.';
}

function renderGoogleTasks() {
  const list = $('#google-tasks-list');
  const count = $('#google-tasks-summary');
  if (!googleTasks.length) {
    count.textContent = 'Chưa có dữ liệu';
    list.innerHTML = '<p class="hint">Bấm Đồng bộ để hiển thị các việc chưa hoàn thành từ Google Tasks.</p>';
    return;
  }
  count.textContent = `${googleTasks.length} việc đang mở`;
  const ordered = [...googleTasks].sort((a, b) => String(a.dueDate || '9999-12-31').localeCompare(String(b.dueDate || '9999-12-31')));
  list.innerHTML = ordered.map(task => `<article class="google-task-item"><button class="google-task-check complete-google-task" data-task-id="${escapeHtml(task.id)}" data-list-id="${escapeHtml(task.taskListId || '')}" title="Đánh dấu hoàn thành">✓</button><div><b>${escapeHtml(task.title)}</b><p>${escapeHtml(task.list || 'Google Tasks')}${task.notes ? ` · ${escapeHtml(task.notes)}` : ''}</p></div><div class="task-actions"><span class="date-badge">${fmt(task.dueDate)}</span><button class="text-button edit-google-task" data-task-id="${escapeHtml(task.id)}" data-list-id="${escapeHtml(task.taskListId || '')}">Sửa</button><button class="text-button danger delete-google-task" data-task-id="${escapeHtml(task.id)}" data-list-id="${escapeHtml(task.taskListId || '')}">Xóa</button></div></article>`).join('');
}

function renderGmailDigest() {
  const list = $('#gmail-list');
  const unreadCount = Number(gmailDigest.unreadCount || 0);
  $('#gmail-unread-count').textContent = unreadCount;
  $('#gmail-unread-badge').textContent = `${unreadCount} chưa đọc`;
  $('#gmail-unread-badge').classList.toggle('has-unread', unreadCount > 0);
  $('#gmail-action-count').textContent = Number(gmailDigest.actionLabelCount || 0);
  $('.gmail-rule').textContent = gmailAi.enabled
    ? `Đã kết hợp nhãn Gmail + AI (${gmailAi.model || 'OpenAI'}). ${gmailAi.privacy || ''}`
    : `Đang lọc theo nhãn, quan trọng và chưa đọc. ${gmailAi.reason || 'AI chưa được bật.'}`;
  const messages = Array.isArray(gmailDigest.messages) ? [...gmailDigest.messages].sort((a, b) => Number(Boolean(b.ai?.needsAction)) - Number(Boolean(a.ai?.needsAction)) || Number(Boolean(b.needsActionLabel)) - Number(Boolean(a.needsActionLabel)) || Number(Boolean(b.unread)) - Number(Boolean(a.unread))) : [];
  if (!messages.length) {
    list.innerHTML = '<p class="hint">Không có thư chưa đọc, quan trọng hoặc gắn nhãn Cần xử lý trong 30 ngày gần đây.</p>';
    return;
  }
  list.innerHTML = messages.map(message => `<article class="gmail-item ${message.unread ? 'unread' : ''}"><span class="gmail-dot ${message.important ? 'important' : ''}"></span><div class="gmail-copy"><div class="gmail-subject-row"><b>${escapeHtml(message.subject)}</b>${message.ai ? `<span class="ai-badge ${message.ai.needsAction ? 'action' : ''}">AI · ${escapeHtml(message.ai.priority)}</span>` : ''}</div><small>${escapeHtml(message.from)} · ${escapeHtml(message.snippet || '')}</small>${message.ai?.reason ? `<p class="ai-reason">${escapeHtml(message.ai.suggestedLabel)} · ${escapeHtml(message.ai.reason)}</p>` : ''}<div class="gmail-actions"><a href="${safeUrl(message.url)}" target="_blank" rel="noopener">Mở thư ↗</a><button class="text-button toggle-gmail-label" data-message-id="${escapeHtml(message.id)}" data-enabled="${message.needsActionLabel ? 'false' : 'true'}">${message.needsActionLabel ? 'Bỏ nhãn' : 'Cần xử lý'}</button><button class="text-button mark-gmail-read" data-message-id="${escapeHtml(message.id)}">Đã xử lý</button></div></div><time>${fmtDateTime(message.date)}</time></article>`).join('');
}

function renderGoals() {
  $('#goal-list').innerHTML = monthlyGoals.map(goal => `<div class="goal-item"><div class="goal-row"><b>${escapeHtml(goal.name)}</b><span>${goal.progress}%</span></div><div class="goal-track"><i style="width:${goal.progress}%"></i></div><div class="priority-meta">${escapeHtml(goal.owner)}</div></div>`).join('');
}

function normalizeSocialItems(items) {
  return (items || []).map(item => Array.isArray(item)
    ? { title: `${item[0]} · Tìm nội dung mới`, url: item[1], platform: item[0], publisher: item[0], summary: 'Mở nguồn để xem nội dung mới nhất theo chủ đề.' }
    : { ...item, platform: item.platform || String(item.publisher || 'Mạng xã hội').split(' · ')[0] });
}

function sourceCards(items, category) {
  if (!items?.length) return '<p class="hint">Chưa có dữ liệu. Bấm Cập nhật sau khi đăng nhập.</p>';
  return items.map((item, index) => {
    const key = `${category}-${index}`;
    insightItems.set(key, item);
    const summary = item.summary || item.description || item.abstract || 'Bấm để xem phần đọc nhanh và nguồn gốc.';
    return `<button class="source-link open-reader" data-insight-key="${key}"><span class="source-name">${escapeHtml(item.publisher || 'Nguồn web')}</span><b>${escapeHtml(item.title)}</b><small>${escapeHtml(summary)}</small><span>Đọc nhanh trong Dashboard →</span></button>`;
  }).join('');
}

function socialCards(items) {
  const normalized = normalizeSocialItems(items);
  if (!normalized.length) return '<p class="hint">Chưa có nội dung mạng xã hội mới. Bấm Cập nhật sau khi đăng nhập.</p>';
  return normalized.map((item, index) => {
    const key = `social-${index}`;
    const platformClass = String(item.platform || '').toLowerCase().replace(/[^a-z]/g, '');
    insightItems.set(key, item);
    return `<button class="social-feature-row platform-${escapeHtml(platformClass)} open-reader" data-insight-key="${key}"><span class="social-rank">${index + 1}</span><div><em>${escapeHtml(item.platform)}</em><b>${escapeHtml(item.title)}</b><small>${escapeHtml(item.summary || 'Bấm để đọc nhanh nội dung và mở nguồn gốc.')}</small></div><i>Đọc nhanh →</i></button>`;
  }).join('');
}

function paperCards(items) {
  if (!items?.length) return '<p class="hint">Chưa tìm thấy bài báo phù hợp có abstract tiếng Anh. Thầy thử chọn chủ đề khác rồi bấm Cập nhật.</p>';
  return items.map(item => {
    const summary = item.summaryVi || 'Chưa tạo được bản tóm tắt tiếng Việt.';
    const words = Number(item.wordCount || String(summary).trim().split(/\s+/).filter(Boolean).length);
    return `<article class="paper-result"><h4>${escapeHtml(item.title)}</h4><p class="paper-meta">${escapeHtml(item.publisher || 'Crossref')}${item.year ? ` · ${escapeHtml(item.year)}` : ''}</p><details><summary>Tóm tắt tiếng Việt${words ? ` · ${words} từ` : ''}</summary><p>${escapeHtml(summary)}</p></details><a href="${safeUrl(item.url)}" target="_blank" rel="noopener">Mở bài gốc tiếng Anh ↗</a></article>`;
  }).join('');
}

function renderQuickKeywords() {
  const current = $('#insight-topic').value;
  $('#keyword-list').innerHTML = quickInsightTopics.map(topic => `<button class="keyword-chip ${topic.value === current ? 'active' : ''}" data-topic="${escapeHtml(topic.value)}">🔑 ${escapeHtml(topic.label)}</button>`).join('');
}

function renderInsights() {
  const empty = '<p class="hint">Chưa có dữ liệu. Bấm Cập nhật sau khi đăng nhập.</p>';
  insightItems = new Map();
  renderQuickKeywords();
  if (!insights) {
    ['#trend-list', '#paper-list', '#social-list', '#coin-table', '#coin-news-list', '#stock-table'].forEach(selector => { $(selector).innerHTML = empty; });
    return;
  }
  $('#trend-list').innerHTML = sourceCards(insights.headlines || [], 'headline');
  $('#paper-list').innerHTML = paperCards(insights.papers || []);
  $('#social-list').innerHTML = socialCards(insights.social || []);
  $('#coin-table').innerHTML = (insights.coins || []).map(coin => `<a class="market-row" href="${safeUrl(coin.url)}" target="_blank" rel="noopener"><b>${escapeHtml(coin.symbol)}</b><span>$${Number(coin.price).toLocaleString('en-US', { maximumFractionDigits: 2 })}</span><em class="${coin.change >= 0 ? 'up' : 'down'}">${coin.change >= 0 ? '▲' : '▼'} ${Math.abs(coin.change).toFixed(2)}%</em><small>Mở giá ↗</small></a>`).join('') || empty;
  $('#coin-news-list').innerHTML = sourceCards(insights.cryptoNews || [], 'crypto');
  $('#stock-table').innerHTML = (insights.stocks || []).map(stock => `<a class="market-row stock" href="${safeUrl(stock.url)}" target="_blank" rel="noopener"><b>${escapeHtml(stock.symbol)}</b><span>${escapeHtml(stock.note)}</span><small>Mở dữ liệu sống ↗</small></a>`).join('') || empty;
}

const compactNumber = value => new Intl.NumberFormat('vi-VN', { notation: 'compact', maximumFractionDigits: 1 }).format(Number(value || 0));

function renderFlowList(selector, rows, direction) {
  const list = $(selector);
  const selected = (rows || []).filter(row => direction === 'in' ? row.activeNet > 0 : row.activeNet < 0).slice(0, 10);
  list.innerHTML = selected.map((row, index) => `<div class="flow-row"><span>${index + 1}</span><b>${escapeHtml(row.symbol)}</b><small>${escapeHtml(row.sector)}</small><em class="${direction === 'in' ? 'up' : 'down'}">${direction === 'in' ? '+' : ''}${compactNumber(row.activeNet)}</em><i class="${row.changePercent >= 0 ? 'up' : 'down'}">${row.changePercent >= 0 ? '+' : ''}${Number(row.changePercent).toFixed(2)}%</i></div>`).join('') || '<p class="hint">Chưa có dữ liệu phù hợp.</p>';
}

function renderVnMarket() {
  if (!vnMarket) return;
  const breadth = vnMarket.breadth || {};
  const index = vnMarket.index;
  $('#vn-breadth').innerHTML = `<article><span>${escapeHtml(vnMarket.marketIndex)}</span><b class="${Number(index?.changePercent) >= 0 ? 'up' : 'down'}">${index ? `${Number(index.value).toLocaleString('vi-VN')} · ${Number(index.changePercent) >= 0 ? '+' : ''}${Number(index.changePercent).toFixed(2)}%` : 'Chưa có chỉ số'}</b></article><article><span>Mã tăng</span><b class="up">${Number(breadth.advance || 0)}</b></article><article><span>Đứng giá</span><b>${Number(breadth.steady || 0)}</b></article><article><span>Mã giảm</span><b class="down">${Number(breadth.decline || 0)}</b></article><article><span>Trần / sàn</span><b>${Number(breadth.ceiling || 0)} / ${Number(breadth.floor || 0)}</b></article>`;

  const heatmap = vnMarket.heatmap || [];
  const maxTurnover = Math.max(1, ...heatmap.map(row => Number(row.turnover || 0)));
  $('#vn-heatmap').innerHTML = heatmap.map(row => {
    const weight = Math.max(1, Math.round(Math.sqrt(Number(row.turnover || 0) / maxTurnover) * 8));
    const tone = row.changePercent > 0 ? 'up' : row.changePercent < 0 ? 'down' : 'flat';
    return `<div class="heat-tile ${tone}" style="--tile-weight:${weight}" title="${escapeHtml(row.name)} · ${compactNumber(row.turnover)}"><b>${escapeHtml(row.symbol)}</b><span>${row.changePercent >= 0 ? '+' : ''}${Number(row.changePercent).toFixed(2)}%</span></div>`;
  }).join('') || '<p class="hint">SSI chưa trả dữ liệu bản đồ nhiệt.</p>';

  const sectors = vnMarket.sectorFlow || [];
  const maxSectorValue = Math.max(1, ...sectors.map(row => Number(row.turnover || 0)));
  $('#vn-sector-flow').innerHTML = sectors.map(row => `<div class="sector-row"><span title="${escapeHtml(row.name)}">${escapeHtml(row.name)}</span><div><i class="${row.changePercent >= 0 ? 'positive' : 'negative'}" style="width:${Math.max(2, Number(row.turnover || 0) / maxSectorValue * 100)}%"></i></div><b class="${row.changePercent >= 0 ? 'up' : 'down'}">${row.changePercent >= 0 ? '+' : ''}${Number(row.changePercent).toFixed(2)}%</b><small>${compactNumber(row.turnover)}</small></div>`).join('') || '<p class="hint">SSI chưa trả dữ liệu ngành.</p>';

  renderFlowList('#vn-inflow', vnMarket.activeFlow?.inflow, 'in');
  renderFlowList('#vn-outflow', vnMarket.activeFlow?.outflow, 'out');
  $('#vn-market-limitation').textContent = vnMarket.limitations?.foreignFlow || '';
}

function openReader(item) {
  if (!item) return;
  $('#reader-source').textContent = String(item.publisher || 'NGUỒN THAM KHẢO').toUpperCase();
  $('#reader-title').textContent = item.title || 'Không có tiêu đề';
  $('#reader-meta').textContent = [item.year, item.publishedAt ? fmtDateTime(item.publishedAt) : ''].filter(Boolean).join(' · ');
  $('#reader-summary').textContent = item.summaryVi || item.summary || item.description || item.abstract || 'Nguồn chưa cung cấp phần mô tả. Thầy mở bài gốc để đọc đầy đủ.';
  $('#reader-original').href = safeUrl(item.url);
  $('#reader-original').textContent = item.kind === 'paper' ? 'Mở bài gốc tiếng Anh ↗' : 'Mở bài gốc ↗';
  $('#reader-dialog').showModal();
}

function renderApps() {
  $('#app-grid').innerHTML = dashboardApps.map(app => `<button class="app-card" data-app-id="${app.id}"><span>${escapeHtml(app.icon)}</span><div><b>${escapeHtml(app.name)}</b><small>${escapeHtml(app.description)}</small></div><i>→</i></button>`).join('');
}

function renderSourceLinks() {
  const icons = { sheet: '▦', 'apps-script': '⚙', github: '⌘' };
  $('#source-links-grid').innerHTML = sourceLinks.map(source => {
    const url = safeUrl(source.url);
    const enabled = url !== '#';
    const host = enabled ? new URL(url).hostname : 'Chưa nhận liên kết';
    return `<a class="source-project-card ${enabled ? '' : 'disabled'}" href="${escapeHtml(url)}" ${enabled ? 'target="_blank" rel="noopener"' : 'aria-disabled="true"'}><span>${escapeHtml(icons[source.key] || '↗')}</span><div><b>${escapeHtml(source.name)}</b><small>${escapeHtml(source.description)}</small><em>${escapeHtml(host)}</em></div><i>${enabled ? 'Mở ↗' : 'Đồng bộ trước'}</i></a>`;
  }).join('');
  const sheet = sourceLinks.find(source => source.key === 'sheet');
  const sheetUrl = safeUrl(sheet?.url);
  const enabled = sheetUrl !== '#';
  ['#open-sheet-link', '#top-sheet-link'].forEach((selector, index) => {
    const sheetLink = $(selector);
    sheetLink.href = enabled ? sheetUrl : '#';
    sheetLink.classList.toggle('disabled', !enabled);
    sheetLink.setAttribute('aria-disabled', String(!enabled));
    sheetLink.toggleAttribute('target', enabled);
    if (enabled) {
      sheetLink.target = '_blank';
      sheetLink.rel = 'noopener';
    } else {
      sheetLink.removeAttribute('rel');
    }
    sheetLink.textContent = enabled ? (index ? '▦ Mở Sheet ↗' : '▦ Mở Google Sheet ↗') : 'Đồng bộ để mở Sheet';
  });
}

function openApp(app) {
  if (!app) return;
  $('#app-viewer-title').textContent = app.name;
  $('#app-external-link').href = safeUrl(app.url);
  $('#app-frame').src = safeUrl(app.url);
  $('#app-viewer').hidden = false;
  document.body.classList.add('app-open');
}

function closeApp() {
  $('#app-frame').src = 'about:blank';
  $('#app-viewer').hidden = true;
  document.body.classList.remove('app-open');
  location.hash = '#apps';
}

function renderAdvancedMarketChart() {
  const symbol = $('#advanced-market-symbol').value;
  const interval = $('#advanced-market-interval').value;
  const container = $('#advanced-market-chart');
  container.replaceChildren();
  const widget = document.createElement('div');
  widget.className = 'tradingview-widget-container__widget';
  container.appendChild(widget);
  const script = document.createElement('script');
  script.type = 'text/javascript';
  script.async = true;
  script.src = 'https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js';
  script.textContent = JSON.stringify({
    autosize: true,
    symbol,
    interval,
    timezone: 'Asia/Ho_Chi_Minh',
    theme: 'light',
    style: '1',
    locale: 'vi_VN',
    allow_symbol_change: true,
    withdateranges: true,
    hide_side_toolbar: false,
    save_image: false,
    calendar: false,
    support_host: 'https://www.tradingview.com',
    studies: ['RSI@tv-basicstudies', 'MACD@tv-basicstudies'],
  });
  container.appendChild(script);
  $('#advanced-chart-external').href = `https://www.tradingview.com/chart/?symbol=${encodeURIComponent(symbol)}`;
}

function drawCandles(candles) {
  const svg = $('#market-candle-chart');
  if (!Array.isArray(candles) || !candles.length) {
    svg.innerHTML = '<text x="450" y="180" text-anchor="middle" fill="#708197">Chưa có dữ liệu nến</text>';
    return;
  }
  const width = 900;
  const height = 360;
  const padding = { left: 58, right: 18, top: 18, bottom: 32 };
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;
  const lowest = Math.min(...candles.map(candle => candle.low));
  const highest = Math.max(...candles.map(candle => candle.high));
  const range = Math.max(highest - lowest, highest * 0.0001);
  const y = price => padding.top + (highest - price) / range * plotHeight;
  const step = plotWidth / candles.length;
  const candleWidth = Math.max(2, step * 0.62);
  const grid = [];
  for (let index = 0; index <= 5; index += 1) {
    const price = highest - range * index / 5;
    const lineY = y(price);
    grid.push(`<line x1="${padding.left}" y1="${lineY}" x2="${width - padding.right}" y2="${lineY}" stroke="#e4ebf1" stroke-width="1"/><text x="${padding.left - 7}" y="${lineY + 4}" text-anchor="end" fill="#708197" font-size="10">${price.toFixed(price >= 1000 ? 1 : price >= 1 ? 3 : 5)}</text>`);
  }
  const bodies = candles.map((candle, index) => {
    const x = padding.left + step * index + step / 2;
    const openY = y(candle.open);
    const closeY = y(candle.close);
    const color = candle.close >= candle.open ? '#278257' : '#c64f3b';
    const top = Math.min(openY, closeY);
    const bodyHeight = Math.max(1.5, Math.abs(closeY - openY));
    return `<line x1="${x}" y1="${y(candle.high)}" x2="${x}" y2="${y(candle.low)}" stroke="${color}" stroke-width="1"/><rect x="${x - candleWidth / 2}" y="${top}" width="${candleWidth}" height="${bodyHeight}" rx="1" fill="${color}"/>`;
  });
  const last = candles[candles.length - 1];
  const lastY = y(last.close);
  svg.innerHTML = `${grid.join('')}<line x1="${padding.left}" y1="${lastY}" x2="${width - padding.right}" y2="${lastY}" stroke="#155b8a" stroke-dasharray="4 4"/>${bodies.join('')}<text x="${width - padding.right}" y="${lastY - 5}" text-anchor="end" fill="#155b8a" font-size="11" font-weight="700">${last.close}</text>`;
}

function marketArrow(first, second) {
  return first > second ? '<span class="up">▲</span>' : first < second ? '<span class="down">▼</span>' : '—';
}

function renderMarketAnalysis() {
  if (!marketAnalysis) return;
  const direction = marketAnalysis.direction;
  $('#market-direction').textContent = direction === 'SIDEWAY' ? 'ĐỨNG NGOÀI' : direction === 'WAIT' ? 'CHỜ ĐIỂM' : `ƯU TIÊN ${direction}`;
  $('#market-direction').className = direction === 'LONG' ? 'up' : direction === 'SHORT' ? 'down' : '';
  $('#market-long-score').textContent = `${marketAnalysis.scores.long}/100`;
  $('#market-short-score').textContent = `${marketAnalysis.scores.short}/100`;
  $('#market-adx').textContent = Number(marketAnalysis.filters.adx15m).toFixed(1);
  $('#mtf-score-table').innerHTML = ['5m', '15m', '30m', '1h'].map(frame => {
    const metric = marketAnalysis.metrics[frame];
    return `<tr><td><b>${frame.toUpperCase()}</b></td><td>${marketArrow(metric.emaFast, metric.emaSlow)}</td><td>${marketArrow(metric.close, metric.emaTrend)}</td><td>${Number(metric.rsi).toFixed(1)}</td><td>${marketArrow(metric.macdHistogram, 0)}</td><td>${Number(metric.adx).toFixed(1)}</td><td>${metric.long}/${metric.short}</td></tr>`;
  }).join('');
  drawCandles(marketAnalysis.candles);

  if (!marketAnalysis.levels) {
    $('#trade-levels').innerHTML = `<div class="direction-card neutral"><b>${direction === 'SIDEWAY' ? 'ĐỨNG NGOÀI' : 'CHỜ TÍN HIỆU'}</b><span>${direction === 'SIDEWAY' ? 'ADX M15 chưa đủ mạnh.' : 'Điểm MTF chưa đạt ngưỡng 70/100.'}</span></div><p class="hint">Không hiển thị điểm vào, SL hoặc TP khi bộ lọc chưa đồng thuận.</p>`;
  } else {
    const levels = marketAnalysis.levels;
    $('#trade-levels').innerHTML = `<div class="direction-card ${direction.toLowerCase()}"><b>${direction}</b><span>${marketAnalysis.scores[direction === 'LONG' ? 'long' : 'short']}/100 điểm</span></div><div class="level-group"><span>Vùng vào tham khảo</span><b>${levels.entryZone[0]} – ${levels.entryZone[1]}</b></div><div class="level-columns"><div><span>SL1 / SL2 / SL3</span>${levels.stopLoss.map((value, index) => `<b class="down">SL${index + 1}: ${value}</b>`).join('')}</div><div><span>TP1 / TP2 / TP3</span>${levels.takeProfit.map((value, index) => `<b class="up">TP${index + 1}: ${value}</b>`).join('')}</div></div><small>${escapeHtml(levels.basis)}</small>`;
  }
  calculateRisk();
}

function calculateRisk() {
  const output = $('#risk-result');
  if (!marketAnalysis?.levels) { output.textContent = 'Chờ tín hiệu'; return; }
  const capital = Math.max(0, Number($('#risk-capital').value || 0));
  const riskPercent = Math.max(0, Number($('#risk-percent').value || 0));
  const leverage = Math.max(1, Number($('#risk-leverage').value || 1));
  const riskAmount = capital * riskPercent / 100;
  const entry = marketAnalysis.candles.at(-1)?.close || 0;
  const stopDistance = Number(marketAnalysis.levels.balancedRisk || 0);
  if (!riskAmount || !entry || !stopDistance) { output.textContent = 'Nhập vốn và rủi ro'; return; }
  const quantity = riskAmount / stopDistance;
  const notional = quantity * entry;
  const margin = notional / leverage;
  const warning = margin > capital ? ' · Vượt vốn khả dụng' : '';
  output.textContent = `Rủi ro ${riskAmount.toFixed(2)} USDT · KL ${quantity.toFixed(4)} · Ký quỹ ≈ ${margin.toFixed(2)} USDT${warning}`;
}

async function loadMarketAnalysis() {
  const button = $('#analyze-market-btn');
  const status = $('#market-analysis-status');
  setButtonBusy(button, true, 'Đang tính…');
  status.textContent = 'Đang tải nến đã đóng và tính điểm MTF…';
  try {
    marketAnalysis = await apiJson(`/api/markets?symbol=${encodeURIComponent($('#market-symbol').value)}&interval=${encodeURIComponent($('#market-interval').value)}`);
    status.textContent = `${marketAnalysis.source} · cập nhật ${fmtDateTime(marketAnalysis.refreshedAt)} · ${marketAnalysis.warning}`;
    renderMarketAnalysis();
  } catch (error) {
    status.textContent = error.message;
    showToast(error.message, 'error');
  } finally { setButtonBusy(button, false); }
}

async function loadVnMarket() {
  const button = $('#refresh-vn-market');
  const status = $('#vn-market-status');
  setButtonBusy(button, true, 'Đang đọc SSI…');
  status.textContent = 'Đang đọc dữ liệu Market Data chỉ đọc từ SSI FastConnect…';
  try {
    vnMarket = await apiJson(`/api/vn-market?index=${encodeURIComponent($('#vn-market-index').value)}`);
    status.textContent = `${vnMarket.source} · phiên ${vnMarket.tradingDate || 'gần nhất'} · cập nhật ${fmtDateTime(vnMarket.refreshedAt)}.`;
    renderVnMarket();
  } catch (error) {
    status.textContent = error.message;
    if (error.message !== 'Cần đăng nhập Dashboard.') showToast(error.message, 'error');
  } finally { setButtonBusy(button, false); }
}

async function apiJson(url, options = {}) {
  const response = await fetch(url, options);
  let data = {};
  try { data = await response.json(); } catch { data = {}; }
  if (response.status === 401) {
    dashboardConnected = false;
    if (!$('#login-dialog').open) $('#login-dialog').showModal();
    throw new Error('Cần đăng nhập Dashboard.');
  }
  if (!response.ok) throw new Error(data.detail || data.error || 'Không thể kết nối máy chủ.');
  return data;
}

async function mutateDashboard(action, data) {
  return apiJson('/api/dashboard', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, data }),
  });
}

async function syncDashboard(options = {}) {
  const button = options.button || $('#sync-btn');
  setButtonBusy(button, true, 'Đang đồng bộ…');
  try {
    const data = await apiJson('/api/dashboard');
    if (!Array.isArray(data.tasks)) throw new Error('Google Sheets trả dữ liệu không hợp lệ.');
    tasks = data.tasks;
    calendarEvents = Array.isArray(data.calendarEvents) ? data.calendarEvents : [];
    googleTasks = Array.isArray(data.googleTasks) ? data.googleTasks : [];
    gmailDigest = data.gmailDigest && typeof data.gmailDigest === 'object' ? data.gmailDigest : { unreadCount: 0, actionLabelCount: 0, messages: [] };
    gmailAi = data.gmailAi && typeof data.gmailAi === 'object' ? data.gmailAi : { enabled: false };
    sourceLinks = Array.isArray(data.sourceLinks) && data.sourceLinks.length ? data.sourceLinks : defaultSourceLinks;
    dashboardConnected = true;
    save();
    $('#data-status').textContent = data.warnings?.length ? `Đồng bộ xong · ${data.warnings.length} cảnh báo quyền Google` : 'Đã đồng bộ hai chiều Google Sheets, Calendar, Tasks và Gmail';
    render();
    renderSourceLinks();
    if (!options.silent) showToast('Đồng bộ Google thành công.');
  } catch (error) {
    $('#data-status').textContent = 'Chưa kết nối Google — đang dùng dữ liệu cục bộ';
    if (!options.silent && error.message !== 'Cần đăng nhập Dashboard.') showToast(error.message, 'error');
  } finally {
    setButtonBusy(button, false);
  }
}

async function loadInsights() {
  const status = $('#insight-status');
  status.textContent = 'Đang cập nhật và rút tít các nguồn công khai…';
  try {
    insights = await apiJson(`/api/insights?q=${encodeURIComponent($('#insight-topic').value)}`);
    const paperNote = insights.paperAi?.enabled
      ? `Bài báo đã được tóm tắt bằng ${insights.paperAi.model || 'AI'}.`
      : `Tóm tắt AI bài báo chưa bật: ${insights.paperAi?.reason || 'chưa cấu hình.'}`;
    status.textContent = `Đã cập nhật ${new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }).format(new Date(insights.refreshedAt))}. ${paperNote}`;
    renderInsights();
  } catch (error) {
    status.textContent = error.message === 'Cần đăng nhập Dashboard.' ? 'Đăng nhập Dashboard để xem thông tin.' : 'Không tải được một số nguồn bên ngoài. Thầy thử Cập nhật lại.';
  }
}

$('#add-task-btn').addEventListener('click', () => {
  const form = $('#task-form');
  form.reset();
  delete form.dataset.taskId;
  $('#task-dialog h2').textContent = 'Thêm công việc';
  $('#task-dialog').showModal();
});
$('#add-calendar-btn').addEventListener('click', () => {
  const form = $('#calendar-form');
  form.reset();
  delete form.dataset.eventId;
  delete form.dataset.calendarId;
  $('#calendar-dialog h2').textContent = 'Thêm lịch Google';
  $('#calendar-dialog').showModal();
});
$('#add-google-task-btn').addEventListener('click', () => {
  const form = $('#google-task-form');
  form.reset();
  delete form.dataset.taskId;
  delete form.dataset.listId;
  $('#google-task-dialog h2').textContent = 'Thêm Google Task';
  $('#google-task-dialog').showModal();
});
$('#calendar-list-toggle').addEventListener('click', event => {
  const agenda = $('#calendar-agenda');
  agenda.hidden = !agenda.hidden;
  event.currentTarget.textContent = agenda.hidden ? 'Danh sách' : 'Ẩn danh sách';
});

$('#task-form').addEventListener('submit', async event => {
  event.preventDefault();
  const button = event.submitter;
  const data = Object.fromEntries(new FormData(event.currentTarget));
  if (event.currentTarget.dataset.taskId) data.id = event.currentTarget.dataset.taskId;
  data.progress = Number(data.progress || 0);
  setButtonBusy(button, true);
  try {
    await mutateDashboard('upsertSheetTask', data);
    event.currentTarget.reset();
    delete event.currentTarget.dataset.taskId;
    $('#task-dialog').close();
    await syncDashboard({ silent: true });
    showToast('Đã lưu công việc lên Google Sheets.');
  } catch (error) {
    if (error.message !== 'Cần đăng nhập Dashboard.') showToast(error.message, 'error');
  } finally { setButtonBusy(button, false); }
});

$('#task-table').addEventListener('click', async event => {
  const edit = event.target.closest('.edit-sheet-task');
  const remove = event.target.closest('.delete-sheet-task');
  const button = edit || remove;
  if (!button) return;
  const task = tasks.find(item => String(item.id) === String(button.dataset.taskId));
  if (!task) return showToast('Không tìm thấy công việc.', 'error');
  if (edit) {
    const form = $('#task-form');
    form.dataset.taskId = task.id;
    form.elements.name.value = task.name || '';
    form.elements.owner.value = task.owner || 'Cả hai';
    form.elements.priority.value = task.priority || 'Trung bình';
    form.elements.dueDate.value = task.dueDate || '';
    form.elements.status.value = task.status || 'Chưa bắt đầu';
    form.elements.progress.value = Number(task.progress || 0);
    $('#task-dialog h2').textContent = 'Sửa công việc';
    $('#task-dialog').showModal();
    return;
  }
  if (!confirm(`Xóa công việc “${task.name}” khỏi Google Sheets?`)) return;
  setButtonBusy(button, true);
  try {
    await mutateDashboard('deleteSheetTask', { id: task.id });
    await syncDashboard({ silent: true });
    showToast('Đã xóa công việc khỏi Google Sheets.');
  } catch (error) { showToast(error.message, 'error'); }
  finally { setButtonBusy(button, false); }
});

$('#calendar-form').addEventListener('submit', async event => {
  event.preventDefault();
  const button = event.submitter;
  const data = Object.fromEntries(new FormData(event.currentTarget));
  if (event.currentTarget.dataset.eventId) {
    data.id = event.currentTarget.dataset.eventId;
    data.calendarId = event.currentTarget.dataset.calendarId;
  }
  if (new Date(data.end) <= new Date(data.start)) return showToast('Giờ kết thúc phải sau giờ bắt đầu.', 'error');
  setButtonBusy(button, true);
  try {
    await mutateDashboard(data.id ? 'updateCalendarEvent' : 'createCalendarEvent', data);
    event.currentTarget.reset();
    delete event.currentTarget.dataset.eventId;
    delete event.currentTarget.dataset.calendarId;
    $('#calendar-dialog').close();
    await syncDashboard({ silent: true });
    showToast(data.id ? 'Đã cập nhật Google Calendar.' : 'Đã thêm sự kiện vào Google Calendar.');
  } catch (error) {
    if (error.message !== 'Cần đăng nhập Dashboard.') showToast(error.message, 'error');
  } finally { setButtonBusy(button, false); }
});

$('#google-task-form').addEventListener('submit', async event => {
  event.preventDefault();
  const button = event.submitter;
  const data = Object.fromEntries(new FormData(event.currentTarget));
  if (event.currentTarget.dataset.taskId) {
    data.id = event.currentTarget.dataset.taskId;
    data.taskListId = event.currentTarget.dataset.listId;
  }
  setButtonBusy(button, true);
  try {
    await mutateDashboard(data.id ? 'updateGoogleTask' : 'createGoogleTask', data);
    event.currentTarget.reset();
    delete event.currentTarget.dataset.taskId;
    delete event.currentTarget.dataset.listId;
    $('#google-task-dialog').close();
    await syncDashboard({ silent: true });
    showToast(data.id ? 'Đã cập nhật Google Task.' : 'Đã thêm việc vào Google Tasks.');
  } catch (error) {
    if (error.message !== 'Cần đăng nhập Dashboard.') showToast(error.message, 'error');
  } finally { setButtonBusy(button, false); }
});

$('#calendar-agenda').addEventListener('click', async event => {
  const edit = event.target.closest('.edit-calendar-event');
  const remove = event.target.closest('.delete-calendar-event');
  const button = edit || remove;
  if (!button) return;
  const item = calendarEvents.find(entry => String(entry.id) === String(button.dataset.eventId) && String(entry.calendarId || '') === String(button.dataset.calendarId || ''));
  if (!item) return showToast('Không tìm thấy sự kiện.', 'error');
  if (edit) {
    if (item.allDay) return showToast('Sự kiện cả ngày hiện chỉnh trực tiếp trong Google Calendar.', 'error');
    const form = $('#calendar-form');
    form.dataset.eventId = item.id;
    form.dataset.calendarId = item.calendarId || '';
    form.elements.title.value = item.title || '';
    form.elements.start.value = item.start || '';
    form.elements.end.value = item.end || '';
    form.elements.location.value = item.location || '';
    form.elements.description.value = item.description || '';
    $('#calendar-dialog h2').textContent = 'Sửa lịch Google';
    $('#calendar-dialog').showModal();
    return;
  }
  if (!confirm('Xóa sự kiện này khỏi Google Calendar?')) return;
  setButtonBusy(button, true);
  try {
    await mutateDashboard('deleteCalendarEvent', { id: button.dataset.eventId, calendarId: button.dataset.calendarId });
    await syncDashboard({ silent: true });
    showToast('Đã xóa sự kiện Google Calendar.');
  } catch (error) { showToast(error.message, 'error'); }
  finally { setButtonBusy(button, false); }
});

$('#google-tasks-list').addEventListener('click', async event => {
  const complete = event.target.closest('.complete-google-task');
  const edit = event.target.closest('.edit-google-task');
  const remove = event.target.closest('.delete-google-task');
  const button = complete || edit || remove;
  if (!button) return;
  if (edit) {
    const task = googleTasks.find(item => String(item.id) === String(button.dataset.taskId) && String(item.taskListId || '') === String(button.dataset.listId || ''));
    if (!task) return showToast('Không tìm thấy Google Task.', 'error');
    const form = $('#google-task-form');
    form.dataset.taskId = task.id;
    form.dataset.listId = task.taskListId || '';
    form.elements.title.value = task.title || '';
    form.elements.dueDate.value = task.dueDate || '';
    form.elements.notes.value = task.notes || '';
    $('#google-task-dialog h2').textContent = 'Sửa Google Task';
    $('#google-task-dialog').showModal();
    return;
  }
  if (remove && !confirm('Xóa việc này khỏi Google Tasks?')) return;
  setButtonBusy(button, true);
  try {
    await mutateDashboard(complete ? 'completeGoogleTask' : 'deleteGoogleTask', { id: button.dataset.taskId, taskListId: button.dataset.listId });
    await syncDashboard({ silent: true });
    showToast(complete ? 'Đã hoàn thành Google Task.' : 'Đã xóa Google Task.');
  } catch (error) { showToast(error.message, 'error'); }
  finally { setButtonBusy(button, false); }
});

$('#gmail-list').addEventListener('click', async event => {
  const labelButton = event.target.closest('.toggle-gmail-label');
  const readButton = event.target.closest('.mark-gmail-read');
  const button = labelButton || readButton;
  if (!button) return;
  setButtonBusy(button, true);
  try {
    if (labelButton) {
      await mutateDashboard('setGmailActionLabel', { id: button.dataset.messageId, enabled: button.dataset.enabled === 'true' });
      showToast(button.dataset.enabled === 'true' ? 'Đã gắn nhãn Cần xử lý.' : 'Đã bỏ nhãn Cần xử lý.');
    } else {
      await mutateDashboard('markGmailThreadRead', { id: button.dataset.messageId, removeActionLabel: true });
      showToast('Đã đánh dấu thư là đã xử lý.');
    }
    await syncDashboard({ silent: true });
  } catch (error) { showToast(error.message, 'error'); }
  finally { setButtonBusy(button, false); }
});

$('#insights').addEventListener('click', event => {
  const button = event.target.closest('.open-reader');
  if (button) openReader(insightItems.get(button.dataset.insightKey));
});

$('#app-grid').addEventListener('click', event => {
  const button = event.target.closest('.app-card');
  if (button) openApp(dashboardApps.find(app => app.id === button.dataset.appId));
});
$('#app-home-btn').addEventListener('click', closeApp);

$$('[data-close-dialog]').forEach(button => button.addEventListener('click', () => {
  const dialog = document.getElementById(button.dataset.closeDialog);
  if (dialog?.open) dialog.close();
}));

['#search', '#owner-filter', '#status-filter'].forEach(selector => $(selector).addEventListener('input', render));
$('#sync-btn').addEventListener('click', event => syncDashboard({ button: event.currentTarget }));
$('#refresh-gmail-btn').addEventListener('click', event => syncDashboard({ button: event.currentTarget }));
$('#refresh-insights').addEventListener('click', loadInsights);
$('#insight-topic').addEventListener('change', () => { renderQuickKeywords(); loadInsights(); });
$('#keyword-list').addEventListener('click', event => {
  const button = event.target.closest('.keyword-chip');
  if (!button) return;
  $('#insight-topic').value = button.dataset.topic;
  renderQuickKeywords();
  loadInsights();
});
$('#analyze-market-btn').addEventListener('click', loadMarketAnalysis);
$('#refresh-vn-market').addEventListener('click', loadVnMarket);
$('#vn-market-index').addEventListener('change', loadVnMarket);
$('#advanced-market-symbol').addEventListener('change', renderAdvancedMarketChart);
$('#advanced-market-interval').addEventListener('change', renderAdvancedMarketChart);
['#risk-capital', '#risk-percent', '#risk-leverage'].forEach(selector => $(selector).addEventListener('input', calculateRisk));

$('#login-form').addEventListener('submit', async event => {
  event.preventDefault();
  const button = event.submitter;
  setButtonBusy(button, true, 'Đang mở…');
  try {
    await apiJson('/api/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: $('#dashboard-password').value }),
    });
    $('#login-error').textContent = '';
    $('#dashboard-password').value = '';
    $('#login-dialog').close();
    dashboardConnected = true;
    await syncDashboard({ silent: true });
    await loadInsights();
    await loadVnMarket();
  } catch (error) {
    $('#login-error').textContent = error.message === 'Cần đăng nhập Dashboard.' ? 'Mật khẩu chưa đúng. Thầy thử lại nhé.' : error.message;
  } finally { setButtonBusy(button, false); }
});

$('#show-all-btn').addEventListener('click', () => {
  $('#search').value = '';
  $('#owner-filter').value = '';
  $('#status-filter').value = '';
  render();
  document.querySelector('.task-panel').scrollIntoView({ behavior: 'smooth' });
});

$('#export-btn').addEventListener('click', () => {
  const anchor = document.createElement('a');
  anchor.href = URL.createObjectURL(new Blob([JSON.stringify({ tasks }, null, 2)], { type: 'application/json' }));
  anchor.download = 'dashboard-data.json';
  anchor.click();
  URL.revokeObjectURL(anchor.href);
});

$('#import-input').addEventListener('change', async event => {
  try {
    const data = JSON.parse(await event.target.files[0].text());
    if (!Array.isArray(data.tasks)) throw new Error();
    tasks = data.tasks;
    save();
    render();
    showToast('Đã nhập dữ liệu cục bộ.');
  } catch {
    showToast('Tệp dữ liệu không hợp lệ.', 'error');
  }
});

document.querySelectorAll('.sidebar nav a').forEach(link => link.addEventListener('click', () => {
  document.querySelectorAll('.sidebar nav a').forEach(item => item.classList.remove('active'));
  link.classList.add('active');
}));

const now = new Date();
const taskHeader = $('#task-table').closest('table').querySelector('thead tr');
if (!taskHeader.querySelector('.task-actions-heading')) taskHeader.insertAdjacentHTML('beforeend', '<th class="task-actions-heading">Thao tác</th>');
$('#today-label').textContent = now.toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' }).toUpperCase();
renderApps();
renderSourceLinks();
renderAdvancedMarketChart();
render();
renderInsights();
syncDashboard({ silent: true });
