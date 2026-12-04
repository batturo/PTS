// Public admission enquiry form (no login). Creates a lead for the school's front office.
import { useEffect, useState } from 'react';
import { get, post } from '../api.js';

export default function Enquiry({ school, onBack }) {
  const [classes, setClasses] = useState([]);
  const [f, setF] = useState({ student_name: '', class_sought: '', dob: '', parent_name: '', phone: '', email: '', address: '', previous_school: '', notes: '', website: '' });
  const [state, setState] = useState({ busy: false, err: '', done: false });
  useEffect(() => { get('/public/classes').then(setClasses).catch(() => {}); }, []);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault(); setState({ busy: true, err: '', done: false });
    try { await post('/public/enquiry', f); setState({ busy: false, err: '', done: true }); }
    catch (err) { setState({ busy: false, err: err.message, done: false }); }
  };
  return (<div className="login"><div className="card stack" style={{ width: 'min(560px, 100%)' }}>
    <div style={{ textAlign: 'center' }}><img src="./icon.svg" alt="" width="52" height="52" /><h1 style={{ marginTop: 6 }}>Admission Enquiry</h1>
      <div className="muted small">{school.school_name} · Session {school.academic_year}</div></div>
    {state.done ? <div className="stack" style={{ textAlign: 'center' }}><div style={{ fontSize: 44 }}>✅</div>
      <h2 style={{ margin: 0 }}>Thank you!</h2><div>We have received your enquiry for <b>{f.student_name}</b>. Our admissions office will call you on <b>{f.phone}</b> soon.</div>
      <button className="btn secondary" onClick={onBack}>Back to sign in</button></div> :
      <form className="stack" onSubmit={submit}>
        <div className="form-grid">
          <label className="f">Student's name *<input value={f.student_name} onChange={set('student_name')} required /></label>
          <label className="f">Admission sought for class<select value={f.class_sought} onChange={set('class_sought')}><option value="">— Select —</option>{classes.map(c => <option key={c} value={c}>Class {c}</option>)}</select></label>
          <label className="f">Date of birth<input type="date" value={f.dob} onChange={set('dob')} /></label>
          <label className="f">Parent's name *<input value={f.parent_name} onChange={set('parent_name')} required /></label>
          <label className="f">Mobile number *<input type="tel" inputMode="numeric" value={f.phone} onChange={set('phone')} required placeholder="10-digit mobile" /></label>
          <label className="f">Email<input type="email" value={f.email} onChange={set('email')} /></label>
          <label className="f full">Current school<input value={f.previous_school} onChange={set('previous_school')} /></label>
          <label className="f full">Address<textarea value={f.address} onChange={set('address')} /></label>
          <label className="f full">Questions / message<textarea value={f.notes} onChange={set('notes')} placeholder="e.g. Is school transport available from our area?" /></label>
          <label style={{ position: 'absolute', left: -9999 }} aria-hidden="true">Website<input tabIndex={-1} autoComplete="off" value={f.website} onChange={set('website')} /></label>
        </div>
        {state.err && <div className="alert">{state.err}</div>}
        <button className="btn" disabled={state.busy}>{state.busy ? 'Sending…' : 'Send enquiry'}</button>
        <button type="button" className="btn ghost sm" onClick={onBack}>← Back to sign in</button>
      </form>}
  </div></div>);
}
