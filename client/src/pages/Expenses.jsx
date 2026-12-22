// School Expenditure: dashboard, records (filters, sorting, pagination, add/edit/delete, receipts), monthly & yearly
// reports (print / save as PDF), CSV export, activity log and settings (categories, staff access, financial year).
import { useEffect, useMemo, useState } from 'react';
import { api, get, post, put, del, qs, downloadFile, openFile } from '../api.js';
import { useData, Page, Modal, Stat, Empty, ErrorBox, Badge, run, inr, fmtDate, todayISO, confirmDo, toast } from '../ui.jsx';
import { PrintModal, Letterhead, docDate } from '../components.jsx';
import { BarChart, LineChart, Donut, inrShort, seriesColor } from '../charts.jsx';

const TABS = [['dashboard', 'Dashboard'], ['records', 'Expenses'], ['reports', 'Reports'], ['log', 'Activity log'], ['settings', 'Settings']];
const monShort = (m) => new Date(`${m}-01T00:00:00`).toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
const monLong = (m) => new Date(`${m}-01T00:00:00`).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
const fmtDT = (s) => (s ? new Date(s.replace(' ', 'T') + 'Z').toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—');
const MAX_RECEIPT_MB = 4.5;
const store = { get: (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };

function Delta({ pct, label }) {
  if (pct == null) return <div className="kpi-delta muted">No data for {label}</div>;
  if (pct === 0) return <div className="kpi-delta muted">Same as {label}</div>;
  return <div className={`kpi-delta ${pct > 0 ? 'up' : 'down'}`}>{pct > 0 ? '▲' : '▼'} {Math.abs(pct)}% vs {label}</div>;
}
function Kpi({ label, value, icon, children }) {
  return <div className="card stat"><span className="ic">{icon}</span><div className="v">{value}</div><div className="l">{label}</div>{children}</div>;
}
/** Colours follow the category, never its rank: slot = the category's place in the administrator's list. */
function useColors(meta) {
  return useMemo(() => {
    const m = {};
    (meta?.categories || []).forEach((c, i) => { m[c.id] = seriesColor(i); m[c.name] = seriesColor(i); });
    return (idOrName) => m[idOrName] || 'var(--viz-other)';
  }, [meta]);
}
const donutItems = (cats, color) => cats.filter(c => c.total > 0).map(c => ({ name: c.name, value: c.total, color: color(c.id), id: c.id }));
function Skeleton({ n = 4 }) { return <div className="grid-stats">{Array.from({ length: n }, (_, i) => <div key={i} className="skeleton" />)}</div>; }

export default function Expenses() {
  const [meta, reloadMeta, { error, loading }] = useData('/expenses/meta');
  const [tab, setTabState] = useState(() => store.get('exp_tab', 'dashboard'));
  const [jump, setJump] = useState(null); // e.g. open the monthly report for a clicked month
  const setTab = (t, j = null) => { setTabState(t); setJump(j); store.set('exp_tab', t); };
  const color = useColors(meta);
  if (error) return <Page title="School Expenditure"><ErrorBox error={error} /></Page>;
  if (loading && !meta) return <Page title="School Expenditure"><Skeleton /></Page>;
  const tabs = TABS.filter(([k]) => k !== 'settings' || meta.perms.manage);
  const cur = tabs.some(([k]) => k === tab) ? tab : 'dashboard';
  return (<Page title="School Expenditure" sub={`Financial year runs ${new Date(2000, meta.yearStart - 1, 1).toLocaleDateString('en-IN', { month: 'long' })} to ${new Date(2000, (meta.yearStart + 10) % 12, 1).toLocaleDateString('en-IN', { month: 'long' })} · amounts in ₹`}>
    <div className="tabs" role="tablist">{tabs.map(([k, l]) => <button key={k} role="tab" aria-selected={cur === k} className={cur === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}</div>
    {cur === 'dashboard' && <Dashboard meta={meta} color={color} go={setTab} />}
    {cur === 'records' && <Records meta={meta} color={color} initial={jump} />}
    {cur === 'reports' && <Reports meta={meta} color={color} initial={jump} />}
    {cur === 'log' && <ActivityLog />}
    {cur === 'settings' && <Settings meta={meta} reloadMeta={reloadMeta} color={color} />}
  </Page>);
}

// ======================================================================== dashboard
function Dashboard({ meta, color, go }) {
  const [s, , { error, loading }] = useData('/expenses/summary');
  const [detail, setDetail] = useState(null);
  if (error) return <ErrorBox error={error} />;
  if (loading && !s) return <><Skeleton /><div className="skeleton" style={{ minHeight: 260, marginTop: 14 }} /></>;
  const empty = !s.allTime.count;
  return (<div className="stack">
    {empty && <div className="card"><Empty>No expenses recorded yet. {meta.perms.add && <button className="btn sm" onClick={() => go('records', { add: true })}>＋ Record the first expense</button>}</Empty></div>}
    <div className="grid-stats">
      <Kpi label="Total expenditure (all time)" icon="🏦" value={inr(s.allTime.total)}><div className="kpi-delta muted">{s.allTime.count} records</div></Kpi>
      <Kpi label={`This month (${monLong(s.month)})`} icon="📅" value={inr(s.thisMonth.total)}><Delta pct={s.monthChangePct} label={`same days of ${monShort(s.lastMonth.month)}`} /></Kpi>
      <Kpi label={`This financial year (FY ${s.fyLabel})`} icon="📆" value={inr(s.thisFy.total)}><Delta pct={s.fyChangePct} label={`FY ${s.lastFy.label} to ${fmtDate(s.lastFy.toDateUntil)}`} /></Kpi>
      <Kpi label="Average per month (this FY)" icon="➗" value={inr(s.avgMonthly.total)}><div className="kpi-delta muted">over {s.avgMonthly.months} month{s.avgMonthly.months === 1 ? '' : 's'} so far</div></Kpi>
    </div>
    <div className="two-col">
      <div className="card"><div className="row"><h2 style={{ margin: 0 }}>Monthly expenditure</h2><span className="spacer" /><span className="small muted">last 12 months · click a bar for its report</span></div>
        <BarChart data={s.monthly.map(m => ({ key: m.month, label: monShort(m.month), long: monLong(m.month), value: m.total }))} ariaLabel="Monthly expenditure, last 12 months"
          onSelect={(d) => go('reports', { kind: 'month', month: d.key })} />
      </div>
      <div className="card"><div className="row"><h2 style={{ margin: 0 }}>Spending by category</h2><span className="spacer" /><span className="small muted">FY {s.fyLabel} to date</span></div>
        <div style={{ marginTop: 10 }}><Donut items={donutItems(s.topCategories, color)} onSelect={(a) => go('records', { categories: [a.id], period: 'year' })} /></div>
      </div>
    </div>
    <div className="two-col">
      <div className="card"><div className="row"><h2 style={{ margin: 0 }}>Yearly trend</h2><span className="spacer" /><span className="small muted">financial years · current year to date</span></div>
        <LineChart series={[{ name: 'Expenditure', color: 'var(--viz-1)', points: s.yearly.map(y => ({ label: `FY ${y.label}`, long: `FY ${y.label}${y.partial ? ' (to date)' : ''}`, value: y.total })) }]} ariaLabel="Expenditure per financial year" />
      </div>
      <div className="card"><h2>Comparisons</h2><CompareBars rows={[
        { label: `This month so far`, value: s.thisMonth.total },
        { label: `${monLong(s.lastMonth.month)} (same days)`, value: s.lastMonth.toDate },
        { label: `${monLong(s.lastMonth.month)} (whole month)`, value: s.lastMonth.total },
        { label: `Monthly average, FY ${s.fyLabel}`, value: s.avgMonthly.total },
      ]} />
      <div style={{ height: 14 }} />
      <CompareBars rows={[
        { label: `FY ${s.fyLabel} to date`, value: s.thisFy.total },
        { label: `FY ${s.lastFy.label}, same period`, value: s.lastFy.toDate },
        { label: `FY ${s.lastFy.label}, whole year`, value: s.lastFy.total },
      ]} />
      </div>
    </div>
    <div className="two-col">
      <div className="card"><h2>Highest spending categories</h2>
        {!s.topCategories.length ? <Empty>No spending this financial year yet.</Empty> : <div className="table-wrap"><table>
          <thead><tr><th>Category</th><th className="num">Records</th><th className="num">Amount</th><th className="num">Share</th></tr></thead>
          <tbody>{s.topCategories.slice(0, 6).map(c => <tr key={c.id}><td><i className="viz-key" style={{ background: color(c.id), marginRight: 8 }} />{c.name}</td><td className="num">{c.count}</td><td className="num">{inr(c.total)}</td><td className="num">{s.thisFy.total ? Math.round(c.total / s.thisFy.total * 1000) / 10 : 0}%</td></tr>)}</tbody>
        </table></div>}
      </div>
      <div className="card"><div className="row"><h2 style={{ margin: 0 }}>Recent transactions</h2><span className="spacer" /><button className="btn sm secondary" onClick={() => go('records')}>View all</button></div>
        {!s.recent.length ? <Empty /> : <div className="table-wrap" style={{ marginTop: 8 }}><table><tbody>{s.recent.map(r => <tr key={r.id} style={{ cursor: 'pointer' }} onClick={() => setDetail(r.id)}>
          <td className="nowrap small">{fmtDate(r.expense_date)}</td><td><b>{r.title}</b><div className="small muted">{r.category}{r.vendor ? ` · ${r.vendor}` : ''}</div></td><td className="num nowrap">{inr(r.amount)}</td></tr>)}</tbody></table></div>}
      </div>
    </div>
    {detail && <ExpenseDetail id={detail} meta={meta} onClose={() => setDetail(null)} />}
  </div>);
}
function CompareBars({ rows }) {
  const max = Math.max(1, ...rows.map(r => r.value));
  return (<div className="stack" style={{ gap: 8 }}>{rows.map((r, i) => <div key={r.label}>
    <div className="row small"><span>{r.label}</span><span className="spacer" /><b>{inr(r.value)}</b></div>
    <div className="progress" style={{ height: 8 }}><div style={{ width: `${(r.value / max) * 100}%`, background: i === 0 ? 'var(--viz-1)' : 'var(--viz-prev)' }} /></div>
  </div>)}</div>);
}

// ======================================================================== records
const PERIODS = [['all', 'All dates'], ['day', 'Day'], ['week', 'Week'], ['month', 'Month'], ['quarter', 'Quarter'], ['year', 'Financial year'], ['custom', 'Custom range']];
const AMOUNT_MODES = [['any', 'Any amount'], ['below', 'Below'], ['above', 'Above'], ['between', 'Between']];
const SORTS = [['new', 'Newest first'], ['old', 'Oldest first'], ['high', 'Highest amount'], ['low', 'Lowest amount']];
const blankFilters = (today) => ({ q: '', period: 'all', date: today, from: '', to: '', categories: [], method: '', amountMode: 'any', a1: '', a2: '', sort: 'new', page: 1, pageSize: 20, deleted: false });

function toQuery(f) {
  const amt = f.amountMode === 'below' ? { max: f.a1 } : f.amountMode === 'above' ? { min: f.a1 } : f.amountMode === 'between' ? { min: f.a1, max: f.a2 } : {};
  return {
    q: f.q.trim(), period: f.period, ...(f.period !== 'all' && f.period !== 'custom' ? { date: f.date } : {}), ...(f.period === 'custom' ? { from: f.from, to: f.to } : {}),
    categories: f.categories.join(','), method: f.method, ...amt, sort: f.sort, page: f.page, pageSize: f.pageSize, deleted: f.deleted ? '1' : '',
  };
}
function Records({ meta, color, initial }) {
  const [f, setF] = useState(() => ({ ...blankFilters(meta.today), ...(initial?.categories ? { categories: initial.categories } : {}), ...(initial?.period ? { period: initial.period } : {}) }));
  const [qText, setQText] = useState('');
  useEffect(() => { const t = setTimeout(() => setF(p => (p.q === qText ? p : { ...p, q: qText, page: 1 })), 300); return () => clearTimeout(t); }, [qText]);
  const query = toQuery(f);
  const [data, reload, { error, loading }] = useData('/expenses' + qs(query));
  const [editing, setEditing] = useState(initial?.add ? {} : null);
  const [detail, setDetail] = useState(null);
  const set = (patch) => setF(p => ({ ...p, page: 1, ...patch }));
  const toggleCat = (id) => set({ categories: f.categories.includes(id) ? f.categories.filter(x => x !== id) : [...f.categories, id] });
  const reset = () => { setQText(''); setF(blankFilters(meta.today)); };
  const p = meta.perms;
  const active = f.q || f.period !== 'all' || f.categories.length || f.method || f.amountMode !== 'any';
  const exportCsv = () => run(() => downloadFile('/expenses/export.csv' + qs({ ...query, page: '', pageSize: '' }), `school-expenditure-${todayISO()}.csv`), 'Download started');
  const remove = async (r) => {
    const reason = window.prompt(`Delete "${r.title}" (${inr(r.amount)})?\nThe record is kept in the history and an administrator can restore it.\n\nReason (optional):`);
    if (reason === null) return;
    if (await run(() => del(`/expenses/${r.id}`, { reason }), 'Expense deleted')) reload();
  };
  const restore = async (r) => { if (await run(() => post(`/expenses/${r.id}/restore`), 'Expense restored')) reload(); };
  const fyOfDate = (d) => meta.years.find(y => d >= y.from && d <= y.to)?.fy ?? meta.currentFy;

  return (<div className="stack">
    <div className="card">
      <div className="row" style={{ marginBottom: 10 }}>
        <input type="search" placeholder="Search title, vendor, notes or reference…" value={qText} onChange={(e) => setQText(e.target.value)} style={{ flex: '1 1 240px' }} aria-label="Search expenses" />
        <select value={f.sort} onChange={(e) => set({ sort: e.target.value })} aria-label="Sort">{SORTS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        {p.add && !f.deleted && <button className="btn" onClick={() => setEditing({})}>＋ Add expense</button>}
      </div>
      <div className="filter-panel">
        <label>Period<select value={f.period} onChange={(e) => set({ period: e.target.value })}>{PERIODS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
        {['day', 'week', 'quarter'].includes(f.period) && <label>{f.period === 'day' ? 'Date' : `Any date in the ${f.period}`}<input type="date" value={f.date} max={meta.today} onChange={(e) => e.target.value && set({ date: e.target.value })} /></label>}
        {f.period === 'month' && <label>Month<input type="month" value={f.date.slice(0, 7)} max={meta.today.slice(0, 7)} onChange={(e) => e.target.value && set({ date: `${e.target.value}-01` })} /></label>}
        {f.period === 'year' && <label>Financial year<select value={fyOfDate(f.date)} onChange={(e) => set({ date: meta.years.find(y => y.fy === Number(e.target.value)).from })}>{meta.years.map(y => <option key={y.fy} value={y.fy}>FY {y.label}</option>)}</select></label>}
        {f.period === 'custom' && <><label>From<input type="date" value={f.from} max={f.to || meta.today} onChange={(e) => set({ from: e.target.value })} /></label>
          <label>To<input type="date" value={f.to} min={f.from} max={meta.today} onChange={(e) => set({ to: e.target.value })} /></label></>}
        <label>Amount<select value={f.amountMode} onChange={(e) => set({ amountMode: e.target.value })}>{AMOUNT_MODES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
        {f.amountMode !== 'any' && <label>{f.amountMode === 'between' ? 'Minimum ₹' : '₹'}<input type="number" min="0" step="0.01" inputMode="decimal" value={f.a1} onChange={(e) => set({ a1: e.target.value })} placeholder="e.g. 500" /></label>}
        {f.amountMode === 'between' && <label>Maximum ₹<input type="number" min="0" step="0.01" inputMode="decimal" value={f.a2} onChange={(e) => set({ a2: e.target.value })} placeholder="e.g. 50000" /></label>}
        <label>Payment method<select value={f.method} onChange={(e) => set({ method: e.target.value })}><option value="">All methods</option>{meta.methods.map(m => <option key={m}>{m}</option>)}</select></label>
      </div>
      <div className="row" style={{ marginTop: 10 }}>
        <span className="small muted" style={{ fontWeight: 600 }}>Categories:</span>
        <div className="chips">{meta.categories.filter(c => c.active || c.used).map(c => <button key={c.id} type="button" className={`chip ${f.categories.includes(c.id) ? 'on' : ''}`} onClick={() => toggleCat(c.id)} aria-pressed={f.categories.includes(c.id)}>
          <i className="viz-key" style={{ background: color(c.id) }} />{c.name}</button>)}</div>
      </div>
      <div className="row" style={{ marginTop: 10 }}>
        {active && <button className="btn sm ghost" onClick={reset}>✕ Clear filters</button>}
        {p.delete && <label className="row small" style={{ fontWeight: 600 }}><input type="checkbox" checked={f.deleted} onChange={(e) => set({ deleted: e.target.checked })} />Show deleted records</label>}
        <span className="spacer" />
        {p.export && <button className="btn sm secondary" onClick={exportCsv} disabled={!data?.count}>⬇ Download CSV (Excel)</button>}
      </div>
    </div>
    <ErrorBox error={error} />
    {data && <div className="grid-stats">
      <Stat label={f.deleted ? 'Deleted total' : 'Total for this selection'} icon="Σ" value={inr(data.total)} />
      <Stat label="Records" icon="🧾" value={data.count} />
      <Stat label="Average per record" icon="➗" value={inr(data.count ? Math.round(data.total / data.count * 100) / 100 : 0)} />
      <Stat label="Largest single expense" icon="⬆" value={inr(data.largest)} />
    </div>}
    {data && data.count > 0 && <div className="two-col">
      <div className="card"><h2>By category</h2><Donut items={donutItems(data.byCategory, color)} onSelect={(a) => set({ categories: [a.id] })} /></div>
      <div className="card"><h2>By month</h2><BarChart data={data.byMonth.map(m => ({ key: m.month, label: monShort(m.month), long: `${monLong(m.month)} · ${m.count} record(s)`, value: m.total }))} ariaLabel="Filtered expenditure by month" /></div>
    </div>}
    <div className="card flush">
      {loading && !data ? <div className="skeleton" style={{ margin: 14 }} /> : !data?.rows.length ? <Empty>{active ? 'No expenses match these filters.' : f.deleted ? 'No deleted records.' : 'No expenses recorded yet.'}</Empty> : <>
        <div className="table-wrap"><table>
          <thead><tr><th>Date</th><th>Expense</th><th>Category</th><th className="hide-sm">Payment</th><th className="num">Amount</th><th /></tr></thead>
          <tbody>{data.rows.map(r => <tr key={r.id}>
            <td className="nowrap">{fmtDate(r.expense_date)}</td>
            <td><button className="linklike" onClick={() => setDetail(r.id)}><b>{r.title}</b></button>{r.has_receipt && <span title="Receipt attached"> 📎</span>}
              <div className="small muted">{r.vendor || '—'}{r.deleted_at ? ` · deleted ${fmtDate(r.deleted_at)} by ${r.deleted_by_name || '—'}` : ''}</div></td>
            <td className="nowrap"><i className="viz-key" style={{ background: color(r.category_id), marginRight: 6 }} />{r.category}</td>
            <td className="hide-sm small">{r.payment_method}</td>
            <td className="num nowrap"><b>{inr(r.amount)}</b></td>
            <td className="nowrap right">
              <button className="btn sm ghost" onClick={() => setDetail(r.id)} aria-label="View">👁</button>
              {r.deleted_at ? (p.delete && <button className="btn sm secondary" onClick={() => restore(r)}>Restore</button>) : <>
                {p.edit && <button className="btn sm secondary" onClick={() => setEditing(r)}>Edit</button>}
                {p.delete && <button className="btn sm ghost" onClick={() => remove(r)} aria-label="Delete">🗑</button>}</>}
            </td>
          </tr>)}</tbody>
        </table></div>
        <Pager page={data.page} pages={data.pages} count={data.count} pageSize={data.pageSize} onPage={(n) => setF(x => ({ ...x, page: n }))} onSize={(n) => set({ pageSize: n })} />
      </>}
    </div>
    {editing && <ExpenseForm meta={meta} record={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />}
    {detail && <ExpenseDetail id={detail} meta={meta} onClose={() => setDetail(null)} onChanged={reload} onEdit={(r) => { setDetail(null); setEditing(r); }} />}
  </div>);
}
function Pager({ page, pages, count, pageSize, onPage, onSize }) {
  const from = (page - 1) * pageSize + 1, to = Math.min(count, page * pageSize);
  return (<div className="pager small">
    <span className="muted">{from}–{to} of {count}</span>
    {onSize && <select value={pageSize} onChange={(e) => onSize(Number(e.target.value))} aria-label="Rows per page" style={{ width: 'auto' }}>{[10, 20, 50, 100].map(n => <option key={n} value={n}>{n} / page</option>)}</select>}
    <button className="btn sm secondary" disabled={page <= 1} onClick={() => onPage(1)} aria-label="First page">«</button>
    <button className="btn sm secondary" disabled={page <= 1} onClick={() => onPage(page - 1)}>‹ Prev</button>
    <span>Page {page} of {pages}</span>
    <button className="btn sm secondary" disabled={page >= pages} onClick={() => onPage(page + 1)}>Next ›</button>
    <button className="btn sm secondary" disabled={page >= pages} onClick={() => onPage(pages)} aria-label="Last page">»</button>
  </div>);
}

// ------------------------------------------------------------------------ add / edit
function ExpenseForm({ meta, record, onClose, onSaved }) {
  const isEdit = !!record.id;
  const [v, setV] = useState(() => isEdit
    ? { title: record.title, category_id: record.category_id, amount: String(record.amount), expense_date: record.expense_date, payment_method: record.payment_method, vendor: record.vendor || '', reference_no: record.reference_no || '', description: record.description || '' }
    : { title: '', category_id: '', amount: '', expense_date: meta.today, payment_method: meta.methods[0], vendor: '', reference_no: '', description: '' });
  const [file, setFile] = useState(null);
  const [removeReceipt, setRemoveReceipt] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setV(p => ({ ...p, [k]: e.target.value }));
  const cats = meta.categories.filter(c => c.active || c.id === record.category_id);

  const validate = () => {
    if (!v.title.trim()) return 'Enter a title for the expense';
    if (!v.category_id) return 'Choose a category';
    if (!/^\d+(\.\d{1,2})?$/.test(String(v.amount).trim()) || Number(v.amount) <= 0) return 'Enter an amount greater than zero, with at most 2 decimal places';
    if (Number(v.amount) > 1e9) return 'Amount is too large (maximum ₹100 crore)';
    if (!v.expense_date) return 'Choose the date of expenditure';
    if (v.expense_date > meta.today) return 'The date of expenditure cannot be in the future';
    if (file && !/\.(pdf|jpe?g|png)$/i.test(file.name)) return 'Receipts must be a PDF, JPG or PNG file';
    if (file && file.size > MAX_RECEIPT_MB * 1024 * 1024) return `The receipt is too large (max ${MAX_RECEIPT_MB} MB)`;
    return '';
  };
  const save = async (e) => {
    e.preventDefault();
    const problem = validate(); setErr(problem); if (problem) return;
    setBusy(true);
    try {
      const body = { ...v, amount: String(v.amount).trim(), category_id: Number(v.category_id) };
      const saved = isEdit ? await put(`/expenses/${record.id}`, body) : await post('/expenses', body);
      if (removeReceipt && record.has_receipt && !file) await del(`/expenses/${saved.id}/receipt`);
      if (file) { const form = new FormData(); form.append('file', file); await api(`/expenses/${saved.id}/receipt`, { method: 'POST', form }); }
      toast(isEdit ? 'Expense updated' : 'Expense recorded');
      onSaved(saved);
    } catch (ex) { setErr(ex.message); } finally { setBusy(false); }
  };
  return (<Modal title={isEdit ? 'Edit expense' : 'Add expense'} onClose={onClose}
    footer={<><button className="btn secondary" onClick={onClose}>Cancel</button><button className="btn" form="exp-form" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button></>}>
    <form id="exp-form" className="form-grid" onSubmit={save} noValidate>
      {err && <div className="alert full" role="alert">{err}</div>}
      <label className="f full">Expense title *<input value={v.title} onChange={set('title')} maxLength={150} required placeholder="e.g. Electricity bill – November" /></label>
      <label className="f">Category *<select value={v.category_id} onChange={set('category_id')} required><option value="">— Select —</option>{cats.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
      <label className="f">Amount (₹) *<input type="number" inputMode="decimal" min="0.01" step="0.01" value={v.amount} onChange={set('amount')} required placeholder="0.00" /></label>
      <label className="f">Date of expenditure *<input type="date" value={v.expense_date} max={meta.today} onChange={set('expense_date')} required /></label>
      <label className="f">Payment method *<select value={v.payment_method} onChange={set('payment_method')}>{meta.methods.map(m => <option key={m}>{m}</option>)}</select></label>
      <label className="f">Vendor / recipient<input value={v.vendor} onChange={set('vendor')} maxLength={150} /></label>
      <label className="f">Bill / reference no.<input value={v.reference_no} onChange={set('reference_no')} maxLength={80} placeholder="Invoice, cheque or UTR no." /></label>
      <label className="f full">Description / notes<textarea value={v.description} onChange={set('description')} maxLength={2000} /></label>
      <div className="f full">Receipt or invoice (PDF, JPG or PNG, up to {MAX_RECEIPT_MB} MB)
        {isEdit && record.has_receipt && !removeReceipt && !file && <div className="row small"><span>📎 {record.receipt_name}</span><button type="button" className="btn sm ghost" onClick={() => setRemoveReceipt(true)}>Remove</button></div>}
        {removeReceipt && !file && <div className="small muted">The receipt will be removed when you save. <button type="button" className="btn sm ghost" onClick={() => setRemoveReceipt(false)}>Undo</button></div>}
        <input type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" onChange={(e) => setFile(e.target.files[0] || null)} />
        {file && <span className="small muted">{file.name} · {(file.size / 1024 / 1024).toFixed(2)} MB{isEdit && record.has_receipt ? ' (replaces the current receipt)' : ''}</span>}
      </div>
    </form>
  </Modal>);
}

// ------------------------------------------------------------------------ detail
const ACTION_LABEL = { created: 'Created', updated: 'Edited', deleted: 'Deleted', restored: 'Restored', receipt_added: 'Receipt attached', receipt_replaced: 'Receipt replaced', receipt_removed: 'Receipt removed',
  exported: 'Exported', category_added: 'Category added', category_changed: 'Category changed', category_deleted: 'Category deleted', access_changed: 'Access changed' };
const ACTION_TONE = { created: 'ok', updated: 'info', deleted: 'bad', restored: 'ok', exported: 'primary', access_changed: 'warn' };
function Details({ d }) {
  if (!d) return null;
  const fmt = (x) => (x == null || x === '' ? '—' : typeof x === 'boolean' ? (x ? 'Yes' : 'No') : typeof x === 'object' ? Object.entries(x).filter(([, y]) => y).map(([k]) => k).join(', ') || 'none' : String(x));
  return (<div className="small">{Object.entries(d).filter(([k]) => k !== 'filters').map(([k, x]) => <div key={k}>
    <span className="muted">{k}: </span>{Array.isArray(x) && x.length === 2 ? <><s className="muted">{fmt(x[0])}</s> → <b>{fmt(x[1])}</b></> : k === 'before' || k === 'after' ? fmt(x) : <b>{fmt(x)}</b>}
  </div>)}</div>);
}
function ExpenseDetail({ id, meta, onClose, onChanged, onEdit }) {
  const [r, , { error }] = useData(`/expenses/${id}`);
  return (<Modal title="Expense details" onClose={onClose} footer={<>
    {r && !r.deleted_at && meta.perms.edit && onEdit && <button className="btn secondary" onClick={() => onEdit(r)}>Edit</button>}
    <button className="btn" onClick={onClose}>Close</button></>}>
    <ErrorBox error={error} />
    {!r ? !error && <div className="skeleton" /> : <div className="stack">
      {r.deleted_at && <div className="alert">Deleted on {fmtDT(r.deleted_at)} by {r.deleted_by_name || '—'}. {meta.perms.delete && onChanged && <button className="btn sm" onClick={async () => { if (await run(() => post(`/expenses/${r.id}/restore`), 'Restored')) { onChanged(); onClose(); } }}>Restore</button>}</div>}
      <div className="row"><h2 style={{ margin: 0 }}>{r.title}</h2><span className="spacer" /><b style={{ fontSize: 20 }}>{inr(r.amount)}</b></div>
      <table className="kv"><tbody>
        {[['Category', r.category], ['Date', fmtDate(r.expense_date)], ['Payment method', r.payment_method], ['Vendor / recipient', r.vendor], ['Reference no.', r.reference_no], ['Description', r.description],
          ['Recorded by', `${r.created_by_name || '—'} · ${fmtDT(r.created_at)}`], ...(r.updated_at ? [['Last edited', `${r.updated_by_name || '—'} · ${fmtDT(r.updated_at)}`]] : [])]
          .map(([k, x]) => <tr key={k}><th>{k}</th><td style={{ whiteSpace: 'pre-wrap' }}>{x || '—'}</td></tr>)}
      </tbody></table>
      <div className="row"><b>Receipt:</b>{r.has_receipt ? <>
        <span className="small">📎 {r.receipt_name}</span>
        <button className="btn sm secondary" onClick={() => run(() => openFile(`/expenses/${r.id}/receipt`))}>View</button>
        <button className="btn sm secondary" onClick={() => run(() => downloadFile(`/expenses/${r.id}/receipt?download=1`, r.receipt_name))}>⬇ Download</button></> : <span className="muted small">None attached</span>}</div>
      <div><h3>History</h3>{r.history.map(h => <div key={h.id} className="feed-item" style={{ padding: '8px 0' }}>
        <div className="row small"><Badge tone={ACTION_TONE[h.action]}>{ACTION_LABEL[h.action] || h.action}</Badge><b>{h.user_name || '—'}</b><span className="muted">{fmtDT(h.at)}</span></div>
        {h.action === 'updated' && <Details d={h.details} />}{['deleted', 'receipt_added', 'receipt_replaced', 'receipt_removed'].includes(h.action) && <Details d={h.details} />}
      </div>)}</div>
    </div>}
  </Modal>);
}

// ======================================================================== reports
function Reports({ meta, color, initial }) {
  const [kind, setKind] = useState(initial?.kind || 'month');
  return (<div className="stack">
    <div className="seg" role="tablist"><button className={kind === 'month' ? 'on' : ''} onClick={() => setKind('month')}>Monthly report</button><button className={kind === 'year' ? 'on' : ''} onClick={() => setKind('year')}>Yearly report</button></div>
    {kind === 'month' ? <MonthReport meta={meta} color={color} initialMonth={initial?.month} /> : <YearReport meta={meta} color={color} />}
  </div>);
}
const changeCell = (pct) => (pct == null ? <span className="muted">new</span> : <span className={pct > 0 ? 'kpi-delta up' : pct < 0 ? 'kpi-delta down' : 'muted'}>{pct > 0 ? '+' : ''}{pct}%</span>);

function MonthReport({ meta, color, initialMonth }) {
  const [month, setMonth] = useState(initialMonth || meta.today.slice(0, 7));
  const [r, , { error, loading }] = useData(`/expenses/report/month?month=${month}`);
  const [print, setPrint] = useState(false);
  const step = (n) => { const d = new Date(`${month}-01T00:00:00Z`); d.setUTCMonth(d.getUTCMonth() + n); const m = d.toISOString().slice(0, 7); if (m <= meta.today.slice(0, 7)) setMonth(m); };
  return (<div className="stack">
    <div className="card row">
      <button className="btn sm secondary" onClick={() => step(-1)} aria-label="Previous month">‹</button>
      <input type="month" value={month} max={meta.today.slice(0, 7)} onChange={(e) => e.target.value && setMonth(e.target.value)} aria-label="Month" style={{ width: 'auto' }} />
      <button className="btn sm secondary" onClick={() => step(1)} disabled={month >= meta.today.slice(0, 7)} aria-label="Next month">›</button>
      <span className="spacer" />
      {r && meta.perms.export && <button className="btn sm secondary" onClick={() => run(() => downloadFile('/expenses/export.csv' + qs({ period: 'month', date: `${month}-01`, sort: 'old' }), `expenditure-${month}.csv`))}>⬇ CSV</button>}
      {r && meta.perms.export && <button className="btn sm" onClick={() => setPrint(true)}>🖨 Print / PDF</button>}
    </div>
    <ErrorBox error={error} />
    {loading && !r ? <Skeleton /> : r && <>
      <div className="grid-stats">
        <Stat label={`Total, ${monLong(r.month)}`} icon="Σ" value={inr(r.total)} />
        <Stat label="Transactions" icon="🧾" value={r.count} />
        <Kpi label={`${monLong(r.prevMonth)}`} icon="↔" value={inr(r.prevTotal)}><Delta pct={r.changePct} label="previous month" /></Kpi>
        <Stat label="Biggest category" icon="🏷" value={r.categories[0]?.total ? r.categories[0].name : '—'} />
      </div>
      {!r.count ? <div className="card"><Empty>No expenses recorded in {monLong(r.month)}.</Empty></div> : <>
        <div className="two-col">
          <div className="card"><h2>Category-wise breakdown</h2><Donut items={donutItems(r.categories, color)} /></div>
          <div className="card"><h2>Day by day</h2><BarChart data={r.daily.map(d => ({ key: d.date, label: String(+d.date.slice(8)), long: fmtDate(d.date), value: d.total }))} ariaLabel="Daily expenditure" /></div>
        </div>
        <div className="card flush"><div className="card-head" style={{ padding: '12px 14px' }}><h2 style={{ margin: 0 }}>Compared with {monLong(r.prevMonth)}</h2></div><CategoryTable rows={r.categories} total={r.total} prevLabel={monShort(r.prevMonth)} color={color} /></div>
        <div className="card flush"><div style={{ padding: '12px 14px' }}><h2 style={{ margin: 0 }}>Transactions</h2></div><TxTable rows={r.rows} /></div>
      </>}
      {print && <PrintModal title={`Monthly expenditure report: ${monLong(r.month)}`} printLabel="🖨 Print / Save as PDF" onClose={() => setPrint(false)}>
        <div className="print-page">
          <Letterhead title="Monthly Expenditure Report" subtitle={monLong(r.month)} />
          <div className="report-kpis"><div>Total<b>{inr(r.total)}</b></div><div>Transactions<b>{r.count}</b></div><div>{monLong(r.prevMonth)}<b>{inr(r.prevTotal)}</b></div><div>Change<b>{r.changePct == null ? '—' : `${r.changePct > 0 ? '+' : ''}${r.changePct}%`}</b></div></div>
          {r.count > 0 && <><h3>Category-wise breakdown</h3><CategoryTable rows={r.categories} total={r.total} prevLabel={monShort(r.prevMonth)} color={color} />
            <h3 style={{ marginTop: 12 }}>Transactions</h3><TxTable rows={r.rows} printMode /></>}
          <p className="small" style={{ marginTop: 14 }}>Generated on {docDate(meta.today)}. Deleted records are excluded.</p>
        </div>
      </PrintModal>}
    </>}
  </div>);
}

function YearReport({ meta, color }) {
  const [fy, setFy] = useState(meta.currentFy);
  const [r, , { error, loading }] = useData(`/expenses/report/year?fy=${fy}`);
  const [print, setPrint] = useState(false);
  const years = meta.years.length ? meta.years : [{ fy: meta.currentFy, label: String(meta.currentFy) }];
  const chart = r ? r.months.filter(m => !m.future || m.total).map(m => ({ key: m.month, label: monShort(m.month), long: monLong(m.month), value: m.total, prev: m.prev, flag: m.unusual, note: m.unusual ? 'Unusually high month' : '' })) : [];
  return (<div className="stack">
    <div className="card row">
      <select value={fy} onChange={(e) => setFy(Number(e.target.value))} aria-label="Financial year" style={{ width: 'auto' }}>{years.map(y => <option key={y.fy} value={y.fy}>FY {y.label}</option>)}</select>
      {r?.partial && <span className="badge info">Year in progress</span>}
      <span className="spacer" />
      {r && meta.perms.export && <button className="btn sm secondary" onClick={() => run(() => downloadFile('/expenses/export.csv' + qs({ period: 'custom', from: r.from, to: r.to, sort: 'old' }), `expenditure-FY-${r.label}.csv`))}>⬇ CSV</button>}
      {r && meta.perms.export && <button className="btn sm" onClick={() => setPrint(true)}>🖨 Print / PDF</button>}
    </div>
    <ErrorBox error={error} />
    {loading && !r ? <Skeleton /> : r && <>
      <div className="grid-stats">
        <Stat label={`Total, FY ${r.label}`} icon="Σ" value={inr(r.total)} />
        <Stat label="Transactions" icon="🧾" value={r.count} />
        <Kpi label={r.partial ? `FY ${r.prevLabel}, same months` : `FY ${r.prevLabel}`} icon="↔" value={inr(r.partial ? r.prevSamePeriod : r.prevTotal)}><Delta pct={r.changePct} label={`FY ${r.prevLabel}${r.partial ? ' (same months)' : ''}`} />{r.partial && <div className="kpi-delta muted">Whole year: {inr(r.prevTotal)}</div>}</Kpi>
        <Stat label="Monthly average" icon="➗" value={inr(r.mean || (r.total / Math.max(1, r.months.filter(m => !m.future).length)))} />
      </div>
      {!r.count ? <div className="card"><Empty>No expenses recorded in FY {r.label}.</Empty></div> : <>
        <div className="card"><div className="row"><h2 style={{ margin: 0 }}>Month-by-month</h2><span className="spacer" /><span className="small muted">▲ marks an unusually high month</span></div>
          <BarChart data={chart} name={`FY ${r.label}`} prevName={`FY ${r.prevLabel}`} ariaLabel="Monthly expenditure compared with the previous year" /></div>
        <div className="card"><h2>Unusually high spending</h2>
          {r.unusual.length ? <div className="stack">{r.unusual.map(u => <div key={u.month} className="unusual">
            <b>{monLong(u.month)}: {inr(u.total)}</b> <span className="badge warn">▲ {u.aboveAvgPct}% above the monthly average</span>
            {u.topCategory && <div className="small muted">Largest category that month: {u.topCategory.name} ({inr(u.topCategory.total)})</div>}
          </div>)}</div> : <p className="muted small" style={{ margin: 0 }}>No month stands out. A month is flagged when it is more than one standard deviation and at least 25% above the monthly average ({inr(r.mean)}); this needs three or more months with spending.</p>}
        </div>
        <div className="two-col">
          <div className="card"><h2>Category-wise annual expenditure</h2><Donut items={donutItems(r.categories, color)} /></div>
          <div className="card"><h2>Monthly trend vs previous year</h2><LineChart ariaLabel="Monthly trend" series={[
            { name: `FY ${r.label}`, color: 'var(--viz-1)', points: r.months.filter(m => !m.future).map(m => ({ label: monShort(m.month), long: monLong(m.month), value: m.total })) },
            { name: `FY ${r.prevLabel}`, color: 'var(--viz-2)', points: r.months.filter(m => !m.future).map(m => ({ label: monShort(m.month), value: m.prev })) }]} /></div>
        </div>
        <div className="card flush"><div style={{ padding: '12px 14px' }}><h2 style={{ margin: 0 }}>Categories compared with FY {r.prevLabel}</h2></div><CategoryTable rows={r.categories} total={r.total} prevLabel={`FY ${r.prevLabel}`} color={color} /></div>
        <div className="card flush"><div style={{ padding: '12px 14px' }}><h2 style={{ margin: 0 }}>Month-by-month table</h2></div><div className="table-wrap"><table>
          <thead><tr><th>Month</th><th className="num">Records</th><th className="num">FY {r.label}</th><th className="num">FY {r.prevLabel}</th><th className="num">Change</th></tr></thead>
          <tbody>{r.months.map(m => <tr key={m.month} className={m.unusual ? 'unusual' : ''}><td>{monLong(m.month)}{m.unusual && <span className="badge warn" style={{ marginLeft: 6 }}>▲ High</span>}{m.future && <span className="muted small"> (upcoming)</span>}</td>
            <td className="num">{m.count}</td><td className="num">{inr(m.total)}</td><td className="num">{inr(m.prev)}</td><td className="num">{m.future ? '—' : changeCell(m.prev ? Math.round((m.total - m.prev) / m.prev * 1000) / 10 : null)}</td></tr>)}
          <tr><th>Total{r.partial ? ' (change: same months)' : ''}</th><th className="num">{r.count}</th><th className="num">{inr(r.total)}</th><th className="num">{inr(r.prevTotal)}</th><th className="num">{changeCell(r.changePct)}</th></tr></tbody>
        </table></div></div>
        <div className="card flush"><div style={{ padding: '12px 14px' }}><h2 style={{ margin: 0 }}>Largest transactions</h2></div><TxTable rows={r.largest} /></div>
      </>}
      {print && <PrintModal title={`Yearly expenditure report: FY ${r.label}`} printLabel="🖨 Print / Save as PDF" onClose={() => setPrint(false)}>
        <div className="print-page">
          <Letterhead title="Annual Expenditure Report" subtitle={`Financial year ${r.label} (${docDate(r.from)} – ${docDate(r.to)})`} />
          <div className="report-kpis"><div>Total<b>{inr(r.total)}</b></div><div>Transactions<b>{r.count}</b></div><div>FY {r.prevLabel}{r.partial ? ' (same months)' : ''}<b>{inr(r.partial ? r.prevSamePeriod : r.prevTotal)}</b></div><div>Change<b>{r.changePct == null ? '—' : `${r.changePct > 0 ? '+' : ''}${r.changePct}%`}</b></div></div>
          {r.count > 0 && <><BarChart data={chart} name={`FY ${r.label}`} prevName={`FY ${r.prevLabel}`} height={200} />
            <h3>Month-by-month</h3><table className="doc-table"><thead><tr><th>Month</th><th>Records</th><th>FY {r.label}</th><th>FY {r.prevLabel}</th></tr></thead>
              <tbody>{r.months.map(m => <tr key={m.month}><td>{monLong(m.month)}{m.unusual ? ' ▲ unusually high' : ''}</td><td>{m.count}</td><td>{inr(m.total)}</td><td>{inr(m.prev)}</td></tr>)}
                <tr><th>Total</th><th>{r.count}</th><th>{inr(r.total)}</th><th>{inr(r.prevTotal)}</th></tr></tbody></table>
            <h3 style={{ marginTop: 12 }}>Category-wise</h3><CategoryTable rows={r.categories} total={r.total} prevLabel={`FY ${r.prevLabel}`} color={color} />
            {r.unusual.length > 0 && <><h3 style={{ marginTop: 12 }}>Months with unusually high spending</h3><ul>{r.unusual.map(u => <li key={u.month}>{monLong(u.month)}: {inr(u.total)} ({u.aboveAvgPct}% above average){u.topCategory ? `, mainly ${u.topCategory.name}` : ''}</li>)}</ul></>}
            <h3 style={{ marginTop: 12 }}>Largest transactions</h3><TxTable rows={r.largest} printMode /></>}
          <p className="small" style={{ marginTop: 14 }}>Generated on {docDate(meta.today)}. Deleted records are excluded.</p>
        </div>
      </PrintModal>}
    </>}
  </div>);
}
function CategoryTable({ rows, total, prevLabel, color }) {
  return (<div className="table-wrap"><table className="doc-table-screen">
    <thead><tr><th>Category</th><th className="num">Records</th><th className="num">Amount</th><th className="num">Share</th><th className="num">{prevLabel}</th><th className="num">Change</th></tr></thead>
    <tbody>{rows.map(c => <tr key={c.id}><td><i className="viz-key" style={{ background: color(c.id), marginRight: 6 }} />{c.name}</td><td className="num">{c.count}</td><td className="num">{inr(c.total)}</td>
      <td className="num">{total ? Math.round(c.total / total * 1000) / 10 : 0}%</td><td className="num">{inr(c.prev)}</td><td className="num">{changeCell(c.changePct)}</td></tr>)}</tbody>
  </table></div>);
}
function TxTable({ rows, printMode }) {
  if (!rows.length) return <Empty />;
  return (<div className="table-wrap"><table className={printMode ? 'doc-table' : ''}>
    <thead><tr><th>Date</th><th>Expense</th><th>Category</th><th>Payment</th><th>Vendor</th><th className="num">Amount</th></tr></thead>
    <tbody>{rows.map(r => <tr key={r.id}><td className="nowrap">{fmtDate(r.expense_date)}</td><td>{r.title}{r.reference_no ? <div className="small muted">Ref: {r.reference_no}</div> : null}</td><td>{r.category}</td><td>{r.payment_method}</td><td>{r.vendor || '—'}</td><td className="num nowrap">{inr(r.amount)}</td></tr>)}
      <tr><th colSpan={5}>Total</th><th className="num">{inr(rows.reduce((a, r) => a + r.amount, 0))}</th></tr></tbody>
  </table></div>);
}

// ======================================================================== activity log
function ActivityLog() {
  const [page, setPage] = useState(1);
  const [action, setAction] = useState('');
  const [d, , { error, loading }] = useData('/expenses/log' + qs({ page, action }));
  return (<div className="stack">
    <div className="card row"><span className="small muted">Every change to financial records is recorded here and cannot be edited.</span><span className="spacer" />
      <select value={action} onChange={(e) => { setAction(e.target.value); setPage(1); }} aria-label="Filter by action" style={{ width: 'auto' }}><option value="">All actions</option>{Object.entries(ACTION_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
    <ErrorBox error={error} />
    <div className="card flush">{loading && !d ? <div className="skeleton" style={{ margin: 14 }} /> : !d?.rows.length ? <Empty>No activity yet.</Empty> : <>
      <div className="table-wrap"><table>
        <thead><tr><th>When</th><th>Who</th><th>Action</th><th>Record</th><th>Details</th></tr></thead>
        <tbody>{d.rows.map(l => <tr key={l.id}><td className="nowrap small">{fmtDT(l.at)}</td><td>{l.user_name || '—'}</td><td><Badge tone={ACTION_TONE[l.action]}>{ACTION_LABEL[l.action] || l.action}</Badge></td>
          <td>{l.expense_id ? <>#{l.expense_id} {l.title}</> : '—'}</td>
          <td>{l.action === 'exported' ? <span className="small">{l.details?.count} record(s) as {String(l.details?.format || '').toUpperCase()}</span> : <Details d={l.details} />}</td></tr>)}</tbody>
      </table></div>
      <Pager page={d.page} pages={d.pages} count={d.count} pageSize={30} onPage={setPage} />
    </>}</div>
  </div>);
}

// ======================================================================== settings (administrator)
function Settings({ meta, reloadMeta, color }) {
  const [name, setName] = useState('');
  const [access, reloadAccess, { error }] = useData('/expenses/access');
  const add = async (e) => { e.preventDefault(); if (await run(() => post('/expense-categories', { name }), 'Category added')) { setName(''); reloadMeta(); } };
  const rename = async (c) => { const n = window.prompt('New name for this category:', c.name); if (n && n.trim() !== c.name && await run(() => put(`/expense-categories/${c.id}`, { name: n }), 'Renamed')) reloadMeta(); };
  const toggle = async (c) => { if (await run(() => put(`/expense-categories/${c.id}`, { active: !c.active }), c.active ? 'Category turned off' : 'Category turned on')) reloadMeta(); };
  const remove = async (c) => { if (confirmDo(`Delete the category "${c.name}"?`) && await run(() => del(`/expense-categories/${c.id}`), 'Category deleted')) reloadMeta(); };
  const setPerm = async (u, key, val) => {
    const next = { ...u.perms, [key]: val };
    const body = { can_view: next.view, can_add: next.add, can_edit: next.edit, can_delete: next.delete, can_export: next.export };
    if (await run(() => put(`/expenses/access/${u.id}`, body), 'Access updated')) reloadAccess();
  };
  const resetPerm = async (u) => { if (await run(() => put(`/expenses/access/${u.id}`, { reset: true }), 'Back to default')) reloadAccess(); };
  const setYearStart = async (v) => { if (await run(() => put('/settings', { expense_year_start: v }), 'Financial year updated')) reloadMeta(); };
  return (<div className="stack">
    <div className="card"><h2>Expense categories</h2>
      <form className="row" onSubmit={add} style={{ marginBottom: 12 }}><input value={name} onChange={(e) => setName(e.target.value)} placeholder="New category name" maxLength={60} style={{ flex: '1 1 220px' }} /><button className="btn" disabled={!name.trim()}>＋ Add</button></form>
      <div className="table-wrap"><table><thead><tr><th>Category</th><th className="num">Records</th><th>Status</th><th /></tr></thead>
        <tbody>{meta.categories.map(c => <tr key={c.id}><td><i className="viz-key" style={{ background: color(c.id), marginRight: 8 }} />{c.name}</td><td className="num">{c.used}</td>
          <td>{c.active ? <Badge tone="ok">In use</Badge> : <Badge>Turned off</Badge>}</td>
          <td className="right nowrap"><button className="btn sm secondary" onClick={() => rename(c)}>Rename</button> <button className="btn sm secondary" onClick={() => toggle(c)}>{c.active ? 'Turn off' : 'Turn on'}</button> {!c.used && <button className="btn sm ghost" onClick={() => remove(c)} aria-label="Delete">🗑</button>}</td></tr>)}</tbody></table></div>
      <p className="small muted">A category with records cannot be deleted; turn it off instead so past records keep their category.</p>
    </div>
    <div className="card"><h2>Financial year</h2>
      <label className="row">Year starts in <select value={meta.yearStart} onChange={(e) => setYearStart(e.target.value)} style={{ width: 'auto' }}>
        {Array.from({ length: 12 }, (_, i) => <option key={i + 1} value={i + 1}>{new Date(2000, i, 1).toLocaleDateString('en-IN', { month: 'long' })}</option>)}</select></label>
      <p className="small muted">Used for yearly totals, quarters and the yearly report. Indian schools usually use April.</p>
    </div>
    <div className="card"><h2>Who can see and manage financial records</h2>
      <p className="small muted" style={{ marginTop: 0 }}>Administrators always have full access. Accountants can view, add, edit and export by default (not delete). Teachers and other staff have no access unless you grant it here.</p>
      <ErrorBox error={error} />
      {access && (!access.length ? <Empty>No staff accounts.</Empty> : <div className="table-wrap"><table>
        <thead><tr><th>Staff member</th>{['View', 'Add', 'Edit', 'Delete', 'Export'].map(h => <th key={h} className="right">{h}</th>)}<th /></tr></thead>
        <tbody>{access.map(u => <tr key={u.id}><td><b>{u.name}</b><div className="small muted">{u.role} · {u.username}{u.custom ? '' : ' · default'}</div></td>
          {['view', 'add', 'edit', 'delete', 'export'].map(k => <td key={k} className="right"><input type="checkbox" aria-label={`${k} for ${u.name}`} checked={!!u.perms[k]}
            disabled={k === 'view' && (u.perms.add || u.perms.edit || u.perms.delete || u.perms.export)} onChange={(e) => setPerm(u, k, e.target.checked)} /></td>)}
          <td className="right">{u.custom && <button className="btn sm ghost" onClick={() => resetPerm(u)}>Reset</button>}</td></tr>)}</tbody>
      </table></div>)}
    </div>
  </div>);
}
