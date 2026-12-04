import { useState, useEffect } from 'react';
import { get, post, qs } from '../api.js';
import { useAuth, useAccess, useData, Page, Loading, ErrorBox, Badge, run, ClassPicker, fmtDate } from '../ui.jsx';
import { PrintModal } from '../components.jsx';
import { AdmitCardPages } from './Docs.jsx';

function FamilyAdmitCards() {
  const [cards, , { error }] = useData('/admit-cards/my');
  const [print, setPrint] = useState(null);
  if (error) return <ErrorBox error={error} />;
  if (!cards) return <Loading />;
  return (<Page title="Admit Card" sub="Admit cards issued by the class teacher for upcoming exams">
    {!cards.length ? <div className="card empty">No admit card has been issued yet. Your class teacher issues it before the exams.</div> :
      cards.map(c => <div key={c.exam.id} className="card row">
        <div style={{ flex: 1 }}><b>{c.exam.name}</b><div className="small muted">Issued on {fmtDate(c.issued_on)} · {c.papers.length} paper{c.papers.length === 1 ? '' : 's'}</div></div>
        <button className="btn" onClick={() => setPrint(c)}>View & print</button></div>)}
    {print && <PrintModal title={`Admit card – ${print.exam.name}`} onClose={() => setPrint(null)}><AdmitCardPages cards={[print]} /></PrintModal>}
  </Page>);
}

function StaffAdmitCards() {
  const acc = useAccess();
  const first = acc.classTeacher[0] || {};
  const [f, setF] = useState({ class: first.class || '', section: first.section || '', exam_id: acc.exams[acc.exams.length - 1]?.id || '' });
  const ready = f.class && f.section && f.exam_id;
  const [rows, reload, { error }] = useData(ready ? '/admit-cards' + qs(f) : null);
  const [sel, setSel] = useState(new Set());
  const [print, setPrint] = useState(null);
  useEffect(() => setSel(new Set()), [rows]);
  if (!acc.admin && !acc.classTeacher.length) return <Page title="Admit Cards"><div className="card empty">Only class teachers issue admit cards. You are not the class teacher of any section.</div></Page>;
  const chosen = [...sel];
  const issue = async () => { if (await run(() => post('/admit-cards/issue', { ...f, exam_id: Number(f.exam_id), student_ids: chosen }), (r) => `Admit card issued to ${r.issued} student(s)`)) reload(); };
  const revoke = async () => { if (await run(() => post('/admit-cards/revoke', { ...f, exam_id: Number(f.exam_id), student_ids: chosen }), 'Admit cards withdrawn')) reload(); };
  const doPrint = async (ids) => { const r = await run(() => get('/admit-cards/print' + qs({ exam_id: f.exam_id, student_ids: ids.join(',') }))); if (r) setPrint(r); };
  const issued = (rows || []).filter(r => r.issued_on);
  const exam = acc.exams.find(e => String(e.id) === String(f.exam_id));
  return (<Page title="Admit Cards" sub="Class teachers issue admit cards to the students of their class. Students & parents can then view and print them.">
    <div className="filters">
      <select value={f.exam_id} onChange={(e) => setF({ ...f, exam_id: e.target.value })} aria-label="Exam"><option value="">Exam</option>{acc.exams.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
      <ClassPicker value={f} onChange={(v) => setF({ ...f, ...v })} only={acc.admin ? undefined : acc.classTeacher} />
    </div>
    <ErrorBox error={error} />
    {!ready ? <div className="card empty">Choose the exam and your class.</div> : !rows ? <Loading /> : <div className="card flush">
      <div className="card-head"><b>{exam?.name} · {f.class}-{f.section}</b><Badge tone="ok">{`${issued.length} issued`}</Badge><Badge>{`${rows.length - issued.length} not issued`}</Badge><div className="spacer" />
        <button className="btn sm" disabled={!sel.size} onClick={issue}>✔ Issue selected</button>
        <button className="btn sm secondary" disabled={!sel.size} onClick={revoke}>Withdraw</button>
        <button className="btn sm secondary" disabled={!issued.length} onClick={() => doPrint(issued.map(r => r.id))}>🖨 Print all issued</button></div>
      <div className="table-wrap"><table><thead><tr>
        <th><input type="checkbox" aria-label="Select all" checked={!!rows.length && sel.size === rows.length} onChange={(e) => setSel(e.target.checked ? new Set(rows.map(r => r.id)) : new Set())} /></th>
        <th>Roll</th><th>Student</th><th>Father's name</th><th>Admit card</th><th /></tr></thead>
        <tbody>{rows.map(r => <tr key={r.id}><td><input type="checkbox" checked={sel.has(r.id)} aria-label={`Select ${r.name}`} onChange={(e) => setSel(s => { const n = new Set(s); e.target.checked ? n.add(r.id) : n.delete(r.id); return n; })} /></td>
          <td>{r.roll_no}</td><td><b>{r.name}</b><div className="small muted">{r.admission_no}</div></td><td>{r.father_name}</td>
          <td>{r.issued_on ? <><Badge tone="ok">Issued</Badge><div className="small muted">{fmtDate(r.issued_on)}</div></> : <Badge>Not issued</Badge>}</td>
          <td className="right">{r.issued_on && <button className="btn sm secondary" onClick={() => doPrint([r.id])}>Print</button>}</td></tr>)}</tbody></table>
        {!rows.length && <div className="empty">No students in this class.</div>}</div>
      <div className="card-head small muted">Tip: don't issue to students who are not eligible (e.g. short attendance or pending dues) – they will not see an admit card.</div>
    </div>}
    {print && <PrintModal title={`Admit cards – ${exam?.name}`} onClose={() => setPrint(null)}><AdmitCardPages cards={print} /></PrintModal>}
  </Page>);
}

export default function AdmitCards() { const { user } = useAuth(); return ['student', 'parent'].includes(user.role) ? <FamilyAdmitCards /> : <StaffAdmitCards />; }
