// History posture comparison: two saved sessions of the active client and discipline, compared from the stored v1.32 posture / up statistics.
// Run: node tests/compare-posture.cjs   (no dependencies; exits non-zero on failure)
// Production code (pcRows, pcModel, pcHtml, renderPc and the change listener) is pulled out of index.html by name and run on synthetic records.
const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const html = read('index.html');

function line(re) { const m = html.match(re); if (!m) throw new Error('line not found: ' + re); return m[0]; }
const cst = name => line(new RegExp('^const ' + name + '=.*$', 'm'));
function fn(name) { // a top-level `function name(` … matching `}`
  const i = html.indexOf('\nfunction ' + name + '(');
  if (i < 0) throw new Error('function not found: ' + name);
  let j = html.indexOf('{', i), d = 0;
  for (; j < html.length; j++) { if (html[j] === '{') d++; else if (html[j] === '}' && --d === 0) break; }
  return html.slice(i + 1, j + 1);
}
let fail = 0;
function check(name, cond, info) {
  console.log((cond ? 'ok   ' : 'FAIL ') + name + (cond ? '' : '  →  ' + JSON.stringify(info)));
  if (!cond) fail++;
}
const J = x => JSON.stringify(x), cnt = (h, re) => (h.match(re) || []).length;
const win = {};
vm.runInNewContext(read('i18n.js'), { window: win });
const I18N = win.I18N;

const PURE = [cst('esc'), cst('tr'), fn('pcRows'), fn('pcModel'), fn('pcHtml')].join('\n');
const stored = x => (x === undefined ? x : JSON.parse(J(x))); // what localStorage gives back: NaN / Infinity → null, undefined dropped
const run = (expr, ctx, lang = 'zh') => vm.runInNewContext(PURE + '\n' + expr, { LANG: lang, I18N, ...ctx });
const keys = a => JSON.parse(run('JSON.stringify(Object.keys(pcRows(A)))', { A: stored(a) }));
const model = (recs, cid, disc, sel) => JSON.parse(run('JSON.stringify(pcModel(R,C,D,SEL)??null)', { R: stored(recs), C: cid, D: disc, SEL: sel }));
const view = (recs, cid, disc, sel, lang) => run('pcHtml(pcModel(R,C,D,SEL))', { R: stored(recs), C: cid, D: disc, SEL: sel }, lang);

// ---- synthetic saved records (same shape as summarize() / summarizeFront() output) ----
const ST = (med, p5, p95, n) => ({ med, p5, p95, n });
const side = (s, t) => ({ v: 1, unit: 'cycle', line: 'shoulderHip', side: s, cycles: t && t.n, torso: t });
const cam = (v, up) => ({ view: v, gate: 1, n: up.n, up: { v: 1, unit: 'frame', ...up } });
const FUP = (o = {}) => ({ n: 60, shT: ST(-1.2, -2.5, .4, 60), elSp: ST(82, 80, 84, 55), noseUp: ST(50, 44.5, 53, 50), noseX: ST(-3, -6, 1, 50), ...o });
const RUP = (o = {}) => ({ n: 40, shT: ST(.6, -1, 2, 40), elSp: ST(90, 88, 93, 40), ...o });
const FULL = () => ({ posture: side('L', ST(31, 30.1, 31.9, 12)), front: cam('front', FUP()), cam3: cam('rear', RUP()) });
const day = id => '2026-12-' + String(id).padStart(2, '0');
const rec = (id, clientId, disc, a = {}) => ({ id, clientId, name: String(clientId || ''), date: day(id), disc, a: { ts: day(id) + ' 10:00:00', n: 12, kneeExt: 150, torso: 35, ...a }, bike: {} });
const rowK = m => m.rows.map(r => r.k).join();
const picked = (h, k) => ((h.split('<select data-pc="' + k + '"')[1] || '').split('</select>')[0].match(/value="([^"]*)" selected/) || [])[1];

// newest first, riders and disciplines interleaved; 6 is a record from before v1.32
const MIX = () => [
  rec(9, 'A', 'race', { posture: side('L', ST(29.5, 28, 31, 14)), front: cam('front', FUP({ shT: ST(.4, -1, 1.5, 60) })), cam3: cam('rear', RUP()) }),
  rec(8, 'B', 'race', FULL()),
  rec(7, 'A', 'tt', FULL()),
  rec(6, 'A', 'race'),
  rec(5, 'A', 'race', { ...FULL(), cam3: cam('rear', RUP({ elSp: ST(90, 88, 93, 12) })) }),
  rec(4, 'A', 'race', FULL()),
];

// ---------------------------------------------------------------- which statistics of one record count
{
  check('pcRows: full record → side torso, front tilt / elbows / nose, rear tilt / elbows', keys(FULL()).join() === 'sideL.torso,front.shT,front.elSp,front.noseUp,front.noseX,rear.shT,rear.elSp', keys(FULL()));
  const t = s => keys({ posture: side('R', s) }).join(), f = s => keys({ front: cam('front', { n: 60, shT: s }) }).join();
  check('pcRows: exactly 3 cycles / 20 frames are enough, 2 / 19 are not', t(ST(31, 30, 32, 3)) === 'sideR.torso' && t(ST(31, 30, 32, 2)) === '' && f(ST(1, 0, 2, 20)) === 'front.shT' && f(ST(1, 0, 2, 19)) === '');
  check('pcRows: a true zero median is a value', f(ST(0, 0, 0, 30)) === 'front.shT' && t(ST(0, -1, 1, 5)) === 'sideR.torso');
  check('pcRows: NaN / Infinity (null after serialization), null, text, missing or non-integer counts and inverted intervals are not values',
    [ST(NaN, 0, 2, 30), ST(1, -Infinity, 2, 30), ST(1, 0, Infinity, 30), ST(null, null, null, 30), ST('1', 0, 2, 30), ST(1, 0, 2, '30'), ST(1, 0, 2, 30.5), ST(1, 0, 2, undefined), ST(5, 9, 1, 30), ST(1, 2, 3, 30), null, 'x', {}]
      .every(s => f(s) === '' && t(s) === ''));
  check('pcRows: unknown or missing measured side → no side value', ['', null, undefined, 'X', 'l'].every(s => keys({ posture: side(s, ST(31, 30, 32, 9)) }).length === 0));
  check('pcRows: records from before v1.32, sample data and malformed input → nothing, no guess from the old torso / head fields',
    [{ n: 12, torso: 35, front: { view: 'front', n: 50, head: 3, shT: 1 }, cam3: { view: 'rear', n: 50, shT: 2 } }, { ...FULL(), sample: true }, null, undefined, 'x', 7, { posture: 'x', front: 'y', cam3: 7 },
      { posture: { ...side('L', ST(31, 30, 32, 9)), v: undefined } }, { front: { view: 'front', n: 60, up: { ...FUP(), v: undefined } } }, { front: { n: 60, up: { v: 1, ...FUP() } } }].every(a => keys(a).length === 0));
  check('pcRows: the view decides, not the slot — rear in slot 2 and front in slot 3', keys({ front: cam('rear', RUP()), cam3: cam('front', FUP()) }).join() === 'front.shT,front.elSp,front.noseUp,front.noseX,rear.shT,rear.elSp');
  check('pcRows: nose statistics stored in a rear record are never read', keys({ cam3: cam('rear', { ...RUP(), noseUp: ST(50, 40, 60, 40), noseX: ST(5, 4, 6, 40) }) }).join() === 'rear.shT,rear.elSp');
  check('pcRows: two cameras claiming the same view → that view is left out rather than picked by slot', keys({ front: cam('front', FUP()), cam3: cam('front', FUP()) }).length === 0);
}

// ---------------------------------------------------------------- default pair, scope, selection
{
  const m = model(MIX(), 'A', 'race');
  check('default: latest two comparable sessions of the active client and discipline (B = newest, A = the one before)', m && m.a === '5' && m.b === '9', m);
  check('choices: only that client and discipline, newest first, with timestamps; old record, other client and other discipline are absent',
    J(m.opts) === J([{ id: '9', ts: '2026-12-09 10:00:00' }, { id: '5', ts: '2026-12-05 10:00:00' }, { id: '4', ts: '2026-12-04 10:00:00' }]), m.opts);
  check('rows: only items valid in both sessions (rear elbow span has 12 frames in A → left out)', rowK(m) === 'sideL.torso,front.shT,front.elSp,front.noseUp,front.noseX,rear.shT', rowK(m));
  check('scope: other client / other discipline with a single session, unknown client, missing client or discipline → nothing',
    [['B', 'race'], ['A', 'tt'], ['A', 'endu'], ['C', 'race'], ['', 'race'], [undefined, 'race'], [null, 'race'], ['A', ''], ['A', undefined]].every(([c, d]) => model(MIX(), c, d) === null));
  const legacy = [rec(3, undefined, 'race', FULL()), rec(2, undefined, 'race', FULL()), rec(1, '', 'race', FULL())];
  check('scope: sessions without a client id are never paired', model(legacy, undefined, 'race') === null && model(legacy, '', 'race') === null);
  check('hidden: empty history, one session, only old records, only one usable session, not an array',
    model([], 'A', 'race') === null && model([rec(1, 'A', 'race', FULL())], 'A', 'race') === null && model([rec(2, 'A', 'race'), rec(1, 'A', 'race')], 'A', 'race') === null
    && model([rec(2, 'A', 'race', FULL()), rec(1, 'A', 'race')], 'A', 'race') === null && model(null, 'A', 'race') === null && view([], 'A', 'race') === '' && view(MIX(), 'B', 'race') === '');
  check('hidden: side views of different measured sides and nothing else in common', model([rec(2, 'A', 'race', { posture: side('L', ST(31, 30, 32, 9)) }), rec(1, 'A', 'race', { posture: side('R', ST(31, 30, 32, 9)) })], 'A', 'race') === null);
  const lr = model([rec(2, 'A', 'race', { ...FULL(), posture: side('R', ST(31, 30, 32, 9)) }), rec(1, 'A', 'race', FULL())], 'A', 'race');
  check('side: different measured sides → no torso row, camera rows still compared', lr && !/side/.test(rowK(lr)) && /front\.shT/.test(rowK(lr)) && /rear\.elSp/.test(rowK(lr)), lr && rowK(lr));
  const bad = { posture: side('L', ST(NaN, NaN, NaN, 12)), front: cam('front', FUP({ shT: ST(NaN, NaN, NaN, 60), elSp: ST(null, null, null, 19) })), cam3: cam('rear', RUP()) };
  const z = [rec(2, 'A', 'race', bad), rec(1, 'A', 'race', FULL())], zm = model(z, 'A', 'race'), zh = view(z, 'A', 'race');
  check('no false zero: statistics that became null in storage give no row and no 0', rowK(zm) === 'front.noseUp,front.noseX,rear.shT,rear.elSp' && !/軀幹角|手肘間距（% 肩距）<\/td>|NaN|null|undefined/.test(zh.replace(/・手肘間距（% 肩距）<\/td><td class="num">90\.0%/, '')), [rowK(zm), zh]);

  // the newest session has no partner → the default moves on to the newest pair that can be compared
  const skip = [rec(4, 'A', 'race', { posture: side('R', ST(31, 30, 32, 9)) }), rec(3, 'A', 'race', FULL()), rec(2, 'A', 'race'), rec(1, 'A', 'race', FULL())], sm = model(skip, 'A', 'race');
  check('default: a newest session with nothing in common is skipped, not paired by position', sm.b === '3' && sm.a === '1' && sm.opts.map(o => o.id).join() === '3,1', sm);

  check('selection: any two distinct sessions, in either order', (s => s.a === '9' && s.b === '4')(model(MIX(), 'A', 'race', { a: '9', b: '4' })) && (s => s.a === '4' && s.b === '5')(model(MIX(), 'A', 'race', { a: 4, b: 5 })));
  check('selection: the same session twice, a deleted one, another client\'s, another discipline\'s or an old record falls back to the default',
    [{ a: '9', b: '9' }, { a: '99', b: '9' }, { a: '5', b: '8' }, { a: '7', b: '9' }, { a: '6', b: '9' }, {}, null, 'x'].every(s => (r => r.a === '5' && r.b === '9')(model(MIX(), 'A', 'race', s))));
  const dup = model([rec(2, 'A', 'race', FULL()), rec(2, 'A', 'race', FULL()), rec(1, 'A', 'race', FULL())], 'A', 'race');
  check('choices: a duplicated record id is offered once', dup.opts.map(o => o.id).join() === '2,1' && dup.a === '1' && dup.b === '2', dup.opts);

  // slots differ between the two sessions
  const X = rec(2, 'A', 'race', { front: cam('rear', RUP({ shT: ST(2, 1, 3, 40) })), cam3: cam('front', FUP({ elSp: ST(70, 69, 71, 30) })) }), Y = rec(1, 'A', 'race', { front: cam('front', FUP()) });
  const sw = model([X, Y], 'A', 'race'), el = sw.rows.find(r => r.k === 'front.elSp');
  check('views matched by view, not by slot: front in slot 3 vs front in slot 2; rear present in one session only → no rear row',
    rowK(sw) === 'front.shT,front.elSp,front.noseUp,front.noseX' && el.a.med === 82 && el.b.med === 70, sw.rows);
  const nose = o => cam('rear', { ...RUP(), noseUp: ST(50, 40, 60, 40), noseX: ST(5, 4, 6, 40), ...o });
  const rr = [rec(2, 'A', 'race', { cam3: nose() }), rec(1, 'A', 'race', { front: nose() })], rh = view(rr, 'A', 'race');
  check('rear vs rear: tilt and elbow span only, no nose row whatever the records contain', rowK(model(rr, 'A', 'race')) === 'rear.shT,rear.elSp' && !rh.includes('鼻尖') && !/(?:50|5)\.0%/.test(rh) && cnt(rh, /<tr><td>/g) === 2, rh);
}

// ---------------------------------------------------------------- rendering
{
  const h = view(MIX(), 'A', 'race');
  check('render: heading, two selectors, one responsive table with median (P5–P95), B − A and valid counts',
    cnt(h, /<h3>/g) === 1 && h.includes('姿勢比較（同一客戶、同一項目的兩筆紀錄）') && cnt(h, /<select data-pc=/g) === 2 && cnt(h, /<table class="stack">/g) === 1 && cnt(h, /<tr><td>/g) === 6
    && h.includes('<th class="num">A 中位數（P5–P95）</th><th class="num">B 中位數（P5–P95）</th><th class="num">B − A（中位數）</th><th class="num">有效數 A / B</th>'), h);
  check('render: side torso row — A, B, signed B − A, cycle counts, measured side',
    h.includes('<tr><td>側面・軀幹角（肩–髖連線） <small class="note">記錄側：左</small></td><td class="num">31.0° <small class="note">(30.1° ～ 31.9°)</small></td><td class="num">29.5° <small class="note">(28.0° ～ 31.0°)</small></td><td class="num"><b>-1.5°</b></td><td class="num">12 / 14 圈</td></tr>'), h);
  check('render: front shoulder tilt — signed values, positive delta, frame counts',
    h.includes('<tr><td>正面・肩膀傾斜</td><td class="num">-1.2° <small class="note">(-2.5° ～ +0.4°)</small></td><td class="num">+0.4° <small class="note">(-1.0° ～ +1.5°)</small></td><td class="num"><b>+1.6°</b></td><td class="num">60 / 60 格</td></tr>'), h);
  check('render: unchanged median → 0.0 without a sign; rear row present',
    h.includes('<td>正面・手肘間距（% 肩距）</td><td class="num">82.0% <small class="note">(80.0% ～ 84.0%)</small></td><td class="num">82.0% <small class="note">(80.0% ～ 84.0%)</small></td><td class="num"><b>0.0%</b></td><td class="num">55 / 55 格</td>')
    && h.includes('<td>後方・肩膀傾斜</td>') && !h.includes('後方・手肘間距'), h);
  check('render: each selector shows its own session selected and the other one disabled, with timestamps',
    picked(h, 'a') === '5' && picked(h, 'b') === '9' && cnt(h, /<option value="9" disabled>2026-12-09 10:00:00<\/option>/g) === 1 && cnt(h, /<option value="5" disabled>2026-12-05 10:00:00<\/option>/g) === 1
    && cnt(h, /<option value="4">2026-12-04 10:00:00<\/option>/g) === 2 && cnt(h, /<option /g) === 6, h);
  const rv = view(MIX(), 'A', 'race', { a: '9', b: '5' });
  check('render: swapping A and B flips the sign of the delta', rv.includes('<b>+1.5°</b>') && rv.includes('<b>-1.6°</b>') && picked(rv, 'a') === '9' && picked(rv, 'b') === '5', rv);

  // values that round to zero, on either side of it
  const tiny = (a, b) => view([rec(2, 'A', 'race', { front: cam('front', { n: 30, shT: b }) }), rec(1, 'A', 'race', { front: cam('front', { n: 30, shT: a }) })], 'A', 'race');
  const n0 = tiny(ST(.04, -.04, .04, 30), ST(0, -.04, .04, 30)), p0 = tiny(ST(-.04, -.04, .04, 30), ST(.004, 0, .04, 30));
  check('render: nothing rounds to −0.0 or +0.0 (median, interval or delta)', [n0, p0].every(x => !/[-+−]0\.0[°%]/.test(x) && cnt(x, /<b>0\.0°<\/b>/g) === 1 && cnt(x, />0\.0° <small/g) === 2 && cnt(x, /\(0\.0° ～ 0\.0°\)/g) === 2), [n0, p0]);
  check('render: floating-point noise does not leak into the delta', tiny(ST(.1, 0, 1, 30), ST(.3, 0, 1, 30)).includes('<b>+0.2°</b>') && tiny(ST(.3, 0, 1, 30), ST(.1, 0, 1, 30)).includes('<b>-0.2°</b>'));

  // a chosen pair with nothing in common
  const tri = [rec(3, 'A', 'race', { front: cam('front', FUP()) }), rec(2, 'A', 'race', { posture: side('L', ST(31, 30, 32, 9)), front: cam('front', FUP()) }), rec(1, 'A', 'race', { posture: side('L', ST(30, 29, 31, 9)) })];
  const nc = view(tri, 'A', 'race', { a: '1', b: '3' });
  check('render: a chosen pair without a common item says so instead of showing numbers', nc.includes('這兩筆紀錄沒有可比對的相同項目。') && !nc.includes('<table') && picked(nc, 'a') === '1' && picked(nc, 'b') === '3' && !/\d\.\d[°%]/.test(nc), nc);

  const odd = [rec(2, 'A', 'race', { ...FULL(), ts: '<img src=x>' }), rec(1, 'A', 'race', { ...FULL(), ts: undefined })], oh = view(odd, 'A', 'race');
  check('render: timestamp is escaped; a record without one falls back to its date', !oh.includes('<img') && oh.includes('&lt;img src=x&gt;') && oh.includes('>2026-12-01</option>'), oh);

  // wording
  const en = view(MIX(), 'A', 'race', null, 'en'), ja = view(MIX(), 'A', 'race', null, 'ja'), all = [h, en, ja];
  const tk = [...new Set([...fn('pcHtml').matchAll(/\btr\('([^'\\]*)'\)/g)].map(m => m[1]))];
  const miss = tk.filter(k => !(Array.isArray(I18N[k]) && I18N[k].length === 2 && I18N[k].every(s => typeof s === 'string' && s.trim())));
  check('i18n: every string of the comparison has English and Japanese', tk.length >= 18 && miss.length === 0, miss);
  check('English: fully translated', /Posture comparison \(two saved sessions, same client and discipline\)/.test(en) && /A \(baseline\)/.test(en) && /<th class="num">B − A \(median\)<\/th><th class="num">Valid A \/ B<\/th>/.test(en)
    && en.includes('<td>Side · Torso angle (shoulder–hip line) <small class="note">Recorded side: left</small></td>') && /12 \/ 14 strokes/.test(en) && /60 \/ 60 frames/.test(en) && /\(-2\.5° to \+0\.4°\)/.test(en) && !/[\u3040-\u30ff\u3400-\u9fff]/.test(en), en);
  check('Japanese: 中央値・有効数・回転・フレーム', /姿勢の比較/.test(ja) && /B − A（中央値）/.test(ja) && /有効数 A \/ B/.test(ja) && /12 \/ 14 回転/.test(ja) && /60 \/ 60 フレーム/.test(ja) && /体幹角/.test(ja), ja);
  // B − A cells in row order, worked out by hand from MIX(): A = session 5 (FULL), B = session 9.
  //   side torso 29.5 − 31 = -1.5° · front tilt 0.4 − (−1.2) = +1.6° · front elbows 82 − 82, nose height 50 − 50, nose offset −3 − (−3) = 0.0% each · rear tilt 0.6 − 0.6 = 0.0°
  //   (rear elbow span has only 12 frames in session 5 → no row)
  const deltas = x => [...x.matchAll(/<td class="num"><b>([^<]*)<\/b><\/td>/g)].map(m => m[1]);
  const WANT = ['-1.5°', '+1.6°', '0.0%', '0.0%', '0.0%', '0.0°'], got = all.map(deltas);
  check('numbers are identical in every language: the full signed B − A column matches the fixture in zh / en / ja', got.every(d => J(d) === J(WANT)), { want: WANT, zh: got[0], en: got[1], ja: got[2] });
  const swapped = ['zh', 'en', 'ja'].map(l => deltas(view(MIX(), 'A', 'race', { a: '9', b: '5' }, l)));
  check('numbers are identical in every language: swapped pair gives the mirrored column, zeros unsigned', swapped.every(d => J(d) === J(['+1.5°', '-1.6°', '0.0%', '0.0%', '0.0%', '0.0°'])), swapped);
  check('wording: advises the same setup, says the figures do not rank the sessions',
    h.includes('相同的相機位置、單車設定與騎乘強度') && h.includes('不表示哪一次較好') && /same camera position, bike setup and riding intensity/.test(en) && /not which session was better/.test(en) && ja.includes('同じカメラ位置、同じバイク設定、同じ運動強度') && ja.includes('どちらが良いかを示すものではありません'));
  check('wording: no improvement claim, watts or CdA in any language', all.every(x => !/CdA|watt|\bW\b|aero|drag|improv|faster|功率|瓦|風阻|空力|改善|進步|省力|ワット|空気抵抗/i.test(x)), all.map(x => (x.match(/CdA|watt|\bW\b|aero|drag|improv|faster|功率|瓦|風阻|空力|改善|進步|省力|ワット|空気抵抗/i) || [])[0]));
}

// ---------------------------------------------------------------- renderPc and the selector listener in a persistent page-like context
{
  let recs = MIX(), wrote = false; const pick = { a: '', b: '' };
  const el = { hidden: true, sets: 0, _h: '', on: null, get innerHTML() { return this._h; }, set innerHTML(v) { this._h = v; this.sets++; }, addEventListener(t, f) { if (t === 'change') this.on = f; } };
  const S = { clientId: 'A', disc: 'race' };
  const ctx = vm.createContext({ LANG: 'zh', I18N, S,
    localStorage: { getItem: k => (k === 'bf.records' ? J(recs) : null), setItem() { wrote = true; }, removeItem() { wrote = true; } },
    $: s => { if (s === '#pcmp') return el; const m = s.match(/^#pcmp \[data-pc="([ab])"\]$/); if (m) return { value: pick[m[1]] }; throw new Error('unexpected selector ' + s); } });
  vm.runInContext([PURE, cst('getRecs'), line(/^let pcSel=.*$/m), fn('renderPc'), line(/^\$\('#pcmp'\)\.addEventListener\('change'.*$/m)].join('\n'), ctx);
  const draw = () => { vm.runInContext('renderPc()', ctx); return el._h; };

  let h = draw();
  check('renderPc: shows the default pair (does not look at #allRec or anything outside its own container)', el.hidden === false && el.sets === 1 && picked(h, 'a') === '5' && picked(h, 'b') === '9', [el.hidden, el.sets]);
  draw(); draw();
  check('renderPc: an unchanged comparison is not rewritten', el.sets === 1 && el.hidden === false, el.sets);
  pick.a = '4'; pick.b = '5'; el.on();
  h = el._h;
  check('selector change: the chosen pair is rendered', el.sets === 2 && picked(h, 'a') === '4' && picked(h, 'b') === '5' && h.includes('<b>0.0°</b>') && h.includes('後方・肩膀傾斜'), [el.sets, picked(h, 'a'), picked(h, 'b')]);
  recs = [rec(11, 'B', 'race', FULL()), ...recs]; draw();
  check('re-render after an unrelated change (another client saved): selection kept, DOM untouched', el.sets === 2 && picked(el._h, 'a') === '4' && picked(el._h, 'b') === '5', el.sets);
  recs = [rec(12, 'A', 'race', FULL()), ...recs]; h = draw();
  check('re-render after a new session of this client: selection kept, new session offered', el.sets === 3 && picked(h, 'a') === '4' && picked(h, 'b') === '5' && h.includes('<option value="12">2026-12-12 10:00:00</option>'), [el.sets, picked(h, 'a'), picked(h, 'b')]);
  recs = recs.filter(x => x.id !== 4); h = draw();
  check('a selected session was deleted → back to the latest two', picked(h, 'a') === '9' && picked(h, 'b') === '12' && !h.includes('value="4"') && el.hidden === false, [picked(h, 'a'), picked(h, 'b')]);
  S.disc = 'tt'; h = draw();
  check('other discipline with a single session → hidden and empty', el.hidden === true && h === '', h);
  S.disc = 'race'; S.clientId = 'B'; h = draw();
  check('other client: its two sessions only, never the previous client\'s', el.hidden === false && picked(h, 'a') === '8' && picked(h, 'b') === '11' && cnt(h, /<option /g) === 4, h);
  S.clientId = 'C'; draw();
  check('client without sessions → hidden', el.hidden === true && el._h === '');
  S.clientId = undefined; draw();
  check('no active client id → hidden', el.hidden === true && el._h === '');
  check('nothing is written to storage', !wrote);
}

// ---------------------------------------------------------------- source
{
  const pc = ['pcRows', 'pcModel', 'pcHtml', 'renderPc'].map(fn).join('\n');
  check('source: the comparison uses no storage of its own and ignores the all-clients switch', !/localStorage|putRecs|allRec/.test(pc) && !/localStorage/.test(line(/^let pcSel=.*$/m)));
  check('source: renderHist itself is untouched by the comparison (tests/history.cjs still runs it alone)', !/pc[A-Z]|renderPc|pcmp/.test(fn('renderHist')));
  check('source: the container sits in the History card, hidden until there is something to compare', /<div class="scroll" id="hist"><\/div>\s*<div class="scroll" id="pcmp"[^>]* hidden><\/div>/.test(html));
  check('source: History re-renders the comparison wherever it re-renders the table (route, delete, client change) and on a discipline change',
    cnt(html, /renderHist\(\);renderPc\(\)/g) === 4 && /S\.disc=e\.target\.value;[^\n]*renderPc\(\)/.test(html));
  check('source: recommend(), aeroHtml() and the report do not read the comparison', ['recommend', 'aeroHtml', 'renderReport', 'postureHtml'].every(n => !/pc(Rows|Model|Html|Sel)|renderPc/.test(fn(n))));
}

console.log(fail ? '\n' + fail + ' FAILED' : '\nall passed');
process.exit(fail ? 1 : 0);
