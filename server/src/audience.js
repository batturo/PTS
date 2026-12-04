// Who a gallery album, message or calendar entry is for:
//   { type: 'school' }                                       – everyone
//   { type: 'classes', targets: [{ class, section? }, ...] } – one or more classes / sections (a group of classes)
//   { type: 'students', ids: [studentId, ...] }              – individual students
import { db } from './db.js';
import { bad, HttpError } from './util.js';
import { linkedTo, requireSection } from './scope.js';

const blank = (v) => v == null || v === '';

/** Parses and checks an audience; teachers may only reach the sections they teach. */
export function parseAudience(raw, user, { allowStudents = true } = {}) {
  let a = raw;
  if (typeof a === 'string') { try { a = JSON.parse(a); } catch { throw bad('Invalid audience'); } }
  if (!a || !['school', 'classes', 'students'].includes(a.type)) throw bad('Choose who this is for');
  if (a.type === 'school') {
    if (user.role === 'teacher') throw new HttpError(403, 'Teachers can send only to the classes they teach. Choose classes or students.');
    return { type: 'school' };
  }
  if (a.type === 'classes') {
    const seen = new Set();
    const targets = (a.targets || []).map(t => ({ class: String(t.class || ''), section: blank(t.section) ? '' : String(t.section) }))
      .filter(t => t.class && !seen.has(`${t.class}|${t.section}`) && seen.add(`${t.class}|${t.section}`));
    if (!targets.length) throw bad('Choose at least one class');
    for (const t of targets) {
      requireSection(t.class, t.section);
      if (user.role === 'teacher' && !linkedTo(user, t.class, t.section)) throw new HttpError(403, `You do not teach ${t.class}${t.section ? '-' + t.section : ' (all sections)'}`);
    }
    return { type: 'classes', targets };
  }
  if (!allowStudents) throw bad('Choose the whole school or classes');
  const ids = [...new Set((a.ids || []).map(Number).filter(Boolean))];
  if (!ids.length) throw bad('Choose at least one student');
  for (const id of ids) {
    const s = db.prepare('SELECT class, section FROM students WHERE id=?').get(id);
    if (!s) throw bad('One of the selected students was not found');
    if (user.role === 'teacher' && !linkedTo(user, s.class, s.section)) throw new HttpError(403, `You do not teach ${s.class}-${s.section}`);
  }
  return { type: 'students', ids };
}

/** Active students the audience reaches. */
export function audienceStudents(a) {
  const all = db.prepare('SELECT * FROM students WHERE active=1 ORDER BY class, section, CAST(roll_no AS INTEGER), name').all();
  return all.filter(s => includes(a, s));
}

/** Does the audience include this student? */
export function includes(a, s) {
  if (typeof a === 'string') a = JSON.parse(a);
  if (!a || a.type === 'school') return true;
  if (a.type === 'classes') return a.targets.some(t => t.class === s.class && (!t.section || t.section === s.section));
  return a.ids.includes(s.id);
}

/** Can a teacher see/manage an item with this audience? (any of its classes or students in their sections) */
export function teacherCanSee(a, user) {
  if (typeof a === 'string') a = JSON.parse(a);
  if (user.role !== 'teacher' || !a || a.type === 'school') return true;
  if (a.type === 'classes') return a.targets.some(t => (t.section ? linkedTo(user, t.class, t.section) : linkedAny(user, t.class)));
  return a.ids.some(id => { const s = db.prepare('SELECT class, section FROM students WHERE id=?').get(id); return s && linkedTo(user, s.class, s.section); });
}
function linkedAny(user, cls) {
  return db.prepare('SELECT s.name FROM sections s JOIN classes c ON c.id=s.class_id WHERE c.name=?').all(cls).some(x => linkedTo(user, cls, x.name));
}
/** Can this user change/delete the item? Admin always; others only items they could create themselves. */
export function canManage(a, user) {
  if (user.role === 'admin') return true;
  try { parseAudience(a, user); return true; } catch { return false; }
}

export function audienceLabel(a) {
  if (typeof a === 'string') a = JSON.parse(a);
  if (!a || a.type === 'school') return 'Whole school';
  if (a.type === 'classes') return a.targets.map(t => `${t.class}${t.section ? '-' + t.section : ''}`).join(', ').replace(/^/, a.targets.length > 1 ? 'Classes ' : 'Class ');
  return `${a.ids.length} student${a.ids.length > 1 ? 's' : ''}`;
}
