// Career Counselling → Manage (administrators): courses & eligibility rules, exams, colleges, career areas,
// resources, the interest questionnaire, qualification labels and module usage.
import { useEffect, useMemo, useState } from 'react';
import { get, post, put, del } from '../api.js';
import { Modal, Loading, ErrorBox, Empty, Badge, run, confirmDo, fmtDate } from '../ui.jsx';
import { useCareer } from './Career.jsx';

const TABS = [['usage', 'Usage'], ['courses', 'Courses'], ['exams', 'Exams'], ['colleges', 'Colleges'], ['areas', 'Career areas'], ['resources', 'Resources'], ['questions', 'Questionnaire'], ['quals', 'Qualifications']];
const FIELDS = [['cls', 'Class'], ['stream', '10+2 stream'], ['grad', 'Graduation'], ['pg', 'Post graduation'], ['phd', 'Doctorate']];
const HAS = [['', '—'], ['has10', 'Class 10'], ['has12', 'Class 12'], ['hasGrad', 'Any graduation'], ['hasPG', 'Any post graduation'], ['hasPhD', 'Any doctorate']];
const LEVELS = [['after10', 'After Class 10'], ['after12', 'After Class 12'], ['afterGrad', 'After Graduation'], ['afterPG', 'After Post Graduation'], ['afterPhD', 'After Doctorate']];
const Pub = ({ on }) => (on ? <Badge tone="ok">Published</Badge> : <Badge>Hidden</Badge>);

export default function CareerAdmin() {
  const { reloadData } = useCareer();
  const [tab, setTab] = useState('usage');
  const [d, setD] = useState(null);
  const [error, setError] = useState('');
  const load = () => get('/career/admin/data').then(setD).catch(e => setError(e.message));
  useEffect(() => { load(); }, []);
  const changed = async () => { await load(); reloadData(); };
  if (error) return <ErrorBox error={error} />;
  if (!d) return <Loading />;
  const props = { d, changed };
  return (<div className="stack">
    <div className="page-head" style={{ marginBottom: 0 }}><div><h1>Manage Career Counselling</h1><div className="sub">Only administrators can change published content. Hidden items are not shown to students, parents or the public page.</div></div></div>
    <div className="seg" style={{ flexWrap: 'wrap' }}>{TABS.map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}</div>
    {tab === 'usage' && <Usage />}
    {tab === 'courses' && <CoursesAdmin {...props} />}
    {tab === 'exams' && <ExamsAdmin {...props} />}
    {tab === 'colleges' && <CollegesAdmin {...props} />}
    {tab === 'areas' && <AreasAdmin {...props} />}
    {tab === 'resources' && <ResourcesAdmin {...props} />}
    {tab === 'questions' && <QuestionsAdmin {...props} />}
    {tab === 'quals' && <QualsAdmin {...props} />}
  </div>);
}

function Usage() {
  const [u, setU] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { get('/career/admin/usage').then(setU).catch(e => setError(e.message)); }, []);
  if (error) return <ErrorBox error={error} />;
  if (!u) return <Loading />;
  const st = (v, l, ic) => <div className="card stat"><span className="ic">{ic}</span><div className="v">{v}</div><div className="l">{l}</div></div>;
  return (<div className="stack">
    <p className="small muted" style={{ margin: 0 }}>Totals only. Individual students' answers and results stay private to them.</p>
    <div className="grid-stats">{st(u.usersExploring, 'people using the module', '👥')}{st(u.courseViews, 'course page views', '👁')}{st(u.attempts.completed, 'questionnaires completed', '📝')}{st(u.attempts.inProgress, 'questionnaires in progress', '⏳')}
      {st(u.saved.reduce((a, s) => a + s.n, 0), 'items saved', '⭐')}</div>
    <div className="two-col" style={{ alignItems: 'start' }}>
      <div className="card"><h2>Most explored courses</h2>{!u.topCourses.length ? <Empty /> : <table><thead><tr><th>Course</th><th className="num">People</th><th className="num">Views</th></tr></thead>
        <tbody>{u.topCourses.map(c => <tr key={c.id}><td>{c.name}</td><td className="num">{c.users}</td><td className="num">{c.views}</td></tr>)}</tbody></table>}</div>
      <div className="card"><h2>Top suggested career areas</h2>{!u.topAreas.length ? <Empty /> : <table><tbody>{u.topAreas.map(a => <tr key={a.name}><td>{a.name}</td><td className="num">{a.n}</td></tr>)}</tbody></table>}
        <h3 style={{ marginTop: 14 }}>Users by role</h3>{!u.byRole.length ? <Empty /> : <div className="chips">{u.byRole.map(r => <span key={r.role} className="chip">{r.role}: {r.n}</span>)}</div>}</div>
    </div>
    <div className="two-col" style={{ alignItems: 'start' }}>
      <div className="card"><h2>Content</h2><table><tbody>{Object.entries({ Courses: u.content.courses, 'Hidden courses': u.content.unpublishedCourses, Exams: u.content.exams, Colleges: u.content.institutions, Cities: u.content.cities, Resources: u.content.resources, 'Published questions': u.content.questions }).map(([k, v]) => <tr key={k}><td>{k}</td><td className="num">{v}</td></tr>)}</tbody></table></div>
      <div className="card"><h2>Recent content changes</h2>{!u.recentChanges.length ? <Empty>No changes yet.</Empty> : <table><tbody>{u.recentChanges.map(c => <tr key={c.id}><td className="small nowrap">{fmtDate(c.at)}</td><td className="small">{c.user_name}</td><td className="small">{c.action} {c.entity} <span className="muted">{c.ref}</span></td></tr>)}</tbody></table>}</div>
    </div>
  </div>);
}

// ------------------------------------------------------------------------ courses
function ruleText(rule, d) {
  const lab = (f, c) => d.qualifications[f]?.find(o => o.id === c)?.short || d.qualifications[f]?.find(o => o.id === c)?.label || c;
  return (rule || []).map(alt => Object.entries(alt).map(([k, v]) => (k === 'has' ? HAS.find(h => h[0] === v)?.[1] : `${FIELDS.find(f => f[0] === k)?.[1]}: ${v.map(c => lab(k, c)).join(' / ')}`)).join(' AND ')).join('  OR  ');
}
function CoursesAdmin({ d, changed }) {
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState(null);
  const ql = q.toLowerCase();
  const rows = d.courses.filter(c => !ql || `${c.id} ${c.name}`.toLowerCase().includes(ql));
  const cat = Object.fromEntries(d.categories.map(c => [c.id, c]));
  const toggle = async (c) => { if (await run(() => put(`/career/admin/courses/${c.id}`, { published: !c.published }), c.published ? 'Course hidden' : 'Course published')) changed(); };
  const remove = async (c) => { if (confirmDo(`Delete ${c.name}? This cannot be undone.`) && await run(() => del(`/career/admin/courses/${c.id}`), 'Deleted')) changed(); };
  return (<div className="stack">
    <div className="row"><input type="search" placeholder="Search courses" value={q} onChange={(e) => setQ(e.target.value)} style={{ flex: '1 1 240px' }} /><button className="btn" onClick={() => setEditing({ levels: [], rule: [{}], exams: [], published: 1 })}>＋ Add course</button></div>
    <div className="card flush"><div className="table-wrap"><table>
      <thead><tr><th>Course</th><th>Area</th><th className="hide-sm">Eligibility</th><th>Status</th><th /></tr></thead>
      <tbody>{rows.map(c => <tr key={c.id}><td><b>{c.name}</b><div className="small muted">{c.id} · {c.dur}</div></td><td className="small">{cat[c.category] ? `${cat[c.category].icon} ${cat[c.category].name}` : '—'}</td>
        <td className="hide-sm small muted" style={{ maxWidth: 320 }}>{ruleText(c.rule, d)}</td><td><Pub on={c.published} /></td>
        <td className="right nowrap"><button className="btn sm secondary" onClick={() => setEditing({ ...c, _edit: true })}>Edit</button> <button className="btn sm ghost" onClick={() => toggle(c)}>{c.published ? 'Hide' : 'Publish'}</button>
          {!c.published && <button className="btn sm ghost" onClick={() => remove(c)} aria-label="Delete">🗑</button>}</td></tr>)}</tbody>
    </table></div></div>
    {editing && <CourseForm d={d} c={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); changed(); }} />}
  </div>);
}
function CodeChips({ field, d, value = [], onChange }) {
  return (<div className="chips">{d.qualifications[field].map(o => { const on = value.includes(o.id); return <button type="button" key={o.id} className={`chip ${on ? 'on' : ''}`} aria-pressed={on}
    onClick={() => onChange(on ? value.filter(x => x !== o.id) : [...value, o.id])}>{o.short || o.label}</button>; })}</div>);
}
function CourseForm({ d, c, onClose, onSaved }) {
  const [v, setV] = useState(() => ({ id: c.id || '', name: c.name || '', dur: c.dur || '', category: c.category || '', levels: c.levels || [], rule: (c.rule || [{}]).map(a => ({ ...a })), about: c.about || '', elig: c.elig || '', careers: c.careers || '',
    schoolNote: c.schoolNote || '', collegeTags: c.collegeTags || [], exams: (c.exams || []).map(e => ({ ...e })), published: c.published ?? 1, sort: c.sort ?? '' }));
  const [busy, setBusy] = useState(false);
  const set = (k, x) => setV(p => ({ ...p, [k]: x }));
  const setAlt = (i, patch) => set('rule', v.rule.map((a, n) => (n === i ? Object.fromEntries(Object.entries({ ...a, ...patch }).filter(([, x]) => (Array.isArray(x) ? x.length : x))) : a)));
  const [addExam, setAddExam] = useState('');
  const save = async (e) => {
    e.preventDefault(); setBusy(true);
    const body = { ...v, rule: v.rule.filter(a => Object.keys(a).length) };
    const ok = await run(() => (c._edit ? put(`/career/admin/courses/${c.id}`, body) : post('/career/admin/courses', body)), 'Course saved');
    setBusy(false); if (ok) onSaved();
  };
  return (<Modal wide title={c._edit ? `Edit ${c.name}` : 'Add course'} onClose={onClose} footer={<><button className="btn secondary" onClick={onClose}>Cancel</button><button className="btn" form="cc-course" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button></>}>
    <form id="cc-course" className="form-grid" onSubmit={save}>
      {!c._edit && <label className="f">Code *<input value={v.id} onChange={(e) => set('id', e.target.value.toLowerCase())} placeholder="e.g. bsc_forensic" required pattern="[a-z0-9_]{2,40}" /></label>}
      <label className="f full">Course name *<input value={v.name} onChange={(e) => set('name', e.target.value)} required /></label>
      <label className="f">Duration<input value={v.dur} onChange={(e) => set('dur', e.target.value)} placeholder="e.g. 3 years" /></label>
      <label className="f">Career area<select value={v.category} onChange={(e) => set('category', e.target.value)}><option value="">—</option>{d.categories.map(x => <option key={x.id} value={x.id}>{x.icon} {x.name}</option>)}</select></label>
      <div className="f full">Level(s) of study *<div className="chips">{LEVELS.map(([id, l]) => { const on = v.levels.includes(id); return <button type="button" key={id} className={`chip ${on ? 'on' : ''}`} onClick={() => set('levels', on ? v.levels.filter(x => x !== id) : [...v.levels, id])}>{l}</button>; })}</div></div>
      <div className="f full"><b>Who is eligible</b><span className="small muted">A student is eligible if ANY of these rules matches. Inside a rule, every condition must match.</span>
        {v.rule.map((a, i) => <div key={i} className="card" style={{ padding: 10, boxShadow: 'none', background: 'var(--surface-2)' }}>
          <div className="row"><b className="small">Rule {i + 1}</b><span className="spacer" />{v.rule.length > 1 && <button type="button" className="btn sm ghost" onClick={() => set('rule', v.rule.filter((_, n) => n !== i))}>Remove</button>}</div>
          <label className="row small">Has completed <select value={a.has || ''} onChange={(e) => setAlt(i, { has: e.target.value })} style={{ width: 'auto' }}>{HAS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
          {FIELDS.map(([f, l]) => <details key={f} open={!!a[f]?.length} style={{ marginTop: 6 }}><summary className="small" style={{ cursor: 'pointer' }}>{l} is one of{a[f]?.length ? `: ${a[f].length} chosen` : ''}</summary>
            <CodeChips field={f} d={d} value={a[f] || []} onChange={(x) => setAlt(i, { [f]: x })} /></details>)}
        </div>)}
        <button type="button" className="btn sm secondary" onClick={() => set('rule', [...v.rule, {}])}>＋ Add another rule (OR)</button>
        <span className="small muted">Preview: {ruleText(v.rule.filter(a => Object.keys(a).length), d) || 'no rule yet'}</span>
      </div>
      <label className="f full">About<textarea value={v.about} onChange={(e) => set('about', e.target.value)} /></label>
      <label className="f full">Eligibility (text shown to students)<textarea value={v.elig} onChange={(e) => set('elig', e.target.value)} /></label>
      <label className="f full">Career options<textarea value={v.careers} onChange={(e) => set('careers', e.target.value)} /></label>
      <label className="f full">School note (only for Class 11–12 streams: shown instead of college lists)<textarea value={v.schoolNote} onChange={(e) => set('schoolNote', e.target.value)} /></label>
      <div className="f full">Entrance exams
        {v.exams.map((e, i) => <div key={e.id} className="row"><b className="small" style={{ minWidth: 120 }}>{d.exams[e.id]?.name || e.id}</b>
          <input value={e.note || ''} onChange={(ev) => set('exams', v.exams.map((x, n) => (n === i ? { ...x, note: ev.target.value } : x)))} placeholder="Note for this course (optional)" style={{ flex: 1 }} />
          <button type="button" className="btn sm ghost" onClick={() => set('exams', v.exams.filter((_, n) => n !== i))} aria-label="Remove exam">✕</button></div>)}
        <div className="row"><select value={addExam} onChange={(e) => setAddExam(e.target.value)} style={{ flex: 1 }}><option value="">Add an exam…</option>{Object.values(d.exams).filter(x => !v.exams.some(e => e.id === x.id)).sort((a, b) => a.name.localeCompare(b.name)).map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
          <button type="button" className="btn sm secondary" disabled={!addExam} onClick={() => { set('exams', [...v.exams, { id: addExam, note: '' }]); setAddExam(''); }}>Add</button></div>
      </div>
      <div className="f full">Colleges: also list institutions that teach these courses (leave empty to use this course's own colleges)
        <select multiple value={v.collegeTags} onChange={(e) => set('collegeTags', [...e.target.selectedOptions].map(o => o.value))} style={{ minHeight: 90 }}>{d.courses.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select></div>
      <label className="f">Display order<input type="number" value={v.sort} onChange={(e) => set('sort', e.target.value)} /></label>
      <label className="row small" style={{ fontWeight: 600 }}><input type="checkbox" checked={!!v.published} onChange={(e) => set('published', e.target.checked ? 1 : 0)} />Published</label>
    </form>
  </Modal>);
}

// ------------------------------------------------------------------------ generic simple editor
function SimpleAdmin({ title, rows, columns, fields, blank, endpoint, keyOf, changed, canDelete = () => true, search }) {
  const [editing, setEditing] = useState(null);
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const ql = q.toLowerCase();
  const list = rows.filter(r => !search || !ql || search(r).toLowerCase().includes(ql));
  const per = 50, pages = Math.max(1, Math.ceil(list.length / per)), shown = list.slice((page - 1) * per, page * per);
  const save = async (e) => {
    e.preventDefault();
    const { _edit, ...body } = editing;
    if (await run(() => (_edit ? put(`${endpoint}/${keyOf(editing)}`, body) : post(endpoint, body)), 'Saved')) { setEditing(null); changed(); }
  };
  const remove = async (r) => { if (confirmDo('Delete this item? This cannot be undone.') && await run(() => del(`${endpoint}/${keyOf(r)}`), 'Deleted')) changed(); };
  const togglePub = async (r) => { if (await run(() => put(`${endpoint}/${keyOf(r)}`, { ...r, published: r.published ? 0 : 1 }), 'Updated')) changed(); };
  return (<div className="stack">
    <div className="row">{search && <input type="search" placeholder={`Search ${title.toLowerCase()}`} value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} style={{ flex: '1 1 240px' }} />}<span className="spacer" /><button className="btn" onClick={() => setEditing({ ...blank })}>＋ Add</button></div>
    <div className="card flush">{!list.length ? <Empty /> : <><div className="table-wrap"><table>
      <thead><tr>{columns.map(c => <th key={c[0]}>{c[0]}</th>)}<th>Status</th><th /></tr></thead>
      <tbody>{shown.map(r => <tr key={keyOf(r)}>{columns.map(c => <td key={c[0]}>{c[1](r)}</td>)}<td>{r.published !== undefined && <Pub on={r.published} />}</td>
        <td className="right nowrap"><button className="btn sm secondary" onClick={() => setEditing({ ...r, _edit: true })}>Edit</button>{r.published !== undefined && <> <button className="btn sm ghost" onClick={() => togglePub(r)}>{r.published ? 'Hide' : 'Publish'}</button></>}
          {canDelete(r) && <button className="btn sm ghost" onClick={() => remove(r)} aria-label="Delete">🗑</button>}</td></tr>)}</tbody>
    </table></div>{pages > 1 && <div className="pager small"><button className="btn sm secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>‹</button><span>Page {page} of {pages}</span><button className="btn sm secondary" disabled={page >= pages} onClick={() => setPage(page + 1)}>›</button></div>}</>}</div>
    {editing && <Modal title={editing._edit ? `Edit` : `Add`} onClose={() => setEditing(null)} footer={<><button className="btn secondary" onClick={() => setEditing(null)}>Cancel</button><button className="btn" form="cc-simple">Save</button></>}>
      <form id="cc-simple" className="form-grid" onSubmit={save}>{fields.filter(f => !(f.newOnly && editing._edit)).map(f => <label key={f.name} className={`f ${f.full ? 'full' : ''}`}>{f.label}
        {f.type === 'select' ? <select value={editing[f.name] ?? ''} onChange={(e) => setEditing(p => ({ ...p, [f.name]: e.target.value }))}>{f.options.map(o => <option key={o[0]} value={o[0]}>{o[1]}</option>)}</select>
          : f.type === 'textarea' ? <textarea value={editing[f.name] ?? ''} onChange={(e) => setEditing(p => ({ ...p, [f.name]: e.target.value }))} />
            : f.type === 'checkbox' ? <input type="checkbox" checked={!!editing[f.name]} onChange={(e) => setEditing(p => ({ ...p, [f.name]: e.target.checked ? 1 : 0 }))} />
              : f.render ? f.render(editing, setEditing) : <input type={f.type || 'text'} value={editing[f.name] ?? ''} required={f.required} onChange={(e) => setEditing(p => ({ ...p, [f.name]: e.target.value }))} placeholder={f.placeholder} />}
      </label>)}</form>
    </Modal>}
  </div>);
}

function ExamsAdmin({ d, changed }) {
  return <SimpleAdmin title="Exams" rows={Object.values(d.exams).sort((a, b) => a.name.localeCompare(b.name))} endpoint="/career/admin/exams" keyOf={r => r.id} changed={changed}
    search={r => `${r.name} ${r.full} ${r.body}`} blank={{ level: 'National', published: 1 }}
    columns={[['Exam', r => <><b>{r.name}</b><div className="small muted">{r.full}</div></>], ['Conducted by', r => <span className="small">{r.body}</span>], ['Level', r => r.level], ['Website', r => (r.url ? <a href={r.url} target="_blank" rel="noopener noreferrer" className="small">link ↗</a> : '—')]]}
    fields={[{ name: 'id', label: 'Code *', newOnly: true, required: true, placeholder: 'e.g. jee_main' }, { name: 'name', label: 'Short name *', required: true }, { name: 'full', label: 'Full name', full: true },
      { name: 'body', label: 'Conducted by', full: true }, { name: 'level', label: 'Level', type: 'select', options: [['National', 'National'], ['State', 'State'], ['University', 'University'], ['Institute', 'Institute']] },
      { name: 'when', label: 'Usual schedule' }, { name: 'url', label: 'Official website (https://…)', full: true }, { name: 'published', label: 'Published', type: 'checkbox' }]} />;
}

function CollegesAdmin({ d, changed }) {
  const [city, setCity] = useState(null);
  const types = useMemo(() => [...new Set(d.institutions.map(i => i.type))].sort(), [d]);
  const cities = Object.values(d.cities).sort((a, b) => a.state.localeCompare(b.state) || a.name.localeCompare(b.name));
  const addCity = async (e) => { e.preventDefault(); if (await run(() => post('/career/admin/cities', city), 'City added')) { setCity(null); changed(); } };
  return (<div className="stack">
    <div className="row small muted">Need a city that is not listed? <button className="btn sm secondary" onClick={() => setCity({ name: '', state: '', lat: '', lng: '' })}>＋ Add city</button></div>
    <SimpleAdmin title="Colleges" rows={d.institutions} endpoint="/career/admin/institutions" keyOf={r => r.id} changed={changed}
      search={r => `${r.name} ${d.cities[r.city]?.name} ${d.cities[r.city]?.state}`} blank={{ type: 'Govt', courses: [], published: 1, city: '' }}
      columns={[['Institution', r => <b>{r.name}</b>], ['City', r => <span className="small">{d.cities[r.city]?.name}, {d.cities[r.city]?.state}</span>], ['Type', r => <span className="small">{r.type}</span>], ['Courses', r => r.courses.length]]}
      fields={[{ name: 'name', label: 'Name *', full: true, required: true },
        { name: 'city', label: 'City *', type: 'select', options: [['', '— Select —'], ...cities.map(c => [c.key, `${c.name}, ${c.state}`])] },
        { name: 'type', label: 'Type', render: (v, setV) => <><input list="cc-types" value={v.type ?? ''} onChange={(e) => setV(p => ({ ...p, type: e.target.value }))} /><datalist id="cc-types">{types.map(t => <option key={t} value={t} />)}</datalist></> },
        { name: 'courses', label: 'Courses taught', full: true, render: (v, setV) => <select multiple value={v.courses || []} onChange={(e) => setV(p => ({ ...p, courses: [...e.target.selectedOptions].map(o => o.value) }))} style={{ minHeight: 140 }}>{d.courses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select> },
        { name: 'published', label: 'Published', type: 'checkbox' }]} />
    {city && <Modal title="Add city" onClose={() => setCity(null)} footer={<><button className="btn secondary" onClick={() => setCity(null)}>Cancel</button><button className="btn" form="cc-city">Add</button></>}>
      <form id="cc-city" className="form-grid" onSubmit={addCity}>
        <label className="f">City *<input value={city.name} onChange={(e) => setCity(p => ({ ...p, name: e.target.value }))} required /></label>
        <label className="f">State / UT *<input list="cc-states" value={city.state} onChange={(e) => setCity(p => ({ ...p, state: e.target.value }))} required /><datalist id="cc-states">{[...new Set(cities.map(c => c.state))].map(s => <option key={s} value={s} />)}</datalist></label>
        <label className="f">Latitude *<input type="number" step="0.0001" value={city.lat} onChange={(e) => setCity(p => ({ ...p, lat: e.target.value }))} required /></label>
        <label className="f">Longitude *<input type="number" step="0.0001" value={city.lng} onChange={(e) => setCity(p => ({ ...p, lng: e.target.value }))} required /></label>
        <p className="small muted full">Used for "colleges near me" distances. You can copy the coordinates from Google Maps (right-click the city).</p>
      </form></Modal>}
  </div>);
}

function AreasAdmin({ d, changed }) {
  const count = (id) => d.courses.filter(c => c.category === id).length;
  return <SimpleAdmin title="Career areas" rows={d.categories} endpoint="/career/admin/categories" keyOf={r => r.id} changed={changed} canDelete={r => !count(r.id)} blank={{ published: 1, sort_order: 99 }}
    columns={[['Area', r => <><b>{r.icon} {r.name}</b><div className="small muted">{r.description}</div></>], ['Courses', r => count(r.id)], ['Order', r => r.sort_order]]}
    fields={[{ name: 'id', label: 'Code *', newOnly: true, required: true, placeholder: 'e.g. sports' }, { name: 'name', label: 'Name *', required: true }, { name: 'icon', label: 'Icon (emoji)' },
      { name: 'sort_order', label: 'Display order', type: 'number' }, { name: 'description', label: 'Description', type: 'textarea', full: true }, { name: 'published', label: 'Published', type: 'checkbox' }]} />;
}

function ResourcesAdmin({ d, changed }) {
  return <SimpleAdmin title="Resources" rows={d.resources} endpoint="/career/admin/resources" keyOf={r => r.id} changed={changed} search={r => `${r.title} ${r.kind} ${r.description}`} blank={{ published: 1, kind: 'Career guidance', category_id: '' }}
    columns={[['Resource', r => <><b>{r.title}</b><div className="small muted">{r.description}</div></>], ['Type', r => <span className="small">{r.kind}</span>], ['Link', r => (r.url ? <a href={r.url} target="_blank" rel="noopener noreferrer" className="small">open ↗</a> : '—')]]}
    fields={[{ name: 'title', label: 'Title *', required: true, full: true }, { name: 'url', label: 'Link (https://…)', full: true }, { name: 'description', label: 'Description', type: 'textarea', full: true },
      { name: 'kind', label: 'Type (groups the list)' }, { name: 'category_id', label: 'Career area', type: 'select', options: [['', 'All areas'], ...d.categories.map(c => [c.id, c.name])] },
      { name: 'sort_order', label: 'Display order', type: 'number' }, { name: 'published', label: 'Published', type: 'checkbox' }]} />;
}

function QualsAdmin({ d, changed }) {
  const edit = async (field, o) => {
    const label = window.prompt('Label shown in the dropdown:', o.label); if (label == null) return;
    const short = window.prompt('Short label (optional, used in hints such as "If you studied PCB"):', o.short || ''); if (short == null) return;
    if (await run(() => put(`/career/admin/qualifications/${field}/${o.id}`, { label, short }), 'Saved')) changed();
  };
  return (<div className="card"><p className="small muted" style={{ marginTop: 0 }}>The codes are used by course eligibility rules, so only the labels can be changed here.</p>
    {FIELDS.map(([f, l]) => <div key={f} style={{ marginBottom: 12 }}><h3>{l}</h3><div className="chips">{d.qualifications[f].map(o => <button key={o.id} className="chip" onClick={() => edit(f, o)} title={`Code ${o.id}`}>{o.label} ✎</button>)}</div></div>)}
  </div>);
}

// ------------------------------------------------------------------------ questionnaire
function QuestionsAdmin({ d, changed }) {
  const [s, setS] = useState({ ...d.settings });
  const [editing, setEditing] = useState(null);
  const saveSettings = async (e) => { e.preventDefault(); if (await run(() => put('/career/admin/settings', { ...s, cc_assessment_enabled: s.cc_assessment_enabled === '1' || s.cc_assessment_enabled === true }), 'Settings saved')) changed(); };
  const toggle = async (q) => { if (await run(() => put(`/career/admin/questions/${q.id}`, { published: !q.published }), 'Updated')) changed(); };
  const remove = async (q) => { if (confirmDo('Delete this question? Results already given keep their answers.') && await run(() => del(`/career/admin/questions/${q.id}`), 'Deleted')) changed(); };
  const cat = Object.fromEntries(d.categories.map(c => [c.id, c]));
  return (<div className="stack">
    <form className="card form-grid" onSubmit={saveSettings}>
      <label className="f">Title<input value={s.cc_assessment_title || ''} onChange={(e) => setS(p => ({ ...p, cc_assessment_title: e.target.value }))} /></label>
      <label className="f">Show top areas<input type="number" min="1" max="6" value={s.cc_assessment_top || 3} onChange={(e) => setS(p => ({ ...p, cc_assessment_top: e.target.value }))} /></label>
      <label className="f full">Introduction<textarea value={s.cc_assessment_intro || ''} onChange={(e) => setS(p => ({ ...p, cc_assessment_intro: e.target.value }))} /></label>
      <label className="row small" style={{ fontWeight: 600 }}><input type="checkbox" checked={s.cc_assessment_enabled === '1' || s.cc_assessment_enabled === true} onChange={(e) => setS(p => ({ ...p, cc_assessment_enabled: e.target.checked ? '1' : '0' }))} />Questionnaire switched on</label>
      <div className="full"><button className="btn">Save settings</button></div>
    </form>
    <div className="alert small">Each answer gives points (0–5) to career areas. Results show the areas with the most points and explain which answers gave them. This is an informal guide, not a validated test, and students are told so.</div>
    <div className="row"><span className="spacer" /><button className="btn" onClick={() => setEditing({ text: '', published: 1, options: [{ text: '', weights: {} }, { text: '', weights: {} }] })}>＋ Add question</button></div>
    <div className="stack">{d.questions.map((q, n) => <div key={q.id} className="card">
      <div className="row"><b style={{ flex: 1 }}>{n + 1}. {q.text}</b><Pub on={q.published} /><button className="btn sm secondary" onClick={() => setEditing({ ...q, _edit: true })}>Edit</button><button className="btn sm ghost" onClick={() => toggle(q)}>{q.published ? 'Hide' : 'Publish'}</button><button className="btn sm ghost" onClick={() => remove(q)} aria-label="Delete">🗑</button></div>
      <ul className="small" style={{ margin: '6px 0 0', paddingLeft: 18 }}>{q.options.map(o => <li key={o.id}>{o.text} <span className="muted">{Object.entries(o.weights).map(([c, w]) => `${cat[c]?.name || c} +${w}`).join(', ') || '(no points)'}</span></li>)}</ul>
    </div>)}</div>
    {editing && <QuestionForm d={d} q={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); changed(); }} />}
  </div>);
}
function QuestionForm({ d, q, onClose, onSaved }) {
  const [v, setV] = useState(() => ({ text: q.text, published: q.published, sort_order: q.sort_order, options: q.options.map(o => ({ text: o.text, weights: { ...o.weights } })) }));
  const setOpt = (i, patch) => setV(p => ({ ...p, options: p.options.map((o, n) => (n === i ? { ...o, ...patch } : o)) }));
  const save = async (e) => { e.preventDefault(); if (await run(() => (q._edit ? put(`/career/admin/questions/${q.id}`, v) : post('/career/admin/questions', v)), 'Question saved')) onSaved(); };
  return (<Modal wide title={q._edit ? 'Edit question' : 'Add question'} onClose={onClose} footer={<><button className="btn secondary" onClick={onClose}>Cancel</button><button className="btn" form="cc-q">Save</button></>}>
    <form id="cc-q" className="stack" onSubmit={save}>
      <label className="f">Question *<input value={v.text} onChange={(e) => setV(p => ({ ...p, text: e.target.value }))} required /></label>
      {v.options.map((o, i) => <div key={i} className="card" style={{ padding: 10, boxShadow: 'none', background: 'var(--surface-2)' }}>
        <div className="row"><input value={o.text} onChange={(e) => setOpt(i, { text: e.target.value })} placeholder={`Answer ${i + 1}`} style={{ flex: 1 }} required />
          {v.options.length > 2 && <button type="button" className="btn sm ghost" onClick={() => setV(p => ({ ...p, options: p.options.filter((_, n) => n !== i) }))}>Remove</button>}</div>
        <div className="row small" style={{ marginTop: 6 }}>{Object.entries(o.weights).map(([c, w]) => <span key={c} className="chip on">{d.categories.find(x => x.id === c)?.name || c}
          <input type="number" min="0" max="5" value={w} onChange={(e) => setOpt(i, { weights: { ...o.weights, [c]: Number(e.target.value) } })} style={{ width: 52, padding: '2px 4px' }} aria-label="Points" />
          <button type="button" className="linklike" onClick={() => { const x = { ...o.weights }; delete x[c]; setOpt(i, { weights: x }); }} aria-label="Remove area">✕</button></span>)}
          <select value="" onChange={(e) => e.target.value && setOpt(i, { weights: { ...o.weights, [e.target.value]: 2 } })} style={{ width: 'auto' }}><option value="">＋ Points for an area…</option>{d.categories.filter(c => !(c.id in o.weights)).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
      </div>)}
      {v.options.length < 8 && <button type="button" className="btn sm secondary" onClick={() => setV(p => ({ ...p, options: [...p.options, { text: '', weights: {} }] }))}>＋ Add answer</button>}
      <label className="row small" style={{ fontWeight: 600 }}><input type="checkbox" checked={!!v.published} onChange={(e) => setV(p => ({ ...p, published: e.target.checked ? 1 : 0 }))} />Published</label>
    </form>
  </Modal>);
}
