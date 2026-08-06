const sampleTasks = [
  {id:'CV-001',name:'Hoàn thiện kế hoạch bài dạy tuần 2',owner:'Cô',priority:'Cao',dueDate:'2026-08-10',status:'Đang thực hiện',progress:60},
  {id:'CV-002',name:'Rà soát hồ sơ kiểm tra nội bộ',owner:'Thầy',priority:'Cao',dueDate:'2026-08-12',status:'Chưa bắt đầu',progress:0},
  {id:'CV-003',name:'Cập nhật danh sách học sinh cần hỗ trợ',owner:'Cô',priority:'Trung bình',dueDate:'2026-08-14',status:'Đang thực hiện',progress:40},
  {id:'CV-004',name:'Chuẩn bị nội dung họp chuyên môn',owner:'Thầy',priority:'Trung bình',dueDate:'2026-08-15',status:'Chưa bắt đầu',progress:0},
  {id:'CV-005',name:'Nộp báo cáo đầu tháng',owner:'Cả hai',priority:'Cao',dueDate:'2026-08-08',status:'Hoàn thành',progress:100},
  {id:'CV-006',name:'Gọi điện trao đổi với phụ huynh',owner:'Cô',priority:'Trung bình',dueDate:'2026-08-11',status:'Chờ phản hồi',progress:50},
];
let tasks = JSON.parse(localStorage.getItem('dashboard-tasks') || 'null') || sampleTasks;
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
  $('#progress-count').textContent=`${tasks.length?Math.round(tasks.reduce((s,t)=>s+Number(t.progress),0)/tasks.length):0}%`;
  const query=$('#search').value.toLowerCase(), owner=$('#owner-filter').value,status=$('#status-filter').value;
  const display=tasks.filter(t=>(!query||t.name.toLowerCase().includes(query))&&(!owner||t.owner===owner)&&(!status||t.status===status)).sort((a,b)=>a.dueDate.localeCompare(b.dueDate));
  $('#task-summary').textContent=`${display.length} công việc`;
  $('#task-table').innerHTML=display.map(t=>`<tr><td class="task-name">${escapeHtml(t.name)}</td><td>${t.owner}</td><td>${fmt(t.dueDate)}</td><td>${t.priority}</td><td><span class="badge ${t.status==='Hoàn thành'?'done':isLate(t)?'late':''}">${t.status}</span></td><td><div class="progress"><div class="track"><div class="fill" style="width:${t.progress}%"></div></div>${t.progress}%</div></td></tr>`).join('')||'<tr><td colspan="6">Không tìm thấy công việc.</td></tr>';
  const statuses=['Chưa bắt đầu','Đang thực hiện','Chờ phản hồi','Hoàn thành'];
  $('#status-chart').innerHTML=chartRows(statuses.map(label=>[label,tasks.filter(t=>t.status===label).length]));
  $('#owner-chart').innerHTML=chartRows(['Thầy','Cô','Cả hai'].map(label=>[label,active.filter(t=>t.owner===label).length]));
}
function chartRows(entries){const max=Math.max(1,...entries.map(x=>x[1]));return entries.map(([label,value])=>`<div class="chart-row"><span>${label}</span><div class="bar"><span style="width:${value/max*100}%"></span></div><b>${value}</b></div>`).join('')}
function escapeHtml(s){return String(s).replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#039;','"':'&quot;'}[c]))}
$('#add-task-btn').onclick=()=>$('#task-dialog').showModal();
$('#task-form').addEventListener('submit',e=>{if(e.submitter?.value==='cancel')return;const f=new FormData(e.target);tasks.push({id:`CV-${String(Date.now()).slice(-5)}`,name:f.get('name'),owner:f.get('owner'),priority:f.get('priority'),dueDate:f.get('dueDate'),status:f.get('status'),progress:Number(f.get('progress'))});save();e.target.reset();render()});
['#search','#owner-filter','#status-filter'].forEach(s=>$(s).addEventListener('input',render));
$('#export-btn').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({tasks},null,2)],{type:'application/json'}));a.download='dashboard-data.json';a.click()};
$('#import-input').onchange=async e=>{try{const data=JSON.parse(await e.target.files[0].text());if(!Array.isArray(data.tasks))throw Error();tasks=data.tasks;save();render()}catch{alert('Tệp dữ liệu không hợp lệ.')}};
$('#sync-btn').onclick=async()=>{try{const r=await fetch('/api/dashboard');if(!r.ok)throw Error();const data=await r.json();if(!Array.isArray(data.tasks))throw Error();tasks=data.tasks;save();$('#data-status').textContent='Đã đồng bộ từ Google Sheets';render()}catch{$('#data-status').textContent='Chưa kết nối Google Sheets — đang dùng dữ liệu cục bộ';}};
render();
