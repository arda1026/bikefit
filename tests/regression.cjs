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
  line('r0'), line('r1'), line('sgn'), line('median'), line('sd'), line('pStat'), line('DEG'), obj('RANGES'), line('isTT'),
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

// ---- v1.30 knee curve: 24 normalized TIME bins from the detected upper foot crossing (not crank angle) ----
// frames: [timeMs, quality, side, kneeOverride|null]; hz = pedalling frequency. Returns { T, s: summarize(T.cycles) }.
function pedalK(frames, hz) {
  const js = `
   T={cx:null,cy:null,n:0,prevDx:null,lastB:0,cur:null,cycles:[],t0:0,lock:null,lastT:null,tA:null,tB:null,rej:{time:0,span:0,occl:0}};
   for(const [t,q,side,ko] of ${JSON.stringify(frames)}){
     const th=2*Math.PI*${hz}*t/1000,ball={x:500+85*Math.cos(th),y:600+85*Math.sin(th)};
     const knee=ko==null?110+40*Math.cos(th-1):ko;
     feed({side,dir:1,q,knee,hip:60+20*Math.cos(th),torso:35,shoulder:85,elbow:155,ankle:90+10*Math.sin(th),thigh:200,shank:200,ua:140,fa:120,trunk:260,
           pts:{ball,kn:{x:520,y:450}}},t);
   }
   ({T,s:summarize(T.cycles)})`;
  return run({ S: { bike: { U: 170 } }, rec: true, grab: () => {} }, js);
}
const frK = (a, b, dt, f = () => [1, 'L', null]) => { const o = []; for (let t = a; t < b; t += dt) o.push([t, ...f(t)]); return o; };
const ALLB = [...Array(24).keys()], F60 = 1000 / 60;
const kFull = k => !!k && k.knee.length === 24 && k.knee.every(v => Number.isFinite(v)) && k.cnt.every(n => n >= 3);
const kDiff = (a, b, bins = ALLB) => Math.max(...bins.map(i => Math.abs(a[i] - b[i])));
// the synthetic foot crosses the top of its path at th = 3π/2, so bin i of the ideal curve is the knee angle at th = 3π/2 + 2π(i+½)/24
const kIdeal = ALLB.map(i => 110 + 40 * Math.cos(1.5 * Math.PI + 2 * Math.PI * (i + .5) / 24 - 1));
const kRange = k => Math.max(...k.knee) - Math.min(...k.knee);

// different cadence: same curve once time is normalized per cycle
const k60 = pedalK(frK(0, 14000, F60), 1), k95 = pedalK(frK(0, 14000, F60), 95 / 60);
check('knee curve: 60 rpm → 24 bins filled, side L, every accepted cycle contributes',
  kFull(k60.s.kneeCurve) && k60.s.kneeCurve.side === 'L' && k60.s.kneeCurve.cycles === k60.s.n && k60.s.kneeCurve.bins === 24, k60.s.kneeCurve);
check('knee curve: 95 rpm → 24 bins filled', kFull(k95.s.kneeCurve) && Math.abs(k95.s.cad - 95) < 3, k95.s.kneeCurve);
// tolerances cover the detector itself: the crossing is found up to one frame late and the smoothed path centre shifts it by a cadence-dependent amount
check('knee curve: 60 vs 95 rpm give the same normalized-time curve (±12° on an 80° swing)', kDiff(k60.s.kneeCurve.knee, k95.s.kneeCurve.knee) < 12, kDiff(k60.s.kneeCurve.knee, k95.s.kneeCurve.knee));
check('knee curve: follows the synthetic knee angle from the upper crossing (±18°, range ≥ 65°)',
  kDiff(k60.s.kneeCurve.knee, kIdeal) < 18 && kDiff(k95.s.kneeCurve.knee, kIdeal) < 18 && kRange(k60.s.kneeCurve) >= 65 && kRange(k95.s.kneeCurve) >= 65,
  [kDiff(k60.s.kneeCurve.knee, kIdeal), kDiff(k95.s.kneeCurve.knee, kIdeal), kRange(k60.s.kneeCurve)]);
check('knee curve: labelled as time from the upper foot crossing', k60.s.kneeCurve.x === 'time' && k60.s.kneeCurve.ref === 'upperFootCrossing', k60.s.kneeCurve);

// existing metrics do not depend on the curve data
{
  const cs = JSON.parse(JSON.stringify(k60.T.cycles)), bare = cs.map(({ kc, side, ...r }) => r);
  const sm = list => { const r = JSON.parse(JSON.stringify(run({ S: { bike: { U: 170 } }, T: k60.T }, 'summarize(' + JSON.stringify(list) + ')'))); delete r.kneeCurve; delete r.posture; delete r.at; return JSON.stringify(r); }; // posture (v1.31) is display-only too; covered in tests/posture.cjs
  check('knee curve: all other summarize() fields are identical with and without curve data', sm(cs) === sm(bare) && /"kneeExt"/.test(sm(cs)), sm(bare));
  const old = run({ S: { bike: { U: 170 } }, T: k60.T }, 'summarize(' + JSON.stringify(bare) + ')');
  check('knee curve: cycles without curve data → no kneeCurve at all', old.kneeCurve === undefined && old.n === cs.length, old.kneeCurve);
}

// irregular timestamps: binning uses the real timestamp of each frame, not the frame index
{
  const C2 = { ...C, side: 'L', mix: false, ks: [0, 100, 10, 102, 300, 120, 333, 130, 650, 140, 667, 999] };
  const kc = fin(C2, 667).cycles[0].kc;
  check('knee curve: finish bins by timestamp (0,10 ms → bin 0 median; 300 → 10; 333 → 11; 650 → 23; the end crossing frame is left to the next cycle)',
    kc[0] === 101 && kc[10] === 120 && kc[11] === 130 && kc[23] === 140 && kc.filter(v => v != null).length === 4, kc);
  check('knee curve: a cycle whose side changed, or one without samples, gets no curve', fin({ ...C2, mix: true }, 667).cycles[0].kc === null && fin(C, 667).cycles[0].kc === null);
  let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const fj = []; for (let tt = 0; tt < 20000; tt += 18 + 30 * rnd()) fj.push([tt, 1, 'L', null]);
  const kj = pedalK(fj, 80 / 60), cj = kj.s.kneeCurve;
  check('knee curve: jittered frame intervals (18–48 ms) at 80 rpm → filled and still on the synthetic curve (±18°)', kFull(cj) && kDiff(cj.knee, kIdeal) < 18 && kRange(cj) >= 65, cj);
  check('knee curve: per-bin contributing count is reported and never exceeds the cycles used', cj.cnt.every(n => n <= cj.cycles) && cj.cnt.some(n => n < cj.cycles), cj.cnt);
}

// gaps: fewer than 3 contributing cycles → null, never interpolated
{
  const kcyc = (j, side, base, holes = []) => ({ ...cyc(false), side, kc: ALLB.map(i => holes.includes(i) ? null : base + i + j) });
  const sum = (list, lock) => run({ S: { bike: { U: 170 } }, T: { rej: { time: 0, span: 0, occl: 0 }, cycles: [], t0: 0, lock } }, 'summarize(' + JSON.stringify(list) + ')').kneeCurve;
  let k = sum([kcyc(0, 'L', 100, [7, 8]), kcyc(1, 'L', 100, [7, 8]), kcyc(2, 'L', 100, [7]), kcyc(3, 'L', 100), kcyc(4, 'L', 100)], { side: 'L' });
  check('knee curve: bin with 2 contributing cycles stays empty, neighbours untouched', k.knee[7] === null && k.cnt[7] === 2 && k.knee[6] === 108 && k.cycles === 5, k);
  check('knee curve: bin with exactly 3 contributing cycles is the median of those 3', k.knee[8] === 111 && k.cnt[8] === 3 && k.knee[9] === 111 && k.cnt[9] === 5, k);
  k = sum([kcyc(0, 'L', 100), kcyc(1, 'L', 100)], { side: 'L' });
  check('knee curve: only 2 cycles → every bin empty, counts shown', k.knee.every(v => v === null) && k.cnt.every(n => n === 2), k);
  // mixed sides
  const mixed = [0, 1, 2].map(j => kcyc(j, 'L', 100)).concat([0, 1, 2, 3].map(j => kcyc(j, 'R', 50)));
  k = sum(mixed, { side: 'L' });
  check('knee curve: only cycles of the locked side are used (3 L kept, 4 R ignored)', k.side === 'L' && k.cycles === 3 && k.knee[0] === 101 && k.cnt.every(n => n === 3), k);
  k = sum(mixed, null);
  check('knee curve: no lock → majority side', k.side === 'R' && k.cycles === 4 && k.knee[0] === 51.5, k);
  check('knee curve: no lock and a tie → no curve rather than a guess', sum(mixed.slice(0, 6), null) === undefined);
}

// seek / stall, mixed sides and low visibility through feed()
{
  const hz = 85 / 60, base = pedalK(frK(0, 14000, F60), hz).s.kneeCurve;
  const back = pedalK([...frK(0, 6000, F60), ...frK(3000, 11000, F60)], hz), fwd = pedalK([...frK(0, 6000, F60), ...frK(9000, 17000, F60)], hz);
  const dOk = r => r.T.cycles.every(c => Math.abs(c.dur - 60000 / 85) < 60);
  check('knee curve: seek back → no cycle spans the seek, curve unchanged (±6°)', dOk(back) && kFull(back.s.kneeCurve) && kDiff(back.s.kneeCurve.knee, base.knee) < 6, back.s.kneeCurve);
  check('knee curve: 3 s jump forward → no cycle spans the jump, curve unchanged (±6°)', dOk(fwd) && kFull(fwd.s.kneeCurve) && kDiff(fwd.s.kneeCurve.knee, base.knee) < 6, fwd.s.kneeCurve);

  // the measured side flips to R (knee 60°) for most of the recording; the lock is L
  const mx = pedalK(frK(0, 14000, F60, tt => tt >= 5000 ? [1, 'R', 60] : [1, 'L', null]), hz), km = mx.s.kneeCurve;
  const nL = mx.T.cycles.filter(c => c.kc && c.side === 'L').length, nR = mx.T.cycles.filter(c => c.kc && c.side === 'R').length;
  check('knee curve: mixed sides → curve built from the locked side only, although the other side has more cycles',
    km.side === 'L' && km.cycles === nL && nL >= 3 && nR > nL && km.cycles < mx.s.n && kFull(km) && kDiff(km.knee, base.knee) < 6, { nL, nR, km });
  check('knee curve: the cycle in which the side changed carries no curve', mx.T.cycles.some(c => c.kc === null) && mx.T.cycles.filter(c => c.kc === null).length === mx.s.n - nL - nR, mx.T.cycles.map(c => c.side));

  // landmarks unreliable for 16% of every stroke (th fraction 0–0.16 ≈ 28–44% of cycle time): cycles are still accepted, those bins stay empty
  const lv = pedalK(frK(0, 14000, F60, tt => [(hz * tt / 1000) % 1 < .16 ? .2 : 1, 'L', null]), hz), kl = lv.s.kneeCurve;
  const good = [0, 1, 2, 3, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23], nNull = kl.knee.filter(v => v === null).length;
  check('knee curve: low-visibility frames are skipped → gap in that part of the stroke, not interpolated', lv.s.n >= 8 && kl.knee[8] === null && kl.cnt[8] < 3 && nNull >= 2 && nNull <= 6, kl);
  check('knee curve: bins outside the low-visibility window are unaffected (±6°)', good.every(i => Number.isFinite(kl.knee[i])) && kDiff(kl.knee, base.knee, good) < 6, kl.knee);
  check('knee curve: all frames low visibility → cycles rejected, nothing to summarize', pedalK(frK(0, 10000, F60, () => [.2, 'L', null]), hz).s === null);
}

// report block: inline SVG + optional table; old / sample / manual-only reports render nothing
{
  const I18N = (() => { const w = {}; vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'i18n.js'), 'utf8'), { window: w }); return w.I18N; })();
  const HSRC = [line('r1'), line('esc'), fn('kneeCurveHtml')].join('\n');
  const rep = (a, lang) => vm.runInNewContext(HSRC + '\nkneeCurveHtml(A)', { A: a, tr: s => (lang == null ? s : (I18N[s] && I18N[s][lang]) || s) });
  const cnt = (h, re) => (h.match(re) || []).length;
  const mk = (knee, c, extra = {}) => ({ n: 12, kneeExt: 150, kneeCurve: { v: 1, bins: 24, x: 'time', ref: 'upperFootCrossing', side: 'L', cycles: 12, knee, cnt: c || knee.map(v => v == null ? 1 : 12), ...extra } });
  const curve = ALLB.map(i => Math.round(kIdeal[i] * 10) / 10);
  let h = rep(mk(curve));
  check('report curve: accessible inline SVG with 24 points and one unbroken line',
    cnt(h, /<svg /g) === 1 && /role="img"/.test(h) && /<title id="kcT">/.test(h) && /aria-describedby="kcD"/.test(h) && /id="kcD"/.test(h) && /viewBox="0 0 360 206"/.test(h) && cnt(h, /<circle /g) === 24 && cnt(h, /<polyline /g) === 1 && cnt(h, /class="kcgap"/g) === 0, h);
  check('report curve: shows side and contributing cycles', h.includes('記錄側：左') && h.includes('納入完整圈數：12') && h.includes('有數值的時間區間：24/24'), h);
  check('report curve: labelled normalized time from the upper foot crossing, not crank angle; nothing about CdA',
    h.includes('橫軸是時間，不是量測到的曲柄角度') && h.includes('不是曲柄角度）') && h.includes('越過踏板軌跡上方') && h.includes('不做內插') && !/CdA/.test(h), h);
  check('report curve: optional table with the exact value and count of all 24 bins', cnt(h, /<details /g) === 1 && cnt(h, /<tr><td>/g) === 24 && h.includes('<td>0.0–4.2%</td>') && h.includes('<td>95.8–100.0%</td>') && h.includes(curve[0].toFixed(1) + '°'), h);
  const gappy = curve.map((v, i) => [10, 11, 13].includes(i) ? null : v);
  h = rep(mk(gappy));
  check('report curve: gaps are drawn as gaps (3 grey bins, line broken, isolated bin kept as a dot)', cnt(h, /class="kcgap"/g) === 3 && cnt(h, /<circle /g) === 21 && cnt(h, /<polyline /g) === 2 && cnt(h, /資料不足<\/td>/g) === 3 && h.includes('資料不足的區間：3'), h);
  h = rep(mk(curve, curve.map((v, i) => i === 5 ? 2 : 12)));
  check('report curve: a stored value with fewer than 3 contributing cycles is not drawn', cnt(h, /<circle /g) === 23 && cnt(h, /class="kcgap"/g) === 1 && cnt(h, /<polyline /g) === 2, h);
  h = rep(mk(curve.map(() => null)));
  check('report curve: no bin with 3 cycles → note and table, no chart', !/<svg/.test(h) && h.includes('因此不畫曲線') && cnt(h, /<tr><td>/g) === 24, h);
  check('report curve: old report, sample data and manual-only analysis render nothing',
    rep({ n: 12, kneeExt: 150 }) === '' && rep({ ...mk(curve), sample: true }) === '' && rep({ date: 'x', src: '手動標點', n: 0, manual: ['下死點'] }) === '' && rep(null) === '' && rep(undefined) === '');
  check('report curve: malformed stored data renders nothing', [{ kneeCurve: 'x' }, { kneeCurve: { knee: [1, 2], cnt: [3, 3] } }, { kneeCurve: { knee: curve } }, { kneeCurve: { knee: curve, cnt: 'x' } }, { kneeCurve: null }].every(a => rep(a) === ''));
  h = rep(mk(curve.map((v, i) => i === 3 ? '<img src=x>' : i === 4 ? 999 : v), curve.map(() => 12), { side: '<img src=x>', cycles: '<b>' }));
  check('report curve: unexpected stored values are not printed', !h.includes('<img') && !h.includes('<b>') && h.includes('記錄側：未知') && cnt(h, /<circle /g) === 22, h);
  h = rep({ ...mk(curve), manual: ['下死點'] });
  check('report curve: after a manual knee correction the curve is marked as the recorded one', h.includes('不包含之後的手動校正') && !rep(mk(curve)).includes('不包含之後的手動校正'));
  h = rep(pedalK(frK(0, 14000, F60), 1.2).s);
  check('report curve: feed → summarize → report end to end', cnt(h, /<circle /g) === 24 && h.includes('記錄側：左'), h);

  const keys = [...new Set([...fn('kneeCurveHtml').matchAll(/\btr\('([^'\\]*)'\)/g)].map(m => m[1]))];
  const miss = keys.filter(k => !(Array.isArray(I18N[k]) && I18N[k].length === 2 && I18N[k].every(s => typeof s === 'string' && s.trim())));
  check('report curve: every string has English and Japanese in i18n.js', keys.length >= 20 && miss.length === 0, miss);
  const en = rep(mk(gappy), 0), ja = rep(mk(gappy), 1);
  check('report curve (English): time not crank angle, no interpolation, no Chinese left', /not a measured crank angle/.test(en) && /Recorded side: left/.test(en) && /no interpolation/.test(en) && /Not enough data/.test(en) && !/[\u3400-\u9fff]/.test(en), en);
  check('report curve (Japanese): 時間・クランク角ではありません・補間しません', /クランク角ではありません/.test(ja) && /記録側：左/.test(ja) && /補間しません/.test(ja) && /データ不足/.test(ja), ja);
}

// ---- summarizeFront uses the same scale rule as the live tiles (fScaleLive) ----
const FSRC = [line('median'), line('pStat'), line('isTT'), line('fPct'), line('FMIN'), line('fRef'), line('v2View'), line('camView'), fn('fScaleLive'), fn('summarizeFront')].join('\n');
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
  const mkC = n => ({ n, gen: 0, stream: null, vid: { srcObject: null, videoWidth: 640, play: async () => {} }, cv: { width: 10, height: 10 }, cleared: 0, cx: { clearRect() { C_[n].cleared++; } },
    lmk: {}, F: null, roll: { kL: [], kR: [], pel: [] }, lastT: -1, lastTs: 0, lastUi: 0, tiles: { innerHTML: '' } });
  const C_ = { 2: mkC(2), 3: mkC(3) }, msgs = [], asked = [];
  const ctx = { performance, tr: x => x, esc: x => x, S: { equip: {} }, CAMS: C_, stream: opt.side ? mkStream(opt.side) : null, $: el, msgs, asked, mkStream,
    setSt: m => msgs.push(m), playT: v => v.play(), camLbl() {}, layoutCams() {}, lbShow() {}, getLmkC: async () => {},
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
