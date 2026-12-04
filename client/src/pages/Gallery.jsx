import { useEffect, useState } from 'react';
import { post, put, del, fileUrl } from '../api.js';
import { useAuth, useData, Page, Modal, Loading, ErrorBox, Badge, run, confirmDo, fmtDate } from '../ui.jsx';
import { AudiencePicker, uploadPhoto } from '../components.jsx';

function AlbumForm({ album, onClose, onSaved }) {
  const [f, setF] = useState({ title: album?.title || '', description: album?.description || '', event_date: album?.event_date || '', audience: album?.audience || null });
  const save = async (e) => {
    e.preventDefault();
    const body = { ...f, audience: f.audience || { type: 'school' } };
    const r = await run(() => (album ? put(`/gallery/${album.id}`, body) : post('/gallery', body)), album ? 'Album updated' : 'Album created');
    if (r) onSaved(album ? album.id : r.id);
  };
  return (<Modal title={album ? 'Edit album' : 'New album'} onClose={onClose} wide footer={<><button className="btn secondary" onClick={onClose}>Cancel</button><button className="btn" form="albf">Save</button></>}>
    <form id="albf" className="stack" onSubmit={save}>
      <div className="form-grid">
        <label className="f">Album title *<input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} required placeholder="e.g. Annual Day 2026" /></label>
        <label className="f">Date<input type="date" value={f.event_date} onChange={(e) => setF({ ...f, event_date: e.target.value })} /></label>
        <label className="f full">Description<textarea value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></label>
      </div>
      <div><div className="f" style={{ marginBottom: 6 }}><b className="small muted">Who can see this album?</b></div>
        <AudiencePicker value={f.audience} onChange={(audience) => setF({ ...f, audience })} allowStudents={false} /></div>
    </form>
  </Modal>);
}

function Viewer({ photos, index, onClose }) {
  const [i, setI] = useState(index);
  useEffect(() => {
    const h = (e) => { if (e.key === 'ArrowRight') setI(x => Math.min(photos.length - 1, x + 1)); if (e.key === 'ArrowLeft') setI(x => Math.max(0, x - 1)); };
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h);
  }, [photos.length]);
  const p = photos[i];
  return (<Modal title={`${i + 1} / ${photos.length}${p.caption ? ' · ' + p.caption : ''}`} onClose={onClose} wide style={{ width: 'min(1100px, 100%)' }}>
    <div style={{ display: 'grid', placeItems: 'center', background: '#000', borderRadius: 8, minHeight: 300 }}>
      <img src={fileUrl(p.url)} alt={p.caption || ''} style={{ maxWidth: '100%', maxHeight: '72vh', objectFit: 'contain' }} />
    </div>
    <div className="row" style={{ marginTop: 10 }}>
      <button className="btn secondary" disabled={i === 0} onClick={() => setI(i - 1)}>← Previous</button><div className="spacer" />
      <a className="btn secondary" href={fileUrl(p.url)} download target="_blank" rel="noreferrer">⬇ Download</a>
      <button className="btn secondary" disabled={i === photos.length - 1} onClick={() => setI(i + 1)}>Next →</button>
    </div>
  </Modal>);
}

function Album({ id, onBack }) {
  const [a, reload, { error }] = useData(`/gallery/${id}`, [id]);
  const [view, setView] = useState(null);
  const [edit, setEdit] = useState(false);
  const [progress, setProgress] = useState(null);
  const add = async (files) => {
    const list = [...files].filter(f => f.type.startsWith('image/'));
    if (!list.length) return;
    const done = [];
    for (let k = 0; k < list.length; k++) {
      setProgress(`Uploading ${k + 1} of ${list.length}…`);
      const r = await run(() => uploadPhoto(list[k]));
      if (r) done.push({ url: r.url, caption: '' });
    }
    setProgress(null);
    if (done.length && await run(() => post(`/gallery/${id}/photos`, { photos: done }), `${done.length} photo(s) added`)) reload();
  };
  if (error) return <ErrorBox error={error} />;
  if (!a) return <Loading />;
  return (<Page title={a.title} sub={<>{a.event_date && <>{fmtDate(a.event_date)} · </>}{a.audience_label} · {a.photos.length} photo{a.photos.length === 1 ? '' : 's'}</>}
    actions={<><button className="btn secondary" onClick={onBack}>← All albums</button>
      {a.can_edit && <><button className="btn secondary" onClick={() => setEdit(true)}>Edit</button>
        <button className="btn ghost" onClick={async () => { if (confirmDo(`Delete the album "${a.title}" and all its photos?`) && await run(() => del(`/gallery/${a.id}`), 'Album deleted')) onBack(); }}>🗑</button>
        <label className="btn">＋ Add photos<input type="file" accept="image/*" multiple hidden onChange={(e) => { add(e.target.files); e.target.value = ''; }} /></label></>}</>}>
    {a.description && <div className="card">{a.description}</div>}
    {progress && <div className="alert info">{progress}</div>}
    {!a.photos.length ? <div className="card empty">No photos yet.{a.can_edit && ' Click “Add photos” – you can select many at once.'}</div> :
      <div style={{ display: 'grid', gap: 8, gridTemplateColumns: 'repeat(auto-fill, minmax(min(46%, 180px), 1fr))' }}>
        {a.photos.map((p, k) => <div key={p.id} style={{ position: 'relative' }}>
          <button type="button" onClick={() => setView(k)} style={{ padding: 0, border: 0, display: 'block', width: '100%', cursor: 'zoom-in', background: 'none' }} aria-label={`Open photo ${k + 1}`}>
            <img src={fileUrl(p.url)} alt={p.caption || ''} loading="lazy" style={{ width: '100%', aspectRatio: '1', objectFit: 'cover', borderRadius: 8, display: 'block', background: 'var(--surface-2)' }} /></button>
          {a.can_edit && <button className="btn sm secondary" style={{ position: 'absolute', top: 6, right: 6 }} aria-label="Delete photo"
            onClick={async () => { if (confirmDo('Delete this photo?') && await run(() => del(`/gallery/photos/${p.id}`), 'Photo deleted')) reload(); }}>🗑</button>}
        </div>)}
      </div>}
    {view != null && <Viewer photos={a.photos} index={view} onClose={() => setView(null)} />}
    {edit && <AlbumForm album={a} onClose={() => setEdit(false)} onSaved={() => { setEdit(false); reload(); }} />}
  </Page>);
}

export default function Gallery() {
  const { user } = useAuth();
  const [rows, reload, { error }] = useData('/gallery');
  const [open, setOpen] = useState(null);
  const [create, setCreate] = useState(false);
  const [filter, setFilter] = useState('');
  const canCreate = ['admin', 'teacher'].includes(user.role);
  if (open) return <Album id={open} onBack={() => { setOpen(null); reload(); }} />;
  const list = (rows || []).filter(a => !filter || (filter === 'school' ? a.audience.type === 'school' : a.audience.type !== 'school'));
  return (<Page title="Gallery" sub="Photos from school life – for the whole school, a class, or a group of classes"
    actions={canCreate && <button className="btn" onClick={() => setCreate(true)}>＋ New album</button>}>
    <div className="seg"><button className={!filter ? 'on' : ''} onClick={() => setFilter('')}>All albums</button>
      <button className={filter === 'school' ? 'on' : ''} onClick={() => setFilter('school')}>Whole school</button>
      <button className={filter === 'class' ? 'on' : ''} onClick={() => setFilter('class')}>Class albums</button></div>
    <ErrorBox error={error} />
    {!rows ? <Loading /> : !list.length ? <div className="card empty">No albums yet.</div> :
      <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 240px), 1fr))' }}>
        {list.map(a => <button key={a.id} type="button" className="card flush" onClick={() => setOpen(a.id)} style={{ textAlign: 'left', cursor: 'pointer', font: 'inherit', color: 'inherit', padding: 0 }}>
          <div style={{ aspectRatio: '4/3', background: 'var(--primary-soft)', display: 'grid', placeItems: 'center', fontSize: 40 }}>
            {a.cover_url ? <img src={fileUrl(a.cover_url)} alt="" loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : '🖼️'}</div>
          <div style={{ padding: 12 }}><b>{a.title}</b>
            <div className="small muted">{a.event_date ? fmtDate(a.event_date) + ' · ' : ''}{a.photo_count} photo{a.photo_count === 1 ? '' : 's'}</div>
            <div style={{ marginTop: 6 }}><Badge tone={a.audience.type === 'school' ? 'primary' : 'info'}>{a.audience_label}</Badge></div></div>
        </button>)}
      </div>}
    {create && <AlbumForm onClose={() => setCreate(false)} onSaved={(id) => { setCreate(false); setOpen(id); }} />}
  </Page>);
}
