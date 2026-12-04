import { useEffect, useState } from 'react';
import { get, post, qs } from '../api.js';
import { useAuth, useAccess, useData, Page, Loading, ErrorBox, Badge, run, confirmDo, ClassPicker, fmtDate, todayISO } from '../ui.jsx';
import { PrintModal, StudentSearch } from '../components.jsx';
import { CertificateDoc } from './Docs.jsx';

const TYPES = ['Merit', 'Participation', 'Sports', 'Bonafide', 'Character', 'Custom'];
const EXTRA = [['event', 'Event / competition', 'text', 'e.g. Annual Sports Meet 2026'], ['position', 'Position / achievement', 'text', 'e.g. First Position'],
  ['date', 'Event date', 'date'], ['purpose', 'Purpose (bonafide)', 'text', 'e.g. passport application'], ['conduct', 'Conduct (character)', 'text', 'e.g. excellent']];
const TAGS = ['{name}', '{class}', '{father_name}', '{admission_no}', '{dob}', '{event}', '{position}', '{date}', '{he_she}', '{his_her}', '{academic_year}'];

function Issue({ onIssued }) {
  const acc = useAccess();
  const [tpl] = useData('/certificates/templates');
  const [f, setF] = useState({ type: 'Merit', title: '', body: '', extra: { date: todayISO() } });
  const [cls, setCls] = useState({ class: '', section: '' });
  const [classStudents, setClassStudents] = useState(null);
  const [chosen, setChosen] = useState({});
  useEffect(() => { if (tpl) setF(x => ({ ...x, title: tpl[x.type].title, body: tpl[x.type].body })); }, [tpl]);
  useEffect(() => { if (cls.class && cls.section) get('/students' + qs(cls)).then(setClassStudents).catch(() => setClassStudents([])); else setClassStudents(null); }, [cls.class, cls.section]);
  if (!tpl) return <Loading />;
  const setType = (type) => setF({ ...f, type, title: tpl[type].title, body: tpl[type].body });
  const used = EXTRA.filter(([k]) => f.body.includes(`{${k}}`));
  const ids = Object.keys(chosen).map(Number);
  const issue = async () => {
    const r = await run(() => post('/certificates/issue', { type: f.type, title: f.title, body: f.body, extra: f.extra, student_ids: ids }), (r) => `${r.issued.length} certificate(s) issued`);
    if (r) { setChosen({}); onIssued(r.issued.map(x => x.id)); }
  };
  return (<div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 440px), 1fr))', alignItems: 'start' }}>
    <div className="card stack">
      <h3 style={{ margin: 0 }}>1. Certificate</h3>
      <div className="seg">{TYPES.map(t => <button key={t} type="button" className={f.type === t ? 'on' : ''} onClick={() => setType(t)}>{t}</button>)}</div>
      <label className="f">Title<input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></label>
      <label className="f">Text<textarea rows={7} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} placeholder="Write the certificate text. Use the tags below to fill in each student's details." /></label>
      <div className="row small" style={{ gap: 4 }}>Insert:{TAGS.map(t => <button key={t} type="button" className="btn sm secondary" onClick={() => setF({ ...f, body: f.body + t })}>{t}</button>)}</div>
      {used.length > 0 && <div className="form-grid">{used.map(([k, l, type, ph]) => <label key={k} className="f">{l}<input type={type} value={f.extra[k] || ''} placeholder={ph} onChange={(e) => setF({ ...f, extra: { ...f.extra, [k]: e.target.value } })} /></label>)}</div>}
    </div>
    <div className="card stack">
      <h3 style={{ margin: 0 }}>2. Students</h3>
      <StudentSearch onPick={(s) => setChosen(c => ({ ...c, [s.id]: `${s.name} (${s.class}-${s.section})` }))} />
      <div className="small muted">…or pick from a class:</div>
      <div className="filters"><ClassPicker value={cls} onChange={setCls} only={acc.admin ? undefined : acc.linked} /></div>
      {classStudents && <div className="card flush" style={{ maxHeight: 230, overflowY: 'auto' }}>
        <label className="row small" style={{ padding: '6px 10px', borderBottom: '1px solid var(--border)', fontWeight: 700 }}><input type="checkbox"
          checked={classStudents.length > 0 && classStudents.every(s => chosen[s.id])} onChange={(e) => setChosen(c => { const n = { ...c }; classStudents.forEach(s => { if (e.target.checked) n[s.id] = `${s.name} (${s.class}-${s.section})`; else delete n[s.id]; }); return n; })} /> Whole class</label>
        {classStudents.map(s => <label key={s.id} className="row small" style={{ padding: '5px 10px' }}><input type="checkbox" checked={!!chosen[s.id]}
          onChange={(e) => setChosen(c => { const n = { ...c }; if (e.target.checked) n[s.id] = `${s.name} (${s.class}-${s.section})`; else delete n[s.id]; return n; })} />{s.roll_no && `${s.roll_no}. `}{s.name}</label>)}
      </div>}
      <div className="row" style={{ gap: 6 }}>{ids.map(id => <span key={id} className="badge primary">{chosen[id]}<button type="button" className="btn ghost" style={{ minHeight: 0, padding: '0 0 0 6px', color: 'inherit' }} aria-label="Remove"
        onClick={() => setChosen(c => { const n = { ...c }; delete n[id]; return n; })}>✕</button></span>)}</div>
      <div className="row"><span className="small muted">{ids.length} student{ids.length === 1 ? '' : 's'} selected</span><div className="spacer" />
        <button className="btn" disabled={!ids.length || !f.title.trim() || !f.body.trim()} onClick={issue}>Issue & print</button></div>
    </div>
  </div>);
}

function Register({ onPrint }) {
  const { user } = useAuth();
  const [q, setQ] = useState('');
  const [rows, reload] = useData('/certificates' + qs({ q }));
  return (<div className="stack">
    <input style={{ maxWidth: 320 }} placeholder="Search student / certificate no." value={q} onChange={(e) => setQ(e.target.value)} />
    {!rows ? <Loading /> : <div className="card flush"><div className="table-wrap"><table>
      <thead><tr><th>Certificate No.</th><th>Date</th><th>Student</th><th>Certificate</th><th>Issued by</th><th /></tr></thead>
      <tbody>{rows.map(c => <tr key={c.id} style={c.status === 'Cancelled' ? { opacity: 0.5 } : null}><td className="nowrap">{c.cert_no}</td><td className="nowrap">{fmtDate(c.issued_on)}</td>
        <td><b>{c.student_name}</b><div className="small muted">{c.admission_no} · {c.class}-{c.section}</div></td><td>{c.title}{c.status === 'Cancelled' && <> <Badge tone="bad">Cancelled</Badge></>}</td>
        <td className="small">{c.issued_by_name}</td>
        <td className="right nowrap"><button className="btn sm secondary" onClick={() => onPrint([c])}>View / print</button>{' '}
          {c.status !== 'Cancelled' && (user.role === 'admin' || c.issued_by === user.id) && <button className="btn sm ghost" onClick={async () => { if (confirmDo(`Cancel ${c.cert_no}?`) && await run(() => post(`/certificates/${c.id}/cancel`), 'Certificate cancelled')) reload(); }}>Cancel</button>}</td></tr>)}</tbody></table>
      {!rows.length && <div className="empty">No certificates issued yet.</div>}</div></div>}
  </div>);
}

function FamilyCertificates() {
  const [rows] = useData('/certificates/my');
  const [print, setPrint] = useState(null);
  if (!rows) return <Loading />;
  return (<Page title="Certificates" sub="Certificates issued to you by the school">
    {!rows.length ? <div className="card empty">No certificates yet.</div> : <div className="grid">{rows.map(c => <div key={c.id} className="card stack">
      <div className="row"><span style={{ fontSize: 28 }}>{c.layout === 'award' ? '🏆' : '📜'}</span><div><b>{c.title}</b><div className="small muted">{c.cert_no} · {fmtDate(c.issued_on)}</div></div></div>
      <button className="btn sm" onClick={() => setPrint([c])}>View & download</button></div>)}</div>}
    {print && <PrintModal title={print[0].title} landscape={print[0].layout === 'award'} onClose={() => setPrint(null)}>{print.map(c => <CertificateDoc key={c.id} c={c} />)}</PrintModal>}
  </Page>);
}

export default function Certificates() {
  const { user } = useAuth();
  const [tab, setTab] = useState('issue');
  const [print, setPrint] = useState(null);
  if (['student', 'parent'].includes(user.role)) return <FamilyCertificates />;
  const openIssued = async (ids) => { const list = await Promise.all(ids.map(id => get(`/certificates/${id}`).catch(() => null))); setPrint(list.filter(Boolean)); };
  return (<Page title="Certificates" sub="Make and issue merit, participation, sports, bonafide and character certificates">
    <div className="tabs"><button className={tab === 'issue' ? 'on' : ''} onClick={() => setTab('issue')}>Issue certificates</button><button className={tab === 'register' ? 'on' : ''} onClick={() => setTab('register')}>Certificates register</button></div>
    {tab === 'issue' ? <Issue onIssued={openIssued} /> : <Register onPrint={setPrint} />}
    {print && <PrintModal title={`${print.length} certificate${print.length === 1 ? '' : 's'}`} landscape={print.some(c => c.layout === 'award')} onClose={() => setPrint(null)}>
      {print.map(c => <CertificateDoc key={c.id} c={c} />)}</PrintModal>}
  </Page>);
}
