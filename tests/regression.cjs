// Regression tests for the measurement / recommendation logic in index.html.
// Run: node tests/regression.cjs   (no dependencies; exits non-zero on failure)
// Code is pulled out of index.html by name, not by line number, so edits elsewhere do not break it.
const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

function fn(name) { // a top-level `function name(` … matching `}`
  const i = html.indexOf('\nfunction ' + name + '(');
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

console.log(fail ? '\n' + fail + ' failed' : '\nall passed');
process.exit(fail ? 1 : 0);
