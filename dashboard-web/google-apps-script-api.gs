/** Dán thêm phần này vào cùng dự án Apps Script của Google Sheet, rồi Deploy > Web app. */
function doGet() {
  const sheet = SpreadsheetApp.getActive().getSheetByName('Công việc');
  const values = sheet.getDataRange().getValues();
  const rows = values.slice(4).filter(row => row[1]);
  const timezone = SpreadsheetApp.getActive().getSpreadsheetTimeZone();
  const tasks = rows.map(row => ({
    id: String(row[0] || ''), name: String(row[1] || ''), owner: String(row[3] || ''),
    priority: String(row[4] || ''), dueDate: row[5] instanceof Date ? Utilities.formatDate(row[5], timezone, 'yyyy-MM-dd') : '',
    status: String(row[6] || ''), progress: Math.round(Number(row[7] || 0) * 100),
  }));
  return ContentService.createTextOutput(JSON.stringify({ tasks })).setMimeType(ContentService.MimeType.JSON);
}
