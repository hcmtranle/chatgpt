/**
 * API DỮ LIỆU CHO DASHBOARD CÔ THU HƯƠNG & THẦY TẠO
 *
 * Dán tệp này vào cùng dự án Apps Script gắn với Google Sheet.
 * Google Calendar dùng CalendarApp có sẵn. Google Tasks cần bật service Tasks
 * ở Services > Add a service > Tasks API trước khi triển khai.
 */

function doGet(e) {
  const timezone = SpreadsheetApp.getActive().getSpreadsheetTimeZone();
  const warnings = [];
  const tasks = getSheetTasks_(timezone);
  let calendarEvents = [];
  let googleTasks = [];

  try { calendarEvents = getCalendarEvents_(timezone); }
  catch (error) { warnings.push(`Không đọc được Google Calendar: ${error.message}`); }

  try { googleTasks = getGoogleTasks_(timezone); }
  catch (error) { warnings.push(`Không đọc được Google Tasks: ${error.message}`); }

  return ContentService
    .createTextOutput(JSON.stringify({
      tasks,
      calendarEvents,
      googleTasks,
      generatedAt: Utilities.formatDate(new Date(), timezone, "yyyy-MM-dd'T'HH:mm:ssXXX"),
      warnings,
    }))
    .setMimeType(ContentService.MimeType.JSON);
}

function getSheetTasks_(timezone) {
  const sheet = SpreadsheetApp.getActive().getSheetByName('Công việc');
  if (!sheet) throw new Error('Không tìm thấy trang “Công việc”.');
  return sheet.getDataRange().getValues().slice(4).filter(row => row[1]).map(row => ({
    id: String(row[0] || ''),
    name: String(row[1] || ''),
    owner: String(row[3] || ''),
    priority: String(row[4] || 'Trung bình'),
    dueDate: row[5] instanceof Date ? Utilities.formatDate(row[5], timezone, 'yyyy-MM-dd') : '',
    status: String(row[6] || 'Chưa bắt đầu'),
    progress: Math.round(Number(row[7] || 0) * 100),
    source: 'Google Sheets',
  }));
}

function getCalendarEvents_(timezone) {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(start.getDate() + 14);
  return CalendarApp.getDefaultCalendar().getEvents(start, end).map(event => ({
    id: event.getId(),
    title: event.getTitle(),
    start: Utilities.formatDate(event.getStartTime(), timezone, "yyyy-MM-dd'T'HH:mm"),
    end: Utilities.formatDate(event.getEndTime(), timezone, "yyyy-MM-dd'T'HH:mm"),
    allDay: event.isAllDayEvent(),
    source: 'Google Calendar',
  }));
}

function getGoogleTasks_(timezone) {
  const result = [];
  const lists = Tasks.Tasklists.list().items || [];
  lists.forEach(list => {
    const entries = Tasks.Tasks.list(list.id, { showCompleted: false, showHidden: false, maxResults: 100 }).items || [];
    entries.forEach(item => result.push({
      id: item.id,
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
