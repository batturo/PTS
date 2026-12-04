import { useState } from 'react';
import { post, get } from '../api.js';
import { useAuth, useData, Page, Modal, Loading, Badge, run, fmtDate } from '../ui.jsx';
import { AudiencePicker, waLink, smsLink } from '../components.jsx';

const TAGS = [['{name}', "student's name"], ['{class}', 'class-section'], ['{father_name}', "father's name"], ['{admission_no}', 'admission no.']];
const SAMPLES = [
  'Dear Parent, the Parent-Teacher Meeting for {class} will be held on Saturday from 9 AM to 12 PM. Please attend.',
  'Dear Parent, this is a reminder that the school fee of {name} for this month is due. Kindly pay at the earliest. – Accounts Office',
  'Dear Parent, the school will remain closed tomorrow due to heavy rain. Stay safe.',
  'Congratulations! {name} ({class}) has been selected for the inter-school competition.',
];

/** Sending panel: one tap per recipient opens WhatsApp / SMS on this device with the message filled in. */
function SendPanel({ msg, onClose }) {
  const [done, setDone] = useState({});
  const wa = msg.channel === 'WhatsApp';
  const count = Object.values(done).filter(Boolean).length;
  const phones = msg.recipients.map(r => r.phone);
  const personal = msg.recipients.some(r => r.text !== msg.body);
  return (<Modal title={`Send ${msg.channel} · ${msg.recipients.length} recipient${msg.recipients.length === 1 ? '' : 's'}`} onClose={onClose} wide
    footer={<><span className="small muted">{count} of {msg.recipients.length} sent</span><div className="spacer" /><button className="btn" onClick={onClose}>Done</button></>}>
    <div className="stack">
      <div className="alert info small">Each button opens {wa ? 'WhatsApp' : 'your SMS app'} with the number and message filled in – just tap Send there.
        {wa ? ' Use this on a phone (or a computer with WhatsApp Desktop/Web).' : ' Use this on a phone.'}</div>
      {!wa && !personal && <div className="row"><a className="btn secondary" href={smsLink(phones, msg.body)}>📨 Open SMS app with all {phones.length} numbers</a>
        <span className="small muted">Works on most Android phones; your SIM's SMS charges apply.</span></div>}
      <div className="row"><button className="btn sm secondary" onClick={() => { navigator.clipboard?.writeText(phones.map(p => '+' + p).join(', ')); }}>📋 Copy all numbers</button>
        <button className="btn sm secondary" onClick={() => navigator.clipboard?.writeText(msg.body)}>📋 Copy message</button></div>
      {msg.missing?.length > 0 && <div className="alert small">No valid mobile number for: {msg.missing.map(m => `${m.name} (${m.class}-${m.section})`).join(', ')}</div>}
      <div className="card flush"><div className="table-wrap"><table><tbody>
        {msg.recipients.map(r => <tr key={r.phone} style={done[r.phone] ? { opacity: 0.55 } : null}>
          <td><b>{r.names.join(' & ')}</b><div className="small muted">{r.classes.join(', ')} · +{r.phone}</div>
            {personal && <div className="small" style={{ marginTop: 2 }}>{r.text}</div>}</td>
          <td className="right nowrap">{done[r.phone] && <Badge tone="ok">Opened</Badge>}{' '}
            <a className={`btn sm ${wa ? 'ok' : ''}`} href={wa ? waLink(r.phone, r.text) : smsLink(r.phone, r.text)} target={wa ? '_blank' : undefined} rel="noreferrer"
              onClick={() => setDone(d => ({ ...d, [r.phone]: true }))}>{wa ? '🟢 WhatsApp' : '✉️ SMS'}</a></td></tr>)}
      </tbody></table></div></div>
    </div>
  </Modal>);
}

function Compose({ onSent }) {
  const { user } = useAuth();
  const [f, setF] = useState({ channel: 'WhatsApp', body: '', audience: user.role === 'teacher' ? { type: 'classes', targets: [] } : { type: 'school' }, also_notice: true });
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);
  const sms = f.channel === 'SMS', parts = Math.max(1, Math.ceil(f.body.length / 160));
  const check = async () => { const r = await run(() => post('/messages/recipients', { audience: f.audience, body: f.body })); if (r) setPreview(r); };
  const send = async () => {
    setBusy(true);
    const r = await run(() => post('/messages', f), (r) => `Ready to send to ${r.recipients.length} recipient(s)`);
    setBusy(false);
    if (r) { onSent({ ...f, recipients: r.recipients, missing: r.missing }); setPreview(null); setF({ ...f, body: '' }); }
  };
  return (<div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 420px), 1fr))', alignItems: 'start' }}>
    <div className="card stack">
      <div className="seg"><button className={!sms ? 'on' : ''} onClick={() => setF({ ...f, channel: 'WhatsApp' })}>🟢 WhatsApp</button><button className={sms ? 'on' : ''} onClick={() => setF({ ...f, channel: 'SMS' })}>✉️ SMS</button></div>
      <div><b className="small muted">Send to</b><div style={{ marginTop: 6 }}><AudiencePicker value={f.audience} onChange={(audience) => { setF({ ...f, audience }); setPreview(null); }} /></div></div>
      <label className="f">Message *<textarea rows={6} value={f.body} maxLength={1000} onChange={(e) => setF({ ...f, body: e.target.value })} placeholder="Type your message…" />
        <span className="small" style={{ fontWeight: 400 }}>{f.body.length} characters{sms ? ` · ${parts} SMS part${parts > 1 ? 's' : ''} per recipient` : ''}</span></label>
      <div className="row small" style={{ gap: 6 }}>Insert:{TAGS.map(([t, l]) => <button key={t} type="button" className="btn sm secondary" title={l} onClick={() => setF({ ...f, body: f.body + t })}>{t}</button>)}</div>
      <label className="row small"><input type="checkbox" checked={f.also_notice} onChange={(e) => setF({ ...f, also_notice: e.target.checked })} /> Also post it in the app's Notices for these students & parents</label>
      <div className="row"><button className="btn secondary" type="button" onClick={check}>👥 Check recipients</button><div className="spacer" />
        <button className="btn" disabled={busy || !f.body.trim()} onClick={send}>{busy ? 'Preparing…' : `Send ${f.channel}`}</button></div>
      {preview && <div className="alert info small">{preview.audience_label}: <b>{preview.recipients.length}</b> mobile number{preview.recipients.length === 1 ? '' : 's'}
        {preview.missing.length > 0 && ` · ${preview.missing.length} student(s) without a valid number`}</div>}
    </div>
    <div className="card stack"><h3 style={{ margin: 0 }}>Quick messages</h3>
      {SAMPLES.map((s, k) => <button key={k} type="button" className="btn secondary" style={{ whiteSpace: 'normal', textAlign: 'left', justifyContent: 'flex-start', fontWeight: 400 }} onClick={() => setF({ ...f, body: s })}>{s}</button>)}
      <div className="small muted">Messages go out from your own phone's WhatsApp or SMS app, at no extra cost. Automatic bulk sending needs an SMS/WhatsApp provider account; ask the administrator.</div>
    </div>
  </div>);
}

function History({ onOpen }) {
  const [rows] = useData('/messages');
  if (!rows) return <Loading />;
  return (<div className="card flush"><div className="table-wrap"><table>
    <thead><tr><th>Sent</th><th>Channel</th><th>To</th><th>Message</th><th className="num">Recipients</th><th /></tr></thead>
    <tbody>{rows.map(m => <tr key={m.id}><td className="nowrap">{fmtDate(m.created_at)}<div className="small muted">{m.sent_by_name}</div></td>
      <td><Badge tone={m.channel === 'WhatsApp' ? 'ok' : 'info'}>{m.channel}</Badge></td><td className="small">{m.audience_label}</td>
      <td className="small" style={{ maxWidth: 360 }}>{m.body}</td><td className="num">{m.recipients}</td>
      <td className="right"><button className="btn sm secondary" onClick={() => onOpen(m)}>Send again</button></td></tr>)}</tbody></table>
    {!rows.length && <div className="empty">No messages sent yet.</div>}</div></div>);
}

export default function Messages() {
  const [tab, setTab] = useState('new');
  const [panel, setPanel] = useState(null);
  const reopen = async (m) => { const r = await run(() => get(`/messages/${m.id}/recipients`)); if (r) setPanel(r); };
  return (<Page title="SMS & WhatsApp" sub="Message the whole school, a class, a group of classes or individual students' parents">
    <div className="tabs"><button className={tab === 'new' ? 'on' : ''} onClick={() => setTab('new')}>New message</button><button className={tab === 'history' ? 'on' : ''} onClick={() => setTab('history')}>Sent messages</button></div>
    {tab === 'new' ? <Compose onSent={setPanel} /> : <History onOpen={reopen} />}
    {panel && <SendPanel msg={panel} onClose={() => setPanel(null)} />}
  </Page>);
}
