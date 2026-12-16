// v1.60 ride import (ride-import.js): file gate, columns with missing values kept missing, grade from altitude, steady-window
// extraction (every rejection reason, time weighting, no overlap, merging of one sustained effort), the 200-row limit, rows that
// the real field estimator (field.js) parses and fits, scope / demo guard, chart decimation, dictionary, and no storage / network.
// Run: node tests/ride-import.cjs   (no dependencies; exits non-zero on failure)
const fs = require('node:fs'), path = require('node:path');
const R = require('../ride-import.js'), F = require('../field.js');
const src = fs.readFileSync(path.join(__dirname, '..', 'ride-import.js'), 'utf8');

let fail = 0;
function check(name, cond, info) {
  console.log((cond ? 'ok   ' : 'FAIL ') + name + (cond ? '' : '  →  ' + JSON.stringify(info)));
  if (!cond) fail++;
}
const near = (a, b, e) => Math.abs(a - b) <= e;
const YES = [true, true, true, true, true, true];
// synthetic 1 Hz ride from blocks {n, v, p, c, hr, slope %, g (direct), dt, noAlt, gapAfter}; values may be functions of k
function ride(blocks) {
  const rows = [];
  let t = 0, h = 100;
  for (const b of blocks) {
    for (let k = 0; k < b.n; k++) {
      const f = (x, d) => (typeof x === 'function' ? x(k) : x === undefined ? d : x);
      const v = f(b.v, 36), p = f(b.p, 200), slope = f(b.slope, 0), dt = f(b.dt, 1);
      rows.push({ t, v, p, c: f(b.c, 90), hr: f(b.hr, 140), h: b.noAlt ? null : h, g: b.g === undefined ? null : f(b.g) });
      h += (v || 0) / 3.6 * dt * slope / 100; t += dt;
    }
    t += b.gapAfter || 0;
  }
  return rows;
}
const run = blocks => R.analyze(ride(blocks));
const thrown = f => { try { f(); return null; } catch (e) { return e; } };

// ---------------------------------------------------------------- dictionary, constants, static guarantees
{
  const bad = Object.entries(R.T).filter(([, v]) => !(Array.isArray(v) && v.length === 3 && v.every(s => typeof s === 'string' && s.trim()))).map(x => x[0]);
  check('dictionary: every key has zh, en and ja', bad.length === 0, bad);
  const ph = s => (s.match(/\{\d+\}/g) || []).sort().join();
  const mism = Object.keys(R.T).filter(k => !(ph(R.T[k][0]) === ph(R.T[k][1]) && ph(R.T[k][1]) === ph(R.T[k][2])));
  check('dictionary: the same placeholders in all three languages', mism.length === 0, mism);
  const need = R.ERRS.map(c => 'e.' + c).concat(R.REASONS.map(c => 'r.' + c), ['none', 'many', 'wind', 'level', 'row', 'demo', 'stale', 'nofield', 'cancel'].map(c => 't.' + c),
    ['direct', 'alt', 'mixed', 'none'].map(c => 'g.' + c));
  check('dictionary: every error, rejection, transfer status and grade source has a text', need.every(k => R.T[k]), need.filter(k => !R.T[k]));
  check('thresholds are called app heuristics in all three languages', /heuristics/.test(R.T.rule[1]) && /經驗值/.test(R.T.rule[0]) && /目安/.test(R.T.rule[2]));
  check('example CSV header is exactly the documented columns', R.HEADER === 'time_s,speed_kmh,power_w,cadence_rpm,heart_rate_bpm,altitude_m,grade_pct');
  check('field limits mirrored exactly (km/h, W, wind, 200 rows)', JSON.stringify(R.DEF) === JSON.stringify({ KMH: F.LIMITS.KMH, W: F.LIMITS.W, WIND: F.LIMITS.WIND, MAX_N: F.LIMITS.MAX_N }));
  check('no storage writes, uploads or external URLs in the source',
    !/localStorage\.(setItem|removeItem)|sessionStorage|indexedDB|document\.cookie|fetch\(|XMLHttpRequest|sendBeacon|WebSocket|https?:\/\//.test(src));
  check('browser global and CommonJS export', /window\.RideImport = api/.test(src) && typeof R.init === 'function' && R.init(null, 'en', null) === null);
  check('fmtT', R.fmtT(0) === '0:00' && R.fmtT(65) === '1:05' && R.fmtT(3725) === '1:02:05');
}

// ---------------------------------------------------------------- file gate and parser error codes
{
  const M = R.MAX_BYTES;
  check('file gate: .fit / .csv (any case) up to 20 MiB', M === 20 * 1024 * 1024 && R.checkFile('a.FIT', 10) === '' && R.checkFile('ride.csv', M) === '');
  check('file gate: other types, empty and oversize files refused', R.checkFile('a.gpx', 10) === 'type' && R.checkFile('fit', 10) === 'type' && R.checkFile('a.csv', 0) === 'empty' && R.checkFile('a.fit', M + 1) === 'size');
  const mk = c => { const e = new Error(c); e.code = c; return e; };
  check('parser codes map to texts, unknown codes do not leak', ['format', 'size', 'crc', 'headers', 'time', 'empty', 'row'].every(c => R.errCode(mk(c)) === c) &&
    R.errCode(mk('weird')) === 'unknown' && R.errCode(new Error('x')) === 'unknown' && R.errCode(null) === 'unknown');
}

// ---------------------------------------------------------------- columns
{
  const e1 = thrown(() => R.prepare([])), e2 = thrown(() => R.prepare([{ t: 0 }, { t: 0 }])), e3 = thrown(() => R.prepare([{ t: 0 }, { t: 'x' }]));
  check('prepare: empty → empty, non-increasing or non-numeric time → time', e1 && e1.code === 'empty' && e2 && e2.code === 'time' && e3 && e3.code === 'time');
  const D = R.prepare([{ t: 0, v: 30, p: null, c: null, hr: 120, h: null, g: null }, { t: 1, v: null, p: 200, c: 85, hr: null, h: 5, g: 0.5 }, { t: 2, v: -3, p: -1, c: 80, hr: 121, h: 5, g: null }]);
  check('prepare: missing (and negative speed / power) stay NaN, never 0', isNaN(D.p[0]) && isNaN(D.v[1]) && isNaN(D.v[2]) && isNaN(D.p[2]) && isNaN(D.c[0]) && D.p[1] === 200 && D.g[1] === 0.5);
}

// ---------------------------------------------------------------- grade
{
  const D = R.prepare(ride([{ n: 120, slope: 2 }]));
  check('altitude grade: a constant 2 % climb is recovered from altitude over distance', D.gSrc === 'alt' && near(D.ga[60], 2, 1e-6) && near(D.ge[60], 2, 1e-6), D.ga[60]);
  check('altitude grade: the ride start (one-sided window) still has a grade', near(D.ga[0], 2, 1e-6));
  const Dd = R.prepare(ride([{ n: 60, slope: 3, g: 0 }]));
  check('direct grade wins over altitude', Dd.gSrc === 'direct' && Dd.ge[30] === 0 && near(Dd.ga[30], 3, 1e-6));
  check('mixed and no grade sources', R.prepare(ride([{ n: 60, g: k => (k < 30 ? 0 : null) }])).gSrc === 'mixed' && R.prepare(ride([{ n: 60, noAlt: true }])).gSrc === 'none');
  const Dg = R.prepare(ride([{ n: 60, gapAfter: 30 }, { n: 60 }]));
  check('altitude grade: distance is not carried across a data gap', Dg.seg[60] === Dg.seg[59] + 1 && Dg.dist[60] === Dg.dist[59]);
}

// ---------------------------------------------------------------- steady windows: accept, merge, time weighting
{
  const r = run([{ n: 600 }, { n: 1 }]);
  check('10 min steady flat effort: one segment (20 windows merged, no pseudoreplication)', r.ex.wins.length === 20 && r.ex.segs.length === 1 && r.ex.segs[0].nWin === 20, r.ex.segs.length);
  const s = r.ex.segs[0];
  check('segment means: speed, power, cadence, HR, grade, duration, timestamps', near(s.v, 36, 1e-9) && near(s.p, 200, 1e-9) && near(s.c, 90, 1e-9) && near(s.hr, 140, 1e-9) &&
    near(s.g, 0, 1e-9) && s.gKnown && s.dur === 600 && s.t0 === 0 && s.t1 === 600);
  const w = r.ex.wins;
  check('windows never overlap', w.every((x, i) => !i || x.t0 >= w[i - 1].t1));

  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5;
  const rn = run([{ n: 300, v: () => 36 * (1 + 0.01 * rnd()), p: () => 220 * (1 + 0.2 * rnd()) }, { n: 1 }]);
  check('realistic noise (±0.5 % speed, ±10 % power) is accepted as one segment', rn.ex.wins.length === 10 && rn.ex.segs.length === 1, rn.ex.rej);

  const tw = [];
  for (let k = 0, t = 0; k < 160; k++) { const odd = k % 2 === 1; tw.push({ t, v: 36, p: odd ? 220 : 180, c: null, hr: null, h: 100, g: null }); t += odd ? 3 : 1; }
  const rt = R.analyze(tw);
  check('time-weighted means (180 W held 1 s, 220 W held 3 s → 210 W, not 200 W)', rt.ex.segs.length === 1 && near(rt.ex.segs[0].p, 210, 1e-9), rt.ex.segs.map(x => x.p));
  check('cadence / HR missing in a window → null, not 0', rt.ex.segs[0].c === null && rt.ex.segs[0].hr === null);

  const rm = run([{ n: 90 }, { n: 90, v: 36.5, p: 205 }, { n: 91, p: 300 }]);
  check('merge: adjoining similar windows merge (≤ 1 km/h, ≤ 5 % power), a different effort does not',
    rm.ex.segs.length === 2 && rm.ex.segs[0].nWin === 6 && near(rm.ex.segs[0].v, 36.25, 1e-9) && near(rm.ex.segs[0].p, 202.5, 1e-9) && rm.ex.segs[1].nWin === 3 && near(rm.ex.segs[1].p, 300, 1e-9),
    rm.ex.segs.map(x => [x.nWin, x.v, x.p]));
}

// ---------------------------------------------------------------- every rejection reason
{
  // bad = sample index of a one-sample defect: no accepted window may contain it; otherwise every window must be rejected
  const rej = (blocks, why, bad) => {
    const r = run(blocks);
    return { r, ok: r.ex.rej[why] > 0 && (bad === undefined ? r.ex.wins.length === 0 : r.ex.wins.every(w => !(w.i0 <= bad && bad < w.i1))) };
  };
  const g = run([{ n: 60, gapAfter: 20 }, { n: 60 }]);
  check('gap: no window spans a data gap, the efforts on either side stay separate', g.ex.rej.gap > 0 && g.ex.wins.length === 2 && g.ex.segs.length === 2 &&
    g.ex.wins.every(w => w.t1 <= 60 || w.t0 >= 80), g.ex.wins.map(w => [w.t0, w.t1]));
  check('gap: missing speed', rej([{ n: 61, v: k => (k === 20 ? null : 36) }], 'gap', 20).ok);
  check('stop: any speed below the field minimum', rej([{ n: 61, v: k => (k === 20 ? 5 : 36) }], 'stop', 20).ok);
  const pm = rej([{ n: 61, p: k => (k === 30 ? null : 200) }], 'power', 30);
  check('power: one missing power sample rejects its windows (not read as 0)', pm.ok && isNaN(pm.r.D.p[30]));
  check('power: mean below the field minimum', rej([{ n: 61, p: 20 }], 'power').ok);
  check('range: mean speed above the field maximum', rej([{ n: 61, v: 95 }], 'range').ok);
  check('accel: a 5 km/h rise in 30 s', rej([{ n: 61, v: k => 30 + k / 6 }], 'accel').ok);
  check('accel: braking', rej([{ n: 61, v: k => 40 - k / 6 }], 'accel').ok);
  const cl = run([{ n: 121, slope: 3 }]);
  check('slope: a 3 % climb from altitude', cl.ex.rej.slope > 0 && cl.ex.wins.length === 0, cl.ex.rej);
  const gentle = run([{ n: 121, slope: 0.4 }]);
  check('slope: 0.4 % is under the mean-grade threshold and reported', gentle.ex.segs.length === 1 && near(gentle.ex.segs[0].g, 0.4, 1e-6));
  const bump = run([{ n: 91, g: k => (k >= 10 && k < 15 ? 3 : k >= 15 && k < 20 ? -3 : 0) }]);
  check('slope: a local climb inside a level-on-average window is rejected', bump.ex.rej.slope === 4 && bump.ex.wins.length === 2 && bump.ex.wins.every(w => w.t1 <= 10 || w.t0 >= 20), bump.ex.wins.map(w => [w.t0, w.t1]));
  check('pvar: power alternating 100 / 300 W', rej([{ n: 61, p: k => (k % 2 ? 300 : 100) }], 'pvar').ok);
  check('vvar: speed alternating 34 / 38 km/h', rej([{ n: 61, v: k => (k % 2 ? 38 : 34) }], 'vvar').ok);
  check('no speed or no power at all: no candidates, chart data still prepared', (() => { const r = run([{ n: 120, p: null }]); return r.ex.nCand === 0 && !r.D.hasP && r.D.hasV; })());
}

// ---------------------------------------------------------------- unknown grade, rows for the estimator, 200-row limit
{
  const u = run([{ n: 121, noAlt: true }]);
  check('unknown grade: windows kept, marked unknown, grade null', u.ex.segs.length === 1 && u.ex.segs[0].gKnown === false && u.ex.segs[0].g === null);
  check('unknown grade: transfer needs the explicit level confirmation', R.buildRows(u.ex.segs, [true], [''], false).code === 'level' && R.buildRows(u.ex.segs, [true], [''], true).ok);

  const segs = run([{ n: 61 }, { n: 20, v: 0, p: 0 }, { n: 61, v: 25, p: 120 }]).ex.segs;
  check('rows: none selected / bad wind / tailwind not below speed / out of range', R.buildRows(segs, [false, false], [], false).code === 'none' &&
    R.buildRows(segs, [true, true], ['9', ''], false).code === 'wind' && R.buildRows(segs, [true, true], ['x', ''], false).code === 'wind' &&
    R.buildRows(segs, [false, true], ['', '-7.5'], false).code === 'wind' && R.buildRows([{ v: 95, p: 200, gKnown: true }], [true], [''], false).code === 'row');
  const b = R.buildRows(segs, [true, true], ['-1.5', ''], false), p = F.parse(b.text);
  check('rows: only selected segments, signed wind kept, parsed by the real estimator without errors', b.ok && b.n === 2 && p.errors.length === 0 && p.rows.length === 2 &&
    p.rows[0].kmh === 36 && p.rows[0].w === 200 && p.rows[0].wind === -1.5 && p.rows[1].kmh === 25 && p.rows[1].wind === 0, b.text);

  const blocks = [];
  for (let i = 0; i < 210; i++) blocks.push({ n: 30, p: i % 2 ? 250 : 150 });
  blocks.push({ n: 1 });
  const big = run(blocks).ex.segs, sel = R.defaultSel(big);
  check('200-row limit: 210 distinct segments found, the first 200 preselected', big.length === 210 && sel.filter(Boolean).length === 200 && sel[199] && !sel[200]);
  check('200-row limit: selecting all is refused; 200 rows parse in the estimator', R.buildRows(big, big.map(() => true), [], false).code === 'many' &&
    (() => { const x = R.buildRows(big, sel, [], false), q = F.parse(x.text); return x.ok && q.rows.length === 200 && q.errors.length === 0; })());
}

// ---------------------------------------------------------------- end to end: ride → segments → field.js estimate
{
  const model = kmh => { const vg = kmh / 3.6; return (0.5 * 1.2 * 0.3 * vg * vg + 5) * vg / 0.975; };
  const blocks = [];
  [25, 30, 35, 40, 45].forEach(k => blocks.push({ n: 60, v: k, p: model(k) }, { n: 20, v: 0, p: 0 }));
  const r = run(blocks), segs = r.ex.segs;
  check('end to end: one merged segment per steady speed, stops rejected', segs.length === 5 && segs.every((s, i) => s.nWin === 2 && near(s.v, 25 + 5 * i, 1e-9)) && r.ex.rej.stop > 0, segs.map(s => [s.v, s.nWin]));
  const b = R.buildRows(segs, R.defaultSel(segs), [], false), a = F.analyze({ text: b.text, rho: 1.2, pm: 'crank', eff: 0.975, confirm: YES });
  check('end to end: the estimator recovers the known CdA 0.30 and F0 5 N', a.ok && near(a.fit.cda, 0.3, 0.002) && near(a.fit.f0, 5, 0.3), a.errors || (a.fit && [a.fit.cda, a.fit.f0]));
}

// ---------------------------------------------------------------- scope and demo guard
{
  const A = { cid: 'a', disc: 'race' }, ui = { demo: false, scope: A };
  check('scope: matching client and discipline', R.scopeCode(ui, { cid: 'a', disc: 'race', name: 'x' }, 'a|race') === '');
  check('scope: no estimator, demo estimator', R.scopeCode(null, A) === 'nofield' && R.scopeCode({ demo: true, scope: A }, A) === 'demo');
  check('scope: other client, other discipline, workbench cleared', R.scopeCode(ui, { cid: 'b', disc: 'race' }) === 'stale' && R.scopeCode(ui, { cid: 'a', disc: 'tt' }) === 'stale' && R.scopeCode(ui, null) === 'stale');
  check('scope: unscoped page refuses once the workbench has a client', R.scopeCode({ demo: false, scope: null }, null, '') === '' && R.scopeCode({ demo: false, scope: null }, A, R.scopeKey(A)) === 'stale');
  check('scope: file loaded under another client is refused even if the page scope matches now', R.scopeCode(ui, A, 'b|race') === 'stale' && R.scopeCode(ui, A, R.scopeKey(A)) === '');
}

// ---------------------------------------------------------------- chart decimation and cursor lookup
{
  const n = 1000, t = [], y = [];
  for (let i = 0; i < n; i++) { t.push(i); y.push(10 + Math.sin(i / 20)); }
  y[250] = 1000;
  const r1 = R.decimate(t, y, 0, 999, 100, 5);
  check('decimate: one run, ≤ 1 triple per column, columns increasing, spike kept', r1.length === 1 && r1[0].length <= 300 && r1[0].every((v, k) => k % 3 || !k || v > r1[0][k - 3]) &&
    Math.max.apply(null, r1[0].filter((v, k) => k % 3 === 2)) === 1000);
  const yn = y.slice(); yn[500] = null;
  const r2 = R.decimate(t, yn, 0, 999, 100, 5), vals = [].concat.apply([], r2).filter((v, k) => k % 3);
  check('decimate: a missing value breaks the line and is never drawn as 0', r2.length === 2 && Math.min.apply(null, [].concat.apply([], r2.map(r => r.filter((v, k) => k % 3)))) >= 9 && vals.length > 0);
  const tg = t.map(v => (v >= 500 ? v + 30 : v));
  check('decimate: a time gap breaks the line', R.decimate(tg, y, 0, 1029, 100, 5).length === 2);
  const N = 200000, tb = new Float64Array(N), yb = new Float64Array(N);
  for (let i = 0; i < N; i++) { tb[i] = i * 0.1; yb[i] = i % 97; }
  const t0 = Date.now(), rb = R.decimate(tb, yb, 0, tb[N - 1], 800, 5), ms = Date.now() - t0;
  check('decimate: 200 000 samples → ≤ 800 columns', rb.length === 1 && rb[0].length <= 2400 && rb[0][1] === 0 && rb[0][2] === 96, ms);
  const D = R.prepare(ride([{ n: 60, gapAfter: 20 }, { n: 60 }]));
  check('cursor lookup: sample-and-hold, none inside a gap or outside the ride', R.at(D, 10.5) === 10 && R.at(D, 70) === -1 && R.at(D, 80) === 60 && R.at(D, -1) === -1 && R.at(D, 1e9) === -1);
}

// ---------------------------------------------------------------- long ride stays fast
{
  let seed = 3;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5, blocks = [];
  for (let i = 0; i < 48; i++) blocks.push({ n: 300, v: () => 30 + (i % 6) * 2 + rnd() * 0.4, p: () => 150 + (i % 6) * 30 + rnd() * 40, slope: (i % 4) - 1.5 });
  const t0 = Date.now(), r = run(blocks), ms = Date.now() - t0;
  check('4 h ride at 1 Hz analysed in < 3 s, windows non-overlapping', ms < 3000 && r.ex.wins.every((w, i) => !i || w.t0 >= r.ex.wins[i - 1].t1), ms);
}

console.log(fail ? '\n' + fail + ' FAILED' : '\nall passed');
process.exit(fail ? 1 : 0);
