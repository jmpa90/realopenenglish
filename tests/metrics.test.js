// The anonymous counts of js/metrics.js: what is sent, when, and that nothing breaks when /api/e is missing.
//   node tests/metrics.test.js
'use strict';
const assert = require('assert');
const M = require('../js/metrics.js');

function env(opts = {}) {
  const store = opts.store || {};
  const sent = [];
  let now = new Date(opts.start || '2026-12-05T10:00:00');
  const e = {
    storage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = v; } },
    send: opts.send || (body => { sent.push(JSON.parse(body)); return true; }),
    now: () => now, ua: opts.ua || 'Mozilla/5.0 (Linux; Android 14; Pixel 7) Mobile', touch: 5, app: !!opts.app, off: !!opts.off,
  };
  return { e, store, sent, events: () => sent.flatMap(b => b.e), later(ms) { now = new Date(now.getTime() + ms); }, setDay(s) { now = new Date(s); } };
}
const H = 3600 * 1000, D = 24 * H;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('ok', name); };

test('device types', () => {
  const ua = {
    iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile/15E148',
    android_phone: 'Mozilla/5.0 (Linux; Android 13; SM-A135M) Mobile Safari/537.36',
    android_tablet: 'Mozilla/5.0 (Linux; Android 13; SM-X200) Safari/537.36',
    desktop: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120',
    other: 'curl/8',
  };
  for (const [want, s] of Object.entries(ua)) assert.strictEqual(M.device(s, 0), want);
  assert.strictEqual(M.device('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605', 5), 'ipad');
  assert.strictEqual(M.device('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605', 0), 'desktop');
});

test('open: once a day, with the time since the first visit', () => {
  const t = env();
  let m = M.create(t.e); m.open(); m.open();
  t.later(2 * H); m = M.create(t.e); m.open();
  assert.deepStrictEqual(t.events(), [['open', { dev: 'android_phone', ret: 'new', app: '0' }]]);
  t.later(D); M.create(t.e).open();
  t.later(9 * D); M.create(t.e).open();
  assert.deepStrictEqual(t.events().map(x => x[1].ret), ['new', 'd1', 'd7_29']);
});

test('the first class, the next day and the weeks: once each, with the cohort week', () => {
  const t = env();
  const m = M.create(t.e);
  m.open();
  m.classStart('pets', 1, true);
  m.step('phrase', 'pets', 1);
  m.classDone('pets', 1, 1);
  m.classStart('pets', 1, false); m.classDone('pets', 1, 2);
  m.flush();
  const ms = () => t.events().filter(x => x[0] === 'milestone').map(x => x[1].m);
  assert.deepStrictEqual(ms(), ['first_start', 'first_class']);
  assert.ok(t.events().filter(x => x[0] === 'milestone').every(x => x[1].cohort === '2026-W49'));
  t.later(D);
  const m2 = M.create(t.e); m2.open(); m2.open();
  m2.classDone('family', 4, 20); m2.classDone('family', 5, 21); m2.flush();
  assert.deepStrictEqual(ms(), ['first_start', 'first_class', 'back_next_day', 'week2', 'week4']);
  assert.strictEqual(t.events().filter(x => x[0] === 'class_done').length, 4);
});

test('coming back two days later is not the next day', () => {
  const t = env();
  const m = M.create(t.e); m.open(); m.classStart('pets', 1, true); m.classDone('pets', 1, 1);
  t.later(2 * D); M.create(t.e).open();
  assert.ok(!t.events().some(x => x[1].m === 'back_next_day'));
});

test('a learner who already had classes before counting began is not a first class', () => {
  const t = env();
  const m = M.create(t.e); m.open(); m.classStart('pets', 1, false); m.classDone('pets', 1, 7); m.flush();
  assert.ok(!t.events().some(x => x[0] === 'milestone'));
});

test('where a class is left: on quitting, or found later on the phone', () => {
  const t = env();
  let m = M.create(t.e); m.open();
  m.classStart('soccer', 1, true); m.step('slot', 'soccer', 1); m.classLeft(); m.classLeft(); m.flush();
  assert.deepStrictEqual(t.events().filter(x => x[0] === 'left'), [['left', { dev: 'android_phone', topic: 'soccer', step: 'slot' }]]);
  m.classStart('soccer', 1, false); m.step('talk', 'soccer', 1);
  t.later(10 * 60 * 1000); m = M.create(t.e); m.open(); m.flush();
  assert.strictEqual(t.events().filter(x => x[0] === 'left').length, 1, 'ten minutes away is not leaving');
  t.later(H); m = M.create(t.e); m.open(); m.flush();
  assert.deepStrictEqual(t.events().filter(x => x[0] === 'left').map(x => x[1].step), ['slot', 'talk']);
  m.classStart('soccer', 1, false); m.step('weird', 'soccer', 1); m.classLeft(); m.flush();
  assert.strictEqual(t.events().filter(x => x[0] === 'left').pop()[1].step, 'other');
  // A finished class is never left.
  m.classStart('soccer', 2, false); m.step('ex', 'soccer', 2); m.classDone('soccer', 2, 3); m.classLeft(); m.flush();
  assert.strictEqual(t.events().filter(x => x[0] === 'left').length, 3);
});

test('ChatGPT and the installed app', () => {
  const t = env({ app: true });
  const m = M.create(t.e); m.open(); m.handoff(); m.installed(); m.flush();
  assert.deepStrictEqual(t.events().map(x => x[0]), ['open', 'pwa_install', 'handoff']);
  assert.strictEqual(t.events()[0][1].app, '1');
});

test('batches of ten are sent on their own; nothing else leaves the phone', () => {
  const t = env();
  const m = M.create(t.e);
  for (let i = 0; i < 9; i++) m.handoff();
  assert.strictEqual(t.sent.length, 0);
  m.handoff();
  assert.strictEqual(t.sent.length, 1);
  assert.strictEqual(t.sent[0].v, 1);
  assert.strictEqual(t.sent[0].e.length, 10);
  const allowed = { open: ['dev', 'ret', 'app'], class_start: ['dev', 'topic', 'wk'], class_done: ['dev', 'topic', 'wk'],
    left: ['dev', 'topic', 'step'], milestone: ['dev', 'm', 'cohort'], handoff: ['dev'], pwa_install: ['dev'] };
  m.open(); m.classStart('pets', 1, true); m.classLeft(); m.flush();
  for (const [name, props] of t.events()) {
    assert.ok(allowed[name], name);
    Object.keys(props).forEach(k => assert.ok(allowed[name].includes(k), name + '.' + k));
  }
});

test('when /api/e is missing or the beacon fails, the queue waits and nothing throws', () => {
  let ok = false;
  const t = env({ send: () => ok });
  const m = M.create(t.e);
  for (let i = 0; i < 12; i++) m.handoff();
  assert.strictEqual(m.state().q.length, 12);
  const t2 = env({ send: () => { throw new Error('no network'); } });
  const m2 = M.create(t2.e); m2.handoff(); m2.flush();
  ok = true; m.flush();
  assert.strictEqual(m.state().q.length, 0);
  // The queue on the phone is bounded.
  const t3 = env({ send: () => false });
  for (let i = 0; i < 80; i++) M.create(t3.e).handoff();
  assert.ok(JSON.parse(t3.store['ye-m']).q.length <= 51);
});

test('Global Privacy Control or Do Not Track: nothing is sent or kept', () => {
  const t = env({ off: true });
  const m = M.create(t.e);
  m.open(); m.classStart('pets', 1, true); m.classDone('pets', 1, 1); m.handoff(); m.flush();
  assert.strictEqual(t.sent.length, 0);
  assert.deepStrictEqual(Object.keys(t.store), []);
});

test('boot in a page without storage or beacon still gives a working, silent counter', () => {
  const listeners = {};
  const w = { navigator: { userAgent: 'x' }, addEventListener: (k, f) => { listeners[k] = f; },
    get localStorage() { throw new Error('blocked'); }, Blob: function () {}, document: { addEventListener() {} } };
  const api = M.boot(w);
  ['open', 'classStart', 'step', 'classDone', 'classLeft', 'handoff', 'installed', 'flush'].forEach(k => assert.doesNotThrow(() => api[k]('pets', 1, 1)));
  const sent = [];
  const w2 = { navigator: { userAgent: 'x', sendBeacon: (u, b) => { sent.push(u); return true; } }, addEventListener: (k, f) => { listeners[k] = f; },
    localStorage: { getItem: () => null, setItem() {} }, Blob: function () {}, document: { addEventListener() {}, visibilityState: 'hidden' } };
  M.boot(w2);
  listeners.pagehide();
  assert.deepStrictEqual(sent, ['/api/e']);
  const w3 = Object.assign({}, w2, { navigator: { userAgent: 'x', globalPrivacyControl: true, sendBeacon: () => { throw new Error('must not send'); } } });
  M.boot(w3).handoff();
});

console.log(`${n} metrics tests passed`);
