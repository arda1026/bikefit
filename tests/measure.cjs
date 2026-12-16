// v1.40 supplementary measurements (measure.js): paired left / right lateral knee excursion per front / rear camera (pixels, and
// calibrated planar mm through FitCal when one calibration token covers the frames), torso drift early vs late over the whole
// recording, report rendering in zh / en / ja, and the guarded hooks in index.html.
// Run: node tests/measure.cjs   (no dependencies; exits non-zero on failure)
const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const M = require('../measure.js');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

let fail = 0;
function check(name, cond, info) {
  console.log((cond ? 'ok   ' : 'FAIL ') + name + (cond ? '' : '  →  ' + JSON.stringify(info)));
  if (!cond) fail++;
}
const J = x => JSON.stringify(x), cnt = (h, re) => (h.match(re) || []).length;

// ---------------------------------------------------------------- lateral knee excursion
// 1000×1000 frame, vertical legs: left hip–ankle at x=600, right at x=400, knees at mid height → offset = knee x − leg x
const pt = (x, y, v = 1) => ({ x, y, v });
const FR = (l, r, o = {}) => ({ hL: pt(600, 400), kL: pt(600 + l, 600), aL: pt(600, 800), hR: pt(400, 400), kR: pt(400 + r, 600), aR: pt(400, 800), ...o });
const add = (h, P, cal = null, n = 2, W = 1000, H = 1000) => M.kneeAdd(h, P, W, H, n, cal);
const ramp = (h, cal, n) => { for (let i = 0; i <= 100; i++) add(h, FR(i, i / 2), cal, n); };       // left 0…100 px, right 0…50 px → P95−P5 = 90 / 45
const sum = h => JSON.parse(J(M.kneeSummary(h.kx)));
const mkCal = (tok, k = 2) => ({ tok, bad: false, calls: [], token() { return this.tok; }, map(n, p, W, H) { this.calls.push([n, p, W, H]); return this.bad ? { x: NaN, y: 1 } : { x: p.x * k, y: p.y * k }; } });

{
  const h = {}; ramp(h);
  let s = sum(h);
  check('knee: P95 − P5 per leg from the paired frames, plain difference, pixels only without calibration', J(s) === J({ v: 1, min: 20, px: { n: 101, L: 90, R: 45, d: 45 } }), s);

  // unpaired frames carry a wild left knee; they must not enter either side
  for (let i = 0; i < 50; i++) {
    add(h, FR(300, 0, { kR: pt(400, 600, .4) })); add(h, FR(300, 0, { aL: pt(600, 800, .49) })); add(h, FR(300, 0, { hR: pt(400, 400, 0) }));
    add(h, FR(300, 0, { aR: pt(NaN, 800) })); add(h, FR(300, 0, { kL: { x: 900, y: 600 } }));
  }
  s = sum(h);
  check('knee: a frame counts only when all six landmarks are visible (≥0.5) and finite — the other leg is dropped with it', s.px.n === 101 && s.px.L === 90 && s.px.R === 45, s);
  check('knee: visibility exactly 0.5 is accepted, just below is not', add({}, FR(1, 1, { kL: pt(601, 600, .5) })) === true && add({}, FR(1, 1, { kL: pt(601, 600, .499) })) === false);

  const g = {}; ramp(g);
  const bad = [FR(0, 0, { aL: pt(600, 400) }), FR(0, 0, { aR: pt(400, 420) }), FR(0, 0, { hR: pt(600, 400) }), FR(0, 0, { kL: pt(600, 1400) }), FR(0, 0, { kL: pt(1100, 600) }), FR(0, 0, { kR: pt(400, 100) })];
  const res = bad.map(P => add(g, P));
  check('knee: degenerate geometry is suppressed (hip = ankle, hips coincide, knee far beyond the segment or farther out than the leg is long)', res.every(x => x === false) && sum(g).px.n === 101 && sum(g).px.L === 90, res);
  check('knee: missing points / holder / frame size do not throw and do not count', add({}, null) === false && add({}, {}) === false && add(null, FR(1, 1)) === false && M.kneeAdd({}, FR(1, 1), 0, 0, 2, null) === false && M.kneeSummary(null) === null);

  const few = {}; for (let i = 0; i < 19; i++) add(few, FR(i, i));
  check('knee: 19 valid pairs → null (not 0) with the real count', J(sum(few).px) === J({ n: 19, L: null, R: null, d: null }), sum(few));
  add(few, FR(19, 19));
  check('knee: exactly 20 valid pairs → reported', sum(few).px.n === 20 && sum(few).px.L === 17.1 && sum(few).px.d === 0, sum(few));
}
{
  // calibration
  const h = {}, cal = mkCal('A'); ramp(h, cal, 3);
  let s = sum(h);
  check('knee (mm): all six points mapped → separate calibrated comparison next to the pixel one', J(s.mm) === J({ n: 101, L: 180, R: 90, d: 90 }) && J(s.px) === J({ n: 101, L: 90, R: 45, d: 45 }) && !('calResets' in s), s);
  const P0 = FR(5, 5), c0 = mkCal('A'); add({}, P0, c0, 3, 1280, 720);
  check('knee (mm): FitCal.map(n, pt, W, H) is called with the original pixel point objects, six per frame',
    c0.calls.length === 6 && c0.calls.every(c => c[0] === 3 && c[2] === 1280 && c[3] === 720) && [P0.hL, P0.kL, P0.aL, P0.hR, P0.kR, P0.aR].every((p, i) => c0.calls[i][1] === p), c0.calls.length);

  cal.bad = true; for (let i = 0; i < 30; i++) add(h, FR(50, 25), cal, 3); cal.bad = false;
  s = sum(h);
  check('knee (mm): a frame with any invalid mapped point stays out of the mm series but still counts in pixels', s.mm.n === 101 && s.px.n === 131, s);

  // token change: nothing measured under A survives into B
  const t = {}, c2 = mkCal('A', 10); for (let i = 0; i < 50; i++) add(t, FR(i * 4, i * 4), c2);
  c2.tok = 'B'; ramp(t, { calls: c2.calls, tok: 'B', token: c2.token, map: (n, p) => ({ x: p.x * 2, y: p.y * 2 }) });
  s = sum(t);
  check('knee (mm): a new calibration token discards the mm series (no mixing); pixels are unaffected', J(s.mm) === J({ n: 101, L: 180, R: 90, d: 90 }) && s.calResets === 1 && s.px.n === 151, s);
  add(t, FR(1, 1), mkCal(null));
  s = sum(t);
  check('knee (mm): calibration gone at the end → no mm block at all', !('mm' in s) && s.calResets === 2 && s.px.n === 152, s);

  const nullCal = mkCal(null), u = {}; ramp(u, nullCal);
  const thrower = { token() { throw new Error('x'); }, map() { throw new Error('y'); } }, w = {}; ramp(w, thrower);
  const odd = { token: () => 123, map: () => ({ x: 1, y: 1 }) }, o = {}; ramp(o, odd);
  const noTok = { map: () => ({ x: 1, y: 1 }) }, q = {}; ramp(q, noTok);
  check('knee (mm): null / throwing / non-string token, or no token function → pixels only, map never called', nullCal.calls.length === 0 && [u, w, o, q].every(x => !('mm' in sum(x)) && sum(x).px.n === 101));
  const mapThrows = { token: () => 'A', map() { throw new Error('y'); } }, z = {}; ramp(z, mapThrows);
  check('knee (mm): a throwing map is treated as invalid → mm block present but insufficient', J(sum(z).mm) === J({ n: 0, L: null, R: null, d: null }) && sum(z).px.n === 101, sum(z));
  const flat = { token: () => 'A', map: (n, p) => ({ x: p.x * .1, y: p.y * .1 }) }, f = {}; ramp(f, flat);
  check('knee (mm): degenerate mapped geometry (leg shorter than 150 mm) is suppressed', sum(f).mm.n === 0 && sum(f).px.n === 101, sum(f));

  // window.FitCal default (Node: globalThis)
  const gl = {}; globalThis.FitCal = mkCal('G');
  try { for (let i = 0; i <= 100; i++) M.kneeAdd(gl, FR(i, i / 2), 1000, 1000, 2); } finally { delete globalThis.FitCal; }
  const gn = {}; for (let i = 0; i <= 100; i++) M.kneeAdd(gn, FR(i, i / 2), 1000, 1000, 2);
  check('knee (mm): the global FitCal is used when present, and its absence means pixels only', sum(gl).mm.L === 180 && !('mm' in sum(gn)));

  // per camera, frame size, memory
  const a = {}, b = {}; ramp(a); for (let i = 0; i < 40; i++) add(b, FR(i % 2 ? 10 : 0, 0), null, 3);
  check('knee: each camera slot keeps its own series', sum(a).px.n === 101 && sum(b).px.n === 40 && sum(b).px.L === 10 && sum(b).px.R === 0);
  const d = {}; for (let i = 0; i < 30; i++) add(d, FR(i, i)); for (let i = 0; i < 25; i++) add(d, FR(i, i), null, 2, 1280, 720);
  check('knee: a change of frame size starts over', sum(d).px.n === 25, sum(d));
  const big = {}; for (let i = 0; i < 40000; i++) add(big, FR(i % 101, (i % 101) / 2));
  const bs = sum(big);
  check('knee: memory is bounded (reservoir sample), every valid pair is still counted', big.kx.px.l.length <= M.CAP &&big.kx.px.r.length === big.kx.px.l.length && bs.px.n === 40000 && Math.abs(bs.px.L - 90) <= 3 && Math.abs(bs.px.R - 45) <= 2, [big.kx.px.l.length, bs]);
  check('knee: summaries survive JSON (numbers and null only)', !/NaN|undefined|Infinity/.test(J(M.kneeSummary(h.kx))) && J(sum(h)) === J(JSON.parse(J(sum(h)))));
}
{
  // long recordings: seeded reservoir sampling (Algorithm R) instead of stride decimation, which aliases with periodic motion
  const CAP = M.CAP, r1 = v => Math.round(v * 10) / 10;
  const span = a => { const s = a.slice().sort((x, y) => x - y), q = p => { const i = (s.length - 1) * p, l = Math.floor(i), u = Math.ceil(i); return s[l] + (s[u] - s[l]) * (i - l); }; return r1(q(.95) - q(.05)); };
  const feed = (h, N, f, cal = null, W = 1000, H = 1000) => { for (let i = 0; i < N; i++) { const v = f(i); M.kneeAdd(h, FR(v[0], v[1]), W, H, 2, cal); } return h; };
  const same = (a, b) => a.n === b.n && a.l.length === b.l.length && a.r.length === b.r.length && a.l.every((v, i) => v === b.l[i]) && a.r.every((v, i) => v === b.r[i]);

  // the reviewed case: 10000 valid frames, left knee at 200 ± 10 px alternating every frame (offset ±10 from the leg line)
  const altF = i => (i % 2 ? [10, -5] : [-10, 5]);
  const alt = feed({}, 10000, altF), as = sum(alt);
  check('knee: motion alternating every frame is not aliased away — 10000 frames at ±10 px give P95 − P5 = 20 (and 10 on the other leg)', as.px.L === 20 && as.px.R === 10 && as.px.d === 10, as);
  check('knee: the reported n is the total number of valid pairs while at most CAP are kept', as.px.n === 10000 && alt.kx.px.l.length === CAP && alt.kx.px.r.length === CAP, [as.px.n, alt.kx.px.l.length]);
  check('knee: left and right of a kept sample always come from the same frame (alternating)', alt.kx.px.l.every((l, i) => alt.kx.px.r[i] === -l / 2));

  // nothing is lost up to CAP: exactly the input, in order; one more frame keeps the size and still counts
  const seqF = i => { const l = (i * 7) % 301 - 150; return [l, 3 - l / 2]; };
  const edge = feed({}, CAP, seqF), eS = edge.kx.px;
  check('knee: no sampling until CAP — the first CAP pairs are all kept, in order', eS.n === CAP && eS.l.length === CAP && eS.l.every((v, i) => v === seqF(i)[0]) && eS.r.every((v, i) => v === seqF(i)[1]), [eS.n, eS.l.length]);
  M.kneeAdd(edge, FR(1, 1), 1000, 1000, 2, null);
  check('knee: beyond CAP the kept set stays at CAP and n keeps counting', edge.kx.px.n === CAP + 1 && edge.kx.px.l.length === CAP && edge.kx.px.r.length === CAP, [edge.kx.px.n, edge.kx.px.l.length]);

  // long periodic motion, including the power-of-two periods a doubling stride locks onto: triangle wave −40 … +40 px on the
  // left, right = 3 − left / 2 (so every kept pair can be checked), compared with the exact value over all frames
  const perF = p => i => { const ph = i % p, l = Math.round(-40 + 80 * (ph < p / 2 ? ph / (p / 2) : (p - ph) / (p / 2))); return [l, 3 - l / 2]; };
  const N = 60000, per = [2, 4, 64, 90, 127, 4096, 8192, 16384].map(p => {
    const f = perF(p), h = feed({}, N, f), s = sum(h), all = Array.from({ length: N }, (_, i) => f(i)), S = h.kx.px;
    return { p, n: s.px.n, kept: S.l.length, L: s.px.L, R: s.px.R, d: s.px.d, eL: span(all.map(v => v[0])), eR: span(all.map(v => v[1])), paired: S.r.length === S.l.length && S.l.every((l, i) => S.r[i] === 3 - l / 2) };
  });
  // tolerance: the coarse waves move in steps of up to 3 px (left) / 1.5 px (right), and a percentile may land one step off at each end
  check('knee: long periodic recordings keep the full excursion on both legs whatever the period (within 6 px / 3 px of the exact value)',
    per.every(x => x.n === N && x.kept === CAP && Math.abs(x.L - x.eL) <= 6 && Math.abs(x.R - x.eR) <= 3 && x.eL >= 60 && Math.abs(x.d - r1(x.L - x.R)) < 1e-9), per);
  check('knee: left and right stay paired through every replacement (long periodic)', per.every(x => x.paired), per.filter(x => !x.paired).map(x => x.p));

  // deterministic, per-series state, no global random source
  const lf = perF(90), src = fs.readFileSync(path.join(__dirname, '..', 'measure.js'), 'utf8'), realRandom = Math.random;
  let d1, d2;
  Math.random = () => { throw new Error('Math.random must not be used'); };
  try { d1 = feed({}, 30000, lf); d2 = feed({}, 30000, lf); } finally { Math.random = realRandom; }
  check('knee: sampling is deterministic — the same frames give the same kept pairs and the same result, without Math.random',
    same(d1.kx.px, d2.kx.px) && J(sum(d1)) === J(sum(d2)) && d1.kx.px.l.length === CAP && !/Math\s*\.\s*random/.test(src), [sum(d1), sum(d2)]);
  const ia = {}, ib = {}, gf = perF(64);
  for (let i = 0; i < 30000; i++) { const a = lf(i), b = gf(i); M.kneeAdd(ia, FR(a[0], a[1]), 1000, 1000, 2, null); M.kneeAdd(ib, FR(b[0], b[1]), 1000, 1000, 3, null); M.kneeAdd(ib, FR(b[1], b[0]), 1000, 1000, 3, null); }
  check('knee: no state is shared between series — another camera recording in between does not change the sample', same(ia.kx.px, d1.kx.px) && ib.kx.px.n === 60000);

  // reset: a new series starts from the seed again, nothing of the old sample or its generator state survives
  const mk2 = tok => ({ token: () => tok, map: (n, p) => ({ x: p.x * 2, y: p.y * 2 }) });
  const fresh = feed({}, 30000, lf, mk2('B'), 1280, 720);
  const rs = feed({}, 20000, altF, mk2('B')); feed(rs, 30000, lf, mk2('B'), 1280, 720);
  check('knee: reset by a frame-size change — pixel and mm series equal a fresh recording of the same frames', same(rs.kx.px, fresh.kx.px) && same(rs.kx.mm, fresh.kx.mm) && J(sum(rs)) === J(sum(fresh)) && sum(rs).px.n === 30000, [sum(rs), sum(fresh)]);
  const rt = feed({}, 20000, altF, mk2('A'), 1280, 720); feed(rt, 30000, lf, mk2('B'), 1280, 720);
  const rtS = sum(rt), frS = sum(fresh);
  check('knee: reset by a calibration-token change — the mm series equals a fresh one while pixels keep sampling the whole recording',
    same(rt.kx.mm, fresh.kx.mm) && J(rtS.mm) === J(frS.mm) && rtS.calResets === 1 && rtS.px.n === 50000 && rt.kx.px.l.length === CAP && rtS.mm.n === 30000 && Math.abs(rtS.mm.L - 2 * frS.px.L) <= .2, [rtS, frS]);
  check('knee: a new recording (new holder) starts clean and reproduces the sample', same(feed({}, 30000, lf).kx.px, d1.kx.px));

  const rep = M.html({ n: 1, front: { view: 'front', lat: as } }, 'en'), note = k => M.STR.kNote[k];
  check('report: the note says long recordings are sampled (zh / en / ja, with the cap) and the pair count shown is the total',
    note(0).includes('均勻隨機抽樣 ' + CAP) && note(1).includes('uniform random sample of ' + CAP) && note(2).includes('無作為抽出した ' + CAP) && rep.includes('10000 frames') && rep.includes('<td class="num">20.0 px</td><td class="num">10.0 px</td>'), rep);
}

// ---------------------------------------------------------------- torso drift
function ride({ secs, step = 700, tA = 0, torso = () => 30, side = () => 'L', lock = { side: 'L' }, src = 'file', hook }) {
  const T = { tA, tB: tA, lock };
  for (let k = 1, t = tA + step; t <= tA + secs * 1000; t = tA + (++k) * step) { if (hook) hook(T, t - tA, k); M.driftAdd(T, t, { pTorso: torso(t - tA, k), side: side(t - tA, k) }, src); }
  T.tB = tA + secs * 1000;
  return T;
}
const ds = T => JSON.parse(J(M.driftSummary(T)));
const step30to35 = e => (e < 60000 ? 30 : 35);
{
  const T = ride({ secs: 200, torso: step30to35 }), s = ds(T);
  const nE = Math.ceil(30000 / 700) - 1, nAll = Math.floor(200000 / 700), nL = nAll - Math.ceil(170000 / 700) + 1;
  check('drift: first 30 s vs last 30 s, medians per window, signed change, timing and counts',
    J(s) === J({ v: 1, win: 30, need: 120, min: 5, secs: 200, side: 'L', cycles: nAll, state: 'ok', early: { from: 0, to: 30, n: nE, med: 30, p5: 30, p95: 30 }, late: { from: 170, to: 200, n: nL, med: 35, p5: 35, p95: 35 }, d: 5 }), s);
  check('drift: covers every accepted cycle of the recording, far beyond the tracker\'s rolling 60', s.cycles === 285 && s.early.n === 42 && s.late.n === 43, s);
  check('drift: a drop reads negative', ds(ride({ secs: 200, torso: e => (e < 60000 ? 35.5 : 33.1) })).d === -2.4);
  check('drift: media timestamps that do not start at 0 give the same result', J(ds(ride({ secs: 200, tA: 50000, torso: step30to35 }))) === J(s));

  const hour = ride({ secs: 3600, torso: step30to35 }), fast = ride({ secs: 300, step: 50 }), D = hour.drift.s.L;
  check('drift: memory is bounded — per-cycle values of the two windows only',
    D.e.length <= M.CCAP && D.lt.length <= M.CCAP && D.lv.length === D.lt.length && D.n === Math.floor(3600000 / 700) && ds(hour).state === 'ok' && ds(hour).late.from === 3570
    && fast.drift.s.L.e.length === M.CCAP && fast.drift.s.L.lt.length === M.CCAP && Object.keys(hour.drift).sort().join() === 'broken,last,s,src,t0,v', [D.e.length, D.lt.length]);

  let x = ds(ride({ secs: 119.9, torso: step30to35 }));
  check('drift: shorter than 2 min → no comparison, no window values', x.state === 'short' && !('early' in x) && !('late' in x) && !('d' in x) && x.cycles > 100, x);
  x = ds(ride({ secs: 120, torso: step30to35 }));
  check('drift: exactly 2 min → compared', x.state === 'ok' && x.d === 5 && x.late.from === 90 && x.late.to === 120, x);

  // only finite pTorso of the recorded side counts
  const mixed = ride({ secs: 200, torso: (e, k) => (k % 7 === 0 ? null : k % 11 === 0 ? NaN : k % 5 === 0 ? 80 : step30to35(e)), side: (e, k) => (k % 5 === 0 ? 'R' : 'L') });
  x = ds(mixed);
  check('drift: other-side cycles and cycles without a posture value are left out (counts show it)', x.state === 'ok' && x.early.med === 30 && x.early.p95 === 30 && x.late.med === 35 && x.d === 5 && x.early.n < 42 && x.late.n < 43 && x.cycles < 285 && x.cycles === mixed.drift.s.L.n, x);
  x = ds(ride({ secs: 200, torso: e => (e > 172500 ? null : step30to35(e)) }));
  check('drift: fewer than 5 valid cycles in a window → no median and no change, count kept', x.state === 'few' && x.d === null && x.late.n === 4 && x.late.med === null && x.early.med === 30, x);
  x = ds(ride({ secs: 200, lock: null, torso: step30to35, side: (e, k) => (k % 4 === 0 ? 'R' : 'L') }));
  check('drift: no lock → majority side', x.side === 'L' && x.state === 'ok' && x.d === 5, x);
  x = ds(ride({ secs: 140, lock: null, side: (e, k) => (k % 2 ? 'L' : 'R') }));
  check('drift: no lock and a tie → no side, nothing compared rather than a guess', x.side === null && x.state === 'few' && x.cycles === 0 && x.early.n === 0 && x.d === null, x);
}
{
  // invalidation
  let T = ride({ secs: 200, torso: step30to35, hook: (t, e, k) => { if (k === 100) M.driftBreak(t); } }), x = ds(T);
  check('drift: a break (seek / gap) invalidates the recording; later cycles are not collected', x.state === 'broken' && !('early' in x) && T.drift.s.L.lt.length === 0 && T.drift.s.L.e.length === 0 && T.drift.s.L.n === 0, x);
  T = { tA: 0, tB: 0, lock: { side: 'L' } }; M.driftAdd(T, 5000, { pTorso: 30, side: 'L' }, 'file'); M.driftAdd(T, 4000, { pTorso: 30, side: 'L' }, 'file'); T.tB = 200000;
  check('drift: a timestamp going backwards invalidates', ds(T).state === 'broken');
  T = ride({ secs: 200, torso: step30to35, hook: (t, e, k) => { if (k === 150) M.driftAdd(t, e, { pTorso: 30, side: 'L' }, 'cam'); } });
  check('drift: a source change invalidates', ds(T).state === 'broken' && T.drift.broken === 1);
  check('drift: the state lives on the tracker object, so a new recording starts clean', ds(ride({ secs: 200, torso: step30to35 })).state === 'ok');
  T = { tA: null, tB: null, lock: null }; M.driftAdd(T, 1000, { pTorso: 30, side: 'L' });
  check('drift: missing input never throws', M.driftSummary(null) === null && M.driftSummary({}) === null && ds(T).state === 'short' && ds(T).secs === null
    && (M.driftAdd(null, 1, {}), M.driftAdd({}, 1, null), M.driftAdd({}, NaN, { pTorso: 1, side: 'L' }), M.driftBreak(null), true));
  check('drift: summaries survive JSON', !/NaN|undefined|Infinity/.test(J(M.driftSummary(ride({ secs: 200 })))));
}
{
  // commit
  const h2 = {}, h3 = {}; ramp(h2); ramp(h3);
  const T = ride({ secs: 200, torso: step30to35 });
  let s = M.commit({ n: 9, front: { view: 'front', n: 101 }, cam3: null }, { front: h2, cam3: h3, T });
  check('commit: lateral result attached only to a camera that has a summary; drift on the analysis', s.front.lat.px.L === 90 && s.cam3 === null && s.drift.d === 5 && s.n === 9 && s.front.n === 101, s);
  s = M.commit({ n: 9, front: { view: 'front' } }, { front: {}, T: {} });
  check('commit: nothing collected → nothing added; bad input does not throw', !('lat' in s.front) && !('drift' in s) && M.commit(null) === null && J(M.commit({ n: 1 })) === '{"n":1}');
}

// ---------------------------------------------------------------- report
const FULL = () => ({ n: 12, kneeExt: 150,
  front: { view: 'front', n: 101, lat: { v: 1, min: 20, px: { n: 101, L: 90, R: 45, d: 45 } } },
  cam3: { view: 'rear', n: 60, lat: { v: 1, min: 20, px: { n: 60, L: 12.3, R: 15, d: -2.7 }, mm: { n: 55, L: 31.4, R: 38.2, d: -6.8 }, calResets: 1 } },
  drift: ds(ride({ secs: 200, torso: step30to35 })) });
const CJK = /[぀-ヿ㐀-鿿]/;
{
  check('report: older records, sample data and junk render nothing',
    M.html({ n: 12, kneeExt: 150, front: { view: 'front', n: 50 }, posture: { torso: {} } }) === '' && M.html({ ...FULL(), sample: true }) === '' && M.html(null) === '' && M.html(undefined) === '' && M.html('x') === ''
    && M.html({ front: { lat: 'x' }, cam3: 7, drift: 'y' }) === '' && M.html({ drift: { state: 'ok', secs: '<img src=x>' } }) === '');
  const h = M.html(JSON.parse(J(FULL())), 'zh');
  check('report: one responsive table per camera plus the drift table, front before rear', cnt(h, /<table class="stack"><thead><tr><th>/g) === 3 && cnt(h, /<h3>/g) === 2 && h.indexOf('正面鏡頭') < h.indexOf('後方鏡頭') && h.indexOf('後方鏡頭') < h.indexOf('軀幹角前後段比較'), h);
  check('report: pixel row is labelled as uncalibrated pixels; left, right, signed difference and pair count',
    h.includes('<tr><td>影像像素（未校正）</td><td class="num">90.0 px</td><td class="num">45.0 px</td><td class="num">+45.0 px</td><td class="num">101 格</td></tr>') && h.includes('<td class="num">12.3 px</td><td class="num">15.0 px</td><td class="num">-2.7 px</td><td class="num">60 格</td>'), h);
  check('report: mm row only for the camera that has a calibrated series; calibration-change note shown',
    cnt(h, /<td>校正平面（mm）<\/td>/g) === 1 && h.includes('<td class="num">31 mm</td><td class="num">38 mm</td><td class="num">-7 mm</td><td class="num">55 格</td>') && h.includes('不同校正的資料不混用') && h.includes('騎士左側＝畫面左側'), h);
  check('report: drift rows with time range, median, P5–P95 and valid cycles; signed change; recording length',
    h.includes('<tr><td>前段</td><td class="num">0:00–0:30</td><td class="num">30.0°</td><td class="num">30.0° ～ 30.0°</td><td class="num">42 圈</td></tr>')
    && h.includes('<tr><td>後段</td><td class="num">2:50–3:20</td><td class="num">35.0°</td><td class="num">35.0° ～ 35.0°</td><td class="num">43 圈</td></tr>')
    && h.includes('<b>變化（後段 − 前段）：+5.0°</b>') && h.includes('記錄側：左・記錄長度 3:20・整段有效圈數 285 圈'), h);
  check('report: no ratio / percentage, no score, no CdA or watts; says what it is not', !/%|CdA|watt|\bW\b/i.test(h) && h.includes('不是對稱性評分') && h.includes('不代表診斷') && h.includes('不是疲勞或任何狀況的診斷') && h.includes('不影響其他量測與調整建議'), h);
  check('report: default language is zh', M.html(FULL()) === h);

  const only = M.html({ n: 12, front: FULL().front });
  check('report: front camera only → one table, no drift section', cnt(only, /<table class="stack">/g) === 1 && cnt(only, /<h3>/g) === 1 && !only.includes('軀幹角') && !only.includes('<td>校正平面（mm）</td>') && cnt(only, /<tbody><tr>/g) === 1, only);

  // stored values are re-validated
  const bad = M.html({ n: 12, front: { view: 'front', lat: { px: { n: '101', L: '<img src=x>', R: 1, d: 0 }, mm: { n: 19, L: 30, R: 31, d: -1 } } }, cam3: { view: 'rear', lat: { px: { n: 50, L: null, R: 3, d: null } } },
    drift: { v: 1, state: 'ok', secs: 200, side: '<img src=x>', cycles: 'x', early: { from: 0, to: 30, n: 42, med: null, p5: null, p95: null }, late: { from: 170, to: 200, n: 3, med: 35, p5: 35, p95: 35 }, d: 5 } });
  check('report: malformed or insufficient stored values show "not enough data" with the count and threshold — never 0, never raw text',
    !bad.includes('<img') && cnt(bad, /<td class="num">資料不足<\/td><td class="num">資料不足<\/td><td class="num">–<\/td>/g) === 3 && bad.includes('<td class="num">19 格（需 ≥20）</td>') && bad.includes('<td class="num">0 格（需 ≥20）</td>')
    && bad.includes('<td class="num">3 圈（需 ≥5）</td>') && bad.includes('<b>變化（後段 − 前段）：資料不足</b>') && bad.includes('記錄側：未知') && !/\d\.\d°<\/td>/.test(bad), bad);

  const short = M.html({ n: 5, drift: ds(ride({ secs: 30 })) }), broken = M.html({ n: 5, drift: { v: 1, state: 'broken', secs: 200 } });
  check('report: short recording → one line with the length and the 2:00 requirement, no table', short.includes('記錄長度 0:30，不足 2:00') && !short.includes('<table') && cnt(short, /<h3>/g) === 1, short);
  check('report: interrupted timeline → says so, no table, no numbers', broken.includes('時間軸中斷') && !broken.includes('<table') && !/\d°/.test(broken), broken);

  const en = M.html(FULL(), 'en'), ja = M.html(FULL(), 'ja'), enBad = M.html({ n: 1, front: { view: 'front', lat: { px: { n: 3 } } }, drift: { state: 'short', secs: 45 } }, 'en');
  check('report (English): fully localized, no CJK left',
    !CJK.test(en) && !CJK.test(enBad) && en.includes('Image pixels (uncalibrated)') && en.includes('<th class="num">Left − right</th>') && en.includes('101 frames') && en.includes('42 strokes') && en.includes('30.0° to 30.0°')
    && en.includes('Change (late − early): +5.0°') && en.includes('not a symmetry score') && en.includes('is not a diagnosis of fatigue') && en.includes('Recording length 3:20') && enBad.includes('Not enough data') && enBad.includes('3 frames (needs ≥20)') && enBad.includes('0:45'), en);
  check('report (Japanese): localized', ja.includes('画像ピクセル（未校正）') && ja.includes('ペアのフレーム数') && ja.includes('中央値') && ja.includes('変化（後半 − 前半）：+5.0°') && ja.includes('42 回転') && ja.includes('対称性のスコアや診断ではなく') && !ja.includes('資料不足'), ja);
  const miss = Object.keys(M.STR).filter(k => !(Array.isArray(M.STR[k]) && M.STR[k].length === 3 && M.STR[k].every(s => typeof s === 'string' && s.trim())));
  check('i18n: every string of the module has zh, en and ja', Object.keys(M.STR).length >= 30 && miss.length === 0, miss);
  check('i18n: no ratio, score or diagnosis wording sneaks in as a claim', !/%/.test(J(M.STR)) && !/asymmetry index|symmetry index|imbalance/i.test(J(M.STR)));
}

// ---------------------------------------------------------------- index.html hooks
function fn(name) {
  const i = html.indexOf('\nfunction ' + name + '(');
  if (i < 0) throw new Error('function not found: ' + name);
  let j = html.indexOf('{', i), d = 0;
  for (; j < html.length; j++) { if (html[j] === '{') d++; else if (html[j] === '}' && --d === 0) break; }
  return html.slice(i + 1, j + 1);
}
function line(name) {
  const m = html.match(new RegExp('^const ' + name + '=.*$', 'm'));
  if (!m) throw new Error('const not found: ' + name);
  return m[0];
}
{
  const tag = html.indexOf('<script src="measure.js'), main = html.indexOf('\nconst LANG=');
  check('index.html: measure.js is loaded as a plain script before the main script', tag > 0 && main > tag);
  const uses = cnt(html.replace(/\/\/[^\n]*/g, ""), /FitMeasure\./g), guarded = cnt(html, /typeof FitMeasure!=='undefined'\)(?:h\+=)?FitMeasure\./g);
  check('index.html: every hook is guarded with typeof (extracted functions still run without the module)', uses === 6 && guarded === uses, [uses, guarded]);
  check('index.html: hooks sit in feed, finish, camStep, stopRec and renderReport',
    /FitMeasure\.driftBreak\(T\)/.test(fn('feed')) && /if\(rec&&typeof FitMeasure!=='undefined'\)FitMeasure\.driftAdd\(T,now,cy,srcKind\)/.test(fn('finish')) && /FitMeasure\.kneeAdd\(F,f\.P,W,H,C\.n\)/.test(fn('camStep'))
    && /FitMeasure\.commit\(s,\{front:CAMS\[2\]\.F,cam3:CAMS\[3\]\.F,T\}\)/.test(fn('stopRec')) && /h\+=FitMeasure\.html\(a,LANG\)/.test(fn('renderReport')));
  check('index.html: existing report order is unchanged (front blocks, posture, aero), the new section follows',
    /h\+=frontReport\(a\);\s*h\+=postureHtml\(a\);\s*h\+=aeroHtml\(\);\s*if\(typeof FitMeasure!=='undefined'\)h\+=FitMeasure\.html\(a,LANG\);/.test(fn('renderReport')));
  check('index.html: legacy logic may check paired record version to suppress duplicate rows, never read results',
    [fn('recommend'), fn('summarize'), fn('summarizeFront'), fn('frontRecs'), fn('frBlock'), fn('postureHtml'), fn('frSafe')].every(s => {
      const code = s.replace(/\/\/[^\n]*/g, '');
      const allowed = /^function (frontRecs|frBlock)\(/.test(code) ? code.replaceAll('raw.lat&&raw.lat.v===1', 'paired') : code;
      return !/FitMeasure|\.lat\b|\.drift\b|\.kx\b/.test(allowed);
    }));

  // the real feed() / finish() from index.html with the module attached: 150 s at 1 rev/s, torso 30° → 36° at 75 s
  const SSRC = [line('r0'), line('r1'), line('median'), line('sd'), line('pStat'), line('KFRONT'), line('EVK'), line('MKMIN'), line('hitAll'), fn('finish'), fn('summarize'), line('trail'), line('newCycle'), fn('feed')].join('\n');
  const run = (withModule, jump) => vm.runInNewContext(SSRC + `
    T={cx:null,cy:null,n:0,prevDx:null,lastB:0,cur:null,cycles:[],t0:0,lock:null,lastT:null,tA:null,tB:null,rej:{time:0,span:0,occl:0}};
    for(let i=0;i<=150*60;i++){
      const e=i*1000/60,t=JUMP!=null&&e>=JUMP?e+5000:e,th=2*Math.PI*t/1000,ball={x:500+85*Math.cos(th),y:600+85*Math.sin(th)};
      const pts={ball,kn:{x:520,y:450},sh:{x:300,y:300,v:1},hip:{x:500,y:400,v:1}};
      feed({side:'L',dir:1,q:1,knee:110+40*Math.cos(th-1),hip:60+20*Math.cos(th),torso:e<75000?30:36,shoulder:85,elbow:155,ankle:90+10*Math.sin(th),thigh:200,shank:200,ua:140,fa:120,trunk:260,pts},t);
    }
    ({T,s:summarize(T.cycles)})`,
    { performance, tr: x => x, today: () => '', stamp: () => '', recSrc: 't', rec: true, SNAPK: [], cv: { width: 1000 }, S: { bike: { U: 170 } }, T: null, grab() {}, srcKind: 'file', JUMP: jump == null ? null : jump, ...(withModule ? { FitMeasure: M } : {}) });
  const r = run(true), d = ds(r.T);
  check('end to end: drift from the real tracker covers the whole recording while the rolling list stays at 60',
    r.T.cycles.length === 60 && d.state === 'ok' && d.cycles > 100 && d.side === 'L' && d.secs === 150 && d.early.med === 30 && d.late.med === 36 && d.d === 6 && d.early.n >= 20 && d.late.n >= 20 && d.late.from === 120, d);
  const plain = run(false);
  check('end to end: without the module the tracker runs unchanged', plain.T.drift === undefined && J(plain.s.posture) === J(r.s.posture) && plain.s.n === r.s.n && plain.s.torso === r.s.torso);
  check('end to end: a timestamp jump (seek) during the recording invalidates the comparison', ds(run(true, 60000).T).state === 'broken');
}

console.log(fail ? '\n' + fail + ' failed' : '\nall passed');
process.exit(fail ? 1 : 0);
