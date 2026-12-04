import { useState } from 'react';
import { get, post } from '../api.js';
import { useAuth, useData, Page, Loading, Badge, run, confirmDo, fmtDate, inr } from '../ui.jsx';
import { PrintModal, StudentSearch } from '../components.jsx';
import { TCDoc, TC_ROWS } from './Docs.jsx';

function IssueTC({ onIssued }) {
  const { user } = useAuth();
  const [p, setP] = useState(null);
  const [data, setData] = useState({});
  const [opts, setOpts] = useState({ mark_left: true, allow_dues: false });
  const pick = async (s) => { const r = await run(() => get(`/tc/prefill/${s.id}`)); if (r) { setP(r); setData(r.data); setOpts({ mark_left: true, allow_dues: false }); } };
  const issue = async (e) => {
    e.preventDefault();
    const r = await run(() => post('/tc', { student_id: p.student.id, data, ...opts }), (r) => `TC ${r.tc_no} issued`);
    if (r) { setP(null); onIssued(r.id); }
  };
  return (<div className="stack">
    <div className="card"><b className="small muted">Student</b><div style={{ marginTop: 6 }}><StudentSearch onPick={pick} placeholder="Search the student leaving the school" /></div></div>
    {p && <form className="card stack" onSubmit={issue}>
      <div className="row"><div><h2 style={{ margin: 0 }}>{p.student.name}</h2><div className="small muted">Adm. {p.student.admission_no} · Class {p.student.class}-{p.student.section}</div></div><div className="spacer" />
        {p.dues > 0 ? <Badge tone="bad">{`Fees due: ${inr(p.dues)}`}</Badge> : <Badge tone="ok">No fees due</Badge>}</div>
      {p.existing_tc && <div className="alert">A TC ({p.existing_tc}) is already issued to this student. Cancel it in the register to issue a new one.</div>}
      {p.dues > 0 && <div className="alert">{inr(p.dues)} fees are pending. Collect them in Fees → Fee Entry before issuing the TC.
        {user.role === 'admin' ? ' As administrator you may still issue it.' : ' Only an administrator can issue a TC with dues pending.'}</div>}
      <div className="small muted">Filled in from the school records – check and correct anything before issuing.</div>
      <div className="form-grid">{TC_ROWS.map(([k, l, t], i) => <label key={k} className={`f ${['last_exam', 'subjects', 'remarks', 'reason'].includes(k) ? 'full' : ''}`}>
        {i + 1}. {l}<input type={t === 'date' ? 'date' : 'text'} value={data[k] ?? ''} onChange={(e) => setData({ ...data, [k]: e.target.value })}
          required={['student_name', 'father_name', 'dob', 'issue_date', 'reason'].includes(k)} /></label>)}</div>
      <label className="row small"><input type="checkbox" checked={opts.mark_left} onChange={(e) => setOpts({ ...opts, mark_left: e.target.checked })} /> Mark the student as left and disable the student & parent logins</label>
      {user.role === 'admin' && p.dues > 0 && <label className="row small"><input type="checkbox" checked={opts.allow_dues} onChange={(e) => setOpts({ ...opts, allow_dues: e.target.checked })} /> Issue despite pending dues</label>}
      <div className="row"><div className="spacer" /><button className="btn" disabled={!!p.existing_tc || (p.dues > 0 && !opts.allow_dues)}>Issue TC & print</button></div>
    </form>}
  </div>);
}

export default function TransferCerts() {
  const { user } = useAuth();
  const [tab, setTab] = useState('issue');
  const [rows, reload] = useData('/tc', [tab]);
  const [print, setPrint] = useState(null);
  const open = async (id) => { const r = await run(() => get(`/tc/${id}`)); if (r) setPrint(r); };
  const cancel = async (t) => {
    if (!confirmDo(`Cancel ${t.tc_no}?`)) return;
    const reactivate = confirmDo(`Should ${t.student_name} be marked as studying in the school again (logins re-enabled)?`);
    if (await run(() => post(`/tc/${t.id}/cancel`, { reactivate }), 'TC cancelled')) reload();
  };
  return (<Page title="Transfer Certificates" sub="Issue school leaving certificates (TC) – filled in automatically from the student's records">
    <div className="tabs"><button className={tab === 'issue' ? 'on' : ''} onClick={() => setTab('issue')}>Issue TC</button><button className={tab === 'register' ? 'on' : ''} onClick={() => setTab('register')}>TC register</button></div>
    {tab === 'issue' ? <IssueTC onIssued={(id) => { reload(); open(id); }} /> : !rows ? <Loading /> : <div className="card flush"><div className="table-wrap"><table>
      <thead><tr><th>TC No.</th><th>Issued</th><th>Student</th><th>Reason</th><th>Status</th><th /></tr></thead>
      <tbody>{rows.map(t => <tr key={t.id}><td className="nowrap">{t.tc_no}</td><td className="nowrap">{fmtDate(t.issued_on)}<div className="small muted">{t.issued_by_name}</div></td>
        <td><b>{t.student_name}</b><div className="small muted">{t.admission_no} · {t.class}-{t.section}</div></td><td className="small">{t.data.reason}</td>
        <td><Badge tone={t.status === 'Issued' ? 'ok' : 'bad'}>{t.status}</Badge></td>
        <td className="right nowrap"><button className="btn sm secondary" onClick={() => setPrint(t)}>Print</button>{' '}
          {user.role === 'admin' && t.status === 'Issued' && <button className="btn sm ghost" onClick={() => cancel(t)}>Cancel</button>}</td></tr>)}</tbody></table>
      {!rows.length && <div className="empty">No TCs issued yet.</div>}</div></div>}
    {print && <PrintModal title={`Transfer Certificate ${print.tc_no}`} onClose={() => setPrint(null)}><TCDoc tc={print} /></PrintModal>}
  </Page>);
}
