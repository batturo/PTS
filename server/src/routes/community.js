// Gallery, school calendar and SMS / WhatsApp messages.
import { Router } from 'express';
import { db, tx } from '../db.js';
import { allow, isFamily, myStudent } from '../auth.js';
import { bad, notFound, insert, update, today, HttpError } from '../util.js';
import { parseAudience, audienceStudents, includes, teacherCanSee, canManage, audienceLabel } from '../audience.js';

export const communityRouter = Router();
const STAFF = ['admin', 'teacher', 'accountant', 'librarian', 'driver'];
const isDate = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d || '');
const visible = (req, audience) => {
  if (isFamily(req.user)) return includes(audience, myStudent(req));
  if (req.user.role === 'teacher') return teacherCanSee(audience, req.user);
  return true;
};

// ---------------------------------------------------------------- Gallery
const albumOut = (req) => (a) => ({ ...a, audience: JSON.parse(a.audience), audience_label: audienceLabel(a.audience), can_edit: !isFamily(req.user) && canManage(a.audience, req.user) });
communityRouter.get('/gallery', (req, res) => {
  const rows = db.prepare(`SELECT a.*, u.name AS created_by_name,
      (SELECT COUNT(*) FROM gallery_photos p WHERE p.album_id=a.id) AS photo_count,
      (SELECT url FROM gallery_photos p WHERE p.album_id=a.id ORDER BY p.id LIMIT 1) AS cover_url
    FROM gallery_albums a LEFT JOIN users u ON u.id=a.created_by ORDER BY COALESCE(a.event_date, a.created_at) DESC, a.id DESC`).all();
  res.json(rows.filter(a => visible(req, a.audience)).map(albumOut(req)));
});
function album(req, id) {
  const a = db.prepare('SELECT * FROM gallery_albums WHERE id=?').get(id);
  if (!a || !visible(req, a.audience)) throw notFound('Album');
  return a;
}
communityRouter.get('/gallery/:id', (req, res) => {
  const a = album(req, req.params.id);
  res.json({ ...albumOut(req)(a), photos: db.prepare('SELECT * FROM gallery_photos WHERE album_id=? ORDER BY id').all(a.id) });
});
communityRouter.post('/gallery', allow('teacher'), (req, res) => {
  const { title, description, event_date } = req.body;
  if (!String(title || '').trim()) throw bad('Album title is required');
  if (event_date && !isDate(event_date)) throw bad('Invalid date');
  const audience = parseAudience(req.body.audience, req.user, { allowStudents: false });
  res.json({ id: insert(db, 'gallery_albums', { title: String(title).trim(), description: description || null, event_date: event_date || null, audience: JSON.stringify(audience), created_by: req.user.id }) });
});
function managedAlbum(req, id) {
  const a = db.prepare('SELECT * FROM gallery_albums WHERE id=?').get(id);
  if (!a) throw notFound('Album');
  if (!canManage(a.audience, req.user)) throw new HttpError(403, 'You can change only albums for the classes you teach');
  return a;
}
communityRouter.put('/gallery/:id', allow('teacher'), (req, res) => {
  const a = managedAlbum(req, req.params.id);
  const data = {};
  if (req.body.title !== undefined) { if (!String(req.body.title).trim()) throw bad('Album title is required'); data.title = String(req.body.title).trim(); }
  if (req.body.description !== undefined) data.description = req.body.description || null;
  if (req.body.event_date !== undefined) { if (req.body.event_date && !isDate(req.body.event_date)) throw bad('Invalid date'); data.event_date = req.body.event_date || null; }
  if (req.body.audience !== undefined) data.audience = JSON.stringify(parseAudience(req.body.audience, req.user, { allowStudents: false }));
  update(db, 'gallery_albums', a.id, data);
  res.json({ ok: true });
});
communityRouter.delete('/gallery/:id', allow('teacher'), (req, res) => {
  const a = managedAlbum(req, req.params.id);
  db.prepare('DELETE FROM gallery_albums WHERE id=?').run(a.id);
  res.json({ ok: true });
});
communityRouter.post('/gallery/:id/photos', allow('teacher'), (req, res) => {
  const a = managedAlbum(req, req.params.id);
  const photos = (req.body.photos || []).filter(p => p && /^(\/uploads\/|https:\/\/)\S+$/.test(String(p.url || '')));
  if (!photos.length) throw bad('Add at least one photo');
  tx(() => photos.forEach(p => insert(db, 'gallery_photos', { album_id: a.id, url: p.url, caption: p.caption || null })));
  res.json({ added: photos.length });
});
communityRouter.delete('/gallery/photos/:pid', allow('teacher'), (req, res) => {
  const p = db.prepare('SELECT * FROM gallery_photos WHERE id=?').get(req.params.pid);
  if (!p) throw notFound('Photo');
  managedAlbum(req, p.album_id);
  db.prepare('DELETE FROM gallery_photos WHERE id=?').run(p.id);
  res.json({ ok: true });
});

// ---------------------------------------------------------------- School calendar (management edits, everyone views)
const CAL_TYPES = ['Holiday', 'Event', 'Exam', 'PTM', 'Vacation', 'Other'];
communityRouter.get('/calendar', (req, res) => {
  const from = isDate(req.query.from) ? req.query.from : `${today().slice(0, 4)}-01-01`;
  const to = isDate(req.query.to) ? req.query.to : `${today().slice(0, 4)}-12-31`;
  const entries = db.prepare('SELECT * FROM calendar_entries WHERE end_date >= ? AND start_date <= ? ORDER BY start_date').all(from, to)
    .filter(e => visible(req, e.audience))
    .map(e => ({ ...e, audience: JSON.parse(e.audience), audience_label: audienceLabel(e.audience), source: 'calendar', can_edit: req.user.role === 'admin' }));
  // also show school events and exam periods (read-only here)
  const s = isFamily(req.user) ? myStudent(req) : null;
  const events = db.prepare('SELECT * FROM events WHERE event_date BETWEEN ? AND ?').all(from, to)
    .filter(e => !s || ((!e.class || e.class === s.class) && (!e.section || e.section === s.section)))
    .map(e => ({ id: `ev${e.id}`, title: e.title, type: 'Event', start_date: e.event_date, end_date: e.event_date, description: [e.venue, e.description].filter(Boolean).join(' · '),
      audience_label: e.class ? `Class ${e.class}${e.section ? '-' + e.section : ''}` : 'Whole school', source: 'events', can_edit: false }));
  const exams = db.prepare('SELECT * FROM exam_types WHERE start_date IS NOT NULL AND COALESCE(end_date, start_date) >= ? AND start_date <= ?').all(from, to)
    .map(x => ({ id: `ex${x.id}`, title: x.name, type: 'Exam', start_date: x.start_date, end_date: x.end_date || x.start_date, description: 'Examination period',
      audience_label: 'Whole school', source: 'exams', can_edit: false }));
  res.json([...entries, ...events, ...exams].sort((a, b) => a.start_date.localeCompare(b.start_date)));
});
function calendarData(req, old = {}) {
  const d = { ...old, ...req.body };
  const title = String(d.title || '').trim();
  if (!title) throw bad('Title is required');
  if (!CAL_TYPES.includes(d.type)) throw bad('Choose a type');
  if (!isDate(d.start_date)) throw bad('Start date is required');
  const end = d.end_date || d.start_date;
  if (!isDate(end) || end < d.start_date) throw bad('End date cannot be before the start date');
  const audience = parseAudience(req.body.audience ?? old.audience ?? { type: 'school' }, req.user, { allowStudents: false });
  return { title, type: d.type, start_date: d.start_date, end_date: end, description: d.description || null, audience: JSON.stringify(audience) };
}
/** "Also a staff holiday": adds the dates (except Sundays) to payroll holidays so salaries treat them as non-working days. */
function addStaffHolidays(e) {
  for (let dt = new Date(`${e.start_date}T00:00:00Z`); dt <= new Date(`${e.end_date}T00:00:00Z`); dt.setUTCDate(dt.getUTCDate() + 1)) {
    if (dt.getUTCDay() !== 0) db.prepare('INSERT OR IGNORE INTO holidays(date, name) VALUES (?, ?)').run(dt.toISOString().slice(0, 10), e.title);
  }
}
communityRouter.post('/calendar', allow('admin'), (req, res) => {
  const d = calendarData(req);
  const id = tx(() => { const id = insert(db, 'calendar_entries', { ...d, created_by: req.user.id }); if (req.body.staff_holiday && d.type !== 'Exam') addStaffHolidays(d); return id; });
  res.json({ id });
});
communityRouter.put('/calendar/:id', allow('admin'), (req, res) => {
  const old = db.prepare('SELECT * FROM calendar_entries WHERE id=?').get(req.params.id);
  if (!old) throw notFound('Calendar entry');
  const d = calendarData(req, { ...old, audience: JSON.parse(old.audience) });
  tx(() => { update(db, 'calendar_entries', old.id, d); if (req.body.staff_holiday) addStaffHolidays(d); });
  res.json({ ok: true });
});
communityRouter.delete('/calendar/:id', allow('admin'), (req, res) => {
  db.prepare('DELETE FROM calendar_entries WHERE id=?').run(req.params.id);
  res.json({ ok: true });
});

// ---------------------------------------------------------------- SMS / WhatsApp
const SENDERS = ['admin', 'accountant', 'teacher'];
/** Indian mobile numbers to international format without '+' (e.g. 919812345678); null if not a valid number. */
export function normalisePhone(p) {
  let d = String(p || '').replace(/\D/g, '');
  if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  if (d.length === 10 && /^[6-9]/.test(d)) return `91${d}`;
  if (d.length === 12 && d.startsWith('91') && /^[6-9]/.test(d[2])) return d;
  return null;
}
const fill = (text, s) => text.replace(/\{(name|class|section|father_name|admission_no)\}/g, (_, k) => (k === 'name' ? s.name : k === 'class' ? `${s.class}-${s.section}` : s[k] || ''));
/** One recipient per phone number (siblings sharing a number get one message naming all of them). */
function recipients(audience, body = '') {
  const byPhone = new Map(), missing = [];
  for (const s of audienceStudents(audience)) {
    const phone = normalisePhone(s.mobile) || normalisePhone(s.father_mobile) || normalisePhone(s.mother_mobile);
    if (!phone) { missing.push({ id: s.id, name: s.name, class: s.class, section: s.section }); continue; }
    const r = byPhone.get(phone);
    if (r) { r.students.push(s); continue; }
    byPhone.set(phone, { phone, students: [s] });
  }
  return {
    list: [...byPhone.values()].map(r => {
      const s = r.students[0];
      const merged = r.students.length > 1 ? { ...s, name: r.students.map(x => x.name).join(' & '), section: s.section } : s;
      return { phone: r.phone, names: r.students.map(x => x.name), classes: [...new Set(r.students.map(x => `${x.class}-${x.section}`))], text: fill(body, merged) };
    }),
    missing,
  };
}
communityRouter.post('/messages/recipients', allow(...SENDERS), (req, res) => {
  const audience = parseAudience(req.body.audience, req.user);
  const r = recipients(audience, req.body.body || '');
  res.json({ audience_label: audienceLabel(audience), recipients: r.list, missing: r.missing });
});
communityRouter.post('/messages', allow(...SENDERS), (req, res) => {
  const { channel, body } = req.body;
  if (!['SMS', 'WhatsApp'].includes(channel)) throw bad('Choose SMS or WhatsApp');
  const text = String(body || '').trim();
  if (!text) throw bad('Write a message');
  if (text.length > 1000) throw bad('Message is too long (max 1000 characters)');
  const audience = parseAudience(req.body.audience, req.user);
  const r = recipients(audience, text);
  if (!r.list.length) throw bad('None of the selected students has a valid mobile number');
  const id = tx(() => {
    const id = insert(db, 'messages', { channel, body: text, audience: JSON.stringify(audience), audience_label: audienceLabel(audience), recipients: r.list.length, also_notice: req.body.also_notice ? 1 : 0, sent_by: req.user.id });
    if (req.body.also_notice) { // a copy in the app's Notices for the same students
      const notice = (extra) => insert(db, 'notices', { title: `Message from ${req.user.name}`, body: text, category: 'General', notice_date: today(), created_by: req.user.id, ...extra });
      if (audience.type === 'school') notice({});
      else if (audience.type === 'classes') audience.targets.forEach(t => notice({ class: t.class, section: t.section || null }));
      else audience.ids.forEach(sid => { const s = db.prepare('SELECT name FROM students WHERE id=?').get(sid); notice({ student_id: sid, body: fill(text, { ...db.prepare('SELECT * FROM students WHERE id=?').get(sid), name: s.name }) }); });
    }
    return id;
  });
  res.json({ id, recipients: r.list, missing: r.missing });
});
communityRouter.get('/messages', allow(...SENDERS), (req, res) => {
  const own = req.user.role === 'teacher';
  res.json(db.prepare(`SELECT m.*, u.name AS sent_by_name FROM messages m LEFT JOIN users u ON u.id=m.sent_by ${own ? 'WHERE m.sent_by=?' : ''} ORDER BY m.id DESC LIMIT 200`)
    .all(...(own ? [req.user.id] : [])).map(m => ({ ...m, audience: JSON.parse(m.audience) })));
});
communityRouter.get('/messages/:id/recipients', allow(...SENDERS), (req, res) => {
  const m = db.prepare('SELECT * FROM messages WHERE id=?').get(req.params.id);
  if (!m || (req.user.role === 'teacher' && m.sent_by !== req.user.id)) throw notFound('Message');
  res.json({ ...m, audience: JSON.parse(m.audience), recipients: recipients(JSON.parse(m.audience), m.body).list });
});
// students search for picking individual recipients / certificates (staff)
communityRouter.get('/students-lookup', allow(...STAFF), (req, res) => {
  const q = String(req.query.q || '').trim();
  if (q.length < 2) return res.json([]);
  const like = `%${q}%`;
  let rows = db.prepare(`SELECT id, name, admission_no, class, section, father_name, mobile FROM students
    WHERE active=1 AND (name LIKE ? OR admission_no LIKE ? OR father_name LIKE ?) ORDER BY name LIMIT 30`).all(like, like, like);
  if (req.user.role === 'teacher') rows = rows.filter(s => teacherCanSee({ type: 'students', ids: [s.id] }, req.user));
  res.json(rows);
});
