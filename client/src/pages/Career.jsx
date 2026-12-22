// Career Counselling: the Career Counselling India experience rebuilt inside PTS.
//   Find courses (qualifications → eligible courses) · course page · competitive exams · colleges · colleges near me
//   plus Explore careers, Interest explorer, Saved & progress, Resources, and Manage (administrators).
// Signed-in users keep their choices, saved items and results on the server; the public page (#/careers) works
// without logging in, like the reference website, and keeps choices on the device only.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, lazy, Suspense } from 'react';
import { Routes, Route, NavLink, Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { get, post, put, del } from '../api.js';
import { useAuth, Loading, ErrorBox, Empty, Badge, run, toast, confirmDo, fmtDate } from '../ui.jsx';
import { createEngine, FIELDS } from '../career/engine.js';
import { currentPosition } from './geo.js';

const CareerAdmin = lazy(() => import('./CareerAdmin.jsx'));
const Ctx = createContext(null);
export const useCareer = () => useContext(Ctx);

const FIELD_META = [
  { field: 'cls', label: 'Class', placeholder: 'Select class' },
  { field: 'stream', label: '10+2 stream', placeholder: 'Select stream' },
  { field: 'grad', label: 'Graduation', placeholder: 'Select graduation' },
  { field: 'pg', label: 'Post graduation', placeholder: 'Select post graduation' },
  { field: 'phd', label: 'Doctorate', placeholder: 'Select doctorate' },
];
const STEPS = [
  { key: 'has10', label: 'Class 10' }, { key: 'has12', label: 'Class 12' }, { key: 'hasGrad', label: 'UG', long: 'graduation' },
  { key: 'hasPG', label: 'PG', long: 'post graduation' }, { key: 'hasPhD', label: 'PhD', long: 'a doctorate' },
];
const LEVEL_STEP = { after10: 0, after12: 1, afterGrad: 2, afterPG: 3, afterPhD: 4 };
const RADII = [25, 50, 100, 250, 500, 0];
const DISCLAIMER = 'Information is indicative and compiled for guidance. Eligibility, exam dates and seats change every year, so always confirm on the official website before applying.';
const local = {
  get: (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } },
};
const mapsLink = (q) => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);
const typeGroup = (type) => (/Aided/i.test(type) ? 'aided' : /^Govt|Statutory/i.test(type) ? 'govt' : 'private');
const selQuery = (sel, extra = {}) => { const p = new URLSearchParams(); FIELDS.forEach(f => sel[f] && p.set(f, sel[f])); Object.entries(extra).forEach(([k, v]) => v && p.set(k, v)); return p.toString(); };

function Ladder({ reached, current, light }) {
  return (<ol className="ladder" aria-label="Qualification ladder">{STEPS.map((s, i) => <li key={s.key} className={`${i < reached ? 'done' : ''} ${i === current ? 'cur' : ''}`} aria-current={i === current ? 'step' : undefined}>{s.label}</li>)}</ol>);
}

// ======================================================================== shell
export default function Career({ publicMode = false }) {
  const auth = useAuth();
  const user = auth?.user;
  const base = publicMode ? '/careers' : '/career';
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [me, setMe] = useState(null);
  const loadData = useCallback(() => get(publicMode ? '/public/career/data' : '/career/data').then(setData).catch(e => setError(e.message)), [publicMode]);
  const loadMe = useCallback(() => (publicMode ? Promise.resolve(setMe({ profile: { selection: local.get('cc.selection', {}), location: local.get('cc.location', null), radius: local.get('cc.radius', 250) }, saved: [], viewed: [], attempts: [] }))
    : get('/career/me').then(setMe).catch(e => setError(e.message))), [publicMode]);
  useEffect(() => { loadData(); loadMe(); }, [loadData, loadMe]);
  const E = useMemo(() => (data ? createEngine(data) : null), [data]);

  const saveProfile = useCallback(async (patch) => {
    setMe(m => ({ ...m, profile: { ...m.profile, ...patch } }));
    if (publicMode) { if (patch.selection !== undefined) local.set('cc.selection', patch.selection); if (patch.location !== undefined) local.set('cc.location', patch.location); if (patch.radius !== undefined) local.set('cc.radius', patch.radius); return; }
    try { await put('/career/profile', patch); } catch (e) { toast(e.message, true); }
  }, [publicMode]);
  const isSaved = (kind, ref) => !!me?.saved.some(s => s.kind === kind && s.ref === String(ref));
  const toggleSave = async (kind, ref, label) => {
    if (publicMode) return toast('Log in to save items to your account', true);
    const on = isSaved(kind, ref);
    try { const saved = on ? await del('/career/saved', { kind, ref: String(ref) }) : await post('/career/saved', { kind, ref: String(ref) }); setMe(m => ({ ...m, saved })); toast(on ? 'Removed from saved' : `Saved${label ? ': ' + label : ''}`); }
    catch (e) { toast(e.message, true); }
  };
  const markViewed = useCallback((courseId) => {
    if (publicMode) return;
    post(`/career/views/${courseId}`).then(() => setMe(m => (m && !m.viewed.some(v => v.course_id === courseId) ? { ...m, viewed: [{ course_id: courseId, views: 1 }, ...m.viewed] } : m))).catch(() => {});
  }, [publicMode]);

  if (error) return <div className="stack"><ErrorBox error={error} /><button className="btn secondary" onClick={() => { setError(''); loadData(); loadMe(); }}>Try again</button></div>;
  if (!data || !me || !E) return <Loading />;
  const tabs = [['', 'Find courses', '🎯'], ['explore', 'Explore careers', '🧭'], ...(!publicMode && data.assessment.enabled ? [['assessment', data.assessment.title || 'Interest explorer', '📝']] : []),
    ...(!publicMode ? [['saved', 'Saved & progress', '⭐']] : []), ['resources', 'Resources', '🔗'], ...(user?.role === 'admin' ? [['manage', 'Manage', '⚙️']] : [])];
  const ctx = { data, E, me, setMe, base, publicMode, user, saveProfile, isSaved, toggleSave, markViewed, reloadData: loadData, reloadMe: loadMe };
  return (<Ctx.Provider value={ctx}>
    <div className="stack">
      <div className="tabs" role="navigation" aria-label="Career Counselling sections" style={{ marginBottom: 0 }}>
        {tabs.map(([p, l, ic]) => <NavLink key={p} to={p ? `${base}/${p}` : base} end={!p} className={({ isActive }) => (isActive || (!p && /\/course/.test(window.location.hash)) ? 'on' : '')}
          style={{ border: 0, padding: '10px 14px', fontWeight: 600, whiteSpace: 'nowrap' }}>{ic} {l}</NavLink>)}
      </div>
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route index element={<Home />} />
          <Route path="courses" element={<Courses />} />
          <Route path="course/:id" element={<CourseRoute view="detail" />} />
          <Route path="course/:id/exams" element={<CourseRoute view="exams" />} />
          <Route path="course/:id/colleges" element={<CourseRoute view="colleges" />} />
          <Route path="course/:id/near" element={<CourseRoute view="near" />} />
          <Route path="explore" element={<Explore />} />
          <Route path="resources" element={<Resources />} />
          {!publicMode && <Route path="assessment" element={<Assessment />} />}
          {!publicMode && <Route path="results/:id" element={<Result />} />}
          {!publicMode && <Route path="saved" element={<Saved />} />}
          {user?.role === 'admin' && <Route path="manage/*" element={<CareerAdmin />} />}
          <Route path="*" element={<div className="card"><Empty>This page does not exist. <Link to={base}>Go to the start</Link></Empty></div>} />
        </Routes>
      </Suspense>
      <p className="disclaimer">{DISCLAIMER} Course, exam and college information is based on the Career Counselling India project.</p>
    </div>
  </Ctx.Provider>);
}

// ======================================================================== find courses (home)
function Home() {
  const { data, E, me, base, saveProfile, publicMode, user } = useCareer();
  const nav = useNavigate();
  const [sel, setSel] = useState(me.profile.selection || {});
  const reached = STEPS.filter(s => E.profile(sel)[s.key]).length;
  const submit = (e) => {
    e.preventDefault();
    if (E.isEmpty(sel)) return toast('Select at least one qualification', true);
    saveProfile({ selection: sel });
    nav(`${base}/courses?${selQuery(sel)}`);
  };
  const clear = () => { setSel({}); saveProfile({ selection: {} }); };
  const completed = me.attempts.filter(a => a.status === 'completed');
  return (<div className="stack">
    <div className="two-col" style={{ alignItems: 'start' }}>
      <div className="cc-hero">
        <h1>See every course your studies open up</h1>
        <p>Choose what you have completed so far. We'll list the courses you can apply for in India, with their entrance exams and the colleges that teach them.</p>
        <div style={{ marginTop: 18 }}><div className="small" style={{ opacity: 0.85, fontWeight: 600 }}>Your path so far</div>
          <Ladder reached={reached} current={reached - 1} />
          <div className="small" style={{ marginTop: 8 }}>{reached ? <>Showing courses open after <b>{STEPS[reached - 1].long || STEPS[reached - 1].label}</b></> : 'Nothing selected yet'}</div></div>
      </div>
      <form className="card" onSubmit={submit} noValidate>
        <div className="form-grid">{FIELD_META.map(({ field, label, placeholder }) => <label key={field} className="f full">{label}
          <select value={sel[field] || ''} onChange={(e) => setSel(s => ({ ...s, [field]: e.target.value }))}>
            <option value="">{placeholder}</option>{data.qualifications[field].map(o => <option key={o.id} value={o.id}>{o.label}</option>)}</select></label>)}</div>
        <div className="row" style={{ marginTop: 14 }}><button className="btn">Find my courses</button><button type="button" className="btn secondary" onClick={clear}>Clear</button></div>
        <p className="small muted" style={{ marginBottom: 0 }}>Pick one or more. Your highest qualification matters most.</p>
      </form>
    </div>
    {!publicMode ? <div className="tiles">
      <Link className="tile" to={`${base}/explore`}><span style={{ fontSize: 22 }}>🧭</span><span><span className="t">Explore careers</span><div className="s">{data.courses.length} courses in {data.categories.length} career areas</div></span></Link>
      {data.assessment.enabled && <Link className="tile" to={`${base}/assessment`}><span style={{ fontSize: 22 }}>📝</span><span><span className="t">{data.assessment.title}</span><div className="s">{completed.length ? `Last done ${fmtDate(completed[0].completed_at)}` : 'Find career areas that match your interests'}</div></span></Link>}
      <Link className="tile" to={`${base}/saved`}><span style={{ fontSize: 22 }}>⭐</span><span><span className="t">Saved & progress</span><div className="s">{me.saved.length} saved · {me.viewed.length} of {data.courses.length} courses explored</div></span></Link>
    </div> : <div className="card row"><span>🔐</span><span className="small">Students and parents: log in to save courses and colleges, keep your choices on every device and take the interest explorer.</span>
      {!user && <a className="btn sm" href="#/">Log in</a>}</div>}
  </div>);
}

function SaveStar({ kind, refId, label }) {
  const { isSaved, toggleSave, publicMode } = useCareer();
  if (publicMode) return null;
  const on = isSaved(kind, refId);
  return <button type="button" className={`save-btn ${on ? 'on' : ''}`} aria-pressed={on} aria-label={on ? `Remove ${label} from saved` : `Save ${label}`} title={on ? 'Saved' : 'Save'}
    onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggleSave(kind, refId, label); }}>{on ? '★' : '☆'}</button>;
}

function Courses() {
  const { data, E, me, base, saveProfile } = useCareer();
  const [params] = useSearchParams();
  const nav = useNavigate();
  let sel = {}; FIELDS.forEach(f => { const v = params.get(f); if (v) sel[f] = v; });
  if (E.isEmpty(sel)) sel = me.profile.selection || {};
  const key = selQuery(sel);
  useEffect(() => { if (!E.isEmpty(sel) && selQuery(me.profile.selection || {}) !== key) saveProfile({ selection: sel }); }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  if (E.isEmpty(sel)) return <Navigate to={base} replace />;
  const includeLower = params.get('lower') === '1';
  const { groups, hasLower } = E.eligibleCourses(sel, { includeLower });
  const count = groups.reduce((n, g) => n + g.items.length, 0);
  const labels = FIELDS.filter(f => sel[f]).map(f => data.qualifications[f].find(o => o.id === sel[f])?.label || sel[f]);
  const catName = Object.fromEntries(data.categories.map(c => [c.id, c]));
  return (<div className="stack">
    <div className="page-head" style={{ marginBottom: 0 }}><div><h1>{count} course{count === 1 ? '' : 's'} for you</h1><div className="sub">Open a course to see its entrance exams and colleges</div></div></div>
    <div className="row">{labels.map(l => <span key={l} className="chip on" style={{ cursor: 'default' }}>{l}</span>)}<Link to={base} className="small">Edit</Link></div>
    {!groups.length ? <div className="card"><Empty>No courses matched this combination. Try selecting only your highest qualification, or <Link to={base}>change your selection</Link>.</Empty></div>
      : groups.map(g => <section key={g.level}>
        <h2>{g.title}{!g.primary && <span className="muted small"> · other options</span>} <Badge>{g.items.length}</Badge></h2>
        <div className="tiles">{g.items.map(({ course, maybe, via }) => <Link key={course.id} className="tile" to={`${base}/course/${course.id}`}>
          <span style={{ flex: 1 }}><span className="t">{course.name}</span><div className="s">{course.dur}{course.category && catName[course.category] ? ` · ${catName[course.category].icon} ${catName[course.category].name}` : ''}</div>
            {maybe && <span className="badge warn">If you studied {via.join(' / ')}</span>}</span>
          <SaveStar kind="course" refId={course.id} label={course.name} /><span className="muted">›</span></Link>)}</div>
      </section>)}
    {hasLower && <label className="row small" style={{ fontWeight: 600 }}><input type="checkbox" role="switch" checked={includeLower}
      onChange={(e) => nav(`${base}/courses?${selQuery(sel, { lower: e.target.checked ? '1' : '' })}`, { replace: true })} />Also show courses open to my lower qualifications</label>}
  </div>);
}

// ======================================================================== course pages
function CourseRoute({ view }) {
  const { id } = useParams();
  const { E, base, markViewed } = useCareer();
  const c = E.course(id);
  useEffect(() => { if (c && view === 'detail') markViewed(c.id); }, [c?.id, view]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { window.scrollTo(0, 0); }, [id, view]);
  if (!c) return <div className="card"><Empty>This course is not available. <Link to={base}>Go to the start</Link></Empty></div>;
  if (view === 'exams') return <Exams c={c} />;
  if (view === 'colleges') return <Colleges c={c} />;
  if (view === 'near') return <Near c={c} />;
  return <CourseDetail c={c} />;
}
function CourseHead({ c, title }) {
  const { base } = useCareer();
  return (<div><Link to={`${base}/course/${c.id}`} className="small">‹ {c.name}</Link><h1 style={{ marginTop: 4 }}>{title}</h1></div>);
}
function CourseDetail({ c }) {
  const { E, me, base, data } = useCareer();
  const sel = me.profile.selection || {};
  const fit = E.fit(c, sel);
  const entry = Math.min(...c.levels.map(l => LEVEL_STEP[l] ?? 4));
  const nExams = E.examsFor(c).length, nInst = E.institutionsFor(c).length;
  const cat = data.categories.find(x => x.id === c.category);
  const back = E.isEmpty(sel) ? base : `${base}/courses?${selQuery(sel)}`;
  return (<div className="stack">
    <Link to={back} className="small">‹ {E.isEmpty(sel) ? 'Find courses' : 'Courses for you'}</Link>
    <article className="card">
      <div className="row"><h1 style={{ flex: 1 }}>{c.name}</h1><SaveStar kind="course" refId={c.id} label={c.name} /></div>
      <div className="row" style={{ marginTop: 6 }}><Badge>{c.dur}</Badge>{cat && <Link to={`${base}/explore?area=${cat.id}`} className="badge primary">{cat.icon} {cat.name}</Link>}
        {fit === 'yes' && <Badge tone="ok">You are eligible</Badge>}{fit?.maybe && <Badge tone="warn">If you studied {fit.maybe.join(' / ')}</Badge>}
        {fit === 'no' && <Badge tone="bad">Not open to your current selection</Badge>}</div>
      <div className="two-col" style={{ marginTop: 14, alignItems: 'center' }}>
        <div><div className="small muted" style={{ fontWeight: 600 }}>Open after {STEPS[entry].long || STEPS[entry].label}</div><Ladder reached={entry + 1} current={entry} /></div>
        <div className="grid-stats" style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
          <div className="card stat" style={{ boxShadow: 'none' }}><div className="v">{nExams}</div><div className="l">{nExams === 1 ? 'entrance exam' : 'entrance exams'}</div></div>
          {!c.schoolNote && <div className="card stat" style={{ boxShadow: 'none' }}><div className="v">{nInst}</div><div className="l">colleges listed</div></div>}
        </div>
      </div>
      <dl className="cc-dl">
        <dt>About</dt><dd>{c.about}</dd>
        <dt>Eligibility</dt><dd>{c.elig}</dd>
        <dt>Career options</dt><dd>{c.careers}</dd>
      </dl>
    </article>
    <h2 style={{ marginBottom: 0 }}>What would you like to see?</h2>
    <div className="tiles">
      <Link className="tile opt-tile" to={`${base}/course/${c.id}/exams`}><span className="ic">📄</span><span className="t">Competitive exams</span><span className="s">{nExams} exam{nExams === 1 ? '' : 's'} with dates and links</span></Link>
      <Link className="tile opt-tile" to={`${base}/course/${c.id}/colleges`}><span className="ic">🎓</span><span className="t">{c.schoolNote ? 'Schools' : 'Colleges and universities'}</span><span className="s">{c.schoolNote ? 'Where to study this stream' : `${nInst} institutions across India`}</span></Link>
      <Link className="tile opt-tile" to={`${base}/course/${c.id}/near`}><span className="ic">📍</span><span className="t">{c.schoolNote ? 'Schools near me' : 'Colleges near me'}</span><span className="s">Choose your location</span></Link>
    </div>
  </div>);
}
function Exams({ c }) {
  const { E } = useCareer();
  const exams = E.examsFor(c);
  return (<div className="stack"><CourseHead c={c} title="Competitive exams" />
    <div className="small muted">{exams.length} exam{exams.length === 1 ? '' : 's'} to know about</div>
    {!exams.length ? <div className="card"><Empty>No entrance exams are listed for this course.</Empty></div> : exams.map(x => <div key={x.id} className="card">
      <h3 style={{ marginBottom: 2 }}>{x.name}</h3><p style={{ margin: '0 0 6px' }}>{x.full}</p>
      <p className="small" style={{ margin: '0 0 8px' }}><b>Conducted by:</b> {x.body}</p>
      <div className="row"><Badge>{x.level}</Badge>{x.when && <Badge>{x.when}</Badge>}</div>
      {x.note && <div className="alert ok small" style={{ marginTop: 8 }}>{x.note}</div>}
      <div style={{ marginTop: 8 }}>{x.url ? <a href={x.url} target="_blank" rel="noopener noreferrer">Official website ↗</a>
        : <a href={`https://www.google.com/search?q=${encodeURIComponent(x.name + ' official notification')}`} target="_blank" rel="noopener noreferrer">Search official notification ↗</a>}</div>
    </div>)}
  </div>);
}
function SchoolNote({ c }) {
  return (<div className="card"><p style={{ marginTop: 0 }}>{c.schoolNote}</p><a href={mapsLink('CBSE schools near me')} target="_blank" rel="noopener noreferrer">Find schools near me on Google Maps ↗</a></div>);
}
function InstitutionItem({ i, km }) {
  const city = i.cityInfo;
  return (<div className="card" style={{ padding: 14 }}>
    <div className="row"><h3 style={{ margin: 0, flex: 1 }}>{i.name}</h3><SaveStar kind="institution" refId={i.id} label={i.name} /></div>
    <div className="small muted">{city.name}, {city.state}</div>
    <div className="row" style={{ marginTop: 6 }}><Badge>{i.type}</Badge><a className="small" href={mapsLink(`${i.name}, ${city.name}, ${city.state}`)} target="_blank" rel="noopener noreferrer">View on map ↗</a>
      {km != null && <span className="small" style={{ marginLeft: 'auto', fontWeight: 600 }}>{km < 5 ? 'In your city' : `≈ ${Math.round(km)} km`}</span>}</div>
  </div>);
}
function Colleges({ c }) {
  const { E } = useCareer();
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState('');
  const [ty, setTy] = useState('');
  const st = params.get('state') || '';
  const all = useMemo(() => E.institutionsFor(c).sort((a, b) => a.name.localeCompare(b.name)), [E, c]);
  if (c.schoolNote) return <div className="stack"><CourseHead c={c} title="Schools" /><SchoolNote c={c} /></div>;
  const states = Array.from(new Set(all.map(i => i.cityInfo.state))).sort();
  const ql = q.trim().toLowerCase();
  const rows = all.filter(i => (!st || i.cityInfo.state === st) && (!ty || typeGroup(i.type) === ty) && (!ql || `${i.name} ${i.cityInfo.name}`.toLowerCase().includes(ql)));
  return (<div className="stack"><CourseHead c={c} title="Colleges and universities" />
    <div className="filters">
      <input type="search" placeholder="Search name or city" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search name or city" />
      <select value={st} onChange={(e) => setParams(e.target.value ? { state: e.target.value } : {}, { replace: true })} aria-label="State"><option value="">All states</option>{states.map(s => <option key={s}>{s}</option>)}</select>
      <select value={ty} onChange={(e) => setTy(e.target.value)} aria-label="Type"><option value="">All types</option><option value="govt">Government</option><option value="private">Private / Deemed</option><option value="aided">Govt-aided</option></select>
    </div>
    <div className="small muted">{rows.length} of {all.length} institutions</div>
    {rows.length ? <div className="tiles">{rows.map(i => <InstitutionItem key={i.id} i={i} />)}</div> : <div className="card"><Empty>No institutions match these filters.</Empty></div>}
  </div>);
}
function Near({ c }) {
  const { E, data, me, saveProfile } = useCareer();
  const loc = me.profile.location;
  const radius = RADII.includes(me.profile.radius) ? me.profile.radius : 250;
  const [state, setState] = useState('');
  const [busy, setBusy] = useState(false);
  if (c.schoolNote) return <div className="stack"><CourseHead c={c} title="Schools near me" /><SchoolNote c={c} /></div>;
  const useGps = async () => {
    setBusy(true);
    try {
      const { lat, lng } = await currentPosition();
      const near = E.nearestCity(lat, lng);
      if (!(lat >= 6 && lat <= 37.5 && lng >= 68 && lng <= 98)) throw new Error('Your location seems to be outside India. Choose your city instead');
      saveProfile({ location: { lat, lng, label: near && near.d < 60 ? `Near ${near.city.name}, ${near.city.state}` : 'Your current location', source: 'gps' } });
    } catch (e) { toast(/denied/i.test(e.message) ? 'Location permission denied. Choose your city instead' : (e.message || 'Could not get your location. Choose your city instead'), true); }
    finally { setBusy(false); }
  };
  if (!loc) {
    const cities = state ? E.citiesIn(state) : [];
    return (<div className="stack"><CourseHead c={c} title="Colleges near me" />
      <div className="card stack">
        <button className="btn" onClick={useGps} disabled={busy}>{busy ? 'Finding your location…' : '📍 Use my current location'}</button>
        <div className="small muted" style={{ textAlign: 'center' }}>or choose your city</div>
        <div className="form-grid">
          <label className="f">State or UT<select value={state} onChange={(e) => setState(e.target.value)}><option value="">Select state</option>{E.states().map(s => <option key={s}>{s}</option>)}</select></label>
          <label className="f">City<select value="" disabled={!cities.length} onChange={(e) => { const ci = data.cities[e.target.value]; if (ci) saveProfile({ location: { lat: ci.lat, lng: ci.lng, label: `${ci.name}, ${ci.state}`, source: 'city' } }); }}>
            <option value="">Select city</option>{cities.map(ci => <option key={ci.key} value={ci.key}>{ci.name}</option>)}</select></label>
        </div>
        <p className="small muted" style={{ margin: 0 }}>City not listed? Pick the nearest one. Distances are approximate.</p>
      </div></div>);
  }
  const sorted = E.nearby(c, loc.lat, loc.lng);
  let rows = radius ? sorted.filter(i => i.km <= radius) : sorted;
  let msg = `${rows.length} institution${rows.length === 1 ? '' : 's'} ${radius ? `within ${radius} km` : 'sorted by distance'}`;
  if (!rows.length) { rows = sorted.slice(0, 5); msg = `None within ${radius} km. Showing the ${rows.length} nearest`; }
  return (<div className="stack"><CourseHead c={c} title="Colleges near me" />
    <div className="card row">
      <span style={{ fontSize: 22 }}>📍</span><div style={{ flex: 1 }}><div className="small muted">{loc.source === 'gps' ? 'Using your GPS location' : 'Selected location'}</div><b>{loc.label}</b></div>
      <button className="btn sm secondary" onClick={() => saveProfile({ location: null })}>Change</button>
      <select value={radius} onChange={(e) => saveProfile({ radius: Number(e.target.value) })} aria-label="Distance" style={{ width: 'auto' }}>{RADII.map(r => <option key={r} value={r}>{r ? `Within ${r} km` : 'Any distance'}</option>)}</select>
    </div>
    <div className="small muted">{msg}</div>
    {rows.length ? <div className="tiles">{rows.map(i => <InstitutionItem key={i.id} i={i} km={i.km} />)}</div> : <div className="card"><Empty>No institutions listed for this course yet.</Empty></div>}
  </div>);
}

// ======================================================================== explore careers
function Explore() {
  const { data, E, me, base } = useCareer();
  const [params, setParams] = useSearchParams();
  const area = params.get('area') || '', level = params.get('level') || '', q = params.get('q') || '', onlyEligible = params.get('eligible') === '1';
  const setP = (k, v) => { const n = new URLSearchParams(params); v ? n.set(k, v) : n.delete(k); setParams(n, { replace: true }); };
  const sel = me.profile.selection || {};
  const hasSel = !E.isEmpty(sel);
  const ql = q.trim().toLowerCase();
  const list = data.courses.filter(c => (!area || c.category === area) && (!level || c.levels.includes(level))
    && (!ql || `${c.name} ${c.about} ${c.careers}`.toLowerCase().includes(ql)) && (!onlyEligible || E.fit(c, sel) === 'yes'));
  const counts = Object.fromEntries(data.categories.map(c => [c.id, data.courses.filter(x => x.category === c.id).length]));
  const cat = data.categories.find(c => c.id === area);
  return (<div className="stack">
    <div className="page-head" style={{ marginBottom: 0 }}><div><h1>Explore careers</h1><div className="sub">Browse career areas, search courses and read about what each one leads to.</div></div></div>
    {!area && !q && <div className="tiles">{data.categories.map(c => <button key={c.id} type="button" className="tile" style={{ textAlign: 'left', font: 'inherit', cursor: 'pointer' }} onClick={() => setP('area', c.id)}>
      <span style={{ fontSize: 24 }}>{c.icon}</span><span style={{ flex: 1 }}><span className="t">{c.name}</span><div className="s">{c.description}</div></span><Badge>{counts[c.id]}</Badge></button>)}</div>}
    <div className="card">
      <div className="filters" style={{ marginBottom: 0 }}>
        <input type="search" placeholder="Search courses or careers, e.g. doctor, design, CA" value={q} onChange={(e) => setP('q', e.target.value)} aria-label="Search courses" style={{ flex: '2 1 240px' }} />
        <select value={area} onChange={(e) => setP('area', e.target.value)} aria-label="Career area"><option value="">All career areas</option>{data.categories.map(c => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}</select>
        <select value={level} onChange={(e) => setP('level', e.target.value)} aria-label="Level of study"><option value="">Any stage</option>{[...data.levels].reverse().map(l => <option key={l.id} value={l.id}>{l.title}</option>)}</select>
        {hasSel && <label className="row small" style={{ fontWeight: 600 }}><input type="checkbox" checked={onlyEligible} onChange={(e) => setP('eligible', e.target.checked ? '1' : '')} />Only courses I'm eligible for</label>}
      </div>
    </div>
    {cat && <div className="card row"><span style={{ fontSize: 28 }}>{cat.icon}</span><div style={{ flex: 1 }}><h2 style={{ margin: 0 }}>{cat.name}</h2><div className="small muted">{cat.description}</div></div><button className="btn sm ghost" onClick={() => setP('area', '')}>✕ All areas</button></div>}
    {(area || q || level || onlyEligible) && <>
      <div className="small muted">{list.length} course{list.length === 1 ? '' : 's'}{!hasSel && ' · tell us your qualifications on Find courses to see which ones you can apply for'}</div>
      {!list.length ? <div className="card"><Empty>No courses match. Try another word or clear a filter.</Empty></div> : <div className="tiles">{list.map(c => {
        const fit = E.fit(c, sel);
        return (<Link key={c.id} className="tile" to={`${base}/course/${c.id}`} style={{ alignItems: 'flex-start' }}>
          <span style={{ flex: 1 }}><span className="t">{c.name}</span><div className="s">{c.dur} · {data.levels.filter(l => c.levels.includes(l.id)).map(l => l.title).join(', ')}</div>
            <div className="s" style={{ marginTop: 4 }}>{c.careers}</div>
            <div style={{ marginTop: 6 }}>{fit === 'yes' && <Badge tone="ok">Eligible</Badge>}{fit?.maybe && <Badge tone="warn">If you studied {fit.maybe.join(' / ')}</Badge>}
              {me.viewed.some(v => v.course_id === c.id) && <Badge>Viewed</Badge>}</div></span>
          <SaveStar kind="course" refId={c.id} label={c.name} /></Link>);
      })}</div>}
    </>}
  </div>);
}

// ======================================================================== resources
function Resources() {
  const { data } = useCareer();
  const [area, setArea] = useState('');
  const kinds = [...new Set(data.resources.map(r => r.kind || 'Other'))];
  const list = data.resources.filter(r => !area || r.category_id === area || !r.category_id);
  const catName = Object.fromEntries(data.categories.map(c => [c.id, c]));
  return (<div className="stack">
    <div className="page-head" style={{ marginBottom: 0 }}><div><h1>Guidance resources</h1><div className="sub">Official portals for entrance exams, counselling, scholarships and free learning.</div></div><div className="spacer" />
      <select value={area} onChange={(e) => setArea(e.target.value)} aria-label="Career area" style={{ width: 'auto' }}><option value="">All career areas</option>{data.categories.map(c => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}</select></div>
    {!list.length ? <div className="card"><Empty>No resources have been published yet.</Empty></div> : kinds.map(k => {
      const items = list.filter(r => (r.kind || 'Other') === k);
      if (!items.length) return null;
      return (<section key={k}><h2>{k}</h2><div className="tiles">{items.map(r => <div key={r.id} className="tile" style={{ alignItems: 'flex-start' }}>
        <span style={{ flex: 1 }}><span className="t">{r.url ? <a href={r.url} target="_blank" rel="noopener noreferrer">{r.title} ↗</a> : r.title}</span>
          <div className="s">{r.description}</div>{r.category_id && catName[r.category_id] && <div className="s" style={{ marginTop: 4 }}>{catName[r.category_id].icon} {catName[r.category_id].name}</div>}</span>
        <SaveStar kind="resource" refId={r.id} label={r.title} /></div>)}</div></section>);
    })}
  </div>);
}

// ======================================================================== interest explorer
function Assessment() {
  const { reloadMe, base } = useCareer();
  const nav = useNavigate();
  const [a, setA] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(null); // { id, current_index, answers }
  const [i, setI] = useState(0);
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => get('/career/assessment').then(d => { setA(d); if (d.attempt) { setAttempt(d.attempt); setI(Math.min(d.attempt.current_index, Math.max(0, d.questions.length - 1))); } }).catch(e => setError(e.message)), []);
  useEffect(() => { load(); }, [load]);
  if (error) return <ErrorBox error={error} />;
  if (!a) return <Loading />;
  if (!a.enabled) return <div className="card"><Empty>The questionnaire is switched off by the school.</Empty></div>;
  const qs = a.questions;
  const start = async (restart) => {
    if (restart && attempt && !confirmDo('Start again? Your unfinished answers will be cleared.')) return;
    const r = await run(() => post('/career/assessment/start', { restart: !!restart }));
    if (r) { setAttempt(r); setI(restart ? 0 : Math.min(r.current_index, qs.length - 1)); }
  };
  if (!attempt) return (<div className="card stack" style={{ maxWidth: 760 }}>
    <h1>📝 {a.title}</h1><p style={{ margin: 0 }}>{a.intro}</p>
    <div className="alert small">This is an informal self-reflection activity, not a validated psychometric or aptitude test. Use the result as a starting point for conversations, not as a decision.</div>
    <div className="row"><b>{qs.length} questions</b><span className="muted small">· about {Math.max(2, Math.round(qs.length * 0.3))} minutes · your progress is saved as you go</span></div>
    {qs.length ? <div><button className="btn" onClick={() => start(false)}>Start</button></div> : <Empty>No questions have been published yet.</Empty>}
  </div>);
  const q = qs[i];
  const answered = qs.filter(x => attempt.answers[x.id]).length;
  const choose = async (opt) => {
    setAttempt(p => ({ ...p, answers: { ...p.answers, [q.id]: opt.id } }));
    try { await put(`/career/assessment/${attempt.id}/answer`, { question_id: q.id, option_id: opt.id, current_index: Math.min(i + 1, qs.length - 1) }); }
    catch (e) { toast(e.message, true); return; }
    if (i < qs.length - 1) setTimeout(() => setI(i + 1), 180);
  };
  const submit = async () => {
    setBusy(true);
    const r = await run(() => post(`/career/assessment/${attempt.id}/submit`), 'Your results are ready');
    setBusy(false);
    if (r) { await reloadMe(); nav(`${base}/results/${r.id}`); }
  };
  if (!q) return <Loading />;
  return (<div className="card stack" style={{ maxWidth: 760 }}>
    <div className="row"><b>{a.title}</b><span className="spacer" /><span className="small muted">Question {i + 1} of {qs.length} · {answered} answered</span></div>
    <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={qs.length} aria-valuenow={answered}><div style={{ width: `${(answered / qs.length) * 100}%` }} /></div>
    <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
      <legend><h2 style={{ marginTop: 6 }}>{q.text}</h2></legend>
      <div className="stack" style={{ gap: 8 }} role="radiogroup">{q.options.map(o => <button key={o.id} type="button" role="radio" aria-checked={attempt.answers[q.id] === o.id}
        className={`q-option ${attempt.answers[q.id] === o.id ? 'on' : ''}`} onClick={() => choose(o)}><span className="dot" />{o.text}</button>)}</div>
    </fieldset>
    <div className="row">
      <button className="btn secondary" disabled={i === 0} onClick={() => setI(i - 1)}>‹ Previous</button>
      <button className="btn secondary" disabled={i >= qs.length - 1 || !attempt.answers[q.id]} onClick={() => setI(i + 1)}>Next ›</button>
      <span className="spacer" />
      <button className="btn ghost sm" onClick={() => start(true)}>Start again</button>
      <button className="btn" disabled={answered < qs.length || busy} onClick={submit} title={answered < qs.length ? 'Answer every question first' : ''}>{busy ? 'Working…' : 'See my results'}</button>
    </div>
    {answered < qs.length && i === qs.length - 1 && <div className="small muted">Unanswered: {qs.map((x, n) => (!attempt.answers[x.id] ? n + 1 : null)).filter(Boolean).map(n => <button key={n} className="linklike" style={{ color: 'var(--primary-2)', marginRight: 6 }} onClick={() => setI(n - 1)}>Q{n}</button>)}</div>}
  </div>);
}

function Result() {
  const { id } = useParams();
  const { data, E, me, base, reloadMe } = useCareer();
  const nav = useNavigate();
  const [r, setR] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { setR(null); get(`/career/assessment/results/${id}`).then(setR).catch(e => setError(e.message)); }, [id]);
  if (error) return <ErrorBox error={error} />;
  if (!r) return <Loading />;
  const sel = me.profile.selection || {};
  const top = r.ranked.slice(0, r.top), rest = r.ranked.slice(r.top);
  const remove = async () => { if (confirmDo('Delete this result?') && await run(() => del(`/career/assessment/results/${id}`), 'Result deleted')) { await reloadMe(); nav(`${base}/saved`); } };
  return (<div className="stack">
    <div className="page-head" style={{ marginBottom: 0 }}><div><h1>Your interest explorer results</h1><div className="sub">Completed {fmtDate(r.completed_at)} · {r.questions} questions</div></div><div className="spacer" />
      <Link className="btn secondary sm" to={`${base}/assessment`}>Take it again</Link><button className="btn ghost sm" onClick={remove}>Delete</button></div>
    <div className="alert small">Areas are ordered by the points your answers gave them. These suggestions come from an informal questionnaire about what you enjoy. It is not a scientific or psychometric test. Explore the areas, read about the courses, and talk them over with your teachers and family.</div>
    {!top.length ? <div className="card"><Empty>Your answers did not point to any particular area. Try exploring all career areas.</Empty></div> : top.map((t, n) => {
      const courses = data.courses.filter(c => c.category === t.id);
      return (<div key={t.id} className="card stack">
        <div className="row"><span style={{ fontSize: 28 }}>{t.icon}</span><div style={{ flex: 1 }}><div className="small muted">Suggestion {n + 1}</div><h2 style={{ margin: 0 }}>{t.name}</h2></div><span className="small" style={{ textAlign: 'right' }}><b>{t.points} points</b><div className="muted">of {t.maxPoints} possible ({t.pct}%)</div></span></div>
        <div className="progress"><div style={{ width: `${t.pct}%` }} /></div>
        <div><b className="small">Why this area:</b><ul className="small" style={{ margin: '4px 0 0', paddingLeft: 18 }}>{t.reasons.slice(0, 4).map((x, k) => <li key={k}>You chose “{x.answer}” for “{x.question}”</li>)}</ul></div>
        {courses.length > 0 && <div><b className="small">Courses in this area{!E.isEmpty(sel) && ' (marked for your qualifications)'}:</b>
          <div className="chips" style={{ marginTop: 6 }}>{courses.map(c => { const f = E.fit(c, sel); return <Link key={c.id} to={`${base}/course/${c.id}`} className={`chip ${f === 'yes' ? 'on' : ''}`}>{c.name}{f === 'yes' ? ' ✓' : ''}</Link>; })}</div></div>}
        <div><Link to={`${base}/explore?area=${t.id}`} className="small">Explore {t.name} ›</Link></div>
      </div>);
    })}
    {rest.length > 0 && <div className="card"><h3>Other areas from your answers</h3><div className="stack" style={{ gap: 6 }}>{rest.map(t => <div key={t.id} className="row small"><span style={{ width: 24 }}>{t.icon}</span><Link to={`${base}/explore?area=${t.id}`} style={{ flex: 1 }}>{t.name}</Link><span className="muted">{t.points} pts</span></div>)}</div></div>}
    <details className="card"><summary style={{ cursor: 'pointer', fontWeight: 600 }}>Your answers</summary><ol className="small">{r.answers.map((x, k) => <li key={k}><b>{x.question}</b>: {x.answer}</li>)}</ol></details>
  </div>);
}

// ======================================================================== saved & progress
function Saved() {
  const { data, E, me, base, toggleSave } = useCareer();
  const byKind = (k) => me.saved.filter(s => s.kind === k);
  const courses = byKind('course').map(s => E.course(s.ref)).filter(Boolean);
  const inst = byKind('institution').map(s => data.institutions.find(i => String(i.id) === s.ref)).filter(Boolean).map(i => ({ ...i, cityInfo: data.cities[i.city] }));
  const res = byKind('resource').map(s => data.resources.find(r => String(r.id) === s.ref)).filter(Boolean);
  const viewed = me.viewed.map(v => ({ ...v, c: E.course(v.course_id) })).filter(v => v.c);
  const total = data.courses.length;
  const areas = data.categories.map(c => ({ ...c, n: data.courses.filter(x => x.category === c.id).length, seen: viewed.filter(v => v.c.category === c.id).length })).filter(c => c.n);
  const done = me.attempts.filter(a => a.status === 'completed');
  return (<div className="stack">
    <div className="page-head" style={{ marginBottom: 0 }}><div><h1>Saved & progress</h1><div className="sub">Everything here is private to your account.</div></div></div>
    <div className="grid-stats">
      <div className="card stat"><span className="ic">⭐</span><div className="v">{me.saved.length}</div><div className="l">saved items</div></div>
      <div className="card stat"><span className="ic">🧭</span><div className="v">{viewed.length}/{total}</div><div className="l">courses explored</div></div>
      <div className="card stat"><span className="ic">🗂</span><div className="v">{areas.filter(a => a.seen).length}/{areas.length}</div><div className="l">career areas explored</div></div>
      <div className="card stat"><span className="ic">📝</span><div className="v">{done.length}</div><div className="l">questionnaires completed</div></div>
    </div>
    <div className="two-col" style={{ alignItems: 'start' }}>
      <div className="card"><h2>Saved courses</h2>{!courses.length ? <Empty>Tap ☆ on any course to save it here.</Empty> : <div className="stack" style={{ gap: 8 }}>{courses.map(c => <div key={c.id} className="row">
        <Link to={`${base}/course/${c.id}`} style={{ flex: 1 }}>{c.name}</Link><span className="small muted">{c.dur}</span><button className="btn sm ghost" onClick={() => toggleSave('course', c.id)} aria-label={`Remove ${c.name}`}>✕</button></div>)}</div>}</div>
      <div className="card"><h2>Saved colleges</h2>{!inst.length ? <Empty>Tap ☆ on a college to save it here.</Empty> : <div className="stack" style={{ gap: 8 }}>{inst.map(i => <div key={i.id} className="row">
        <span style={{ flex: 1 }}><b>{i.name}</b><div className="small muted">{i.cityInfo?.name}, {i.cityInfo?.state} · {i.type}</div></span>
        <a className="small" href={mapsLink(`${i.name}, ${i.cityInfo?.name}`)} target="_blank" rel="noopener noreferrer">Map ↗</a><button className="btn sm ghost" onClick={() => toggleSave('institution', i.id)} aria-label={`Remove ${i.name}`}>✕</button></div>)}</div>}</div>
    </div>
    <div className="two-col" style={{ alignItems: 'start' }}>
      <div className="card"><h2>Saved resources</h2>{!res.length ? <Empty>Save useful links from Resources.</Empty> : <div className="stack" style={{ gap: 8 }}>{res.map(r => <div key={r.id} className="row">
        <a href={r.url} target="_blank" rel="noopener noreferrer" style={{ flex: 1 }}>{r.title} ↗</a><button className="btn sm ghost" onClick={() => toggleSave('resource', r.id)} aria-label={`Remove ${r.title}`}>✕</button></div>)}</div>}</div>
      <div className="card"><h2>Questionnaire results</h2>{!done.length ? <Empty><Link to={`${base}/assessment`}>Take the interest explorer</Link> to see career areas that match your interests.</Empty> : <div className="stack" style={{ gap: 8 }}>{done.map(a => <Link key={a.id} to={`${base}/results/${a.id}`} className="row">
        <span style={{ flex: 1 }}>{fmtDate(a.completed_at)}</span><span className="small muted">{a.top.join(', ') || '—'}</span><span>›</span></Link>)}</div>}</div>
    </div>
    <div className="card"><h2>Exploration progress by career area</h2><div className="stack" style={{ gap: 8 }}>{areas.map(a => <div key={a.id}>
      <div className="row small"><Link to={`${base}/explore?area=${a.id}`}>{a.icon} {a.name}</Link><span className="spacer" /><span className="muted">{a.seen} of {a.n} courses</span></div>
      <div className="progress"><div style={{ width: `${(a.seen / a.n) * 100}%` }} /></div></div>)}</div></div>
    {viewed.length > 0 && <div className="card"><h2>Recently viewed</h2><div className="chips">{viewed.slice(0, 15).map(v => <Link key={v.course_id} to={`${base}/course/${v.course_id}`} className="chip">{v.c.name}</Link>)}</div></div>}
  </div>);
}

/** Public wrapper used before login (#/careers): same module, no account features. */
export function CareerPublicPage({ school }) {
  return (<div className="content" style={{ maxWidth: 1100, margin: '0 auto' }}>
    <div className="row" style={{ marginBottom: 12 }}><img src="./icon.svg" alt="" width="32" height="32" /><b>{school.school_name || 'School'} · Career Counselling</b><span className="spacer" /><a className="btn sm secondary" href="#/">Log in</a></div>
    <Routes><Route path="/careers/*" element={<Career publicMode />} /></Routes>
  </div>);
}
