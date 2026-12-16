// v1.31 upper-body posture stability: side torso angle per accepted cycle, front / rear per-frame shoulder tilt and elbow span,
// front-only nose height / offset, visibility gating of the existing front metrics, report rendering and serialization.
// Run: node tests/posture.cjs   (no dependencies; exits non-zero on failure)
// Production code is pulled out of index.html by name and run on synthetic input.
const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const i18nSrc = fs.readFileSync(path.join(__dirname, '..', 'i18n.js'), 'utf8');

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
let fail = 0;
function check(name, cond, info) {
  console.log((cond ? 'ok   ' : 'FAIL ') + name + (cond ? '' : '  →  ' + JSON.stringify(info)));
  if (!cond) fail++;
}
const J = x => JSON.stringify(x), cnt = (h, re) => (h.match(re) || []).length;
const I18N = (() => { const w = {}; vm.runInNewContext(i18nSrc, { window: w }); return w.I18N; })();
const trL = lang => s => (lang == null ? s : (I18N[s] && I18N[s][lang]) || s);

// ---------------------------------------------------------------- pStat
{
  const p = (a, min) => JSON.parse(J(vm.runInNewContext(line('pStat') + '\npStat(A,M)', { A: a, M: min })));
  check('pStat: median and linearly interpolated P5 / P95, rounded to 0.1', J(p([32, 30, 31], 3)) === J({ med: 31, p5: 30.1, p95: 31.9, n: 3 }), p([32, 30, 31], 3));
  check('pStat: below the minimum → all null (not 0), count kept', J(p([30, 32], 3)) === J({ med: null, p5: null, p95: null, n: 2 }), p([30, 32], 3));
  check('pStat: NaN / null / strings / Infinity are not samples', J(p([30, NaN, null, '31', Infinity, 32, undefined, 31], 3)) === J({ med: 31, p5: 30.1, p95: 31.9, n: 3 }), p([30, NaN, null, '31', Infinity, 32, undefined, 31], 3));
  check('pStat: nothing valid → null even with minimum 0; not an array → null', p([], 0).med === null && p([null], 0).med === null && p(undefined, 3).n === 0 && p('x', 3).med === null);
}

// ---------------------------------------------------------------- side view: feed → finish → summarize
const SSRC = [line('r0'), line('r1'), line('median'), line('sd'), line('pStat'), line('KFRONT'), line('EVK'), line('MKMIN'), line('hitAll'),
  fn('finish'), fn('summarize'), line('trail'), line('newCycle'), fn('feed')].join('\n');
function runS(ctx, expr) {
  const base = { performance, tr: x => x, today: () => '2026-12-16', stamp: () => '', recSrc: 'test', rec: false, SNAPK: [], cv: { width: 1000 }, S: { bike: { U: 170 } }, T: { rej: { time: 0, span: 0, occl: 0 }, cycles: [], t0: 0, lock: null } };
  return vm.runInNewContext(SSRC + '\n' + expr, { ...base, ...ctx });
}
// frames: [timeMs, torso, shoulderVis, hipVis, markers('' | 'sh' | 'sh,hip'), side]; shoulderVis null = landmark missing from pts (pre-1.31 shaped input)
function pedal(frames, hz = 1) {
  const js = `
   T={cx:null,cy:null,n:0,prevDx:null,lastB:0,cur:null,cycles:[],t0:0,lock:null,lastT:null,tA:null,tB:null,rej:{time:0,span:0,occl:0}};
   for(const [t,torso,sv,hv,mk,side] of ${J(frames).replace(/null/g, 'null')}){
     const th=2*Math.PI*${hz}*t/1000,ball={x:500+85*Math.cos(th),y:600+85*Math.sin(th)};
     const pts={ball,kn:{x:520,y:450}};if(sv!=null){pts.sh={x:300,y:300,v:sv};pts.hip={x:500,y:400,v:hv}}
     const m={side:side||'L',dir:1,q:1,knee:110+40*Math.cos(th-1),hip:60+20*Math.cos(th),torso:torso==='nan'?NaN:torso,shoulder:85,elbow:155,ankle:90+10*Math.sin(th),thigh:200,shank:200,ua:140,fa:120,trunk:260,pts};
     if(mk){m.mk={};mk.split(',').forEach(k=>m.mk[k]={x:1,y:1})}
     feed(m,t);
   }
   ({T,s:summarize(T.cycles)})`;
  return runS({ rec: true, grab: () => {} }, js);
}
const F60 = 1000 / 60;
const frames = (a, b, f) => { const o = []; for (let t = a; t < b; t += F60) o.push([t, ...f(t)]); return o; };
const strip = s => { const r = JSON.parse(J(s)); delete r.posture; delete r.at; return J(r); };

{
  // two steady postures: 30° then 40°
  const r = pedal(frames(0, 14000, t => [t < 7000 ? 30 : 40, 1, 1])), p = r.s.posture;
  check('side torso: every accepted cycle contributes one median; recorded side and per-cycle unit are stored',
    p && p.v === 1 && p.unit === 'cycle' && p.line === 'shoulderHip' && p.side === 'L' && p.torso.n === r.s.n && p.cycles === r.s.n && r.s.n >= 10, p);
  check('side torso: median with P5–P95 across the cycle medians (30° … 40°)', p.torso.p5 === 30 && p.torso.p95 === 40 && p.torso.med >= 30 && p.torso.med <= 40, p.torso);
  check('side torso: survives JSON (nothing but numbers and null)', J(JSON.parse(J(p))) === J(p) && !/NaN|undefined/.test(J(p)), J(p));

  // shoulder invisible for 4 s while the model reports a garbage torso of 80°
  const drop = frames(0, 14000, t => (t >= 5000 && t < 9000 ? [80, .2, 1] : [30, 1, 1]));
  const d = pedal(drop), dp = d.s.posture;
  check('side torso: cycles without a reliable shoulder are left out, the garbage angle never enters the statistics',
    dp.torso.med === 30 && dp.torso.p5 === 30 && dp.torso.p95 === 30 && dp.torso.n >= 3 && dp.torso.n < d.s.n && d.T.cycles.filter(c => c.pTorso === null).length >= 4, dp);
  const hipDrop = pedal(frames(0, 14000, t => (t >= 5000 && t < 9000 ? [80, 1, .2] : [30, 1, 1]))).s.posture;
  check('side torso: a low-visibility hip gates the same way', hipDrop.torso.med === 30 && hipDrop.torso.p95 === 30 && hipDrop.torso.n === dp.torso.n, hipDrop);

  // other metrics are untouched by the new capture
  const bare = pedal(drop.map(f => [f[0], f[1], null, null]));
  check('side torso: all other summarize() fields are identical with and without shoulder / hip visibility data', strip(d.s) === strip(bare.s) && /"kneeExt"/.test(strip(d.s)) && /"torso"/.test(strip(d.s)), strip(bare.s));
  check('side torso: landmarks missing entirely → no cycle counts, values null (not 0)', bare.s.posture.torso.n === 0 && bare.s.posture.torso.med === null && bare.s.posture.torso.p5 === null, bare.s.posture);

  // dropouts inside every cycle: 30% of the frames lost → still counted from the valid frames; 70% lost → not counted
  const part = k => pedal(frames(0, 14000, t => ((t / 1000) % 1 < k ? [80, .2, 1] : [30, 1, 1])));
  const p30 = part(.3), p70 = part(.7);
  check('side torso: a cycle keeps its median when ≥ half of its frames are reliable (garbage frames skipped)', p30.s.posture.torso.n === p30.s.n && p30.s.posture.torso.med === 30 && p30.s.posture.torso.p95 === 30, p30.s.posture);
  check('side torso: a cycle with fewer than half reliable frames gives no median', p70.s.n >= 10 && p70.s.posture.torso.n === 0 && p70.s.posture.torso.med === null, p70.s.posture);

  // markers count as reliable, a single marker does not rescue the other landmark
  const mk2 = pedal(frames(0, 10000, () => [30, .1, .1, 'sh,hip'])).s.posture, mk1 = pedal(frames(0, 10000, () => [30, .1, .1, 'sh'])).s.posture;
  check('side torso: marker-hit shoulder and hip count as reliable; one marker alone does not', mk2.torso.med === 30 && mk2.torso.n >= 5 && mk1.torso.n === 0 && mk1.torso.med === null, { mk2, mk1 });

  // non-finite torso frames are skipped
  const nn = pedal(frames(0, 14000, t => [(t / 1000) % 1 < .2 ? 'nan' : 30, 1, 1])).s.posture;
  check('side torso: non-finite frames are skipped, not counted as 0', nn.torso.med === 30 && nn.torso.p5 === 30, nn);

  // the measured side flips for the second half: only cycles of the locked side are used, the flipping cycle is dropped
  const mx = pedal(frames(0, 14000, t => [t < 6000 ? 30 : 60, 1, 1, '', t < 6000 ? 'L' : 'R'])), mp = mx.s.posture;
  check('side torso: only cycles of the locked side are summarized; the cycle in which the side changed has no median',
    mp.side === 'L' && mp.torso.med === 30 && mp.torso.p95 === 30 && mp.torso.n < mx.s.n && mx.T.cycles.some(c => c.side === 'R' && c.pTorso === 60) && mx.T.cycles.some(c => c.pTorso === null), mp);
}
{
  // finish(): per-cycle rule
  const C = { t: 0, kneeMax: 150, kneeMin: 70, hipMin: 50, torso: [35], shoulder: [85], elbow: [155], ankMin: 80, ankMax: 100, kopsPx: 5, bxMin: 0, bxMax: 200, thigh: [1], shank: [1], ua: [1], fa: [1], trunk: [1], nf: 20, bad: 0, mkN: {}, ev: {}, ankLoEv: false, ankHiEv: false, side: 'L', mix: false };
  const pT = c => runS({}, 'finish(' + J(c) + ',667);T').cycles[0].pTorso;
  check('finish: cycle median from the reliable frames (12 of 20)', pT({ ...C, pt: [31, 33, 35, 33, 33, 33, 33, 33, 33, 33, 30, 36] }) === 33);
  check('finish: fewer than half reliable (9 of 20), fewer than 3 frames, side change or no capture → null',
    pT({ ...C, pt: Array(9).fill(33) }) === null && pT({ ...C, nf: 3, pt: [33, 33] }) === null && pT({ ...C, mix: true, pt: Array(20).fill(33) }) === null && pT(C) === null && pT({ ...C, pt: [] }) === null);

  // summarize(): ≥3 contributing cycles
  const cyc = (side, pTorso) => ({ kneeExt: 150, kneeFlex: 70, hipMin: 50, torso: 35, shoulder: 85, elbow: 155, ankRom: 20, kopsPx: 5, span: 200, dur: 667, thigh: 200, shank: 200, ua: 140, fa: 120, trunk: 260, nf: 20, mkN: {}, ev: {}, side, ...(pTorso === undefined ? {} : { pTorso }) });
  const sum = (list, lock) => JSON.parse(J(runS({ T: { rej: { time: 0, span: 0, occl: 0 }, cycles: [], t0: 0, lock } }, 'summarize(' + J(list) + ')')));
  let s = sum([cyc('L', 30), cyc('L', 32)], { side: 'L' });
  check('summarize: 2 contributing cycles → null statistics, count 2', J(s.posture.torso) === J({ med: null, p5: null, p95: null, n: 2 }) && s.posture.cycles === 2, s.posture);
  s = sum([cyc('L', 30), cyc('L', 32), cyc('L', 31), cyc('L', null), cyc('R', 60)], { side: 'L' });
  check('summarize: exactly 3 contributing cycles → statistics; null cycle and other-side cycle ignored', J(s.posture.torso) === J({ med: 31, p5: 30.1, p95: 31.9, n: 3 }) && s.posture.side === 'L' && s.posture.cycles === 4, s.posture);
  check('summarize: the existing torso metric still comes from all cycles', s.torso === 35 && s.n === 5, [s.torso, s.n]);
  s = sum([cyc('L'), cyc('L'), cyc('L')], { side: 'L' });
  check('summarize: cycles recorded before v1.31 (no per-cycle posture value) → no posture block at all', s.posture === undefined && s.n === 3, s.posture);
  s = sum([cyc('L', 30), cyc('L', 30), cyc('R', 50), cyc('R', 50)], null);
  check('summarize: no lock and a tie between sides → no side, no statistics rather than a guess', s.posture.side === null && s.posture.torso.n === 0 && s.posture.torso.med === null, s.posture);
  s = sum([cyc('L', 30), cyc('R', 50), cyc('R', 52), cyc('R', 51)], null);
  check('summarize: no lock → majority side', s.posture.side === 'R' && s.posture.torso.med === 51 && s.posture.torso.n === 3, s.posture);
}

// ---------------------------------------------------------------- front / rear: fCompute, camStep, summarizeFront
const FSRC = [line('r0'), line('r1'), line('esc'), line('median'), line('pStat'), line('DEG'), line('isTT'), line('fPct'), line('fDist'), line('FVIS'), line('FMIN'), line('fRef'),
  fn('hullArea'), line('tiltLR'), line('sgn1'), line('v2View'), line('camView'), line('viewLbl'), fn('mkF'), fn('fCompute'), fn('camStep'), fn('fScaleLive'), fn('summarizeFront'),
  fn('frSafe'), fn('frontRecs'), fn('frBlock'), fn('postureHtml'),
  // test harness inside the sandbox: a camera slot with a fake video and a pose model that replays synthetic landmark frames (null = no rider found)
  `const mkC=n=>({n,stream:{},lmk:{},vid:{readyState:2,videoWidth:1000,videoHeight:1000,currentTime:0},cv:{width:1000,height:1000},cx:{drawImage(){}},F:mkF(),roll:{kL:[],kR:[],pel:[]},lastT:-1,lastTs:0,lastUi:0,tiles:{innerHTML:''}});
   function play(C,frames){let i=0;C.lmk={detectForVideo:()=>({landmarks:frames[i]?[frames[i]]:[]})};for(;i<frames.length;i++){C.vid.currentTime=i+1;camStep(C)}return C}
   const rt=x=>JSON.parse(JSON.stringify(x));`].join('\n');
function runF(ctx, expr) {
  let clk = 0;
  const base = { performance: { now: () => (clk += 100) }, tr: x => x, rec: true, fDraw() {}, lbShow() {}, S: { disc: 'race', bike: { L: 400 }, equip: {} } };
  return vm.runInNewContext(FSRC + '\n' + expr, { ...base, ...ctx });
}
// synthetic rider seen from the front in a 1000×1000 frame: shoulder span 200 px, elbow span 160 px (80%), wrist span 100 px,
// nose 10 px right of the shoulder midpoint (+5%) and 100 px above the shoulder line (+50%)
const BASE = { 0: [.51, .3], 7: [.53, .29], 8: [.47, .29], 11: [.6, .4], 12: [.4, .4], 13: [.58, .55], 14: [.42, .55], 15: [.55, .6], 16: [.45, .6], 23: [.56, .62], 24: [.44, .62], 25: [.57, .75], 26: [.43, .75], 27: [.56, .9], 28: [.44, .9] };
function LM(o = {}) {
  const lm = Array.from({ length: 33 }, (_, i) => ({ x: BASE[i] ? BASE[i][0] : .5, y: BASE[i] ? BASE[i][1] : .5, visibility: 1 }));
  for (const k in o) Object.assign(lm[k], o[k]);
  return lm;
}
const GOOD = j => LM({ 13: { x: .58 + .002 * (j % 5) } });                       // elbow span 80 … 84% of shoulder span
// low-visibility nose / elbow / wrist with wild positions: ungated this would read as head +200%, elbow span 240%
const JUNK = () => LM({ 0: { x: .9, y: .1, visibility: .2 }, 13: { x: .9, visibility: .2 }, 15: { x: .95, visibility: .1 } });
const near = (a, b) => Math.abs(a - b) < 1e-6;

{
  const fc = (lm, rear) => runF({ LMK: lm, REAR: !!rear }, 'const f=fCompute(LMK,1000,1000,REAR);({head:f.head,headUp:f.headUp,elSp:f.elSp,elW:f.elW,wrW:f.wrW,shT:f.shT,ok:f.ok})');
  let f = fc(LM());
  check('fCompute: all landmarks visible → elbow span 80%, nose +5% / +50% of shoulder span, level shoulders', near(f.elSp, 80) && near(f.head, 5) && near(f.headUp, 50) && near(f.shT, 0) && near(f.elW, 160) && near(f.wrW, 100) && f.ok, f);
  f = fc(LM({ 11: { y: .41 } }));
  check('fCompute: shoulder tilt in degrees, positive = rider\'s left lower', near(f.shT, Math.atan2(10, 200) * 180 / Math.PI), f.shT);
  f = fc(LM({ 0: { x: .9, visibility: .3 } }));
  check('fCompute: low-visibility nose → no head offset or height; elbow span unaffected', Number.isNaN(f.head) && Number.isNaN(f.headUp) && near(f.elSp, 80), f);
  f = fc(LM({ 14: { x: .1, visibility: .4 } }));
  check('fCompute: one low-visibility elbow → no elbow width or span; wrists and head unaffected', Number.isNaN(f.elW) && Number.isNaN(f.elSp) && near(f.wrW, 100) && near(f.head, 5), f);
  f = fc(LM({ 15: { visibility: .5 } }));
  check('fCompute: wrist at the visibility threshold (not above it) → no wrist width', Number.isNaN(f.wrW) && near(f.elW, 160), f);
  f = fc(LM(), true);
  check('fCompute: rear view → no head values even with a "visible" nose; elbow span and shoulder tilt still measured', Number.isNaN(f.head) && Number.isNaN(f.headUp) && near(f.elSp, 80) && near(f.shT, 0), f);
  f = fc(LM({ 11: { x: .505 }, 12: { x: .5 } }));
  check('fCompute: unusable shoulder-span denominator → no ratio and no tilt (not Infinity, not 0)', [f.head, f.headUp, f.elSp, f.shT].every(Number.isNaN), f);
  f = fc(LM({ 0: { x: NaN } }));
  check('fCompute: non-finite nose coordinate → no head values', Number.isNaN(f.head) && Number.isNaN(f.headUp) && near(f.elSp, 80), f);
  f = fc(LM({ 11: { visibility: .3 } }));
  check('fCompute: low-visibility shoulder → frame not accepted, shoulder-based values empty', !f.ok && [f.head, f.elSp, f.shT].every(Number.isNaN), f);

  const live = (disc, bike, fr) => runF({ S: { disc, bike, equip: {} }, FR: fr }, 'fScaleLive(FR)');
  check('fScaleLive: valid reference and visible span → scale', live('race', { L: 400 }, { wrW: 100, elW: 160 }) === 4 && live('tt', { PW: '240' }, { wrW: 100, elW: 160 }) === 1.5);
  check('fScaleLive: span hidden (NaN) or zero → no scale', [live('race', { L: 400 }, { wrW: NaN, elW: 160 }), live('tt', { PW: 240 }, { wrW: 100, elW: NaN }), live('race', { L: 400 }, { wrW: 0 })].every(Number.isNaN));
  check('fScaleLive: invalid reference length (0, negative, text, Infinity, empty, null, true) → no scale',
    [0, -400, 'abc', Infinity, '', ' ', null, undefined, true, NaN, '-5'].every(v => Number.isNaN(live('race', { L: v }, { wrW: 100 })) && Number.isNaN(live('tt', { PW: v }, { elW: 100 }))));
}

// both camera slots through camStep: slot 2 = front with dropouts, slot 3 = rear
const front60 = []; let g = 0;
for (let i = 0; i < 60; i++) front60.push(i % 12 < 5 ? GOOD(g++) : JUNK());      // 25 clean frames, 35 with hidden nose / elbow / wrist
const noise = [null, LM({ 23: { visibility: .1 } }), null, LM({ 11: { visibility: .2 } })]; // no rider / hips hidden / shoulder hidden: not recorded at all
const rear30 = Array.from({ length: 30 }, (_, j) => GOOD(j));
{
  const r = runF({ F2: [...front60.slice(0, 30), ...noise, ...front60.slice(30)], F3: rear30 }, `
    const C2=play(mkC(2),F2),C3=play(mkC(3),F3),s2=summarizeFront(C2),s3=summarizeFront(C3);
    const A={n:12,posture:{v:1,unit:'cycle',line:'shoulderHip',side:'L',cycles:12,torso:{med:31,p5:30.1,p95:31.9,n:12}},front:s2,cam3:s3},B=rt(A);
    ({s2,s3,j2:JSON.stringify(s2),up2:rt(s2.up),up3:rt(s3.up),n2:C2.F.n,len2:C2.F.elSp.length,recs:frontRecs(s2).map(x=>x.t),recsR:frontRecs(B.front).map(x=>x.t),
      b2:frBlock(s2),b2r:frBlock(B.front),b3:frBlock(s3),b3r:frBlock(B.cam3),p:postureHtml(A),pr:postureHtml(B),B})`);
  check('camStep: only accepted frames are recorded (no rider / hidden hips / hidden shoulder skipped), one sample per metric per frame', r.n2 === 60 && r.len2 === 60 && r.s2.n === 60 && r.s3.n === 30, [r.n2, r.len2]);
  check('slot 2 (front): shoulder tilt from all 60 frames; elbow span and nose only from the 25 frames where they were visible',
    r.up2.shT.n === 60 && r.up2.shT.med === 0 && J(r.up2.elSp) === J({ med: 82, p5: 80, p95: 84, n: 25 }) && J(r.up2.noseX) === J({ med: 5, p5: 5, p95: 5, n: 25 }) && J(r.up2.noseUp) === J({ med: 50, p5: 50, p95: 50, n: 25 }) && r.up2.unit === 'frame' && r.up2.n === 60, r.up2);
  check('slot 3 (rear): shoulder tilt and elbow span, no head keys at all', r.s3.view === 'rear' && r.s2.view === 'front' && r.up3.elSp.n === 30 && r.up3.shT.n === 30 && !('noseUp' in r.up3) && !('noseX' in r.up3) && Number.isNaN(r.s3.head) && Number.isNaN(r.s3.headUp), r.up3);
  check('existing front metrics: head median ignores the 35 low-visibility frames (+5%, not +200%); scale from visible wrists only',
    near(r.s2.head, 5) && near(r.s2.headUp, 50) && near(r.s2.sc, 4) && /L 400/.test(r.s2.scSrc) && r.s2.gate === 1 && !r.recs.some(t => /頭部/.test(t)), { head: r.s2.head, sc: r.s2.sc, recs: r.recs });
  check('serialization: summaries survive JSON; report blocks and recommendations are identical after reload',
    r.b2 === r.b2r && r.b3 === r.b3r && r.p === r.pr && J(r.recs) === J(r.recsR) && J(r.B.front.up) === J(r.up2) && r.p.length > 500, r.j2);

  const h = r.p;
  check('report: one responsive table per camera view, side per cycle and front / rear per frame',
    cnt(h, /<table class="stack">/g) === 3 && cnt(h, /<h3>/g) === 1 && h.includes('上半身姿勢穩定度（風阻比較用）') && h.includes('側面鏡頭（每圈統計）') && h.includes('正面鏡頭（每畫格統計）') && h.includes('後方鏡頭（每畫格統計）')
    && h.indexOf('側面鏡頭') < h.indexOf('正面鏡頭') && h.indexOf('正面鏡頭') < h.indexOf('後方鏡頭') && cnt(h, /<th class="num">中位數<\/th><th class="num">P5–P95<\/th><th class="num">有效數<\/th>/g) === 3, h);
  check('report: side torso row with median, interval and cycle count; described as the shoulder–hip line, not spinal curvature',
    h.includes('<td>軀幹角（肩–髖連線）</td><td class="num">31.0°</td><td class="num">30.1° ～ 31.9°</td><td class="num">12 圈</td>') && h.includes('不是脊椎彎曲度') && h.includes('記錄側：左'), h);
  check('report: front rows show median, P5–P95 and valid / total frames',
    h.includes('<td>手肘間距（% 肩距）</td><td class="num">82.0%</td><td class="num">80.0% ～ 84.0%</td><td class="num">25/60 格</td>') && h.includes('<td>鼻尖水平偏移（% 肩距）</td><td class="num">+5.0%</td><td class="num">+5.0% ～ +5.0%</td><td class="num">25/60 格</td>')
    && h.includes('<td>鼻尖高度（% 肩距）</td><td class="num">+50.0%</td>') && h.includes('<td class="num">60/60 格</td>') && h.includes('<td class="num">30/30 格</td>'), h);
  check('report: rear table has no head rows and says why', cnt(h, /鼻尖高度（% 肩距）/g) === 1 && cnt(h, /鼻尖水平偏移（% 肩距）/g) === 1 && h.includes('後方視角看不到臉') && !h.includes('此紀錄沒有以下視角'), h);
  check('report: no CdA, watts or power from the new data', !/CdA|watt|\bW\b|功率|耗功/i.test(h) && h.includes('不用於任何風阻估算') && h.includes('也不產生調整建議'), h);

  // slots swapped: second camera set to rear → slot 2 is the rear view, slot 3 the front view
  const sw = runF({ S: { disc: 'race', bike: { L: 400 }, equip: { v2: 'rear' } }, F2: rear30, F3: front60 }, `
    const s2=summarizeFront(play(mkC(2),F2)),s3=summarizeFront(play(mkC(3),F3));({v2:s2.view,v3:s3.view,up2:rt(s2.up),up3:rt(s3.up),p:postureHtml(rt({n:9,front:s2,cam3:s3}))})`);
  check('slots swapped (slot 2 rear, slot 3 front): head only from the front slot', sw.v2 === 'rear' && sw.v3 === 'front' && !('noseX' in sw.up2) && sw.up3.noseX.n === 25 && sw.up2.elSp.n === 30, sw);
  check('slots swapped: report keeps the views apart and notes the missing side data', sw.p.indexOf('後方鏡頭') < sw.p.indexOf('正面鏡頭') && cnt(sw.p, /鼻尖高度（% 肩距）/g) === 1 && sw.p.includes('此紀錄沒有以下視角的姿勢穩定度資料：側面。') && cnt(sw.p, /<table class="stack">/g) === 2, sw.p);
}
{
  // fewer than 20 valid frames for nose / elbows / wrists (19 of 30); the hidden ones carry wild positions
  const fr = Array.from({ length: 30 }, (_, i) => (i < 19 ? GOOD(i) : JUNK()));
  const r = runF({ F2: fr }, `
    const s=summarizeFront(play(mkC(2),F2)),A={n:12,front:s},B=rt(A);
    ({s,up:rt(s.up),stored:JSON.stringify(s),recs:frontRecs(s).map(x=>x.t),recsR:frontRecs(B.front).map(x=>x.t),b:frBlock(s),br:frBlock(B.front),p:postureHtml(A),pr:postureHtml(B)})`);
  check('<20 valid frames: elbow / nose statistics are null with the real count; shoulder tilt (30 valid) still reported',
    J(r.up.elSp) === J({ med: null, p5: null, p95: null, n: 19 }) && r.up.noseX.med === null && r.up.noseUp.n === 19 && r.up.shT.n === 30 && r.up.shT.med === 0, r.up);
  check('<20 valid frames: existing head / elbow values and the wrist-based scale are empty, no head recommendation',
    Number.isNaN(r.s.head) && Number.isNaN(r.s.headUp) && Number.isNaN(r.s.sc) && r.s.scSrc === '' && Number.isNaN(r.s.elW) && Number.isNaN(r.s.elSh) && Number.isNaN(r.s.area) && !r.recs.some(t => /頭部|肘/.test(t)), { s: r.stored, recs: r.recs });
  check('<20 valid frames after reload: stored nulls are not read as 0 — same blocks, same recommendations',
    /"head":null/.test(r.stored) && /"sc":null/.test(r.stored) && r.b === r.br && r.p === r.pr && J(r.recs) === J(r.recsR)
    && r.br.includes('<td>頭部左右偏移</td><td class="num">–</td>') && r.br.includes('<td>頭部高於肩線</td><td class="num">–</td>') && r.br.includes('<td>手肘寬度</td><td class="num">–</td>') && r.br.includes('沒有可用的比例尺') && / px<\/td>/.test(r.br), r.br);
  check('<20 valid frames in the report: "not enough data" with the count and the threshold, never a number',
    r.pr.includes('<td>手肘間距（% 肩距）</td><td class="num">資料不足</td><td class="num">–</td><td class="num">19/30 格（需 ≥20）</td>') && r.pr.includes('<td>鼻尖高度（% 肩距）</td><td class="num">資料不足</td><td class="num">–</td><td class="num">19/30 格（需 ≥20）</td>')
    && r.pr.includes('<td>肩膀傾斜</td><td class="num">0.0°</td>') && r.pr.includes('此紀錄沒有以下視角的姿勢穩定度資料：側面、後方。'), r.pr);

  // exactly 20 valid frames is enough
  const r20 = runF({ F2: Array.from({ length: 30 }, (_, i) => (i < 20 ? GOOD(i) : JUNK())) }, 'const s=summarizeFront(play(mkC(2),F2));({el:rt(s.up.elSp),sc:s.sc,head:s.head})');
  check('exactly 20 valid frames → reported', r20.el.n === 20 && r20.el.med === 82 && near(r20.sc, 4) && near(r20.head, 5), r20);

  // missing cameras, too few frames, not recording
  const m = runF({ F2: Array.from({ length: 19 }, (_, i) => GOOD(i)), F3: rear30 }, `
    const few=summarizeFront(play(mkC(2),F2)),closed=mkC(3);play(closed,F3);closed.stream=null;
    rec=false;const idle=play(mkC(2),F3);rec=true;
    ({few,closed:summarizeFront(closed),none:summarizeFront(undefined),idle:summarizeFront(idle),idleN:idle.F.n})`);
  check('missing camera / fewer than 20 accepted frames / not recording → no summary', m.few === null && m.closed === null && m.none === null && m.idle === null && m.idleN === 0, m);

  // reference length for the scale
  const sc = (disc, bike, fr2) => runF({ S: { disc, bike, equip: {} }, F2: fr2 || rear30 }, 'const s=summarizeFront(play(mkC(2),F2));({sc:s.sc,src:s.scSrc,kL:s.kL.range,px:s.kL.px,shW:s.shW})');
  const bad = [0, -400, 'abc', Infinity, '', null, undefined, true].map(v => [sc('race', { L: v }), sc('tt', { PW: v, L: 400 })]).flat();
  check('scale: invalid reference length → no scale, no mm values, pixel sway kept', bad.every(x => Number.isNaN(x.sc) && x.src === '' && Number.isNaN(x.kL) && Number.isNaN(x.shW) && Number.isFinite(x.px)), bad);
  const elHidden = Array.from({ length: 30 }, (_, i) => LM({ 13: { visibility: i < 15 ? 1 : .2 } }));
  let q = sc('tt', { PW: 240 }, elHidden);
  check('scale (TT): pad width entered but elbows visible in only 15 frames → no scale', Number.isNaN(q.sc) && q.src === '', q);
  q = sc('tt', { PW: 240 });
  check('scale (TT): pad width and ≥20 visible elbow frames → scale from the elbow span', near(q.sc, 240 / 164) && /PW/.test(q.src), q);
  q = sc('race', { L: '400' });
  check('scale (road): bar width as text from the form still works', near(q.sc, 4) && Number.isFinite(q.shW), q);
}

// ---------------------------------------------------------------- report rendering on stored records
const RSRC = [line('r0'), line('r1'), line('esc'), line('isTT'), line('sgn1'), fn('frSafe'), fn('frontRecs'), fn('frBlock'), fn('postureHtml'), fn('loadClient')].join('\n');
const runR = (expr, ctx = {}, lang) => vm.runInNewContext(RSRC + '\n' + expr, { tr: trL(lang), S: { disc: 'race', bike: {} }, ...ctx });
const rep = (a, lang) => runR('postureHtml(A)', { A: a }, lang);
const ST = (med, p5, p95, n) => ({ med, p5, p95, n });
const FULL = () => ({ n: 12, kneeExt: 150,
  posture: { v: 1, unit: 'cycle', line: 'shoulderHip', side: 'R', cycles: 12, torso: ST(31, 30.1, 31.9, 12) },
  front: { view: 'front', gate: 1, n: 60, up: { v: 1, unit: 'frame', n: 60, shT: ST(-1.2, -2.5, .4, 60), elSp: ST(82, 80, 84, 55), noseUp: ST(50, 44.5, 53, 50), noseX: ST(-3, -6, 1, 50) } },
  cam3: { view: 'rear', gate: 1, n: 40, up: { v: 1, unit: 'frame', n: 40, shT: ST(.6, -1, 2, 40), elSp: ST(90, 88, 93, 12) } } });
{
  check('report: older records, sample data, manual-only analysis and empty input render nothing',
    rep({ n: 12, kneeExt: 150, torso: 35 }) === '' && rep({ n: 12, front: { view: 'front', n: 50, head: 3, shT: 1 }, cam3: { view: 'rear', n: 50 } }) === '' && rep({ ...FULL(), sample: true }) === ''
    && rep({ date: 'x', src: '手動標點', n: 0, manual: ['上半身'], torso: 40 }) === '' && rep(null) === '' && rep(undefined) === '' && rep('x') === '' && rep({ posture: 'x', front: 'y', cam3: 7 }) === '');
  let h = rep(FULL());
  check('report: signed values and per-view counts', h.includes('記錄側：右') && h.includes('<td class="num">-1.2°</td><td class="num">-2.5° ～ +0.4°</td><td class="num">60/60 格</td>')
    && h.includes('<td class="num">-3.0%</td><td class="num">-6.0% ～ +1.0%</td><td class="num">50/60 格</td>') && h.includes('<td class="num">+0.6°</td>') && h.includes('<td class="num">12/40 格（需 ≥20）</td>'), h);
  check('report: a stored value with fewer than 20 valid frames is not shown even though the record carries numbers', h.includes('<td>手肘間距（% 肩距）</td><td class="num">資料不足</td><td class="num">–</td><td class="num">12/40 格（需 ≥20）</td>') && !h.includes('90.0%'), h);

  h = rep({ n: 12, posture: FULL().posture });
  check('report: side camera only → one table, missing front and rear views named', cnt(h, /<table class="stack">/g) === 1 && h.includes('此紀錄沒有以下視角的姿勢穩定度資料：正面、後方。') && !h.includes('每畫格統計'), h);
  h = rep({ ...FULL(), posture: undefined, front: { view: 'front', n: 50, head: 3 } });
  check('report: rear camera only (old-format front summary without posture data is ignored)', cnt(h, /<table class="stack">/g) === 1 && h.includes('後方鏡頭（每畫格統計）') && h.includes('此紀錄沒有以下視角的姿勢穩定度資料：側面、正面。'), h);

  // reload: null / missing / malformed statistics never become 0
  const nulls = { n: 12, posture: { side: 'L', cycles: 2, torso: ST(null, null, null, 2) }, front: { view: 'front', gate: 1, n: 30, up: { n: 30, shT: ST(null, null, null, 0), elSp: ST(null, null, null, 5), noseUp: null, noseX: {} } } };
  h = rep(JSON.parse(J(nulls)));
  check('report after reload: null statistics show "not enough data" and "–", no 0 anywhere in a value cell',
    cnt(h, /<td class="num">資料不足<\/td><td class="num">–<\/td>/g) === 5 && h.includes('<td class="num">2 圈（需 ≥3）</td>') && h.includes('<td class="num">5/30 格（需 ≥20）</td>') && cnt(h, /<td class="num">0\/30 格（需 ≥20）<\/td>/g) === 3 && !/[+-]?0\.0[°%]/.test(h), h);
  const tamp = { n: 12, posture: { side: '<img src=x>', torso: ST(0, 0, 0, 2) }, front: { view: 'front', n: 30, up: { n: 30, shT: ST(null, 1, 2, 30), elSp: ST('<img src=x>', 1, 2, 30), noseUp: ST(0, 0, 0, '30'), noseX: ST(5, 9, 1, 30) } } };
  h = rep(tamp);
  check('report: malformed stored statistics (too few samples, non-numeric, text count, inverted interval) are not printed',
    cnt(h, /<td class="num">資料不足<\/td><td class="num">–<\/td>/g) === 5 && !h.includes('<img') && h.includes('記錄側：未知') && !/[+-]?0\.0[°%]/.test(h), h);
  h = rep({ n: 12, cam3: { view: 'rear', gate: 1, n: 30, up: { n: 30, shT: ST(1, 0, 2, 30), elSp: ST(80, 79, 81, 30), noseUp: ST(50, 40, 60, 30), noseX: ST(5, 4, 6, 30) } } });
  // the general threshold note mentions 鼻尖 in every report, so look for the nose metric rows (label / row note) and the injected numbers instead
  check('report: head values smuggled into a rear record are never shown', !/鼻尖(?:高度|水平偏移|高於肩線|偏離兩肩中點)/.test(h) && !/(?<!\d)(?:50|40|60|5|4|6)\.0%/.test(h) && cnt(h, /<tr>/g) === cnt(rep({ n: 12, cam3: { view: 'rear', gate: 1, n: 30, up: { n: 30, shT: ST(1, 0, 2, 30), elSp: ST(80, 79, 81, 30) } } }), /<tr>/g) && h.includes('後方視角看不到臉') && h.includes('<td class="num">80.0%</td>'), h);

  h = rep({ ...FULL(), manual: ['上半身'], src: '影片分析＋手動校正' });
  check('report: after a manual upper-body correction the torso statistics are marked as the recorded ones', h.includes('不包含之後的手動校正') && !rep(FULL()).includes('不包含之後的手動校正') && !rep({ ...FULL(), manual: ['下死點'] }).includes('不包含之後的手動校正'));

  // translations
  const keys = [...new Set([...fn('postureHtml').matchAll(/\btr\('([^'\\]*)'\)/g)].map(m => m[1]))];
  const need = keys.concat(['沒有可用的比例尺（未填把手寬度 L／計時車的 PW，或手腕、手肘清楚可見的畫格不足 20 格），長度以像素表示。', '此紀錄來自舊版，當時未檢查頭、肘、腕關節點的可見度，因此不顯示頭部、手肘、握點數值與 mm 換算；重新記錄即可取得。', '以肩寬百分比表示']);
  const miss = need.filter(k => !(Array.isArray(I18N[k]) && I18N[k].length === 2 && I18N[k].every(s => typeof s === 'string' && s.trim())));
  check('i18n: every posture string has English and Japanese', keys.length >= 25 && miss.length === 0, miss);
  check('i18n: the two new front-block notes are used by frBlock', need.slice(-3).every(k => fn('frBlock').includes("tr('" + k + "')")));
  const mixed = { ...FULL(), posture: { side: 'L', cycles: 2, torso: ST(null, null, null, 2) }, cam3: undefined, manual: ['上半身'] };
  const en = rep(mixed, 0), ja = rep(mixed, 1);
  check('report (English): per stroke vs per frame, shoulder–hip line not spinal curvature, no Chinese left',
    /Upper-body posture stability \(for aero comparisons\)/.test(en) && /Side camera \(per pedal stroke\)/.test(en) && /Front camera \(per frame\)/.test(en) && /not spinal curvature/.test(en) && /Not enough data/.test(en)
    && /2 strokes \(needs ≥3\)/.test(en) && /50\/60 frames/.test(en) && /-6\.0% to \+1\.0%/.test(en) && /no posture stability data for: Rear\./.test(en) && /<th class="num">Median<\/th>/.test(en) && !/[\u3400-\u9fff]/.test(en) && !/CdA|watt|\bW\b/i.test(en), en);
  check('report (Japanese): 中央値・回転ごと・フレームごと・背骨の曲がり具合ではありません', /中央値/.test(ja) && /回転ごとの集計/.test(ja) && /フレームごとの集計/.test(ja) && /背骨の曲がり具合ではありません/.test(ja) && /データ不足/.test(ja) && /有効数/.test(ja), ja);
}

// ---------------------------------------------------------------- existing front block and recommendations on stored records
{
  const fr = (extra = {}) => ({ view: 'front', gate: 1, n: 60, sc: 2, scSrc: '把手寬度 L 400 mm', pel: 1, pelRange: 2, shT: 1, head: 2, headUp: 40, kL: { mean: 5, range: 20, px: 10 }, kR: { mean: 4, range: 19, px: 9.5 }, shW: 400, elW: 480, wrW: 400, hipW: 300, elSh: 1.2, area: .31, ...extra });
  const recs = (f, disc = 'tt') => runR('frontRecs(F).map(x=>[x.t,x.w,x.a||""].join("|"))', { F: f, S: { disc, bike: {} } });
  const blk = (f, disc = 'tt') => runR('frBlock(F)', { F: f, S: { disc, bike: {} } });
  let o = recs(fr());
  check('recommendations: wide elbows on a TT bike → no pad-narrowing advice, no frontal-area claim', !o.some(t => /墊肘|收窄|手肘|正面面積/.test(t)) && o.length === 1 && /膝蓋軌跡/.test(o[0]), o);
  check('recommendations: narrow elbows → no "elbows inside shoulders" verdict either', !recs(fr({ elSh: .8 })).some(t => /手肘|墊肘/.test(t)), recs(fr({ elSh: .8 })));
  check('recommendations: the new posture statistics add nothing', J(recs(fr())) === J(recs(fr({ up: FULL().front.up }))) && J(recs(fr(), 'race')) === J(recs(fr({ up: FULL().front.up }), 'race')));
  o = recs(fr({ head: 12 }));
  check('recommendations: a visibility-checked head offset still reports the lean (health note, no aero claim)', o.some(t => /^頭部偏向畫面右側/.test(t)) && !o.some(t => /空力|風阻|降低頭/.test(t)), o);
  o = recs(fr({ head: null, shT: null, pel: null, pelRange: null, sc: null, kL: { mean: null, range: null, px: null }, kR: { mean: null, range: null, px: null } }));
  check('recommendations: a reloaded record full of nulls produces nothing (null is not 0, not "symmetric")', o.length === 0, o);
  check('recommendations: rear record with a stored head value → no head item', !recs(fr({ view: 'rear', head: 30 })).some(t => /頭部/.test(t)));

  let h = blk(fr());
  check('front block: head height row no longer says lower is more aero', h.includes('<td>頭部高於肩線</td><td class="num">40%</td><td class="note">以肩寬百分比表示</td>') && !/越低|空力/.test(h) && h.includes('<td class="num">+2.0%</td>'), h);
  const old = fr({ gate: undefined, head: 20, elSh: 1.3 });
  o = recs(old); h = blk(old);
  check('old record (saved before visibility checks): head / elbow values are not used for recommendations', !o.some(t => /頭部|肘/.test(t)), o);
  check('old record: head, elbow, grip and mm values are hidden with an explanation; pixel knee sway and tilts remain',
    h.includes('此紀錄來自舊版') && h.includes('<td>頭部左右偏移</td><td class="num">–</td>') && h.includes('<td>手肘寬度</td><td class="num">–</td>') && h.includes('<td>握點寬度</td><td class="num">–</td>') && h.includes('<td class="num">10 px</td>') && h.includes('<td class="num">+1.0°</td>') && !/\d mm<\/td>/.test(h) && !h.includes('m²'), h);
  check('old record: malformed input does not throw', blk(null) === '' && blk('x') === '' && typeof blk({}) === 'string' && recs({}).length === 0 && recs(null).length === 0);
  h = runR('frBlock(F)', { F: fr() }, 0);
  check('front block (English): removed claims are gone from the output', !/more aero|narrower/i.test(h) && /As % of shoulder width/.test(h), h);

  check('source: unverified pad-narrowing / lower-head claims removed from index.html and i18n.js',
    ['墊肘可再收窄', '手肘收到肩膀內側通常能減少正面面積', '越低越空力'].every(s => !html.includes("tr('" + s) && !i18nSrc.includes(s)) && !/lower is more aero|Pads could be narrower/.test(i18nSrc));
  check('source: recommend(), aeroHtml() and the knee curve do not read the posture data', [fn('recommend'), fn('aeroHtml'), fn('kneeCurveHtml'), fn('uciCheck')].every(s => !/posture|\.up\b|pTorso/.test(s)));
  check('source: the posture section is rendered once, between the camera blocks and the aero block', /h\+=frontReport\(a\);\s*h\+=postureHtml\(a\);\s*h\+=aeroHtml\(\);/.test(fn('renderReport')) && cnt(fn('renderReport'), /postureHtml\(/g) === 1);
}

// ---------------------------------------------------------------- client isolation
{
  // the save spy lives inside the VM realm so its counter is the one the result reads
  const r = runR(`var snaps={front:'x'},saved=0;function save(){saved++}loadClient({id:'cB',rider:{name:'B'},bike:{U:170}});({a:S.analysis,id:S.clientId,snaps,h:postureHtml(S.analysis),saved})`,
    { S: { clientId: 'cA', disc: 'race', rider: { name: 'A' }, bike: {}, analysis: FULL() }, refreshAll() {} });
  check('client isolation: opening another client clears the analysis, so no posture data carries over', r.a === null && r.id === 'cB' && J(r.snaps) === '{}' && r.h === '' && r.saved === 1, r);
  check('client isolation: posture data lives only inside the analysis (no storage key of its own)', [fn('postureHtml'), fn('summarizeFront'), fn('summarize'), fn('frSafe')].every(s => !/localStorage/.test(s)));
}

console.log(fail ? '\n' + fail + ' failed' : '\nall passed');
process.exit(fail ? 1 : 0);
