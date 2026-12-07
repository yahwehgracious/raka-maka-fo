// Бекенд бронювання для вішліста «рака мака фо».
// Зберігає броні у Script Properties. LockService не дає двом людям забронювати одне й те саме.
const KEY = 'bookings';

function read_() {
  const raw = PropertiesService.getScriptProperties().getProperty(KEY);
  return raw ? JSON.parse(raw) : {};
}
function write_(b) {
  PropertiesService.getScriptProperties().setProperty(KEY, JSON.stringify(b));
}
function view_(b, token) {
  const out = {};
  Object.keys(b).forEach(id => { out[id] = { mine: !!token && b[id].token === token }; });
  return out;
}
function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  const token = (e && e.parameter && e.parameter.token) || '';
  return json_({ ok: true, bookings: view_(read_(), token) });
}

function doPost(e) {
  let body = {};
  try { body = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: 'bad_json' }); }
  const id = String(body.id || ''), token = String(body.token || ''), action = body.action;
  if (!/^[a-z0-9-]{1,60}$/.test(id) || token.length < 8 || token.length > 100) return json_({ ok: false, error: 'bad_input' });

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const b = read_();
    if (action === 'book') {
      if (b[id]) return json_({ ok: false, error: 'taken', bookings: view_(b, token) });
      b[id] = { token: token, at: new Date().toISOString() };
    } else if (action === 'cancel') {
      if (!b[id] || b[id].token !== token) return json_({ ok: false, error: 'not_yours', bookings: view_(b, token) });
      delete b[id];
    } else {
      return json_({ ok: false, error: 'bad_action' });
    }
    write_(b);
    return json_({ ok: true, bookings: view_(b, token) });
  } finally {
    lock.releaseLock();
  }
}

// Для тебе: запусти з редактора, щоб подивитися всі броні в логах.
function showBookings() { Logger.log(JSON.stringify(read_(), null, 2)); }
// Для тебе: зняти бронь вручну. Впиши id товару і запусти.
function unbook() { const id = 'civivi-mini-praxis'; const b = read_(); delete b[id]; write_(b); }
