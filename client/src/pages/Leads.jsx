import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { get, post, put, del, qs } from '../api.js';
import { useAuth, useData, Page, Modal, Field, Loading, Badge, Stat, run, confirmDo, fmtDate, todayISO } from '../ui.jsx';
import { phoneLink, waLink } from '../components.jsx';

export const STATUSES = ['New', 'Contacted', 'Visit Scheduled', 'Visited', 'Form Issued', 'Admitted', 'Not Interested'];
export const SOURCES = ['Walk-in', 'Phone Call', 'Website', 'Social Media', 'Newspaper', 'Hoarding / Banner', 'Referral', 'School Event', 'Other'];
const TONE = { New: 'info', Contacted: 'primary', 'Visit Scheduled': 'warn', Visited: 'warn', 'Form Issued': 'warn', Admitted: 'ok', 'Not Interested': 'bad' };
const MODES = ['Call', 'Visit', 'WhatsApp', 'SMS', 'Email', 'Other'];

function leadFields(classes, staff) {
  return [
    { name: 'student_name', label: "Student's name", required: true }, { name: 'class_sought', label: 'Class sought', type: 'select', options: classes },
    { name: 'dob', label: 'Date of birth', type: 'date' }, { name: 'gender', label: 'Gender', type: 'select', options: [{ value: 'M', label: 'Male' }, { value: 'F', label: 'Female' }] },
    { name: 'parent_name', label: "Parent's name" }, { name: 'phone', label: 'Mobile', type: 'tel', required: true }, { name: 'alt_phone', label: 'Alternate mobile', type: 'tel' },
    { name: 'email', label: 'Email', type: 'email' }, { name: 'previous_school', label: 'Current / previous school' },
    { name: 'source', label: 'How did they hear about us?', type: 'select', options: SOURCES, noBlank: true }, { name: 'status', label: 'Status', type: 'select', options: STATUSES, noBlank: true },
    { name: 'next_followup', label: 'Next follow-up', type: 'date' }, { name: 'assigned_to', label: 'Assigned to', type: 'select', options: staff.map(s => ({ value: s.id, label: s.name })), placeholder: 'Nobody' },
    { name: 'address', label: 'Address', type: 'textarea', full: true }, { name: 'notes', label: 'Notes', type: 'textarea', full: true },
  ];
}

function LeadDetail({ id, classes, staff, onClose, onChanged }) {
  const nav = useNavigate();
  const [l, reload] = useData(`/leads/${id}`, [id]);
  const [edit, setEdit] = useState(null);
  const [fu, setFu] = useState({ mode: 'Call', note: '', status: '', next_followup: '' });
  if (!l) return <Modal title="Enquiry" onClose={onClose}><Loading /></Modal>;
  const saveEdit = async (e) => { e.preventDefault(); const { history, followups, last_contact, assigned_to_name, created_by_name, ...b } = edit; if (await run(() => put(`/leads/${id}`, b), 'Saved')) { setEdit(null); reload(); onChanged(); } };
  const logFu = async (e) => { e.preventDefault(); if (await run(() => post(`/leads/${id}/followups`, { ...fu, status: fu.status || undefined }), 'Follow-up saved')) { setFu({ mode: 'Call', note: '', status: '', next_followup: '' }); reload(); onChanged(); } };
  const overdue = l.next_followup && l.next_followup < todayISO() && !['Admitted', 'Not Interested'].includes(l.status);
  return (<Modal title={`${l.student_name}${l.class_sought ? ` · Class ${l.class_sought}` : ''}`} onClose={onClose} wide
    footer={<>{l.status !== 'Admitted' && <button className="btn ok" onClick={() => nav('/admissions', { state: { lead: l } })}>🎓 Convert to admission</button>}
      <button className="btn secondary" onClick={() => setEdit(edit ? null : { ...l })}>{edit ? 'Close editing' : '✎ Edit details'}</button><div className="spacer" />
      <button className="btn ghost" onClick={async () => { if (confirmDo('Delete this enquiry?') && await run(() => del(`/leads/${id}`), 'Deleted')) { onChanged(); onClose(); } }}>🗑</button></>}>
    <div className="stack">
      <div className="row"><Badge tone={TONE[l.status]}>{l.status}</Badge><Badge>{l.source}</Badge>
        {l.next_followup && <Badge tone={overdue ? 'bad' : 'warn'}>{`Follow up ${fmtDate(l.next_followup)}`}</Badge>}<div className="spacer" />
        <a className="btn sm secondary" href={phoneLink(l.phone)}>📞 Call</a>
        <a className="btn sm ok" href={waLink(l.phone, `Dear ${l.parent_name || 'Parent'}, thank you for your enquiry about admission for ${l.student_name}. `)} target="_blank" rel="noreferrer">🟢 WhatsApp</a></div>
      {edit ? <form className="form-grid" onSubmit={saveEdit}>{leadFields(classes, staff).map(f => <Field key={f.name} f={f} value={edit[f.name]} onChange={(k, v) => setEdit({ ...edit, [k]: v })} />)}
        <div><button className="btn">Save</button></div></form> :
        <div className="form-grid small">
          <div><span className="muted">Parent</span><br /><b>{l.parent_name || '—'}</b></div><div><span className="muted">Mobile</span><br /><b>{l.phone}</b>{l.alt_phone && ` / ${l.alt_phone}`}</div>
          <div><span className="muted">Email</span><br /><b>{l.email || '—'}</b></div><div><span className="muted">Date of birth</span><br /><b>{l.dob ? fmtDate(l.dob) : '—'}</b></div>
          <div><span className="muted">Current school</span><br /><b>{l.previous_school || '—'}</b></div><div><span className="muted">Assigned to</span><br /><b>{l.assigned_to_name || '—'}</b></div>
          <div><span className="muted">Enquired on</span><br /><b>{fmtDate(l.created_at)}</b></div><div><span className="muted">Address</span><br /><b>{l.address || '—'}</b></div>
          {l.notes && <div className="full"><span className="muted">Notes</span><br />{l.notes}</div>}
        </div>}
      <form className="card stack" onSubmit={logFu} style={{ background: 'var(--surface-2)' }}>
        <b>Log a follow-up</b>
        <div className="form-grid">
          <label className="f">How<select value={fu.mode} onChange={(e) => setFu({ ...fu, mode: e.target.value })}>{MODES.map(m => <option key={m}>{m}</option>)}</select></label>
          <label className="f">New status<select value={fu.status} onChange={(e) => setFu({ ...fu, status: e.target.value })}><option value="">(no change)</option>{STATUSES.map(s => <option key={s}>{s}</option>)}</select></label>
          <label className="f">Next follow-up<input type="date" min={todayISO()} value={fu.next_followup} onChange={(e) => setFu({ ...fu, next_followup: e.target.value })} /></label>
          <label className="f full">What happened?<input value={fu.note} onChange={(e) => setFu({ ...fu, note: e.target.value })} placeholder="e.g. Parent will visit on Saturday with documents" /></label>
        </div>
        <div><button className="btn sm">Save follow-up</button></div>
      </form>
      <div><b>History</b>{!l.history.length ? <div className="small muted">No follow-ups yet.</div> :
        <div className="stack" style={{ marginTop: 6, gap: 6 }}>{l.history.map(h => <div key={h.id} className="card" style={{ padding: 10 }}>
          <div className="row small"><b>{fmtDate(h.date)}</b><Badge>{h.mode}</Badge>{h.status_after && <Badge tone={TONE[h.status_after]}>{h.status_after}</Badge>}<div className="spacer" /><span className="muted">{h.by_name}</span></div>
          {h.note && <div style={{ marginTop: 4 }}>{h.note}</div>}{h.next_followup && <div className="small muted">Next follow-up: {fmtDate(h.next_followup)}</div>}</div>)}</div>}</div>
    </div>
  </Modal>);
}

export default function Leads() {
  const { structure } = useAuth();
  const classes = (structure?.classes || []).map(c => c.name);
  const [f, setF] = useState({ status: 'Open', source: '', class: '', q: '', due: '' });
  const [rows, reload] = useData('/leads' + qs(f));
  const [stats, reloadStats] = useData('/leads/stats');
  const [staffList] = useData('/users/staff');
  const staff = (staffList || []).filter(s => ['admin', 'accountant', 'teacher'].includes(s.role));
  const [open, setOpen] = useState(null);
  const [add, setAdd] = useState(null);
  const refresh = () => { reload(); reloadStats(); };
  const t = todayISO();
  const create = async (e) => { e.preventDefault(); if (await run(() => post('/leads', add), 'Enquiry added')) { setAdd(null); refresh(); } };
  const publicLink = `${window.location.origin}${window.location.pathname}#/enquiry`;
  return (<Page title="Leads & Enquiries" sub="Every admission enquiry in one place – follow up and turn enquiries into admissions"
    actions={<button className="btn" onClick={() => setAdd({ source: 'Walk-in', status: 'New', next_followup: t })}>＋ Add enquiry</button>}>
    {stats && <div className="grid-stats">
      <Stat label="Open enquiries" value={stats.open} icon="📇" />
      <button type="button" className="card stat" style={{ textAlign: 'left', cursor: 'pointer', font: 'inherit', color: 'inherit' }} onClick={() => setF({ ...f, status: 'Open', due: 'today' })}>
        <span className="ic">📞</span><div className="v" style={{ color: stats.due_today + stats.overdue ? 'var(--bad)' : undefined }}>{stats.due_today + stats.overdue}</div><div className="l">Follow-ups due ({stats.overdue} overdue)</div></button>
      <Stat label="New this month" value={stats.this_month} icon="🆕" />
      <Stat label={`Admitted (${stats.conversion}% conversion)`} value={stats.admitted} icon="🎓" tone="ok" />
    </div>}
    <div className="filters">
      <select value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })} aria-label="Status"><option value="Open">Open enquiries</option><option value="">All</option>{STATUSES.map(s => <option key={s}>{s}</option>)}</select>
      <select value={f.source} onChange={(e) => setF({ ...f, source: e.target.value })} aria-label="Source"><option value="">All sources</option>{SOURCES.map(s => <option key={s}>{s}</option>)}</select>
      <select value={f.class} onChange={(e) => setF({ ...f, class: e.target.value })} aria-label="Class sought"><option value="">All classes</option>{classes.map(c => <option key={c} value={c}>Class {c}</option>)}</select>
      <input placeholder="Search name / phone" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} />
      <label className="row small" style={{ flex: 'none' }}><input type="checkbox" checked={f.due === 'today'} onChange={(e) => setF({ ...f, due: e.target.checked ? 'today' : '' })} /> Due for follow-up</label>
    </div>
    {!rows ? <Loading /> : <div className="card flush"><div className="table-wrap"><table>
      <thead><tr><th>Student</th><th>Class</th><th>Parent</th><th>Source</th><th>Status</th><th>Next follow-up</th><th className="hide-sm">Last contact</th><th /></tr></thead>
      <tbody>{rows.map(l => { const late = l.next_followup && l.next_followup < t && !['Admitted', 'Not Interested'].includes(l.status);
        return (<tr key={l.id} onClick={() => setOpen(l.id)} style={{ cursor: 'pointer' }}>
          <td><b>{l.student_name}</b><div className="small muted">Enquired {fmtDate(l.created_at)}</div></td><td>{l.class_sought || '—'}</td>
          <td>{l.parent_name || '—'}<div className="small"><a href={phoneLink(l.phone)} onClick={(e) => e.stopPropagation()}>{l.phone}</a></div></td>
          <td className="small">{l.source}</td><td><Badge tone={TONE[l.status]}>{l.status}</Badge></td>
          <td className="nowrap" style={{ color: late ? 'var(--bad)' : undefined, fontWeight: late || l.next_followup === t ? 700 : 400 }}>{l.next_followup ? (l.next_followup === t ? 'Today' : fmtDate(l.next_followup)) : '—'}{late && ' (overdue)'}</td>
          <td className="hide-sm small">{l.last_contact ? fmtDate(l.last_contact) : 'Never'}{l.followups > 0 && ` · ${l.followups}×`}</td>
          <td className="right nowrap" onClick={(e) => e.stopPropagation()}><a className="btn sm secondary" href={phoneLink(l.phone)} aria-label="Call">📞</a>{' '}
            <a className="btn sm ok" href={waLink(l.phone)} target="_blank" rel="noreferrer" aria-label="WhatsApp">🟢</a></td></tr>); })}</tbody></table>
      {!rows.length && <div className="empty">No enquiries match.</div>}</div></div>}
    {stats && <div className="grid">
      <div className="card flush"><div className="card-head"><b>Where enquiries come from</b></div><table><tbody>{stats.by_source.map(s => <tr key={s.source}><td>{s.source}</td><td className="num">{s.count} enquir{s.count === 1 ? 'y' : 'ies'}</td><td className="num">{s.admitted || 0} admitted</td></tr>)}</tbody></table>
        {!stats.by_source.length && <div className="empty">No enquiries yet.</div>}</div>
      <div className="card stack"><b>Online enquiry form</b><div className="small muted">Share this link on your website, WhatsApp or social media. Enquiries arrive here automatically (source: Website).</div>
        <div className="row"><input readOnly value={publicLink} onFocus={(e) => e.target.select()} aria-label="Enquiry form link" /><button className="btn sm secondary" onClick={() => navigator.clipboard?.writeText(publicLink)}>Copy</button></div></div>
    </div>}
    {open && <LeadDetail id={open} classes={classes} staff={staff} onClose={() => setOpen(null)} onChanged={refresh} />}
    {add && <Modal title="New enquiry" onClose={() => setAdd(null)} wide footer={<button className="btn" form="leadf">Save enquiry</button>}>
      <form id="leadf" className="form-grid" onSubmit={create}>{leadFields(classes, staff).map(fl => <Field key={fl.name} f={fl} value={add[fl.name]} onChange={(k, v) => setAdd({ ...add, [k]: v })} />)}</form></Modal>}
  </Page>);
}
