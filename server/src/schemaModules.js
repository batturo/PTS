// Tables for School Expenditure, Career Counselling and Camera Attendance. Called from db.js migrate(); `db` is passed in to avoid an
// import cycle. The migrations are idempotent; only migrateCamera changes an existing table (two new attendance columns).
import REF from './career/referenceData.js';
import { STARTER_QUESTIONS, STARTER_RESOURCES } from './career/starter.js';

export const EXPENSE_CATEGORIES = ['Salaries', 'Infrastructure', 'Utilities', 'Supplies', 'Transportation', 'Maintenance', 'Technology', 'Events', 'Miscellaneous'];
export const PAYMENT_METHODS = ['Cash', 'UPI', 'Bank Transfer', 'Cheque', 'Debit / Credit Card', 'Demand Draft', 'Other'];

export function migrateExpenses(db) {
  db.exec(`
  CREATE TABLE IF NOT EXISTS expense_categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT UNIQUE NOT NULL COLLATE NOCASE,
    active INTEGER NOT NULL DEFAULT 1, sort_order INTEGER NOT NULL DEFAULT 0
  );
  -- Amounts are whole paise (integers) so totals never pick up floating-point drift.
  -- Rows are never physically deleted: deleting sets deleted_at, and an administrator can restore them.
  CREATE TABLE IF NOT EXISTS expenses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    category_id INTEGER NOT NULL REFERENCES expense_categories(id),
    amount_paise INTEGER NOT NULL CHECK (amount_paise > 0),
    expense_date TEXT NOT NULL,
    payment_method TEXT NOT NULL,
    vendor TEXT, reference_no TEXT, description TEXT,
    receipt_file TEXT, receipt_name TEXT,
    created_by INTEGER REFERENCES users(id), created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_by INTEGER REFERENCES users(id), updated_at TEXT,
    deleted_by INTEGER REFERENCES users(id), deleted_at TEXT
  );
  CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses(expense_date);
  CREATE INDEX IF NOT EXISTS idx_expenses_cat ON expenses(category_id);
  CREATE TABLE IF NOT EXISTS expense_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    expense_id INTEGER REFERENCES expenses(id),
    action TEXT NOT NULL,          -- created, updated, deleted, restored, receipt_added, receipt_removed, exported
    user_id INTEGER REFERENCES users(id), user_name TEXT,
    details TEXT,                  -- JSON: changed fields {field: [old, new]} or export filters
    at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_expense_log_exp ON expense_log(expense_id);
  -- Per-staff permissions granted by an administrator. Administrators always have full access.
  CREATE TABLE IF NOT EXISTS expense_access (
    user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    can_view INTEGER NOT NULL DEFAULT 0, can_add INTEGER NOT NULL DEFAULT 0, can_edit INTEGER NOT NULL DEFAULT 0,
    can_delete INTEGER NOT NULL DEFAULT 0, can_export INTEGER NOT NULL DEFAULT 0,
    granted_by INTEGER, updated_at TEXT DEFAULT (datetime('now'))
  );`);
  const ins = db.prepare('INSERT OR IGNORE INTO expense_categories(name, sort_order) VALUES (?, ?)');
  if (!db.prepare('SELECT 1 FROM expense_categories LIMIT 1').get()) EXPENSE_CATEGORIES.forEach((c, i) => ins.run(c, i + 1));
  db.prepare("INSERT OR IGNORE INTO settings(key, value) VALUES ('expense_year_start', '4')").run();
}

export function migrateCareer(db) {
  db.exec(`
  CREATE TABLE IF NOT EXISTS cc_categories (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, icon TEXT, description TEXT,
    sort_order INTEGER NOT NULL DEFAULT 0, published INTEGER NOT NULL DEFAULT 1
  );
  CREATE TABLE IF NOT EXISTS cc_qualifications (
    field TEXT NOT NULL CHECK (field IN ('cls','stream','grad','pg','phd')), code TEXT NOT NULL,
    label TEXT NOT NULL, short TEXT, sort_order INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (field, code)
  );
  CREATE TABLE IF NOT EXISTS cc_courses (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, duration TEXT,
    levels TEXT NOT NULL,          -- JSON array of level ids (after10, after12, afterGrad, afterPG, afterPhD)
    rule TEXT NOT NULL,            -- JSON eligibility rule: [{field: [codes], has: 'has12'}, ...] (alternatives are OR-ed)
    category_id TEXT REFERENCES cc_categories(id) ON DELETE SET NULL,
    about TEXT, eligibility TEXT, careers TEXT, school_note TEXT,
    college_tags TEXT,             -- JSON array of course ids whose institutions also teach this course (or NULL)
    published INTEGER NOT NULL DEFAULT 1, sort_order INTEGER NOT NULL DEFAULT 0,
    updated_by INTEGER, updated_at TEXT
  );
  CREATE TABLE IF NOT EXISTS cc_exams (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, full_name TEXT, body TEXT, level TEXT, schedule TEXT, url TEXT,
    published INTEGER NOT NULL DEFAULT 1
  );
  CREATE TABLE IF NOT EXISTS cc_course_exams (
    course_id TEXT NOT NULL REFERENCES cc_courses(id) ON DELETE CASCADE,
    exam_id TEXT NOT NULL REFERENCES cc_exams(id) ON DELETE CASCADE,
    note TEXT, sort_order INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (course_id, exam_id)
  );
  CREATE TABLE IF NOT EXISTS cc_cities (
    key TEXT PRIMARY KEY, name TEXT NOT NULL, state TEXT NOT NULL, lat REAL NOT NULL, lng REAL NOT NULL
  );
  CREATE TABLE IF NOT EXISTS cc_institutions (
    id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT UNIQUE NOT NULL,
    city_key TEXT NOT NULL REFERENCES cc_cities(key), type TEXT NOT NULL, published INTEGER NOT NULL DEFAULT 1
  );
  CREATE TABLE IF NOT EXISTS cc_institution_courses (
    institution_id INTEGER NOT NULL REFERENCES cc_institutions(id) ON DELETE CASCADE,
    course_id TEXT NOT NULL, PRIMARY KEY (institution_id, course_id)
  );
  CREATE TABLE IF NOT EXISTS cc_resources (
    id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, url TEXT, description TEXT, kind TEXT,
    category_id TEXT REFERENCES cc_categories(id) ON DELETE SET NULL,
    published INTEGER NOT NULL DEFAULT 1, sort_order INTEGER NOT NULL DEFAULT 0, created_by INTEGER
  );
  CREATE TABLE IF NOT EXISTS cc_questions (
    id INTEGER PRIMARY KEY AUTOINCREMENT, text TEXT NOT NULL, sort_order INTEGER NOT NULL DEFAULT 0,
    published INTEGER NOT NULL DEFAULT 1
  );
  CREATE TABLE IF NOT EXISTS cc_options (
    id INTEGER PRIMARY KEY AUTOINCREMENT, question_id INTEGER NOT NULL REFERENCES cc_questions(id) ON DELETE CASCADE,
    text TEXT NOT NULL, weights TEXT NOT NULL DEFAULT '{}', sort_order INTEGER NOT NULL DEFAULT 0
  );
  -- One row per questionnaire attempt; answers are kept in cc_responses, the computed result as JSON.
  CREATE TABLE IF NOT EXISTS cc_attempts (
    id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress','completed')),
    current_index INTEGER NOT NULL DEFAULT 0, result TEXT,
    started_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT, completed_at TEXT
  );
  CREATE TABLE IF NOT EXISTS cc_responses (
    attempt_id INTEGER NOT NULL REFERENCES cc_attempts(id) ON DELETE CASCADE,
    question_id INTEGER NOT NULL, option_id INTEGER NOT NULL,
    question_text TEXT, option_text TEXT, weights TEXT,   -- copied at answer time so old results stay explainable
    answered_at TEXT NOT NULL DEFAULT (datetime('now')), PRIMARY KEY (attempt_id, question_id)
  );
  -- The qualification choice and location a user last used in the course finder.
  CREATE TABLE IF NOT EXISTS cc_profiles (
    user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    selection TEXT NOT NULL DEFAULT '{}', location TEXT, radius INTEGER, updated_at TEXT
  );
  CREATE TABLE IF NOT EXISTS cc_saved (
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    kind TEXT NOT NULL CHECK (kind IN ('course','institution','resource')), ref TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')), PRIMARY KEY (user_id, kind, ref)
  );
  -- Exploration progress: which course pages a user has opened.
  CREATE TABLE IF NOT EXISTS cc_views (
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, course_id TEXT NOT NULL,
    views INTEGER NOT NULL DEFAULT 1, first_at TEXT NOT NULL DEFAULT (datetime('now')), last_at TEXT NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (user_id, course_id)
  );
  CREATE TABLE IF NOT EXISTS cc_audit (
    id INTEGER PRIMARY KEY AUTOINCREMENT, entity TEXT NOT NULL, ref TEXT, action TEXT NOT NULL,
    user_id INTEGER, user_name TEXT, at TEXT NOT NULL DEFAULT (datetime('now'))
  );`);
  const defaults = {
    cc_assessment_title: 'Interest explorer',
    cc_assessment_intro: 'A short, informal set of questions about what you enjoy. It suggests career areas worth exploring. It is not a scientific or psychometric test, so talk your options over with your teachers and family.',
    cc_assessment_enabled: '1', cc_assessment_top: '3',
  };
  for (const [k, v] of Object.entries(defaults)) db.prepare('INSERT OR IGNORE INTO settings(key, value) VALUES (?, ?)').run(k, v);
  if (db.prepare("SELECT 1 FROM settings WHERE key='_cc_seeded'").get()) return;
  seedCareer(db);
  db.prepare("INSERT INTO settings(key, value) VALUES ('_cc_seeded', '1') ON CONFLICT(key) DO UPDATE SET value='1'").run();
}

/** Loads the Career Counselling India content plus the starter questionnaire and resources (first run only). */
function seedCareer(db) {
  const j = JSON.stringify;
  REF.categories.forEach(c => db.prepare('INSERT OR IGNORE INTO cc_categories(id, name, icon, description, sort_order) VALUES (?,?,?,?,?)').run(c.id, c.name, c.icon, c.description, c.sort));
  for (const [field, opts] of Object.entries(REF.qualifications)) opts.forEach((o, i) =>
    db.prepare('INSERT OR IGNORE INTO cc_qualifications(field, code, label, short, sort_order) VALUES (?,?,?,?,?)').run(field, o.id, o.label, o.short || null, i + 1));
  REF.exams.forEach(x => db.prepare('INSERT OR IGNORE INTO cc_exams(id, name, full_name, body, level, schedule, url) VALUES (?,?,?,?,?,?,?)')
    .run(x.id, x.name, x.full, x.body, x.level, x.when, x.url));
  REF.courses.forEach(c => {
    db.prepare(`INSERT OR IGNORE INTO cc_courses(id, name, duration, levels, rule, category_id, about, eligibility, careers, school_note, college_tags, sort_order)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`).run(c.id, c.name, c.dur, j(c.levels), j(c.rule), c.category, c.about, c.elig, c.careers, c.schoolNote, c.collegeTags ? j(c.collegeTags) : null, c.sort);
    c.exams.forEach((e, i) => db.prepare('INSERT OR IGNORE INTO cc_course_exams(course_id, exam_id, note, sort_order) VALUES (?,?,?,?)').run(c.id, e.id, e.note, i + 1));
  });
  REF.cities.forEach(c => db.prepare('INSERT OR IGNORE INTO cc_cities(key, name, state, lat, lng) VALUES (?,?,?,?,?)').run(c.key, c.name, c.state, c.lat, c.lng));
  REF.institutions.forEach(i => {
    const r = db.prepare('INSERT OR IGNORE INTO cc_institutions(name, city_key, type) VALUES (?,?,?)').run(i.name, i.city, i.type);
    const id = r.changes ? Number(r.lastInsertRowid) : db.prepare('SELECT id FROM cc_institutions WHERE name=?').get(i.name).id;
    i.courses.forEach(t => db.prepare('INSERT OR IGNORE INTO cc_institution_courses(institution_id, course_id) VALUES (?,?)').run(id, t));
  });
  STARTER_QUESTIONS.forEach(([text, options], qi) => {
    const qid = Number(db.prepare('INSERT INTO cc_questions(text, sort_order) VALUES (?,?)').run(text, qi + 1).lastInsertRowid);
    options.forEach(([t, w], oi) => db.prepare('INSERT INTO cc_options(question_id, text, weights, sort_order) VALUES (?,?,?,?)').run(qid, t, j(w), oi + 1));
  });
  STARTER_RESOURCES.forEach(([title, url, description, kind, cat], i) =>
    db.prepare('INSERT INTO cc_resources(title, url, description, kind, category_id, sort_order) VALUES (?,?,?,?,?,?)').run(title, url, description, kind, cat, i + 1));
}

/** Camera attendance: devices, parental consent and sightings. No image or face data is ever stored. */
export function migrateCamera(db) {
  db.exec(`
  CREATE TABLE IF NOT EXISTS cam_devices (
    id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, location TEXT,
    key_hash TEXT UNIQUE NOT NULL, key_hint TEXT,
    active INTEGER NOT NULL DEFAULT 1, simulated INTEGER NOT NULL DEFAULT 0, last_seen_at TEXT,
    created_by INTEGER, created_at TEXT DEFAULT (datetime('now'))
  );
  -- One row per answer from a parent. The newest row is in force and older rows are the history.
  CREATE TABLE IF NOT EXISTS cam_consents (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    status TEXT NOT NULL CHECK (status IN ('Given','Declined','Withdrawn')),
    guardian_name TEXT NOT NULL, method TEXT NOT NULL, consent_date TEXT NOT NULL,
    recorded_by INTEGER, recorded_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_cam_consents_student ON cam_consents(student_id);
  CREATE TABLE IF NOT EXISTS cam_sightings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    device_id INTEGER NOT NULL REFERENCES cam_devices(id) ON DELETE CASCADE, event_id TEXT NOT NULL,
    student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    date TEXT NOT NULL, time TEXT NOT NULL, confidence REAL NOT NULL,
    UNIQUE(device_id, event_id)
  );
  CREATE INDEX IF NOT EXISTS idx_cam_sightings_date ON cam_sightings(date, student_id);`);
  const cols = db.prepare('PRAGMA table_info(attendance)').all().map(c => c.name);
  if (!cols.includes('source')) db.exec('ALTER TABLE attendance ADD COLUMN source TEXT'); // empty = marked by hand
  if (!cols.includes('arrival_time')) db.exec('ALTER TABLE attendance ADD COLUMN arrival_time TEXT');
  db.prepare("INSERT OR IGNORE INTO settings(key, value) VALUES ('cam_min_confidence', '0.9')").run();
}
