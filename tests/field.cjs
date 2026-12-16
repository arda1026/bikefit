// v1.50 field CdA estimator (field.js): steady-speed regression on synthetic data with a known CdA (units, wind, hub / crank),
// strict row parsing, design and fit gates, the unsavable synthetic demo, client + discipline scoped storage with validation,
// the Fit report section, and the hooks in index.html / aero.html (script order, report call, client deletion).
// Run: node tests/field.cjs   (no dependencies; exits non-zero on failure)
const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const F = require('../field.js');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const html = read('index.html'), page = read('aero.html'), src = read('field.js');

let fail = 0;
function check(name, cond, info) {
  console.log((cond ? 'ok   ' : 'FAIL ') + name + (cond ? '' : '  →  ' + JSON.stringify(info)));
  if (!cond) fail++;
}
const J = x => JSON.stringify(x), near = (a, b, e) => Math.abs(a - b) <= e;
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
// exact model power for segments [[km/h, wind m/s], …]
const power = (cda, f0, rho, eff, kmh, wind = 0) => { const vg = kmh / 3.6, va = vg + wind; return (0.5 * rho * cda * va * va + f0) * vg / eff; };
const synth = (cda, f0, rho, eff, segs, sep = ', ') => segs.map(([k, w]) => [k, power(cda, f0, rho, eff, k, w || 0).toFixed(6)].concat(w === undefined ? [] : [w]).join(sep)).join('\n');
const YES = [true, true, true, true, true, true];
const run = (text, o = {}) => F.analyze({ text, rho: 1.2, pm: 'crank', eff: 0.975, confirm: YES, ...o });
const codes = r => r.errors.map(e => e.code);
const SPEEDS = [[25], [30], [36], [40], [45]];

// ---------------------------------------------------------------- dictionary
{
  const bad = Object.entries(F.T).filter(([, v]) => !(Array.isArray(v) && v.length === 3 && v.every(s => typeof s === 'string' && s.trim()))).map(x => x[0]);
  check('dictionary: every key has zh, en and ja', Object.keys(F.T).length > 80 && bad.length === 0, bad);
  const need = ['confirm', 'pm', 'rho', 'eff', 'empty', 'rows', 'few', 'distinct', 'spread', 'slope', 'cda', 'icptNeg', 'icpt', 'r2', 'rmse', 'wide'].map(c => 'e.' + c)
    .concat(['cols', 'num', 'speed', 'power', 'wind', 'air', 'many'].map(c => 'r.' + c), ['noscope', 'stale', 'invalid', 'storage', 'demo', 'none', 'date', 'saved', 'cleared', 'changed'].map(c => 's.' + c),
      F.DISCS.map(d => 'd.' + d), [0, 1, 2, 3, 4, 5].map(i => 'c' + i));
  check('dictionary: every error, status, discipline and condition has a text', need.every(k => F.T[k]), need.filter(k => !F.T[k]));
  check('tx: placeholders are filled, unknown language falls back to zh', F.tx('en', 'line', 7) === 'Line 7: ' && F.tx('xx', 'run') === F.T.run[0]);
  check('thresholds are labelled as app heuristics in all three languages', /heuristics/.test(F.T.heur[1]) && /經驗值/.test(F.T.heur[0]) && /目安/.test(F.T.heur[2]) && /heuristics/.test(F.T.sep[1]));
}

// ---------------------------------------------------------------- known CdA, units, efficiency, density
{
  const text = synth(0.3, 5, 1.2, 0.975, SPEEDS), r = run(text);
  check('known CdA (crank, no wind): accepted', r.ok === true && r.stage === 'fit' && r.demo === false && r.errors.length === 0, r.errors);
  check('known CdA: CdA and constant resistance recovered', r.ok && near(r.fit.cda, 0.3, 1e-5) && near(r.fit.f0, 5, 1e-4), r.fit && [r.fit.cda, r.fit.f0]);
  check('known CdA: R², RMSE and interval reported', r.ok && r.fit.r2 > 0.999999 && r.fit.rmse < 1e-4 && r.fit.cdaCi >= 0 && r.fit.cdaCi < 1e-3 && r.fit.f0Ci >= 0, r.fit && [r.fit.r2, r.fit.rmse, r.fit.cdaCi]);
  const p36 = r.rows[2];
  check('units: 36 km/h is 10 m/s ground speed; y = power × efficiency ÷ ground m/s; x = air speed²', near(p36.vg, 10, 1e-12) && near(p36.x, 100, 1e-9) && near(p36.y, p36.w * 0.975 / 10, 1e-9), p36);
  check('per-segment diagnostics: line, fitted force and residual for every row', r.rows.length === 5 && r.rows.every((p, i) => p.line === i + 1 && near(p.y, p.fit, 1e-4) && near(p.res, 0, 1e-4) && p.flag === false));
  check('CdA = 2 × slope ÷ ρ, intercept = F0', near(r.fit.cda, 2 * r.fit.slope / 1.2, 1e-12) && r.fit.f0 === r.fit.icpt);
  const r1 = run(text, { rho: 1.0 });
  check('density: the same data with ρ = 1.0 scales CdA by 1.2', r1.ok && near(r1.fit.cda, 0.36, 1e-5), r1.fit && r1.fit.cda);

  const hub = run(synth(0.3, 5, 1.2, 1, SPEEDS), { pm: 'hub', eff: 0.5 });
  check('hub meter: no drivetrain correction (efficiency forced to 1, the entered value is ignored)', hub.ok && hub.input.eff === 1 && near(hub.fit.cda, 0.3, 1e-5) && near(hub.fit.f0, 5, 1e-4), hub.errors);
  const asHub = run(text, { pm: 'hub' });
  check('crank data read as hub: both CdA and F0 come out 1 ÷ 0.975 higher', asHub.ok && near(asHub.fit.cda, 0.3 / 0.975, 1e-5) && near(asHub.fit.f0, 5 / 0.975, 1e-4));
  check('blank lines and \\r\\n are fine and keep the original line numbers', (() => { const x = run('\r\n' + text.split('\n').join('\r\n\r\n') + '\r\n'); return x.ok && near(x.fit.cda, 0.3, 1e-5) && x.rows[0].line === 2 && x.rows[1].line === 4; })());
}

// ---------------------------------------------------------------- wind
{
  const segs = [[25, 0], [30, 1.5], [35, -1.5], [40, 2], [45, -1], [32, 0.5]];
  const text = synth(0.28, 4.5, 1.15, 0.975, segs), r = run(text, { rho: 1.15 });
  check('wind: signed direct wind per segment (m/s, + headwind) recovers the known CdA', r.ok && near(r.fit.cda, 0.28, 1e-5) && near(r.fit.f0, 4.5, 1e-4), r.errors);
  check('wind: air speed = ground m/s + wind', near(r.rows[1].va, 30 / 3.6 + 1.5, 1e-12) && near(r.rows[2].va, 35 / 3.6 - 1.5, 1e-12) && near(r.rows[2].x, r.rows[2].va ** 2, 1e-12));
  const noWind = run(text.split('\n').map(l => l.split(', ').slice(0, 2).join(', ')).join('\n'), { rho: 1.15 });
  check('wind: dropping the wind column does not give the same answer', !noWind.ok || Math.abs(noWind.fit.cda - 0.28) > 0.01, noWind.fit && noWind.fit.cda);
  const same = sep => { const x = run(synth(0.28, 4.5, 1.15, 0.975, segs, sep), { rho: 1.15 }); return x.ok && near(x.fit.cda, 0.28, 1e-5); };
  check('separators: comma, semicolon, tab and spaces all parse', same(',') && same(';') && same('\t') && same('  ') && same(' ; '));
}

// ---------------------------------------------------------------- parsing: no silent drops
{
  const one = (line, code) => { const p = F.parse(line); return p.rows.length === 0 && p.errors.length === 1 && p.errors[0].code === code && p.errors[0].line === 1; };
  const cases = [['abc,200', 'num'], ['speed,power', 'num'], ['30', 'cols'], ['30,200,1,5', 'cols'], ['30,2e2', 'num'], ['35,5 200', 'num'], ['5,200', 'speed'], ['95,200', 'speed'],
    ['30,5', 'power'], ['30,2500', 'power'], ['30,200,9', 'wind'], ['20,200,-6', 'air'], ['30,-200', 'power'], ['30,,1', 'num']];
  const wrong = cases.filter(c => !one(c[0], c[1]));
  check('parse: each kind of bad line is reported with its line number', wrong.length === 0, wrong.map(c => [c[0], F.parse(c[0]).errors]));
  const ok = F.parse('36, 200\n36,200,\n36\t200\t-1.5\n 36 200 +2 ');
  check('parse: valid forms (optional wind, empty wind, signs)', ok.errors.length === 0 && ok.rows.length === 4 && J(ok.rows.map(r => r.wind)) === '[0,0,-1.5,2]' && ok.rows.every(r => r.kmh === 36 && r.w === 200 && near(r.vg, 10, 1e-12)), ok);

  const good = synth(0.3, 5, 1.2, 0.975, SPEEDS).split('\n');
  const mixed = run([good[0], good[1], '30;abc', good[2], good[3], good[4], '999, 200'].join('\n'));
  const rowsErr = mixed.errors.find(e => e.code === 'rows');
  check('one bad line among good ones: nothing is calculated, the lines are listed', mixed.ok === false && mixed.stage === 'input' && mixed.fit === undefined && !!rowsErr
    && J(rowsErr.lines.map(x => [x.line, x.code])) === '[[3,"num"],[7,"speed"]]', mixed.errors);
  const many = F.parse(Array.from({ length: F.LIMITS.MAX_N + 1 }, () => '30,200').join('\n'));
  check('parse: more than the maximum number of segments is an error', many.errors.some(e => e.code === 'many'));
}

// ---------------------------------------------------------------- inputs that must be given
{
  const text = synth(0.3, 5, 1.2, 0.975, SPEEDS);
  check('conditions must be confirmed explicitly (all six, strictly true)', [undefined, [], [true, true, true, true, true], [true, true, true, true, true, false], [1, 1, 1, 1, 1, 1]]
    .every(c => { const r = run(text, { confirm: c }); return !r.ok && r.stage === 'input' && codes(r).includes('confirm') && r.fit === undefined; }));
  check('air density is required and bounded (no default)', [undefined, NaN, 0, 0.5, 1.6, '1.2'].every(v => { const r = run(text, { rho: v }); return !r.ok && codes(r).includes('rho'); }));
  check('crank efficiency is bounded; power meter location is required', codes(run(text, { eff: 0.8 })).includes('eff') && codes(run(text, { eff: 1.01 })).includes('eff') && codes(run(text, { eff: undefined })).includes('eff')
    && codes(run(text, { pm: 'spider?' })).includes('pm'));
  check('empty input is an error, not an empty result', codes(run('')).includes('empty') && codes(run(' \n \n')).includes('empty') && codes(F.analyze()).includes('empty'));
}

// ---------------------------------------------------------------- design gates
{
  const g = (segs, o) => run(synth(0.3, 5, 1.2, 0.975, segs), o);
  const few = g([[25], [35], [45]]), two = g([[30], [30], [45], [45]]), tight = g([[30], [31.9], [33.8], [35.7]]);
  check('needs at least 4 segments', !few.ok && few.stage === 'design' && codes(few).includes('few') && few.fit === undefined, few.errors);
  check('needs at least 3 distinct air speeds', !two.ok && J(codes(two)) === '["distinct"]' && two.nAir === 2, two.errors);
  check('needs an adequate spread of air speeds', !tight.ok && J(codes(tight)) === '["spread"]' && tight.nAir === 4, tight.errors);
  const w = g([[36, -2], [36, 0], [36, 2], [36, 3.5]]);
  check('distinct air speeds may come from wind at one ground speed', w.ok && w.nAir === 4 && near(w.fit.cda, 0.3, 1e-5), w.errors);
}

// ---------------------------------------------------------------- nonphysical and poor fits are rejected
{
  const big = run(synth(0.9, 5, 1.2, 0.975, SPEEDS)), neg = run(synth(0.3, -3, 1.2, 0.975, SPEEDS)), heavy = run(synth(0.3, 30, 1.2, 0.975, SPEEDS));
  const small = run(synth(0.1, 5, 1.2, 0.975, SPEEDS)), mess = run('25,200\n30,150\n35,300\n40,220\n45,260');
  check('CdA outside the accepted range is rejected', !big.ok && big.stage === 'fit' && J(codes(big)) === '["cda"]' && !small.ok && J(codes(small)) === '["cda"]', [big.errors, small.errors]);
  check('non-positive intercept is rejected', !neg.ok && J(codes(neg)) === '["icptNeg"]', neg.errors);
  check('implausibly large intercept is rejected', !heavy.ok && J(codes(heavy)) === '["icpt"]', heavy.errors);
  check('scattered data: negative slope and poor R² are rejected, diagnostics still returned', !mess.ok && codes(mess).includes('slope') && codes(mess).includes('r2') && mess.rows.length === 5 && Number.isFinite(mess.fit.rmse), mess.errors);
  const c = { cid: 'cA', disc: 'race' };
  check('a rejected analysis can never become a record', [big, neg, heavy, small, mess, run(''), run('30,200')].every(r => F.record(r, { testDate: '2026-12-10' }, c, '2026-12-16') === null));
  check('direct fit(): residual flag above 5 % of the fitted force', (() => {
    const rows = F.parse(synth(0.3, 5, 1.2, 0.975, SPEEDS)).rows; rows[2].w *= 1.2;
    const f = F.fit(rows, 1.2, 0.975); return f.rows[2].flag === true && f.rows[2].res > 0 && f.r2 < 1 && f.rmse > 0 && f.cdaCi > 0;
  })());
}

// ---------------------------------------------------------------- synthetic demo
{
  const d = F.DEMO, r = F.analyze({ text: d.text, rho: d.rho, pm: d.pm, eff: d.eff, demo: true });
  check('demo: analyses without confirmations, is flagged as demo and passes the gates', r.ok && r.demo === true && near(r.fit.cda, d.cda, 0.03) && r.fit.rmse > 0, [r.errors, r.fit && r.fit.cda]);
  check('demo: marked as synthetic and unsavable in every language', F.T.demoBan.every(s => /<b>/.test(s)) && /Synthetic demo — not a measurement/.test(F.T.demoBan[1]) && /cannot be saved/.test(F.T.demoBan[1]));
  const c = { cid: 'cA', disc: 'race' };
  check('demo: no record can be made from it', F.record(r, { testDate: '2026-12-10' }, c, '2026-12-16') === null);
  const pasted = run(d.text, { rho: d.rho });
  check('demo rows pasted back by hand are still a demo', pasted.ok && pasted.demo === true && F.record(pasted, { testDate: '2026-12-10' }, c, '2026-12-16') === null);
  const real = run(synth(0.3, 5, 1.2, 0.975, SPEEDS)), rec = F.record(real, { testDate: '2026-12-10' }, c, '2026-12-16');
  const ls = store({ 'bf.state': J({ clientId: 'cA', disc: 'race' }) });
  check('a record carrying a demo flag is invalid and is not saved', F.valid(rec, 'cA', 'race') && !F.valid({ ...rec, demo: true }, 'cA', 'race') && !F.valid({ ...rec, demo: false }, 'cA', 'race')
    && F.save({ ...rec, demo: true }, c, ls).code === 'invalid' && !ls.m.has('bf.field.cA'));
}

// ---------------------------------------------------------------- scenario
{
  const est = { cda: 0.3, cdaCi: 0.02, rho: 1.2 };
  const a = F.scenario(est, 36, 0), b = F.scenario(est, 36, 2), t = F.scenario(est, 36, -2);
  check('scenario: aero power = ½ρ·CdA·air² × ground speed', near(a.w, 180, 1e-9) && near(b.w, 259.2, 1e-9) && near(t.w, 115.2, 1e-9), [a, b, t]);
  check('scenario: range from the ± interval', near(a.lo, 168, 1e-9) && near(a.hi, 192, 1e-9));
  check('scenario: bad input, tailwind ≥ speed and missing estimate', F.scenario(est, 5, 0).code === 'bad' && F.scenario(est, NaN, 0).code === 'bad' && F.scenario(est, 36, 9).code === 'bad'
    && F.scenario(est, 20, -6).code === 'tail' && F.scenario(null, 36, 0) === null);
}

// ---------------------------------------------------------------- scoped storage and validation
const REAL = run(synth(0.3, 5, 1.2, 0.975, [[25, 0], [30, 1], [36, 0], [40, -0.5], [45, 0]]));
{
  const state = (cid, disc, name = 'Rider A') => J({ clientId: cid, disc, rider: { name } });
  const ls = store({ 'bf.state': state('cA', 'tt'), 'bf.field': J({ v: 1, d: { tt: { cda: 0.9 } } }), 'bf.aero.cA': '{"cda":0.301}' });
  const c = F.ctx(ls);
  check('ctx: client and discipline come from bf.state only', c.cid === 'cA' && c.disc === 'tt' && c.name === 'Rider A');
  check('ctx: no client, unknown discipline or no state give no scope', F.ctx(store({ 'bf.state': J({ disc: 'tt' }) })).cid === null && F.ctx(store({ 'bf.state': J({ clientId: 'cA', disc: 'bmx' }) })).disc === null
    && F.ctx(store({ 'bf.state': J({ clientId: 'cA' }) })).disc === null && F.ctx(store()) === null && F.ctx(null) === null);

  const rec = F.record(REAL, { testDate: '2026-12-10', setup: '  TT bars <b>low</b>\n' + 'x'.repeat(200) }, c, '2026-12-16');
  check('record: summary fields only, rounded, with setup trimmed to 80 characters', !!rec && J(Object.keys(rec).sort()) === J(F.FIELDS.slice().sort()) && rec.cda === 0.3 && rec.f0 === 5 && rec.setup.length === 80
    && rec.setup.startsWith('TT bars <b>low</b> x') && rec.n === 5 && rec.vMin === 25 && rec.vMax === 45 && rec.windMin === -0.5 && rec.windMax === 1 && rec.clientId === 'cA' && rec.disc === 'tt', rec);
  check('record: no raw rows, powers or text', !('rows' in rec) && !('text' in rec) && !/"w"|"kmh"|"rows"/.test(J(rec)));
  check('nothing is stored before an explicit save', !ls.m.has('bf.field.cA'));

  check('save: stored under the client key, by discipline', F.save(rec, c, ls).ok === true && J(Object.keys(JSON.parse(ls.m.get('bf.field.cA')).d)) === '["tt"]');
  check('save: the unscoped key and the aero keys are untouched', ls.m.get('bf.field') === J({ v: 1, d: { tt: { cda: 0.9 } } }) && ls.m.get('bf.aero.cA') === '{"cda":0.301}' && !/bf\.aero/.test(src.replace(/\/\*[\s\S]*?\*\//, '')));
  check('load: same client and discipline only', J(F.load('cA', 'tt', ls)) === J(rec) && F.load('cA', 'race', ls) === null && F.load('cB', 'tt', ls) === null);
  check('load: no global fallback without a client or discipline', F.load(undefined, 'tt', ls) === null && F.load('', 'tt', ls) === null && F.load(null, 'tt', ls) === null && F.load('cA', undefined, ls) === null && F.load('cA', '__proto__', ls) === null);

  // stale scope: the workbench moved on after the page captured its client
  ls.setItem('bf.state', state('cB', 'tt'));
  check('stale client: save is refused and nothing is written for either client', F.save({ ...rec, cda: 0.25 }, c, ls).code === 'stale' && F.load('cA', 'tt', ls).cda === 0.3 && !ls.m.has('bf.field.cB'));
  check('stale client: clear is refused', F.clear(c, ls).code === 'stale' && F.load('cA', 'tt', ls) !== null);
  ls.setItem('bf.state', state('cA', 'race'));
  check('stale discipline: save is refused', F.save(rec, c, ls).code === 'stale' && F.load('cA', 'race', ls) === null);
  check("a record can only be saved into its own scope", F.save(rec, F.ctx(ls), ls).code === 'invalid' && F.load('cA', 'race', ls) === null);
  check('no scope: save and clear are refused', F.save(rec, { cid: null, disc: 'tt' }, ls).code === 'noscope' && F.save(rec, null, ls).code === 'noscope' && F.clear({ cid: 'cA', disc: null }, ls).code === 'noscope'
    && F.record(REAL, { testDate: '2026-12-10' }, { cid: null, disc: 'tt' }, '2026-12-16') === null);

  // a second discipline keeps the first; clearing is per discipline
  const cR = F.ctx(ls), recR = F.record(REAL, { testDate: '2026-12-11', setup: 'hoods' }, cR, '2026-12-16');
  check('second discipline: saved next to the first', F.save(recR, cR, ls).ok && F.load('cA', 'race', ls).setup === 'hoods' && F.load('cA', 'tt', ls).cda === 0.3);
  check('clear: only the captured discipline', F.clear(cR, ls).ok && F.load('cA', 'race', ls) === null && F.load('cA', 'tt', ls) !== null);
  ls.setItem('bf.state', state('cA', 'tt'));
  check('clear: the last one removes the key', F.clear(c, ls).ok && !ls.m.has('bf.field.cA') && ls.m.has('bf.field'));

  // stored data is validated on every read
  const put = (cid, d) => store({ ['bf.field.' + cid]: J({ v: 1, d }) });
  const bad = [['CdA out of range', { cda: 5 }], ['negative CdA', { cda: -0.3 }], ['string CdA', { cda: '0.3' }], ['interval too wide', { cdaCi: 0.2 }], ['low R²', { r2: 0.5 }], ['intercept', { f0: 0 }],
    ['density', { rho: 3 }], ['bad date', { testDate: '2026-13-40' }], ['date type', { savedAt: 20261216 }], ['long setup', { setup: 'x'.repeat(81) }], ['setup type', { setup: { a: 1 } }], ['too few segments', { n: 3 }],
    ['fractional n', { n: 5.5 }], ['hub with efficiency', { pm: 'hub' }], ['unknown meter', { pm: 'x' }], ['not confirmed', { confirmed: false }], ['other method', { m: 'x' }], ['other version', { v: 2 }],
    ['other client', { clientId: 'cB' }], ['other discipline', { disc: 'race' }], ['wind order', { windMin: 2, windMax: 1 }], ['speed order', { vMin: 50, vMax: 40 }], ['no spread', { aMin: 9, aMax: 10 }], ['NaN', { rmse: null }]];
  const leaked = bad.filter(([, o]) => F.valid({ ...rec, ...o }, 'cA', 'tt') || F.load('cA', 'tt', put('cA', { tt: { ...rec, ...o } })) !== null).map(x => x[0]);
  check('validation: tampered records are not loaded', F.load('cA', 'tt', put('cA', { tt: rec })) !== null && leaked.length === 0, leaked);
  check("validation: another client's record copied under this client's key is not loaded", F.load('cB', 'tt', put('cB', { tt: rec })) === null && F.load('cA', 'race', put('cA', { race: rec })) === null);
  check('validation: garbage storage is ignored', [null, '', 'x', '[]', '{"v":1}', '{"v":1,"d":[]}', '{"v":1,"d":{"tt":null}}', '{"v":2,"d":{}}', '7'].every(s => F.load('cA', 'tt', store(s === null ? {} : { 'bf.field.cA': s })) === null)
    && F.load('cA', 'tt', { getItem() { throw new Error('denied'); } }) === null && F.load('cA', 'tt', null) === null);
  check('storage failure on save is reported, not thrown', F.save(rec, c, { getItem: k => (k === 'bf.state' ? state('cA', 'tt') : null), setItem() { throw new Error('quota'); }, removeItem() {} }).code === 'storage');
}

// ---------------------------------------------------------------- Fit report
{
  const ls = store({ 'bf.state': J({ clientId: 'cA', disc: 'tt' }) }), c = F.ctx(ls);
  F.save(F.record(REAL, { testDate: '2026-12-10', setup: 'TT <b>low</b> & "aero"' }, c, '2026-12-16'), c, ls);
  const en = F.reportHtml('cA', 'tt', 'en', ls), zh = F.reportHtml('cA', 'tt', 'zh', ls), ja = F.reportHtml('cA', 'tt', 'ja', ls);
  check('report: dated result with CdA, intercept and fit quality, no false precision', en.startsWith('<h3>Field CdA estimate') && en.includes('<b>0.30 m²</b> ± 0.01') && en.includes('5.0 N ± 0.1')
    && en.includes('R² &gt;0.999') && en.includes('RMSE &lt;0.1 N') && en.includes('5 segments') && en.includes('2026-12-10 / 2026-12-16') && !/0\.300|0\.2999|0\.3000/.test(en), en);
  check('report: setup and test conditions', en.includes('crank side, assumed drivetrain efficiency 97.5%') && en.includes('1.200 kg/m³') && en.includes('ground 25.0–45.0 km/h') && en.includes('entered per segment, −0.5 to +1.0 m/s')
    && /level ground, steady speed, real power meter/.test(en), en);
  check('report: free text is escaped', en.includes('TT &lt;b&gt;low&lt;/b&gt; &amp; &quot;aero&quot;') && !en.includes('<b>low</b>'));
  check('report: links the study and states the limits', en.includes('href="https://pubmed.ncbi.nlm.nih.gov/20881880/"') && en.includes('rel="noopener noreferrer"') && en.includes('PMID 20881880')
    && /own heuristics/.test(en) && /separate from the illustrative 3D CdA/.test(en) && /residuals only/.test(en));
  check('report: zh and ja are translated', zh.includes('實測 CdA 估算') && ja.includes('実走 CdA 推定') && zh !== en && ja !== zh && [zh, ja].every(h => h.includes('PMID 20881880') && h.includes('<b>0.30 m²</b>')));
  check('report: table has a header row (stacked mobile layout) and the report class', /<table class="stack"><thead><tr><th scope="col">Item<\/th><th scope="col">Value<\/th><\/tr><\/thead>/.test(en));
  check('report: other client, other discipline or no client show nothing', F.reportHtml('cB', 'tt', 'en', ls) === '' && F.reportHtml('cA', 'race', 'en', ls) === '' && F.reportHtml(undefined, 'tt', 'en', ls) === ''
    && F.reportHtml('cA', undefined, 'en', ls) === '');
  check('report: never throws', F.reportHtml('cA', 'tt', 'en', { getItem() { throw new Error('denied'); } }) === '' && F.reportHtml('cA', 'tt', 'xx', ls).includes('實測'));
  const noWind = store({ 'bf.state': J({ clientId: 'cA', disc: 'tt' }) });
  F.save(F.record(run(synth(0.3, 5, 1.2, 1, SPEEDS), { pm: 'hub' }), { testDate: '2026-12-10' }, c, '2026-12-16'), c, noWind);
  const h = F.reportHtml('cA', 'tt', 'en', noWind);
  check('report: hub meter, no wind and no setup row', h.includes('rear hub, no drivetrain correction') && h.includes('none entered (treated as calm)') && !h.includes('Setup / position'), h);
}

// ---------------------------------------------------------------- hooks: index.html and aero.html
{
  const tag = html.indexOf('<script src="field.js'), main = html.indexOf('\nconst LANG=');
  check('index.html: field.js is a plain script before the main script', tag > 0 && main > tag && !/<script[^>]*type="module"[^>]*field\.js/.test(html));
  const rr = fn(html, 'renderReport');
  check('index.html: guarded report call after the existing blocks, scoped to the active client and discipline',
    /h\+=aeroHtml\(\);\s*if\(typeof FitMeasure!=='undefined'\)h\+=FitMeasure\.html\(a,LANG\);\s*if\(typeof FitField!=='undefined'\)h\+=FitField\.reportHtml\(S\.clientId,S\.disc,LANG\);/.test(rr) && (rr.match(/FitField/g) || []).length === 2);
  check('index.html: aeroHtml() and recommend() do not use the field estimate', !/FitField|bf\.field/.test(fn(html, 'aeroHtml')) && !/FitField|bf\.field/.test(fn(html, 'recommend')));
  check('index.html: FitField is only used by the report; nothing initialises the estimator there', (html.match(/FitField/g) || []).length === 2 && !/FitField\.init/.test(html));

  const a = html.indexOf("$('#clients').addEventListener('click'"), b = html.indexOf('}}});', a);
  const boxed = d => J({ v: 1, d });
  const ls = store({ 'bf.field': 'legacy', 'bf.field.cA': boxed({}), 'bf.field.cB': boxed({}), 'bf.field.cAB': boxed({}), 'bf.fieldCompare.cA': 'a', 'bf.fieldCompare.cB': 'b' });
  let handler, cl = [{ id: 'cA' }, { id: 'cB' }], recs = [];
  vm.runInNewContext(html.slice(a, b + 5), {
    $: () => ({ addEventListener: (t, f) => { handler = f; } }), localStorage: ls, tr: x => x, save() {}, loadClient() {}, renderHist() {}, renderPc() {},
    getCl: () => cl, putCl: c => { cl = c; }, getRecs: () => recs, putRecs: r => { recs = r; },
  });
  const target = { dataset: { delc: 'cA' }, classList: { add() {} } };
  handler({ target });
  check('client deletion: arming does not touch the field result', ls.m.has('bf.field.cA'));
  handler({ target });
  check("client deletion: removes that client's field result only", cl.length === 1 && !ls.m.has('bf.field.cA') && !ls.m.has('bf.fieldCompare.cA') && ls.m.get('bf.fieldCompare.cB') === 'b' && ls.m.has('bf.field.cB') && ls.m.has('bf.field.cAB') && ls.m.get('bf.field') === 'legacy', [...ls.m.keys()]);

  const s1 = page.indexOf('<script src="field.js'), s2 = page.indexOf('FitField.init('), s3 = page.indexOf('<script type="module"');
  check('aero.html: field.js and its init are plain scripts before the WebGL module', s1 > 0 && s2 > s1 && s3 > s2 && page.includes("const fieldUI=FitField.init(document.getElementById('fieldCard'))"));
  const card = page.indexOf('<section class="card full" id="fieldCard"'), meth = page.indexOf('方法與限制');
  check('aero.html: full-width field tools in sequence before methods, outside the 3D columns', page.indexOf('id="rideImport"') > page.indexOf('</aside>') && card > page.indexOf('id="rideImport"') && page.indexOf('id="fieldCompare"') > card && meth > page.indexOf('id="fieldCompare"'));
  check('aero.html: the card has no data-t text (field.js translates itself)', !/data-t/.test(page.slice(card, page.indexOf('</section>', card))));
}

// ---------------------------------------------------------------- module shape
{
  const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  check('field.js: no imports, no network, no unscoped storage key', !/\brequire\s*\(|\bimport\b|\bfetch\s*\(|XMLHttpRequest/.test(code) && !/Item\(\s*'bf\.field'\s*[,)]/.test(code) && !/Item\(KEY\s*[,)]/.test(code));
  check('field.js: the only writes are the scoped key', (code.match(/\.setItem\(/g) || []).length === 2 && (code.match(/setItem\(([^,]+),/g) || []).every(s => /setItem\(KEY \+ c\.cid,/.test(s)), code.match(/setItem\(([^,]+),/g));
  check('init: without an element or a document nothing happens', F.init(null) === null && F.init({}, {}) === null);
  const sb = { window: {} };
  vm.runInNewContext(src, sb);
  check('browser: plain script defines window.FitField', typeof sb.window.FitField === 'object' && typeof sb.window.FitField.analyze === 'function' && typeof sb.window.FitField.init === 'function');
}

console.log(fail ? '\n' + fail + ' FAILED' : '\nall passed');
process.exit(fail ? 1 : 0);
