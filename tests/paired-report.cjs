// v1.40 front / rear report on records that carry the paired-frame knee measurement (raw.lat.v === 1, attached by FitMeasure.commit):
// the four legacy knee rows and the legacy knee recommendations are suppressed; every other row and recommendation stays; records
// without lat (everything saved before v1.40) render exactly as before.
// Run: node tests/paired-report.cjs   (no dependencies; exits non-zero on failure)
// frSafe / frontRecs / frBlock are pulled out of index.html by name; lat comes from the real FitMeasure.kneeAdd + FitMeasure.commit.
const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const FM = require(path.join(__dirname, '..', 'measure.js'));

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
const J = x => JSON.stringify(x), rt = x => JSON.parse(J(x));

const SRC = [line('r0'), line('r1'), line('esc'), line('isTT'), line('sgn1'), fn('frSafe'), fn('frontRecs'), fn('frBlock')].join('\n');
const run = (expr, F) => vm.runInNewContext(SRC + '\n' + expr, { tr: x => x, S: { disc: 'race', bike: {} }, F });
const blk = f => run('frBlock(F)', f);
const recs = f => rt(run('frontRecs(F).map(x=>({t:x.t,w:x.w,a:x.a||"",ok:!!x.ok}))', f));

// a stored front / rear summary whose legacy values trigger every recommendation: big asymmetric knee sway, pelvis tilt and rock,
// shoulder tilt, head offset (front only)
const sum = (extra = {}) => ({ view: 'front', gate: 1, n: 60, sc: 2, scSrc: '把手寬度 L 400 mm', pel: 4.5, pelRange: 9.5, shT: -3.5, head: 8, headUp: 40,
  kL: { mean: 7, range: 43, px: 21.5 }, kR: { mean: 3, range: 17, px: 8.5 }, shW: 401, elW: 482, wrW: 403, hipW: 304, elSh: 1.2, area: .31, ...extra });

// lat through the production path: frames → FitMeasure.kneeAdd (per camera holder) → FitMeasure.commit(analysis, holders)
const P = (i, vis) => { const d = 12 * Math.sin(i / 3), v = vis;
  return { hL: { x: 400, y: 400, v }, kL: { x: 410 + d, y: 600, v }, aL: { x: 400, y: 800, v }, hR: { x: 600, y: 400, v }, kR: { x: 590 - d / 2, y: 600, v }, aR: { x: 600, y: 800, v } }; };
function withLat(s, vis, key = 'front', n = 40) {
  const F = {}; let ok = 0;
  for (let i = 0; i < n; i++) if (FM.kneeAdd(F, P(i, vis), 1000, 1000, key === 'front' ? 2 : 3, null)) ok++;
  const A = FM.commit({ n: 12, [key]: s }, { [key]: F });
  return { raw: A[key], ok };
}
const KNEE_ROWS = ['左膝側向擺動', '右膝側向擺動', '左膝平均位置', '右膝平均位置'];
const KNEE_REC = /膝/;
const rows = h => (h.match(/<tr><td>[^<]*<\/td>/g) || []).map(s => s.slice(8, -5));
const others = o => o.filter(x => !KNEE_REC.test(x.t));

// ---------------------------------------------------------------- the fixture really is what the review describes
const OLD = sum(), oldH = blk(OLD), oldR = recs(OLD);
{
  check('legacy record (no lat): all four knee rows with guessed mm values', KNEE_ROWS.every(k => rows(oldH).includes(k)) && oldH.includes('<td>左膝側向擺動</td><td class="num">43 mm</td>') && oldH.includes('<td>右膝平均位置</td><td class="num">3 mm</td>'), rows(oldH));
  check('legacy record (no lat): knee sway and knee asymmetry recommendations present, plus pelvis ×2, shoulder, head',
    oldR.filter(x => KNEE_REC.test(x.t)).length === 2 && others(oldR).length === 4, oldR.map(x => x.t));
}

// ---------------------------------------------------------------- new record, knees visible
{
  const { raw, ok } = withLat(sum(), 1);
  check('FitMeasure.commit: lat.v === 1 with a paired result on the front summary', raw.lat && raw.lat.v === 1 && ok === 40 && raw.lat.px.n === 40 && raw.lat.px.L != null && raw.lat.px.R != null, [ok, raw.lat]);
  for (const [tag, f] of [['live', raw], ['stored (JSON round trip)', rt(raw)]]) {
    const h = blk(f), o = recs(f);
    check('lat record, ' + tag + ': no legacy knee row', KNEE_ROWS.every(k => !h.includes(k)) && !h.includes('43 mm') && !h.includes('17 mm') && !h.includes('膝蓋偏離髖–踝連線'), rows(h));
    check('lat record, ' + tag + ': every other row unchanged, in order', J(rows(h)) === J(rows(oldH).filter(k => !KNEE_ROWS.includes(k))) && rows(h).length === rows(oldH).length - 4, rows(h));
    check('lat record, ' + tag + ': outside the knee rows the block is byte-identical to the legacy one',
      h === oldH.replace(/<tr><td>(左|右)膝(側向擺動|平均位置)<\/td>.*?<\/tr>/g, '').replace(/<li class="[^"]*"><b>[^<]*膝[^<]*<\/b>.*?<\/li>/g, ''), h);
    check('lat record, ' + tag + ': no knee recommendation', !o.some(x => KNEE_REC.test(x.t)), o.map(x => x.t));
    check('lat record, ' + tag + ': pelvis, shoulder and head advice intact', J(others(o)) === J(others(oldR)) && o.length === 4, o.map(x => x.t));
  }
}

// ---------------------------------------------------------------- new record, knees occluded (the case that conflicted)
{
  const { raw, ok } = withLat(sum(), .2);
  check('occluded: no frame is a pair, lat is still v 1 with no value', ok === 0 && raw.lat && raw.lat.v === 1 && raw.lat.px.n === 0 && raw.lat.px.L === null, [ok, raw.lat]);
  const h = blk(rt(raw)), o = recs(rt(raw));
  check('occluded: legacy knee rows and knee recommendations do not come back', KNEE_ROWS.every(k => !h.includes(k)) && !o.some(x => KNEE_REC.test(x.t)) && !/膝[^<]*<\/b>/.test(h), [rows(h), o.map(x => x.t)]);
  check('occluded: other advice intact', J(others(o)) === J(others(oldR)));
}

// ---------------------------------------------------------------- symmetric knees: the "roughly symmetric" verdict is a knee recommendation too
{
  const calm = { pel: 1, pelRange: 2, shT: 1, head: 2, kL: { mean: 5, range: 20, px: 10 }, kR: { mean: 4, range: 19, px: 9.5 } };
  const a = recs(sum(calm)), b = recs(withLat(sum(calm), 1).raw), hb = blk(withLat(sum(calm), 1).raw);
  check('symmetric, legacy: one "ok" knee verdict', a.length === 1 && a[0].ok && KNEE_REC.test(a[0].t), a);
  check('symmetric, lat: no verdict and no empty recommendation list', b.length === 0 && !hb.includes('<ul class="recs">'), [b, hb]);
}

// ---------------------------------------------------------------- pixel-only record (no scale) and rear camera
{
  const px = sum({ sc: null, scSrc: '' });
  check('no scale, legacy: pixel knee rows and pixel asymmetry advice', blk(px).includes('<td class="num">22 px</td>') && recs(px).some(x => KNEE_REC.test(x.t)), recs(px).map(x => x.t));
  const { raw } = withLat(sum({ sc: null, scSrc: '' }), 1);
  check('no scale, lat: neither', KNEE_ROWS.every(k => !blk(raw).includes(k)) && !recs(raw).some(x => KNEE_REC.test(x.t)) && J(others(recs(raw))) === J(others(recs(px))), recs(raw).map(x => x.t));

  const rear = sum({ view: 'rear' }), rr = withLat(sum({ view: 'rear' }), 1, 'cam3').raw, h = blk(rt(rr)), o = recs(rt(rr));
  check('rear (cam3), lat: commit attaches it, knee rows / advice gone, pelvis and shoulder advice kept, still no head rows',
    rr.lat && rr.lat.v === 1 && h.includes('<h3>後方分析</h3>') && KNEE_ROWS.every(k => !h.includes(k)) && !h.includes('頭部') && !o.some(x => KNEE_REC.test(x.t)) && J(o) === J(others(recs(rear))) && o.length === 3, [rows(h), o.map(x => x.t)]);
}

// ---------------------------------------------------------------- old reports unchanged; only lat.v === 1 switches
{
  for (const [tag, lat] of [['lat: null', null], ['lat: {}', {}], ['lat.v 2', { v: 2 }], ['lat.v "1"', { v: '1' }], ['lat: 1', 1], ['lat: "x"', 'x'], ['lat: []', []]])
    check('not a v 1 measurement (' + tag + ') → legacy output, unchanged', blk(sum({ lat })) === oldH && J(recs(sum({ lat }))) === J(oldR));
  const pre = sum(); delete pre.gate; // saved before v1.32
  const h = blk(pre), o = recs(pre);
  check('pre-v1.32 record: pixel knee rows, old-version note and pixel knee advice still rendered', h.includes('此紀錄來自舊版') && h.includes('<td>左膝側向擺動</td><td class="num">22 px</td>') && o.some(x => KNEE_REC.test(x.t)), [rows(h), o.map(x => x.t)]);
  check('malformed input still does not throw', blk(null) === '' && blk('x') === '' && typeof blk({ lat: { v: 1 } }) === 'string' && recs(null).length === 0 && recs({ lat: { v: 1 } }).length === 0);
}

console.log(fail ? '\n' + fail + ' failed' : '\nall passed');
process.exit(fail ? 1 : 0);
