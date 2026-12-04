// Admission leads & enquiries (management and accountants) + the public enquiry form.
import { Router } from 'express';
import { db, tx } from '../db.js';
import { allow } from '../auth.js';
import { bad, notFound, pick, insert, update, today } from '../util.js';
import { normalisePhone } from './community.js';

export const leadsRouter = Router();
export const publicRouter = Router();
const ROLES = ['admin', 'accountant'];
export const LEAD_STATUSES = ['New', 'Contacted', 'Visit Scheduled', 'Visited', 'Form Issued', 'Admitted', 'Not Interested'];
export const LEAD_SOURCES = ['Walk-in', 'Phone Call', 'Website', 'Social Media', 'Newspaper', 'Hoarding / Banner', 'Referral', 'School Event', 'Other'];
const FIELDS = ['student_name', 'class_sought', 'dob', 'gender', 'parent_name', 'phone', 'alt_phone', 'email', 'address', 'previous_school', 'source', 'status', 'next_followup', 'assigned_to', 'notes'];
const isDate = (d) => !d || /^\d{4}-\d{2}-\d{2}$/.test(d);

function clean(body, partial = false) {
  const d = pick(body, FIELDS);
  for (const [k, v] of Object.entries(d)) if (typeof v === 'string') d[k] = v.trim().slice(0, 500) || null;
  if (!partial || d.student_name !== undefined) if (!d.student_name) throw bad("Student's name is required");
  if (!partial || d.phone !== undefined) { if (!normalisePhone(d.phone)) throw bad('Enter a valid 10-digit mobile number'); }
  if (d.status !== undefined && !LEAD_STATUSES.includes(d.status)) throw bad('Invalid status');
  if (d.source !== undefined && d.source !== null && !LEAD_SOURCES.includes(d.source)) throw bad('Invalid source');
  if (!isDate(d.dob) || !isDate(d.next_followup)) throw bad('Invalid date');
  if (d.assigned_to) { if (!db.prepare("SELECT 1 FROM users WHERE id=? AND role IN ('admin','accountant','teacher') AND active=1").get(d.assigned_to)) throw bad('Assign to a staff member'); }
  return d;
}

const LEAD_SQL = `SELECT l.*, u.name AS assigned_to_name, cb.name AS created_by_name,
  (SELECT COUNT(*) FROM lead_followups f WHERE f.lead_id=l.id) AS followups,
  (SELECT MAX(date) FROM lead_followups f WHERE f.lead_id=l.id) AS last_contact
  FROM leads l LEFT JOIN users u ON u.id=l.assigned_to LEFT JOIN users cb ON cb.id=l.created_by`;
leadsRouter.get('/leads', allow(...ROLES), (req, res) => {
  const { status, source, q, due, class: cls } = req.query;
  const where = ['1=1'], args = [];
  if (status === 'Open') where.push("l.status NOT IN ('Admitted','Not Interested')");
  else if (status) { where.push('l.status=?'); args.push(status); }
  if (source) { where.push('l.source=?'); args.push(source); }
  if (cls) { where.push('l.class_sought=?'); args.push(cls); }
  if (q) { where.push('(l.student_name LIKE ? OR l.parent_name LIKE ? OR l.phone LIKE ?)'); args.push(`%${q}%`, `%${q}%`, `%${q}%`); }
  if (due === 'today') { where.push("l.next_followup <= ? AND l.status NOT IN ('Admitted','Not Interested')"); args.push(today()); }
  res.json(db.prepare(`${LEAD_SQL} WHERE ${where.join(' AND ')} ORDER BY (l.next_followup IS NULL), l.next_followup, l.id DESC LIMIT 1000`).all(...args));
});
leadsRouter.get('/leads/stats', allow(...ROLES), (req, res) => {
  const t = today();
  const count = (sql, ...a) => db.prepare(sql).get(...a).c;
  const total = count('SELECT COUNT(*) c FROM leads');
  const admitted = count("SELECT COUNT(*) c FROM leads WHERE status='Admitted'");
  res.json({
    total, admitted, conversion: total ? Math.round(admitted / total * 1000) / 10 : 0,
    open: count("SELECT COUNT(*) c FROM leads WHERE status NOT IN ('Admitted','Not Interested')"),
    due_today: count("SELECT COUNT(*) c FROM leads WHERE next_followup = ? AND status NOT IN ('Admitted','Not Interested')", t),
    overdue: count("SELECT COUNT(*) c FROM leads WHERE next_followup < ? AND status NOT IN ('Admitted','Not Interested')", t),
    this_month: count('SELECT COUNT(*) c FROM leads WHERE substr(created_at,1,7)=?', t.slice(0, 7)),
    by_status: LEAD_STATUSES.map(s => ({ status: s, count: count('SELECT COUNT(*) c FROM leads WHERE status=?', s) })),
    by_source: db.prepare("SELECT source, COUNT(*) AS count, SUM(status='Admitted') AS admitted FROM leads GROUP BY source ORDER BY count DESC").all(),
    by_class: db.prepare("SELECT class_sought AS class, COUNT(*) AS count FROM leads WHERE class_sought IS NOT NULL GROUP BY class_sought ORDER BY count DESC").all(),
  });
});
leadsRouter.get('/leads/:id', allow(...ROLES), (req, res) => {
  const l = db.prepare(`${LEAD_SQL} WHERE l.id=?`).get(req.params.id);
  if (!l) throw notFound('Lead');
  res.json({ ...l, history: db.prepare('SELECT f.*, u.name AS by_name FROM lead_followups f LEFT JOIN users u ON u.id=f.by_user WHERE f.lead_id=? ORDER BY f.date DESC, f.id DESC').all(l.id) });
});
leadsRouter.post('/leads', allow(...ROLES), (req, res) => {
  const d = clean(req.body);
  const dup = db.prepare("SELECT id, student_name FROM leads WHERE phone=? AND student_name=? COLLATE NOCASE AND status NOT IN ('Admitted','Not Interested')").get(d.phone, d.student_name);
  if (dup && !req.body.force) throw bad(`An open enquiry for ${dup.student_name} with this phone number already exists (#${dup.id}).`);
  res.json({ id: insert(db, 'leads', { source: 'Walk-in', status: 'New', ...d, created_by: req.user.id }) });
});
leadsRouter.put('/leads/:id', allow(...ROLES), (req, res) => {
  const l = db.prepare('SELECT * FROM leads WHERE id=?').get(req.params.id);
  if (!l) throw notFound('Lead');
  update(db, 'leads', l.id, { ...clean(req.body, true), updated_at: new Date().toISOString().slice(0, 19).replace('T', ' ') });
  res.json({ ok: true });
});
leadsRouter.delete('/leads/:id', allow('admin'), (req, res) => {
  db.prepare('DELETE FROM leads WHERE id=?').run(req.params.id);
  res.json({ ok: true });
});
/** Log a follow-up (call, visit, WhatsApp…), optionally moving the lead to a new status and setting the next follow-up. */
leadsRouter.post('/leads/:id/followups', allow(...ROLES), (req, res) => {
  const l = db.prepare('SELECT * FROM leads WHERE id=?').get(req.params.id);
  if (!l) throw notFound('Lead');
  const { mode, note, status, next_followup, date } = req.body;
  if (!['Call', 'Visit', 'WhatsApp', 'SMS', 'Email', 'Other'].includes(mode)) throw bad('Choose how you followed up');
  if (status && !LEAD_STATUSES.includes(status)) throw bad('Invalid status');
  if (!isDate(next_followup) || !isDate(date)) throw bad('Invalid date');
  tx(() => {
    insert(db, 'lead_followups', { lead_id: l.id, date: date || today(), mode, note: (note || '').slice(0, 1000) || null, status_after: status || l.status, next_followup: next_followup || null, by_user: req.user.id });
    db.prepare("UPDATE leads SET status=?, next_followup=?, updated_at=datetime('now') WHERE id=?").run(status || (l.status === 'New' ? 'Contacted' : l.status), next_followup || null, l.id);
  });
  res.json({ ok: true });
});

// ---------- Public enquiry form (no login): parents enquire from the website ----------
const recent = new Map(); // ip -> [timestamps]
publicRouter.post('/public/enquiry', (req, res) => {
  const ip = String(req.headers['x-nf-client-connection-ip'] || req.headers['x-forwarded-for'] || req.ip || '').split(',')[0];
  const now = Date.now(), list = (recent.get(ip) || []).filter(t => now - t < 3600e3);
  if (list.length >= 5) throw bad('Too many enquiries from this connection. Please call the school office.');
  if (req.body.website) return res.json({ ok: true }); // honeypot field filled in by bots
  const d = clean({ ...pick(req.body, ['student_name', 'class_sought', 'dob', 'gender', 'parent_name', 'phone', 'email', 'address', 'previous_school', 'notes']) });
  insert(db, 'leads', { ...d, source: 'Website', status: 'New', next_followup: today() });
  recent.set(ip, [...list, now]);
  res.json({ ok: true });
});
publicRouter.get('/public/classes', (req, res) => res.json(db.prepare('SELECT name FROM classes ORDER BY sort_order, name').all().map(c => c.name)));
