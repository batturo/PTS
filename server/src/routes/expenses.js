// School expenditure: records, filters, dashboard, monthly & yearly reports, CSV export, receipts, permissions, activity log.
// Amounts are stored as integer paise and returned to the app in rupees.
import { Router } from 'express';
import path from 'node:path';
import { db, tx, setting } from '../db.js';
import { HttpError, bad, notFound, today } from '../util.js';
import { privateUpload, storeUpload, readUpload } from './misc.js';
import { PAYMENT_METHODS } from '../schemaModules.js';

export const expensesRouter = Router();

// ------------------------------------------------------------------ permissions
const NONE = { view: false, add: false, edit: false, delete: false, export: false };
const ACCOUNTANT_DEFAULT = { view: true, add: true, edit: true, delete: false, export: true };
/** What this user may do with financial records. Administrators: everything. Others: what an administrator granted. */
export function expensePerms(user) {
  if (!user) return NONE;
  if (user.role === 'admin') return { view: true, add: true, edit: true, delete: true, export: true, manage: true };
  if (['student', 'parent'].includes(user.role)) return NONE;
  const r = db.prepare('SELECT * FROM expense_access WHERE user_id=?').get(user.id);
  if (!r) return user.role === 'accountant' ? { ...ACCOUNTANT_DEFAULT } : { ...NONE };
  const p = { view: !!r.can_view, add: !!r.can_add, edit: !!r.can_edit, delete: !!r.can_delete, export: !!r.can_export };
  if (p.add || p.edit || p.delete || p.export) p.view = true; // every other permission implies seeing the records
  return p;
}
const need = (perm) => (req, res, next) => {
  req.perms = expensePerms(req.user);
  if (req.perms[perm]) return next();
  throw new HttpError(403, perm === 'view' ? 'You do not have access to school financial records' : 'You do not have permission for this action');
};

// ------------------------------------------------------------------ dates
const isDate = (d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d + 'T00:00:00Z'))
  && new Date(d + 'T00:00:00Z').toISOString().slice(0, 10) === d;
const isMonth = (m) => typeof m === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(m);
const D = (s) => new Date(s + 'T00:00:00Z');
const iso = (d) => d.toISOString().slice(0, 10);
const addDays = (s, n) => { const d = D(s); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
const ym = (y, m) => { const d = new Date(Date.UTC(y, m - 1, 1)); return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`; };
const monthEnd = (m) => addDays(`${ym(+m.slice(0, 4), +m.slice(5, 7) + 1)}-01`, -1);
const addMonths = (m, n) => ym(+m.slice(0, 4), +m.slice(5, 7) + n);
/** First month of the school's financial year (default April). */
const yearStart = () => { const n = Number(setting('expense_year_start')); return n >= 1 && n <= 12 ? n : 4; };
const fyOf = (date) => { const y = +date.slice(0, 4), m = +date.slice(5, 7); return m >= yearStart() ? y : y - 1; };
const fyRange = (fy) => { const s = yearStart(); const from = `${ym(fy, s)}-01`; return { from, to: addDays(`${ym(fy + 1, s)}-01`, -1) }; };
const fyLabel = (fy) => (yearStart() === 1 ? String(fy) : `${fy}-${String((fy + 1) % 100).padStart(2, '0')}`);
const fyMonths = (fy) => Array.from({ length: 12 }, (_, i) => ym(fy, yearStart() + i));

/** Resolves a named period around an anchor date into an inclusive [from, to] range with a label. */
export function periodRange(period, anchor) {
  const a = isDate(anchor) ? anchor : today();
  if (period === 'day') return { from: a, to: a, label: a };
  if (period === 'week') { const dow = (D(a).getUTCDay() + 6) % 7; const from = addDays(a, -dow); return { from, to: addDays(from, 6), label: `Week of ${from}` }; }
  if (period === 'month') { const m = a.slice(0, 7); return { from: `${m}-01`, to: monthEnd(m), label: m }; }
  if (period === 'quarter') {
    const fy = fyOf(a), months = fyMonths(fy), qi = Math.floor(months.indexOf(a.slice(0, 7)) / 3);
    return { from: `${months[qi * 3]}-01`, to: monthEnd(months[qi * 3 + 2]), label: `Q${qi + 1} FY ${fyLabel(fy)}` };
  }
  if (period === 'year') { const fy = fyOf(a); return { ...fyRange(fy), label: `FY ${fyLabel(fy)}` }; }
  return null;
}

// ------------------------------------------------------------------ helpers
const rupees = (p) => Math.round(Number(p || 0)) / 100;
function parseAmount(v, label = 'Amount') {
  const s = String(v ?? '').trim().replace(/,/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(s)) throw bad(`${label} must be a number with at most 2 decimal places`);
  const paise = Math.round(Number(s) * 100);
  if (paise <= 0) throw bad(`${label} must be more than zero`);
  if (paise > 100_000_000_000) throw bad(`${label} is too large (maximum ₹100 crore)`);
  return paise;
}
const clip = (v, n) => { const s = String(v ?? '').trim(); return s ? s.slice(0, n) : null; };

function clean(body, partial) {
  const d = {};
  const has = (k) => !partial || body[k] !== undefined;
  if (has('title')) { d.title = clip(body.title, 150); if (!d.title) throw bad('Expense title is required'); }
  if (has('category_id')) {
    const c = db.prepare('SELECT * FROM expense_categories WHERE id=?').get(Number(body.category_id));
    if (!c) throw bad('Choose an expense category');
    if (!c.active) throw bad(`The category "${c.name}" is no longer in use`);
    d.category_id = c.id;
  }
  if (has('amount')) d.amount_paise = parseAmount(body.amount);
  if (has('expense_date')) {
    if (!isDate(body.expense_date)) throw bad('Enter a valid date of expenditure');
    if (body.expense_date > today()) throw bad('The date of expenditure cannot be in the future');
    if (body.expense_date < '2000-01-01') throw bad('The date of expenditure is too far in the past');
    d.expense_date = body.expense_date;
  }
  if (has('payment_method')) { if (!PAYMENT_METHODS.includes(body.payment_method)) throw bad('Choose a payment method'); d.payment_method = body.payment_method; }
  if (has('vendor')) d.vendor = clip(body.vendor, 150);
  if (has('reference_no')) d.reference_no = clip(body.reference_no, 80);
  if (has('description')) d.description = clip(body.description, 2000);
  return d;
}

const SELECT = `SELECT e.*, c.name AS category, cu.name AS created_by_name, uu.name AS updated_by_name, du.name AS deleted_by_name
  FROM expenses e JOIN expense_categories c ON c.id=e.category_id
  LEFT JOIN users cu ON cu.id=e.created_by LEFT JOIN users uu ON uu.id=e.updated_by LEFT JOIN users du ON du.id=e.deleted_by`;
const out = (r) => {
  if (!r) return r;
  const { amount_paise, receipt_file, ...rest } = r;
  return { ...rest, amount: rupees(amount_paise), has_receipt: !!receipt_file };
};

function log(expenseId, action, user, details) {
  db.prepare('INSERT INTO expense_log(expense_id, action, user_id, user_name, details) VALUES (?,?,?,?,?)')
    .run(expenseId ?? null, action, user?.id ?? null, user?.name ?? null, details ? JSON.stringify(details) : null);
}
function getExpense(id, { includeDeleted = false } = {}) {
  const r = db.prepare(`${SELECT} WHERE e.id=?`).get(Number(id));
  if (!r || (r.deleted_at && !includeDeleted)) throw notFound('Expense');
  return r;
}

/** Builds the WHERE clause shared by the list, aggregates and export. */
function filters(q, perms) {
  const where = [], args = [];
  if (q.deleted === '1') { if (!perms.delete) throw new HttpError(403, 'Only users who can delete records can see deleted records'); where.push('e.deleted_at IS NOT NULL'); }
  else where.push('e.deleted_at IS NULL');
  let range = null;
  if (q.period && q.period !== 'all' && q.period !== 'custom') {
    range = periodRange(q.period, q.date);
    if (!range) throw bad('Unknown period');
  } else if (q.period === 'custom' || q.from || q.to) {
    if (q.from && !isDate(q.from)) throw bad('Invalid start date');
    if (q.to && !isDate(q.to)) throw bad('Invalid end date');
    if (q.from && q.to && q.from > q.to) throw bad('The start date must be on or before the end date');
    range = { from: q.from || null, to: q.to || null };
  }
  if (range?.from) { where.push('e.expense_date >= ?'); args.push(range.from); }
  if (range?.to) { where.push('e.expense_date <= ?'); args.push(range.to); }
  if (q.categories) {
    const ids = String(q.categories).split(',').map(Number).filter(n => Number.isInteger(n) && n > 0);
    if (ids.length) { where.push(`e.category_id IN (${ids.map(() => '?').join(',')})`); args.push(...ids); }
  }
  if (q.method) { where.push('e.payment_method=?'); args.push(String(q.method)); }
  let min = null, max = null;
  if (q.min !== undefined && q.min !== '') { min = parseAmount(q.min, 'Minimum amount'); where.push('e.amount_paise >= ?'); args.push(min); }
  if (q.max !== undefined && q.max !== '') { max = parseAmount(q.max, 'Maximum amount'); where.push('e.amount_paise <= ?'); args.push(max); }
  if (min !== null && max !== null && min > max) throw bad('The minimum amount must not be more than the maximum amount');
  if (q.q) {
    const like = `%${String(q.q).trim().slice(0, 100)}%`;
    where.push('(e.title LIKE ? OR e.vendor LIKE ? OR e.description LIKE ? OR e.reference_no LIKE ?)'); args.push(like, like, like, like);
  }
  return { sql: where.join(' AND '), args, range };
}
const SORTS = { new: 'e.expense_date DESC, e.id DESC', old: 'e.expense_date ASC, e.id ASC', high: 'e.amount_paise DESC, e.expense_date DESC', low: 'e.amount_paise ASC, e.expense_date DESC' };

const sumWhere = (sql, ...args) => db.prepare(`SELECT COALESCE(SUM(amount_paise),0) s, COUNT(*) n FROM expenses e WHERE e.deleted_at IS NULL AND ${sql}`).get(...args);
const between = (from, to) => sumWhere('e.expense_date BETWEEN ? AND ?', from, to);
const byCategory = (from, to) => db.prepare(`SELECT c.id, c.name, COALESCE(SUM(e.amount_paise),0) s, COUNT(e.id) n FROM expenses e
  JOIN expense_categories c ON c.id=e.category_id WHERE e.deleted_at IS NULL AND e.expense_date BETWEEN ? AND ?
  GROUP BY c.id ORDER BY s DESC`).all(from, to);
const monthTotals = (from, to) => Object.fromEntries(db.prepare(`SELECT substr(expense_date,1,7) m, SUM(amount_paise) s, COUNT(*) n FROM expenses e
  WHERE e.deleted_at IS NULL AND expense_date BETWEEN ? AND ? GROUP BY m`).all(from, to).map(r => [r.m, r]));
const pctChange = (cur, prev) => (prev > 0 ? Math.round((cur - prev) / prev * 1000) / 10 : null);

// ------------------------------------------------------------------ metadata
expensesRouter.get('/expenses/meta', need('view'), (req, res) => {
  const categories = db.prepare(`SELECT c.*, (SELECT COUNT(*) FROM expenses e WHERE e.category_id=c.id) AS used
    FROM expense_categories c ORDER BY c.sort_order, c.name`).all();
  const first = db.prepare('SELECT MIN(expense_date) d FROM expenses WHERE deleted_at IS NULL').get().d;
  const fy = fyOf(today()), firstFy = first ? fyOf(first) : fy;
  res.json({
    categories, methods: PAYMENT_METHODS, perms: req.perms, today: today(), yearStart: yearStart(),
    currentFy: fy, years: Array.from({ length: fy - firstFy + 1 }, (_, i) => ({ fy: fy - i, label: fyLabel(fy - i), ...fyRange(fy - i) })),
    firstDate: first,
  });
});

// ------------------------------------------------------------------ list (with aggregates over the whole filtered set)
expensesRouter.get('/expenses', need('view'), (req, res) => {
  const f = filters(req.query, req.perms);
  const pageSize = Math.min(100, Math.max(5, Number(req.query.pageSize) || 20));
  const agg = db.prepare(`SELECT COALESCE(SUM(e.amount_paise),0) s, COUNT(*) n, MAX(e.amount_paise) mx FROM expenses e WHERE ${f.sql}`).get(...f.args);
  const pages = Math.max(1, Math.ceil(agg.n / pageSize));
  const page = Math.min(pages, Math.max(1, Number(req.query.page) || 1));
  const rows = db.prepare(`${SELECT} WHERE ${f.sql} ORDER BY ${SORTS[req.query.sort] || SORTS.new} LIMIT ? OFFSET ?`).all(...f.args, pageSize, (page - 1) * pageSize);
  const cats = db.prepare(`SELECT c.id, c.name, SUM(e.amount_paise) s, COUNT(*) n FROM expenses e JOIN expense_categories c ON c.id=e.category_id
    WHERE ${f.sql} GROUP BY c.id ORDER BY s DESC`).all(...f.args);
  const months = db.prepare(`SELECT substr(e.expense_date,1,7) m, SUM(e.amount_paise) s, COUNT(*) n FROM expenses e WHERE ${f.sql} GROUP BY m ORDER BY m`).all(...f.args);
  res.json({
    rows: rows.map(out), page, pages, pageSize, count: agg.n, total: rupees(agg.s), largest: rupees(agg.mx), range: f.range,
    byCategory: cats.map(c => ({ id: c.id, name: c.name, total: rupees(c.s), count: c.n })),
    byMonth: months.map(m => ({ month: m.m, total: rupees(m.s), count: m.n })),
  });
});

// ------------------------------------------------------------------ dashboard
expensesRouter.get('/expenses/summary', need('view'), (req, res) => {
  const t = today(), m = t.slice(0, 7), pm = addMonths(m, -1), fy = fyOf(t), cur = fyRange(fy), prev = fyRange(fy - 1);
  const daysIntoFy = Math.round((D(t) - D(cur.from)) / 86400e3);
  const prevSameDay = addDays(prev.from, daysIntoFy) > prev.to ? prev.to : addDays(prev.from, daysIntoFy);
  const thisMonth = between(`${m}-01`, t), lastMonth = between(`${pm}-01`, monthEnd(pm));
  const lastMonthToDate = between(`${pm}-01`, addDays(`${pm}-01`, Math.min(+t.slice(8, 10), +monthEnd(pm).slice(8, 10)) - 1));
  const fyTotal = between(cur.from, t), prevFy = between(prev.from, prev.to), prevFyToDate = between(prev.from, prevSameDay);
  const allTime = sumWhere('1=1');
  const monthsElapsed = fyMonths(fy).indexOf(m) + 1;
  const first12 = addMonths(m, -11);
  const mt = monthTotals(`${first12}-01`, monthEnd(m));
  const fyStart = fy - 4;
  const yearly = Array.from({ length: 5 }, (_, i) => {
    const y = fyStart + i, r = fyRange(y), to = y === fy ? t : r.to;
    return { fy: y, label: fyLabel(y), total: rupees(between(r.from, to).s), partial: y === fy };
  });
  res.json({
    today: t, month: m, fy, fyLabel: fyLabel(fy), fyRange: cur,
    allTime: { total: rupees(allTime.s), count: allTime.n },
    thisMonth: { total: rupees(thisMonth.s), count: thisMonth.n },
    lastMonth: { month: pm, total: rupees(lastMonth.s), toDate: rupees(lastMonthToDate.s) },
    monthChangePct: pctChange(thisMonth.s, lastMonthToDate.s),
    thisFy: { total: rupees(fyTotal.s), count: fyTotal.n },
    lastFy: { label: fyLabel(fy - 1), total: rupees(prevFy.s), toDate: rupees(prevFyToDate.s), toDateUntil: prevSameDay },
    fyChangePct: pctChange(fyTotal.s, prevFyToDate.s),
    avgMonthly: { total: rupees(fyTotal.s / Math.max(1, monthsElapsed)), months: monthsElapsed },
    topCategories: byCategory(cur.from, t).filter(c => c.s > 0).map(c => ({ id: c.id, name: c.name, total: rupees(c.s), count: c.n })),
    monthly: Array.from({ length: 12 }, (_, i) => { const k = addMonths(first12, i); return { month: k, total: rupees(mt[k]?.s), count: mt[k]?.n || 0 }; }),
    yearly,
    recent: db.prepare(`${SELECT} WHERE e.deleted_at IS NULL ORDER BY e.expense_date DESC, e.id DESC LIMIT 8`).all().map(out),
  });
});

// ------------------------------------------------------------------ monthly report
expensesRouter.get('/expenses/report/month', need('view'), (req, res) => {
  const m = isMonth(req.query.month) ? req.query.month : today().slice(0, 7);
  const pm = addMonths(m, -1), from = `${m}-01`, to = monthEnd(m);
  const cur = byCategory(from, to), prev = Object.fromEntries(byCategory(`${pm}-01`, monthEnd(pm)).map(c => [c.id, c.s]));
  const total = between(from, to), prevTotal = between(`${pm}-01`, monthEnd(pm));
  const daily = Object.fromEntries(db.prepare(`SELECT expense_date d, SUM(amount_paise) s FROM expenses WHERE deleted_at IS NULL AND expense_date BETWEEN ? AND ? GROUP BY d`).all(from, to).map(r => [r.d, r.s]));
  const days = +to.slice(8, 10);
  const prevCats = db.prepare(`SELECT c.id, c.name FROM expense_categories c WHERE c.id IN (${Object.keys(prev).map(() => '?').join(',') || 'NULL'})`).all(...Object.keys(prev).map(Number));
  const categories = cur.filter(c => c.s > 0).map(c => ({ id: c.id, name: c.name, total: rupees(c.s), count: c.n, prev: rupees(prev[c.id]), changePct: pctChange(c.s, prev[c.id] || 0) }));
  for (const pc of prevCats) if (!categories.some(c => c.id === pc.id)) categories.push({ id: pc.id, name: pc.name, total: 0, count: 0, prev: rupees(prev[pc.id]), changePct: -100 });
  res.json({
    month: m, prevMonth: pm, from, to, total: rupees(total.s), count: total.n, prevTotal: rupees(prevTotal.s), prevCount: prevTotal.n,
    changePct: pctChange(total.s, prevTotal.s), categories,
    daily: Array.from({ length: days }, (_, i) => { const d = `${m}-${String(i + 1).padStart(2, '0')}`; return { date: d, total: rupees(daily[d]) }; }),
    rows: db.prepare(`${SELECT} WHERE e.deleted_at IS NULL AND e.expense_date BETWEEN ? AND ? ORDER BY e.expense_date, e.id`).all(from, to).map(out),
  });
});

// ------------------------------------------------------------------ yearly report
expensesRouter.get('/expenses/report/year', need('view'), (req, res) => {
  const t = today(), fy = Number.isInteger(Number(req.query.fy)) && req.query.fy ? Number(req.query.fy) : fyOf(t);
  if (fy < 2000 || fy > fyOf(t)) throw bad('Choose a financial year up to the current one');
  const r = fyRange(fy), p = fyRange(fy - 1);
  const mt = monthTotals(r.from, r.to), pmt = monthTotals(p.from, p.to);
  const curMonth = t.slice(0, 7);
  const months = fyMonths(fy).map((k, i) => ({ month: k, total: rupees(mt[k]?.s), count: mt[k]?.n || 0, prev: rupees(pmt[fyMonths(fy - 1)[i]]?.s), future: k > curMonth }));
  // Unusually high: above the mean by more than one standard deviation AND at least 25% above the mean,
  // using only the months that have already started. Needs three or more months with spending to say anything.
  const past = months.filter(x => !x.future), spent = past.filter(x => x.total > 0);
  let unusual = [], mean = 0, sd = 0;
  if (spent.length >= 3) {
    mean = past.reduce((a, x) => a + x.total, 0) / past.length;
    sd = Math.sqrt(past.reduce((a, x) => a + (x.total - mean) ** 2, 0) / past.length);
    unusual = past.filter(x => x.total > mean + sd && x.total > mean * 1.25).map(x => {
      const top = byCategory(`${x.month}-01`, monthEnd(x.month))[0];
      return { month: x.month, total: x.total, aboveAvgPct: Math.round((x.total - mean) / mean * 1000) / 10, topCategory: top ? { name: top.name, total: rupees(top.s) } : null };
    });
  }
  months.forEach(x => { x.unusual = unusual.some(u => u.month === x.month); });
  const total = between(r.from, r.to), prevTotal = between(p.from, p.to);
  // A year still in progress is compared with the same months of the previous year, not with all twelve.
  const partial = r.to > t;
  const prevSame = partial ? months.filter(x => !x.future).reduce((a, x) => a + x.prev, 0) : null;
  const cur = byCategory(r.from, r.to), prev = Object.fromEntries(byCategory(p.from, p.to).map(c => [c.id, c.s]));
  res.json({
    fy, label: fyLabel(fy), prevLabel: fyLabel(fy - 1), from: r.from, to: r.to, partial,
    total: rupees(total.s), count: total.n, prevTotal: rupees(prevTotal.s), prevSamePeriod: prevSame,
    changePct: partial ? pctChange(total.s, Math.round(prevSame * 100)) : pctChange(total.s, prevTotal.s),
    months, mean: Math.round(mean * 100) / 100, sd: Math.round(sd * 100) / 100, unusual,
    categories: cur.filter(c => c.s > 0).map(c => ({ id: c.id, name: c.name, total: rupees(c.s), count: c.n, prev: rupees(prev[c.id]), changePct: pctChange(c.s, prev[c.id] || 0) })),
    largest: db.prepare(`${SELECT} WHERE e.deleted_at IS NULL AND e.expense_date BETWEEN ? AND ? ORDER BY e.amount_paise DESC LIMIT 10`).all(r.from, r.to).map(out),
  });
});

// ------------------------------------------------------------------ CSV export (opens in Excel)
const csvCell = (v) => {
  let s = String(v ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // stop spreadsheet formula injection
  return `"${s.replace(/"/g, '""')}"`;
};
expensesRouter.get('/expenses/export.csv', need('export'), (req, res) => {
  const f = filters(req.query, req.perms);
  const rows = db.prepare(`${SELECT} WHERE ${f.sql} ORDER BY ${SORTS[req.query.sort] || SORTS.new}`).all(...f.args);
  const head = ['ID', 'Date', 'Title', 'Category', 'Amount (INR)', 'Payment method', 'Vendor / recipient', 'Reference no.', 'Description', 'Receipt attached', 'Recorded by', 'Recorded at (UTC)', 'Last edited by', 'Last edited at (UTC)'];
  const lines = [head, ...rows.map(r => [r.id, r.expense_date, r.title, r.category, (r.amount_paise / 100).toFixed(2), r.payment_method, r.vendor, r.reference_no,
    r.description, r.receipt_file ? 'Yes' : 'No', r.created_by_name, r.created_at, r.updated_by_name, r.updated_at])];
  const total = rows.reduce((a, r) => a + r.amount_paise, 0);
  lines.push([], ['', '', 'Total', '', (total / 100).toFixed(2), '', '', '', `${rows.length} record(s)`]);
  log(null, 'exported', req.user, { format: 'csv', count: rows.length, filters: req.query });
  res.set('Content-Type', 'text/csv; charset=utf-8').set('Content-Disposition', `attachment; filename="school-expenditure-${today()}.csv"`)
    .send('\uFEFF' + lines.map(l => l.map(csvCell).join(',')).join('\r\n'));
});

// ------------------------------------------------------------------ activity log
expensesRouter.get('/expenses/log', need('view'), (req, res) => {
  const pageSize = 30, page = Math.max(1, Number(req.query.page) || 1);
  const where = [], args = [];
  if (req.query.action) { where.push('l.action=?'); args.push(String(req.query.action)); }
  if (req.query.expense_id) { where.push('l.expense_id=?'); args.push(Number(req.query.expense_id)); }
  const w = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const n = db.prepare(`SELECT COUNT(*) c FROM expense_log l ${w}`).get(...args).c;
  const rows = db.prepare(`SELECT l.*, e.title FROM expense_log l LEFT JOIN expenses e ON e.id=l.expense_id ${w} ORDER BY l.id DESC LIMIT ? OFFSET ?`)
    .all(...args, pageSize, (page - 1) * pageSize).map(r => ({ ...r, details: r.details ? JSON.parse(r.details) : null }));
  res.json({ rows, page, pages: Math.max(1, Math.ceil(n / pageSize)), count: n });
});

// ------------------------------------------------------------------ categories (administrators)
const adminOnly = (req, res, next) => { if (req.user.role !== 'admin') throw new HttpError(403, 'Only the school administrator can do this'); next(); };
expensesRouter.post('/expense-categories', adminOnly, (req, res) => {
  const name = clip(req.body?.name, 60);
  if (!name) throw bad('Category name is required');
  if (db.prepare('SELECT 1 FROM expense_categories WHERE name=?').get(name)) throw bad('A category with this name already exists');
  const sort = db.prepare('SELECT COALESCE(MAX(sort_order),0)+1 n FROM expense_categories').get().n;
  const id = Number(db.prepare('INSERT INTO expense_categories(name, sort_order) VALUES (?,?)').run(name, sort).lastInsertRowid);
  log(null, 'category_added', req.user, { name });
  res.json({ id });
});
expensesRouter.put('/expense-categories/:id', adminOnly, (req, res) => {
  const c = db.prepare('SELECT * FROM expense_categories WHERE id=?').get(Number(req.params.id));
  if (!c) throw notFound('Category');
  const name = req.body?.name !== undefined ? clip(req.body.name, 60) : c.name;
  if (!name) throw bad('Category name is required');
  if (db.prepare('SELECT 1 FROM expense_categories WHERE name=? AND id<>?').get(name, c.id)) throw bad('A category with this name already exists');
  const active = req.body?.active !== undefined ? (req.body.active ? 1 : 0) : c.active;
  db.prepare('UPDATE expense_categories SET name=?, active=? WHERE id=?').run(name, active, c.id);
  log(null, 'category_changed', req.user, { category: c.name, ...(name !== c.name ? { name: [c.name, name] } : {}), ...(active !== c.active ? { active: [!!c.active, !!active] } : {}) });
  res.json({ ok: true });
});
expensesRouter.delete('/expense-categories/:id', adminOnly, (req, res) => {
  const c = db.prepare('SELECT * FROM expense_categories WHERE id=?').get(Number(req.params.id));
  if (!c) throw notFound('Category');
  if (db.prepare('SELECT 1 FROM expenses WHERE category_id=?').get(c.id)) throw bad('This category has expenses recorded against it. Turn it off instead, so past records keep their category.');
  db.prepare('DELETE FROM expense_categories WHERE id=?').run(c.id);
  log(null, 'category_deleted', req.user, { name: c.name });
  res.json({ ok: true });
});

// ------------------------------------------------------------------ staff access (administrators)
expensesRouter.get('/expenses/access', adminOnly, (req, res) => {
  const staff = db.prepare("SELECT id, name, username, role FROM users WHERE active=1 AND role IN ('accountant','teacher','librarian','driver') ORDER BY role, name").all();
  res.json(staff.map(u => ({ ...u, perms: expensePerms(u), custom: !!db.prepare('SELECT 1 FROM expense_access WHERE user_id=?').get(u.id) })));
});
expensesRouter.put('/expenses/access/:userId', adminOnly, (req, res) => {
  const u = db.prepare("SELECT id, name, role FROM users WHERE id=? AND role IN ('accountant','teacher','librarian','driver')").get(Number(req.params.userId));
  if (!u) throw notFound('Staff member');
  const before = expensePerms(u);
  if (req.body?.reset) db.prepare('DELETE FROM expense_access WHERE user_id=?').run(u.id);
  else {
    const p = (k) => (req.body?.[k] ? 1 : 0);
    const view = p('can_add') || p('can_edit') || p('can_delete') || p('can_export') ? 1 : p('can_view');
    db.prepare(`INSERT INTO expense_access(user_id, can_view, can_add, can_edit, can_delete, can_export, granted_by, updated_at) VALUES (?,?,?,?,?,?,?,datetime('now'))
      ON CONFLICT(user_id) DO UPDATE SET can_view=excluded.can_view, can_add=excluded.can_add, can_edit=excluded.can_edit, can_delete=excluded.can_delete,
      can_export=excluded.can_export, granted_by=excluded.granted_by, updated_at=excluded.updated_at`)
      .run(u.id, view, p('can_add'), p('can_edit'), p('can_delete'), p('can_export'), req.user.id);
  }
  const after = expensePerms(u);
  log(null, 'access_changed', req.user, { staff: u.name, before, after });
  res.json(after);
});

// ------------------------------------------------------------------ single record
const FIELD_LABELS = { title: 'Title', category_id: 'Category', amount_paise: 'Amount', expense_date: 'Date', payment_method: 'Payment method', vendor: 'Vendor', reference_no: 'Reference no.', description: 'Description' };
const show = (k, v) => (v == null ? null : k === 'amount_paise' ? rupees(v) : k === 'category_id' ? db.prepare('SELECT name FROM expense_categories WHERE id=?').get(v)?.name : v);

expensesRouter.get('/expenses/:id', need('view'), (req, res) => {
  const r = getExpense(req.params.id, { includeDeleted: req.perms.delete });
  const history = db.prepare('SELECT * FROM expense_log WHERE expense_id=? ORDER BY id DESC').all(r.id).map(l => ({ ...l, details: l.details ? JSON.parse(l.details) : null }));
  res.json({ ...out(r), history });
});

expensesRouter.post('/expenses', need('add'), (req, res) => {
  const d = clean(req.body || {}, false);
  const id = tx(() => {
    const k = Object.keys(d);
    const newId = Number(db.prepare(`INSERT INTO expenses(${k.join(',')}, created_by) VALUES (${k.map(() => '?').join(',')}, ?)`).run(...Object.values(d), req.user.id).lastInsertRowid);
    log(newId, 'created', req.user, Object.fromEntries(Object.entries(d).map(([f, v]) => [FIELD_LABELS[f], show(f, v)])));
    return newId;
  });
  res.json(out(getExpense(id)));
});

expensesRouter.put('/expenses/:id', need('edit'), (req, res) => {
  const r = getExpense(req.params.id);
  const d = clean(req.body || {}, true);
  const changes = {};
  for (const [k, v] of Object.entries(d)) if ((r[k] ?? null) !== (v ?? null)) changes[k] = v;
  if (!Object.keys(changes).length) return res.json(out(r));
  // The category may be unchanged and switched off later; only a newly chosen category must be active (checked in clean()).
  tx(() => {
    const k = Object.keys(changes);
    db.prepare(`UPDATE expenses SET ${k.map(x => `${x}=?`).join(',')}, updated_by=?, updated_at=datetime('now') WHERE id=?`).run(...Object.values(changes), req.user.id, r.id);
    log(r.id, 'updated', req.user, Object.fromEntries(k.map(f => [FIELD_LABELS[f], [show(f, r[f]), show(f, changes[f])]])));
  });
  res.json(out(getExpense(r.id)));
});

expensesRouter.delete('/expenses/:id', need('delete'), (req, res) => {
  const r = getExpense(req.params.id);
  const reason = clip(req.body?.reason, 300);
  tx(() => {
    db.prepare("UPDATE expenses SET deleted_at=datetime('now'), deleted_by=? WHERE id=?").run(req.user.id, r.id);
    log(r.id, 'deleted', req.user, { Title: r.title, Amount: rupees(r.amount_paise), ...(reason ? { Reason: reason } : {}) });
  });
  res.json({ ok: true });
});

expensesRouter.post('/expenses/:id/restore', need('delete'), (req, res) => {
  const r = getExpense(req.params.id, { includeDeleted: true });
  if (!r.deleted_at) throw bad('This record is not deleted');
  tx(() => {
    db.prepare('UPDATE expenses SET deleted_at=NULL, deleted_by=NULL, updated_by=?, updated_at=datetime(\'now\') WHERE id=?').run(req.user.id, r.id);
    log(r.id, 'restored', req.user, { Title: r.title, Amount: rupees(r.amount_paise) });
  });
  res.json(out(getExpense(r.id)));
});

// ------------------------------------------------------------------ receipts (private files)
const RECEIPT_TYPES = { '.pdf': 'application/pdf', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png' };
const receiptUpload = privateUpload(Object.keys(RECEIPT_TYPES), 'Receipts must be a PDF, JPG or PNG file');
expensesRouter.post('/expenses/:id/receipt', need('view'), (req, res, next) => {
  if (!req.perms.edit && !req.perms.add) throw new HttpError(403, 'You do not have permission for this action');
  const r = getExpense(req.params.id);
  // People who can only add records may attach a receipt to a record they created, not to anyone else's.
  if (!req.perms.edit && r.created_by !== req.user.id) throw new HttpError(403, 'You can only attach receipts to expenses you recorded');
  req.expense = r;
  next();
}, receiptUpload.single('file'), async (req, res) => {
  if (!req.file) throw bad('Choose a PDF, JPG or PNG file');
  await storeUpload(req.file);
  const r = req.expense, name = clip(path.basename(req.file.originalname), 120);
  db.prepare("UPDATE expenses SET receipt_file=?, receipt_name=?, updated_by=?, updated_at=datetime('now') WHERE id=?").run(req.file.filename, name, req.user.id, r.id);
  log(r.id, r.receipt_file ? 'receipt_replaced' : 'receipt_added', req.user, { File: name });
  res.json(out(getExpense(r.id)));
});
expensesRouter.delete('/expenses/:id/receipt', need('edit'), (req, res) => {
  const r = getExpense(req.params.id);
  if (!r.receipt_file) throw bad('No receipt is attached');
  // The file itself is kept (history); only the link to it is removed.
  db.prepare("UPDATE expenses SET receipt_file=NULL, receipt_name=NULL, updated_by=?, updated_at=datetime('now') WHERE id=?").run(req.user.id, r.id);
  log(r.id, 'receipt_removed', req.user, { File: r.receipt_name });
  res.json(out(getExpense(r.id)));
});
expensesRouter.get('/expenses/:id/receipt', need('view'), async (req, res) => {
  const r = getExpense(req.params.id, { includeDeleted: req.perms.delete });
  if (!r.receipt_file) throw notFound('Receipt');
  const f = await readUpload(r.receipt_file);
  if (!f) throw notFound('Receipt file');
  const ext = path.extname(r.receipt_file).toLowerCase();
  const safeName = (r.receipt_name || `receipt-${r.id}${ext}`).replace(/[^\w.\- ()]/g, '_');
  res.set('Content-Type', RECEIPT_TYPES[ext] || 'application/octet-stream')
    .set('Content-Disposition', `${req.query.download ? 'attachment' : 'inline'}; filename="${safeName}"`)
    .set('Cache-Control', 'private, no-store').set('X-Content-Type-Options', 'nosniff')
    .send(Buffer.isBuffer(f.body) ? f.body : Buffer.from(f.body));
});

