/**
 * Matrix Track demo: "Book a demo" requests -> Google Sheet.
 *
 * Setup (once):
 * 1. Create a Google Sheet. Extensions > Apps Script. Paste this file as Code.gs.
 * 2. Run setup() once (grant access). It writes the header row and formats the sheet.
 * 3. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone.
 * 4. Copy the web app URL (ends in /exec) into BOOKINGS_URL in src/config.ts.
 * After you change this file, use Deploy > Manage deployments > Edit > New version.
 */

const SHEET_NAME = 'Demo bookings';
const HEADERS = [
  'Received at (IST)', 'Name', 'Designation', 'City', 'WhatsApp', 'Preferred date', 'Slot', 'Language', 'Status', 'Notes',
];
const SLOTS = ['morning', 'afternoon', 'evening'];

// Rate limits. Apps Script cannot see the visitor's IP, so we limit per phone number and for the whole sheet.
// The whole-sheet cap is the real guard: a flood with random phone numbers still stops at MAX_PER_HOUR rows.
const MAX_PER_HOUR = 30; // all visitors together
const MAX_PER_PHONE = 3; // per phone number, per 6 hours (the longest CacheService allows)

// Adds 1 to a counter that expires after ttl seconds. Returns false when it is already at max. Call inside the lock.
function allow(key, max, ttl) {
  const cache = CacheService.getScriptCache();
  const n = Number(cache.get(key) || 0);
  if (n >= max) return false;
  cache.put(key, String(n + 1), ttl);
  return true;
}

function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
  sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold').setBackground('#1F3A4D').setFontColor('#ffffff');
  sh.setFrozenRows(1);
  sh.getRange('E:F').setNumberFormat('@'); // keep phone and date as plain text
  sh.getRange('I2:I').setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInList(['New', 'Contacted', 'Demo booked', 'Done', 'Not interested'], true).build(),
  );
  sh.setColumnWidths(1, HEADERS.length, 140);
}

// Stops "=cmd" style text from being run as a formula.
const safe = (v) => {
  const s = String(v == null ? '' : v).trim().slice(0, 200);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
};

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const b = JSON.parse(e.postData.contents);
    const phone = String(b.phone || '').replace(/\D/g, '');
    const ok = b.name && b.designation && b.city && /^\d{10}$/.test(phone) && /^\d{4}-\d{2}-\d{2}$/.test(b.date) && SLOTS.indexOf(b.slot) >= 0;
    if (!ok) return json({ ok: false, error: 'invalid' });
    lock.waitLock(10000);
    const hour = Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyyMMddHH');
    if (!allow('all' + hour, MAX_PER_HOUR, 3600) || !allow('p' + phone, MAX_PER_PHONE, 21600)) return json({ ok: false, error: 'rate' });
    const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
    const when = Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyy-MM-dd HH:mm:ss');
    sh.appendRow([when, safe(b.name), safe(b.designation), safe(b.city), phone, b.date, b.slot, safe(b.lang), 'New', '']);
    return json({ ok: true });
  } catch (err) {
    return json({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function json(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
