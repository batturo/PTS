// Camera attendance: the class teacher reviews what the camera saw, records parental consent, and the administrator manages devices.
import { useEffect, useState } from 'react';
import { post, put, del, qs } from '../api.js';
import { useAccess, useData, Page, Modal, Loading, ErrorBox, Badge, Field, run, ClassPicker, fmtDate, confirmDo } from '../ui.jsx';

const ST = [['P', 'Present'], ['A', 'Absent'], ['L', 'Leave'], ['H', 'Holiday']];
// The school's date (India time, like the server), even when the page is opened from another time zone.
const schoolToday = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
const pct = (n) => `${Math.round(n * 100)}%`;

export default function CameraAttendance() {
  const acc = useAccess();
  const [tab, setTab] = useState('review');
  const first = acc.classTeacher.find(p => p.class === '10' && p.section === 'A') || acc.classTeacher[0] || {};
  const [cls, setCls] = useState({ class: first.class || '', section: first.section || '' });
  if (!acc.admin && !acc.classTeacher.length) return <Page title="Camera Attendance"><div className="card empty">Only class teachers and administrators can review camera attendance.</div></Page>;
  const tabs = [['review', 'Review'], ['consent', 'Parent consent'], ...(acc.admin ? [['devices', 'Devices']] : [])];
  const picker = <ClassPicker value={cls} onChange={setCls} only={acc.admin ? undefined : acc.classTeacher} />;
  return (<Page title="Camera Attendance" sub="The camera suggests who is present. Nothing is saved until the class teacher confirms.">
    <div className="tabs" role="tablist">{tabs.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}</div>
    {tab === 'review' && <Review cls={cls} picker={picker} admin={acc.admin} />}
    {tab === 'consent' && <Consent cls={cls} picker={picker} />}
    {tab === 'devices' && <Devices />}
  </Page>);
}

function CameraCell({ r }) {
  const g = r.sighting;
  if (r.camera === 'no_consent') return <><Badge>No consent</Badge><div className="small muted">Mark by hand</div></>;
  if (r.camera === 'not_seen') return <><Badge tone="warn">Not seen</Badge><div className="small muted">Check in class</div></>;
  return <><Badge tone={r.camera === 'seen' ? 'ok' : 'warn'}>{r.camera === 'seen' ? `Seen ${g.time}` : 'Unsure'}</Badge>
    <div className="small muted">{r.camera === 'check' && `${g.time} · `}{pct(g.confidence)} match</div></>;
}

function Review({ cls, picker, admin }) {
  const [date, setDate] = useState(schoolToday());
  const ready = cls.class && cls.section;
  const [d, reload, { error, setData }] = useData(ready ? '/camera/review' + qs({ ...cls, date }) : null);
  const [marks, setMarks] = useState({});
  useEffect(() => { setData(null); }, [cls.class, cls.section, date, setData]);
  useEffect(() => { if (d) setMarks(Object.fromEntries(d.rows.map(r => [r.student_id, r.status || r.suggestion || '']))); }, [d]);
  const left = Object.values(marks).filter(v => !v).length;
  const isToday = date === schoolToday();

  const simulate = async () => { if (await run(() => post('/camera/simulate', cls), (r) => `${r.accepted} simulated sightings sent`)) reload(); };
  const save = async () => {
    if (await run(() => post('/camera/confirm', { ...cls, date, records: Object.entries(marks).map(([student_id, status]) => ({ student_id: Number(student_id), status })) }),
      (r) => `Attendance saved for ${r.saved} students${r.left ? `, ${r.left} still unmarked` : ''}`)) reload();
  };
  return (<>
    <div className="filters">{picker}<input type="date" aria-label="Date" value={date} max={schoolToday()} onChange={(e) => e.target.value && setDate(e.target.value)} /></div>
    <ErrorBox error={error} />
    {d?.simulated && <div className="alert info">Demo: these sightings are simulated. No camera is connected and no face was scanned.</div>}
    {!ready ? <div className="card empty">Choose a class and section.</div> : !d ? (!error && <Loading />) : <div className="card flush">
      <div className="card-head"><b>{fmtDate(date)}</b><span className="small muted">{left ? `${left} left to mark` : 'Everyone is marked'}</span>
        <div className="spacer" />{admin && isToday && <button className="btn sm secondary" onClick={simulate}>Simulate camera</button>}</div>
      <div className="table-wrap"><table><thead><tr><th>Roll</th><th>Student</th><th>Camera</th><th>Attendance</th><th>Saved</th></tr></thead><tbody>
        {d.rows.map(r => <tr key={r.student_id}><td>{r.roll_no}</td><td>{r.name}<div className="small muted">{r.admission_no}</div></td>
          <td><CameraCell r={r} /></td>
          <td><div className="seg">{ST.map(([v, l]) => <button key={v} className={marks[r.student_id] === v ? 'on' : ''} aria-pressed={marks[r.student_id] === v} aria-label={`${r.name}: ${l}`} title={l}
            onClick={() => setMarks({ ...marks, [r.student_id]: v })}>{v}</button>)}</div></td>
          <td>{r.status ? <><Badge>{r.status}</Badge><div className="small muted">{r.source || 'Manual'}</div></> : <span className="muted">Not yet</span>}</td></tr>)}
      </tbody></table>{!d.rows.length && <div className="empty">No students in this class.</div>}</div>
      {!!d.rows.length && <div className="card-head"><span className="small muted">Matches below {pct(d.min_confidence)} are left for you to decide. Students who were not seen are never marked absent automatically.</span>
        <div className="spacer" /><button className="btn" onClick={save} disabled={left === d.rows.length}>Confirm attendance</button></div>}
    </div>}
  </>);
}

const CONSENT_TONE = { Given: 'ok', Declined: 'bad', Withdrawn: 'bad' };
function Consent({ cls, picker }) {
  const ready = cls.class && cls.section;
  const [rows, reload, { error }] = useData(ready ? '/camera/consents' + qs(cls) : null);
  const [form, setForm] = useState(null);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const save = async (e) => {
    e.preventDefault();
    if (await run(() => post('/camera/consents', form), 'Consent recorded')) { setForm(null); reload(); }
  };
  return (<>
    <div className="filters">{picker}</div>
    <ErrorBox error={error} />
    <div className="alert info">The camera may only recognise students whose parent has agreed. Everyone else is marked by hand, with no disadvantage.</div>
    {!ready ? <div className="card empty">Choose a class and section.</div> : !rows ? (!error && <Loading />) : <div className="card flush"><div className="table-wrap"><table>
      <thead><tr><th>Roll</th><th>Student</th><th>Consent</th><th>Parent / guardian</th><th>Recorded</th><th /></tr></thead>
      <tbody>{rows.map(r => <tr key={r.student_id}><td>{r.roll_no}</td><td>{r.name}<div className="small muted">{r.admission_no}</div></td>
        <td><Badge tone={CONSENT_TONE[r.status]}>{r.status || 'Not asked'}</Badge></td>
        <td>{r.guardian_name || '—'}{r.method && <div className="small muted">{r.method}</div>}</td>
        <td>{r.consent_date ? fmtDate(r.consent_date) : '—'}{r.recorded_by && <div className="small muted">by {r.recorded_by}</div>}</td>
        <td><button className="btn sm secondary" onClick={() => setForm({ student_id: r.student_id, name: r.name, was: r.status, status: '', guardian_name: r.guardian_name || r.father_name || r.mother_name || '', method: 'Signed form', consent_date: schoolToday() })}>{r.status ? 'Change' : 'Record'}</button></td></tr>)}</tbody>
    </table>{!rows.length && <div className="empty">No students in this class.</div>}</div></div>}
    {form && <Modal title={`Consent: ${form.name}`} onClose={() => setForm(null)} footer={<><button className="btn secondary" onClick={() => setForm(null)}>Cancel</button><button className="btn" form="consent-form">Save</button></>}>
      <form id="consent-form" onSubmit={save} className="form-grid">
        <Field f={{ name: 'status', label: "Parent's answer", type: 'select', required: true, options: form.was === 'Given' ? ['Given', 'Withdrawn'] : ['Given', 'Declined'] }} value={form.status} onChange={set} />
        <Field f={{ name: 'guardian_name', label: 'Parent / guardian name', required: true }} value={form.guardian_name} onChange={set} />
        <Field f={{ name: 'method', label: 'How they answered', type: 'select', required: true, noBlank: true, options: ['Signed form', 'Email', 'In person'] }} value={form.method} onChange={set} />
        <Field f={{ name: 'consent_date', label: 'Date', type: 'date', required: true, max: schoolToday() }} value={form.consent_date} onChange={set} />
        {form.status === 'Withdrawn' && <div className="alert full">This deletes the student's camera sightings from PTS and takes them off the device's list. Attendance already confirmed stays.</div>}
      </form></Modal>}
  </>);
}

function Devices() {
  const [d, reload, { error }] = useData('/camera/devices');
  const [form, setForm] = useState(null);
  const [key, setKey] = useState(null);
  const [min, setMin] = useState('');
  useEffect(() => { if (d) setMin(String(Math.round(d.min_confidence * 100))); }, [d]);
  if (error) return <ErrorBox error={error} />;
  if (!d) return <Loading />;
  const add = async (e) => { e.preventDefault(); const r = await run(() => post('/camera/devices', form)); if (r) { setForm(null); setKey(r.key); reload(); } };
  const toggle = async (x) => { if (await run(() => put(`/camera/devices/${x.id}`, { active: !x.active }), x.active ? 'Device disabled' : 'Device enabled')) reload(); };
  const remove = async (x) => { if (confirmDo(`Remove "${x.name}"? Its sightings are deleted. Confirmed attendance stays.`) && await run(() => del(`/camera/devices/${x.id}`), 'Device removed')) reload(); };
  const saveMin = async (e) => { e.preventDefault(); if (await run(() => put('/camera/settings', { min_confidence: Number(min) / 100 }), 'Saved')) reload(); };
  return (<>
    <div className="card flush"><div className="card-head"><b>Camera devices</b><div className="spacer" /><button className="btn sm" onClick={() => setForm({ name: '', location: '' })}>Add device</button></div>
      <div className="table-wrap"><table><thead><tr><th>Device</th><th>Status</th><th>Last contact</th><th className="num">Sightings today</th><th /></tr></thead><tbody>
        {d.devices.map(x => <tr key={x.id}><td>{x.name}<div className="small muted">{x.location}{x.key_hint && ` · key ends in ${x.key_hint}`}</div></td>
          <td><Badge tone={x.simulated ? 'info' : x.active ? 'ok' : ''}>{x.simulated ? 'Simulated' : x.active ? 'Active' : 'Disabled'}</Badge></td>
          <td>{x.last_seen_at ? new Date(x.last_seen_at.replace(' ', 'T') + 'Z').toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : 'Never'}</td><td className="num">{x.today}</td>
          <td><div className="row">{!x.simulated && <button className="btn sm secondary" onClick={() => toggle(x)}>{x.active ? 'Disable' : 'Enable'}</button>}<button className="btn sm secondary" onClick={() => remove(x)}>Remove</button></div></td></tr>)}
      </tbody></table>{!d.devices.length && <div className="empty">No camera device yet. Use “Simulate camera” on the Review tab for a demo.</div>}</div></div>
    <form className="card row" onSubmit={saveMin}><label className="f">Suggest “present” from this match level (%)<input type="number" min="50" max="100" required value={min} onChange={(e) => setMin(e.target.value)} /></label><button className="btn secondary">Save</button></form>
    <div className="small muted">PTS stores only the student, time and match level, never images or face data. Sightings are deleted after {d.keep_days} days.</div>
    {form && <Modal title="Add a camera device" onClose={() => setForm(null)} footer={<><button className="btn secondary" onClick={() => setForm(null)}>Cancel</button><button className="btn" form="device-form">Add device</button></>}>
      <form id="device-form" onSubmit={add} className="form-grid">
        <Field f={{ name: 'name', label: 'Name', required: true, placeholder: 'Main gate' }} value={form.name} onChange={(k, v) => setForm({ ...form, [k]: v })} />
        <Field f={{ name: 'location', label: 'Location' }} value={form.location} onChange={(k, v) => setForm({ ...form, [k]: v })} />
        <div className="alert info full">Adding a real device turns simulation off and deletes simulated sightings.</div>
      </form></Modal>}
    {key && <Modal title="Device key" onClose={() => setKey(null)} footer={<button className="btn" onClick={() => setKey(null)}>I have copied it</button>}>
      <p>Enter this key on the device. It is shown only once.</p><input readOnly value={key} aria-label="Device key" onFocus={(e) => e.target.select()} /></Modal>}
  </>);
}
