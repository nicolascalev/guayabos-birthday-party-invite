// Paste into the RSVP sheet: Extensions > Apps Script. Then Deploy > New deployment >
// Web app, Execute as: Me, Who has access: Anyone.
const COLS = 9; // Answered, Name, ID, Plate, Status, Coming with, Games, Drinks, RSVP code

function tab(name) { return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name); }
function read(sheet, cols) {
  const last = sheet.getLastRow();
  return last > 1 ? sheet.getRange(2, 1, last - 1, cols).getValues() : [];
}

// What guests can see: names, answers and how many extra people each may bring.
// ID numbers and plates never leave the sheet.
function guestList() {
  const answers = {};
  read(tab('Guests'), COLS).forEach(r => { if (!r[5]) answers[clean(r[1], 80)] = r[4]; });
  const seen = {};
  return read(tab('Guest list'), 2)
    .map(r => ({ name: clean(r[0], 80), extra: Math.min(9, Math.max(0, Math.floor(Number(r[1]) || 0))) }))
    .filter(g => g.name && !seen[g.name] && (seen[g.name] = true))
    .map(g => ({ name: g.name, extra: g.extra, answer: answers[g.name] === 'Coming' ? 'yes' : answers[g.name] === 'Not coming' ? 'no' : '' }));
}

// The address lives in the Location tab, so it stays out of the public code.
function place() {
  const sheet = tab('Location');
  if (!sheet) return null;
  const v = sheet.getRange(1, 2, 4, 1).getValues().map(r => r[0]);
  if (v[1] === '' || v[2] === '' || !isFinite(v[1]) || !isFinite(v[2])) return null;
  return { name: clean(v[0], 120), lat: Number(v[1]), lng: Number(v[2]), note: clean(v[3], 200) };
}

function doGet() { return reply({ ok: true, guests: guestList(), place: place() }); }

function doPost(e) {
  let d;
  try { d = JSON.parse(e.postData.contents); } catch (err) { return reply({ ok: false, error: 'bad_json' }); }
  if (d.website) return reply({ ok: true, guests: [] }); // hidden field, only bots fill it in
  const code = clean(d.rsvpId, 40), name = clean(d.name, 80), coming = d.coming === true;
  const guest = guestList().find(g => g.name === name);
  if (!guest) return reply({ ok: false, error: 'not_invited' });
  const people = [{ name: name, id: clean(d.id, 25) }].concat((coming && Array.isArray(d.extra) ? d.extra : [])
    .slice(0, guest.extra).map(p => ({ name: clean(p && p.name, 80), id: clean(p && p.id, 25) })));
  if (!/^[\w-]{8,40}$/.test(code) || (coming && people.some(p => !p.name || !p.id)))
    return reply({ ok: false, error: 'missing_fields' });

  const games = (Array.isArray(d.games) ? d.games : [])
    .filter(g => ['Volleyball', 'Soccer', 'Pool'].includes(g)).join(', ');
  const now = new Date();
  const rows = people.map((p, i) => [
    now, text(p.name), text(coming ? p.id : ''), text(coming && !i ? clean(d.plate, 12).toUpperCase() : ''),
    coming ? 'Coming' : 'Not coming', text(i ? name : ''),
    coming && !i ? games : '', text(coming && !i ? clean(d.drinks, 120) : ''), text(code)
  ]);

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sheet = tab('Guests'), old = read(sheet, COLS);
    // Only the phone that answered for a name can change it. To reset someone, delete their row.
    if (old.some(r => !r[5] && clean(r[1], 80) === name && String(r[8]) !== code))
      return reply({ ok: false, error: 'already_answered' });
    const at = sheet.getLastRow() + 1;
    if (at + rows.length > sheet.getMaxRows()) sheet.insertRowsAfter(sheet.getMaxRows(), 100);
    sheet.getRange(at, 1, rows.length, COLS).setValues(rows);
    for (let i = old.length - 1; i >= 0; i--) if (String(old[i][8]) === code) sheet.deleteRow(i + 2);
    SpreadsheetApp.flush();
  } finally { lock.releaseLock(); }
  return reply({ ok: true, guests: guestList() });
}

function clean(v, max) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max); }
// The leading apostrophe keeps leading zeros and stops typed formulas from running.
function text(v) { return v ? "'" + v : ''; }
function reply(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
