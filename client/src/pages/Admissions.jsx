import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { get, post, fileUrl } from '../api.js';
import { useAuth, useData, Page, Field, Loading, run, fmtDate, todayISO } from '../ui.jsx';
import { PrintModal, StudentSearch, uploadPhoto } from '../components.jsx';
import { AdmissionFormDoc } from './Docs.jsx';
import { CredentialBox } from './Users.jsx';

/** All admission fields, grouped as on the printed form. */
export function admissionFields(structure, routes) {
  const classes = (structure?.classes || []).map(c => c.name);
  const sectionsOf = (form) => (structure?.classes || []).find(c => c.name === form.class)?.sections.map(s => s.name) || [];
  return [
    ['Admission', [
      { name: 'admission_no', label: 'Admission number', required: true, hint: 'Becomes the student login; parent login is "P" + admission no.' },
      { name: 'admission_date', label: 'Date of admission', type: 'date' },
      { name: 'class', label: 'Class', type: 'select', options: classes, required: true, resets: ['section'] },
      { name: 'section', label: 'Section', type: 'select', options: sectionsOf, required: true },
      { name: 'roll_no', label: 'Roll number' },
    ]],
    ['Student', [
      { name: 'name', label: 'Full name', required: true }, { name: 'dob', label: 'Date of birth', type: 'date' },
      { name: 'gender', label: 'Gender', type: 'select', options: [{ value: 'M', label: 'Male' }, { value: 'F', label: 'Female' }, { value: 'Other', label: 'Other' }] },
      { name: 'blood_group', label: 'Blood group', type: 'select', options: ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'] },
      { name: 'nationality', label: 'Nationality' }, { name: 'religion', label: 'Religion' },
      { name: 'category', label: 'Category', type: 'select', options: ['General', 'OBC', 'SC', 'ST', 'EWS'] },
      { name: 'mother_tongue', label: 'Mother tongue' }, { name: 'aadhaar_no', label: 'Aadhaar number' },
      { name: 'photo_url', label: 'Photo', render: (v, set) => <div className="row">{v && <img src={fileUrl(v)} alt="" width="40" height="40" style={{ borderRadius: 8, objectFit: 'cover' }} />}
        <input type="file" accept="image/*" onChange={async (e) => { const f = e.target.files[0]; if (f) { const r = await run(() => uploadPhoto(f)); if (r) set(r.url); } }} /></div> },
    ]],
    ['Parents / guardian', [
      { name: 'father_name', label: "Father's name" }, { name: 'father_occupation', label: "Father's occupation" }, { name: 'father_mobile', label: "Father's mobile", type: 'tel' },
      { name: 'mother_name', label: "Mother's name" }, { name: 'mother_occupation', label: "Mother's occupation" }, { name: 'mother_mobile', label: "Mother's mobile", type: 'tel' },
      { name: 'guardian_name', label: 'Guardian (if not parents)' }, { name: 'mobile', label: 'Primary mobile (for SMS / WhatsApp)', type: 'tel', required: true }, { name: 'email', label: 'Email', type: 'email' },
      { name: 'address', label: 'Residential address', type: 'textarea', full: true },
    ]],
    ['Previous school & other', [
      { name: 'previous_school', label: 'Previous school' }, { name: 'previous_class', label: 'Class passed there' },
      { name: 'route_no', label: 'School bus route', type: 'select', options: (routes || []).map(r => ({ value: r.route_no, label: `${r.route_no} – ${r.route_name || ''}` })), placeholder: 'No school transport' },
      { name: 'concession_pct', label: 'Fee concession (%)', type: 'number', min: 0, max: 100 },
      { name: 'medical_notes', label: 'Medical conditions / allergies', type: 'textarea', full: true },
    ]],
  ];
}

function NewAdmission({ onDone }) {
  const { structure } = useAuth();
  const loc = useLocation();
  const lead = loc.state?.lead;
  const [routes] = useData('/transport/routes');
  const blank = { admission_date: todayISO(), nationality: 'Indian', concession_pct: 0 };
  const [f, setF] = useState(blank);
  useEffect(() => {
    if (!lead) return;
    setF({ ...blank, name: lead.student_name, father_name: lead.parent_name, mobile: lead.phone, father_mobile: lead.phone, email: lead.email, address: lead.address,
      dob: lead.dob, gender: lead.gender, previous_school: lead.previous_school, class: (structure?.classes || []).some(c => c.name === lead.class_sought) ? lead.class_sought : '' });
  }, [lead?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const [done, setDone] = useState(null);
  const save = async (e) => {
    e.preventDefault();
    const r = await run(() => post('/students', { ...f, lead_id: lead?.id }), 'Admission saved – logins created');
    if (r) { const s = await get(`/students/${r.id}`).catch(() => ({ ...f, id: r.id })); setDone({ creds: [r.credentials.student, r.credentials.parent], student: s }); setF(blank); window.history.replaceState({}, ''); }
  };
  return (<form className="stack" onSubmit={save}>
    {lead && <div className="alert info">Converting the enquiry for <b>{lead.student_name}</b> – details filled in from the enquiry. The enquiry is marked “Admitted” when you save.</div>}
    {admissionFields(structure, routes).map(([g, fields]) => <div key={g} className="card"><h3>{g}</h3><div className="form-grid">
      {fields.map(fl => <Field key={fl.name} f={fl} value={f[fl.name]} form={f} onChange={(k, v) => setF(p => ({ ...p, [k]: v, ...Object.fromEntries((fl.resets || []).map(x => [x, ''])) }))} />)}</div></div>)}
    <div className="row"><div className="spacer" /><button className="btn">Save admission</button></div>
    {done && <CredentialBox creds={done.creds} onClose={() => { onDone(done.student); setDone(null); }} />}
  </form>);
}

function PrintForms({ print }) {
  const [rows] = useData('/students');
  const recent = (rows || []).filter(s => s.admission_date).sort((a, b) => (b.admission_date || '').localeCompare(a.admission_date || '') || b.id - a.id).slice(0, 25);
  return (<div className="stack">
    <div className="card row"><div style={{ flex: 1, minWidth: 260 }}><StudentSearch onPick={async (s) => { const full = await run(() => get(`/students/${s.id}`)); if (full) print(full); }} placeholder="Search any student to print their admission form" /></div>
      <button className="btn secondary" onClick={() => print(null)}>🖨 Print blank form</button></div>
    <div className="card flush"><div className="card-head"><b>Recent admissions</b></div>
      {!rows ? <Loading /> : <div className="table-wrap"><table><tbody>{recent.map(s => <tr key={s.id}><td className="nowrap">{fmtDate(s.admission_date)}</td>
        <td><b>{s.name}</b><div className="small muted">{s.admission_no} · {s.father_name || ''}</div></td><td>{s.class}-{s.section}</td>
        <td className="right"><button className="btn sm secondary" onClick={() => print(s)}>🖨 Admission form</button></td></tr>)}</tbody></table>
        {!recent.length && <div className="empty">No admissions yet.</div>}</div>}</div>
  </div>);
}

export default function Admissions() {
  const loc = useLocation();
  const nav = useNavigate();
  const [tab, setTab] = useState(loc.state?.lead ? 'new' : 'new');
  const [print, setPrint] = useState(undefined);
  return (<Page title="Admissions" sub="Admit new students and print fully filled admission forms"
    actions={<button className="btn secondary" onClick={() => nav('/leads')}>📇 Enquiries</button>}>
    <div className="tabs"><button className={tab === 'new' ? 'on' : ''} onClick={() => setTab('new')}>New admission</button><button className={tab === 'forms' ? 'on' : ''} onClick={() => setTab('forms')}>Print admission forms</button></div>
    {tab === 'new' ? <NewAdmission onDone={(s) => setPrint(s)} /> : <PrintForms print={setPrint} />}
    {print !== undefined && <PrintModal title={print ? `Admission form – ${print.name}` : 'Blank admission form'} onClose={() => setPrint(undefined)}>
      <AdmissionFormDoc s={print || {}} blank={!print} /></PrintModal>}
  </Page>);
}
