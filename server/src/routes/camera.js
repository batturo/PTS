// Camera attendance: a face-recognition device at the school reports sightings, and the class teacher confirms them.
// Rules enforced here:
//  - A device sends only an admission number, a time and a confidence score. Any other field (such as an image) is refused.
//  - Sightings are accepted only for students whose parent has given consent. Without consent, the teacher marks by hand.
//  - Sightings never change attendance on their own, and "not seen" is never turned into "absent".
import { Router } from 'express';
import crypto from 'node:crypto';
import { db, tx, setting } from '../db.js';
import { allow } from '../auth.js';
import { HttpError, bad, notFound, insert, today } from '../util.js';
import { requireClassTeacher } from '../scope.js';

export const cameraDeviceRouter = Router(); // called by the device, which signs in with its own key
export const cameraRouter = Router();

export const CONSENT = ['Given', 'Declined', 'Withdrawn'];
const METHODS = ['Signed form', 'Email', 'In person'];
const KEEP_DAYS = 30;  // sightings are deleted after this many days; confirmed attendance stays
const MAX_EVENTS = 200;
const EVENT_FIELDS = ['event_id', 'admission_no', 'seen_at', 'confidence'];
const IST = 5.5 * 3600e3;

const hash = (key) => crypto.createHash('sha256').update(key).digest('hex');
const minConfidence = () => { const n = Number(setting('cam_min_confidence')); return n >= 0.5 && n <= 1 ? n : 0.9; };
const isDate = (d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d)) && new Date(d).toISOString().slice(0, 10) === d;
const clip = (v, n) => String(v ?? '').trim().slice(0, n) || null;
const attendanceDate = (d) => {
  if (!isDate(d)) throw bad('Choose a valid date');
  if (d > today()) throw bad('The date cannot be in the future');
  return d;
};

// The newest consent entry for a student is the one in force. Older entries are kept as the history.
const CONSENT_JOIN = 'LEFT JOIN cam_consents k ON k.id=(SELECT MAX(id) FROM cam_consents WHERE student_id=s.id)';
const hasConsent = (studentId) => db.prepare('SELECT status FROM cam_consents WHERE student_id=? ORDER BY id DESC LIMIT 1').get(studentId)?.status === 'Given';

const purgeOld = () => db.prepare('DELETE FROM cam_sightings WHERE date < ?').run(new Date(Date.now() + IST - KEEP_DAYS * 86400e3).toISOString().slice(0, 10));

// ------------------------------------------------------------------ device
cameraDeviceRouter.use((req, res, next) => {
  const d = db.prepare('SELECT * FROM cam_devices WHERE key_hash=? AND active=1 AND simulated=0').get(hash(String(req.get('X-Device-Key') || '')));
  if (!d) return res.status(401).json({ error: 'Unknown or disabled device key' });
  req.device = d;
  next();
});

/** Who the device may recognise. It must erase the face data of anyone who is no longer listed. */
cameraDeviceRouter.get('/roster', (req, res) => {
  res.json({ admission_nos: db.prepare(`SELECT s.admission_no FROM students s ${CONSENT_JOIN} WHERE s.active=1 AND k.status='Given' ORDER BY s.admission_no`).all().map(r => r.admission_no) });
});

/** Saves one sighting. Sending the same event_id again is harmless, so a device can safely retry. */
function ingest(device, e) {
  const reject = (reason) => ({ event_id: e?.event_id ?? null, result: 'rejected', reason });
  if (!e || typeof e !== 'object' || Array.isArray(e)) return reject('invalid event');
  if (Object.keys(e).some(k => !EVENT_FIELDS.includes(k))) return reject(`only these fields are accepted: ${EVENT_FIELDS.join(', ')}`);
  if (typeof e.event_id !== 'string' || !e.event_id || e.event_id.length > 100) return reject('event_id is required (text, up to 100 characters)');
  if (typeof e.confidence !== 'number' || !(e.confidence >= 0 && e.confidence <= 1)) return reject('confidence must be a number from 0 to 1');
  const at = typeof e.seen_at === 'string' && /T.*(Z|[+-]\d{2}:\d{2})$/.test(e.seen_at) ? Date.parse(e.seen_at) : NaN;
  if (Number.isNaN(at)) return reject('seen_at must be an ISO time with a time zone, e.g. 2026-07-01T07:52:10+05:30');
  if (!device.simulated && at > Date.now() + 5 * 60e3) return reject('seen_at is in the future: check the device clock');
  if (at < Date.now() - 7 * 86400e3) return reject('seen_at is more than 7 days old');
  const s = db.prepare('SELECT id FROM students WHERE admission_no=? AND active=1').get(String(e.admission_no ?? ''));
  if (!s) return reject('unknown student');
  if (!hasConsent(s.id)) return reject('no consent');
  const local = new Date(at + IST).toISOString();
  const r = db.prepare('INSERT OR IGNORE INTO cam_sightings(device_id, event_id, student_id, date, time, confidence) VALUES (?,?,?,?,?,?)')
    .run(device.id, e.event_id, s.id, local.slice(0, 10), local.slice(11, 16), e.confidence);
  return { event_id: e.event_id, result: Number(r.changes) ? 'accepted' : 'duplicate' };
}

cameraDeviceRouter.post('/events', (req, res) => {
  const events = req.body?.events;
  if (!Array.isArray(events)) throw bad('Send { "events": [...] }. An empty list works as a heartbeat.');
  if (events.length > MAX_EVENTS) throw bad(`Send at most ${MAX_EVENTS} events at a time`);
  const results = tx(() => {
    purgeOld();
    db.prepare("UPDATE cam_devices SET last_seen_at=datetime('now') WHERE id=?").run(req.device.id);
    return events.map(e => ingest(req.device, e));
  });
  const count = (k) => results.filter(r => r.result === k).length;
  res.json({ accepted: count('accepted'), duplicate: count('duplicate'), rejected: count('rejected'), results });
});

// ------------------------------------------------------------------ devices (administrator)
cameraRouter.get('/camera/devices', allow('admin'), (req, res) => {
  res.json({
    min_confidence: minConfidence(), keep_days: KEEP_DAYS,
    devices: db.prepare(`SELECT d.id, d.name, d.location, d.key_hint, d.active, d.simulated, d.last_seen_at,
      (SELECT COUNT(*) FROM cam_sightings WHERE device_id=d.id AND date=?) AS today FROM cam_devices d ORDER BY d.simulated, d.name`).all(today()),
  });
});
cameraRouter.post('/camera/devices', allow('admin'), (req, res) => {
  const name = clip(req.body.name, 80);
  if (!name) throw bad('Device name is required');
  const key = `ptscam_${crypto.randomBytes(32).toString('base64url')}`;
  const id = tx(() => {
    db.prepare('DELETE FROM cam_devices WHERE simulated=1').run(); // never mix simulated and real sightings
    return insert(db, 'cam_devices', { name, location: clip(req.body.location, 120), key_hash: hash(key), key_hint: key.slice(-4), created_by: req.user.id });
  });
  res.json({ id, key }); // the only time the key is shown; only its hash is stored
});
cameraRouter.put('/camera/devices/:id', allow('admin'), (req, res) => {
  if (!db.prepare('UPDATE cam_devices SET active=? WHERE id=? AND simulated=0').run(req.body.active ? 1 : 0, req.params.id).changes) throw notFound('Device');
  res.json({ ok: true });
});
cameraRouter.delete('/camera/devices/:id', allow('admin'), (req, res) => {
  if (!db.prepare('DELETE FROM cam_devices WHERE id=?').run(req.params.id).changes) throw notFound('Device');
  res.json({ ok: true });
});
cameraRouter.put('/camera/settings', allow('admin'), (req, res) => {
  const n = Number(req.body.min_confidence);
  if (!(n >= 0.5 && n <= 1)) throw bad('Minimum confidence must be between 50% and 100%');
  db.prepare("INSERT INTO settings(key, value) VALUES ('cam_min_confidence', ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(String(n));
  res.json({ min_confidence: n });
});

// ------------------------------------------------------------------ consent (class teacher, administrator)
cameraRouter.get('/camera/consents', allow('teacher'), (req, res) => {
  const { class: cls, section } = req.query;
  if (!cls || !section) throw bad('Choose class and section');
  requireClassTeacher(req.user, cls, section);
  res.json(db.prepare(`SELECT s.id AS student_id, s.name, s.roll_no, s.admission_no, s.father_name, s.mother_name,
      k.status, k.guardian_name, k.method, k.consent_date, k.recorded_at, u.name AS recorded_by
    FROM students s ${CONSENT_JOIN} LEFT JOIN users u ON u.id=k.recorded_by
    WHERE s.class=? AND s.section=? AND s.active=1 ORDER BY CAST(s.roll_no AS INTEGER), s.name`).all(cls, section));
});
cameraRouter.post('/camera/consents', allow('teacher'), (req, res) => {
  const s = db.prepare('SELECT id, class, section FROM students WHERE id=? AND active=1').get(Number(req.body.student_id));
  if (!s) throw notFound('Student');
  requireClassTeacher(req.user, s.class, s.section);
  const { status, method } = req.body;
  if (!CONSENT.includes(status)) throw bad('Choose the consent status');
  const guardian = clip(req.body.guardian_name, 100);
  if (!guardian) throw bad('Enter the name of the parent or guardian');
  if (!METHODS.includes(method)) throw bad('Choose how the parent answered');
  const consent_date = attendanceDate(req.body.consent_date);
  tx(() => {
    insert(db, 'cam_consents', { student_id: s.id, status, guardian_name: guardian, method, consent_date, recorded_by: req.user.id });
    if (status !== 'Given') db.prepare('DELETE FROM cam_sightings WHERE student_id=?').run(s.id);
  });
  res.json({ ok: true });
});

// ------------------------------------------------------------------ teacher review
/** Everyone in the section with what the camera saw. `suggestion` is only ever "P": a missing sighting proves nothing. */
function reviewRows(cls, section, date) {
  const min = minConfidence();
  const seen = {};
  db.prepare(`SELECT g.student_id, g.time, g.confidence, d.name AS device, d.simulated FROM cam_sightings g
    JOIN cam_devices d ON d.id=g.device_id JOIN students s ON s.id=g.student_id
    WHERE g.date=? AND s.class=? AND s.section=? ORDER BY g.time, g.id`).all(date, cls, section).forEach(g => (seen[g.student_id] ||= []).push(g));
  return db.prepare(`SELECT s.id AS student_id, s.name, s.roll_no, s.admission_no, a.status, a.source, k.status AS consent
    FROM students s LEFT JOIN attendance a ON a.student_id=s.id AND a.date=? ${CONSENT_JOIN}
    WHERE s.class=? AND s.section=? AND s.active=1 ORDER BY CAST(s.roll_no AS INTEGER), s.name`).all(date, cls, section).map(r => {
    if (r.consent !== 'Given') return { ...r, camera: 'no_consent', sighting: null, suggestion: null };
    const list = seen[r.student_id] || [];
    const sure = list.find(g => g.confidence >= min); // first reliable sighting = arrival
    const best = sure || list.slice().sort((a, b) => b.confidence - a.confidence)[0] || null;
    return { ...r, camera: sure ? 'seen' : best ? 'check' : 'not_seen', sighting: best, suggestion: sure ? 'P' : null };
  });
}
cameraRouter.get('/camera/review', allow('teacher'), (req, res) => {
  const { class: cls, section } = req.query;
  if (!cls || !section) throw bad('Choose class and section');
  requireClassTeacher(req.user, cls, section);
  purgeOld();
  const rows = reviewRows(cls, section, attendanceDate(req.query.date || today()));
  res.json({ rows, min_confidence: minConfidence(), simulated: rows.some(r => r.sighting?.simulated) });
});
cameraRouter.post('/camera/confirm', allow('teacher'), (req, res) => {
  const { class: cls, section, records } = req.body;
  if (!cls || !section || !Array.isArray(records)) throw bad('Class, section and records are required');
  requireClassTeacher(req.user, cls, section);
  const date = attendanceDate(req.body.date);
  const rows = Object.fromEntries(reviewRows(cls, section, date).map(r => [r.student_id, r]));
  const marked = records.filter(r => r?.status);
  for (const r of marked) {
    if (!rows[r.student_id]) throw bad('A student in the list is not in this class');
    if (!['P', 'A', 'L', 'H'].includes(r.status)) throw bad('Invalid attendance status');
  }
  const up = db.prepare(`INSERT INTO attendance(student_id, date, status, marked_by, source, arrival_time) VALUES (?,?,?,?,?,?)
    ON CONFLICT(student_id, date) DO UPDATE SET status=excluded.status, marked_by=excluded.marked_by, source=excluded.source, arrival_time=excluded.arrival_time`);
  tx(() => marked.forEach(({ student_id, status }) => {
    const r = rows[student_id];
    if (r.status === status && r.source?.endsWith('amera')) return; // already confirmed: keep the arrival time after old sightings are deleted
    const byCamera = status === 'P' && r.suggestion === 'P';
    up.run(r.student_id, date, status, req.user.id, byCamera ? (r.sighting.simulated ? 'Simulated camera' : 'Camera') : 'Manual', byCamera ? r.sighting.time : null);
  }));
  res.json({ ok: true, saved: marked.length, left: Object.keys(rows).length - new Set(marked.map(r => Number(r.student_id))).size });
});

// ------------------------------------------------------------------ simulation (demo without a camera)
cameraRouter.post('/camera/simulate', allow('admin'), (req, res) => {
  const { class: cls, section } = req.body;
  if (!cls || !section) throw bad('Choose class and section');
  if (db.prepare('SELECT 1 FROM cam_devices WHERE simulated=0').get()) throw new HttpError(409, 'Simulation is off because a real camera device has been added');
  const students = db.prepare(`SELECT s.id, s.admission_no FROM students s ${CONSENT_JOIN}
    WHERE s.class=? AND s.section=? AND s.active=1 AND k.status='Given' ORDER BY CAST(s.roll_no AS INTEGER), s.name`).all(cls, section);
  if (!students.length) throw bad('No student in this class has consent yet. Record consent first.');
  const date = today(), min = minConfidence();
  const results = tx(() => {
    let device = db.prepare('SELECT * FROM cam_devices WHERE simulated=1').get();
    if (!device) {
      const id = insert(db, 'cam_devices', { name: 'Simulated gate camera', key_hash: hash(crypto.randomBytes(32).toString('hex')), simulated: 1, created_by: req.user.id });
      device = db.prepare('SELECT * FROM cam_devices WHERE id=?').get(id);
    }
    db.prepare("UPDATE cam_devices SET last_seen_at=datetime('now') WHERE id=?").run(device.id);
    students.forEach(s => db.prepare('DELETE FROM cam_sightings WHERE device_id=? AND date=? AND student_id=?').run(device.id, date, s.id));
    // Every tenth student is a doubtful match and every tenth is missed, so the teacher sees each case.
    return students.map((s, i) => (i % 10 === 2 ? null : ingest(device, {
      event_id: crypto.randomUUID(), admission_no: s.admission_no,
      seen_at: `${date}T07:${String(40 + (i * 7) % 20).padStart(2, '0')}:00+05:30`,
      confidence: Math.round((i % 10 === 1 ? min - 0.15 : min + (1 - min) * 0.7) * 100) / 100,
    }))).filter(Boolean);
  });
  res.json({ sent: results.length, accepted: results.filter(r => r.result === 'accepted').length, missed: students.length - results.length });
});
