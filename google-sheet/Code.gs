// Paste into the RSVP sheet: Extensions > Apps Script. Then Deploy > New deployment >
// Web app, Execute as: Me, Who has access: Anyone.
const TAB = 'Guests';
const COLS = 9;

function doPost(e) {
  let d;
  try { d = JSON.parse(e.postData.contents); } catch (err) { return reply({ ok: false, error: 'bad_json' }); }
  const rsvpId = clean(d.rsvpId, 40);
  const coming = d.coming === true;
  const people = (Array.isArray(d.people) ? d.people : []).slice(0, 10)
    .map(p => ({ name: clean(p && p.name, 80), id: clean(p && p.id, 25) }));
  if (d.website) return reply({ ok: true }); // hidden field, only bots fill it in
  if (!/^[\w-]{8,40}$/.test(rsvpId) || !people.length || people.some(p => !p.name || (coming && !p.id)))
    return reply({ ok: false, error: 'missing_fields' });

  const games = (Array.isArray(d.games) ? d.games : [])
    .filter(g => ['Volleyball', 'Soccer', 'Pool'].includes(g)).join(', ');
  const now = new Date();
  const rows = (coming ? people : people.slice(0, 1)).map((p, i) => [
    now, text(p.name), text(coming ? p.id : ''), text(coming && i === 0 ? clean(d.plate, 12).toUpperCase() : ''),
    coming ? 'Coming' : 'Not coming', text(i ? people[0].name : ''),
    coming && i === 0 ? games : '', text(coming && i === 0 ? clean(d.drinks, 120) : ''), text(rsvpId)
  ]);

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(TAB);
    const old = sheet.getLastRow() > 1 ? sheet.getRange(2, COLS, sheet.getLastRow() - 1, 1).getValues() : [];
    // Write the new answer first, then remove that guest's earlier one.
    const at = sheet.getLastRow() + 1;
    if (at + rows.length > sheet.getMaxRows()) sheet.insertRowsAfter(sheet.getMaxRows(), 100);
    sheet.getRange(at, 1, rows.length, COLS).setValues(rows);
    for (let i = old.length - 1; i >= 0; i--) if (String(old[i][0]) === rsvpId) sheet.deleteRow(i + 2);
    SpreadsheetApp.flush();
  } finally { lock.releaseLock(); }
  return reply({ ok: true });
}

function clean(v, max) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max); }
// The leading apostrophe keeps leading zeros and stops typed formulas from running.
function text(v) { return v ? "'" + v : ''; }
function reply(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
