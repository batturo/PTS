import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pts-camera-'));
process.env.DATA_DIR = dir;
let server, base, db, today, T = {}, key, ids;
const call = async (method, url, { as, body, device } = {}) => {
  const headers = { 'Content-Type': 'application/json' };
  if (as) headers.Authorization = `Bearer ${T[as]}`;
  if (device) headers['X-Device-Key'] = device;
  const r = await fetch(base + url, { method, headers, body: body && JSON.stringify(body) });
  return { status: r.status, body: await r.json() };
};
const C = { class: '10', section: 'A' };
const Q = '?class=10&section=A';
const event = (over = {}) => ({ event_id: 'e1', admission_no: '2026001', seen_at: new Date(Date.now() - 60e3).toISOString(), confidence: 0.97, ...over });
const send = (...events) => call('POST', '/camera/device/events', { device: key, body: { events } });
const review = async () => Object.fromEntries((await call('GET', `/camera/review${Q}`, { as: 'teacher' })).body.rows.map(r => [r.admission_no, r]));
const consent = (adm, status, as = 'teacher') => call('POST', '/camera/consents', { as, body: { student_id: ids[adm], status, guardian_name: 'X', method: 'Signed form', consent_date: today } });

before(async () => {
  ({ db } = await import('../src/db.js'));
  ({ today: today } = await import('../src/util.js')); today = today();
  (await import('../src/demo.js')).seedDemo();
  server = (await import('../src/app.js')).createApp().listen(0);
  base = `http://127.0.0.1:${server.address().port}/api`;
  for (const [u, p] of [['admin', 'admin123'], ['teacher', 'teacher123'], ['teacher2', 'teacher123'], ['P2026001', 'parent123']]) {
    T[u] = (await call('POST', '/auth/login', { body: { username: u, password: p } })).body.token;
    assert.ok(T[u]);
  }
  ids = Object.fromEntries(db.prepare('SELECT id, admission_no FROM students').all().map(s => [s.admission_no, s.id]));
});
after(() => { server.close(); fs.rmSync(dir, { recursive: true, force: true }); });

test('simulation shows every case and saves no attendance until confirmed', async () => {
  assert.equal((await call('POST', '/camera/simulate', { as: 'teacher', body: C })).status, 403);
  const s = await call('POST', '/camera/simulate', { as: 'admin', body: C });
  assert.deepEqual(s.body, { sent: 2, accepted: 2, missed: 1 });
  await call('POST', '/camera/simulate', { as: 'admin', body: C }); // repeatable
  assert.equal(db.prepare('SELECT COUNT(*) c FROM cam_sightings').get().c, 2);
  const r = await review();
  assert.deepEqual(['2026001', '2026002', '2026003', '2026004'].map(a => [r[a].camera, r[a].suggestion]),
    [['seen', 'P'], ['check', null], ['not_seen', null], ['no_consent', null]]);
  assert.equal(db.prepare('SELECT COUNT(*) c FROM attendance WHERE date=? AND student_id<=?').get(today, ids['2026004']).c, 0);
  const ok = await call('POST', '/camera/confirm', { as: 'teacher', body: { ...C, date: today, records: [{ student_id: ids['2026001'], status: 'P' }, { student_id: ids['2026002'], status: 'P' }, { student_id: ids['2026003'], status: '' }] } });
  assert.deepEqual(ok.body, { ok: true, saved: 2, left: 2 });
  const a = (adm) => db.prepare('SELECT status, source, arrival_time FROM attendance WHERE date=? AND student_id=?').get(today, ids[adm]);
  assert.deepEqual({ ...a('2026001') }, { status: 'P', source: 'Simulated camera', arrival_time: '07:40' });
  assert.deepEqual({ ...a('2026002') }, { status: 'P', source: 'Manual', arrival_time: null });
  assert.equal(a('2026003'), undefined);
  // the ordinary attendance screen keeps the source if unchanged and clears it if the teacher changes the mark
  const manual = (status) => call('POST', '/attendance', { as: 'teacher', body: { ...C, date: today, records: [{ student_id: ids['2026001'], status }] } });
  await manual('P'); assert.equal(a('2026001').arrival_time, '07:40');
  await manual('A'); assert.deepEqual({ ...a('2026001') }, { status: 'A', source: null, arrival_time: null });
});

test('only the class teacher, an administrator and keyed devices have access', async () => {
  for (const as of ['teacher2', 'P2026001']) {
    assert.equal((await call('GET', `/camera/review${Q}`, { as })).status, 403);
    assert.equal((await call('GET', `/camera/consents${Q}`, { as })).status, 403);
    assert.equal((await call('POST', '/camera/confirm', { as, body: { ...C, date: today, records: [] } })).status, 403);
    assert.equal((await consent('2026001', 'Withdrawn', as)).status, 403);
  }
  assert.equal((await call('POST', '/camera/devices', { as: 'teacher', body: { name: 'x' } })).status, 403);
  assert.equal((await call('POST', '/camera/device/events', { as: 'admin', body: { events: [] } })).status, 401);
  assert.equal((await call('GET', '/camera/review' + Q)).status, 401);
  const other = await call('POST', '/camera/confirm', { as: 'teacher', body: { ...C, date: today, records: [{ student_id: ids['2026005'], status: 'P' }] } });
  assert.equal(other.status, 400);
});

test('a real device replaces simulation and its events are checked', async () => {
  const d = await call('POST', '/camera/devices', { as: 'admin', body: { name: 'Main gate' } });
  key = d.body.key;
  assert.equal(db.prepare('SELECT COUNT(*) c FROM cam_sightings').get().c, 0);
  assert.equal((await call('POST', '/camera/simulate', { as: 'admin', body: C })).status, 409);
  assert.ok(!JSON.stringify((await call('GET', '/camera/devices', { as: 'admin' })).body).includes(key));
  assert.equal((await send(event())).body.accepted, 1);
  assert.equal((await send(event())).body.duplicate, 1);
  const bad = await send(event({ event_id: 'a', image: 'base64' }), event({ event_id: 'b', admission_no: '2026004' }), event({ event_id: 'c', admission_no: 'nobody' }),
    event({ event_id: 'd', confidence: 2 }), event({ event_id: 'e', seen_at: '2026-07-01 07:52' }), event({ event_id: 'f', seen_at: new Date(Date.now() + 3600e3).toISOString() }), null);
  assert.equal(bad.body.rejected, 7);
  assert.equal(bad.body.results[1].reason, 'no consent');
  assert.equal((await call('POST', '/camera/device/events', { device: key, body: {} })).status, 400);
});

test('withdrawing consent erases sightings and removes the student from the roster', async () => {
  const roster = async () => (await call('GET', '/camera/device/roster', { device: key })).body.admission_nos;
  assert.ok((await roster()).includes('2026001'));
  assert.equal((await consent('2026001', 'Withdrawn')).status, 200);
  assert.ok(!(await roster()).includes('2026001'));
  assert.equal(db.prepare('SELECT COUNT(*) c FROM cam_sightings WHERE student_id=?').get(ids['2026001']).c, 0);
  assert.equal((await send(event({ event_id: 'again' }))).body.rejected, 1);
  assert.equal(db.prepare('SELECT COUNT(*) c FROM cam_consents WHERE student_id=?').get(ids['2026001']).c, 2);
});

test('a disabled device is refused', async () => {
  const id = db.prepare('SELECT id FROM cam_devices').get().id;
  await call('PUT', `/camera/devices/${id}`, { as: 'admin', body: { active: false } });
  assert.equal((await send()).status, 401);
});

test('sightings older than 30 days are deleted', async () => {
  const device = db.prepare('SELECT id FROM cam_devices').get().id;
  db.prepare("INSERT INTO cam_sightings(device_id, event_id, student_id, date, time, confidence) VALUES (?, 'old', ?, '2020-01-01', '07:50', 0.95)").run(device, ids['2026002']);
  await review();
  assert.equal(db.prepare("SELECT COUNT(*) c FROM cam_sightings WHERE event_id='old'").get().c, 0);
});
