/**
 * API DỮ LIỆU HAI CHIỀU CHO DASHBOARD CÔ THU HƯƠNG & THẦY TẠO
 *
 * Dán tệp này vào dự án Apps Script gắn với Google Sheet.
 * Bật Advanced Google service "Tasks API" trước khi triển khai.
 * Thiết lập Script Property DASHBOARD_SESSION_SECRET trùng với Vercel.
 */

const DASHBOARD_TASK_SHEET = 'Công việc';
const DASHBOARD_ACTION_LABEL = 'Cần xử lý';

function doGet(e) {
  if (!isAuthorized_(e && e.parameter && e.parameter.token)) {
    return json_({ error: 'Không được phép truy cập dữ liệu Dashboard.' });
  }
  return json_(buildDashboardPayload_());
}

function doPost(e) {
  let request;
  try {
    request = JSON.parse((e && e.postData && e.postData.contents) || '{}');
  } catch (error) {
    return json_({ ok: false, error: 'Dữ liệu gửi lên không hợp lệ.' });
  }
  if (!isAuthorized_(request.token)) {
    return json_({ ok: false, error: 'Không được phép thay đổi dữ liệu Dashboard.' });
  }

  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    const result = runAction_(String(request.action || ''), request.data || {});
    return json_({ ok: true, result: result, generatedAt: new Date().toISOString() });
  } catch (error) {
    return json_({ ok: false, error: error.message || String(error) });
  } finally {
    if (lock.hasLock()) lock.releaseLock();
  }
}

function isAuthorized_(token) {
  const expected = PropertiesService.getScriptProperties().getProperty('DASHBOARD_SESSION_SECRET');
  return Boolean(expected && token && String(token) === expected);
}

function json_(value) {
  return ContentService.createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}

function buildDashboardPayload_() {
  const timezone = SpreadsheetApp.getActive().getSpreadsheetTimeZone();
  const warnings = [];
  let tasks = [];
  let calendarEvents = [];
  let googleTasks = [];
  let gmailDigest = { unreadCount: 0, actionLabelCount: 0, messages: [] };

  try { tasks = getSheetTasks_(timezone); }
  catch (error) { warnings.push(`Không đọc được Google Sheets: ${error.message}`); }
  try { calendarEvents = getCalendarEvents_(timezone); }
  catch (error) { warnings.push(`Không đọc được Google Calendar: ${error.message}`); }
  try { googleTasks = getGoogleTasks_(timezone); }
  catch (error) { warnings.push(`Không đọc được Google Tasks: ${error.message}`); }
  try { gmailDigest = getGmailDigest_(timezone); }
  catch (error) { warnings.push(`Không đọc được Gmail: ${error.message}`); }

  return {
    tasks,
    calendarEvents,
    googleTasks,
    gmailDigest,
    sourceLinks: getSourceLinks_(),
    generatedAt: Utilities.formatDate(new Date(), timezone, "yyyy-MM-dd'T'HH:mm:ssXXX"),
    warnings,
  };
}

function getSourceLinks_() {
  const spreadsheet = SpreadsheetApp.getActive();
  return [
    {
      key: 'sheet',
      name: 'Google Sheet công việc',
      description: `${spreadsheet.getName()} · trang ${DASHBOARD_TASK_SHEET}`,
      url: spreadsheet.getUrl(),
    },
    {
      key: 'apps-script',
      name: 'Apps Script của Dashboard',
      description: 'API đồng bộ Google hai chiều',
      url: `https://script.google.com/home/projects/${ScriptApp.getScriptId()}/edit`,
    },
    {
      key: 'github',
      name: 'GitHub hcmtranle/chatgpt',
      description: 'Mã nguồn đúng · thư mục dashboard-web',
      url: 'https://github.com/hcmtranle/chatgpt/tree/main/dashboard-web',
    },
  ];
}

function runAction_(action, data) {
  const timezone = SpreadsheetApp.getActive().getSpreadsheetTimeZone();
  switch (action) {
    case 'upsertSheetTask': return upsertSheetTask_(data, timezone);
    case 'deleteSheetTask': return deleteSheetTask_(data);
    case 'createCalendarEvent': return createCalendarEvent_(data, timezone);
    case 'updateCalendarEvent': return updateCalendarEvent_(data, timezone);
    case 'deleteCalendarEvent': return deleteCalendarEvent_(data);
    case 'createGoogleTask': return createGoogleTask_(data);
    case 'updateGoogleTask': return updateGoogleTask_(data);
    case 'completeGoogleTask': return completeGoogleTask_(data);
    case 'deleteGoogleTask': return deleteGoogleTask_(data);
    case 'setGmailActionLabel': return setGmailActionLabel_(data);
    case 'markGmailThreadRead': return markGmailThreadRead_(data);
    default: throw new Error('Hành động không được hỗ trợ.');
  }
}

function getSheetTasks_(timezone) {
  const sheet = SpreadsheetApp.getActive().getSheetByName(DASHBOARD_TASK_SHEET);
  if (!sheet) throw new Error(`Không tìm thấy trang “${DASHBOARD_TASK_SHEET}”.`);
  return sheet.getDataRange().getValues().slice(4).map((row, offset) => ({ row, rowNumber: offset + 5 })).filter(item => item.row[1]).map(item => {
    const row = item.row;
    const id = String(row[0] || '').trim() || `CV-ROW-${item.rowNumber}`;
    if (!row[0]) sheet.getRange(item.rowNumber, 1).setValue(id);
    const rawProgress = Number(row[7] || 0);
    return {
      id,
      name: String(row[1] || ''),
      owner: String(row[3] || ''),
      priority: String(row[4] || 'Trung bình'),
      dueDate: row[5] instanceof Date ? Utilities.formatDate(row[5], timezone, 'yyyy-MM-dd') : '',
      status: String(row[6] || 'Chưa bắt đầu'),
      progress: Math.round(rawProgress <= 1 ? rawProgress * 100 : rawProgress),
      source: 'Google Sheets',
    };
  });
}

function upsertSheetTask_(data, timezone) {
  const sheet = SpreadsheetApp.getActive().getSheetByName(DASHBOARD_TASK_SHEET);
  if (!sheet) throw new Error(`Không tìm thấy trang “${DASHBOARD_TASK_SHEET}”.`);
  const name = requiredText_(data.name, 'Tên công việc', 300);
  const id = cleanText_(data.id, 80) || `CV-${Utilities.formatDate(new Date(), timezone, 'yyyyMMdd-HHmmss')}`;
  const values = sheet.getDataRange().getValues();
  let rowNumber = 0;
  for (let index = 4; index < values.length; index += 1) {
    if (String(values[index][0] || '') === id) { rowNumber = index + 1; break; }
  }
  if (!rowNumber) rowNumber = Math.max(5, sheet.getLastRow() + 1);

  sheet.getRange(rowNumber, 1).setValue(id);
  sheet.getRange(rowNumber, 2).setValue(name);
  sheet.getRange(rowNumber, 4).setValue(cleanText_(data.owner, 30) || 'Cả hai');
  sheet.getRange(rowNumber, 5).setValue(cleanText_(data.priority, 30) || 'Trung bình');
  if (data.dueDate) sheet.getRange(rowNumber, 6).setValue(parseDate_(data.dueDate));
  else sheet.getRange(rowNumber, 6).clearContent();
  sheet.getRange(rowNumber, 7).setValue(cleanText_(data.status, 40) || 'Chưa bắt đầu');
  sheet.getRange(rowNumber, 8).setValue(Math.max(0, Math.min(100, Number(data.progress || 0))) / 100);
  return { id, rowNumber };
}

function deleteSheetTask_(data) {
  const id = requiredText_(data.id, 'Mã công việc', 80);
  const sheet = SpreadsheetApp.getActive().getSheetByName(DASHBOARD_TASK_SHEET);
  const values = sheet.getDataRange().getValues();
  for (let index = 4; index < values.length; index += 1) {
    if (String(values[index][0] || '') === id) {
      sheet.deleteRow(index + 1);
      return { id };
    }
  }
  throw new Error('Không tìm thấy công việc cần xóa.');
}

function selectedCalendars_() {
  const primary = CalendarApp.getDefaultCalendar();
  const seen = {};
  return [primary].concat(CalendarApp.getAllCalendars()).filter(calendar => {
    const id = calendar.getId();
    if (seen[id]) return false;
    seen[id] = true;
    try { return id === primary.getId() || calendar.isSelected(); }
    catch (error) { return id === primary.getId(); }
  });
}

function getCalendarEvents_(timezone) {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(start.getDate() + 30);
  const events = [];
  selectedCalendars_().forEach(calendar => {
    calendar.getEvents(start, end).forEach(event => events.push({
      id: event.getId(),
      calendarId: calendar.getId(),
      calendarName: calendar.getName(),
      color: calendar.getColor(),
      title: event.getTitle(),
      description: event.getDescription() || '',
      location: event.getLocation() || '',
      start: Utilities.formatDate(event.getStartTime(), timezone, "yyyy-MM-dd'T'HH:mm"),
      end: Utilities.formatDate(event.getEndTime(), timezone, "yyyy-MM-dd'T'HH:mm"),
      allDay: event.isAllDayEvent(),
      source: 'Google Calendar',
    }));
  });
  return events.sort((a, b) => a.start.localeCompare(b.start));
}

function calendarFor_(calendarId) {
  return calendarId ? CalendarApp.getCalendarById(String(calendarId)) : CalendarApp.getDefaultCalendar();
}

function createCalendarEvent_(data) {
  const calendar = calendarFor_(data.calendarId);
  if (!calendar) throw new Error('Không tìm thấy lịch Google đã chọn.');
  const title = requiredText_(data.title, 'Tiêu đề lịch', 300);
  const options = { description: cleanText_(data.description, 2000), location: cleanText_(data.location, 300) };
  const event = data.allDay
    ? calendar.createAllDayEvent(title, parseDate_(data.start), options)
    : calendar.createEvent(title, parseDateTime_(data.start), parseDateTime_(data.end), options);
  return { id: event.getId(), calendarId: calendar.getId() };
}

function updateCalendarEvent_(data) {
  const calendar = calendarFor_(data.calendarId);
  const event = calendar && calendar.getEventById(requiredText_(data.id, 'Mã sự kiện', 300));
  if (!event) throw new Error('Không tìm thấy sự kiện Google Calendar.');
  if (data.title) event.setTitle(cleanText_(data.title, 300));
  if (data.description !== undefined) event.setDescription(cleanText_(data.description, 2000));
  if (data.location !== undefined) event.setLocation(cleanText_(data.location, 300));
  if (data.start && data.end && !event.isAllDayEvent()) event.setTime(parseDateTime_(data.start), parseDateTime_(data.end));
  return { id: event.getId() };
}

function deleteCalendarEvent_(data) {
  const calendar = calendarFor_(data.calendarId);
  const event = calendar && calendar.getEventById(requiredText_(data.id, 'Mã sự kiện', 300));
  if (!event) throw new Error('Không tìm thấy sự kiện Google Calendar.');
  event.deleteEvent();
  return { id: data.id };
}

function getGoogleTasks_(timezone) {
  const result = [];
  const lists = Tasks.Tasklists.list().items || [];
  lists.forEach(list => {
    const entries = Tasks.Tasks.list(list.id, { showCompleted: false, showHidden: false, maxResults: 100 }).items || [];
    entries.forEach(item => result.push({
      id: item.id,
      taskListId: list.id,
      title: item.title || '(Không có tiêu đề)',
      dueDate: item.due ? Utilities.formatDate(new Date(item.due), timezone, 'yyyy-MM-dd') : '',
      notes: item.notes || '',
      list: list.title,
      status: item.status,
      source: 'Google Tasks',
    }));
  });
  return result;
}

function defaultTaskListId_(requested) {
  if (requested) return String(requested);
  const lists = Tasks.Tasklists.list().items || [];
  if (!lists.length) throw new Error('Tài khoản chưa có danh sách Google Tasks.');
  return lists[0].id;
}

function googleTaskResource_(data) {
  const task = {};
  if (data.title !== undefined) task.title = requiredText_(data.title, 'Tên việc Google', 300);
  if (data.notes !== undefined) task.notes = cleanText_(data.notes, 4000);
  if (data.dueDate !== undefined) task.due = data.dueDate ? `${String(data.dueDate).slice(0, 10)}T12:00:00.000Z` : null;
  return task;
}

function createGoogleTask_(data) {
  const taskListId = defaultTaskListId_(data.taskListId);
  const created = Tasks.Tasks.insert(googleTaskResource_(data), taskListId);
  return { id: created.id, taskListId };
}

function updateGoogleTask_(data) {
  const taskListId = defaultTaskListId_(data.taskListId);
  const id = requiredText_(data.id, 'Mã Google Task', 300);
  const updated = Tasks.Tasks.patch(googleTaskResource_(data), taskListId, id);
  return { id: updated.id, taskListId };
}

function completeGoogleTask_(data) {
  const taskListId = defaultTaskListId_(data.taskListId);
  const id = requiredText_(data.id, 'Mã Google Task', 300);
  Tasks.Tasks.patch({ status: 'completed', completed: new Date().toISOString() }, taskListId, id);
  return { id, taskListId };
}

function deleteGoogleTask_(data) {
  const taskListId = defaultTaskListId_(data.taskListId);
  const id = requiredText_(data.id, 'Mã Google Task', 300);
  Tasks.Tasks.remove(taskListId, id);
  return { id, taskListId };
}

function actionLabel_() {
  return GmailApp.getUserLabelByName(DASHBOARD_ACTION_LABEL) || GmailApp.createLabel(DASHBOARD_ACTION_LABEL);
}

function getGmailDigest_(timezone) {
  const label = actionLabel_();
  const threads = GmailApp.search('in:inbox newer_than:30d', 0, 40).filter(thread => {
    const labels = thread.getLabels().map(item => item.getName());
    return thread.isUnread() || thread.isImportant() || labels.indexOf(DASHBOARD_ACTION_LABEL) !== -1;
  }).slice(0, 20);
  return {
    unreadCount: GmailApp.getInboxUnreadCount(),
    actionLabelCount: label.getUnreadCount(),
    messages: threads.map(thread => {
      const messages = thread.getMessages();
      const message = messages[messages.length - 1];
      const labels = thread.getLabels().map(item => item.getName());
      return {
        id: thread.getId(),
        subject: message.getSubject() || '(Không có tiêu đề)',
        from: message.getFrom() || '',
        date: Utilities.formatDate(message.getDate(), timezone, "yyyy-MM-dd'T'HH:mm"),
        snippet: cleanText_(message.getPlainBody(), 500),
        unread: thread.isUnread(),
        important: thread.isImportant(),
        needsActionLabel: labels.indexOf(DASHBOARD_ACTION_LABEL) !== -1,
        url: `https://mail.google.com/mail/u/0/#all/${thread.getId()}`,
      };
    }),
  };
}

function setGmailActionLabel_(data) {
  const id = requiredText_(data.id, 'Mã thư Gmail', 300);
  const thread = GmailApp.getThreadById(id);
  if (!thread) throw new Error('Không tìm thấy chuỗi thư Gmail.');
  const label = actionLabel_();
  if (data.enabled === false) label.removeFromThread(thread);
  else label.addToThread(thread);
  return { id, enabled: data.enabled !== false };
}

function markGmailThreadRead_(data) {
  const id = requiredText_(data.id, 'Mã thư Gmail', 300);
  const thread = GmailApp.getThreadById(id);
  if (!thread) throw new Error('Không tìm thấy chuỗi thư Gmail.');
  thread.markRead();
  if (data.removeActionLabel) actionLabel_().removeFromThread(thread);
  return { id, read: true };
}

function requiredText_(value, label, limit) {
  const text = cleanText_(value, limit);
  if (!text) throw new Error(`${label} không được để trống.`);
  return text;
}

function cleanText_(value, limit) {
  return String(value === undefined || value === null ? '' : value)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, limit || 1000);
}

function parseDate_(value) {
  const match = String(value || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) throw new Error('Ngày không hợp lệ.');
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

function parseDateTime_(value) {
  const date = new Date(String(value || ''));
  if (isNaN(date.getTime())) throw new Error('Ngày giờ không hợp lệ.');
  return date;
}
