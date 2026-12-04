// Admit cards, certificates and transfer certificates (TC).
import { Router } from 'express';
import { db, tx, getSettings } from '../db.js';
import { allow, isFamily, myStudent } from '../auth.js';
import { bad, notFound, insert, today, HttpError } from '../util.js';
import { requireClassTeacher, linkedTo } from '../scope.js';
import { invoicesFor, ledger, loadStructures, ayStart, ayMonths } from './fees.js';

export const documentsRouter = Router();
const forbid = (m) => new HttpError(403, m);
const blank = (v) => v == null || v === '';
const ayLabel = (y) => `${y}-${String((y + 1) % 100).padStart(2, '0')}`;

// ---------- words (for TC and certificates) ----------
const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
const words = (n) => n < 20 ? ONES[n] : n < 100 ? TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + ONES[n % 10] : '')
  : n < 1000 ? ONES[Math.floor(n / 100)] + ' Hundred' + (n % 100 ? ' ' + words(n % 100) : '') : words(Math.floor(n / 1000)) + ' Thousand' + (n % 1000 ? ' ' + words(n % 1000) : '');
const ORD = { One: 'First', Two: 'Second', Three: 'Third', Five: 'Fifth', Eight: 'Eighth', Nine: 'Ninth', Twelve: 'Twelfth' };
const ordinal = (n) => { const w = words(n).split(' '); const last = w.pop(); const o = ORD[last] || (last.endsWith('y') ? last.slice(0, -1) + 'ieth' : last + 'th'); return [...w, o].join(' '); };
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export function dateInWords(d) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d || '')) return '';
  const [y, m, day] = d.split('-').map(Number);
  return `${ordinal(day)} ${MONTHS[m - 1]} ${words(y)}`;
}
const classInWords = (c) => (/^\d+$/.test(String(c)) ? `${ordinal(Number(c))} (${c})` : String(c || ''));
const fmt = (d) => (d ? new Date(`${d}T00:00:00Z`).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' }) : '');

// ---------------------------------------------------------------- Admit cards (class teachers)
documentsRouter.get('/admit-cards', allow('teacher'), (req, res) => {
  const { exam_id, class: cls, section } = req.query;
  if (!exam_id || !cls || !section) throw bad('Choose exam, class and section');
  requireClassTeacher(req.user, cls, section);
  res.json(db.prepare(`SELECT s.id, s.name, s.admission_no, s.roll_no, s.father_name, a.issued_on, u.name AS issued_by_name
    FROM students s LEFT JOIN admit_cards a ON a.student_id=s.id AND a.exam_id=? LEFT JOIN users u ON u.id=a.issued_by
    WHERE s.class=? AND s.section=? AND s.active=1 ORDER BY CAST(s.roll_no AS INTEGER), s.name`).all(exam_id, cls, section));
});
function studentsOfSection(ids, cls, section) {
  const ok = new Set(db.prepare('SELECT id FROM students WHERE class=? AND section=? AND active=1').all(cls, section).map(r => r.id));
  const list = [...new Set((ids || []).map(Number))];
  if (!list.length) throw bad('Select at least one student');
  if (list.some(id => !ok.has(id))) throw bad(`Some selected students are not in ${cls}-${section}`);
  return list;
}
documentsRouter.post('/admit-cards/issue', allow('teacher'), (req, res) => {
  const { exam_id, class: cls, section, student_ids } = req.body;
  if (!db.prepare('SELECT 1 FROM exam_types WHERE id=?').get(exam_id)) throw bad('Choose an exam');
  requireClassTeacher(req.user, cls, section);
  const ids = studentsOfSection(student_ids, cls, section);
  let n = 0;
  tx(() => ids.forEach(id => { n += Number(db.prepare('INSERT OR IGNORE INTO admit_cards(exam_id, student_id, issued_by, issued_on) VALUES (?,?,?,?)').run(exam_id, id, req.user.id, today()).changes); }));
  res.json({ issued: n });
});
documentsRouter.post('/admit-cards/revoke', allow('teacher'), (req, res) => {
  const { exam_id, class: cls, section, student_ids } = req.body;
  requireClassTeacher(req.user, cls, section);
  const ids = studentsOfSection(student_ids, cls, section);
  tx(() => ids.forEach(id => db.prepare('DELETE FROM admit_cards WHERE exam_id=? AND student_id=?').run(exam_id, id)));
  res.json({ ok: true });
});
function admitCard(exam, s) {
  const papers = db.prepare(`SELECT subject, exam_date, start_time, end_time, room FROM datesheets
    WHERE exam_name=? AND class=? AND (section IS NULL OR section='' OR section=?) ORDER BY exam_date, start_time`).all(exam.name, s.class, s.section);
  const card = db.prepare('SELECT a.issued_on, u.name AS issued_by_name FROM admit_cards a LEFT JOIN users u ON u.id=a.issued_by WHERE a.exam_id=? AND a.student_id=?').get(exam.id, s.id);
  const ct = db.prepare('SELECT u.name FROM sections sc JOIN classes c ON c.id=sc.class_id LEFT JOIN users u ON u.id=sc.class_teacher_id WHERE c.name=? AND sc.name=?').get(s.class, s.section);
  return { exam, papers, issued_on: card?.issued_on, issued_by_name: card?.issued_by_name, class_teacher: ct?.name || '',
    student: { id: s.id, name: s.name, admission_no: s.admission_no, roll_no: s.roll_no, class: s.class, section: s.section, father_name: s.father_name, mother_name: s.mother_name, dob: s.dob, photo_url: s.photo_url } };
}
/** Printable cards for issued students (class teacher / admin). */
documentsRouter.get('/admit-cards/print', allow('teacher'), (req, res) => {
  const exam = db.prepare('SELECT * FROM exam_types WHERE id=?').get(req.query.exam_id);
  if (!exam) throw notFound('Exam');
  const ids = String(req.query.student_ids || '').split(',').map(Number).filter(Boolean);
  const out = [];
  for (const id of ids) {
    const s = db.prepare('SELECT * FROM students WHERE id=?').get(id);
    if (!s) continue;
    requireClassTeacher(req.user, s.class, s.section);
    if (!db.prepare('SELECT 1 FROM admit_cards WHERE exam_id=? AND student_id=?').get(exam.id, s.id)) throw bad(`Admit card of ${s.name} has not been issued`);
    out.push(admitCard(exam, s));
  }
  res.json(out);
});
documentsRouter.get('/admit-cards/my', allow('student', 'parent'), (req, res) => {
  const s = myStudent(req);
  const exams = db.prepare('SELECT e.* FROM admit_cards a JOIN exam_types e ON e.id=a.exam_id WHERE a.student_id=? ORDER BY e.sort_order DESC, e.start_date DESC').all(s.id);
  res.json(exams.map(e => admitCard(e, s)));
});

// ---------------------------------------------------------------- Certificates
export const CERT_TEMPLATES = {
  Bonafide: { title: 'Bonafide Certificate', layout: 'letter',
    body: 'This is to certify that {name}, {son_daughter} of {father_name}, is a bonafide student of {school_name}, studying in Class {class} (Admission No. {admission_no}) during the academic session {academic_year}. {his_her_cap} date of birth as per school records is {dob} ({dob_words}).\n\nThis certificate is issued on the request of the parent for the purpose of {purpose}.' },
  Character: { title: 'Character Certificate', layout: 'letter',
    body: 'This is to certify that {name}, {son_daughter} of {father_name}, was a student of this school in Class {class} (Admission No. {admission_no}). To the best of my knowledge, {he_she} bears a good moral character and {his_her} conduct in the school has been {conduct}.\n\nI wish {him_her} all success in life.' },
  Merit: { title: 'Certificate of Merit', layout: 'award',
    body: 'of Class {class}, for securing {position} in {event} held on {date}. We appreciate {his_her} hard work and dedication.' },
  Participation: { title: 'Certificate of Participation', layout: 'award',
    body: 'of Class {class}, for participating in {event} held on {date}. We appreciate {his_her} enthusiasm and wish {him_her} the very best.' },
  Sports: { title: 'Sports Certificate', layout: 'award',
    body: 'of Class {class}, for winning {position} in {event} held on {date}. Congratulations on this sporting achievement!' },
  Custom: { title: 'Certificate', layout: 'letter', body: '' },
};
const pron = (g) => (g === 'F' ? { he_she: 'she', his_her: 'her', him_her: 'her', son_daughter: 'daughter' } : g === 'M' ? { he_she: 'he', his_her: 'his', him_her: 'him', son_daughter: 'son' } : { he_she: 'they', his_her: 'their', him_her: 'them', son_daughter: 'child' });
function renderCert(text, s, extra = {}) {
  const set = getSettings();
  const p = pron(s.gender);
  const v = { name: s.name, father_name: s.father_name || '', mother_name: s.mother_name || '', class: `${s.class}-${s.section}`, section: s.section,
    admission_no: s.admission_no, dob: fmt(s.dob), dob_words: dateInWords(s.dob), academic_year: set.academic_year, school_name: set.school_name,
    event: extra.event || '', position: extra.position || '', date: extra.date ? fmt(extra.date) : fmt(today()), purpose: extra.purpose || 'official use',
    conduct: extra.conduct || 'good', ...p, his_her_cap: p.his_her[0].toUpperCase() + p.his_her.slice(1) };
  return text.replace(/\{(\w+)\}/g, (m, k) => (k in v ? v[k] : m));
}
const canCertify = (u, s) => u.role === 'admin' || (u.role === 'teacher' && linkedTo(u, s.class, s.section));
documentsRouter.get('/certificates/templates', allow('teacher'), (req, res) => res.json(CERT_TEMPLATES));
documentsRouter.post('/certificates/issue', allow('teacher'), (req, res) => {
  const { type, title, body, student_ids, extra = {} } = req.body;
  if (!CERT_TEMPLATES[type]) throw bad('Choose a certificate type');
  if (!String(title || '').trim() || !String(body || '').trim()) throw bad('Title and text are required');
  const ids = [...new Set((student_ids || []).map(Number))];
  if (!ids.length) throw bad('Select at least one student');
  const students = ids.map(id => db.prepare('SELECT * FROM students WHERE id=?').get(id));
  if (students.some(s => !s)) throw bad('A selected student was not found');
  for (const s of students) if (!canCertify(req.user, s)) throw forbid(`You can issue certificates only to students of the classes you teach (${s.name} is in ${s.class}-${s.section})`);
  const y = ayLabel(ayStart());
  const made = tx(() => students.map(s => {
    const id = insert(db, 'certificates', { type, title: String(title).trim(), body: renderCert(String(body), s, extra), student_id: s.id, issued_on: today(), issued_by: req.user.id });
    const n = db.prepare("SELECT COUNT(*) c FROM certificates WHERE cert_no LIKE ?").get(`CERT/${y}/%`).c + 1;
    const no = `CERT/${y}/${String(n).padStart(4, '0')}`;
    db.prepare('UPDATE certificates SET cert_no=? WHERE id=?').run(no, id);
    return { id, cert_no: no, student: s.name };
  }));
  res.json({ issued: made });
});
const CERT_SQL = `SELECT c.*, s.name AS student_name, s.admission_no, s.class, s.section, s.photo_url, u.name AS issued_by_name
  FROM certificates c JOIN students s ON s.id=c.student_id LEFT JOIN users u ON u.id=c.issued_by`;
const layoutOf = (c) => ({ ...c, layout: CERT_TEMPLATES[c.type]?.layout || 'letter' });
documentsRouter.get('/certificates', allow('teacher'), (req, res) => {
  const q = String(req.query.q || '').trim();
  const args = [], where = ['1=1'];
  if (q) { where.push('(s.name LIKE ? OR s.admission_no LIKE ? OR c.cert_no LIKE ?)'); args.push(`%${q}%`, `%${q}%`, `%${q}%`); }
  if (req.query.type) { where.push('c.type=?'); args.push(req.query.type); }
  let rows = db.prepare(`${CERT_SQL} WHERE ${where.join(' AND ')} ORDER BY c.id DESC LIMIT 500`).all(...args);
  if (req.user.role === 'teacher') rows = rows.filter(c => c.issued_by === req.user.id || linkedTo(req.user, c.class, c.section));
  res.json(rows.map(layoutOf));
});
documentsRouter.get('/certificates/my', allow('student', 'parent'), (req, res) => {
  res.json(db.prepare(`${CERT_SQL} WHERE c.student_id=? AND c.status='Issued' ORDER BY c.id DESC`).all(myStudent(req).id).map(layoutOf));
});
documentsRouter.get('/certificates/:id', (req, res) => {
  const c = db.prepare(`${CERT_SQL} WHERE c.id=?`).get(req.params.id);
  if (!c) throw notFound('Certificate');
  if (isFamily(req.user) ? c.student_id !== myStudent(req).id || c.status !== 'Issued' : !(req.user.role === 'admin' || (req.user.role === 'teacher' && (c.issued_by === req.user.id || linkedTo(req.user, c.class, c.section))))) throw notFound('Certificate');
  res.json(layoutOf(c));
});
documentsRouter.post('/certificates/:id/cancel', allow('teacher'), (req, res) => {
  const c = db.prepare('SELECT * FROM certificates WHERE id=?').get(req.params.id);
  if (!c) throw notFound('Certificate');
  if (req.user.role !== 'admin' && c.issued_by !== req.user.id) throw forbid('Only the teacher who issued it or an administrator can cancel a certificate');
  db.prepare("UPDATE certificates SET status='Cancelled' WHERE id=?").run(c.id);
  res.json({ ok: true });
});

// ---------------------------------------------------------------- Transfer certificates (management & accountants)
const TC_ROLES = ['admin', 'accountant'];
/** Everything a TC needs, filled in from the student record, attendance, results and fees. */
function tcPrefill(s) {
  const ay = ayStart();
  const months = ayMonths(ay);
  const from = `${months[0]}-01`, to = today();
  const att = db.prepare("SELECT SUM(status IN ('P','A','L')) w, SUM(status='P') p FROM attendance WHERE student_id=? AND date BETWEEN ? AND ?").get(s.id, from, to);
  const l = ledger(s, ay, invoicesFor([s.id]), loadStructures());
  let paidUpto = '';
  for (const m of l.months) { if (m.status === 'Paid' || m.status === 'No fee') paidUpto = m.period; else break; }
  const exam = db.prepare(`SELECT r.exam_name, SUM(r.marks_obtained) o, SUM(r.max_marks) m, MIN(r.marks_obtained * 100.0 / r.max_marks) worst
    FROM results r LEFT JOIN exam_types e ON e.name=r.exam_name WHERE r.student_id=? GROUP BY r.exam_name ORDER BY COALESCE(e.sort_order, 0) DESC LIMIT 1`).get(s.id);
  const subjects = db.prepare(`SELECT a.subject FROM subject_allotments a JOIN sections sc ON sc.id=a.section_id JOIN classes c ON c.id=sc.class_id
    WHERE c.name=? AND sc.name=? ORDER BY a.subject`).all(s.class, s.section).map(r => r.subject);
  const dues = Math.round((l.totals.due + l.totals.notBilledTillDate + l.totals.pastDues) * 100) / 100;
  const monthName = (p) => (p ? new Date(`${p}-01T00:00:00Z`).toLocaleDateString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' }) : 'Not paid this session');
  return {
    dues,
    data: {
      student_name: s.name, mother_name: s.mother_name || '', father_name: s.father_name || '', nationality: s.nationality || 'Indian',
      category: s.category || 'General', religion: s.religion || '', dob: s.dob || '', dob_words: dateInWords(s.dob),
      admission_no: s.admission_no, admission_date: s.admission_date || (s.created_at || '').slice(0, 10), admission_class: '',
      last_class: classInWords(s.class), section: s.section,
      last_exam: exam ? `${exam.exam_name}: ${Math.round(exam.o / exam.m * 1000) / 10}% (${exam.worst >= 33 ? 'Passed' : 'Not passed'})` : '',
      failed_in_same_class: 'No', subjects: subjects.join(', '),
      promotion: exam ? (exam.worst >= 33 ? 'Yes, to the next class' : 'No') : '',
      fees_paid_upto: monthName(paidUpto), fee_concession: Number(s.concession_pct) > 0 ? `Yes, ${s.concession_pct}%` : 'No',
      working_days: att.w || 0, days_present: att.p || 0, ncc_scout: 'No', games: '', conduct: 'Good',
      application_date: today(), issue_date: today(), reason: s.leaving_reason || "Parent's request", remarks: '',
    },
  };
}
documentsRouter.get('/tc/prefill/:student_id', allow(...TC_ROLES), (req, res) => {
  const s = db.prepare('SELECT * FROM students WHERE id=?').get(req.params.student_id);
  if (!s) throw notFound('Student');
  const existing = db.prepare("SELECT tc_no FROM transfer_certificates WHERE student_id=? AND status='Issued'").get(s.id);
  res.json({ student: s, ...tcPrefill(s), existing_tc: existing?.tc_no || null });
});
documentsRouter.post('/tc', allow(...TC_ROLES), (req, res) => {
  const s = db.prepare('SELECT * FROM students WHERE id=?').get(req.body.student_id);
  if (!s) throw notFound('Student');
  if (db.prepare("SELECT 1 FROM transfer_certificates WHERE student_id=? AND status='Issued'").get(s.id)) throw bad(`A TC has already been issued to ${s.name}. Cancel it first to issue a new one.`);
  const { dues } = tcPrefill(s);
  if (dues > 0.001 && !(req.body.allow_dues && req.user.role === 'admin')) {
    throw bad(`₹${dues} fees are due for ${s.name}. Collect the dues first${req.user.role === 'admin' ? ', or tick "Issue despite dues"' : ' (only an administrator can issue a TC with dues pending)'}.`);
  }
  const data = req.body.data || {};
  for (const k of ['student_name', 'father_name', 'dob', 'issue_date', 'reason']) if (blank(data[k])) throw bad(`${k.replace(/_/g, ' ')} is required`);
  const y = ayLabel(ayStart());
  const out = tx(() => {
    const id = insert(db, 'transfer_certificates', { student_id: s.id, data: JSON.stringify(data), issued_on: today(), issued_by: req.user.id });
    const n = db.prepare('SELECT COUNT(*) c FROM transfer_certificates WHERE tc_no LIKE ?').get(`TC/${y}/%`).c + 1;
    const tc_no = `TC/${y}/${String(n).padStart(4, '0')}`;
    db.prepare('UPDATE transfer_certificates SET tc_no=? WHERE id=?').run(tc_no, id);
    if (req.body.mark_left !== false) { // the student leaves: record it and disable the student/parent logins
      db.prepare('UPDATE students SET active=0, left_on=?, leaving_reason=? WHERE id=?').run(data.issue_date, data.reason, s.id);
      db.prepare('UPDATE users SET active=0 WHERE student_id=?').run(s.id);
    }
    return { id, tc_no };
  });
  res.json(out);
});
const TC_SQL = `SELECT t.*, s.name AS student_name, s.admission_no, s.class, s.section, s.photo_url, u.name AS issued_by_name
  FROM transfer_certificates t JOIN students s ON s.id=t.student_id LEFT JOIN users u ON u.id=t.issued_by`;
documentsRouter.get('/tc', allow(...TC_ROLES), (req, res) => {
  res.json(db.prepare(`${TC_SQL} ORDER BY t.id DESC LIMIT 500`).all().map(t => ({ ...t, data: JSON.parse(t.data) })));
});
documentsRouter.get('/tc/:id', allow(...TC_ROLES), (req, res) => {
  const t = db.prepare(`${TC_SQL} WHERE t.id=?`).get(req.params.id);
  if (!t) throw notFound('TC');
  res.json({ ...t, data: JSON.parse(t.data) });
});
documentsRouter.post('/tc/:id/cancel', allow('admin'), (req, res) => {
  const t = db.prepare('SELECT * FROM transfer_certificates WHERE id=?').get(req.params.id);
  if (!t) throw notFound('TC');
  tx(() => {
    db.prepare("UPDATE transfer_certificates SET status='Cancelled' WHERE id=?").run(t.id);
    if (req.body.reactivate) {
      db.prepare('UPDATE students SET active=1, left_on=NULL, leaving_reason=NULL WHERE id=?').run(t.student_id);
      db.prepare('UPDATE users SET active=1 WHERE student_id=?').run(t.student_id);
    }
  });
  res.json({ ok: true });
});
