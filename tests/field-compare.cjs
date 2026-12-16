// v1.60 field CdA A/B comparison (field-compare.js): snapshots of SAVED field.js results pinned to A / B, the production B − A
// calculation (CdA, % of A, regression-uncertainty overlap, aero-only power at one speed with A's air density), client +
// discipline isolation, stale-tab / other-tab refusals, demo and tampered data, deletion, the Fit report, translations, the
// aero-page card driven through a minimal fake DOM, and (once wired) the hooks in index.html / aero.html.
// Run: node tests/field-compare.cjs   (no dependencies; exits non-zero on failure)
const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const F = require('../field.js'), FC = require('../field-compare.js');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const src = read('field-compare.js'), fieldSrc = read('field.js'), html = read('index.html'), page = read('aero.html');

let fail = 0, skip = 0;
function check(name, cond, info) {
  console.log((cond ? 'ok   ' : 'FAIL ') + name + (cond ? '' : '  →  ' + JSON.stringify(info)));
  if (!cond) fail++;
}
function skipped(name, why) { console.log('skip ' + name + '  (' + why + ')'); skip++; }
const J = x => JSON.stringify(x), near = (a, b, e) => Math.abs(a - b) <= e, rd = (v, d) => Math.round(v * 10 ** d) / 10 ** d;
function store(init = {}) { // minimal localStorage
  const m = new Map(Object.entries(init));
  return { m, getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => void m.set(k, String(v)), removeItem: k => void m.delete(k) };
}
function fn(s, name) { // a top-level `function name(` … matching `}`
  const i = s.indexOf('\nfunction ' + name + '(');
  if (i < 0) throw new Error('function not found: ' + name);
  let j = s.indexOf('{', i), d = 0;
  for (; j < s.length; j++) { if (s[j] === '{') d++; else if (s[j] === '}' && --d === 0) break; }
  return s.slice(i + 1, j + 1);
}
const K0 = 'bf.fieldCompare.', K = K0 + 'cA';
const state = (cid, disc, name = 'Rider A') => J({ clientId: cid, disc, rider: { name } });
const YES = [true, true, true, true, true, true];
const SEGS = [[25, 0], [30, 1], [36, 0], [40, -0.5], [45, 0]], CALM = [[25, 0], [30, 0], [36, 0], [40, 0], [45, 0]];
const LOW = [[20, 0], [24, 0], [28, 0], [32, 0]], HIGH = [[40, 0], [44, 0], [48, 0], [52, 0]];
const NZ = [3, -4, 4, -3, 2];                                            // W of measurement noise per segment
const pw = (cda, f0, rho, eff, kmh, wind) => { const vg = kmh / 3.6, va = vg + wind; return (0.5 * rho * cda * va * va + f0) * vg / eff; };
// a real (non-demo) field.js analysis of synthetic steady segments with a known CdA
function analysis(cda, o = {}) {
  const rho = o.rho || 1.2, pm = o.pm || 'crank', eff = pm === 'hub' ? 1 : 0.975, segs = o.segs || SEGS, nz = o.noise || [];
  const text = segs.map(([k, w], i) => [k, (pw(cda, 5, rho, eff, k, w) + (nz[i] || 0)).toFixed(6), w].join(', ')).join('\n');
  return F.analyze({ text, rho, pm, eff, confirm: YES });
}
// what the field card's "Save this result" does, for the client + discipline in bf.state; returns the stored record
function saveField(ls, cda, o = {}, meta = {}) {
  const c = F.ctx(ls), r = analysis(cda, o);
  if (!r.ok) throw new Error('synthetic analysis rejected: ' + J(r.errors));
  const rec = F.record(r, { testDate: meta.testDate || '2026-12-10', setup: meta.setup || '' }, c, meta.savedAt || '2026-12-16');
  const s = F.save(rec, c, ls);
  if (!s.ok) throw new Error('field save failed: ' + s.code);
  return F.load(c.cid, c.disc, ls);
}
const snap = (rec, label = 'Hoods', pinnedAt = '2026-12-16') => ({ v: 1, label, pinnedAt, rec: { ...rec } });
const P = (ls, cid = 'cA', disc = 'tt') => FC.pair(cid, disc, ls);
const CLAIM_EN = /\b(improv\w*|better|faster|gains?|reduc\w*)\b/i, CLAIM_ZH = /改善|進步|更好|更快|提升/, CLAIM_JA = /改善|向上|良く|速く/;

// ---------------------------------------------------------------- translations
{
  const bad = Object.entries(FC.T).filter(([, v]) => !(Array.isArray(v) && v.length === 3 && v.every(s => typeof s === 'string' && s.trim()))).map(x => x[0]);
  check('translations: every key has zh, en and ja', Object.keys(FC.T).length > 80 && bad.length === 0, bad);
  const ph = s => (s.match(/\{\d+\}/g) || []).filter((x, i, a) => a.indexOf(x) === i).sort().join(',');
  const mism = Object.keys(FC.T).filter(k => ph(FC.T[k][0]) !== ph(FC.T[k][1]) || ph(FC.T[k][2]) !== ph(FC.T[k][1]));
  check('translations: the same placeholders in all three languages', mism.length === 0, mism);
  const CJK = /[぀-ヿ㐀-鿿]/;
  const notCjk = Object.keys(FC.T).filter(k => !CJK.test(FC.T[k][0]) || !CJK.test(FC.T[k][2]) || CJK.test(FC.T[k][1]) || FC.T[k][0] === FC.T[k][1]);
  check('translations: zh and ja are translated, en has no CJK', notCjk.length === 0, notCjk);
  const need = ['noscope', 'nostore', 'noff', 'stale', 'corrupt', 'indep', 'sep', 'overlap', 'apart', 'same', 'wNote', 'wZero', 'ask.over', 'ask.clr', 'c.pm', 'c.range', 'c.wind', 'c.rho']
    .concat(['pinned', 'cleared', 'label', 'nosaved', 'same', 'unchanged', 'kept', 'changed', 'srcChanged', 'storage', 'invalid', 'empty'].map(c => 's.' + c), F.DISCS.map(d => 'd.' + d));
  check('translations: every status, refusal, warning and discipline has a text', need.every(k => FC.T[k]), need.filter(k => !FC.T[k]));
  check('tx: placeholders filled in one pass (a name containing "{1}" is not substituted again)', FC.tx('en', 's.pinned', 'A', '{1}') === 'The saved result was pinned to A as "{1}".'
    && FC.tx('en', 's.cleared', 'B') === 'B was cleared.');
  check('tx: unknown language falls back to zh, unknown key returns the key', FC.tx('xx', 'title') === FC.T.title[0] && FC.tx('en', 'nope') === 'nope' && FC.tx('en', '__proto__') === '__proto__');
  const all = i => Object.values(FC.T).map(v => v[i]).join('\n');
  check('no improvement claims in any language', !CLAIM_EN.test(all(1)) && !CLAIM_ZH.test(all(0)) && !CLAIM_JA.test(all(2)));
  check('the texts say: snapshots are independent; the 3D estimate is unchanged; a difference is not proof; aero-only power, same speed and density, no wind',
    /does not change A or B/.test(FC.T.indep[1]) && /clear its slot here/.test(FC.T.indep[1]) && /does not change the illustrative 3D CdA/.test(FC.T.sep[1]) && /does not prove/.test(FC.T.sep[1])
    && /regression residuals only/.test(FC.T.sep[1]) && /no rolling resistance/.test(FC.T.wNote[1]) && /ambient wind/.test(FC.T.wNote[1]) && /same speed and air density/.test(FC.T.wNote[1])
    && /illustrative 3D estimate/.test(FC.T.wNote[1]) && /synthetic demo, the illustrative 3D model and pasted segment rows are never used/.test(FC.T.intro[1]));
}

// ---------------------------------------------------------------- production calculation: B − A, overlap, notes, power
{
  const a = saveField(store({ 'bf.state': state('cA', 'tt') }), 0.3, { segs: CALM });
  const b = saveField(store({ 'bf.state': state('cA', 'tt') }), 0.25, { segs: CALM });
  check('fixture: exact synthetic data are stored as CdA 0.300 / 0.250 with no regression scatter', a.cda === 0.3 && b.cda === 0.25 && a.cdaCi === 0 && b.cdaCi === 0, [a.cda, b.cda, a.cdaCi, b.cdaCi]);
  const A = snap(a, 'Hoods'), B = snap(b, 'Elbows in'), m = FC.compare(A, B);
  check('compare: B − A CdA, % of A, combined ± and a neutral direction', m.same === false && m.d === -0.05 && m.pct === -16.7 && m.ci === 0 && m.dir === 'lower' && m.overlap === false && J(m.notes) === '[]', m);
  check('compare: reversed order flips the sign; works on records as well as snapshots', (() => { const r = FC.compare(b, a); return r.d === 0.05 && r.dir === 'higher' && r.pct === 20; })());
  check('compare: missing slot gives null; identical data give {same:true} without a delta', FC.compare(A, null) === null && FC.compare(null, B) === null && J(FC.compare(A, snap(a, 'Other name'))) === '{"same":true}');

  const na = saveField(store({ 'bf.state': state('cA', 'tt') }), 0.3, { noise: NZ });
  const nb = saveField(store({ 'bf.state': state('cA', 'tt') }), 0.302, { noise: NZ });
  check('fixture: noisy segments give a real regression ± (identical residuals, so equal ±)', na.cdaCi >= 0.005 && nb.cdaCi === na.cdaCi && Math.abs(nb.cda - na.cda) <= 0.004, [na.cda, na.cdaCi, nb.cda, nb.cdaCi]);
  const mo = FC.compare(na, nb);
  check('compare: overlapping ± ranges → overlap flag, |Δ| within the combined ±', mo.overlap === true && mo.ci === rd(na.cdaCi + nb.cdaCi, 4) && Math.abs(mo.d) <= mo.ci, mo);
  check('compare: entered wind is flagged (A and B)', J(mo.notes) === '["windAB"]', mo.notes);

  const hub = saveField(store({ 'bf.state': state('cA', 'tt') }), 0.28, { segs: CALM, pm: 'hub' });
  const rho = saveField(store({ 'bf.state': state('cA', 'tt') }), 0.28, { segs: CALM, rho: 1.1 });
  const lo = saveField(store({ 'bf.state': state('cA', 'tt') }), 0.3, { segs: LOW }), hi = saveField(store({ 'bf.state': state('cA', 'tt') }), 0.29, { segs: HIGH });
  check('compare: different power meter, air density and non-overlapping air speed ranges are flagged', J(FC.compare(a, hub).notes) === '["pm"]' && J(FC.compare(a, rho).notes) === '["rho"]'
    && J(FC.compare(lo, hi).notes) === '["range"]' && J(FC.compare(a, na).notes) === '["windB"]', [FC.compare(a, hub).notes, FC.compare(a, rho).notes, FC.compare(lo, hi).notes, FC.compare(a, na).notes]);

  const v = 40 / 3.6, p = FC.power(A, B, 40);
  check('power: ½ · ρ_A · CdA · v³ for A and B, B − A', near(p.a.w, 0.5 * 1.2 * 0.3 * v ** 3, 1e-9) && near(p.b.w, 0.5 * 1.2 * 0.25 * v ** 3, 1e-9) && near(p.d, p.b.w - p.a.w, 1e-12)
    && p.kmh === 40 && p.rho === 1.2 && Math.round(p.a.w) === 247 && Math.round(p.b.w) === 206 && Math.round(p.d) === -41, p);
  const sc = F.scenario({ cda: na.cda, cdaCi: na.cdaCi, rho: na.rho }, 40, 0), pn = FC.power(na, nb, 40);
  check('power: identical to field.js scenario() with no wind, including the ± range', near(pn.a.w, sc.w, 1e-9) && near(pn.a.lo, sc.lo, 1e-9) && near(pn.a.hi, sc.hi, 1e-9));
  check('power: the B − A range spans the two ± ranges; it contains 0 exactly when the CdA ranges overlap', near(pn.dLo, pn.b.lo - pn.a.hi, 1e-12) && near(pn.dHi, pn.b.hi - pn.a.lo, 1e-12)
    && pn.dLo <= 0 && pn.dHi >= 0 && p.dHi < 0);
  const pr = FC.power(A, rho, 40);
  check("power: B uses A's air density, never its own", pr.rho === 1.2 && near(pr.b.w, 0.5 * 1.2 * rho.cda * v ** 3, 1e-9) && !near(pr.b.w, 0.5 * 1.1 * rho.cda * v ** 3, 1));
  check('power: speed outside field.js limits or not a number is refused; a missing slot gives null', [5, 95, NaN, '40', undefined].every(k => FC.power(A, B, k).code === 'bad')
    && FC.power(A, null, 40) === null && J(F.LIMITS.KMH) === '[10,90]');
  check('aeroW: plain formula', near(FC.aeroW(0.3, 1.2, 36), 0.5 * 1.2 * 0.3 * 1000, 1e-9));

  const w40 = FC.wHtml(A, B, 40, 'en'), w50 = FC.wHtml(A, B, 50, 'en');
  check('power text: same speed, no wind, A\'s density, rounded watts and the signed difference', w40.includes("At 40 km/h with no wind, using A's air density 1.200 kg/m³ for both") && w40.includes('A about <b>247 W</b> (247–247 W)')
    && w40.includes('B about <b>206 W</b>') && w40.includes('<b>B − A about −41 W</b>') && !w40.includes('includes 0') && w50.includes('<b>482 W</b>') && w50.includes('−80 W'), [w40, w50]);
  check('power text: overlap → the range includes 0; bad speed → the limits', FC.wHtml(na, nb, 40, 'en').includes('⚠ This range includes 0') && FC.wHtml(A, B, 5, 'en') === 'Enter a speed of 10–90 km/h.');

  const ch = FC.cmpHtml(A, B, 'en', '40');
  check('comparison panel: side-by-side table with names, dates, CdA ±, combined ±, quality, density and the signed delta', ch.includes('<th scope="col">B − A</th>') && ch.includes('<b>Hoods</b>') && ch.includes('<b>Elbows in</b>')
    && ch.includes('<b>0.300 m²</b> ± 0.001') && ch.includes('<b>−0.050 m²</b>') && ch.includes('<b>B − A = −0.050 m²</b> (−16.7% of A)') && ch.includes('R² and RMSE only describe') && ch.includes('No difference was found')
    && ch.includes('id="fcKmh"') && ch.includes('value="40"') && ch.includes('do not overlap') && !CLAIM_EN.test(ch), ch);
  const co = FC.cmpHtml(snap(na, 'x'), snap(nb, 'y'), 'en', '40');
  check('comparison panel: overlap warning and condition notes', co.includes('<p class="fc-warn">') && co.includes('⚠ The two ± ranges overlap') && co.includes('Wind was entered per segment in A and B'), co);
  check('comparison panel: needs both slots; identical data are not compared', FC.cmpHtml(A, null, 'en').includes('appears once two different saved results') && FC.cmpHtml(A, snap(a, 'z'), 'en').includes('identical saved data')
    && !FC.cmpHtml(A, snap(a, 'z'), 'en').includes('B − A ='));
}

// ---------------------------------------------------------------- pinning, overwrite, independence, other-tab checks
{
  const ls = store({ 'bf.state': state('cA', 'tt'), 'bf.aero.cA': '{"cda":0.301}', 'bf.aeroBase.cA': '{"x":1}', 'bf.fieldCompare': 'legacy' }), c = F.ctx(ls);
  check('pin: nothing saved yet → nosaved, nothing written', FC.pin('a', 'Hoods', c, ls).code === 'nosaved' && !ls.m.has(K));
  const r1 = saveField(ls, 0.3, { segs: CALM }, { setup: 'hoods <b>' });
  check('pin: a posture / setup name is required', ['', '   ', '\n\t', null, undefined].every(l => FC.pin('a', l, c, ls).code === 'label') && !ls.m.has(K));
  const p1 = FC.pin('a', '  Hoods\n<b>low</b>  ', c, ls, { today: '2026-12-16' }), box = JSON.parse(ls.m.get(K)), s = box.d.tt.a;
  check('pin A: stored under the client key, by discipline and slot', p1.ok === true && J(Object.keys(box)) === '["v","d"]' && box.v === 1 && J(Object.keys(box.d)) === '["tt"]' && J(Object.keys(box.d.tt)) === '["a"]', box);
  check('pin A: name cleaned, pin date, an exact copy of the validated saved summary and nothing else', s.label === 'Hoods <b>low</b>' && s.pinnedAt === '2026-12-16' && J(s.rec) === J(r1)
    && J(Object.keys(s).sort()) === '["label","pinnedAt","rec","v"]' && J(Object.keys(s.rec).sort()) === J(F.FIELDS.slice().sort()) && !/"rows"|"text"|"kmh"/.test(ls.m.get(K)), s);
  check('pin: the 3D model keys, the field result and the unscoped key are untouched', ls.m.get('bf.aero.cA') === '{"cda":0.301}' && ls.m.get('bf.aeroBase.cA') === '{"x":1}' && J(F.load('cA', 'tt', ls)) === J(r1)
    && ls.m.get('bf.fieldCompare') === 'legacy');
  check('name: cut to 60 characters without splitting a character; control and separator characters become spaces', FC.cleanLabel('x'.repeat(100)).length === 60
    && FC.cleanLabel('x'.repeat(59) + '😀😀') === 'x'.repeat(59) + '😀' && FC.cleanLabel(' a   b\u0000c ') === 'a b c' && FC.LABEL_MAX === 60);

  check('identical saved data cannot be pinned to the other slot', FC.pin('b', 'Same', c, ls).code === 'same' && !JSON.parse(ls.m.get(K)).d.tt.b);
  F.save(F.record(analysis(0.3, { segs: CALM }), { testDate: '2026-12-12', setup: 'other note' }, c, '2026-12-17'), c, ls);
  check('the same measurement saved again with other dates and note is still identical', F.load('cA', 'tt', ls).testDate === '2026-12-12' && FC.pin('b', 'Same again', c, ls).code === 'same');

  const r2 = saveField(ls, 0.27, { segs: CALM }, { testDate: '2026-12-14', setup: 'elbows in' });
  check('independence: snapshot A does not follow a later field save', J(P(ls).a.rec) === J(r1) && P(ls).a.rec.cda === 0.3);
  const p2 = FC.pin('b', 'Elbows in', c, ls, { today: '2026-12-16' });
  check('pin B: the newly saved result; A unchanged', p2.ok && J(P(ls).b.rec) === J(r2) && J(P(ls).a.rec) === J(r1));
  const k1 = ls.m.get(K);
  check('pin: same slot, same data and same name writes nothing', FC.pin('b', 'Elbows in', c, ls).code === 'unchanged' && ls.m.get(K) === k1);

  F.clear(c, ls);
  check('independence: snapshots survive clearing the field result; nothing to pin afterwards', F.load('cA', 'tt', ls) === null && !!P(ls).a && !!P(ls).b && FC.pin('a', 'x', c, ls).code === 'nosaved' && ls.m.get(K) === k1);

  const r3 = saveField(ls, 0.33, { segs: CALM }, { testDate: '2026-12-15' }), ex = FC.pin('a', 'Drops', c, ls);
  check('overwrite: an occupied slot is not replaced without confirmation', ex.ok === false && ex.code === 'exists' && ex.prev.label === 'Hoods <b>low</b>' && ls.m.get(K) === k1);
  check('other tab: slot changed since it was displayed → refused', FC.pin('a', 'Drops', c, ls, { overwrite: true, expect: '' }).code === 'changed' && FC.pin('a', 'Drops', c, ls, { overwrite: true, expect: 'old view' }).code === 'changed'
    && ls.m.get(K) === k1);
  check('other tab: saved field result changed since it was displayed → refused', FC.pin('a', 'Drops', c, ls, { overwrite: true, src: FC.fpRec(r2) }).code === 'srcChanged' && ls.m.get(K) === k1);
  const ov = FC.pin('a', 'Drops', c, ls, { overwrite: true, expect: FC.fpSnap(P(ls).a), src: FC.fpRec(r3), today: '2026-12-17' });
  check('overwrite: confirmed replacement of A only', ov.ok && P(ls).a.label === 'Drops' && P(ls).a.rec.cda === r3.cda && P(ls).a.pinnedAt === '2026-12-17' && P(ls).b.label === 'Elbows in');

  check('clear: refused when the slot changed since it was displayed', FC.clearSlot('b', c, ls, { expect: '' }).code === 'changed' && !!P(ls).b);
  check('clear: one slot only', FC.clearSlot('b', c, ls, { expect: FC.fpSnap(P(ls).b) }).ok === true && P(ls).b === null && P(ls).a.label === 'Drops');
  check('clear: an empty slot is reported', FC.clearSlot('b', c, ls).code === 'empty');
  check('clear: the last slot removes the key; other keys stay', FC.clearSlot('a', c, ls).ok === true && !ls.m.has(K) && ls.m.get('bf.fieldCompare') === 'legacy' && ls.m.has('bf.field.cA'));
  check('unknown slot is refused', FC.pin('c', 'x', c, ls).code === 'invalid' && FC.clearSlot('__proto__', c, ls).code === 'invalid');
}

// ---------------------------------------------------------------- stale tab, no scope, unsupported or failing storage
{
  const ls = store({ 'bf.state': state('cA', 'tt') }), c = F.ctx(ls);
  saveField(ls, 0.3, { segs: CALM });
  FC.pin('a', 'A', c, ls);
  const k0 = ls.m.get(K);
  ls.setItem('bf.state', state('cB', 'tt'));
  check('stale client: pin and clear refused, nothing written for either client', FC.pin('b', 'B', c, ls).code === 'stale' && FC.clearSlot('a', c, ls).code === 'stale' && ls.m.get(K) === k0 && !ls.m.has(K0 + 'cB'));
  ls.setItem('bf.state', state('cA', 'race'));
  check('stale discipline: refused', FC.pin('b', 'B', c, ls).code === 'stale' && FC.clearSlot('a', c, ls).code === 'stale' && ls.m.get(K) === k0);
  ls.m.delete('bf.state');
  check('workbench state gone: refused', FC.pin('b', 'B', c, ls).code === 'stale' && ls.m.get(K) === k0);
  ls.setItem('bf.state', state('cA', 'tt'));
  check('no scope: refused', FC.pin('a', 'A', null, ls).code === 'noscope' && FC.pin('a', 'A', { cid: null, disc: 'tt' }, ls).code === 'noscope' && FC.clearSlot('a', { cid: 'cA', disc: 'bmx' }, ls).code === 'noscope');
  check('unsupported storage: refused, nothing read', FC.pin('a', 'A', c, null).code === 'nostore' && FC.clearSlot('a', c, null).code === 'nostore' && J(FC.pair('cA', 'tt', null)) === '{"a":null,"b":null,"corrupt":false}');
  saveField(ls, 0.27, { segs: CALM }); // A duplicate would be rejected before the storage write.
  const quota = { getItem: k => ls.getItem(k), setItem(k, v) { if (k.startsWith(K0)) throw new Error('quota'); ls.setItem(k, v); }, removeItem(k) { if (k.startsWith(K0)) throw new Error('denied'); ls.removeItem(k); } };
  check('write failure is reported, not thrown', FC.pin('b', 'B', c, quota).code === 'storage' && FC.clearSlot('a', c, quota).code === 'storage' && ls.m.get(K) === k0);
  const deny = { getItem(k) { if (k.startsWith(K0)) throw new Error('denied'); return ls.getItem(k); }, setItem() { throw new Error('no'); }, removeItem() {} };
  check('read failure is reported, not thrown', FC.pin('b', 'B', c, deny).code === 'storage' && FC.pair('cA', 'tt', deny).a === null && FC.pair('cA', 'tt', deny).err === true);
}

// ---------------------------------------------------------------- isolation: client + discipline
{
  const ls = store({ 'bf.state': state('cA', 'tt') });
  saveField(ls, 0.3, { segs: CALM });
  FC.pin('a', 'A tt', F.ctx(ls), ls);
  check('isolation: other discipline and other client see nothing', P(ls, 'cA', 'race').a === null && P(ls, 'cB', 'tt').a === null && [...ls.m.keys()].filter(k => k.startsWith(K0)).join() === K);
  check('isolation: no global fallback without a client or discipline', [[undefined, 'tt'], ['', 'tt'], [null, 'tt'], ['cA', undefined], ['cA', '__proto__'], ['cA', 'bmx']].every(([cid, d]) => J(FC.pair(cid, d, ls)) === '{"a":null,"b":null,"corrupt":false}'));
  ls.setItem('bf.state', state('cA', 'race'));
  saveField(ls, 0.31, { segs: CALM });
  FC.pin('a', 'A race', F.ctx(ls), ls);
  check('isolation: two disciplines side by side in one client box', P(ls, 'cA', 'tt').a.label === 'A tt' && P(ls, 'cA', 'race').a.label === 'A race' && J(Object.keys(JSON.parse(ls.m.get(K)).d).sort()) === '["race","tt"]');
  FC.clearSlot('a', F.ctx(ls), ls);
  check('isolation: clearing one discipline keeps the other', P(ls, 'cA', 'race').a === null && P(ls, 'cA', 'tt').a.label === 'A tt');
  ls.setItem('bf.state', state('cB', 'tt'));
  saveField(ls, 0.29, { segs: CALM });
  FC.pin('a', 'Client B', F.ctx(ls), ls);
  check('isolation: each client has its own key', P(ls, 'cB', 'tt').a.label === 'Client B' && P(ls, 'cA', 'tt').a.label === 'A tt' && ls.m.has(K0 + 'cB'));
  const copy = store({ [K0 + 'cB']: ls.m.get(K), [K]: J({ v: 1, d: { race: JSON.parse(ls.m.get(K)).d.tt } }) });
  check("isolation: another client's snapshots copied under this key, or moved to another discipline, are not loaded", P(copy, 'cB', 'tt').a === null && P(copy, 'cB', 'tt').corrupt === true
    && P(copy, 'cA', 'race').a === null && P(copy, 'cA', 'race').corrupt === true);
}

// ---------------------------------------------------------------- invalid, demo and corrupt data
{
  const ls = store({ 'bf.state': state('cA', 'tt') }), c = F.ctx(ls), d = F.DEMO;
  const demo = F.analyze({ text: d.text, rho: d.rho, pm: d.pm, eff: d.eff, demo: true });
  check('demo: cannot become a saved field result, so nothing can be pinned', demo.ok && demo.demo === true && F.record(demo, { testDate: '2026-12-10' }, c, '2026-12-16') === null
    && FC.pin('a', 'Demo', c, ls).code === 'nosaved' && !ls.m.has(K));
  const pasted = F.analyze({ text: d.text, rho: d.rho, pm: d.pm, eff: d.eff, confirm: YES });
  check('demo rows pasted by hand are still a demo and unsavable', pasted.demo === true && F.record(pasted, { testDate: '2026-12-10' }, c, '2026-12-16') === null);
  const rec = F.record(analysis(0.3, { segs: CALM }), { testDate: '2026-12-10' }, c, '2026-12-16');
  ls.setItem('bf.field.cA', J({ v: 1, d: { tt: { ...rec, demo: true } } }));
  check('a tampered field record carrying a demo flag is never pinned', FC.pin('a', 'Demo', c, ls).code === 'nosaved' && !ls.m.has(K));

  const good = snap(rec), put = d2 => store({ [K]: J({ v: 1, d: d2 }) });
  check('a valid stored snapshot loads', FC.validSnap(good, 'cA', 'tt') === true && P(put({ tt: { a: good } })).a !== null && P(put({ tt: { a: good } })).corrupt === false);
  const x = P(put({ tt: { a: { ...good, extra: 1, rec: { ...rec, rows: [[30, 200]] } } } })).a;
  check('unknown fields are stripped on read (no raw rows survive)', !!x && !('extra' in x) && !('rows' in x.rec));
  const bad = [['snapshot demo flag', { demo: true }], ['record demo flag', { rec: { ...rec, demo: true } }], ['record demo false', { rec: { ...rec, demo: false } }], ['empty name', { label: '' }],
    ['untrimmed name', { label: ' Hoods' }], ['name with newline', { label: 'a\nb' }], ['name too long', { label: 'x'.repeat(61) }], ['name type', { label: 5 }], ['bad pin date', { pinnedAt: '2026-02-30' }],
    ['other version', { v: 2 }], ['no record', { rec: null }], ['record array', { rec: [] }], ['3D-style record', { rec: { cda: 0.301 } }], ['CdA out of range', { rec: { ...rec, cda: 5 } }],
    ['string CdA', { rec: { ...rec, cda: '0.3' } }], ['another client', { rec: { ...rec, clientId: 'cB' } }], ['another discipline', { rec: { ...rec, disc: 'race' } }], ['low R²', { rec: { ...rec, r2: 0.5 } }],
    ['not confirmed', { rec: { ...rec, confirmed: false } }], ['other method', { rec: { ...rec, m: 'x' } }]];
  const leaked = bad.filter(([, o]) => { const s = { ...good, ...o }, p = P(put({ tt: { a: s, b: s } })); return FC.validSnap(s, 'cA', 'tt') || p.a || p.b || !p.corrupt; }).map(y => y[0]);
  check('validation: tampered snapshots are ignored and flagged', leaked.length === 0, leaked);
  const junk = ['x', '[]', '7', 'null', '{"v":1}', '{"v":1,"d":[]}', '{"v":2,"d":{}}', '{"v":1,"d":{"tt":null}}', '{"v":1,"d":{"tt":[]}}', '{"v":1,"d":{"tt":{"a":null}}}',
    '{"v":1,"d":{"bmx":{}}}', '{"v":1,"d":{"tt":{"c":{}}}}', '{"v":1,"d":{"__proto__":{"a":{}}}}'];
  const lk = junk.filter(s2 => { const p = P(store({ [K]: s2 })); return p.a || p.b || !p.corrupt; });
  check('validation: garbage storage is ignored and flagged as corrupt, never thrown', lk.length === 0, lk);

  const ls2 = store({ 'bf.state': state('cA', 'tt'), [K]: J({ v: 1, d: { tt: { a: { ...good, label: '' } }, race: { b: good }, bmx: {} } }) });
  saveField(ls2, 0.31, { segs: CALM });
  check('corrupt data: flagged before the next write', P(ls2).corrupt === true && P(ls2).a === null);
  const pc = FC.pin('a', 'Fresh', F.ctx(ls2), ls2), after = JSON.parse(ls2.m.get(K));
  check('corrupt data: a pin writes a clean box (invalid entries dropped, no confirmation needed for a corrupt slot)', pc.ok && J(Object.keys(after.d)) === '["tt"]' && after.d.tt.a.label === 'Fresh' && P(ls2).corrupt === false);
}

// ---------------------------------------------------------------- client deletion
{
  const ls = store({ 'bf.state': state('cA', 'tt') });
  saveField(ls, 0.3, { segs: CALM });
  FC.pin('a', 'A', F.ctx(ls), ls);
  ls.setItem('bf.state', state('cB', 'tt'));
  saveField(ls, 0.28, { segs: CALM });
  FC.pin('a', 'B', F.ctx(ls), ls);
  ls.removeItem(K0 + 'cA');                               // what the workbench does when client cA is deleted
  check('deletion: removing bf.fieldCompare.<cid> clears that client only (pair and report)', FC.KEY === K0 && P(ls, 'cA').a === null && FC.reportHtml('cA', 'tt', 'en', ls) === ''
    && P(ls, 'cB').a.label === 'B' && FC.reportHtml('cB', 'tt', 'en', ls).includes('<b>B</b>'));
}

// ---------------------------------------------------------------- Fit report
{
  const ls = store({ 'bf.state': state('cA', 'tt') }), c = F.ctx(ls);
  saveField(ls, 0.3, { segs: CALM }, { testDate: '2026-12-10' });
  check('report: nothing pinned → empty string', FC.reportHtml('cA', 'tt', 'en', ls) === '');
  FC.pin('a', 'Hoods <b>&"x"', c, ls, { today: '2026-12-16' });
  const onlyA = FC.reportHtml('cA', 'tt', 'en', ls);
  check('report: A only is shown as the reference, without a delta', onlyA.startsWith('<h3>Field CdA A/B comparison') && onlyA.includes('<th scope="col">A · reference</th>') && !onlyA.includes('B · comparison')
    && onlyA.includes('Only A is pinned') && !onlyA.includes('B − A ='), onlyA);
  check('report: names are escaped', onlyA.includes('<b>Hoods &lt;b&gt;&amp;&quot;x&quot;</b>') && !onlyA.includes('<b>&"'));
  saveField(ls, 0.25, { segs: CALM }, { testDate: '2026-12-14' });
  FC.pin('b', 'Elbows in', c, ls, { today: '2026-12-16' });
  const before = J([...ls.m]);
  const en = FC.reportHtml('cA', 'tt', 'en', ls), zh = FC.reportHtml('cA', 'tt', 'zh', ls), ja = FC.reportHtml('cA', 'tt', 'ja', ls);
  check('report: compact A / B table (stacked mobile layout) with names, test dates, CdA ± and fit quality',
    /<table class="stack"><thead><tr><th scope="col">Item<\/th><th scope="col">A · reference<\/th><th scope="col">B · comparison<\/th><\/tr><\/thead>/.test(en) && en.includes('2026-12-10') && en.includes('2026-12-14')
    && en.includes('<b>0.300 m²</b> ± 0.001') && en.includes('<b>0.250 m²</b> ± 0.001') && en.includes('R² &gt;0.999') && en.includes('5 segments') && en.includes('<b>Elbows in</b>'), en);
  check('report: signed B − A with % of A and the uncertainty / causality statement', en.includes('<b>B − A = −0.050 m²</b> (−16.7% of A)') && en.includes("B's estimate is lower than A's.")
    && en.includes('do not overlap') && en.includes('do not prove') && en.includes('separate from the illustrative 3D CdA') && !CLAIM_EN.test(en), en);
  check('report: zh and ja are translated', zh.includes('實測 CdA A/B 比較') && zh.includes('A・參考') && ja.includes('実走 CdA A/B 比較') && ja.includes('B・比較') && zh.includes('−0.050') && ja.includes('−0.050')
    && zh !== en && ja !== zh && !CLAIM_ZH.test(zh) && !CLAIM_JA.test(ja));
  check('report: read-only', J([...ls.m]) === before);
  check('report: other client, other discipline or missing ids give nothing', FC.reportHtml('cB', 'tt', 'en', ls) === '' && FC.reportHtml('cA', 'race', 'en', ls) === '' && FC.reportHtml(undefined, 'tt', 'en', ls) === ''
    && FC.reportHtml('cA', undefined, 'en', ls) === '');
  check('report: never throws; unknown language falls back to zh', FC.reportHtml('cA', 'tt', 'en', { getItem() { throw new Error('denied'); } }) === '' && FC.reportHtml('cA', 'tt', 'en', null) === ''
    && FC.reportHtml('cA', 'tt', 'xx', ls).includes('實測 CdA A/B 比較'));
  const rec = P(ls).a.rec, same = store({ [K]: J({ v: 1, d: { tt: { a: snap(rec, 'one'), b: snap(rec, 'two') } } }) });
  const rs = FC.reportHtml('cA', 'tt', 'en', same);
  check('report: identical data in both slots are listed but never given a delta', rs.includes('identical saved data') && !rs.includes('B − A ='), rs);
  const lsN = store({ 'bf.state': state('cA', 'tt') }), cN = F.ctx(lsN);
  saveField(lsN, 0.3, { noise: NZ });
  FC.pin('a', 'x', cN, lsN);
  saveField(lsN, 0.302, { noise: NZ });
  FC.pin('b', 'y', cN, lsN);
  const ro = FC.reportHtml('cA', 'tt', 'en', lsN);
  check('report: overlapping ranges carry the overlap warning', ro.includes('⚠ The two ± ranges overlap') && ro.includes('do not show a difference'), ro);
}

// ---------------------------------------------------------------- aero-page card through a minimal fake DOM
function dom() {
  const nodes = {}, Lc = {}, Dc = {}, Wc = {}, on = m => (t, f) => (m[t] = m[t] || []).push(f), fire = (m, t, e) => (m[t] || []).forEach(f => f(e));
  const node = id => nodes[id] || (nodes[id] = { id, innerHTML: '', textContent: '', value: '', focused: false, focus() { this.focused = true; } });
  const el = { cls: [], attrs: {}, innerHTML: '', classList: { add: x => el.cls.push(x) }, setAttribute: (k, v) => { el.attrs[k] = v; }, querySelector: s => (s[0] === '#' ? node(s.slice(1)) : null), addEventListener: on(Lc) };
  return {
    el, node, document: { addEventListener: on(Dc) }, window: { addEventListener: on(Wc) },
    click: (act, slot) => fire(Lc, 'click', { target: { closest: s => (s === '[data-fc]' ? { disabled: false, getAttribute: k => (k === 'data-fc' ? act : k === 'data-slot' ? slot : null) } : null) } }),
    type: (id, v) => { node(id).value = v; fire(Lc, 'input', { target: node(id) }); },
    fieldClick: id => fire(Dc, 'click', { target: { closest: s => (s.split(',').map(y => y.trim()).indexOf('#' + id) >= 0 ? {} : null) } }),
    storage: key => fire(Wc, 'storage', { key }),
  };
}
{
  check('init: without an element or a document nothing happens', FC.init(null) === null && FC.init({}, 'en', {}) === null);
  const d0 = dom(), h0 = FC.init(d0.el, 'en', { storage: store(), document: d0.document, window: d0.window });
  check('ui: without a workbench client nothing can be pinned', !!h0 && h0.scope === null && d0.node('fcScope').innerHTML.includes('no active client or discipline')
    && d0.node('fcSlots').innerHTML.includes('data-fc="pin" data-slot="a" disabled') && d0.el.cls.includes('fc') && d0.el.attrs['aria-labelledby'] === 'fcH');
  const d1 = dom();
  FC.init(d1.el, 'en', { storage: null, document: d1.document, window: d1.window });
  check('ui: unsupported storage is explained', d1.node('fcScope').innerHTML.includes('local storage is unavailable'));
  const d2 = dom();
  FC.init(d2.el, 'en', { storage: store({ 'bf.state': state('cA', 'tt'), [K]: '{broken' }), document: d2.document, window: d2.window });
  check('ui: corrupt stored data is explained', d2.node('fcScope').innerHTML.includes('could not be read or failed validation'));
  const d3 = dom();
  FC.init(d3.el, 'ja', { storage: store({ 'bf.state': state('cA', 'tt') }), document: d3.document, window: d3.window });
  check('ui: localized (ja)', d3.el.innerHTML.includes('実走 CdA A/B 比較') && d3.node('fcSlots').innerHTML.includes('A・基準') && d3.node('fcScope').innerHTML.includes('タイムトライアル（UCI）'));

  const ls = store({ 'bf.state': state('cA', 'tt', 'Rider <A>') }), d = dom(), asked = [];
  let answer = false;
  const h = FC.init(d.el, 'en', { storage: ls, document: d.document, window: d.window, confirm: m => { asked.push(m); return answer; }, today: () => '2026-12-16' });
  const S = id => d.node(id).innerHTML, st = () => d.node('fcSt').textContent;
  check('ui: scoped to the captured client and discipline, client name escaped', h.scope.cid === 'cA' && h.scope.disc === 'tt' && h.lang === 'en' && S('fcScope').includes('Rider &lt;A&gt;') && S('fcScope').includes('Time trial (UCI)'));
  check('ui: explains snapshot independence', d.el.innerHTML.includes('does not change A or B') && d.el.innerHTML.includes('clear its slot here'));
  check('ui: no saved field result → explained, both pin buttons disabled', S('fcCur').includes('No field result is saved') && /data-fc="pin" data-slot="a" disabled/.test(S('fcSlots'))
    && /data-fc="pin" data-slot="b" disabled/.test(S('fcSlots')) && S('fcCmp').includes('appears once two different saved results'));

  saveField(ls, 0.3, { segs: CALM }, { testDate: '2026-12-10', setup: 'hoods' });
  d.fieldClick('ffRun');
  check('ui: unrelated clicks do not refresh', S('fcCur').includes('No field result is saved'));
  d.fieldClick('ffSave');
  check('ui: refreshed after #ffSave → current saved result shown, pin enabled', S('fcCur').includes('CdA 0.300 m²') && S('fcCur').includes('tested 2026-12-10') && /data-fc="pin" data-slot="a">/.test(S('fcSlots')));
  d.click('pin', 'a');
  check('ui: pin without a name is refused and the name field focused', st() === 'Enter a posture / setup name.' && !ls.m.has(K) && d.node('fcLblA').focused);
  d.type('fcLblA', 'Hoods <i>');
  d.click('pin', 'a');
  check('ui: pinned to A, name escaped in the panel, input cleared, no confirmation for an empty slot', P(ls).a.label === 'Hoods <i>' && P(ls).a.pinnedAt === '2026-12-16'
    && st() === 'The saved result was pinned to A as "Hoods <i>".' && S('fcSlots').includes('<b>Hoods &lt;i&gt;</b>') && !S('fcSlots').includes('<i>') && d.node('fcLblA').value === '' && asked.length === 0);
  d.type('fcLblB', 'Same');
  d.click('pin', 'b');
  check('ui: identical data refused for B', st().startsWith('This result is identical') && P(ls).b === null);

  saveField(ls, 0.25, { segs: CALM }, { testDate: '2026-12-14' });
  d.storage('bf.other');
  check('ui: unrelated storage keys do not refresh', S('fcCur').includes('CdA 0.300 m²'));
  d.storage('bf.field.cA');
  check('ui: refreshed on a storage event for the field key', S('fcCur').includes('CdA 0.250 m²'));
  d.click('pin', 'b');
  check('ui: B pinned → side-by-side comparison with the signed delta and the power at 40 km/h', P(ls).b.label === 'Same' && S('fcCmp').includes('<b>B − A = −0.050 m²</b> (−16.7% of A)')
    && S('fcCmp').includes('A about <b>247 W</b>') && S('fcCmp').includes('<b>B − A about −41 W</b>') && S('fcCmp').includes('No difference was found'), S('fcCmp'));
  d.type('fcKmh', '50');
  check('ui: the speed input recomputes only the power line', d.node('fcW').innerHTML.includes('At 50 km/h') && d.node('fcW').innerHTML.includes('<b>482 W</b>'));
  d.type('fcKmh', '5');
  check('ui: out-of-range speed is explained', d.node('fcW').innerHTML === 'Enter a speed of 10–90 km/h.');

  saveField(ls, 0.33, { segs: CALM }, { testDate: '2026-12-15' });
  d.fieldClick('ffSave');
  d.type('fcLblA', 'Drops');
  d.click('pin', 'a');
  check('ui: overwriting asks first; declining keeps A', asked.length === 1 && asked[0] === 'Replace A "Hoods <i>" (tested 2026-12-10) with the current saved result as "Drops" (tested 2026-12-15)?'
    && P(ls).a.label === 'Hoods <i>' && st() === 'Nothing changed; A was kept.', asked);
  answer = true;
  d.click('pin', 'a');
  check('ui: confirmed overwrite replaces A only', asked.length === 2 && P(ls).a.label === 'Drops' && P(ls).a.rec.cda === 0.33 && P(ls).b.label === 'Same' && st() === 'The saved result was pinned to A as "Drops".');

  answer = false;
  d.click('clr', 'b');
  check('ui: clearing asks first; declining keeps B', asked.length === 3 && asked[2].startsWith('Clear B "Same" (tested 2026-12-14)?') && !!P(ls).b);
  answer = true;
  d.click('clr', 'b');
  check('ui: confirmed clear removes B only', P(ls).b === null && P(ls).a.label === 'Drops' && st() === 'B was cleared.' && S('fcCmp').includes('appears once'));

  F.clear(F.ctx(ls), ls);
  d.fieldClick('ffClr');
  check('ui: refreshed after #ffClr; snapshot A unaffected and still clearable', S('fcCur').includes('No field result is saved') && P(ls).a.label === 'Drops'
    && /data-fc="pin" data-slot="a" disabled/.test(S('fcSlots')) && /data-fc="clr" data-slot="a">/.test(S('fcSlots')));

  const k0 = ls.m.get(K), n = asked.length;
  ls.setItem('bf.state', state('cB', 'tt'));
  d.storage('bf.state');
  check('ui: another tab switched the client → stale warning, every action disabled', h.state.stale === true && S('fcScope').includes('no longer the one this page was loaded with')
    && /data-fc="clr" data-slot="a" disabled/.test(S('fcSlots')));
  d.click('clr', 'a');
  check('ui: a stale tab cannot write', ls.m.get(K) === k0 && asked.length === n && st().includes('no longer the one this page was loaded with'));
  ls.setItem('bf.state', state('cA', 'tt'));
  d.storage('bf.state');
  check('ui: stays blocked after the workbench switches back (reload required, like field.js)', h.state.stale === true);
}

// ---------------------------------------------------------------- module shape and browser loading
{
  const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  check('field-compare.js: no imports or network; the only require is field.js', !/\bimport\b|\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon/.test(code) && J(code.match(/require\([^)]*\)/g)) === J(["require('./field.js')"]));
  check('field-compare.js: writes only its own client-scoped key', (code.match(/\.(setItem|removeItem)\(/g) || []).length === 2 && /st\.setItem\(KEY \+ cid,/.test(code) && /st\.removeItem\(KEY \+ cid\)/.test(code));
  check('field-compare.js: never reads the 3D model, never saves / clears field results', !/bf\.aero/.test(code) && !/\bF\.(save|clear|init|record|analyze)\(/.test(code) && !/FitField\.(save|clear|init)/.test(code));
  check('field-compare.js: only listens for the field card save / clear buttons, nothing else of its DOM', (code.match(/#ff\w+/g) || []).sort().join() === '#ffClr,#ffSave');
  const ls = store({ 'bf.state': state('cA', 'tt') });
  saveField(ls, 0.3, { segs: CALM });
  FC.pin('a', 'A', F.ctx(ls), ls);
  const both = vm.createContext({ window: {} });
  vm.runInContext(fieldSrc, both);
  vm.runInContext(src, both);
  const W = both.window.FieldCompare;
  check('browser: plain script defines window.FieldCompare and uses window.FitField', typeof W === 'object' && typeof W.init === 'function' && typeof W.reportHtml === 'function'
    && W.reportHtml('cA', 'tt', 'en', ls).includes('Field CdA A/B comparison'));
  const lone = vm.createContext({ window: {} });
  vm.runInContext(src, lone);
  check('browser: without field.js nothing is compared or written', lone.window.FieldCompare.reportHtml('cA', 'tt', 'en', ls) === '' && lone.window.FieldCompare.pin('a', 'x', { cid: 'cA', disc: 'tt' }, ls).code === 'noff');
}

// ---------------------------------------------------------------- hooks in index.html / aero.html (checked once they are wired)
{
  const tagF = html.indexOf('<script src="field.js'), tagC = html.indexOf('<script src="field-compare.js'), main = html.indexOf('\nconst LANG=');
  if (tagC < 0) skipped('index.html: field-compare.js script, report call and client deletion', 'not wired yet');
  else {
    check('index.html: field-compare.js is a plain script after field.js and before the main script', tagF > 0 && tagC > tagF && main > tagC && !/<script[^>]*type="module"[^>]*field-compare\.js/.test(html));
    const rr = fn(html, 'renderReport');
    check('index.html: guarded report call for the active client and discipline, after the field section', /FieldCompare\.reportHtml\(\s*S\.clientId\s*,\s*S\.disc\s*,\s*LANG\s*\)/.test(rr)
      && /typeof FieldCompare|window\.FieldCompare/.test(rr) && rr.indexOf('FieldCompare.reportHtml') > rr.indexOf('FitField.reportHtml'));
    check('index.html: aeroHtml() and recommend() do not use the comparison', !/FieldCompare|bf\.fieldCompare/.test(fn(html, 'aeroHtml')) && !/FieldCompare|bf\.fieldCompare/.test(fn(html, 'recommend')));
    check('index.html: nothing initialises the comparison card there', !/FieldCompare\.init/.test(html));
    const a = html.indexOf("$('#clients').addEventListener('click'"), b = html.indexOf('}}});', a);
    if (!html.includes("'bf.fieldCompare.'")) check("index.html: client deletion removes bf.fieldCompare.<cid>", false, "'bf.fieldCompare.' not found in index.html");
    else {
      const ls = store({ 'bf.fieldCompare': 'legacy', [K]: '{}', [K0 + 'cB']: '{}', [K0 + 'cAB']: '{}', 'bf.field.cA': '{}' });
      let handler, cl = [{ id: 'cA' }, { id: 'cB' }], recs = [], err = null;
      try {
        vm.runInNewContext(html.slice(a, b + 5), {
          $: () => ({ addEventListener: (t, f) => { handler = f; } }), localStorage: ls, tr: y => y, save() {}, loadClient() {}, renderHist() {}, renderPc() {},
          getCl: () => cl, putCl: c => { cl = c; }, getRecs: () => recs, putRecs: r => { recs = r; },
        });
        const target = { dataset: { delc: 'cA' }, classList: { add() {} } };
        handler({ target });
        handler({ target });
      } catch (e) { err = String(e); }
      check("index.html: client deletion removes that client's comparison only", !err && !ls.m.has(K) && ls.m.has(K0 + 'cB') && ls.m.has(K0 + 'cAB') && ls.m.get('bf.fieldCompare') === 'legacy' && !ls.m.has('bf.field.cA'),
        err || [...ls.m.keys()]);
    }
  }
  const a1 = page.indexOf('<script src="field.js'), a2 = page.indexOf('<script src="field-compare.js'), i1 = page.indexOf('FitField.init('), i2 = page.indexOf('FieldCompare.init('), mod = page.indexOf('<script type="module"');
  if (a2 < 0) skipped('aero.html: field-compare.js script, card and init', 'not wired yet');
  else {
    check('aero.html: field-compare.js after field.js; FieldCompare.init after FitField.init and before the WebGL module', a1 > 0 && a2 > a1 && i2 > a2 && i2 > i1 && mod > i2);
    const c1 = page.indexOf('id="fieldCard"'), c2 = page.indexOf('id="fieldCompare"'), open = page.lastIndexOf('<', c2), close = page.indexOf('>', c2), tag = page.slice(open, close + 1);
    check('aero.html: an empty full-width card with id fieldCompare after the field card', c1 > 0 && c2 > c1 && /class="[^"]*\bcard\b/.test(tag) && /class="[^"]*\bfull\b/.test(tag) && /^\s*<\/\w+>/.test(page.slice(close + 1)), tag);
  }
}

console.log(fail ? '\n' + fail + ' FAILED' + (skip ? ', ' + skip + ' skipped' : '') : '\nall passed' + (skip ? ' (' + skip + ' skipped until the HTML hooks are added)' : ''));
process.exit(fail ? 1 : 0);
