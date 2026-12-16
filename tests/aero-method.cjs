// Aero method: 24 crank phases for the projected area, illustrative (unvalidated) CdA / watts without fixed
// helmet terms, and the optional per-photo known-length scale reference with its landmark fallback.
// Run: node tests/aero-method.cjs   (no dependencies; exits non-zero on failure)
// Code is pulled out of aero.js / scan.js / index.html by name, so the production functions themselves run here.
const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const aero = read('aero.js'), scan = read('scan.js'), page = read('aero.html'), html = read('index.html');

function line(src, name) { // a one-line top-level `const name=…`
  const m = src.match(new RegExp('^const ' + name.replace('$', '\\$') + '=.*$', 'm'));
  if (!m) throw new Error('const not found: ' + name);
  return m[0];
}
function fn(src, name) { // a top-level `function name(` … matching `}`
  const i = src.indexOf('\nfunction ' + name + '(');
  if (i < 0) throw new Error('function not found: ' + name);
  let j = src.indexOf('{', i), d = 0;
  for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}' && --d === 0) break; }
  return src.slice(i + 1, j + 1);
}
function obj(src, name) { // a multi-line `const name={ … };`
  const i = src.indexOf('\nconst ' + name + '={');
  if (i < 0) throw new Error('object not found: ' + name);
  return src.slice(i + 1, src.indexOf('\n};', i) + 3);
}
function store(init = {}) { // minimal localStorage
  const m = new Map(Object.entries(init));
  return { m, getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => void m.set(k, String(v)), removeItem: k => void m.delete(k) };
}
const near = (a, b, e = 1e-9) => Math.abs(a - b) <= e;

let fail = 0;
function check(name, cond, info) {
  console.log((cond ? 'ok   ' : 'FAIL ') + name + (cond ? '' : '  →  ' + JSON.stringify(info)));
  if (!cond) fail++;
}

// ---------------------------------------------------------------- aero.js: crank phases and measure()
const MSRC = [line(aero, 'YAWS'), line(aero, 'NPH'), fn(aero, 'crankPhases'), fn(aero, 'measure')].join('\n');
function measureRun({ SCAN = null, crank = 77, bikeVisible = true, failAt = 0 } = {}) {
  const log = { poses: [], reads: 0, bikeDuring: new Set() };
  let cur = null;
  const ctx = {
    SCAN, crank, bikeG: { visible: bikeVisible },
    updatePose: c => { log.poses.push(c); cur = c; },
    // synthetic projection: area swings ±0.02 m² once per pedal turn and grows 0.001 m² per degree of yaw
    areas: yaw => {
      log.reads++; log.bikeDuring.add(ctx.bikeG.visible);
      if (failAt && log.reads === failAt) throw new Error('gl lost');
      const A = 0.40 + 0.02 * Math.cos(cur * Math.PI / 180) + 0.001 * yaw;
      return { A, Ar: A - 0.10 };
    },
  };
  let out = null, err = null;
  try { out = vm.runInNewContext(MSRC + '\nmeasure()', ctx); } catch (e) { err = e; }
  return { out, err, log, ctx };
}
{
  const ph = vm.runInNewContext(MSRC + '\ncrankPhases(NPH)');
  check('24 crank phases', ph.length === 24, ph.length);
  check('phases are equally spaced, 15° apart, from 0°', ph.every((p, i) => near(p, i * 15)) && ph[23] < 360, [...ph]);

  const { out, log, ctx } = measureRun();
  const sweep = log.poses.slice(0, -1);
  check('parametric rider: every one of the 24 phases is posed once', sweep.length === 24 && sweep.every((p, i) => near(p, i * 15)), log.poses);
  check('one read-back per phase and yaw (24 × 5)', log.reads === 120, log.reads);
  check('animation pose is restored after measuring', log.poses[log.poses.length - 1] === 77, log.poses.slice(-2));
  check('bike is shown while measuring and its visibility is restored', log.bikeDuring.size === 1 && log.bikeDuring.has(true) && ctx.bikeG.visible === true);
  const r0 = out[0], r20 = out[4];
  check('0° row: mean over the pedal turn', r0.yaw === 0 && near(r0.A, 0.40, 1e-9) && near(r0.Ar, 0.30, 1e-9), r0);
  check('0° row: minimum and maximum over the pedal turn', near(r0.Amin, 0.38) && near(r0.Amax, 0.42), r0);
  check('rows record the phase count', out.every(r => r.n === 24));
  check('every yaw has its own mean / min / max', r20.yaw === 20 && near(r20.A, 0.42, 1e-9) && near(r20.Amin, 0.40) && near(r20.Amax, 0.44), r20);
  check('min ≤ mean ≤ max on every row', out.every(r => r.Amin <= r.A + 1e-12 && r.A <= r.Amax + 1e-12));

  const hid = measureRun({ bikeVisible: false });
  check('hidden bike is still measured, then hidden again', hid.log.bikeDuring.has(true) && hid.ctx.bikeG.visible === false);

  const st = measureRun({ SCAN: { kind: 'cam', bike: false }, crank: 123 });
  check('static scan: a single pose (cranks level)', st.log.poses.length === 2 && st.log.poses[0] === 0 && st.log.reads === 5, st.log);
  check('static scan: n = 1 and min = max = mean', st.out.every(r => r.n === 1 && near(r.Amin, r.A) && near(r.Amax, r.A)), st.out[0]);
  check('static scan: pose restored', st.log.poses[1] === 123);
  const sb = measureRun({ SCAN: { kind: 'file', bike: true } });
  check('scan that already contains the bike: parametric bike hidden while measuring, then restored', sb.log.bikeDuring.size === 1 && sb.log.bikeDuring.has(false) && sb.ctx.bikeG.visible === true);

  const bad = measureRun({ failAt: 7, bikeVisible: false, crank: 200 });
  check('a failed render still restores pose and bike visibility', !!bad.err && bad.log.poses[bad.log.poses.length - 1] === 200 && bad.ctx.bikeG.visible === false, bad.log.poses.slice(-2));
}

// ---------------------------------------------------------------- aero.js: illustrative CdA / watts
const CSRC = [line(aero, 'METHOD'), line(aero, 'YAWK'), line(aero, 'clamp'), line(aero, 'cdOf'), fn(aero, 'calibrate'), fn(aero, 'cdaRows'), fn(aero, 'aeroRec')].join('\n');
const C = vm.runInNewContext(CSRC + '\n({METHOD,YAWK,cdOf,calibrate,cdaRows,aeroRec})');
const rows5 = () => [0, 5, 10, 15, 20].map(y => ({ yaw: y, A: 0.40 + 0.004 * y, Ar: 0.30 + 0.002 * y, Amin: 0.38 + 0.004 * y, Amax: 0.42 + 0.004 * y, n: 24 }));
const mkRes = (rows, cd) => ({ cd, rows, cda: rows[0].cda, A: rows[0].A, Amin: rows[0].Amin, Amax: rows[0].Amax, n: rows[0].n, W: rows[0].W });
{
  const power = cda => cda * 1000, rows = C.cdaRows(rows5(), 0.7, power);
  check('0° CdA is exactly assumed Cd × projected area (no helmet term)', near(rows[0].cda, 0.7 * 0.40, 1e-12), rows[0]);
  check('yaw rows count the assumed share of the extra area', near(rows[4].cda, 0.7 * (0.40 + C.YAWK * 0.08), 1e-12) && C.YAWK === 0.3, rows[4]);
  check('watts come from the supplied power model', rows.every(r => near(r.W, r.cda * 1000, 1e-9)));
  check('rows keep mean / min / max / phase count', rows[0].Amin === 0.38 && rows[0].Amax === 0.42 && rows[0].n === 24);
  check('assumed Cd stays inside 0.62–0.82', near(C.cdOf(5), 0.62) && near(C.cdOf(70), 0.82) && near(C.cdOf(30), 0.70), [C.cdOf(5), C.cdOf(30), C.cdOf(70)]);

  check('no fixed helmet CdA function or constants left', !/function helmetD\b/.test(aero) && !/-\.009|-\.004|\+h\.d\b/.test(aero));
  const recOf = helmet => C.aeroRec(mkRes(rows, 0.7), { pos: 'drops', helmet, torso: 30, v: 40 }, null, '2026-12-16');
  const road = recOf('road'), tt = recOf('tt'), ar = recOf('aero');
  check('same areas give the same CdA and watts whatever the helmet', road.cda === tt.cda && tt.cda === ar.cda && road.W === tt.W && JSON.stringify(road.yaw) === JSON.stringify(tt.yaw), [road.cda, tt.cda, ar.cda]);
  check('record carries the method version, phases and min / max', road.m === C.METHOD && road.m === 2 && road.phases === 24 && road.Amin === 0.38 && road.Amax === 0.42 && road.A === 0.4, road);
  check('record: parametric model has no scan or scale source', road.scan === null && road.scale === null && road.frontA === null);
  const cam = C.aeroRec(mkRes(rows, 0.7), { pos: 'aero', helmet: 'tt', torso: 16, v: 45 }, { kind: 'cam', frontA: 0.3456, scaleSrc: 'ref' }, '2026-12-16');
  check('record: scan kind, silhouette area and scale source are saved', cam.scan === 'cam' && cam.frontA === 0.346 && cam.scale === 'ref', cam);
  check('record: imported scan has no scale source', C.aeroRec(mkRes(rows, 0.7), { v: 40 }, { kind: 'file', frontA: null }, 'd').scale === null);

  const src = rows5(), snap = JSON.stringify(src), cal = C.calibrate(src, 0.36);
  check('scan calibration scales the rider area to the photo silhouette', near(cal[0].Ar, 0.36) && near(cal[0].A, 0.46) && near(cal[0].Amin, 0.44) && near(cal[0].Amax, 0.48), cal[0]);
  check('scan calibration does not touch the cached measurement', JSON.stringify(src) === snap);
  check('no silhouette area: rows unchanged', C.calibrate(src, null) === src && C.calibrate(src, 0) === src);
}
{ // baselines saved by the older method (8 phases + helmet bonus) are not compared against the new numbers
  const SSRC = ['LS', 'CID', 'aKey', 'aGet', 'aSet', 'METHOD'].map(n => line(aero, n)).join('\n') + '\n' + aero.match(/^let BASE=.*$/m)[0] + '\nBASE';
  const base = v => vm.runInNewContext(SSRC, { ST: { clientId: 'cA' }, localStorage: store({ 'bf.aeroBase.cA': JSON.stringify(v), 'bf.aeroBase.cB': '{"m":2,"cda":0.9}' }) });
  check('old-method baseline is ignored', base({ cda: 0.3 }) === null);
  check('current-method baseline is kept (still per client)', base({ m: 2, cda: 0.31 }).cda === 0.31);
}

// ---------------------------------------------------------------- scan.js: known-length reference
const SSRC = [line(scan, 'VIEWS'), line(scan, 'mid'), line(scan, 'isFront'), fn(scan, 'maskBox'), fn(scan, 'parseRef'), fn(scan, 'refScale'),
  fn(scan, 'setRef'), fn(scan, 'setViewYaw'), fn(scan, 'removeView'), fn(scan, 'primaryFront'), fn(scan, 'rescale')].join('\n');
function scanEnv({ refMm = '400', ref = 'L', built = false } = {}) {
  const env = { vals: { scRefMm: refMm, scRef: ref }, lists: 0, msgs: [] };
  const api = vm.runInNewContext(SSRC + '\n({VIEWS,parseRef,refScale,setRef,setViewYaw,removeView,primaryFront,rescale})', {
    $: id => ({ value: env.vals[id] }), T: x => x, A: { P: { trunk: 0.6 }, SCAN: built ? { kind: 'cam' } : null },
    list: () => { env.lists++; }, st: m => { env.msgs.push(m); },
  });
  return Object.assign(env, api);
}
function view(yaw, extra = {}) { // 40×40 mask, rider in rows 5–34; wrists 20 px apart, elbows 30 px, torso 15 px
  const w = 40, h = 40, mask = new Uint8Array(w * h);
  for (let y = 5; y <= 34; y++) for (let x = 10; x < 30; x++) mask[y * w + x] = 1;
  const lm = Array.from({ length: 33 }, () => ({ x: 20, y: 20, v: 1 }));
  const front = Math.abs(yaw) < 25 || Math.abs(yaw) > 155;
  lm[11] = { x: front ? 12 : 20, y: 10 }; lm[12] = { x: front ? 28 : 20, y: 10 };
  lm[13] = { x: 5, y: 18 }; lm[14] = { x: 35, y: 18 }; lm[15] = { x: 10, y: 22 }; lm[16] = { x: 30, y: 22 };
  lm[23] = { x: front ? 16 : 20, y: 25 }; lm[24] = { x: front ? 24 : 20, y: 25 };
  return { mask, w, h, lm, yaw, ...extra };
}
{
  const E = scanEnv();
  const P = (mm, px) => E.parseRef(mm, px);
  check('reference: both blank means no reference', P('', '') === null && P(null, undefined) === null && P('  ', '') === null);
  check('reference: positive finite numbers are accepted', P('420', '315.5').mm === 420 && P('420', '315.5').px === 315.5 && P(300, 200).mm === 300);
  const bad = [['0', '200'], ['420', '0'], ['-5', '200'], ['420', '-1'], ['abc', '200'], ['420', 'NaN'], ['Infinity', '200'], ['420', '1e999'], ['420', ''], ['', '200'], [' ', '200']];
  check('reference: zero, negative, non-numeric, infinite or half-filled is invalid', bad.every(([a, b]) => P(a, b) && P(a, b).err === true), bad.filter(([a, b]) => !(P(a, b) && P(a, b).err)));
  check('scale = length ÷ pixel span', near(E.refScale({ mm: 420, px: 300 }, 1).s, 0.0014, 1e-12));
  check('pixel span is in original-photo pixels (downscaled photo)', near(E.refScale({ mm: 420, px: 300 }, 0.5).s, 0.0028, 1e-12) && near(E.refScale({ mm: 420, px: 300 }).s, 0.0014, 1e-12));
  check('refScale passes "none" and "invalid" through', E.refScale(null, 1) === null && E.refScale({ err: true }, 1).err === true);
}
{
  const E = scanEnv(), f1 = view(0), f2 = view(180), side = view(90);
  E.VIEWS.push(f1, f2, side); E.rescale();
  check('no reference: hand-width fallback, labelled as such', near(f1.s, 0.4 / 20) && f1.src === 'wrist' && f1.refErr === false && !f1.err, [f1.s, f1.src]);
  check('side view has no scale source of its own', side.src === '' && near(side.s, (0.6 / 15 + 0.02) / 2), [side.s, side.src]);

  E.setRef(f1, '600', '200');
  check('valid reference sets that photo\'s scale', near(f1.s, 0.003, 1e-12) && f1.src === 'ref' && f1.refErr === false, [f1.s, f1.src]);
  check('references are independent: the other front photo keeps its fallback', near(f2.s, 0.02) && f2.src === 'wrist' && f2.ref == null, [f2.s, f2.src]);
  E.VIEWS.reverse(); E.rescale(); // order: side, f2 (fallback), f1 (reference)
  check('a referenced front photo is the primary one even if it is not first', E.primaryFront(E.VIEWS) === f1 && near(side.s, (0.6 / 15 + 0.003) / 2), side.s);

  E.setRef(f2, '1000', '100');
  check('second photo takes its own reference without touching the first', near(f2.s, 0.01) && f2.src === 'ref' && near(f1.s, 0.003, 1e-12));

  for (const [mm, px] of [['0', '200'], ['-600', '200'], ['600', '0'], ['600', '']]) {
    E.setRef(f1, mm, px);
    if (!(near(f1.s, 0.02) && f1.src === 'wrist' && f1.refErr === true)) { check('invalid reference falls back to hand width and is flagged: ' + mm + ' / ' + px, false, [f1.s, f1.src, f1.refErr]); }
  }
  check('invalid reference falls back to hand width and is flagged', near(f1.s, 0.02) && f1.src === 'wrist' && f1.refErr === true, [f1.s, f1.src, f1.refErr]);
  check('raw input is kept so the fields can be redrawn', f1.refIn.mm === '600' && f1.refIn.px === '');
  E.setRef(f1, '', '');
  check('emptying both fields removes the reference without an error', f1.ref === null && f1.refErr === false && f1.src === 'wrist' && near(f1.s, 0.02));

  E.setViewYaw(f2, 0);
  check('changing a photo\'s angle clears its reference', f2.ref === null && f2.refIn === null && f2.src === 'wrist' && near(f2.s, 0.02) && f2.yaw === 0, [f2.ref, f2.src, f2.s]);
  E.setRef(f2, '1000', '100'); E.setViewYaw(f2, 90);
  check('a photo turned into a side view has no reference and no source', f2.ref === null && f2.src === '' && !E.VIEWS.some(v => v.src === 'ref'));
}
{
  const E = scanEnv({ refMm: '300', ref: 'PW' }), f = view(0), side = view(90);
  E.VIEWS.push(f, side); E.rescale();
  check('elbow-width fallback is labelled as elbow', near(f.s, 0.3 / 30) && f.src === 'elbow', [f.s, f.src]);
  E.setRef(f, '900', '100');
  check('side view follows the referenced front photo', near(side.s, (0.04 + 0.009) / 2), side.s);
  E.removeView(f);
  check('removing the photo removes its reference and rescales the rest', E.VIEWS.length === 1 && f.ref === null && near(side.s, 0.04) && E.primaryFront(E.VIEWS) === null, [E.VIEWS.length, side.s]);
}
{
  const E = scanEnv(), f = view(0);
  E.VIEWS.push(f); E.rescale(); const n = E.lists;
  E.setRef(f, '600', '');
  check('typing the first of the two fields does not redraw the list', E.lists === n && f.ref.err === true && f.src === 'wrist');
  E.setRef(f, '600', '200');
  check('completing the pair applies the reference', E.lists === n + 1 && f.src === 'ref' && near(f.s, 0.003, 1e-12));
  E.setRef(f, '600', '');
  check('breaking a working reference falls back at once', E.lists === n + 2 && f.src === 'wrist' && f.refErr === true);

  const d = view(0, { pxk: 0.5 }); E.VIEWS.push(d); E.setRef(d, '600', '200');
  check('downscaled photo: scale uses the analysed-pixel ratio', near(d.s, 0.006, 1e-12) && d.src === 'ref', d.s);
  const fixed = view(0, { scale: 0.005 }); E.VIEWS.push(fixed); E.rescale();
  check('views with a preset scale are left alone', fixed.s === 0.005 && fixed.src === '');
  check('no "rebuild" prompt before a model is built', E.msgs.length === 0, E.msgs);

  const B = scanEnv({ built: true }), fb = view(0); B.VIEWS.push(fb); B.setRef(fb, '600', '200');
  check('after a model is built, a scale change asks for a rebuild', B.msgs.length === 1 && /3D/.test(B.msgs[0]), B.msgs);
  check('build() hands the primary front photo\'s scale source to the aero page', /primaryFront\(vs\)/.test(fn(scan, 'build')) && /scaleSrc:fr\.src/.test(fn(scan, 'build')));
}

// ---------------------------------------------------------------- labels, translations and the Fit report
const D = vm.runInNewContext(obj(aero, 'D') + '\nD'), DICT = vm.runInNewContext(obj(scan, 'DICT') + '\nDICT'), ALL = { ...D, ...DICT };
const has2 = (dict, k) => Array.isArray(dict[k]) && dict[k].length === 2 && dict[k].every(s => typeof s === 'string' && s.trim());
const lits = (src, f) => [...src.matchAll(new RegExp('\\b' + f + "\\('([^'\\\\]*)'\\)", 'g'))].map(m => m[1]);
{
  const dataT = [...page.matchAll(/data-t>([^<]+)</g)].map(m => m[1].trim());
  const miss = dataT.filter(k => !has2(ALL, k));
  check('aero.html: every translatable text has English and Japanese', dataT.length > 40 && miss.length === 0, miss);
  const missTr = [...new Set(lits(aero, 'tr'))].filter(k => !has2(D, k));
  check('aero.js: every tr() string has English and Japanese', missTr.length === 0, missTr);
  const missT = [...new Set(lits(scan, 'T'))].filter(k => !has2(ALL, k));
  check('scan.js: every T() string has English and Japanese', missT.length === 0, missT);
  const SCALEN = vm.runInNewContext(line(aero, 'SCALEN') + '\nSCALEN');
  check('scale-source labels exist for reference, hand and elbow, in three languages', ['ref', 'wrist', 'elbow'].every(k => has2(D, SCALEN[k])), SCALEN);
  check('fallback labels say fallback; reference label states the single-plane limit', /fallback/.test(D[SCALEN.wrist][0]) && /fallback/.test(D[SCALEN.elbow][0]) && /plane/.test(D[SCALEN.ref][0]));

  const kC = '示意 CdA（0°，未驗證）', kNote = [...page.matchAll(/class="note assume" data-t>([^<]+)</g)].map(m => m[1])[0] || '';
  check('aero page: CdA tile is labelled illustrative and unvalidated', page.includes('data-t>' + kC + '<') && /illustrative/i.test(D[kC][0]) && /unvalidated/i.test(D[kC][0]));
  check('aero page: results carry the assumptions note (CdA, watts, yaw; not measured drag)', has2(D, kNote) && /CdA/.test(D[kNote][0]) && /watts/.test(D[kNote][0]) && /yaw/.test(D[kNote][0]) && /not measured drag/.test(D[kNote][0]) && /CFD/.test(D[kNote][0]), kNote);
  check('aero page: watts label and table headers are illustrative', aero.includes("tr(' 的示意耗功（未驗證）')") && /illustrative/.test(D[' 的示意耗功（未驗證）'][0]) && aero.includes("tr('示意 CdA')") && aero.includes("tr('示意耗功')"));
  check('aero page: animation legend says it is not CFD', /not CFD/.test(D['示意動畫，不是 CFD'][0]) && fn(aero, 'legend').includes("tr('示意動畫，不是 CFD')"));
  check('aero page: 0° tile shows mean with min and max', page.includes('id="kAr"') && fn(aero, 'show').includes('R.Amin') && fn(aero, 'show').includes('R.Amax') && /mean/.test(D['投影面積（0°，平均）'][0]));
  const method = [...page.matchAll(/<p class="note" data-t>([^<]+)</g)].map(m => m[1]).join('\n');
  check('method text: 24 phases, no fixed helmet CdA, assumed Cd', /24 個等間隔/.test(method) && /不再另外加減固定的 CdA/.test(method) && /假設值/.test(method));
  check('scan card: reference note states the single-plane limit and the fallback', /平面準確/.test(method) && /備援比例/.test(method) && /透視/.test(method));
  check('no "estimated CdA", fixed helmet advantage or "measured" wording left in the aero page', !/CdA 估算|Est\. CdA|推定 CdA|實測|Measured|優勢/.test(aero + scan + page));
}
{
  const I18N = (() => { const w = {}; vm.runInNewContext(read('i18n.js'), { window: w }); return w.I18N; })();
  const HSRC = fn(html, 'aeroHtml');
  const rep = (rec, lang) => vm.runInNewContext(HSRC + '\naeroHtml()', {
    S: { clientId: 'cA' }, localStorage: store({ 'bf.aero.cA': JSON.stringify(rec) }), esc: x => String(x),
    tr: s => (lang == null ? s : (I18N[s] && I18N[s][lang]) || s),
  });
  const rows = C.cdaRows(rows5(), 0.7, cda => cda * 500);
  const rec = (scanInfo, n = 24) => { const r = rows.map(o => ({ ...o, n })); return JSON.parse(JSON.stringify(C.aeroRec(mkRes(r, 0.7), { pos: 'drops', helmet: 'aero', torso: 30, v: 40 }, scanInfo, '2026-12-16'))); };
  const zh = rep(rec(null));
  check('report: projected area with phase count, min and max', zh.includes('0.400') && zh.includes('24') && zh.includes('0.380') && zh.includes('0.420'), zh);
  check('report: CdA and watts are labelled illustrative / unvalidated', zh.includes('示意 CdA（未驗證假設） 0.280') && zh.includes('示意耗功') && !/CdA <b>/.test(zh), zh);
  check('report: yaw table header is labelled illustrative', zh.includes('<th class="num">示意 CdA（未驗證）</th>') && zh.includes('<td>20°</td>'));
  check('report: note covers yaw, not measured drag, animation not CFD', /各偏航角的數值只是示意/.test(zh) && /不是量測到的阻力/.test(zh) && /氣流動畫同樣只是示意，不是 CFD/.test(zh));
  check('report: parametric model shows no scale source', !zh.includes('比例來源'));
  const zr = rep(rec({ kind: 'cam', frontA: 0.345, scaleSrc: 'ref' })), zw = rep(rec({ kind: 'cam', frontA: 0.345, scaleSrc: 'wrist' })), ze = rep(rec({ kind: 'cam', frontA: 0.345, scaleSrc: 'elbow' }));
  check('report: known-length reference is named with its single-plane limit', zr.includes('比例來源：已知長度參考（只在參考物所在的平面準確）') && zr.includes('照片輪廓面積 0.345'), zr);
  check('report: hand / elbow fallback is named as a fallback', zw.includes('比例來源：雙手寬備援') && ze.includes('比例來源：兩肘寬備援'));
  const st = rep(rec({ kind: 'cam', frontA: 0.345, scaleSrc: 'ref' }, 1));
  check('report: static scan shows no pedal-stroke range', !st.includes('個曲柄位置'));
  const odd = rep({ ...rec(null), scan: 'cam', scale: '<img src=x>' }), proto = rep({ ...rec(null), scan: 'cam', scale: 'constructor' });
  check('report: unknown scale source is not printed', !odd.includes('比例來源') && !odd.includes('<img') && !proto.includes('比例來源'));
  const old = rep({ date: '2026-12-01', pos: 'drops', helmet: 'aero', A: 0.4, cda: 0.301, v: 40, W: 200, yaw: [] });
  check('report: a record saved by the older page still renders, with the new labels', old.includes('0.301') && old.includes('示意 CdA') && /不是量測到的阻力/.test(old));

  const keys = [...new Set(lits(HSRC, 'tr'))], SN = ['已知長度參考（只在參考物所在的平面準確）', '雙手寬備援（AI 關節點，較粗略）', '兩肘寬備援（AI 關節點，較粗略）'];
  const miss = [...keys, ...SN].filter(k => !has2(I18N, k));
  check('report: every string has English and Japanese in i18n.js', keys.length >= 10 && miss.length === 0, miss);
  const en = rep(rec({ kind: 'cam', frontA: 0.345, scaleSrc: 'wrist' }), 0), ja = rep(rec({ kind: 'cam', frontA: 0.345, scaleSrc: 'ref' }), 1);
  check('report (English): illustrative, unvalidated, fallback, not measured drag, not CFD', /Illustrative CdA \(unvalidated assumption\)/.test(en) && /illustrative power/.test(en) && /hand-width fallback/.test(en) && /not measured drag/.test(en) && /not CFD/.test(en) && /yaw/.test(en) && !/[一-鿿]/.test(en), en);
  check('report (Japanese): 参考 / 未検証 / 基準 / CFD ではありません', /参考 CdA（未検証の仮定）/.test(ja) && /既知の長さの基準/.test(ja) && /実測の抗力ではありません/.test(ja) && /CFD ではありません/.test(ja), ja);
  check('aero page and report use the same scale-source labels', SN.every(k => has2(D, k)) && SN.every(k => HSRC.includes(k)));
}

console.log(fail ? '\n' + fail + ' FAILED' : '\nall passed');
process.exit(fail ? 1 : 0);
