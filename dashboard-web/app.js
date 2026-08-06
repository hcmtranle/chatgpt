const sampleTasks = [
  {id:'CV-001',name:'Hoàn thiện kế hoạch bài dạy tuần 2',owner:'Cô',priority:'Cao',dueDate:'2026-08-10',status:'Đang thực hiện',progress:60},
  {id:'CV-002',name:'Rà soát hồ sơ kiểm tra nội bộ',owner:'Thầy',priority:'Cao',dueDate:'2026-08-12',status:'Chưa bắt đầu',progress:0},
  {id:'CV-003',name:'Cập nhật danh sách học sinh cần hỗ trợ',owner:'Cô',priority:'Trung bình',dueDate:'2026-08-14',status:'Đang thực hiện',progress:40},
  {id:'CV-004',name:'Chuẩn bị nội dung họp chuyên môn',owner:'Thầy',priority:'Trung bình',dueDate:'2026-08-15',status:'Chưa bắt đầu',progress:0},
  {id:'CV-005',name:'Nộp báo cáo đầu tháng',owner:'Cả hai',priority:'Cao',dueDate:'2026-08-08',status:'Hoàn thành',progress:100},
  {id:'CV-006',name:'Gọi điện trao đổi với phụ huynh',owner:'Cô',priority:'Trung bình',dueDate:'2026-08-11',status:'Chờ phản hồi',progress:50},
];
const monthlyGoals = [
  { name: 'Hoàn thành hồ sơ kiểm tra nội bộ', owner: 'Thầy Tạo', progress: 35 },
  { name: 'Ổn định kế hoạch bài dạy tháng', owner: 'Cô Thu Hương', progress: 50 },
  { name: 'Theo dõi học sinh cần hỗ trợ', owner: 'Cả hai', progress: 0 },
];
let tasks = JSON.parse(localStorage.getItem('dashboard-tasks') || 'null') || sampleTasks;
let calendarEvents = [];
let googleTasks = [];
let gmailDigest = { unreadCount: 0, messages: [] };
let insights = null;
const $ = s => document.querySelector(s);
const today = () => new Date().toISOString().slice(0,10);
const in7 = () => { const d=new Date();d.setDate(d.getDate()+7);return d.toISOString().slice(0,10); };
const save = () => localStorage.setItem('dashboard-tasks',JSON.stringify(tasks));
const fmt = date => new Intl.DateTimeFormat('vi-VN').format(new Date(`${date}T00:00:00`));
const isLate = t => t.status!=='Hoàn thành' && t.dueDate < today();
const isSoon = t => t.status!=='Hoàn thành' && t.dueDate >= today() && t.dueDate <= in7();
function render(){
  const active=tasks.filter(t=>t.status!=='Hoàn thành'), soon=tasks.filter(isSoon), late=tasks.filter(isLate);
  $('#total-count').textContent=tasks.length; $('#soon-count').textContent=soon.length; $('#overdue-count').textContent=late.length;
  const completed=tasks.filter(t=>t.status==='Hoàn thành').length;
  const average=tasks.length?Math.round(tasks.reduce((s,t)=>s+Number(t.progress),0)/tasks.length):0;
  $('#progress-count').textContent=`${average}%`;
  $('#completed-caption').textContent=`${completed} đã hoàn thành`;
  $('#sidebar-message').textContent=late.length ? `${late.length} việc cần xử lý ngay` : soon.length ? `${soon.length} việc sắp đến hạn` : 'Mọi việc đang đúng tiến độ';
  $('#donut-value').textContent=`${average}%`;
  $('#status-donut').style.background=`conic-gradient(var(--brand) ${average}%, #e9eef2 0)`;
  const query=$('#search').value.toLowerCase(), owner=$('#owner-filter').value,status=$('#status-filter').value;
  const display=tasks.filter(t=>(!query||t.name.toLowerCase().includes(query))&&(!owner||t.owner===owner)&&(!status||t.status===status)).sort((a,b)=>a.dueDate.localeCompare(b.dueDate));
  $('#task-summary').textContent=`${display.length} công việc`;
  $('#task-table').innerHTML=display.map(t=>`<tr><td class="task-name">${escapeHtml(t.name)}</td><td>${t.owner}</td><td>${fmt(t.dueDate)}</td><td>${t.priority}</td><td><span class="badge ${t.status==='Hoàn thành'?'done':isLate(t)?'late':''}">${t.status}</span></td><td><div class="progress"><div class="track"><div class="fill" style="width:${t.progress}%"></div></div>${t.progress}%</div></td></tr>`).join('')||'<tr><td colspan="6">Không tìm thấy công việc.</td></tr>';
  const statuses=['Chưa bắt đầu','Đang thực hiện','Chờ phản hồi','Hoàn thành'];
  $('#status-chart').innerHTML=chartRows(statuses.map(label=>[label,tasks.filter(t=>t.status===label).length]));
  $('#owner-chart').innerHTML=chartRows(['Thầy','Cô','Cả hai'].map(label=>[label,active.filter(t=>t.owner===label).length]));
  renderPriority(active); renderCalendar(); renderGoogleTasks(); renderGmailDigest(); renderGoals();
}
function renderPriority(active){
  const prioritized=[...active].sort((a,b)=>Number(isLate(b))-Number(isLate(a))||a.dueDate.localeCompare(b.dueDate)).slice(0,4);
  $('#priority-list').innerHTML=prioritized.map((t,i)=>`<div class="priority-item"><span class="priority-number">0${i+1}</span><div><div class="priority-name">${escapeHtml(t.name)}</div><div class="priority-meta">${t.owner} · ${t.status} · ${t.progress}% hoàn thành</div></div><span class="date-badge ${isLate(t)?'late':''}">${isLate(t)?'Quá hạn':fmt(t.dueDate)}</span></div>`).join('')||'<p class="hint">Chưa có việc cần xử lý.</p>';
}
function renderCalendar(){
  const todayDate=new Date(); const days=[];
  const monday=new Date(todayDate); monday.setDate(todayDate.getDate()-((todayDate.getDay()+6)%7));
  for(let i=0;i<7;i++){const d=new Date(monday);d.setDate(monday.getDate()+i);const iso=d.toISOString().slice(0,10);const events=tasks.filter(t=>t.dueDate===iso).slice(0,2);const calendar=calendarEvents.filter(e=>e.start?.slice(0,10)===iso).slice(0,2);days.push(`<div class="day ${iso===today()?'today':''}"><div class="day-top"><span>${['T2','T3','T4','T5','T6','T7','CN'][i]}</span><b>${d.getDate()}</b></div>${events.map(t=>`<div class="day-event">${escapeHtml(t.name)}</div>`).join('')}${calendar.map(e=>`<div class="day-event calendar">${escapeHtml(e.title)}</div>`).join('')}</div>`)}
  $('#week-calendar').innerHTML=days.join('');
  $('#sync-summary').textContent = calendarEvents.length || googleTasks.length ? `Đã đọc ${calendarEvents.length} sự kiện Calendar và ${googleTasks.length} nhiệm vụ Google Tasks.` : 'Lịch đang hiển thị các hạn công việc từ Google Sheets.';
}
function renderGoogleTasks(){
  const list = $('#google-tasks-list');
  const count = $('#google-tasks-summary');
  if (!googleTasks.length) {
    count.textContent = 'Chưa có dữ liệu';
    list.innerHTML = '<p class="hint">Bấm Đồng bộ để hiển thị các việc chưa hoàn thành từ Google Tasks.</p>';
    return;
  }
  count.textContent = `${googleTasks.length} việc đang mở`;
  const ordered = [...googleTasks].sort((a,b) => (a.dueDate || '9999-12-31').localeCompare(b.dueDate || '9999-12-31'));
  list.innerHTML = ordered.map(task => `<article class="google-task-item"><div class="google-task-check">✓</div><div><b>${escapeHtml(task.title)}</b><p>${escapeHtml(task.list || 'Google Tasks')}${task.notes ? ` · ${escapeHtml(task.notes)}` : ''}</p></div><span class="date-badge">${task.dueDate ? fmt(task.dueDate) : 'Chưa đặt hạn'}</span></article>`).join('');
}
function renderGmailDigest(){
  const list = $('#gmail-list');
  const unread = Number(gmailDigest.unreadCount || 0);
  $('#gmail-unread-count').textContent = unread;
  const messages = Array.isArray(gmailDigest.messages) ? gmailDigest.messages : [];
  if (!messages.length) {
    list.innerHTML = '<p class="hint">Không có thư chưa đọc hoặc thư quan trọng trong 30 ngày gần đây.</p>';
    return;
  }
  list.innerHTML = messages.map(message => `<a class="gmail-item ${message.unread ? 'unread' : ''}" href="${escapeHtml(message.url)}" target="_blank" rel="noopener"><span class="gmail-dot ${message.important ? 'important' : ''}"></span><span><b>${escapeHtml(message.subject)}</b><small>${escapeHtml(message.from)}</small></span><time>${new Intl.DateTimeFormat('vi-VN',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}).format(new Date(message.date))}</time></a>`).join('');
}
function renderInsights(){
  const empty = '<p class="hint">Chưa có dữ liệu. Bấm Cập nhật sau khi đăng nhập.</p>';
  if (!insights) { $('#trend-list').innerHTML=empty; $('#video-list').innerHTML=empty; $('#paper-list').innerHTML=empty; $('#social-list').innerHTML=empty; $('#coin-table').innerHTML=empty; $('#stock-table').innerHTML=empty; return; }
  const links = entries => entries.length ? entries.map(item => `<a class="source-link" href="${escapeHtml(item.url)}" target="_blank" rel="noopener"><b>${escapeHtml(item.title)}</b><small>${escapeHtml(item.publisher || 'Nguồn web')} · Tít gợi ý: ${escapeHtml(item.title)}</small><span>Đọc nguồn ↗</span></a>`).join('') : empty;
  $('#trend-list').innerHTML=links(insights.headlines || []);
  $('#video-list').innerHTML=links(insights.videoIdeas || []);
  $('#paper-list').innerHTML=(insights.papers || []).length ? insights.papers.map(item=>`<a class="source-link" href="${escapeHtml(item.url)}" target="_blank" rel="noopener"><b>${escapeHtml(item.title)}</b><small>${escapeHtml(item.publisher)} ${item.year ? `· ${item.year}` : ''}</small><span>Đọc DOI ↗</span></a>`).join('') : empty;
  $('#social-list').innerHTML=(insights.social || []).map(([name,url,icon])=>`<a class="social-link" href="${escapeHtml(url)}" target="_blank" rel="noopener"><i>${icon}</i>${escapeHtml(name)}<span>Tìm nội dung ↗</span></a>`).join('') || empty;
  $('#coin-table').innerHTML=(insights.coins || []).map(coin=>`<a class="market-row" href="${escapeHtml(coin.url)}" target="_blank" rel="noopener"><b>${coin.symbol}</b><span>$${Number(coin.price).toLocaleString('en-US',{maximumFractionDigits:2})}</span><em class="${coin.change>=0?'up':'down'}">${coin.change>=0?'▲':'▼'} ${Math.abs(coin.change).toFixed(2)}%</em><small>Mở giá ↗</small></a>`).join('') || empty;
  $('#stock-table').innerHTML=(insights.stocks || []).map(stock=>`<a class="market-row stock" href="${escapeHtml(stock.url)}" target="_blank" rel="noopener"><b>${escapeHtml(stock.symbol)}</b><span>${escapeHtml(stock.note)}</span><small>Mở dữ liệu sống ↗</small></a>`).join('') || empty;
}
async function loadInsights(){
  const status=$('#insight-status'); status.textContent='Đang cập nhật nguồn công khai…';
  try { const r=await fetch(`/api/insights?q=${encodeURIComponent($('#insight-topic').value)}`); if(r.status===401){status.textContent='Đăng nhập Dashboard để xem thông tin.';return;} if(!r.ok)throw Error(); insights=await r.json(); status.textContent=`Đã cập nhật ${new Intl.DateTimeFormat('vi-VN',{hour:'2-digit',minute:'2-digit',day:'2-digit',month:'2-digit'}).format(new Date(insights.refreshedAt))}. Mỗi mục có liên kết nguồn.`; renderInsights(); } catch { status.textContent='Không tải được một số nguồn bên ngoài. Thầy thử Cập nhật lại.'; }
}
function renderGoals(){
  $('#goal-list').innerHTML=monthlyGoals.map(g=>`<div class="goal-item"><div class="goal-row"><b>${g.name}</b><span>${g.progress}%</span></div><div class="goal-track"><i style="width:${g.progress}%"></i></div><div class="priority-meta">${g.owner}</div></div>`).join('');
}
function chartRows(entries){const max=Math.max(1,...entries.map(x=>x[1]));return entries.map(([label,value])=>`<div class="chart-row"><span>${label}</span><div class="bar"><span style="width:${value/max*100}%"></span></div><b>${value}</b></div>`).join('')}
function escapeHtml(s){return String(s).replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#039;','"':'&quot;'}[c]))}
$('#add-task-btn').onclick=()=>$('#task-dialog').showModal();
$('#task-form').addEventListener('submit',e=>{if(e.submitter?.value==='cancel')return;const f=new FormData(e.target);tasks.push({id:`CV-${String(Date.now()).slice(-5)}`,name:f.get('name'),owner:f.get('owner'),priority:f.get('priority'),dueDate:f.get('dueDate'),status:f.get('status'),progress:Number(f.get('progress'))});save();e.target.reset();render()});
['#search','#owner-filter','#status-filter'].forEach(s=>$(s).addEventListener('input',render));
$('#export-btn').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({tasks},null,2)],{type:'application/json'}));a.download='dashboard-data.json';a.click()};
$('#import-input').onchange=async e=>{try{const data=JSON.parse(await e.target.files[0].text());if(!Array.isArray(data.tasks))throw Error();tasks=data.tasks;save();render()}catch{alert('Tệp dữ liệu không hợp lệ.')}};
async function syncDashboard(){try{const r=await fetch('/api/dashboard');if(r.status===401){$('#login-dialog').showModal();return;}if(!r.ok)throw Error();const data=await r.json();if(!Array.isArray(data.tasks))throw Error();tasks=data.tasks;calendarEvents=Array.isArray(data.calendarEvents)?data.calendarEvents:[];googleTasks=Array.isArray(data.googleTasks)?data.googleTasks:[];gmailDigest=data.gmailDigest && typeof data.gmailDigest==='object'?data.gmailDigest:{unreadCount:0,messages:[]};save();$('#data-status').textContent=data.warnings?.length?'Đồng bộ xong — cần hoàn tất một số quyền Google':'Đã đồng bộ Google Sheets, Calendar, Tasks và Gmail';render()}catch{$('#data-status').textContent='Chưa kết nối Google — đang dùng dữ liệu cục bộ';}}
$('#sync-btn').onclick=syncDashboard;
$('#refresh-insights').onclick=loadInsights;
$('#insight-topic').onchange=loadInsights;
$('#login-form').onsubmit=async event=>{event.preventDefault();const password=$('#dashboard-password').value;const r=await fetch('/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password})});if(!r.ok){$('#login-error').textContent='Mật khẩu chưa đúng. Thầy thử lại nhé.';return;}$('#login-error').textContent='';$('#dashboard-password').value='';$('#login-dialog').close();syncDashboard();};
$('#show-all-btn').onclick=()=>{ $('#search').value=''; $('#owner-filter').value=''; $('#status-filter').value=''; render(); document.querySelector('.task-panel').scrollIntoView({behavior:'smooth'}); };
const now = new Date();
$('#today-label').textContent = now.toLocaleDateString('vi-VN', { weekday:'long', day:'2-digit', month:'long', year:'numeric' }).toUpperCase();
render();
renderInsights();
syncDashboard();
