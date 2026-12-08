/* When a sound effect plays and when it is skipped (js/app/sounds.js), without a browser: the file runs in a
   Node vm with the few page names it reads stubbed. The browser side (a real tap, the toggle, WhatsApp) is
   section 47 of the live walk. Run: node tests/sounds.test.js */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

function page(o) {
  o = o || {};
  const listeners = {}, buzz = [], started = [], stored = {};
  const ctx = {
    state: 'suspended', currentTime: 0, destination: {},
    resume() { this.state = 'running'; return Promise.resolve(); },
    createGain: () => ({ connect() {}, gain: { value: 1, cancelScheduledValues() {}, setValueAtTime() {}, linearRampToValueAtTime() {} } }),
    createBufferSource: () => ({ connect() {}, start(at) { started.push(this.buffer); }, stop() {} }),
    decodeAudioData: (b, ok) => ok({ decoded: true })
  };
  const view = { contains: () => true, querySelector: () => null };
  const sb = {
    console, setTimeout: (f) => 0, Date, Promise, Set, Map, URL,
    window: { AudioContext: o.noAudio ? undefined : function () { return ctx; } },
    navigator: { userAgent: 'test', vibrate: o.noVibrate ? undefined : p => { buzz.push(p); return true; }, userActivation: { hasBeenActive: true } },
    document: { addEventListener: (t, f, opt) => { (listeners[t] = listeners[t] || []).push(f); }, createElement: () => ({ canPlayType: () => 'probably' }) },
    fetch: () => Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve(new ArrayBuffer(8)) }),
    user: { set: Object.assign({}, o.set || {}), gen: {} },
    audio: { now: null }, audioFiles: { el: null }, synth: null, IOS: !!o.ios, IN_APP: !!o.inApp,
    ui: { view: 'hoy' }, afterRender: [], A: {}, TOGGLES: new Set(['setBig', 'setSfx']),
    $: id => (id === 'view' ? view : null), readLocal: k => stored[k], writeLocal: (k, v) => { stored[k] = v; },
    save() {}, render() {}, pick: () => ''
  };
  vm.createContext(sb);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'app', 'sounds.js'), 'utf8'), sb);
  vm.runInContext('this.T = { sfxPlay, sfxWhyNot, sfxWake, sfxHush, sfx }', sb);
  const fire = (t, ev) => (listeners[t] || []).forEach(f => f(ev || {}));
  const click = (a, extra) => fire('click', { target: { closest: () => Object.assign({ dataset: Object.assign({ a }, (extra && extra.dataset) || {}), id: (extra && extra.id) || '', disabled: false, classList: { contains: c => !!(extra && extra.sel && c === 'sel') } }) } });
  return { sb, T: sb.T, ctx, buzz, started, stored, fire, click, view };
}
const flush = () => new Promise(r => setImmediate(r));
const tests = [];
const test = (name, f) => tests.push([name, f]);

test('nothing before the first tap, then a cue plays once its file is in', async () => {
  const p = page();
  assert.strictEqual(p.T.sfxWhyNot('step'), 'no-gesture');
  assert.strictEqual(p.T.sfx.ctx, null, 'no audio context before a tap');
  p.fire('pointerdown');
  await flush(); await flush(); await flush();
  assert.strictEqual(p.ctx.state, 'running');
  // Eight since «Mi bitácora» (docs/ux-bitacora.md): the thunk of the postmark, «stamp», joined the seven cues.
  assert.strictEqual(Object.keys(p.T.sfx.buf).length, 8, 'the eight files are fetched after the tap');
  assert.strictEqual(p.T.sfxPlay('step'), '');
  assert.strictEqual(p.started.length, 1);
  assert.deepStrictEqual(p.buzz, [8], 'the same moment vibrates');
});
test('«Edición especial»: the ready chime with a vibration of its own on Android (docs/ux-bitacora.md, «Sorpresas»)', async () => {
  const p = page(); p.fire('pointerdown'); await flush(); await flush(); await flush();
  assert.strictEqual(p.T.sfxPlay('ready', { buzz: 'edition' }), '');
  assert.strictEqual(p.started.length, 1, 'the ready file plays');
  assert.strictEqual(JSON.stringify(p.buzz), '[[10,70,10,70,26]]', 'its own pattern, not the ready one');
});
test('never over the voice: a file, the phone voice or a phrase about to be said', async () => {
  const p = page(); p.fire('pointerdown'); await flush(); await flush(); await flush();
  p.sb.audio.now = { text: 'x' };
  assert.strictEqual(p.T.sfxPlay('done'), 'voice');
  p.sb.audio.now = null; p.sb.audioFiles.el = { paused: false, ended: false };
  assert.strictEqual(p.T.sfxWhyNot('done'), 'voice');
  p.sb.audioFiles.el = { paused: true }; p.sb.synth = { speaking: true };
  assert.strictEqual(p.T.sfxWhyNot('done'), 'voice');
  p.sb.synth = { speaking: false, pending: false };
  assert.strictEqual(p.T.sfxWhyNot('done'), '');
  assert.strictEqual(p.started.length, 0, 'nothing was played over the voice');
  assert.deepStrictEqual(p.buzz, [], 'and nothing vibrated');
});
test('"Sonidos" off: no sound and no vibration; on by default', async () => {
  const p = page({ set: { sfx: 0 } }); p.fire('pointerdown'); await flush();
  assert.strictEqual(p.T.sfx.ctx, null, 'off: not even an audio context');
  assert.strictEqual(p.T.sfxPlay('tap'), 'off');
  assert.deepStrictEqual(p.buzz, []);
  const q = page();
  assert.notStrictEqual(q.T.sfxWhyNot('tap'), 'off', 'a profile without the setting has sounds on');
});
test('the in-app browsers: no audio, the vibration only', async () => {
  const p = page({ inApp: true }); p.fire('pointerdown'); await flush();
  assert.strictEqual(p.T.sfx.ctx, null);
  assert.strictEqual(p.T.sfxPlay('said'), 'in-app');
  assert.strictEqual(JSON.stringify(p.buzz), "[[10,60,14]]");
});
test('an iPhone never vibrates (the web has no haptics there); a double tap is one sound', async () => {
  const p = page({ ios: true }); p.fire('pointerdown'); await flush(); await flush(); await flush();
  assert.strictEqual(p.T.sfxPlay('tap'), '');
  assert.strictEqual(p.T.sfxPlay('tap'), 'repeat');
  assert.strictEqual(p.started.length, 1);
  assert.deepStrictEqual(p.buzz, []);
});
test('which tap asks for which cue; answers to practice questions ask for none', async () => {
  const p = page(); p.fire('pointerdown'); await flush(); await flush(); await flush();
  const last = () => p.T.sfx.played[p.T.sfx.played.length - 1].name;
  p.click('next', { id: 'said' }); assert.strictEqual(last(), 'said');
  p.T.sfx.last = '';
  p.click('next'); assert.strictEqual(last(), 'step');
  p.T.sfx.last = '';
  p.click('setBig'); assert.strictEqual(last(), 'tap');
  const n = p.T.sfx.played.length;
  p.click('setBig', { sel: true });   // tapping what is already chosen
  for (const a of ['exPick', 'exPiece', 'listenAns', 'recallAns', 'play', 'tab', 'setSfx']) p.click(a);
  assert.strictEqual(p.T.sfx.played.length, n, 'no cue for an answer, a listen button, a tab or the toggle itself');
  p.click('cAnimal'); assert.strictEqual(last(), 'keepsake');
  // «Me pasó»: a moment lived brings its special stamp, with the keepsake's cue (docs/ux-bitacora.md); not twice
  p.T.sfx.last = ''; const m = p.T.sfx.played.length;
  p.click('ms', { dataset: { v: 'said_it' } }); assert.strictEqual(last(), 'keepsake');
  p.sb.user.ms = { said_it: { d: '2026-12-06' } }; p.T.sfx.last = '';
  p.click('ms', { dataset: { v: 'said_it' } }); assert.strictEqual(p.T.sfx.played.length, m + 1, 'a moment already lived asks for nothing');
});
test('a class finished: «done»; a review with its result: «week»; each once', async () => {
  const p = page(); p.fire('pointerdown'); await flush(); await flush(); await flush();
  const run = () => p.sb.afterRender.forEach(f => f());
  p.sb.ui = { view: 'class', fresh: true };
  p.view.querySelector = s => (s === '#cdone' ? {} : null);
  run(); run();
  assert.strictEqual(p.T.sfx.played.map(x => x.name).join(), 'done', 'once, however often the screen is drawn');
  p.sb.ui = { view: 'hoy' }; run();
  p.T.sfx.last = '';
  p.sb.ui = { view: 'class', fresh: true };
  p.view.querySelector = s => (s === '#cdone' || s === '#cpResult' ? {} : null);
  run();
  assert.strictEqual(p.T.sfx.played[p.T.sfx.played.length - 1].name, 'week');
});
test('the end of a class on today\'s page: nothing while the stamp waits, its cue 0.4 s after «Timbrar», at once when played again', async () => {
  const p = page(); p.fire('pointerdown'); await flush(); await flush(); await flush();
  const run = () => p.sb.afterRender.forEach(f => f());
  let strike = true;
  const end = { dataset: { cue: 'done' } };
  p.view.querySelector = s => (s === '#cdone' ? end : s === '#strike' && strike ? {} : null);
  p.sb.ui = { view: 'class', fresh: true, ritual: 'new' };
  run(); run();
  assert.strictEqual(p.T.sfx.played.length, 0, 'the stamp settles in silence: no cue before the strike');
  assert.strictEqual(p.T.sfxPlay('stamp'), '', 'the thunk at the tap');
  assert.strictEqual(JSON.stringify(p.buzz), '[[20]]', 'and one 20 ms pulse on Android');
  strike = false; p.sb.ui.ritual = 'struck'; p.sb.ui.struckAt = Date.now();
  const at = [];
  p.ctx.createBufferSource = () => ({ connect() {}, start(t) { at.push(t); }, stop() {} });
  run(); run();
  assert.strictEqual(p.T.sfx.played.map(x => x.name).join(), 'stamp,done', 'then the class\'s own cue, once');
  assert.ok(Math.abs(at[0] - 0.4) < 1e-9, 'scheduled 0.4 s after the thunk: ' + at[0]);
  // a special stamp («De vuelta») has the keepsake's cue; a class played again, struck already, has its cue at once
  p.sb.ui = { view: 'hoy' }; run();
  p.T.sfx.last = ''; end.dataset.cue = 'keepsake';
  p.sb.ui = { view: 'class', fresh: true, ritual: '', struckAt: 0 };
  run();
  assert.strictEqual(p.T.sfx.played[p.T.sfx.played.length - 1].name, 'keepsake');
  assert.strictEqual(at[at.length - 1], 0, 'at once');
});
test('the iPhone\'s haptic: a hidden switch under the tap, only on an iPhone, with sounds on', async () => {
  const made = [];
  const elOf = tag => ({ tag, attrs: {}, kids: [], dataset: {}, setAttribute(k, v) { this.attrs[k] = v; }, addEventListener() {}, appendChild(k) { this.kids.push(k); }, querySelector() { return this.kids.find(k => k.className === 'hx') || null; } });
  const arm = o => {
    const p = page(o);
    p.sb.document.createElement = tag => { const e = elOf(tag); made.push(e); if (tag === 'audio') e.canPlayType = () => 'probably'; return e; };
    const el = elOf('button');
    vm.runInContext('this.arm = sfxArm', p.sb);
    p.sb.arm(el, 'stamp');
    return el;
  };
  const ios = arm({ ios: true });
  assert.strictEqual(ios.kids.length, 1, 'one label over the control');
  const label = ios.kids[0], sw = label.kids[0];
  assert.deepStrictEqual([label.tag, label.className, label.attrs['aria-hidden'], sw.tag, sw.type, 'switch' in sw.attrs, sw.tabIndex], ['label', 'hx', 'true', 'input', 'checkbox', true, -1]);
  assert.strictEqual(ios.dataset.hx, 'stamp');
  assert.strictEqual(ios.querySelector(), label);
  assert.strictEqual(arm({ ios: false }).kids.length, 0, 'not on other phones (Android vibrates)');
  assert.strictEqual(arm({ ios: true, set: { sfx: 0 } }).kids.length, 0, 'not with «Sonidos» off');
});
test('a voice that starts fades every cue still sounding, not only the newest (audio tester, U-5)', async () => {
  const p = page(); p.fire('pointerdown'); await flush(); await flush(); await flush();
  const stopped = [];
  p.ctx.createBufferSource = () => ({ connect() {}, start() {}, stop() { stopped.push(this.buffer); } });
  assert.strictEqual(p.T.sfxPlay('said'), '');
  p.T.sfx.last = '';
  assert.strictEqual(p.T.sfxPlay('tap'), '', 'a tap within the first cue');
  assert.strictEqual(p.T.sfx.on.size, 2, 'both are sounding');
  p.T.sfxHush();
  assert.deepStrictEqual(stopped, [p.T.sfx.buf.said, p.T.sfx.buf.tap], 'both fade and stop');
  assert.strictEqual(p.T.sfx.on.size, 0);
  assert.strictEqual(p.T.sfx.src, null);
  p.T.sfxHush();
  assert.strictEqual(stopped.length, 2, 'nothing is stopped twice');
});
test('your topic is ready: a chime once per topic, only once heard', async () => {
  const p = page();
  p.sb.user.gen = { topic: 'gen-ajedrez' };
  p.view.querySelector = s => (s === '#genCard' ? { textContent: 'Nuevo Tus clases de Ajedrez están listas' } : null);
  const run = () => p.sb.afterRender.forEach(f => f());
  run();
  assert.strictEqual(p.stored['ye-sfx-ready'], undefined, 'before a tap it waits for a later screen');
  p.fire('pointerdown'); await flush(); await flush(); await flush();
  run();
  assert.strictEqual(p.stored['ye-sfx-ready'], 'gen-ajedrez');
  p.T.sfx.last = '';
  const n = p.T.sfx.played.length; run();
  assert.strictEqual(p.T.sfx.played.length, n, 'not again for the same topic');
});

(async () => {
  for (const [name, f] of tests) { await f(); console.log('ok - ' + name); }
  console.log(`\nsounds: ${tests.length} tests passed`);
})().catch(e => { console.error(e); process.exit(1); });
