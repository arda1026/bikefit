/* calibration.js — v1.40 single-plane camera calibration (window.FitCal / require('./calibration.js')).
 *
 * What it is: per camera slot (1 = side #vid, 2 = #vid2, 3 = #vid3) the user marks a reference rectangle of known
 * size on a snapshot of the raw frame; a projective homography then maps raw pixels to millimetres IN THAT ONE PLANE.
 * It is not a 3D reconstruction and cameras are never combined: every slot has its own calibration, token and source
 * signature. Calibrations live in memory only and die when the slot's device / stream / resolution / file changes.
 *
 * Public interface
 *   FitCal.map(n, pt, W, H)  -> {x, y} in mm (origin = rectangle's top-left corner, x right, y down) or null when the
 *                               slot has no live calibration, W×H is not the calibrated frame size, the pixel is outside
 *                               the frame, or the result is outside the trusted region (rectangle grown by EXTRAP per side)
 *   FitCal.token(n)          -> string that is unique per applied calibration and stable while it is valid, else null
 *   FitCal.info(n)           -> {token, W, H, w, h, resid, residPx, limit, intrinsics} or null
 *   FitCal.on(fn)            -> fn({n, token, reason}) on every calibrate / invalidate (also window event 'fitcalchange')
 *   FitCal.invalidate(n, reason), FitCal.reset(n), FitCal.calibrate(n, {W, H, w, h, pts:[TL,TR,BR,BL], center, K})
 *   FitCal.core              -> the pure numerics (tests)
 * No dependencies, no network, nothing persisted.
 */
(function (root) {
'use strict';
var EXTRAP = 0.5;                 // trusted region = rectangle grown by this fraction of its size on every side
var MIN_MM = 20, MAX_MM = 5000;   // accepted reference rectangle side lengths
var fin = Number.isFinite;

/* ------------------------------------------------------------------ numerics */
function solveLin(A, b) { // Gaussian elimination with partial pivoting; null when singular
  var n = b.length, i, j, k, p, t, f, M = A.map(function (r, q) { return r.concat(b[q]); });
  for (i = 0; i < n; i++) {
    p = i;
    for (k = i + 1; k < n; k++) if (Math.abs(M[k][i]) > Math.abs(M[p][i])) p = k;
    if (!(Math.abs(M[p][i]) > 1e-12)) return null;
    t = M[i]; M[i] = M[p]; M[p] = t;
    for (k = i + 1; k < n; k++) { f = M[k][i] / M[i][i]; if (f) for (j = i; j <= n; j++) M[k][j] -= f * M[i][j]; }
  }
  var x = new Array(n);
  for (i = n - 1; i >= 0; i--) { t = M[i][n]; for (j = i + 1; j < n; j++) t -= M[i][j] * x[j]; x[i] = t / M[i][i]; }
  return x;
}
function mul3(a, b) { // row-major 3×3
  var r = new Array(9), i, j;
  for (i = 0; i < 3; i++) for (j = 0; j < 3; j++) r[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j];
  return r;
}
function hartley(pts) { // centroid to origin, mean distance to √2
  var n = pts.length, cx = 0, cy = 0, d = 0, i;
  for (i = 0; i < n; i++) { cx += pts[i].x; cy += pts[i].y; }
  cx /= n; cy /= n;
  for (i = 0; i < n; i++) d += Math.hypot(pts[i].x - cx, pts[i].y - cy);
  d /= n;
  if (!(d > 1e-9)) return null;
  var s = Math.SQRT2 / d;
  return { s: s, cx: cx, cy: cy, p: pts.map(function (p) { return { x: (p.x - cx) * s, y: (p.y - cy) * s }; }) };
}
// exact 4-point projective homography src -> dst (row-major 3×3), scaled so that w ≈ 1 and w > 0 over the source quad
function solveH(src, dst) {
  if (!src || !dst || src.length !== 4 || dst.length !== 4) return null;
  var a = hartley(src), b = hartley(dst), A = [], rhs = [], i, x, y, X, Y;
  if (!a || !b) return null;
  for (i = 0; i < 4; i++) {
    x = a.p[i].x; y = a.p[i].y; X = b.p[i].x; Y = b.p[i].y;
    A.push([x, y, 1, 0, 0, 0, -x * X, -y * X]); rhs.push(X);
    A.push([0, 0, 0, x, y, 1, -x * Y, -y * Y]); rhs.push(Y);
  }
  var h = solveLin(A, rhs);
  if (!h) return null;
  var M = mul3(mul3([1 / b.s, 0, b.cx, 0, 1 / b.s, b.cy, 0, 0, 1], h.concat(1)), [a.s, 0, -a.s * a.cx, 0, a.s, -a.s * a.cy, 0, 0, 1]);
  var ws = src.map(function (p) { return M[6] * p.x + M[7] * p.y + M[8]; }), m = (ws[0] + ws[1] + ws[2] + ws[3]) / 4;
  if (!fin(m) || !m) return null;
  for (i = 0; i < 4; i++) if (!(ws[i] / m > 1e-6)) return null; // a corner on or behind the horizon
  M = M.map(function (v) { return v / m; });
  return M.every(fin) ? M : null;
}
function applyH(M, p) {
  var w = M[6] * p.x + M[7] * p.y + M[8];
  if (!(w > 1e-9)) return null; // on / beyond the plane's horizon
  var x = (M[0] * p.x + M[1] * p.y + M[2]) / w, y = (M[3] * p.x + M[4] * p.y + M[5]) / w;
  return fin(x) && fin(y) ? { x: x, y: y } : null;
}

/* Brown–Conrady (OpenCV order k1 k2 p1 p2 k3). Normalised ideal -> normalised distorted. */
function distortN(x, y, K) {
  var r2 = x * x + y * y, rad = 1 + r2 * (K.k1 + r2 * (K.k2 + r2 * K.k3));
  return { x: x * rad + 2 * K.p1 * x * y + K.p2 * (r2 + 2 * x * x), y: y * rad + K.p1 * (r2 + 2 * y * y) + 2 * K.p2 * x * y };
}
function distort(p, K) { // ideal pixel -> raw pixel (forward model; used by tests and the convergence check)
  var d = distortN((p.x - K.cx) / K.fx, (p.y - K.cy) / K.fy, K);
  return { x: d.x * K.fx + K.cx, y: d.y * K.fy + K.cy };
}
// raw pixel -> ideal pixel by fixed-point inversion. null unless the forward model reproduces the input to 1e-6 px
// and the solution lies on the monotonic (non-folded) branch of the radial polynomial.
function undistort(p, K) {
  var xd = (p.x - K.cx) / K.fx, yd = (p.y - K.cy) / K.fy, x = xd, y = yd, i, r2, rad, nx, ny, dl = 1;
  if (!fin(xd) || !fin(yd)) return null;
  for (i = 0; i < 200 && dl > 1e-14; i++) {
    r2 = x * x + y * y; rad = 1 + r2 * (K.k1 + r2 * (K.k2 + r2 * K.k3));
    if (!(rad > 1e-3)) return null;
    nx = (xd - 2 * K.p1 * x * y - K.p2 * (r2 + 2 * x * x)) / rad;
    ny = (yd - K.p1 * (r2 + 2 * y * y) - 2 * K.p2 * x * y) / rad;
    if (!fin(nx) || !fin(ny)) return null;
    dl = Math.abs(nx - x) + Math.abs(ny - y); x = nx; y = ny;
  }
  var f = distortN(x, y, K);
  if (!(Math.hypot((f.x - xd) * K.fx, (f.y - yd) * K.fy) < 1e-6)) return null;
  r2 = x * x + y * y;
  if (!(1 + r2 * (3 * K.k1 + r2 * (5 * K.k2 + r2 * 7 * K.k3)) > 0)) return null;
  return { x: x * K.fx + K.cx, y: y * K.fy + K.cy };
}
// intrinsics in pixels of the W×H frame; blank distortion coefficients mean 0. null when unusable.
function normK(K, W, H) {
  if (!K || typeof K !== 'object') return null;
  var o = {}, big = Math.max(W, H);
  var c = function (v) { return v == null || v === '' ? 0 : +v; };
  o.fx = +K.fx; o.fy = +K.fy; o.cx = +K.cx; o.cy = +K.cy;
  if (K.fx == null || K.fy == null || K.cx == null || K.cy == null || K.fx === '' || K.fy === '' || K.cx === '' || K.cy === '') return null;
  o.k1 = c(K.k1); o.k2 = c(K.k2); o.p1 = c(K.p1); o.p2 = c(K.p2); o.k3 = c(K.k3);
  for (var k in o) if (!fin(o[k])) return null;
  if (!(o.fx >= 0.1 * big) || !(o.fy >= 0.1 * big)) return null;      // not pixels (e.g. a focal length in mm)
  if (o.cx < 0 || o.cx > W || o.cy < 0 || o.cy > H) return null;      // principal point outside the frame
  return o;
}

// corners in image order TL, TR, BR, BL (y down). null = usable, else 'degen' | 'convex' | 'order'
function checkQuad(p, W, H) {
  var i, a, b, c, s, L = [], pos = 0, neg = 0, minS = Math.max(8, 0.02 * Math.min(W, H)), area = 0;
  for (i = 0; i < 4; i++) { a = p[i]; b = p[(i + 1) % 4]; L[i] = Math.hypot(b.x - a.x, b.y - a.y); if (!(L[i] >= minS)) return 'degen'; }
  for (i = 0; i < 4; i++) {
    a = p[i]; b = p[(i + 1) % 4]; c = p[(i + 2) % 4];
    s = ((b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x)) / (L[i] * L[(i + 1) % 4]); // sine of the turn at b
    if (!(Math.abs(s) >= 0.17)) return 'degen';                                              // three corners nearly in line
    if (s > 0) pos++; else neg++;
    area += a.x * b.y - b.x * a.y;
  }
  if (pos && neg) return pos === 2 ? 'order' : 'convex'; // 2/2 = crossed (bow-tie) click order, 3/1 = one reflex corner
  if (neg) return 'order';                               // anticlockwise on screen
  var tx = p[1].x - p[0].x, ty = p[1].y - p[0].y, lx = p[3].x - p[0].x, ly = p[3].y - p[0].y;
  if (!(tx > Math.abs(ty)) || !(ly > Math.abs(lx))) return 'order'; // top edge must run right, left edge must run down
  if (!(Math.abs(area) / 2 >= 0.003 * W * H)) return 'degen';
  return null;
}
function diagX(q) { // intersection of the diagonals q0–q2 and q1–q3
  var a = q[0], b = q[2], c = q[1], d = q[3], den = (b.x - a.x) * (d.y - c.y) - (b.y - a.y) * (d.x - c.x);
  if (!den) return null;
  var s = ((c.x - a.x) * (d.y - c.y) - (c.y - a.y) * (d.x - c.x)) / den;
  return { x: a.x + s * (b.x - a.x), y: a.y + s * (b.y - a.y) };
}
function residualLimit(w, h) { return Math.max(2, 0.01 * Math.hypot(w, h)); } // mm

// Full solve + validation. {ok:true, cal} or {ok:false, err, resid?, residPx?, limit?}
function compute(o) {
  var bad = function (err, x) { var r = x || {}; r.ok = false; r.err = err; return r; };
  if (!o) return bad('pts');
  var W = +o.W, H = +o.H, w = +o.w, h = +o.h, K = null, i, p, u = [], cu;
  if (!(W > 0) || !(H > 0) || W % 1 || H % 1) return bad('frame');
  if (!fin(w) || !fin(h) || w < MIN_MM || h < MIN_MM || w > MAX_MM || h > MAX_MM) return bad('dims');
  var raw = (o.pts || []).concat(o.center ? [o.center] : []);
  if (raw.length !== 5) return bad('pts');
  for (i = 0; i < 5; i++) { p = raw[i]; if (!p || !fin(p.x) || !fin(p.y) || p.x < 0 || p.y < 0 || p.x > W || p.y > H) return bad('pts'); }
  if (o.K != null) { K = normK(o.K, W, H); if (!K) return bad('intr'); }
  for (i = 0; i < 5; i++) { p = K ? undistort(raw[i], K) : { x: +raw[i].x, y: +raw[i].y }; if (!p) return bad('undist'); u.push(p); }
  cu = u.pop();
  var q = checkQuad(u, W, H);
  if (q) return bad(q);
  var dst = [{ x: 0, y: 0 }, { x: w, y: 0 }, { x: w, y: h }, { x: 0, y: h }], M = solveH(u, dst), m;
  if (!M) return bad('solve');
  for (i = 0; i < 4; i++) { m = applyH(M, u[i]); if (!m || !(Math.hypot(m.x - dst[i].x, m.y - dst[i].y) < 1e-6 * (w + h))) return bad('solve'); }
  // independent check: the marked centre of the physical rectangle against the mapped position (w/2, h/2)
  var cm = applyH(M, cu), dx = diagX(u), limit = residualLimit(w, h);
  if (!cm || !dx) return bad('solve');
  var resid = Math.hypot(cm.x - w / 2, cm.y - h / 2), residPx = Math.hypot(cu.x - dx.x, cu.y - dx.y);
  if (!(resid <= limit)) return bad('resid', { resid: resid, residPx: residPx, limit: limit });
  return { ok: true, cal: { W: W, H: H, w: w, h: h, M: M, K: K, resid: resid, residPx: residPx, limit: limit } };
}
function mapCal(c, pt) {
  if (!pt) return null;
  var x = +pt.x, y = +pt.y;
  if (!fin(x) || !fin(y) || x < 0 || y < 0 || x > c.W || y > c.H) return null;
  var u = c.K ? undistort({ x: x, y: y }, c.K) : { x: x, y: y };
  if (!u) return null;
  var m = applyH(c.M, u);
  if (!m || m.x < -EXTRAP * c.w || m.x > (1 + EXTRAP) * c.w || m.y < -EXTRAP * c.h || m.y > (1 + EXTRAP) * c.h) return null;
  return m;
}

/* ------------------------------------------------------------------ per-slot state (session only) */
var hasDOM = typeof document !== 'undefined' && typeof window !== 'undefined';
var cals = { 1: null, 2: null, 3: null }, seq = 0, listeners = [];
var salt = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
var soIds = typeof WeakMap !== 'undefined' ? new WeakMap() : null, soSeq = 0, sigCache = {};

function slot(n) { n = +n; return n === 1 || n === 2 || n === 3 ? n : 0; }
function locked() { try { return typeof root.fitIsRecording === 'function' && !!root.fitIsRecording(); } catch (e) { return false; } }
function vidEl(n) { return hasDOM ? document.getElementById(n === 1 ? 'vid' : 'vid' + n) : null; }
// identity of what the slot is showing: stream object + track + device + zoom (camera) or URL (file), plus resolution
function domSig(n) {
  var v = vidEl(n);
  if (!v) return null;
  var W = v.videoWidth, H = v.videoHeight, so = v.srcObject || null, src = so ? '' : (v.currentSrc || v.src || '');
  if (!W || !H || (!so && !src)) { sigCache[n] = null; return null; }
  var c = sigCache[n], now = Date.now(), s;
  if (c && c.so === so && c.src === src && c.W === W && c.H === H && now - c.t < 400) return c.sig;
  if (so) {
    var tk = so.getVideoTracks ? so.getVideoTracks()[0] : null, st = {};
    if (!tk || tk.readyState === 'ended') { sigCache[n] = null; return null; }
    try { st = (tk.getSettings && tk.getSettings()) || {}; } catch (e) { st = {}; }
    var id = soIds && soIds.get(so);
    if (!id) { id = ++soSeq; if (soIds) soIds.set(so, id); }
    s = 'cam:' + id + ':' + tk.id + ':' + (st.deviceId || '') + ':' + (st.zoom == null ? '' : st.zoom);
  } else s = 'file:' + src;
  s += ':' + W + 'x' + H;
  sigCache[n] = { so: so, src: src, W: W, H: H, t: now, sig: s };
  return s;
}
var sigFn = hasDOM ? domSig : function () { return 'static'; };

function emit(n, token, reason) {
  var d = { n: n, token: token, reason: reason || '' };
  listeners.slice().forEach(function (f) { try { f(d); } catch (e) { /* a listener must not break calibration */ } });
  if (hasDOM && typeof CustomEvent === 'function') { try { window.dispatchEvent(new CustomEvent('fitcalchange', { detail: d })); } catch (e) { /* ignore */ } }
}
function invalidate(n, reason) {
  n = slot(n);
  if (!n || !cals[n]) return false;
  cals[n] = null; emit(n, null, reason || 'invalidated');
  return true;
}
function live(n) { // the slot's calibration if it still belongs to what the slot is showing
  n = slot(n);
  var c = n ? cals[n] : null;
  if (!c) return null;
  if (sigFn(n) !== c.sig) { invalidate(n, 'source'); return null; }
  return c;
}
function map(n, pt, W, H) {
  var c = live(n);
  if (!c || W !== c.W || H !== c.H) return null;
  return mapCal(c, pt);
}
function token(n) { var c = live(n); return c ? c.token : null; }
function info(n) {
  var c = live(n);
  return c ? { token: c.token, W: c.W, H: c.H, w: c.w, h: c.h, resid: c.resid, residPx: c.residPx, limit: c.limit, intrinsics: !!c.K } : null;
}
// o: {W, H, w, h, pts:[TL,TR,BR,BL], center, K?, sig?}; sig (from the snapshot) guards against the source changing meanwhile
function calibrate(n, o) {
  n = slot(n);
  if (!n) return { ok: false, err: 'slot' };
  if (locked()) return { ok: false, err: 'rec' };
  var sig = sigFn(n);
  if (sig == null) return { ok: false, err: 'nosrc' };
  if (o && o.sig != null && o.sig !== sig) return { ok: false, err: 'changed' };
  var r = compute(o);
  if (!r.ok) return r;
  var c = r.cal;
  c.n = n; c.sig = sig; c.token = 'fc' + n + '-' + salt + '-' + (++seq);
  cals[n] = c; emit(n, c.token, 'calibrated');
  return { ok: true, token: c.token, resid: c.resid, residPx: c.residPx, limit: c.limit };
}
function reset(n) { // user reset; refused while recording
  n = slot(n);
  if (!n || locked()) return false;
  invalidate(n, 'reset');
  return true;
}

var FitCal = {
  version: '1.40', EXTRAP: EXTRAP,
  map: map, token: token, info: info, calibrate: calibrate, reset: reset, invalidate: invalidate,
  on: function (f) { if (typeof f === 'function') listeners.push(f); },
  init: function (el) { if (hasDOM) initUI(el || document.getElementById('fitCal')); },
  core: { solveH: solveH, applyH: applyH, distort: distort, undistort: undistort, normK: normK, checkQuad: checkQuad, compute: compute, mapCal: mapCal, residualLimit: residualLimit },
  _setSig: function (f) { sigFn = f || (hasDOM ? domSig : function () { return 'static'; }); } // tests only
};

/* ------------------------------------------------------------------ UI (browser only) */
var TXT = {
  title: ['鏡頭平面校正（選用）', 'Camera plane calibration (optional)', 'カメラ平面キャリブレーション（任意）'],
  intro: ['在膝蓋所在的平面放一個已知尺寸的矩形，就能把該鏡頭的像素換算成毫米。只用於選用的「正面／後方校正膝蓋比較」，其他角度、數值與建議完全不受影響。',
    'Place a rectangle of known size in the plane of the knees to convert that camera\'s pixels to millimetres. It is used only for the optional calibrated front / rear knee comparison; no other angle, value or recommendation changes.',
    '膝のある平面に寸法の分かる長方形を置くと、そのカメラのピクセルをミリに換算できます。任意の「正面／後方のキャリブレーション済み膝比較」にのみ使用し、他の角度・数値・提案には影響しません。'],
  lim1: ['單一平面：換算只在參考矩形所在的平面內正確。離開該平面的點（前後移動的膝蓋、身體其他部位）會有視差誤差。這不是 3D 重建。',
    'Single plane: the conversion is correct only in the plane of the reference rectangle. Points off that plane (knees moving fore–aft, other body parts) carry parallax error. This is not a 3D reconstruction.',
    '単一平面：換算は基準長方形のある平面内でのみ正確です。平面から外れた点（前後に動く膝、他の部位）には視差誤差が生じます。3D 復元ではありません。'],
  lim2: ['每支鏡頭各自校正，絕不混用或合併。側面鏡頭的校正不會用於任何分析，只供點兩點核對距離。',
    'Each camera is calibrated on its own and cameras are never mixed or combined. The side camera\'s calibration is not used by any analysis; it only lets you check a distance between two points.',
    'カメラごとに個別にキャリブレーションし、混用・合成はしません。側面カメラのキャリブレーションは分析には使わず、2 点間距離の確認専用です。'],
  lim3: ['只在矩形向外擴 50% 的範圍內回傳數值，請用盡量大的矩形（建議涵蓋兩膝活動範圍），並保持大致端正。',
    'Values are returned only within the rectangle grown by 50% on each side, so use as large a rectangle as practical (ideally covering both knees\' travel) and keep it roughly upright.',
    '値を返すのは長方形を各辺 50% 広げた範囲内のみです。できるだけ大きな長方形（両膝の動く範囲を覆う程度）をほぼ正立で使ってください。'],
  lim4: ['中心點檢查能發現點選誤差、鏡頭變形與矩形不平整，但無法發現寬高輸入錯誤——校正後請用「量測兩點距離」核對一段已知長度。',
    'The centre check catches click error, lens distortion and a non-flat target, but it cannot catch a wrong width or height — after calibrating, use “Measure two points” on a known length.',
    '中心点チェックはクリック誤差・レンズ歪み・平面でない基準は検出できますが、幅や高さの入力ミスは検出できません。キャリブレーション後に「2 点間を測る」で既知の長さを確認してください。'],
  lim5: ['校正只存在這次頁面、不會儲存；套用後快照立即丟棄。更換鏡頭、串流、解析度、變焦或影片來源時自動失效。鏡頭或矩形被移動時無法自動偵測，請重新校正。',
    'Calibration lives only in this page session and is never saved; the snapshot is discarded once applied. It is invalidated automatically when the device, stream, resolution, zoom or video source changes. A moved camera or rectangle cannot be detected — recalibrate.',
    'キャリブレーションはこのページの間だけ有効で保存されません。適用後スナップショットは破棄します。デバイス・ストリーム・解像度・ズーム・動画ソースが変わると自動的に無効になります。カメラや長方形を動かした場合は検出できないため、やり直してください。'],
  more: ['限制與說明', 'Limits and notes', '制限と説明'],
  cam: ['鏡頭', 'Camera', 'カメラ'],
  side: ['側面（僅核對距離）', 'Side (distance check only)', '側面（距離確認のみ）'],
  front: ['正面', 'Front', '正面'], rear: ['後方', 'Rear', '後方'],
  off: ['未開啟', 'off', '未起動'],
  w: ['矩形寬 (mm)', 'Rectangle width (mm)', '長方形の幅 (mm)'],
  h: ['矩形高 (mm)', 'Rectangle height (mm)', '長方形の高さ (mm)'],
  kTitle: ['已知鏡頭內參與變形係數（選用）', 'Known intrinsics and distortion (optional)', '既知の内部パラメータと歪み係数（任意）'],
  kNote: ['只有在你已用其他工具標定過這支鏡頭、且解析度與目前畫面相同時才填。fx、fy、cx、cy 以像素為單位；k1 k2 p1 p2 k3 為 Brown–Conrady（OpenCV 順序），留空視為 0。這裡不會自動估計任何數值；反算不收斂的點不會回傳數值。',
    'Fill in only if this camera was calibrated with another tool at the same resolution as the current frame. fx, fy, cx, cy are in pixels; k1 k2 p1 p2 k3 are Brown–Conrady (OpenCV order), blank = 0. Nothing is estimated automatically; points whose inverse does not converge return no value.',
    '別のツールで、現在と同じ解像度でこのカメラを校正済みの場合のみ入力してください。fx・fy・cx・cy はピクセル単位、k1 k2 p1 p2 k3 は Brown–Conrady（OpenCV の順）、空欄は 0 です。自動推定は行いません。逆変換が収束しない点は値を返しません。'],
  useK: ['套用這組內參與變形修正', 'Apply these intrinsics and distortion correction', 'この内部パラメータと歪み補正を適用'],
  snap: ['拍下目前畫面', 'Snapshot current frame', '現在の画面を撮る'],
  resnap: ['重新拍攝', 'Retake snapshot', '撮り直す'],
  undo: ['復原上一點', 'Undo last point', '1 点戻す'],
  apply: ['套用校正', 'Apply calibration', 'キャリブレーションを適用'],
  cancel: ['捨棄快照', 'Discard snapshot', 'スナップショットを破棄'],
  meas: ['量測兩點距離', 'Measure two points', '2 点間を測る'],
  reset: ['重設此鏡頭', 'Reset this camera', 'このカメラをリセット'],
  nudge: ['微調上一點（1 像素）', 'Nudge last point (1 px)', '直前の点を微調整（1 px）'],
  none: ['尚未校正。', 'Not calibrated.', '未キャリブレーション。'],
  done: ['已校正：矩形 {w} × {h} mm，畫面 {W} × {H}，中心殘差 {r} mm（{p} px，上限 {l} mm）{k}。尺寸與內參已鎖定，要修改請先重設。',
    'Calibrated: rectangle {w} × {h} mm, frame {W} × {H}, centre residual {r} mm ({p} px, limit {l} mm){k}. Dimensions and intrinsics are locked; reset to change them.',
    'キャリブレーション済み：長方形 {w} × {h} mm、画面 {W} × {H}、中心残差 {r} mm（{p} px、上限 {l} mm）{k}。寸法と内部パラメータはロック中です。変更するにはリセットしてください。'],
  withK: ['，已套用變形修正', ', distortion corrected', '、歪み補正あり'],
  rec: ['記錄中，校正無法修改。', 'Recording — calibration cannot be changed.', '記録中はキャリブレーションを変更できません。'],
  nosrc: ['請先開啟這支鏡頭（或載入影片）。', 'Open this camera (or load a video) first.', '先にこのカメラを起動（または動画を読み込み）してください。'],
  start: ['輸入矩形寬高後，按「拍下目前畫面」。', 'Enter the rectangle width and height, then press “Snapshot current frame”.', '長方形の幅と高さを入力し、「現在の画面を撮る」を押してください。'],
  sideHint: ['側面鏡頭：校正後只能用來核對距離，不影響任何分析。', 'Side camera: once calibrated it can only be used to check distances; no analysis uses it.', '側面カメラ：キャリブレーション後は距離確認にのみ使え、分析には使われません。'],
  click: ['請點（或按住拖曳對準）：{s}（{i}/5）', 'Click (or press and drag to aim): {s} ({i}/5)', 'クリック（または押したままドラッグで照準）：{s}（{i}/5）'],
  s0: ['矩形左上角', 'top-left corner', '長方形の左上'], s1: ['矩形右上角', 'top-right corner', '長方形の右上'],
  s2: ['矩形右下角', 'bottom-right corner', '長方形の右下'], s3: ['矩形左下角', 'bottom-left corner', '長方形の左下'],
  s4: ['矩形上實際標記的中心點（對角線交點）', 'the centre mark on the physical rectangle (where its diagonals cross)', '長方形に実際に付けた中心マーク（対角線の交点）'],
  ready: ['中心殘差 {r} mm（{p} px），上限 {l} mm。可以套用。', 'Centre residual {r} mm ({p} px), limit {l} mm. Ready to apply.', '中心残差 {r} mm（{p} px）、上限 {l} mm。適用できます。'],
  applied: ['校正已套用，快照已丟棄。', 'Calibration applied; snapshot discarded.', 'キャリブレーションを適用し、スナップショットを破棄しました。'],
  m0: ['量測：請點第一點（須在校正平面上）。', 'Measure: click the first point (it must lie in the calibrated plane).', '計測：1 点目をクリック（キャリブレーション平面上の点）。'],
  m1: ['量測：請點第二點。', 'Measure: click the second point.', '計測：2 点目をクリック。'],
  m2: ['兩點距離：{d} mm（水平 {x}，垂直 {y}）。再點一下可重新量測。', 'Distance: {d} mm (horizontal {x}, vertical {y}). Click again to measure anew.', '2 点間距離：{d} mm（水平 {x}、垂直 {y}）。もう一度クリックで再計測。'],
  mOut: ['有一點超出可信範圍（矩形外擴 50%），沒有數值。再點一下可重新量測。', 'A point is outside the trusted region (rectangle + 50%); no value. Click again to measure anew.', '信頼範囲（長方形 + 50%）外の点があるため値はありません。もう一度クリックで再計測。'],
  e_frame: ['畫面尺寸無效。', 'Invalid frame size.', '画面サイズが無効です。'],
  e_dims: ['請輸入矩形的寬與高（20–5000 mm）。', 'Enter the rectangle width and height (20–5000 mm).', '長方形の幅と高さ（20–5000 mm）を入力してください。'],
  e_pts: ['點位無效，請重新點選。', 'Invalid points; click them again.', '点が無効です。クリックし直してください。'],
  e_intr: ['內參無效：fx、fy、cx、cy 必須以像素填寫（主點須在畫面內），係數須為數字。', 'Invalid intrinsics: fx, fy, cx, cy must be given in pixels (principal point inside the frame) and coefficients must be numbers.', '内部パラメータが無効です：fx・fy・cx・cy はピクセル単位（主点は画面内）、係数は数値で入力してください。'],
  e_undist: ['變形修正在某個點不收斂，請檢查係數，或不要套用內參。', 'Distortion correction does not converge at one of the points; check the coefficients or do not apply intrinsics.', '歪み補正が収束しない点があります。係数を確認するか、内部パラメータを使わないでください。'],
  e_order: ['點選順序不對：請依 左上 → 右上 → 右下 → 左下（順時針）點選，並讓矩形大致端正。', 'Wrong click order: click top-left → top-right → bottom-right → bottom-left (clockwise) with the rectangle roughly upright.', 'クリック順が違います：左上 → 右上 → 右下 → 左下（時計回り）の順で、長方形はほぼ正立にしてください。'],
  e_convex: ['四個角不構成凸四邊形，請復原後重新點選。', 'The four corners do not form a convex quadrilateral; undo and click again.', '4 つの角が凸四角形になっていません。戻してクリックし直してください。'],
  e_degen: ['矩形在畫面中太小、太扁，或有角幾乎共線。請讓矩形更大、更正對鏡頭。', 'The rectangle is too small or too flat in the frame, or corners are nearly in line. Make it larger and face it more squarely.', '長方形が画面内で小さすぎる・つぶれている、または角がほぼ一直線です。大きく、より正対させてください。'],
  e_solve: ['無法解出換算關係，請重新點選。', 'The mapping could not be solved; click the points again.', '変換を求められませんでした。クリックし直してください。'],
  e_resid: ['中心殘差 {r} mm（{p} px）超過上限 {l} mm，未套用。請復原並更準確地點選，或檢查矩形是否平整、鏡頭變形是否過大。', 'Centre residual {r} mm ({p} px) exceeds the {l} mm limit; not applied. Undo and click more precisely, or check that the rectangle is flat and lens distortion is not excessive.', '中心残差 {r} mm（{p} px）が上限 {l} mm を超えたため適用しません。戻してより正確にクリックするか、長方形の平面性やレンズ歪みを確認してください。'],
  e_rec: ['記錄中，校正無法修改。', 'Recording — calibration cannot be changed.', '記録中はキャリブレーションを変更できません。'],
  e_nosrc: ['這支鏡頭沒有畫面。', 'This camera has no picture.', 'このカメラに映像がありません。'],
  e_changed: ['鏡頭來源在快照後已變更，快照已丟棄，請重新拍攝。', 'The camera source changed after the snapshot; it was discarded — take a new one.', 'スナップショット後にカメラソースが変わったため破棄しました。撮り直してください。'],
  e_snap: ['無法擷取畫面，請稍後再試。', 'Could not capture the frame; try again.', '画面を取得できませんでした。もう一度お試しください。'],
  inv: ['鏡頭來源、解析度或方向已變更，校正已失效。', 'The camera source, resolution or view changed; the calibration was invalidated.', 'カメラソース・解像度・向きが変わったため、キャリブレーションは無効になりました。'],
  wasReset: ['此鏡頭的校正已重設。', 'This camera\'s calibration was reset.', 'このカメラのキャリブレーションをリセットしました。']
};
var PT = ['TL', 'TR', 'BR', 'BL', 'C'];

function initUI(host) {
  if (!host || host.__fitCal) return;
  host.__fitCal = true;
  var L = (function () {
    try { if (typeof LANG === 'string') return LANG === 'ja' ? 2 : LANG === 'en' ? 1 : 0; } catch (e) { /* page const not present */ }
    var l = (document.documentElement.lang || 'zh').toLowerCase();
    return l.indexOf('ja') === 0 ? 2 : l.indexOf('en') === 0 ? 1 : 0;
  })();
  var t = function (k, a) {
    var s = (TXT[k] || [k])[L] || (TXT[k] || [k])[0];
    return a ? s.replace(/\{(\w+)\}/g, function (m, x) { return a[x] == null ? '' : a[x]; }) : s;
  };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var f1 = function (v) { return (Math.round(v * 10) / 10).toFixed(1); };
  var KK = ['fx', 'fy', 'cx', 'cy', 'k1', 'k2', 'p1', 'p2', 'k3'];

  if (!document.getElementById('fitCalCss')) {
    var st = document.createElement('style');
    st.id = 'fitCalCss';
    st.textContent = '.fc{margin-top:8px;padding:10px 12px;border:1px solid var(--line,#ccc);border-radius:12px;background:var(--soft,transparent)}' +
      '.fc>summary,.fc-k>summary,.fc-more>summary{cursor:pointer;font-weight:600;min-height:32px}.fc-badge{font-weight:400;font-size:13px;color:var(--mut,#777);margin-left:6px}' +
      '.fc-body{margin-top:8px}.fc-body p{margin:6px 0}.fc-more ul{margin:6px 0;padding-left:20px;font-size:13px;color:var(--mut,#777)}.fc-more>summary,.fc-k>summary{font-size:14px}' +
      '.fc-row{display:flex;flex-wrap:wrap;gap:8px;align-items:flex-end;margin:8px 0}.fc-row label{display:flex;flex-direction:column;gap:2px;font-size:13px;color:var(--mut,#777);flex:1 1 130px;min-width:0}' +
      '.fc-row input,.fc-row select{width:100%;min-width:0;box-sizing:border-box;min-height:40px}.fc-kgrid label{flex:1 1 84px}' +
      '.fc-chk{display:flex;gap:8px;align-items:center;font-size:14px;margin:6px 0}.fc-chk input{width:20px;height:20px}' +
      '.fc-status{font-size:14px}.fc-prompt{font-size:15px;font-weight:600;min-height:1.4em}.fc-prompt.err{color:var(--red,#c00)}' +
      '.fc-cv{display:block;max-width:100%;max-height:75vh;width:auto;height:auto;margin:8px auto 0;border-radius:8px;touch-action:none;cursor:crosshair;background:#000}' +
      '.fc-nudge{align-items:center}.fc-nudge span{font-size:13px;color:var(--mut,#777)}.fc-nudge button{min-width:44px;justify-content:center;padding:8px}' +
      '.fc [hidden]{display:none!important}';
    document.head.appendChild(st);
  }
  host.innerHTML = '<details class="fc notranslate" translate="no"><summary>' + esc(t('title')) + '<span class="fc-badge" data-fc="badge"></span></summary><div class="fc-body">' +
    '<p class="note">' + esc(t('intro')) + ' ' + esc(t('lim1')) + '</p>' +
    '<details class="fc-more"><summary>' + esc(t('more')) + '</summary><ul>' + ['lim2', 'lim3', 'lim4', 'lim5'].map(function (k) { return '<li>' + esc(t(k)) + '</li>'; }).join('') + '</ul></details>' +
    '<div class="fc-row"><label>' + esc(t('cam')) + '<select data-fc="cam"><option value="1"></option><option value="2"></option><option value="3"></option></select></label>' +
    '<label>' + esc(t('w')) + '<input data-fc="w" type="number" inputmode="decimal" min="' + MIN_MM + '" max="' + MAX_MM + '" step="any" autocomplete="off"></label>' +
    '<label>' + esc(t('h')) + '<input data-fc="h" type="number" inputmode="decimal" min="' + MIN_MM + '" max="' + MAX_MM + '" step="any" autocomplete="off"></label></div>' +
    '<details class="fc-k"><summary>' + esc(t('kTitle')) + '</summary><p class="note">' + esc(t('kNote')) + '</p>' +
    '<label class="fc-chk"><input type="checkbox" data-fc="useK">' + esc(t('useK')) + '</label><div class="fc-row fc-kgrid">' +
    KK.map(function (k) { return '<label>' + k + '<input data-fc="k_' + k + '" type="number" inputmode="decimal" step="any" autocomplete="off"></label>'; }).join('') + '</div></details>' +
    '<p class="fc-status" data-fc="status"></p>' +
    '<div class="fc-row"><button type="button" data-fc="snap"></button><button type="button" data-fc="undo">' + esc(t('undo')) + '</button>' +
    '<button type="button" class="pri" data-fc="apply">' + esc(t('apply')) + '</button><button type="button" data-fc="cancel">' + esc(t('cancel')) + '</button>' +
    '<button type="button" data-fc="meas">' + esc(t('meas')) + '</button><button type="button" data-fc="reset">' + esc(t('reset')) + '</button></div>' +
    '<p class="fc-prompt" data-fc="prompt" role="status" aria-live="polite"></p>' +
    '<canvas class="fc-cv" data-fc="cv" width="0" height="0" hidden></canvas>' +
    '<div class="fc-row fc-nudge" data-fc="nudge" hidden><span>' + esc(t('nudge')) + '</span>' +
    [['◀', -1, 0], ['▲', 0, -1], ['▼', 0, 1], ['▶', 1, 0]].map(function (a) { return '<button type="button" data-dx="' + a[1] + '" data-dy="' + a[2] + '" aria-label="' + a[0] + '">' + a[0] + '</button>'; }).join('') + '</div>' +
    '</div></details>';
  var $ = function (k) { return host.querySelector('[data-fc="' + k + '"]'); };
  var E = {}; ['badge', 'cam', 'w', 'h', 'useK', 'status', 'snap', 'undo', 'apply', 'cancel', 'meas', 'reset', 'prompt', 'cv', 'nudge'].forEach(function (k) { E[k] = $(k); });
  KK.forEach(function (k) { E['k_' + k] = $('k_' + k); });
  var g = E.cv.getContext('2d');

  var sel = 2;                                   // active slot
  var form = {}, note = {};                      // per-slot inputs (never shared between cameras) and last message
  [1, 2, 3].forEach(function (n) { form[n] = { w: '', h: '', useK: false }; KK.forEach(function (k) { form[n][k] = ''; }); note[n] = null; });
  var draft = null;                              // {n, mode:'cal'|'meas', sig, W, H, snap, pts:[], hover}
  var fail = null;                               // last apply error for the current draft

  function slotName(n) {
    if (n === 1) return t('cam') + ' 1 · ' + t('side');
    var v2 = document.getElementById('cam2View'), rear = !!v2 && v2.value === 'rear';
    return t('cam') + ' ' + n + ' · ' + t((n === 2) === rear ? 'rear' : 'front');
  }
  function setText(el, s) { if (el.textContent !== s) el.textContent = s; }
  function fillForm() {
    var f = form[sel];
    E.w.value = f.w; E.h.value = f.h; E.useK.checked = f.useK;
    KK.forEach(function (k) { E['k_' + k].value = f[k]; });
  }
  function readK(n) {
    var f = form[n], K = {};
    if (!f.useK) return null;
    KK.forEach(function (k) { K[k] = String(f[k]).trim(); });
    return K;
  }
  function draftArgs() {
    var d = draft, f = form[d.n];
    return { W: d.W, H: d.H, w: String(f.w).trim() === '' ? NaN : +f.w, h: String(f.h).trim() === '' ? NaN : +f.h, pts: d.pts.slice(0, 4), center: d.pts[4], K: readK(d.n), sig: d.sig };
  }
  function errText(r) { return t('e_' + r.err, r.resid == null ? null : { r: f1(r.resid), p: f1(r.residPx), l: f1(r.limit) }); }
  function dropDraft() {
    if (!draft) return;
    draft.snap.width = draft.snap.height = 0; draft.snap = null; draft = null; fail = null; // release the frame
    E.cv.width = E.cv.height = 0;
  }

  function draw() {
    var d = draft;
    if (!d) return;
    var W = d.W, H = d.H, cv = E.cv, i, p;
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    var s = W / (cv.clientWidth || W), lw = Math.max(1, 2 * s), P = d.pts;
    g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = true;
    g.drawImage(d.snap, 0, 0);
    g.lineJoin = 'round'; g.lineWidth = lw;
    var path = function (a, close) {
      if (a.length < 2) return;
      g.beginPath(); g.moveTo(a[0].x, a[0].y);
      for (var j = 1; j < a.length; j++) g.lineTo(a[j].x, a[j].y);
      if (close) g.closePath();
      g.strokeStyle = 'rgba(0,0,0,.7)'; g.lineWidth = lw * 2; g.stroke(); g.strokeStyle = '#ffd400'; g.lineWidth = lw; g.stroke();
    };
    if (d.mode === 'cal') {
      path(P.slice(0, 4), P.length >= 4);
      // the diagonals are drawn only after the centre has been clicked, so the centre click stays independent
      if (P.length === 5) { g.setLineDash([6 * s, 6 * s]); path([P[0], P[2]]); path([P[1], P[3]]); g.setLineDash([]); }
    } else path(P.slice(0, 2));
    var mark = function (q, label, col) {
      var r = 7 * s;
      g.lineWidth = lw * 2; g.strokeStyle = 'rgba(0,0,0,.75)';
      g.beginPath(); g.arc(q.x, q.y, r, 0, 6.2832); g.moveTo(q.x - r * 1.6, q.y); g.lineTo(q.x + r * 1.6, q.y); g.moveTo(q.x, q.y - r * 1.6); g.lineTo(q.x, q.y + r * 1.6); g.stroke();
      g.lineWidth = lw; g.strokeStyle = col; g.stroke();
      if (label) {
        g.font = '600 ' + Math.round(14 * s) + 'px sans-serif'; g.textBaseline = 'bottom';
        g.lineWidth = lw * 2; g.strokeStyle = 'rgba(0,0,0,.8)'; g.strokeText(label, q.x + r * 1.3, q.y - r * 0.8);
        g.fillStyle = col; g.fillText(label, q.x + r * 1.3, q.y - r * 0.8);
      }
    };
    for (i = 0; i < P.length; i++) mark(P[i], d.mode === 'cal' ? PT[i] : (i ? 'B' : 'A'), i === 4 ? '#3ddc84' : '#ffd400');
    p = d.hover;
    if (p) { // magnifier while aiming: about 4 screen px per raw px, placed away from the pointer
      var side = Math.round(Math.min(W, H) * 0.42), srcN = Math.max(12, side / (4 * Math.max(s, 0.25))), m = 8 * s;
      var lx = p.x < W / 2 ? W - side - m : m, ly = p.y < H / 2 ? H - side - m : m;
      g.save(); g.beginPath(); g.rect(lx, ly, side, side); g.clip();
      g.fillStyle = '#000'; g.fillRect(lx, ly, side, side);
      g.imageSmoothingEnabled = false;
      var k = side / srcN, x0 = p.x - srcN / 2, y0 = p.y - srcN / 2; // source window, clamped to the frame (the rest stays black)
      var sx = Math.max(0, x0), sy = Math.max(0, y0), ex = Math.min(W, x0 + srcN), ey = Math.min(H, y0 + srcN);
      if (ex > sx && ey > sy) g.drawImage(d.snap, sx, sy, ex - sx, ey - sy, lx + (sx - x0) * k, ly + (sy - y0) * k, (ex - sx) * k, (ey - sy) * k);
      g.restore();
      g.lineWidth = lw; g.strokeStyle = '#fff'; g.strokeRect(lx, ly, side, side);
      g.strokeStyle = '#ff3b30'; g.beginPath();
      g.moveTo(lx + side / 2, ly + side * 0.3); g.lineTo(lx + side / 2, ly + side * 0.7);
      g.moveTo(lx + side * 0.3, ly + side / 2); g.lineTo(lx + side * 0.7, ly + side / 2); g.stroke();
      mark(p, '', '#ff3b30');
    }
  }

  function prompt() { // [text, isError]
    var n = sel, d = draft, r, a, b;
    if (locked()) return [t('rec'), false];
    if (d && d.mode === 'cal') {
      if (fail) return [errText(fail), true];
      if (d.pts.length < 5) return [t('click', { s: t('s' + d.pts.length), i: d.pts.length + 1 }), false];
      r = compute(draftArgs());
      return r.ok ? [t('ready', { r: f1(r.cal.resid), p: f1(r.cal.residPx), l: f1(r.cal.limit) }), false] : [errText(r), true];
    }
    if (d) {
      if (d.pts.length < 2) return [t('m' + d.pts.length), false];
      a = map(d.n, d.pts[0], d.W, d.H); b = map(d.n, d.pts[1], d.W, d.H);
      return a && b ? [t('m2', { d: f1(Math.hypot(b.x - a.x, b.y - a.y)), x: f1(Math.abs(b.x - a.x)), y: f1(Math.abs(b.y - a.y)) }), false] : [t('mOut'), true];
    }
    if (note[n]) return [note[n].s, note[n].err];
    if (sigFn(n) == null) return [t('nosrc'), false];
    return [cals[n] ? (n === 1 ? t('sideHint') : '') : t('start') + (n === 1 ? ' ' + t('sideHint') : ''), false];
  }
  function canApply() { return !!draft && draft.mode === 'cal' && draft.pts.length === 5 && !locked() && compute(draftArgs()).ok; }

  function render() {
    var n, rec = locked(), d = draft, c, src, o, s, badge = [];
    for (n = 1; n <= 3; n++) {
      c = live(n); src = sigFn(n) != null; o = E.cam.options[n - 1];
      s = slotName(n) + (c ? ' ✓' : '') + (src ? '' : ' — ' + t('off'));
      if (o.textContent !== s) o.textContent = s;
      if (c) badge.push(n);
    }
    setText(E.badge, badge.length ? '✓ ' + t('cam') + ' ' + badge.join(', ') : '');
    if (+E.cam.value !== sel) E.cam.value = String(sel);
    c = cals[sel]; src = sigFn(sel) != null;
    E.cam.disabled = rec || !!d;                         // one camera at a time: finish or discard the snapshot first
    var lock = rec || !!c;                               // calibrated values are locked until the slot is reset
    E.w.disabled = E.h.disabled = E.useK.disabled = lock;
    KK.forEach(function (k) { E['k_' + k].disabled = lock || !form[sel].useK; });
    setText(E.status, c ? t('done', { w: f1(c.w), h: f1(c.h), W: c.W, H: c.H, r: f1(c.resid), p: f1(c.residPx), l: f1(c.limit), k: c.K ? t('withK') : '' }) : t('none'));
    setText(E.snap, d && d.mode === 'cal' ? t('resnap') : t('snap'));
    E.snap.hidden = !!c; E.snap.disabled = rec || !src;
    E.undo.hidden = !d; E.undo.disabled = rec || !d || !d.pts.length;
    E.apply.hidden = !(d && d.mode === 'cal'); E.apply.disabled = !canApply();
    E.cancel.hidden = !d; // discarding a snapshot is always allowed, also while recording
    E.meas.hidden = !c || !!d; E.meas.disabled = rec || !src;
    E.reset.disabled = rec || (!c && !d);
    E.cv.hidden = !d; E.nudge.hidden = !d;
    [].forEach.call(E.nudge.querySelectorAll('button'), function (b) { b.disabled = rec || !d || !d.pts.length; });
    var p = prompt();
    setText(E.prompt, p[0]); E.prompt.classList.toggle('err', !!p[1]);
  }
  function tick() { // source / recording state can change without any event we can hook
    if (draft && sigFn(draft.n) !== draft.sig) { var n = draft.n; dropDraft(); note[n] = { s: t('e_changed'), err: true }; }
    render();
  }

  function snapshot(mode) {
    var n = sel, v = vidEl(n), sig = sigFn(n);
    if (locked() || !v || sig == null) { render(); return; }
    if (mode === 'cal' && cals[n]) { render(); return; }
    dropDraft(); note[n] = null;
    try {
      var W = v.videoWidth, H = v.videoHeight, sc = document.createElement('canvas');
      sc.width = W; sc.height = H;
      sc.getContext('2d').drawImage(v, 0, 0, W, H); // the raw frame: no mirroring, no letterboxing
      draft = { n: n, mode: mode, sig: sig, W: W, H: H, snap: sc, pts: [], hover: null };
    } catch (e) { draft = null; note[n] = { s: t('e_snap'), err: true }; }
    render(); draw();
  }
  function evPt(e) {
    var r = E.cv.getBoundingClientRect(), d = draft;
    if (!r.width || !r.height) return null;
    return { x: Math.min(d.W, Math.max(0, (e.clientX - r.left) / r.width * d.W)), y: Math.min(d.H, Math.max(0, (e.clientY - r.top) / r.height * d.H)) };
  }
  var aiming = false;
  E.cv.addEventListener('pointerdown', function (e) {
    if (!draft || locked() || (e.button != null && e.button > 0)) return;
    e.preventDefault(); aiming = true;
    try { E.cv.setPointerCapture(e.pointerId); } catch (x) { /* older browsers */ }
    draft.hover = evPt(e); draw();
  });
  E.cv.addEventListener('pointermove', function (e) { if (aiming && draft) { draft.hover = evPt(e); draw(); } });
  E.cv.addEventListener('pointerup', function (e) {
    if (!aiming || !draft) { aiming = false; return; }
    aiming = false;
    var p = evPt(e) || draft.hover, d = draft;
    d.hover = null;
    if (p && !locked()) {
      if (d.mode === 'cal') { if (d.pts.length < 5) { d.pts.push(p); fail = null; } }
      else { if (d.pts.length >= 2) d.pts = []; d.pts.push(p); }
    }
    render(); draw();
  });
  E.cv.addEventListener('pointercancel', function () { aiming = false; if (draft) { draft.hover = null; draw(); } });

  E.cam.addEventListener('change', function () {
    if (draft || locked()) { E.cam.value = String(sel); return; }
    sel = slot(E.cam.value) || sel; fillForm(); render();
  });
  var onForm = function () {
    if (locked() || cals[sel]) { fillForm(); return; } // locked values cannot drift from the applied calibration
    var f = form[sel];
    f.w = E.w.value; f.h = E.h.value; f.useK = E.useK.checked;
    KK.forEach(function (k) { f[k] = E['k_' + k].value; });
    fail = null; note[sel] = null; render();
  };
  [E.w, E.h, E.useK].concat(KK.map(function (k) { return E['k_' + k]; })).forEach(function (el) { el.addEventListener('input', onForm); el.addEventListener('change', onForm); });
  E.snap.addEventListener('click', function () { snapshot('cal'); });
  E.meas.addEventListener('click', function () { if (cals[sel]) snapshot('meas'); });
  E.undo.addEventListener('click', function () { if (draft && !locked()) { draft.pts.pop(); fail = null; render(); draw(); } });
  E.cancel.addEventListener('click', function () { dropDraft(); render(); });
  E.reset.addEventListener('click', function () {
    if (locked()) { render(); return; }
    if (draft && draft.n === sel) dropDraft();
    reset(sel); note[sel] = { s: t('wasReset'), err: false }; render();
  });
  E.apply.addEventListener('click', function () {
    var d = draft;
    if (!d || d.mode !== 'cal' || d.pts.length !== 5) return;
    var r = calibrate(d.n, draftArgs());
    if (r.ok) { dropDraft(); note[d.n] = { s: t('applied'), err: false }; } // the snapshot is not kept once applied
    else if (r.err === 'changed' || r.err === 'nosrc') { dropDraft(); note[d.n] = { s: t('e_changed'), err: true }; }
    else fail = r;
    render(); draw();
  });
  E.nudge.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('button') : null, d = draft;
    if (!b || !d || !d.pts.length || locked()) return;
    var p = d.pts[d.pts.length - 1];
    p.x = Math.min(d.W, Math.max(0, p.x + (+b.dataset.dx))); p.y = Math.min(d.H, Math.max(0, p.y + (+b.dataset.dy)));
    fail = null; render(); draw();
  });

  listeners.push(function (d) { // keep the panel in step with invalidations that come from outside it
    if (!d.token && d.reason !== 'reset') note[d.n] = { s: t('inv'), err: true };
    if (!d.token && draft && draft.n === d.n && draft.mode === 'meas') dropDraft();
    render();
  });
  [1, 2, 3].forEach(function (n) {
    var v = vidEl(n);
    if (v) ['loadedmetadata', 'emptied', 'resize'].forEach(function (ev) { v.addEventListener(ev, function () { sigCache[n] = null; tick(); }); });
  });
  var v2 = document.getElementById('cam2View');
  if (v2) v2.addEventListener('change', function () { // slots 2 / 3 swap front ↔ rear: the knee plane they were calibrated for is no longer theirs
    [2, 3].forEach(function (n) { if (draft && draft.n === n) dropDraft(); invalidate(n, 'view'); });
    render();
  });
  window.addEventListener('resize', function () { if (draft) draw(); });
  host.firstChild.addEventListener('toggle', function () { render(); draw(); });
  setInterval(tick, 700);
  fillForm(); render();
}

if (typeof module !== 'undefined' && module.exports) module.exports = FitCal;
if (hasDOM) {
  window.FitCal = FitCal;
  if (document.getElementById('fitCal')) FitCal.init();
  else document.addEventListener('DOMContentLoaded', function () { FitCal.init(); });
}
})(typeof globalThis !== 'undefined' ? globalThis : this);
