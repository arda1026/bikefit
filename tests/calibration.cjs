// v1.40 single-plane camera calibration (calibration.js): homography solve, Brown–Conrady inverse, quad validation,
// centre-point residual gate, trusted region, per-slot tokens / invalidation / recording lock.
// Run: node tests/calibration.cjs   (no dependencies; exits non-zero on failure)
// Synthetic pinhole cameras look at a 600 × 400 mm rectangle; "clicks" are the exact projections unless a test perturbs them.
const path = require('node:path');
const FitCal = require(path.join(__dirname, '..', 'calibration.js'));
const C = FitCal.core;

let fail = 0;
function check(name, cond, info) {
  console.log((cond ? 'ok   ' : 'FAIL ') + name + (cond ? '' : '  →  ' + JSON.stringify(info)));
  if (!cond) fail++;
}
const W = 1280, H = 720, RW = 600, RH = 400, rad = d => d * Math.PI / 180;
const mm3 = (A, B) => A.map(r => [0, 1, 2].map(j => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]));
const Rx = a => [[1, 0, 0], [0, Math.cos(a), -Math.sin(a)], [0, Math.sin(a), Math.cos(a)]];
const Ry = a => [[Math.cos(a), 0, Math.sin(a)], [0, 1, 0], [-Math.sin(a), 0, Math.cos(a)]];
const Rz = a => [[Math.cos(a), -Math.sin(a), 0], [Math.sin(a), Math.cos(a), 0], [0, 0, 1]];
// plane point (X, Y) mm, origin at the rectangle's top-left, x right, y down → pixel. The rectangle's centre sits at t.
function mkCam(o) {
  const R = mm3(Rz(rad(o.roll)), mm3(Rx(rad(o.pitch)), Ry(rad(o.yaw)))), K = o.K, t = o.t;
  const ideal = (X, Y) => {
    const a = [X - RW / 2, Y - RH / 2, 0], c = R.map((r, i) => r[0] * a[0] + r[1] * a[1] + r[2] * a[2] + t[i]);
    return { x: K.fx * c[0] / c[2] + K.cx, y: K.fy * c[1] / c[2] + K.cy };
  };
  return { ideal, raw: (X, Y) => (o.dist ? C.distort(ideal(X, Y), K) : ideal(X, Y)) };
}
const clicks = cam => ({ W, H, w: RW, h: RH, pts: [cam.raw(0, 0), cam.raw(RW, 0), cam.raw(RW, RH), cam.raw(0, RH)], center: cam.raw(RW / 2, RH / 2) });
const range = (a, b, n) => Array.from({ length: n }, (_, i) => a + (b - a) * i / (n - 1));
// worst mm error of mapper(px) against the truth over a grid of plane points; nulls are counted separately
function gridErr(mapper, cam, xs, ys) {
  let worst = 0, nulls = 0;
  for (const X of xs) for (const Y of ys) { const m = mapper(cam.raw(X, Y)); if (!m) nulls++; else worst = Math.max(worst, Math.hypot(m.x - X, m.y - Y)); }
  return { worst, nulls };
}
const K0 = { fx: 1000, fy: 1000, cx: 640, cy: 360, k1: 0, k2: 0, p1: 0, p2: 0, k3: 0 };
const camA = mkCam({ yaw: 25, pitch: -8, roll: 4, t: [0, 0, 3000], K: K0 });
const camB = mkCam({ yaw: -20, pitch: 6, roll: -3, t: [0, 0, 2500], K: K0 });
const dstRect = [{ x: 0, y: 0 }, { x: RW, y: 0 }, { x: RW, y: RH }, { x: 0, y: RH }];

// ---------------------------------------------------------------- solveH / applyH
{
  const H0 = [1.2, 0.1, 30, -0.05, 0.9, -12, 2e-4, -1e-4, 1];
  const src = [{ x: 100, y: 80 }, { x: 900, y: 120 }, { x: 880, y: 600 }, { x: 140, y: 560 }], dst = src.map(p => C.applyH(H0, p));
  const M = C.solveH(src, dst);
  check('solveH: solves a general projective map', !!M, M);
  if (M) {
    const scaleErr = Math.max(...M.map((v, i) => Math.abs(v / M[8] - H0[i])));
    check('solveH: recovers the matrix up to scale', scaleErr < 1e-8, scaleErr);
    let s = 12345, worst = 0;
    const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
    for (let i = 0; i < 200; i++) { const p = { x: rnd() * 1000, y: rnd() * 700 }, a = C.applyH(M, p), b = C.applyH(H0, p); worst = Math.max(worst, Math.hypot(a.x - b.x, a.y - b.y)); }
    check('solveH: 200 random points agree with the true map', worst < 1e-7, worst);
    check('solveH: the map is genuinely projective (not affine)', Math.abs(M[6] / M[8]) > 1e-5 && Math.abs(M[7] / M[8]) > 1e-5, [M[6], M[7], M[8]]);
  }
  check('solveH: three collinear source points → null', C.solveH([{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }, { x: 0, y: 1 }], dstRect) === null);
  check('solveH: coincident source points → null', C.solveH([{ x: 5, y: 5 }, { x: 5, y: 5 }, { x: 5, y: 5 }, { x: 5, y: 5 }], dstRect) === null);
  check('solveH: wrong point count → null', C.solveH(src.slice(0, 3), dstRect.slice(0, 3)) === null);
  check('applyH: a point on the horizon (w = 0) → null', C.applyH([1, 0, 0, 0, 1, 0, 1, 0, -1], { x: 1, y: 0 }) === null);
}

// ---------------------------------------------------------------- perspective camera, exact clicks
{
  const r = C.compute(clicks(camA));
  check('compute: perspective view of the rectangle is accepted', r.ok === true, r);
  if (r.ok) {
    check('compute: exact clicks give a ~0 centre residual', r.cal.resid < 1e-6 && r.cal.residPx < 1e-6, [r.cal.resid, r.cal.residPx]);
    const g = gridErr(p => C.mapCal(r.cal, p), camA, range(-0.49 * RW, 1.49 * RW, 9), range(-0.49 * RH, 1.49 * RH, 7));
    check('mapCal: whole trusted region maps to true mm (< 1e-6 mm)', g.nulls === 0 && g.worst < 1e-6, g);
    // teeth: the pixel midpoint of the TL–BR diagonal is NOT the rectangle's centre under perspective (≈ 12 mm off here)
    const a = camA.raw(0, 0), b = camA.raw(RW, RH), mid = C.mapCal(r.cal, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
    const off = Math.hypot(mid.x - RW / 2, mid.y - RH / 2);
    check('mapCal: perspective foreshortening is modelled (pixel midpoint ≠ plane midpoint)', off > 5 && off < 40, off);
    check('mapCal: just inside the trusted region → value', !!C.mapCal(r.cal, camA.raw(1.45 * RW, RH / 2)) && !!C.mapCal(r.cal, camA.raw(RW / 2, -0.45 * RH)));
    check('mapCal: beyond rectangle + 50% → null (all four sides)',
      C.mapCal(r.cal, camA.raw(1.55 * RW, RH / 2)) === null && C.mapCal(r.cal, camA.raw(-0.55 * RW, RH / 2)) === null &&
      C.mapCal(r.cal, camA.raw(RW / 2, 1.55 * RH)) === null && C.mapCal(r.cal, camA.raw(RW / 2, -0.55 * RH)) === null);
    check('mapCal: outside the frame / non-finite / missing → null',
      C.mapCal(r.cal, { x: -1, y: 300 }) === null && C.mapCal(r.cal, { x: W + 1, y: 300 }) === null && C.mapCal(r.cal, { x: 600, y: H + 0.5 }) === null &&
      C.mapCal(r.cal, { x: NaN, y: 300 }) === null && C.mapCal(r.cal, { x: 600 }) === null && C.mapCal(r.cal, null) === null);
  }
}

// ---------------------------------------------------------------- centre verification point
{
  const lim = C.residualLimit(RW, RH);
  check('residualLimit: 1% of the diagonal, floor 2 mm', Math.abs(lim - 0.01 * Math.hypot(RW, RH)) < 1e-12 && C.residualLimit(100, 100) === 2, lim);
  const near = clicks(camA); near.center = { x: near.center.x + 1, y: near.center.y };
  const r1 = C.compute(near);
  check('centre check: a 1 px click error passes and is reported in mm and px',
    r1.ok && r1.cal.resid > 1 && r1.cal.resid < lim && Math.abs(r1.cal.residPx - 1) < 1e-6, r1.ok ? [r1.cal.resid, r1.cal.residPx] : r1);
  const far = clicks(camA); far.center = { x: far.center.x + 12, y: far.center.y };
  const r2 = C.compute(far);
  check('centre check: a 12 px error is rejected as excessive residual',
    r2.ok === false && r2.err === 'resid' && r2.resid > 20 && r2.resid < 60 && Math.abs(r2.residPx - 12) < 1e-6 && r2.limit === lim, r2);
  // a misplaced corner (60 px across its diagonal; the quad stays convex and ordered) moves the diagonals' crossing
  // away from the true centre. Note: an error exactly along the corner's own diagonal would NOT be seen by this check.
  const bent = clicks(camA); bent.pts = bent.pts.slice(); bent.pts[2] = { x: bent.pts[2].x + 60, y: bent.pts[2].y - 60 };
  const r3 = C.compute(bent);
  check('centre check: a misplaced corner is caught by the centre point', C.checkQuad(bent.pts, W, H) === null && r3.ok === false && r3.err === 'resid' && r3.resid > 30, r3);
}

// ---------------------------------------------------------------- order / convexity / degeneracy
{
  const p = clicks(camA).pts, [TL, TR, BR, BL] = p;
  check('checkQuad: TL TR BR BL accepted', C.checkQuad(p, W, H) === null, C.checkQuad(p, W, H));
  check('checkQuad: started at the wrong corner → order', C.checkQuad([TR, BR, BL, TL], W, H) === 'order' && C.checkQuad([BL, TL, TR, BR], W, H) === 'order' && C.checkQuad([BR, BL, TL, TR], W, H) === 'order');
  check('checkQuad: anticlockwise → order', C.checkQuad([TL, BL, BR, TR], W, H) === 'order');
  check('checkQuad: crossed (bow-tie) → order', C.checkQuad([TL, TR, BL, BR], W, H) === 'order' && C.checkQuad([TL, BR, TR, BL], W, H) === 'order');
  check('checkQuad: reflex corner → convex', C.checkQuad([{ x: 100, y: 100 }, { x: 600, y: 100 }, { x: 250, y: 250 }, { x: 100, y: 600 }], W, H) === 'convex');
  check('checkQuad: three corners in line → degen', C.checkQuad([{ x: 100, y: 100 }, { x: 300, y: 100 }, { x: 500, y: 100 }, { x: 300, y: 400 }], W, H) === 'degen');
  check('checkQuad: duplicate corner → degen', C.checkQuad([TL, TL, BR, BL], W, H) === 'degen');
  check('checkQuad: tiny rectangle → degen', C.checkQuad([{ x: 600, y: 300 }, { x: 620, y: 300 }, { x: 620, y: 320 }, { x: 600, y: 320 }], W, H) === 'degen');
  check('checkQuad: sliver parallelogram (5° corners) → degen', C.checkQuad([{ x: 100, y: 300 }, { x: 700, y: 300 }, { x: 1100, y: 335 }, { x: 500, y: 335 }], W, H) === 'degen');
  check('checkQuad: a wide flat but true rectangle is still fine', C.checkQuad([{ x: 100, y: 300 }, { x: 1100, y: 300 }, { x: 1100, y: 330 }, { x: 100, y: 330 }], W, H) === null);
  const bad = (mut, err, name) => { const o = clicks(camA); mut(o); const r = C.compute(o); check('compute: ' + name + ' → ' + err, r.ok === false && r.err === err, r); };
  bad(o => { o.pts = [o.pts[1], o.pts[2], o.pts[3], o.pts[0]]; }, 'order', 'rotated click order');
  bad(o => { o.pts = [o.pts[0], o.pts[1], o.pts[3], o.pts[2]]; }, 'order', 'crossed click order');
  bad(o => { o.pts = [o.pts[0], o.pts[1], { x: (o.pts[0].x + o.pts[1].x) / 2, y: (o.pts[0].y + o.pts[1].y) / 2 + 8 }, o.pts[3]]; }, 'degen', 'nearly collinear corner');
  bad(o => { o.w = 0; }, 'dims', 'zero width');
  bad(o => { o.h = NaN; }, 'dims', 'missing height');
  bad(o => { o.w = 6000; }, 'dims', 'absurd width');
  bad(o => { o.center = null; }, 'pts', 'no centre point');
  bad(o => { o.pts = o.pts.slice(0, 3); }, 'pts', 'three corners');
  bad(o => { o.pts = o.pts.slice(); o.pts[0] = { x: -5, y: 10 }; }, 'pts', 'corner outside the frame');
  bad(o => { o.W = 0; }, 'frame', 'no frame size');
}

// ---------------------------------------------------------------- intrinsics + Brown–Conrady inverse
const KD = { fx: 1000, fy: 1000, cx: 640, cy: 360, k1: -0.25, k2: 0.08, p1: 0.001, p2: -0.0007, k3: -0.01 };
{
  let worst = 0, nulls = 0, moved = 0;
  for (const x of range(0, W, 17)) for (const y of range(0, H, 11)) {
    const raw = C.distort({ x, y }, KD), u = C.undistort(raw, KD);
    moved = Math.max(moved, Math.hypot(raw.x - x, raw.y - y));
    if (!u) nulls++; else worst = Math.max(worst, Math.hypot(u.x - x, u.y - y));
  }
  check('undistort: inverts the forward model over the whole frame (< 1e-6 px)', nulls === 0 && worst < 1e-6, { worst, nulls });
  check('undistort: the test distortion is substantial (> 20 px at the corners)', moved > 20, moved);
  const z = C.undistort({ x: 640, y: 360 }, KD);
  check('undistort: principal point is a fixed point', !!z && Math.hypot(z.x - 640, z.y - 360) < 1e-9, z);
  const u0 = C.undistort({ x: 123.4, y: 567.8 }, K0);
  check('undistort: zero coefficients are the identity', !!u0 && Math.hypot(u0.x - 123.4, u0.y - 567.8) < 1e-9, u0);

  const KX = { fx: 1000, fy: 1000, cx: 640, cy: 360, k1: -2, k2: 0, p1: 0, p2: 0, k3: 0 }; // image of the model ends at r ≈ 0.27
  check('undistort: pixel with no pre-image under the model → null (no convergence)', C.undistort({ x: 1140, y: 360 }, KX) === null);
  const c = C.undistort({ x: 690, y: 360 }, KX), back = c && C.distort(c, KX);
  check('undistort: the same model still converges near the centre', !!c && Math.hypot(back.x - 690, back.y - 360) < 1e-6, c);

  check('normK: blank coefficients are 0, values are numbers', (k => !!k && k.k1 === 0 && k.k3 === 0 && k.fx === 1000)(C.normK({ fx: '1000', fy: 1000, cx: 640, cy: 360, k1: '' }, W, H)));
  check('normK: focal length that cannot be pixels → null', C.normK({ fx: 4.2, fy: 4.2, cx: 640, cy: 360 }, W, H) === null);
  check('normK: principal point outside the frame → null', C.normK({ fx: 1000, fy: 1000, cx: 2000, cy: 360 }, W, H) === null);
  check('normK: missing fy / blank cx / non-numeric k1 → null',
    C.normK({ fx: 1000, cx: 640, cy: 360 }, W, H) === null && C.normK({ fx: 1000, fy: 1000, cx: '', cy: 360 }, W, H) === null && C.normK({ fx: 1000, fy: 1000, cx: 640, cy: 360, k1: 'abc' }, W, H) === null);

  // distorted camera, rectangle away from the image centre
  const camD = mkCam({ yaw: 15, pitch: 5, roll: 2, t: [1080, 600, 3000], K: KD, dist: true });
  const xs = range(-0.25 * RW, 1.25 * RW, 7), ys = range(-0.25 * RH, 1.25 * RH, 7);
  const withK = C.compute(Object.assign(clicks(camD), { K: KD }));
  check('compute: distorted camera + its coefficients is accepted with ~0 residual', withK.ok && withK.cal.resid < 1e-6, withK.ok ? withK.cal.resid : withK);
  if (withK.ok) {
    const g = gridErr(p => C.mapCal(withK.cal, p), camD, xs, ys);
    check('mapCal: distortion-corrected mapping is exact (< 1e-5 mm)', g.nulls === 0 && g.worst < 1e-5, g);
  }
  const M = C.solveH(clicks(camD).pts, dstRect);
  const g0 = gridErr(p => C.applyH(M, p), camD, xs, ys), cm = C.applyH(M, camD.raw(RW / 2, RH / 2));
  check('teeth: the same clicks without coefficients are measurably wrong (> 0.5 mm)', g0.worst > 0.5, g0);
  check('teeth: uncorrected distortion shows up in the centre residual (> 0.5 mm)', Math.hypot(cm.x - RW / 2, cm.y - RH / 2) > 0.5, cm);

  const o = { W, H, w: RW, h: RH, pts: [{ x: 140, y: 100 }, { x: 1140, y: 100 }, { x: 1140, y: 620 }, { x: 140, y: 620 }], center: { x: 640, y: 360 } };
  check('compute: clicks the model cannot invert → undist', (r => r.ok === false && r.err === 'undist')(C.compute(Object.assign({}, o, { K: KX }))));
  check('compute: invalid intrinsics → intr', (r => r.ok === false && r.err === 'intr')(C.compute(Object.assign({}, o, { K: { fx: 4.2, fy: 4.2, cx: 640, cy: 360 } }))));
  check('compute: without K the same clicks are a plain fronto-parallel rectangle', (r => r.ok === true && r.cal.K === null)(C.compute(o)));
}

// ---------------------------------------------------------------- slots, tokens, invalidation, recording lock
{
  const ev = [];
  FitCal.on(d => ev.push(d));
  const pA = camA.raw(200, 150), pB = camB.raw(200, 150);
  check('state: nothing calibrated → token null, map null, info null', FitCal.token(1) === null && FitCal.token(2) === null && FitCal.token(3) === null && FitCal.map(2, pA, W, H) === null && FitCal.info(2) === null);
  check('state: unknown slot is refused', FitCal.calibrate(4, clicks(camA)).err === 'slot' && FitCal.calibrate(0, clicks(camA)).err === 'slot' && FitCal.map(0, pA, W, H) === null && FitCal.token(7) === null);

  const a = FitCal.calibrate(2, clicks(camA));
  check('calibrate(2): ok with a token', a.ok === true && typeof a.token === 'string' && a.token.length > 4, a);
  check('token(2): stable across calls', FitCal.token(2) === a.token && FitCal.token(2) === a.token);
  check('event: calibrate emitted {n:2, token}', ev.length === 1 && ev[0].n === 2 && ev[0].token === a.token, ev);
  const g2 = gridErr(p => FitCal.map(2, p, W, H), camA, range(-0.49 * RW, 1.49 * RW, 5), range(-0.49 * RH, 1.49 * RH, 5));
  check('map(2): true mm over the trusted region', g2.nulls === 0 && g2.worst < 1e-6, g2);
  check('map(2): beyond the trusted region → null', FitCal.map(2, camA.raw(1.6 * RW, RH / 2), W, H) === null);
  check('map(2): other frame size → null (no rescaling)', FitCal.map(2, pA, 1920, 1080) === null && FitCal.map(2, pA, H, W) === null && FitCal.map(2, pA) === null);
  check('info(2): reports frame, rectangle and residual', (i => !!i && i.token === a.token && i.W === W && i.H === H && i.w === RW && i.h === RH && i.resid < 1e-6 && i.intrinsics === false)(FitCal.info(2)), FitCal.info(2));
  check('never mixed: slot 2\'s calibration does not answer for slots 1 / 3', FitCal.map(3, pA, W, H) === null && FitCal.map(1, pA, W, H) === null && FitCal.token(3) === null && FitCal.token(1) === null);

  const b = FitCal.calibrate(3, clicks(camB));
  check('calibrate(3): its own, different token', b.ok === true && b.token !== a.token && FitCal.token(3) === b.token && FitCal.token(2) === a.token, b);
  const m2 = FitCal.map(2, pA, W, H), m3 = FitCal.map(3, pB, W, H), x3 = FitCal.map(3, pA, W, H);
  check('never mixed: each slot maps with its own camera', !!m2 && !!m3 && Math.hypot(m2.x - 200, m2.y - 150) < 1e-6 && Math.hypot(m3.x - 200, m3.y - 150) < 1e-6, [m2, m3]);
  check('never mixed: camera A\'s pixel through camera B\'s calibration is a different place', !x3 || Math.hypot(x3.x - 200, x3.y - 150) > 5, x3);

  const a2 = FitCal.calibrate(2, clicks(camA));
  check('recalibrating gives a new token', a2.ok && a2.token !== a.token && FitCal.token(2) === a2.token, a2);
  const before = FitCal.token(2), rej = FitCal.calibrate(2, Object.assign(clicks(camA), { center: { x: 10, y: 10 } }));
  check('a rejected calibration leaves the existing one untouched', rej.ok === false && rej.err === 'resid' && FitCal.token(2) === before, rej);

  check('reset(2): clears slot 2 only', FitCal.reset(2) === true && FitCal.token(2) === null && FitCal.map(2, pA, W, H) === null && FitCal.token(3) === b.token);
  check('event: reset emitted {n:2, token:null}', (e => e.n === 2 && e.token === null && e.reason === 'reset')(ev[ev.length - 1]), ev[ev.length - 1]);

  // source signature: device / stream / resolution / file change
  const sig = { 1: 'file:blob-1:1280x720', 2: 'cam:1:trackA:devA::1280x720', 3: 'cam:2:trackB:devB::1280x720' };
  FitCal._setSig(n => sig[n]);
  check('source: slot 3 calibrated under the old source is dropped when the signature differs', FitCal.token(3) === null && FitCal.map(3, pB, W, H) === null);
  const s2 = FitCal.calibrate(2, clicks(camA)), s3 = FitCal.calibrate(3, clicks(camB));
  check('source: calibrations bind to the current source', s2.ok && s3.ok && FitCal.token(2) === s2.token && FitCal.token(3) === s3.token);
  sig[2] = 'cam:3:trackC:devC::1280x720';
  check('source: device / stream change invalidates that slot only', FitCal.map(2, pA, W, H) === null && FitCal.token(2) === null && FitCal.token(3) === s3.token);
  sig[2] = 'cam:1:trackA:devA::1280x720';
  check('source: returning to the old source does not resurrect it', FitCal.token(2) === null && FitCal.map(2, pA, W, H) === null);
  sig[3] = 'cam:2:trackB:devB::1920x1080';
  check('source: resolution change invalidates', FitCal.token(3) === null && FitCal.info(3) === null);
  sig[3] = null;
  check('source: no source → calibrate refused', FitCal.calibrate(3, clicks(camB)).err === 'nosrc' && FitCal.token(3) === null);
  check('source: snapshot taken from a different source is refused', FitCal.calibrate(2, Object.assign(clicks(camA), { sig: 'cam:9:other' })).err === 'changed' && FitCal.token(2) === null);
  const s1 = FitCal.calibrate(1, Object.assign(clicks(camA), { sig: sig[1] }));
  check('source: side slot (file) calibrates against its own signature', s1.ok && FitCal.token(1) === s1.token && FitCal.token(2) === null && FitCal.token(3) === null, s1);
  sig[1] = 'file:blob-2:1280x720';
  check('source: loading another file invalidates the side slot', FitCal.token(1) === null);

  // recording lock
  sig[2] = 'cam:1:trackA:devA::1280x720';
  const r2 = FitCal.calibrate(2, clicks(camA));
  let recording = true;
  globalThis.fitIsRecording = () => recording;
  check('recording: calibrate refused', FitCal.calibrate(3, clicks(camB)).err === 'rec' && FitCal.calibrate(2, clicks(camB)).err === 'rec' && FitCal.token(2) === r2.token);
  check('recording: reset refused, calibration kept and still mapping', FitCal.reset(2) === false && FitCal.token(2) === r2.token && !!FitCal.map(2, pA, W, H));
  sig[2] = 'cam:4:trackD:devD::1280x720';
  check('recording: a source change still invalidates (never map a different camera)', FitCal.token(2) === null && FitCal.map(2, pA, W, H) === null);
  recording = false;
  check('recording stopped: edits allowed again', FitCal.calibrate(2, clicks(camA)).ok === true && FitCal.reset(2) === true);
  delete globalThis.fitIsRecording;

  // explicit invalidation hook for the integrator
  FitCal._setSig(null);
  const i2 = FitCal.calibrate(2, clicks(camA));
  check('invalidate(n): drops the calibration and reports whether it did', i2.ok && FitCal.invalidate(2, 'manual') === true && FitCal.token(2) === null && FitCal.invalidate(2) === false && FitCal.invalidate(9) === false);
  const toks = ev.filter(e => e.token).map(e => e.token);
  check('tokens: every applied calibration got a distinct token', toks.length >= 8 && new Set(toks).size === toks.length, toks);
}

console.log(fail ? '\n' + fail + ' FAILED' : '\nall ok');
process.exit(fail ? 1 : 0);
