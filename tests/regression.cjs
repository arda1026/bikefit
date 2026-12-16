// Regression tests for the measurement / recommendation logic in index.html.
// Run: node tests/regression.cjs   (no dependencies; exits non-zero on failure)
// Code is pulled out of index.html by name, not by line number, so edits elsewhere do not break it.
const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

function fn(name) { // a top-level `function name(` (or `async function name(`) … matching `}`
  let i = html.indexOf('\nfunction ' + name + '(');
  if (i < 0) i = html.indexOf('\nasync function ' + name + '(');
  if (i < 0) throw new Error('function not found: ' + name);
  let j = html.indexOf('{', i), d = 0;
  for (; j < html.length; j++) { if (html[j] === '{') d++; else if (html[j] === '}' && --d === 0) break; }
  return html.slice(i + 1, j + 1);
}
function line(name) { // a one-line top-level `const name=…`
  const m = html.match(new RegExp('^const ' + name + '=.*$', 'm'));
  if (!m) throw new Error('const not found: ' + name);
  return m[0];
}
function obj(name) { // a multi-line `const name={ … };`
  const i = html.indexOf('\nconst ' + name + '={');
  if (i < 0) throw new Error('object not found: ' + name);
  return html.slice(i + 1, html.indexOf('\n};', i) + 3);
}

const SRC = [
  line('r0'), line('r1'), line('sgn'), line('median'), line('sd'), line('DEG'), obj('RANGES'), line('isTT'),
  line('KFRONT'), line('EVK'), line('MKMIN'), line('verified'), line('hitAll'),
  fn('status'), fn('recommend'), fn('finish'), fn('summarize'), line('trail'), line('newCycle'), fn('feed'),
].join('\n');

function run(ctx, expr) {
  const base = { performance, tr: x => x, today: () => '2026-12-15', stamp: () => '', recSrc: 'test', rec: false, SNAPK: [], cv: { width: 1000 }, T: { rej: { time: 0, span: 0, occl: 0 }, cycles: [], t0: 0 } };
  return vm.runInNewContext(SRC + '\n' + expr, { ...base, ...ctx });
}
const rx = (disc, analysis, rider = {}, bike = {}) => run({ S: { disc, analysis, rider, bike } }, 'recommend()').out.map(o => o.t);

let fail = 0;
function check(name, cond, info) {
  console.log((cond ? 'ok   ' : 'FAIL ') + name + (cond ? '' : '  →  ' + JSON.stringify(info)));
  if (!cond) fail++;
}
const noMM = out => !out.some(t => /\d+\s*mm/.test(t) && !/^把手寬度/.test(t));

// ---- the six reproduction cases from the external review (v1.16 output in comments) ----
let o;
o = rx('race', { kneeExt: 152, markers: false });           // v1.16: 接近邊界，建議用貼紙模式複測
check('race knee 152°, AI only → re-test, no adjustment', o.length === 1 && /複測/.test(o[0]), o);
o = rx('race', { kneeExt: 152, markers: true });            // v1.16: 坐墊高度 降低 約 9 mm
check('race knee 152°, marker mode but zero hits → same as AI', JSON.stringify(o) === JSON.stringify(rx('race', { kneeExt: 152 })), o);
o = rx('race', { kops: 18 });                               // v1.16: 坐墊前後位置合適
check('race KOPS +18 → not "fits", re-test', !o.some(t => /合適/.test(t)) && o.some(t => /複測/.test(t)), o);
o = rx('race', { kops: 21 });                               // v1.16: 坐墊後移 約 14 mm
check('race KOPS +21 → move back, no mm', o.some(t => /坐墊可考慮後移/.test(t)) && noMM(o), o);
o = rx('mtb', {}, { shoulder: 42 }, { L: 760 });            // v1.16: 把手寬度可考慮縮窄約 340 mm
check('MTB 760 mm bar → no bar-width advice', !o.some(t => /把手寬度/.test(t)), o);
o = rx('race', { torso: 55 });                              // v1.16: 把手降低 約 106 mm，reach 加長 約 114 mm
check('race torso 55° → direction only, no mm', o.some(t => /降低/.test(t)) && noMM(o), o);

// ---- KOPS band edges: ok ≤15, warn 16–20, bad ≥21 ----
const st = v => run({ S: { disc: 'race', analysis: null } }, 'status("kops",' + v + ')')[0];
check('KOPS status ±15 ok / ±16 ±20 warn / ±21 bad',
  ['ok', 'ok', 'warn', 'warn', 'warn', 'warn', 'bad', 'bad'].join() === [15, -15, 16, -16, 20, -20, 21, -21].map(st).join(), [15, -15, 16, -16, 20, -20, 21, -21].map(st));
o = rx('race', { kops: -21 });
check('race KOPS −21 → move forward', o.some(t => /坐墊可考慮前移/.test(t)), o);
o = rx('race', { kops: 18, ev: { kops: true } });
check('race KOPS +18 with marker evidence → move back', o.some(t => /坐墊可考慮後移/.test(t)), o);

// ---- evidence ----
o = rx('race', { kneeExt: 152, markers: true, ev: { kneeExt: true } });
check('race knee 152° with marker hits → lower saddle, no mm', o.some(t => /坐墊高度可考慮降低/.test(t)) && noMM(o), o);
o = rx('race', { kneeExt: 135 });
check('race knee 135° (bad) → raise saddle', o.some(t => /坐墊高度可考慮升高/.test(t)), o);
o = rx('race', { kneeExt: 145, kops: 0, torso: 36, elbow: 155 });
check('all in range → fits, nothing to change', o.every(t => /合適/.test(t)) && o.length === 3, o);
o = rx('endu', {}, { shoulder: 42 }, { L: 380 });
check('road bar 380 vs shoulder 42 cm → widen 40 mm', o.some(t => /加寬約 40 mm/.test(t)), o);
o = rx('tt', { torso: 35 });
check('TT torso 35° → arm pads lower, no mm', o.some(t => /墊肘高度可考慮降低/.test(t)) && noMM(o), o);
const conflict = rx('race', { torso: 55, elbow: 175 });
check('torso says lengthen, elbow says shorten → flagged, no reach direction', !conflict.some(t => /reach 可考慮/.test(t)) && conflict.some(t => /把手高度可考慮降低/.test(t)), conflict);

// ---- summarize: marker evidence comes from hits, not from the mode ----
const cyc = (hit) => ({ kneeExt: 150, kneeFlex: 70, hipMin: 50, torso: 35, shoulder: 85, elbow: 155, ankRom: 20, kopsPx: 5, span: 200, dur: 667, thigh: 200, shank: 200, ua: 140, fa: 120, trunk: 260, nf: 20,
  mkN: hit ? { hip: 20, kn: 20, an: 20, sh: 20, el: 20, wr: 20, mt: 20 } : {}, ev: hit ? { kneeExt: true, kneeFlex: true, hipMin: true, kops: true, ankRom: true } : {} });
let s = run({ S: { bike: { U: 170 } } }, 'summarize(' + JSON.stringify([cyc(false), cyc(false), cyc(false)]) + ')');
check('summarize, zero marker hits → no evidence', Object.values(s.ev).every(v => !v) && !s.mkRate, s.ev);
s = run({ S: { bike: { U: 170 } } }, 'summarize(' + JSON.stringify([cyc(true), cyc(true), cyc(true)]) + ')');
check('summarize, all hit → kneeExt/torso verified, hit rate 100%', s.ev.kneeExt && s.ev.torso && s.mkRate.kn === 1, s);
s = run({ S: { bike: { U: 170 } } }, 'summarize(' + JSON.stringify([cyc(true), cyc(false), cyc(false), cyc(false)]) + ')');
check('summarize, 1 of 4 cycles hit → not verified', !s.ev.kneeExt, s.ev);
check('summarize cadence from cycle duration (667 ms → 90 rpm)', Math.round(s.cad) === 90, s.cad);

// ---- finish: duration is media time (no playbackRate factor), rejects counted ----
const fin = (c, now) => run({ S: {} }, 'finish(' + JSON.stringify(c) + ',' + now + ');T');
const C = { t: 0, kneeMax: 150, kneeMin: 70, hipMin: 50, torso: [35], shoulder: [85], elbow: [155], ankMin: 80, ankMax: 100, kopsPx: 5, bxMin: 0, bxMax: 200, thigh: [1], shank: [1], ua: [1], fa: [1], trunk: [1], nf: 20, bad: 0, mkN: {}, ev: {}, ankLoEv: false, ankHiEv: false };
let t = fin(C, 667);
check('finish keeps a 667 ms cycle and records dur 667', t.cycles.length === 1 && t.cycles[0].dur === 667, t);
t = fin({ ...C, bad: 10 }, 667);
check('finish rejects a cycle with 50% occluded frames', t.cycles.length === 0 && t.rej.occl === 1, t.rej);
t = fin(C, 5000);
check('finish rejects a 5 s cycle (stall/seek)', t.cycles.length === 0 && t.rej.time === 1, t.rej);

// ---- feed: synthetic pedalling at 90 rpm (1.5 Hz), 30 fps, timestamps in media time ----
// frames: list of [timeMs, quality]; returns tracker state after feeding them while recording
function pedal(frames) {
  const js = `
   T={cx:null,cy:null,n:0,prevDx:null,lastB:0,cur:null,cycles:[],t0:0,lock:null,lastT:null,tA:null,tB:null,rej:{time:0,span:0,occl:0}};
   for(const [t,q] of ${JSON.stringify(frames)}){
     const th=2*Math.PI*1.5*t/1000,ball={x:500+85*Math.cos(th),y:600+85*Math.sin(th)};
     const knee=110+40*Math.cos(th-1);
     feed({side:'L',dir:1,q,knee,hip:60+20*Math.cos(th),torso:35,shoulder:85,elbow:155,ankle:90+10*Math.sin(th),thigh:200,shank:200,ua:140,fa:120,trunk:260,
           pts:{ball,kn:{x:520,y:450}}},t);
   }
   T`;
  return run({ S: { bike: { U: 170 } }, rec: true, grab: () => {} }, js);
}
const fr = (a, b, q = 1) => { const o = []; for (let t = a; t < b; t += 1000 / 30) o.push([t, q]); return o; };
t = pedal(fr(0, 10000));
const durs = t.cycles.map(c => Math.round(c.dur));
check('feed: 10 s at 90 rpm → ≥12 cycles of ~667 ms', t.cycles.length >= 12 && durs.every(d => Math.abs(d - 667) < 40), durs);
check('feed: side and direction locked after warm-up', t.lock && t.lock.side === 'L' && t.lock.dir === 1, t.lock);
let s2 = run({ S: { bike: { U: 170 } }, T: t }, 'summarize(' + JSON.stringify(t.cycles) + ')');
check('feed→summarize: cadence 90 rpm, recording span 10 s', Math.round(s2.cad) === 90 && s2.secs === 10, { cad: s2.cad, secs: s2.secs });
t = pedal([...fr(0, 5000), ...fr(2000, 8000)]);
check('feed: seeking back 3 s drops the partial cycle (no bogus durations)', t.cycles.every(c => Math.abs(c.dur - 667) < 40), t.cycles.map(c => Math.round(c.dur)));
t = pedal([...fr(0, 4000), ...fr(6000, 10000)]);
check('feed: 2 s gap (stall/seek forward) → no cycle spans the gap', t.cycles.every(c => c.dur < 1000), t.cycles.map(c => Math.round(c.dur)));
t = pedal(fr(0, 10000, 0.2));
check('feed: low landmark visibility → cycles rejected as occluded', t.cycles.length === 0 && t.rej.occl >= 12, t.rej);

// ---- summarizeFront uses the same scale rule as the live tiles (fScaleLive) ----
const FSRC = [line('median'), line('isTT'), line('fPct'), line('v2View'), line('camView'), fn('fScaleLive'), fn('summarizeFront')].join('\n');
const fsc = (disc, bike) => {
  const arr = v => Array(30).fill(v);
  const F = { t0: 0, n: 30, pel: arr(1), shT: arr(1), head: arr(0), headUp: arr(0), kL: arr(10), kR: arr(12), shW: arr(200), elW: arr(100), wrW: arr(200), hipW: arr(150), area: arr(5e4) };
  return vm.runInNewContext(FSRC + '\nconst s=summarizeFront(C);({sc:s.sc,src:s.scSrc,live:fScaleLive({elW:100,wrW:200})})',
    { performance, tr: x => x, S: { disc, bike, equip: {} }, C: { n: 2, stream: {}, lmk: {}, F } });
};
let q = fsc('tt', { L: 400 });
check('summarizeFront TT without PW → no handlebar fallback, no scale', Number.isNaN(q.sc) && q.src === '' && Number.isNaN(q.live), q);
q = fsc('tri', { L: 400, PW: 250 });
check('summarizeFront TT with PW → elbow-pad scale, same as live', q.sc === 2.5 && q.live === 2.5 && /PW/.test(q.src), q);
q = fsc('race', { L: 400, PW: 250 });
check('summarizeFront road → handlebar scale, same as live', q.sc === 2 && q.live === 2 && /L /.test(q.src), q);

// ---- extra cameras: no device shared between views, state cleared on switch / close / failure ----
const CSRC = [line('BUILTIN'), line('devId'), line('v2View'), line('camView'), line('viewLbl'),
  fn('mkF'), fn('camOpen'), fn('camOthers'), fn('camClear'), fn('camDrop'), fn('openCam'), fn('closeCam')].join('\n');
function camEnv(devs, opt = {}) { // devs: device ids present; opt.side: device of the side camera; opt.failOn: id whose getUserMedia rejects
  const mkStream = id => ({ id, live: true, getTracks() { return [{ stop: () => { this.live = false; } }]; }, getVideoTracks() { return [{ getSettings: () => ({ deviceId: id }) }]; } });
  const els = {}, el = k => els[k] || (els[k] = { value: '', innerHTML: '', hidden: true, cls: new Set(), classList: { add(c) { els[k].cls.add(c); }, remove(c) { els[k].cls.delete(c); } } });
  const mkC = n => ({ n, gen: 0, stream: null, vid: { srcObject: null, play: async () => {} }, cv: { width: 10, height: 10 }, cleared: 0, cx: { clearRect() { C_[n].cleared++; } },
    lmk: {}, F: null, roll: { kL: [], kR: [], pel: [] }, lastT: -1, lastTs: 0, lastUi: 0, tiles: { innerHTML: '' } });
  const C_ = { 2: mkC(2), 3: mkC(3) }, msgs = [], asked = [];
  const ctx = { performance, tr: x => x, esc: x => x, S: { equip: {} }, CAMS: C_, stream: opt.side ? mkStream(opt.side) : null, $: el, msgs, asked, mkStream,
    setSt: m => msgs.push(m), camLbl() {}, layoutCams() {}, lbShow() {}, getLmkC: async () => {},
    navigator: { mediaDevices: {
      enumerateDevices: async () => devs.map(d => ({ kind: 'videoinput', deviceId: d, label: d })),
      getUserMedia: async c => { const id = c.video.deviceId ? c.video.deviceId.exact : (opt.def || devs[0]); asked.push(id); if (id === opt.failOn) throw Object.assign(new Error('boom'), { name: 'NotReadableError' }); return mkStream(id); } } } };
  vm.createContext(ctx); vm.runInContext(CSRC, ctx);
  return { ctx, C: C_, els, msgs, asked, open: (n, manual) => vm.runInContext('openCam(' + n + ',' + !!manual + ')', ctx), close: n => vm.runInContext('closeCam(' + n + ')', ctx) };
}
const dirty = C => { C.F.n = 99; C.F.pel.push(1); C.roll.kL.push(1); C.tiles.innerHTML = 'stale'; C.cleared = 0; };
const clean = C => C.F.n === 0 && !C.F.pel.length && !C.roll.kL.length && C.tiles.innerHTML === '' && C.cleared > 0;

(async () => {
  let e = camEnv(['a', 'b', 'c'], { side: 'a' });
  await e.open(2); await e.open(3);
  check('openCam: each view gets its own device', e.C[2].stream.id === 'b' && e.C[3].stream.id === 'c', [e.C[2].stream.id, e.C[3].stream.id]);

  e = camEnv(['a'], { side: 'a' });
  await e.open(2);
  check('openCam: no spare camera → refused, side camera not reused', !e.C[2].stream && !e.asked.length && e.msgs.length === 1, { asked: e.asked, msgs: e.msgs });

  e = camEnv(['a', 'b'], { side: 'a' });
  await e.open(2); await e.open(3);
  check('openCam: third view with only two cameras → refused', e.C[2].stream.id === 'b' && !e.C[3].stream && e.asked.join() === 'b', e.asked);

  e = camEnv(['a', 'b', 'c'], { side: 'a' });
  await e.open(2); await e.open(3); dirty(e.C[2]); dirty(e.C[3]);
  const s2 = e.C[2].stream, s3 = e.C[3].stream;
  e.els['#cam2Sel'].value = 'c'; await e.open(2, true);
  check('openCam: manual pick of a device used by another view → rejected, both views untouched',
    e.C[2].stream === s2 && s2.live && e.C[3].stream === s3 && s3.live && e.els['#cam2Sel'].value === 'b' && e.C[2].F.n === 99 && e.C[3].F.n === 99 && e.asked.join() === 'b,c', { asked: e.asked, sel: e.els['#cam2Sel'].value });
  e.els['#cam3Sel'].value = 'a'; await e.open(3, true);
  check('openCam: manual pick of the side camera → rejected', e.C[3].stream === s3 && s3.live && e.els['#cam3Sel'].value === 'c', e.els['#cam3Sel'].value);

  e = camEnv(['a', 'b', 'c', 'd'], { side: 'a' });
  await e.open(2); await e.open(3); dirty(e.C[2]); dirty(e.C[3]);
  const o2 = e.C[2].stream;
  e.els['#cam2Sel'].value = 'd'; await e.open(2, true);
  check('openCam: switching device clears that view (F, roll, tiles, canvas) and stops the old stream', e.C[2].stream.id === 'd' && !o2.live && clean(e.C[2]), e.C[2].F);
  check('openCam: switching one view leaves the other alone', e.C[3].stream.id === 'c' && e.C[3].stream.live && e.C[3].F.n === 99 && e.C[3].tiles.innerHTML === 'stale', e.C[3].F.n);

  e = camEnv(['a', 'b', 'c', 'd'], { side: 'a', failOn: 'd' });
  await e.open(2); await e.open(3); dirty(e.C[2]); dirty(e.C[3]);
  const p2 = e.C[2].stream;
  e.els['#cam2Sel'].value = 'd'; await e.open(2, true);
  check('openCam: failed replacement → view closed, not left pointing at a stopped stream', e.C[2].stream === null && !p2.live && e.C[2].vid.srcObject === null && e.els['#stage2'].hidden && clean(e.C[2]), { stream: e.C[2].stream });
  check('openCam: failed replacement leaves the other view running', e.C[3].stream.id === 'c' && e.C[3].stream.live && e.C[3].F.n === 99, e.C[3].F.n);

  e = camEnv(['a', 'b', 'c'], { side: 'a' });
  await e.open(2); await e.open(3); dirty(e.C[2]); dirty(e.C[3]);
  const c3 = e.C[3].stream;
  e.close(3);
  check('closeCam: clears the closed view, keeps the other', e.C[3].stream === null && !c3.live && clean(e.C[3]) && e.C[2].stream.live && e.C[2].F.n === 99, e.C[2].F.n);
  e.ctx.stream = e.ctx.mkStream('c'); // side camera now uses the device the third view had; its menu still says 'c'
  await e.open(3);
  check('openCam: reopening with a remembered device that is now in use → takes the spare one, clean state',
    e.C[3].stream && e.C[3].stream.id === 'a' && e.asked.join() === 'b,c,a' && e.C[3].F.n === 0 && !e.C[3].roll.kL.length, e.asked);

  e = camEnv(['a', 'b', 'c'], { side: 'a' });
  await e.open(2);
  const openingThird = e.open(3); e.close(2); await openingThird;
  check('closing second camera cancels pending third camera', !e.C[3].stream && e.asked.join() === 'b', e.asked);

  e = camEnv(['a', 'b'], { side: 'a' });
  const pending = e.open(2); e.close(2); await pending;
  check('openCam: closed while still opening → stays closed, no stream acquired', e.C[2].stream === null && !e.asked.length, e.asked);

  console.log(fail ? '\n' + fail + ' failed' : '\nall passed');
  process.exit(fail ? 1 : 0);
})().catch(err => { console.error(err); process.exit(1); });
