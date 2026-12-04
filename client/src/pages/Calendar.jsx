import { useMemo, useState } from 'react';
import { post, put, del, qs } from '../api.js';
import { useAuth, useData, Page, Modal, Loading, ErrorBox, Badge, run, confirmDo, todayISO } from '../ui.jsx';
import { AudiencePicker, docDate } from '../components.jsx';

const TYPES = ['Holiday', 'Event', 'Exam', 'PTM', 'Vacation', 'Other'];
const COLORS = { Holiday: '#dc2626', Vacation: '#ea580c', Event: '#2563eb', Exam: '#7c3aed', PTM: '#0d9488', Other: '#64748b' };
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function EntryForm({ entry, date, onClose, onSaved }) {
  const [f, setF] = useState(entry ? { ...entry } : { title: '', type: 'Holiday', start_date: date || todayISO(), end_date: date || todayISO(), description: '', audience: { type: 'school' }, staff_holiday: true });
  const save = async (e) => {
    e.preventDefault();
    const body = { title: f.title, type: f.type, start_date: f.start_date, end_date: f.end_date || f.start_date, description: f.description, audience: f.audience, staff_holiday: ['Holiday', 'Vacation'].includes(f.type) && f.staff_holiday };
    if (await run(() => (entry ? put(`/calendar/${entry.id}`, body) : post('/calendar', body)), entry ? 'Updated' : 'Added to the calendar')) onSaved();
  };
  return (<Modal title={entry ? 'Edit calendar entry' : 'Add to calendar'} onClose={onClose} wide
    footer={<>{entry && <button className="btn danger" onClick={async () => { if (confirmDo(`Delete "${entry.title}"?`) && await run(() => del(`/calendar/${entry.id}`), 'Deleted')) onSaved(); }}>Delete</button>}
      <div className="spacer" /><button className="btn secondary" onClick={onClose}>Cancel</button><button className="btn" form="calf">Save</button></>}>
    <form id="calf" className="stack" onSubmit={save}>
      <div className="form-grid">
        <label className="f">Title *<input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} required placeholder="e.g. Diwali Holidays" /></label>
        <label className="f">Type<select value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}>{TYPES.map(t => <option key={t}>{t}</option>)}</select></label>
        <label className="f">From *<input type="date" value={f.start_date} onChange={(e) => setF({ ...f, start_date: e.target.value, end_date: f.end_date < e.target.value ? e.target.value : f.end_date })} required /></label>
        <label className="f">To<input type="date" value={f.end_date} min={f.start_date} onChange={(e) => setF({ ...f, end_date: e.target.value })} /></label>
        <label className="f full">Details<textarea value={f.description || ''} onChange={(e) => setF({ ...f, description: e.target.value })} /></label>
      </div>
      {['Holiday', 'Vacation'].includes(f.type) && <label className="row small"><input type="checkbox" checked={!!f.staff_holiday} onChange={(e) => setF({ ...f, staff_holiday: e.target.checked })} /> Also a holiday for staff (payroll treats these days as non-working days)</label>}
      <div><b className="small muted">For</b><div style={{ marginTop: 6 }}><AudiencePicker value={f.audience} onChange={(audience) => setF({ ...f, audience })} allowStudents={false} /></div></div>
    </form>
  </Modal>);
}

export default function Calendar() {
  const { user } = useAuth();
  const admin = user.role === 'admin';
  const [month, setMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const from = iso(new Date(month.getFullYear(), month.getMonth(), 1)), to = iso(new Date(month.getFullYear(), month.getMonth() + 1, 0));
  const [rows, reload, { error }] = useData('/calendar' + qs({ from, to }));
  const [form, setForm] = useState(null);
  const [show, setShow] = useState(null);
  const cells = useMemo(() => {
    const first = new Date(month.getFullYear(), month.getMonth(), 1);
    const start = new Date(first); start.setDate(1 - ((first.getDay() + 6) % 7)); // weeks start on Monday
    return [...Array(42)].map((_, k) => { const d = new Date(start); d.setDate(start.getDate() + k); return d; });
  }, [month]);
  const on = (d) => (rows || []).filter(e => e.start_date <= iso(d) && e.end_date >= iso(d));
  const today = todayISO();
  const label = month.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  return (<Page title="School Calendar" sub={admin ? 'Mark holidays, events, exams and PTMs. Students, parents and staff see this calendar.' : 'Holidays, events and exams'}
    actions={admin && <button className="btn" onClick={() => setForm({})}>＋ Add holiday / event</button>}>
    <div className="row"><button className="btn secondary" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} aria-label="Previous month">←</button>
      <h2 style={{ margin: 0, minWidth: 170, textAlign: 'center' }}>{label}</h2>
      <button className="btn secondary" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} aria-label="Next month">→</button>
      <button className="btn ghost sm" onClick={() => { const d = new Date(); setMonth(new Date(d.getFullYear(), d.getMonth(), 1)); }}>Today</button>
      <div className="spacer" /><div className="row small" style={{ gap: 10 }}>{TYPES.map(t => <span key={t} className="row" style={{ gap: 4 }}><span style={{ width: 10, height: 10, borderRadius: 3, background: COLORS[t] }} />{t}</span>)}</div></div>
    <ErrorBox error={error} />
    {!rows ? <Loading /> : <>
      <div className="card flush" style={{ overflowX: 'auto' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(44px, 1fr))', minWidth: 330 }}>
          {DAYS.map(d => <div key={d} className="small muted" style={{ padding: '8px 6px', fontWeight: 700, borderBottom: '1px solid var(--border)', textAlign: 'center' }}>{d}</div>)}
          {cells.map((d, k) => {
            const inMonth = d.getMonth() === month.getMonth(), list = on(d), sunday = d.getDay() === 0;
            return (<div key={k} onClick={() => admin && inMonth && setForm({ date: iso(d) })}
              style={{ minHeight: 84, padding: 4, borderRight: '1px solid var(--border)', borderBottom: '1px solid var(--border)', opacity: inMonth ? 1 : 0.4,
                background: list.some(e => ['Holiday', 'Vacation'].includes(e.type)) ? 'color-mix(in srgb, #dc2626 8%, var(--surface))' : 'var(--surface)', cursor: admin && inMonth ? 'pointer' : 'default' }}>
              <div style={{ fontWeight: 700, fontSize: 12, color: iso(d) === today ? '#fff' : sunday ? '#dc2626' : 'inherit', background: iso(d) === today ? 'var(--primary-2)' : 'none', borderRadius: 99, width: 22, height: 22, display: 'grid', placeItems: 'center' }}>{d.getDate()}</div>
              {list.slice(0, 3).map(e => <button key={e.id} type="button" onClick={(ev) => { ev.stopPropagation(); setShow(e); }} title={e.title}
                style={{ display: 'block', width: '100%', textAlign: 'left', border: 0, borderRadius: 4, marginTop: 2, padding: '1px 4px', fontSize: 11, color: '#fff', background: COLORS[e.type] || COLORS.Other, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', cursor: 'pointer', font: 'inherit', fontWeight: 600 }}>{e.title}</button>)}
              {list.length > 3 && <div className="small muted">+{list.length - 3} more</div>}
            </div>);
          })}
        </div>
      </div>
      <div className="card flush"><div className="card-head"><b>{label}</b><span className="small muted">{rows.length} entr{rows.length === 1 ? 'y' : 'ies'}</span></div>
        <table><tbody>{rows.map(e => <tr key={e.id} onClick={() => setShow(e)} style={{ cursor: 'pointer' }}>
          <td className="nowrap" style={{ width: 170 }}>{docDate(e.start_date)}{e.end_date !== e.start_date && <> – {docDate(e.end_date)}</>}</td>
          <td><span className="badge" style={{ background: COLORS[e.type], color: '#fff', border: 0 }}>{e.type}</span> <b>{e.title}</b>{e.description && <div className="small muted">{e.description}</div>}</td>
          <td className="small muted hide-sm">{e.audience_label}</td></tr>)}</tbody></table>
        {!rows.length && <div className="empty">Nothing marked this month.</div>}</div>
    </>}
    {show && !form && <Modal title={show.title} onClose={() => setShow(null)} footer={show.can_edit && <button className="btn" onClick={() => { setForm({ entry: show }); setShow(null); }}>Edit</button>}>
      <div className="stack"><div className="row"><span className="badge" style={{ background: COLORS[show.type], color: '#fff', border: 0 }}>{show.type}</span><Badge>{show.audience_label}</Badge></div>
        <div><b>{docDate(show.start_date)}{show.end_date !== show.start_date && ` – ${docDate(show.end_date)}`}</b></div>
        {show.description && <p style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{show.description}</p>}
        {show.source !== 'calendar' && <div className="small muted">{show.source === 'exams' ? 'From Exams of the Year' : 'From Events'}</div>}</div></Modal>}
    {form && <EntryForm entry={form.entry} date={form.date} onClose={() => setForm(null)} onSaved={() => { setForm(null); reload(); }} />}
  </Page>);
}
