// Career Counselling: the Career Counselling India course finder (qualifications → eligible courses → entrance exams,
// colleges, colleges near me) plus saved items, exploration progress, an informal interest questionnaire and
// administrator content management. Content lives in the cc_* tables (see schemaModules.js).
import { Router } from 'express';
import { db, tx, getSettings } from '../db.js';
import { HttpError, bad, notFound } from '../util.js';

export const careerRouter = Router();
export const careerPublicRouter = Router();

export const LEVELS = [
  { id: 'afterPhD', field: 'phd', title: 'After Doctorate' },
  { id: 'afterPG', field: 'pg', title: 'After Post Graduation' },
  { id: 'afterGrad', field: 'grad', title: 'After Graduation' },
  { id: 'after12', field: 'stream', title: 'After Class 12' },
  { id: 'after10', field: 'cls', title: 'After Class 10' },
];
const FIELDS = ['cls', 'stream', 'grad', 'pg', 'phd'];
const HAS = ['has10', 'has12', 'hasGrad', 'hasPG', 'hasPhD'];
const J = (s, d) => { try { return s == null ? d : JSON.parse(s); } catch { return d; } };
const clip = (v, n) => { const s = String(v ?? '').trim(); return s ? s.slice(0, n) : null; };
const idOk = (s) => typeof s === 'string' && /^[a-z0-9_]{2,40}$/.test(s);
const isUrl = (u) => !u || /^https:\/\/[^\s<>"]+$/i.test(u);

/** Everything the course finder needs, in the same shape as the reference project's data module. */
function careerData({ all = false } = {}) {
  const pub = (alias = '') => (all ? '1=1' : `${alias}published=1`);
  const qualifications = {};
  FIELDS.forEach(f => { qualifications[f] = []; });
  db.prepare('SELECT * FROM cc_qualifications ORDER BY field, sort_order, code').all()
    .forEach(q => qualifications[q.field].push({ id: q.code, label: q.label, ...(q.short ? { short: q.short } : {}) }));
  const categories = db.prepare(`SELECT * FROM cc_categories WHERE ${pub()} ORDER BY sort_order, name`).all();
  const examRows = db.prepare(`SELECT * FROM cc_exams WHERE ${pub()}`).all();
  const exams = Object.fromEntries(examRows.map(x => [x.id, { id: x.id, name: x.name, full: x.full_name, body: x.body, level: x.level, when: x.schedule, url: x.url, published: x.published }]));
  const ce = {};
  db.prepare('SELECT * FROM cc_course_exams ORDER BY sort_order').all().forEach(r => { if (exams[r.exam_id]) (ce[r.course_id] ||= []).push({ id: r.exam_id, note: r.note }); });
  const catIds = new Set(categories.map(c => c.id));
  const courses = db.prepare(`SELECT * FROM cc_courses WHERE ${pub()} ORDER BY sort_order, name`).all().map(c => ({
    id: c.id, name: c.name, dur: c.duration, levels: J(c.levels, []), rule: J(c.rule, []),
    category: c.category_id && catIds.has(c.category_id) ? c.category_id : null,
    about: c.about, elig: c.eligibility, careers: c.careers, schoolNote: c.school_note, collegeTags: J(c.college_tags, null),
    exams: ce[c.id] || [], published: c.published, sort: c.sort_order,
  }));
  const cities = Object.fromEntries(db.prepare('SELECT * FROM cc_cities').all().map(c => [c.key, c]));
  const ic = {};
  db.prepare('SELECT * FROM cc_institution_courses').all().forEach(r => (ic[r.institution_id] ||= []).push(r.course_id));
  const institutions = db.prepare(`SELECT * FROM cc_institutions WHERE ${pub()} ORDER BY name`).all()
    .filter(i => cities[i.city_key]).map(i => ({ id: i.id, name: i.name, city: i.city_key, type: i.type, courses: ic[i.id] || [], published: i.published }));
  const resources = db.prepare(`SELECT * FROM cc_resources WHERE ${pub()} ORDER BY sort_order, title`).all();
  const s = getSettings();
  return {
    qualifications, levels: LEVELS, categories, exams, courses, cities, institutions, resources,
    assessment: { enabled: s.cc_assessment_enabled === '1', title: s.cc_assessment_title },
  };
}

careerPublicRouter.get('/public/career/data', (req, res) => res.set('Cache-Control', 'public, max-age=300').json(careerData()));
careerRouter.get('/career/data', (req, res) => res.json(careerData()));

// ------------------------------------------------------------------ the signed-in user's own data
function myState(userId) {
  const p = db.prepare('SELECT * FROM cc_profiles WHERE user_id=?').get(userId);
  return {
    profile: { selection: J(p?.selection, {}), location: J(p?.location, null), radius: p?.radius ?? 250 },
    saved: db.prepare('SELECT kind, ref, created_at FROM cc_saved WHERE user_id=? ORDER BY created_at DESC').all(userId),
    viewed: db.prepare('SELECT course_id, views, last_at FROM cc_views WHERE user_id=? ORDER BY last_at DESC').all(userId),
    attempts: db.prepare('SELECT id, status, started_at, completed_at, result FROM cc_attempts WHERE user_id=? ORDER BY id DESC').all(userId)
      .map(a => ({ id: a.id, status: a.status, started_at: a.started_at, completed_at: a.completed_at, top: (J(a.result, null)?.ranked || []).slice(0, 3).map(r => r.name) })),
  };
}
careerRouter.get('/career/me', (req, res) => res.json(myState(req.user.id)));

function validSelection(sel) {
  const out = {};
  if (sel == null) return out;
  if (typeof sel !== 'object' || Array.isArray(sel)) throw bad('Invalid selection');
  for (const f of FIELDS) {
    const v = sel[f];
    if (v == null || v === '') continue;
    if (!db.prepare('SELECT 1 FROM cc_qualifications WHERE field=? AND code=?').get(f, String(v))) throw bad(`Unknown ${f} option`);
    out[f] = String(v);
  }
  return out;
}
careerRouter.put('/career/profile', (req, res) => {
  const b = req.body || {};
  const cur = db.prepare('SELECT * FROM cc_profiles WHERE user_id=?').get(req.user.id);
  const selection = b.selection !== undefined ? validSelection(b.selection) : J(cur?.selection, {});
  let location = cur ? J(cur.location, null) : null;
  if (b.location !== undefined) {
    if (b.location === null) location = null;
    else {
      const lat = Number(b.location.lat), lng = Number(b.location.lng);
      if (!(lat >= 6 && lat <= 37.5 && lng >= 68 && lng <= 98)) throw bad('Location must be inside India');
      location = { lat, lng, label: clip(b.location.label, 120) || 'Selected location', source: b.location.source === 'gps' ? 'gps' : 'city' };
    }
  }
  let radius = cur?.radius ?? 250;
  if (b.radius !== undefined) { radius = Number(b.radius); if (![25, 50, 100, 250, 500, 0].includes(radius)) throw bad('Invalid distance'); }
  db.prepare(`INSERT INTO cc_profiles(user_id, selection, location, radius, updated_at) VALUES (?,?,?,?,datetime('now'))
    ON CONFLICT(user_id) DO UPDATE SET selection=excluded.selection, location=excluded.location, radius=excluded.radius, updated_at=excluded.updated_at`)
    .run(req.user.id, JSON.stringify(selection), location ? JSON.stringify(location) : null, radius);
  res.json(myState(req.user.id).profile);
});

careerRouter.post('/career/views/:courseId', (req, res) => {
  if (!db.prepare('SELECT 1 FROM cc_courses WHERE id=? AND published=1').get(req.params.courseId)) throw notFound('Course');
  db.prepare(`INSERT INTO cc_views(user_id, course_id) VALUES (?,?)
    ON CONFLICT(user_id, course_id) DO UPDATE SET views=views+1, last_at=datetime('now')`).run(req.user.id, req.params.courseId);
  res.json({ ok: true });
});

const SAVED_KINDS = {
  course: (ref) => db.prepare('SELECT 1 FROM cc_courses WHERE id=? AND published=1').get(ref),
  institution: (ref) => db.prepare('SELECT 1 FROM cc_institutions WHERE id=? AND published=1').get(Number(ref)),
  resource: (ref) => db.prepare('SELECT 1 FROM cc_resources WHERE id=? AND published=1').get(Number(ref)),
};
careerRouter.post('/career/saved', (req, res) => {
  const { kind } = req.body || {}, ref = String(req.body?.ref ?? '');
  if (!SAVED_KINDS[kind]) throw bad('Unknown item type');
  if (!SAVED_KINDS[kind](ref)) throw notFound('Item');
  if (db.prepare('SELECT COUNT(*) c FROM cc_saved WHERE user_id=?').get(req.user.id).c >= 300) throw bad('You have saved the maximum number of items (300)');
  db.prepare('INSERT OR IGNORE INTO cc_saved(user_id, kind, ref) VALUES (?,?,?)').run(req.user.id, kind, ref);
  res.json(myState(req.user.id).saved);
});
careerRouter.delete('/career/saved', (req, res) => {
  const { kind } = req.body || {}, ref = String(req.body?.ref ?? '');
  db.prepare('DELETE FROM cc_saved WHERE user_id=? AND kind=? AND ref=?').run(req.user.id, kind, ref);
  res.json(myState(req.user.id).saved);
});

// ------------------------------------------------------------------ interest questionnaire
function questions({ all = false, withWeights = false } = {}) {
  const qs = db.prepare(`SELECT * FROM cc_questions ${all ? '' : 'WHERE published=1'} ORDER BY sort_order, id`).all();
  const opts = {};
  db.prepare('SELECT * FROM cc_options ORDER BY sort_order, id').all().forEach(o => (opts[o.question_id] ||= []).push(o));
  return qs.map(q => ({
    id: q.id, text: q.text, published: q.published, sort_order: q.sort_order,
    options: (opts[q.id] || []).map(o => ({ id: o.id, text: o.text, ...(withWeights ? { weights: J(o.weights, {}) } : {}) })),
  })).filter(q => all || q.options.length >= 2);
}
function attemptOf(req, id) {
  const a = db.prepare('SELECT * FROM cc_attempts WHERE id=? AND user_id=?').get(Number(id), req.user.id);
  if (!a) throw notFound('Questionnaire attempt');
  return a;
}
const responsesOf = (attemptId) => db.prepare('SELECT * FROM cc_responses WHERE attempt_id=?').all(attemptId);
const assessmentOn = () => { if (getSettings().cc_assessment_enabled !== '1') throw new HttpError(403, 'The questionnaire is switched off by the school'); };

careerRouter.get('/career/assessment', (req, res) => {
  const s = getSettings();
  const open = db.prepare("SELECT * FROM cc_attempts WHERE user_id=? AND status='in_progress' ORDER BY id DESC LIMIT 1").get(req.user.id);
  res.json({
    enabled: s.cc_assessment_enabled === '1', title: s.cc_assessment_title, intro: s.cc_assessment_intro,
    questions: questions(),
    attempt: open ? { id: open.id, current_index: open.current_index, started_at: open.started_at,
      answers: Object.fromEntries(responsesOf(open.id).map(r => [r.question_id, r.option_id])) } : null,
  });
});
careerRouter.post('/career/assessment/start', (req, res) => {
  assessmentOn();
  const open = db.prepare("SELECT * FROM cc_attempts WHERE user_id=? AND status='in_progress' ORDER BY id DESC LIMIT 1").get(req.user.id);
  if (open && !req.body?.restart) return res.json({ id: open.id, current_index: open.current_index, answers: Object.fromEntries(responsesOf(open.id).map(r => [r.question_id, r.option_id])) });
  const id = tx(() => {
    if (open) db.prepare('DELETE FROM cc_attempts WHERE id=?').run(open.id); // starting over discards the unfinished attempt
    return Number(db.prepare("INSERT INTO cc_attempts(user_id, updated_at) VALUES (?, datetime('now'))").run(req.user.id).lastInsertRowid);
  });
  res.json({ id, current_index: 0, answers: {} });
});
careerRouter.put('/career/assessment/:id/answer', (req, res) => {
  assessmentOn();
  const a = attemptOf(req, req.params.id);
  if (a.status !== 'in_progress') throw bad('This questionnaire has already been submitted');
  const q = db.prepare('SELECT * FROM cc_questions WHERE id=? AND published=1').get(Number(req.body?.question_id));
  if (!q) throw notFound('Question');
  const o = db.prepare('SELECT * FROM cc_options WHERE id=? AND question_id=?').get(Number(req.body?.option_id), q.id);
  if (!o) throw bad('Choose one of the answers');
  const idx = Math.max(0, Math.min(500, Number(req.body?.current_index) || 0));
  db.prepare(`INSERT INTO cc_responses(attempt_id, question_id, option_id, question_text, option_text, weights) VALUES (?,?,?,?,?,?)
    ON CONFLICT(attempt_id, question_id) DO UPDATE SET option_id=excluded.option_id, question_text=excluded.question_text, option_text=excluded.option_text,
    weights=excluded.weights, answered_at=datetime('now')`).run(a.id, q.id, o.id, q.text, o.text, o.weights);
  db.prepare("UPDATE cc_attempts SET current_index=?, updated_at=datetime('now') WHERE id=?").run(idx, a.id);
  res.json({ ok: true, answered: responsesOf(a.id).length });
});

/**
 * Scores = points per career area from the chosen answers, shown as a share of the most points that area could
 * have received from these questions. Every point is traced back to the answer that gave it, so the result can
 * explain itself.
 */
export function scoreAttempt(responses, qs, categories) {
  const catName = Object.fromEntries(categories.map(c => [c.id, c]));
  const got = {}, max = {}, reasons = {};
  for (const q of qs) {
    const best = {};
    q.options.forEach(o => Object.entries(o.weights || {}).forEach(([c, w]) => { best[c] = Math.max(best[c] || 0, Number(w) || 0); }));
    Object.entries(best).forEach(([c, w]) => { max[c] = (max[c] || 0) + w; });
  }
  for (const r of responses) {
    Object.entries(J(r.weights, {})).forEach(([c, w]) => {
      w = Number(w) || 0; if (w <= 0) return;
      got[c] = (got[c] || 0) + w;
      (reasons[c] ||= []).push({ question: r.question_text, answer: r.option_text, points: w });
    });
  }
  const ranked = Object.keys(got).filter(c => catName[c]).map(c => ({
    id: c, name: catName[c].name, icon: catName[c].icon, points: got[c], maxPoints: max[c] || got[c],
    pct: Math.round(got[c] / (max[c] || got[c]) * 100), reasons: reasons[c].sort((a, b) => b.points - a.points),
  })).sort((a, b) => b.points - a.points || b.pct - a.pct || a.name.localeCompare(b.name));
  return ranked;
}
careerRouter.post('/career/assessment/:id/submit', (req, res) => {
  assessmentOn();
  const a = attemptOf(req, req.params.id);
  if (a.status !== 'in_progress') throw bad('This questionnaire has already been submitted');
  const qs = questions({ withWeights: true });
  const responses = responsesOf(a.id).filter(r => qs.some(q => q.id === r.question_id));
  const missing = qs.filter(q => !responses.some(r => r.question_id === q.id));
  if (missing.length) throw bad(`Please answer all questions first (${missing.length} left)`);
  const categories = db.prepare('SELECT * FROM cc_categories WHERE published=1').all();
  const ranked = scoreAttempt(responses, qs, categories);
  const top = Math.max(1, Math.min(6, Number(getSettings().cc_assessment_top) || 3));
  const result = { ranked, top, questions: qs.length, note: 'Informal interest questionnaire; not a validated psychometric assessment.' };
  db.prepare("UPDATE cc_attempts SET status='completed', result=?, completed_at=datetime('now'), updated_at=datetime('now') WHERE id=?").run(JSON.stringify(result), a.id);
  res.json({ id: a.id, ...result });
});
careerRouter.get('/career/assessment/results/:id', (req, res) => {
  const a = attemptOf(req, req.params.id);
  if (a.status !== 'completed') throw bad('This questionnaire has not been submitted yet');
  res.json({ id: a.id, completed_at: a.completed_at, ...J(a.result, {}), answers: responsesOf(a.id).map(r => ({ question: r.question_text, answer: r.option_text })) });
});
careerRouter.delete('/career/assessment/results/:id', (req, res) => {
  const a = attemptOf(req, req.params.id);
  db.prepare('DELETE FROM cc_attempts WHERE id=?').run(a.id);
  res.json({ ok: true });
});

// ------------------------------------------------------------------ administration
const admin = (req, res, next) => { if (req.user.role !== 'admin') throw new HttpError(403, 'Only the school administrator can manage Career Counselling content'); next(); };
const audit = (req, entity, ref, action) => db.prepare('INSERT INTO cc_audit(entity, ref, action, user_id, user_name) VALUES (?,?,?,?,?)').run(entity, String(ref ?? ''), action, req.user.id, req.user.name);
const pubFlag = (v, d = 1) => (v === undefined ? d : v ? 1 : 0);
const codeExists = (f, c) => db.prepare('SELECT 1 FROM cc_qualifications WHERE field=? AND code=?').get(f, c);

careerRouter.get('/career/admin/data', admin, (req, res) => {
  const d = careerData({ all: true });
  res.json({ ...d, questions: questions({ all: true, withWeights: true }), settings: Object.fromEntries(Object.entries(getSettings()).filter(([k]) => k.startsWith('cc_'))) });
});

function validRule(rule) {
  if (!Array.isArray(rule) || !rule.length || rule.length > 10) throw bad('Eligibility needs at least one rule');
  return rule.map(alt => {
    if (!alt || typeof alt !== 'object' || Array.isArray(alt)) throw bad('Invalid eligibility rule');
    const o = {};
    for (const [k, v] of Object.entries(alt)) {
      if (k === 'has') { if (!HAS.includes(v)) throw bad('Invalid "has completed" condition'); o.has = v; }
      else if (FIELDS.includes(k)) {
        if (!Array.isArray(v) || !v.length) continue;
        v.forEach(c => { if (!codeExists(k, c)) throw bad(`Unknown ${k} option ${c}`); });
        o[k] = [...new Set(v.map(String))];
      } else throw bad(`Unknown eligibility field ${k}`);
    }
    if (!Object.keys(o).length) throw bad('Every eligibility rule needs at least one condition');
    return o;
  });
}
function courseBody(b, existing) {
  const name = clip(b.name, 150); if (!name) throw bad('Course name is required');
  const levels = Array.isArray(b.levels) ? b.levels.filter(l => LEVELS.some(x => x.id === l)) : [];
  if (!levels.length) throw bad('Choose at least one level of study');
  const category = b.category || null;
  if (category && !db.prepare('SELECT 1 FROM cc_categories WHERE id=?').get(category)) throw bad('Unknown career area');
  const tags = Array.isArray(b.collegeTags) && b.collegeTags.length ? b.collegeTags.filter(idOk).slice(0, 20) : null;
  return {
    name, duration: clip(b.dur, 40), levels: JSON.stringify(levels), rule: JSON.stringify(validRule(b.rule)), category_id: category,
    about: clip(b.about, 2000), eligibility: clip(b.elig, 2000), careers: clip(b.careers, 1000), school_note: clip(b.schoolNote, 1000),
    college_tags: tags ? JSON.stringify(tags) : null, published: pubFlag(b.published, existing?.published ?? 1),
    sort_order: Number.isFinite(Number(b.sort)) ? Number(b.sort) : (existing?.sort_order ?? 999),
  };
}
function setCourseExams(courseId, exams) {
  if (!Array.isArray(exams)) return;
  db.prepare('DELETE FROM cc_course_exams WHERE course_id=?').run(courseId);
  exams.forEach((e, i) => {
    if (!db.prepare('SELECT 1 FROM cc_exams WHERE id=?').get(e.id)) throw bad(`Unknown exam ${e.id}`);
    db.prepare('INSERT OR IGNORE INTO cc_course_exams(course_id, exam_id, note, sort_order) VALUES (?,?,?,?)').run(courseId, e.id, clip(e.note, 300), i + 1);
  });
}
careerRouter.post('/career/admin/courses', admin, (req, res) => {
  const id = String(req.body?.id || '').trim();
  if (!idOk(id)) throw bad('Course code must be 2–40 lowercase letters, digits or _');
  if (db.prepare('SELECT 1 FROM cc_courses WHERE id=?').get(id)) throw bad('A course with this code already exists');
  const d = courseBody(req.body || {});
  tx(() => {
    db.prepare(`INSERT INTO cc_courses(id, ${Object.keys(d).join(',')}, updated_by, updated_at) VALUES (?, ${Object.keys(d).map(() => '?').join(',')}, ?, datetime('now'))`).run(id, ...Object.values(d), req.user.id);
    setCourseExams(id, req.body.exams || []);
    audit(req, 'course', id, 'created');
  });
  res.json({ id });
});
careerRouter.put('/career/admin/courses/:id', admin, (req, res) => {
  const c = db.prepare('SELECT * FROM cc_courses WHERE id=?').get(req.params.id);
  if (!c) throw notFound('Course');
  const b = req.body || {};
  if (Object.keys(b).length === 1 && b.published !== undefined) { // publish / unpublish only
    db.prepare("UPDATE cc_courses SET published=?, updated_by=?, updated_at=datetime('now') WHERE id=?").run(b.published ? 1 : 0, req.user.id, c.id);
    audit(req, 'course', c.id, b.published ? 'published' : 'unpublished');
    return res.json({ ok: true });
  }
  const d = courseBody(b, c);
  tx(() => {
    db.prepare(`UPDATE cc_courses SET ${Object.keys(d).map(k => `${k}=?`).join(',')}, updated_by=?, updated_at=datetime('now') WHERE id=?`).run(...Object.values(d), req.user.id, c.id);
    setCourseExams(c.id, b.exams);
    audit(req, 'course', c.id, 'updated');
  });
  res.json({ ok: true });
});
careerRouter.delete('/career/admin/courses/:id', admin, (req, res) => {
  const c = db.prepare('SELECT * FROM cc_courses WHERE id=?').get(req.params.id);
  if (!c) throw notFound('Course');
  if (c.published) throw bad('Unpublish the course before deleting it');
  tx(() => {
    db.prepare('DELETE FROM cc_courses WHERE id=?').run(c.id);
    db.prepare("DELETE FROM cc_saved WHERE kind='course' AND ref=?").run(c.id);
    audit(req, 'course', c.id, 'deleted');
  });
  res.json({ ok: true });
});

// Generic small tables -----------------------------------------------------------------
careerRouter.post('/career/admin/categories', admin, (req, res) => {
  const b = req.body || {}, id = String(b.id || '').trim();
  if (!idOk(id)) throw bad('Area code must be 2–40 lowercase letters, digits or _');
  if (db.prepare('SELECT 1 FROM cc_categories WHERE id=?').get(id)) throw bad('This code is already used');
  const name = clip(b.name, 80); if (!name) throw bad('Name is required');
  db.prepare('INSERT INTO cc_categories(id, name, icon, description, sort_order, published) VALUES (?,?,?,?,?,?)').run(id, name, clip(b.icon, 8), clip(b.description, 500), Number(b.sort_order) || 99, pubFlag(b.published));
  audit(req, 'category', id, 'created');
  res.json({ id });
});
careerRouter.put('/career/admin/categories/:id', admin, (req, res) => {
  const c = db.prepare('SELECT * FROM cc_categories WHERE id=?').get(req.params.id); if (!c) throw notFound('Career area');
  const b = req.body || {};
  const name = b.name !== undefined ? clip(b.name, 80) : c.name; if (!name) throw bad('Name is required');
  db.prepare('UPDATE cc_categories SET name=?, icon=?, description=?, sort_order=?, published=? WHERE id=?')
    .run(name, b.icon !== undefined ? clip(b.icon, 8) : c.icon, b.description !== undefined ? clip(b.description, 500) : c.description,
      b.sort_order !== undefined ? Number(b.sort_order) || 0 : c.sort_order, pubFlag(b.published, c.published), c.id);
  audit(req, 'category', c.id, 'updated');
  res.json({ ok: true });
});
careerRouter.delete('/career/admin/categories/:id', admin, (req, res) => {
  const c = db.prepare('SELECT * FROM cc_categories WHERE id=?').get(req.params.id); if (!c) throw notFound('Career area');
  if (db.prepare('SELECT 1 FROM cc_courses WHERE category_id=?').get(c.id)) throw bad('Move this area\'s courses to another area first');
  db.prepare('DELETE FROM cc_categories WHERE id=?').run(c.id);
  audit(req, 'category', c.id, 'deleted');
  res.json({ ok: true });
});

function examBody(b, e) {
  const name = clip(b.name, 80); if (!name) throw bad('Exam name is required');
  const url = clip(b.url, 300); if (!isUrl(url)) throw bad('The official website must start with https://');
  return { name, full_name: clip(b.full, 300), body: clip(b.body, 200), level: ['National', 'State', 'University', 'Institute'].includes(b.level) ? b.level : (e?.level || 'National'),
    schedule: clip(b.when, 150), url, published: pubFlag(b.published, e?.published ?? 1) };
}
careerRouter.post('/career/admin/exams', admin, (req, res) => {
  const id = String(req.body?.id || '').trim();
  if (!idOk(id)) throw bad('Exam code must be 2–40 lowercase letters, digits or _');
  if (db.prepare('SELECT 1 FROM cc_exams WHERE id=?').get(id)) throw bad('This code is already used');
  const d = examBody(req.body || {});
  db.prepare(`INSERT INTO cc_exams(id, ${Object.keys(d).join(',')}) VALUES (?, ${Object.keys(d).map(() => '?').join(',')})`).run(id, ...Object.values(d));
  audit(req, 'exam', id, 'created');
  res.json({ id });
});
careerRouter.put('/career/admin/exams/:id', admin, (req, res) => {
  const e = db.prepare('SELECT * FROM cc_exams WHERE id=?').get(req.params.id); if (!e) throw notFound('Exam');
  const d = examBody({ ...{ name: e.name, full: e.full_name, body: e.body, level: e.level, when: e.schedule, url: e.url, published: e.published }, ...req.body }, e);
  db.prepare(`UPDATE cc_exams SET ${Object.keys(d).map(k => `${k}=?`).join(',')} WHERE id=?`).run(...Object.values(d), e.id);
  audit(req, 'exam', e.id, 'updated');
  res.json({ ok: true });
});
careerRouter.delete('/career/admin/exams/:id', admin, (req, res) => {
  const e = db.prepare('SELECT * FROM cc_exams WHERE id=?').get(req.params.id); if (!e) throw notFound('Exam');
  db.prepare('DELETE FROM cc_exams WHERE id=?').run(e.id);
  audit(req, 'exam', e.id, 'deleted');
  res.json({ ok: true });
});

function instBody(b, i) {
  const name = clip(b.name, 200); if (!name) throw bad('Institution name is required');
  if (!db.prepare('SELECT 1 FROM cc_cities WHERE key=?').get(b.city)) throw bad('Choose a city (add it first if it is not listed)');
  const type = clip(b.type, 60) || 'Govt';
  return { name, city_key: b.city, type, published: pubFlag(b.published, i?.published ?? 1) };
}
function setInstCourses(id, courses) {
  if (!Array.isArray(courses)) return;
  db.prepare('DELETE FROM cc_institution_courses WHERE institution_id=?').run(id);
  courses.filter(idOk).forEach(c => db.prepare('INSERT OR IGNORE INTO cc_institution_courses(institution_id, course_id) VALUES (?,?)').run(id, c));
}
careerRouter.post('/career/admin/institutions', admin, (req, res) => {
  const d = instBody(req.body || {});
  if (db.prepare('SELECT 1 FROM cc_institutions WHERE name=?').get(d.name)) throw bad('An institution with this name already exists');
  const id = tx(() => {
    const nid = Number(db.prepare('INSERT INTO cc_institutions(name, city_key, type, published) VALUES (?,?,?,?)').run(d.name, d.city_key, d.type, d.published).lastInsertRowid);
    setInstCourses(nid, req.body.courses || []);
    audit(req, 'institution', nid, 'created');
    return nid;
  });
  res.json({ id });
});
careerRouter.put('/career/admin/institutions/:id', admin, (req, res) => {
  const i = db.prepare('SELECT * FROM cc_institutions WHERE id=?').get(Number(req.params.id)); if (!i) throw notFound('Institution');
  const d = instBody({ name: i.name, city: i.city_key, type: i.type, published: i.published, ...req.body }, i);
  if (db.prepare('SELECT 1 FROM cc_institutions WHERE name=? AND id<>?').get(d.name, i.id)) throw bad('An institution with this name already exists');
  tx(() => {
    db.prepare('UPDATE cc_institutions SET name=?, city_key=?, type=?, published=? WHERE id=?').run(d.name, d.city_key, d.type, d.published, i.id);
    setInstCourses(i.id, req.body.courses);
    audit(req, 'institution', i.id, 'updated');
  });
  res.json({ ok: true });
});
careerRouter.delete('/career/admin/institutions/:id', admin, (req, res) => {
  const i = db.prepare('SELECT * FROM cc_institutions WHERE id=?').get(Number(req.params.id)); if (!i) throw notFound('Institution');
  tx(() => {
    db.prepare('DELETE FROM cc_institutions WHERE id=?').run(i.id);
    db.prepare("DELETE FROM cc_saved WHERE kind='institution' AND ref=?").run(String(i.id));
    audit(req, 'institution', i.id, 'deleted');
  });
  res.json({ ok: true });
});
careerRouter.post('/career/admin/cities', admin, (req, res) => {
  const b = req.body || {}, name = clip(b.name, 80), state = clip(b.state, 60), lat = Number(b.lat), lng = Number(b.lng);
  if (!name || !state) throw bad('City and state are required');
  if (!(lat >= 6 && lat <= 37.5 && lng >= 68 && lng <= 98)) throw bad('Latitude/longitude must be inside India');
  const key = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
  if (!key) throw bad('Invalid city name');
  if (db.prepare('SELECT 1 FROM cc_cities WHERE key=?').get(key)) throw bad('This city is already listed');
  db.prepare('INSERT INTO cc_cities(key, name, state, lat, lng) VALUES (?,?,?,?,?)').run(key, name, state, lat, lng);
  audit(req, 'city', key, 'created');
  res.json({ key });
});

function resBody(b, r) {
  const title = clip(b.title, 150); if (!title) throw bad('Title is required');
  const url = clip(b.url, 300); if (!isUrl(url)) throw bad('Links must start with https://');
  const cat = b.category_id || null;
  if (cat && !db.prepare('SELECT 1 FROM cc_categories WHERE id=?').get(cat)) throw bad('Unknown career area');
  return { title, url, description: clip(b.description, 1000), kind: clip(b.kind, 60), category_id: cat, published: pubFlag(b.published, r?.published ?? 1),
    sort_order: b.sort_order !== undefined ? Number(b.sort_order) || 0 : (r?.sort_order ?? 99) };
}
careerRouter.post('/career/admin/resources', admin, (req, res) => {
  const d = resBody(req.body || {});
  const id = Number(db.prepare(`INSERT INTO cc_resources(${Object.keys(d).join(',')}, created_by) VALUES (${Object.keys(d).map(() => '?').join(',')}, ?)`).run(...Object.values(d), req.user.id).lastInsertRowid);
  audit(req, 'resource', id, 'created');
  res.json({ id });
});
careerRouter.put('/career/admin/resources/:id', admin, (req, res) => {
  const r = db.prepare('SELECT * FROM cc_resources WHERE id=?').get(Number(req.params.id)); if (!r) throw notFound('Resource');
  const d = resBody({ ...r, ...req.body }, r);
  db.prepare(`UPDATE cc_resources SET ${Object.keys(d).map(k => `${k}=?`).join(',')} WHERE id=?`).run(...Object.values(d), r.id);
  audit(req, 'resource', r.id, 'updated');
  res.json({ ok: true });
});
careerRouter.delete('/career/admin/resources/:id', admin, (req, res) => {
  const r = db.prepare('SELECT * FROM cc_resources WHERE id=?').get(Number(req.params.id)); if (!r) throw notFound('Resource');
  tx(() => {
    db.prepare('DELETE FROM cc_resources WHERE id=?').run(r.id);
    db.prepare("DELETE FROM cc_saved WHERE kind='resource' AND ref=?").run(String(r.id));
    audit(req, 'resource', r.id, 'deleted');
  });
  res.json({ ok: true });
});

function questionBody(b) {
  const text = clip(b.text, 300); if (!text) throw bad('Question text is required');
  const options = Array.isArray(b.options) ? b.options : [];
  const clean = options.map(o => {
    const t = clip(o.text, 200); if (!t) return null;
    const w = {};
    Object.entries(o.weights || {}).forEach(([c, v]) => {
      const n = Math.round(Number(v));
      if (!n) return;
      if (!db.prepare('SELECT 1 FROM cc_categories WHERE id=?').get(c)) throw bad(`Unknown career area ${c}`);
      if (n < 0 || n > 5) throw bad('Points must be between 0 and 5');
      w[c] = n;
    });
    return { text: t, weights: w };
  }).filter(Boolean);
  if (clean.length < 2) throw bad('A question needs at least two answers');
  if (clean.length > 8) throw bad('A question can have at most eight answers');
  return { text, options: clean, published: pubFlag(b.published), sort_order: Number(b.sort_order) || 0 };
}
careerRouter.post('/career/admin/questions', admin, (req, res) => {
  const d = questionBody(req.body || {});
  const id = tx(() => {
    const sort = d.sort_order || db.prepare('SELECT COALESCE(MAX(sort_order),0)+1 n FROM cc_questions').get().n;
    const qid = Number(db.prepare('INSERT INTO cc_questions(text, sort_order, published) VALUES (?,?,?)').run(d.text, sort, d.published).lastInsertRowid);
    d.options.forEach((o, i) => db.prepare('INSERT INTO cc_options(question_id, text, weights, sort_order) VALUES (?,?,?,?)').run(qid, o.text, JSON.stringify(o.weights), i + 1));
    audit(req, 'question', qid, 'created');
    return qid;
  });
  res.json({ id });
});
careerRouter.put('/career/admin/questions/:id', admin, (req, res) => {
  const q = db.prepare('SELECT * FROM cc_questions WHERE id=?').get(Number(req.params.id)); if (!q) throw notFound('Question');
  const b = req.body || {};
  if (Object.keys(b).length === 1 && b.published !== undefined) {
    db.prepare('UPDATE cc_questions SET published=? WHERE id=?').run(b.published ? 1 : 0, q.id);
    audit(req, 'question', q.id, b.published ? 'published' : 'unpublished');
    return res.json({ ok: true });
  }
  const d = questionBody({ sort_order: q.sort_order, ...b });
  tx(() => {
    db.prepare('UPDATE cc_questions SET text=?, sort_order=?, published=? WHERE id=?').run(d.text, d.sort_order, d.published, q.id);
    // Answers already given keep their copied text and points, so replacing the options never changes old results.
    db.prepare('DELETE FROM cc_options WHERE question_id=?').run(q.id);
    d.options.forEach((o, i) => db.prepare('INSERT INTO cc_options(question_id, text, weights, sort_order) VALUES (?,?,?,?)').run(q.id, o.text, JSON.stringify(o.weights), i + 1));
    // Unfinished attempts that picked a removed option must answer this question again.
    db.prepare(`DELETE FROM cc_responses WHERE question_id=? AND option_id NOT IN (SELECT id FROM cc_options WHERE question_id=?)
      AND attempt_id IN (SELECT id FROM cc_attempts WHERE status='in_progress')`).run(q.id, q.id);
    audit(req, 'question', q.id, 'updated');
  });
  res.json({ ok: true });
});
careerRouter.delete('/career/admin/questions/:id', admin, (req, res) => {
  const q = db.prepare('SELECT * FROM cc_questions WHERE id=?').get(Number(req.params.id)); if (!q) throw notFound('Question');
  db.prepare('DELETE FROM cc_questions WHERE id=?').run(q.id);
  audit(req, 'question', q.id, 'deleted');
  res.json({ ok: true });
});
careerRouter.put('/career/admin/qualifications/:field/:code', admin, (req, res) => {
  const q = db.prepare('SELECT * FROM cc_qualifications WHERE field=? AND code=?').get(req.params.field, req.params.code); if (!q) throw notFound('Qualification');
  const label = clip(req.body?.label, 120); if (!label) throw bad('Label is required');
  db.prepare('UPDATE cc_qualifications SET label=?, short=? WHERE field=? AND code=?').run(label, clip(req.body?.short, 40), q.field, q.code);
  audit(req, 'qualification', `${q.field}:${q.code}`, 'updated');
  res.json({ ok: true });
});
careerRouter.put('/career/admin/settings', admin, (req, res) => {
  const b = req.body || {}, up = db.prepare('INSERT INTO settings(key, value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value');
  if (b.cc_assessment_title !== undefined) { const t = clip(b.cc_assessment_title, 80); if (!t) throw bad('Title is required'); up.run('cc_assessment_title', t); }
  if (b.cc_assessment_intro !== undefined) up.run('cc_assessment_intro', clip(b.cc_assessment_intro, 1000) || '');
  if (b.cc_assessment_enabled !== undefined) up.run('cc_assessment_enabled', b.cc_assessment_enabled ? '1' : '0');
  if (b.cc_assessment_top !== undefined) { const n = Number(b.cc_assessment_top); if (!(n >= 1 && n <= 6)) throw bad('Show between 1 and 6 top areas'); up.run('cc_assessment_top', String(n)); }
  audit(req, 'settings', 'assessment', 'updated');
  res.json(Object.fromEntries(Object.entries(getSettings()).filter(([k]) => k.startsWith('cc_'))));
});

/** Module usage, aggregated only: no individual student's answers or results are shown to staff. */
careerRouter.get('/career/admin/usage', admin, (req, res) => {
  const c = (sql, ...a) => db.prepare(sql).get(...a).c;
  const results = db.prepare("SELECT result FROM cc_attempts WHERE status='completed'").all();
  const topAreas = {};
  results.forEach(r => { const t = J(r.result, {})?.ranked?.[0]; if (t) topAreas[t.name] = (topAreas[t.name] || 0) + 1; });
  res.json({
    usersExploring: c(`SELECT COUNT(DISTINCT user_id) c FROM (SELECT user_id FROM cc_views UNION SELECT user_id FROM cc_profiles UNION SELECT user_id FROM cc_attempts)`),
    byRole: db.prepare(`SELECT u.role, COUNT(DISTINCT u.id) n FROM users u WHERE u.id IN (SELECT user_id FROM cc_views UNION SELECT user_id FROM cc_profiles UNION SELECT user_id FROM cc_attempts) GROUP BY u.role`).all(),
    courseViews: c('SELECT COALESCE(SUM(views),0) c FROM cc_views'),
    topCourses: db.prepare('SELECT v.course_id id, c.name, SUM(v.views) views, COUNT(*) users FROM cc_views v JOIN cc_courses c ON c.id=v.course_id GROUP BY v.course_id ORDER BY users DESC, views DESC LIMIT 10').all(),
    saved: db.prepare('SELECT kind, COUNT(*) n FROM cc_saved GROUP BY kind').all(),
    topSavedCourses: db.prepare("SELECT s.ref id, c.name, COUNT(*) n FROM cc_saved s JOIN cc_courses c ON c.id=s.ref WHERE s.kind='course' GROUP BY s.ref ORDER BY n DESC LIMIT 10").all(),
    attempts: { completed: c("SELECT COUNT(*) c FROM cc_attempts WHERE status='completed'"), inProgress: c("SELECT COUNT(*) c FROM cc_attempts WHERE status='in_progress'") },
    topAreas: Object.entries(topAreas).map(([name, n]) => ({ name, n })).sort((a, b) => b.n - a.n),
    content: {
      courses: c('SELECT COUNT(*) c FROM cc_courses'), unpublishedCourses: c('SELECT COUNT(*) c FROM cc_courses WHERE published=0'),
      exams: c('SELECT COUNT(*) c FROM cc_exams'), institutions: c('SELECT COUNT(*) c FROM cc_institutions'), cities: c('SELECT COUNT(*) c FROM cc_cities'),
      resources: c('SELECT COUNT(*) c FROM cc_resources'), questions: c('SELECT COUNT(*) c FROM cc_questions WHERE published=1'),
    },
    recentChanges: db.prepare('SELECT * FROM cc_audit ORDER BY id DESC LIMIT 25').all(),
  });
});
