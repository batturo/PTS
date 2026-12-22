// Shared pieces for gallery, messages, calendar and documents.
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { get, qs, uploadFile } from './api.js';
import { useAuth, useAccess, Badge } from './ui.jsx';

/**
 * Who something is for. value: { type:'school' } | { type:'classes', targets:[{class, section}] } | { type:'students', ids, names }
 * Teachers only see the classes/sections they teach and cannot pick the whole school.
 */
export function AudiencePicker({ value, onChange, allowStudents = true, allowSchool = true }) {
  const { structure, user } = useAuth();
  const acc = useAccess();
  const teacher = user.role === 'teacher';
  const schoolOk = allowSchool && !teacher;
  const sections = (structure?.classes || []).map(c => ({ class: c.name, sections: c.sections.map(s => s.name).filter(sec => !teacher || acc.isLinked(c.name, sec)) }))
    .filter(c => c.sections.length);
  const type = value?.type || (schoolOk ? 'school' : 'classes');
  const targets = value?.targets || [];
  const has = (cls, sec) => targets.some(t => t.class === cls && (t.section || '') === (sec || ''));
  const wholeClassAllowed = (c) => !teacher || (structure.classes.find(x => x.name === c.class)?.sections.length === c.sections.length);
  const setTargets = (t) => onChange({ type: 'classes', targets: t });
  const toggleClass = (c) => {
    const others = targets.filter(t => t.class !== c.class);
    setTargets(has(c.class, '') ? others : [...others, { class: c.class, section: '' }]);
  };
  const toggleSection = (cls, sec) => {
    const others = targets.filter(t => !(t.class === cls && (t.section === sec || t.section === '')));
    setTargets(has(cls, sec) ? others : [...others, { class: cls, section: sec }]);
  };
  return (<div className="stack" style={{ gap: 10 }}>
    <div className="seg">
      {schoolOk && <button type="button" className={type === 'school' ? 'on' : ''} onClick={() => onChange({ type: 'school' })}>Whole school</button>}
      <button type="button" className={type === 'classes' ? 'on' : ''} onClick={() => onChange({ type: 'classes', targets: [] })}>Classes / sections</button>
      {allowStudents && <button type="button" className={type === 'students' ? 'on' : ''} onClick={() => onChange({ type: 'students', ids: [], names: {} })}>Individual students</button>}
    </div>
    {type === 'classes' && <div className="stack" style={{ gap: 6 }}>
      <div className="small muted">Tick whole classes or single sections – tick several for a group of classes.</div>
      <div style={{ display: 'grid', gap: 8, gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 210px), 1fr))' }}>
        {sections.map(c => <div key={c.class} className="card" style={{ padding: 10 }}>
          <label className="row small" style={{ fontWeight: 700, opacity: wholeClassAllowed(c) ? 1 : 0.5 }}>
            <input type="checkbox" disabled={!wholeClassAllowed(c)} checked={has(c.class, '')} onChange={() => toggleClass(c)} /> Class {c.class} (all sections)</label>
          <div className="row" style={{ gap: 10, marginTop: 4 }}>{c.sections.map(sec => <label key={sec} className="row small" style={{ gap: 4 }}>
            <input type="checkbox" checked={has(c.class, '') || has(c.class, sec)} disabled={has(c.class, '')} onChange={() => toggleSection(c.class, sec)} />{c.class}-{sec}</label>)}</div>
        </div>)}
      </div>
      {!sections.length && <div className="small muted">No classes available.</div>}
    </div>}
    {type === 'students' && <StudentChooser value={value} onChange={onChange} />}
  </div>);
}

function StudentChooser({ value, onChange }) {
  const ids = value.ids || [], names = value.names || {};
  return (<div className="stack" style={{ gap: 6 }}>
    <StudentSearch onPick={(s) => !ids.includes(s.id) && onChange({ type: 'students', ids: [...ids, s.id], names: { ...names, [s.id]: `${s.name} (${s.class}-${s.section})` } })} />
    <div className="row" style={{ gap: 6 }}>{ids.map(id => <span key={id} className="badge primary">{names[id] || `#${id}`}
      <button type="button" className="btn ghost" style={{ minHeight: 0, padding: '0 0 0 6px', color: 'inherit' }} aria-label="Remove"
        onClick={() => onChange({ type: 'students', ids: ids.filter(x => x !== id), names })}>✕</button></span>)}
      {!ids.length && <span className="small muted">No students chosen yet.</span>}</div>
  </div>);
}

/** Search box returning a student (only students the user may reach). */
export function StudentSearch({ onPick, placeholder = 'Search student by name or admission no.', endpoint = '/students-lookup' }) {
  const [q, setQ] = useState('');
  const [list, setList] = useState(null);
  useEffect(() => {
    if (q.trim().length < 2) { setList(null); return; }
    const t = setTimeout(() => get(endpoint + qs({ q: q.trim() })).then(setList).catch(() => setList([])), 250);
    return () => clearTimeout(t);
  }, [q, endpoint]);
  return (<div style={{ position: 'relative' }}>
    <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} aria-label="Search student" />
    {list && <div className="card flush" style={{ position: 'absolute', left: 0, right: 0, zIndex: 20, marginTop: 4, maxHeight: 280, overflowY: 'auto' }}>
      {!list.length ? <div className="empty">No student found.</div> : list.map(s => <button key={s.id} type="button" onClick={() => { onPick(s); setQ(''); setList(null); }}
        style={{ display: 'block', width: '100%', textAlign: 'left', border: 0, borderBottom: '1px solid var(--border)', background: 'var(--surface)', padding: '8px 12px', font: 'inherit', color: 'inherit', cursor: 'pointer' }}>
        <b>{s.name}</b> <span className="small muted">· {s.admission_no} · {s.class}-{s.section} · {s.father_name || ''}</span>{s.active === 0 && <> <Badge tone="bad">Left</Badge></>}</button>)}
    </div>}
  </div>);
}

/** Shrinks a photo in the browser (longest side 1600px, JPEG) so uploads are fast and small. */
export async function compressImage(file, max = 1600, quality = 0.82) {
  if (!/^image\/(jpeg|png|webp|heic|heif)$/i.test(file.type) && !/\.(jpe?g|png|webp)$/i.test(file.name)) return file;
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return file;
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale); canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise(r => canvas.toBlob(r, 'image/jpeg', quality));
  if (!blob || blob.size >= file.size) return file;
  return new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' });
}
export async function uploadPhoto(file) { return uploadFile(await compressImage(file)); }

/** Full-screen print preview: children are printed pages (.print-page). */
export function PrintModal({ title, onClose, children, landscape, printLabel = '🖨 Print' }) {
  useEffect(() => { const h = (e) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h); }, [onClose]);
  useEffect(() => { document.body.classList.add('has-modal'); return () => { if (!document.querySelector('body > .modal-bg')) document.body.classList.remove('has-modal'); }; }, []);
  // rendered at the end of <body> so that printing shows only these pages
  return createPortal(<div className="modal-bg print-root" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
    <div className="modal wide" style={{ width: landscape ? 'min(1180px, 100%)' : 'min(900px, 100%)' }} role="dialog" aria-label={title}>
      <div className="modal-h"><h2>{title}</h2><button className="btn" onClick={() => window.print()}>{printLabel}</button><button className="btn ghost icon" onClick={onClose} aria-label="Close">✕</button></div>
      <div className="modal-b print-area" style={{ background: 'var(--surface-2)' }}>{children}</div>
    </div>
  </div>, document.body);
}

/** School letterhead used on printed documents. */
export function Letterhead({ title, subtitle }) {
  const { school } = useAuth();
  return (<div className="doc-head">
    <img src="./icon.svg" alt="" />
    <div><div className="doc-school">{school.school_name}</div><div className="doc-addr">{school.school_address}</div></div>
    {title && <div className="doc-title">{title}{subtitle && <small>{subtitle}</small>}</div>}
  </div>);
}

export const docDate = (d) => (d ? new Date(`${d.slice(0, 10)}T00:00:00`).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—');
export const phoneLink = (phone) => `tel:+${String(phone).replace(/\D/g, '').length === 10 ? '91' : ''}${String(phone).replace(/\D/g, '')}`;
export const waLink = (phone, text = '') => {
  const d = String(phone || '').replace(/\D/g, '');
  const n = d.length === 10 ? `91${d}` : d.length === 11 && d.startsWith('0') ? `91${d.slice(1)}` : d;
  return `https://wa.me/${n}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
};
export const smsLink = (phones, text = '') => `sms:${[].concat(phones).map(p => `+${p}`).join(',')}?&body=${encodeURIComponent(text)}`;
