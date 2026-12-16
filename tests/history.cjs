// History deltas must compare a record only with the previous saved record of the same
// non-empty clientId AND discipline (records are stored newest first), never with an unrelated row.
// Run: node tests/history.cjs   (no dependencies; exits non-zero on failure)
const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const html = read('index.html');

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

let fail = 0;
function check(name, cond, info) {
  console.log((cond ? 'ok   ' : 'FAIL ') + name + (cond ? '' : '  →  ' + JSON.stringify(info)));
  if (!cond) fail++;
}

// Production translations and production code: tr, helpers, getRecs and renderHist itself.
const win = {};
vm.runInNewContext(read('i18n.js'), { window: win });
const I18N = win.I18N;
const SRC = ['esc', 'r0', 'sgn', 'tr', 'DISC', 'getRecs'].map(n => line(html, n)).join('\n') + '\n' + fn(html, 'renderHist') + '\nrenderHist()';

// Renders the history table and returns { html, rows: [{ id, deltas: ['+2', …] }] }.
function render(recs, { clientId, all = false, lang = 'zh' } = {}) {
  const hist = { innerHTML: '' };
  let clientsRendered = 0;
  vm.runInNewContext(SRC, {
    LANG: lang, I18N, S: { clientId },
    localStorage: { getItem: k => (k === 'bf.records' ? JSON.stringify(recs) : null) },
    $: s => (s === '#hist' ? hist : s === '#allRec' ? { checked: all } : (() => { throw new Error('unexpected selector ' + s); })()),
    renderClients: () => { clientsRendered++; },
  });
  const body = hist.innerHTML.split('<tbody>')[1] || '';
  const rows = body.split('</tbody>')[0].split('<tr>').slice(1).map(t => ({
    id: +(t.match(/data-del="(\d+)"/) || [])[1],
    deltas: [...t.matchAll(/<small class="note">\(([^)]*)\)<\/small>/g)].map(m => m[1]),
  }));
  return { html: hist.innerHTML, rows, clientsRendered };
}
const rec = (id, clientId, disc, kneeExt, C, extra = {}) =>
  ({ id, clientId, name: String(clientId || ''), date: '2026-12-' + String(id).padStart(2, '0'), disc, a: { kneeExt, ...extra }, bike: { C } });
const deltas = out => Object.fromEntries(out.rows.map(r => [r.id, r.deltas]));

// ---- interleaved riders and disciplines, newest first ----
const MIX = [rec(4, 'A', 'race', 150, 700), rec(3, 'B', 'race', 120, 650), rec(2, 'A', 'tt', 145, 690), rec(1, 'A', 'race', 148, 695)];
{
  const out = render(MIX, { clientId: 'A', all: true }), d = deltas(out);
  check('all clients: every record is listed in saved order', out.rows.map(r => r.id).join() === '4,3,2,1', out.rows);
  check('all clients: A race 150 is compared with A race 148 (+2), bike with the same record (+5)', d[4].join() === '+2,+5', d[4]);
  check('all clients: B race has no earlier B race → no delta', d[3].length === 0, d[3]);
  check('all clients: A tt has no earlier A tt → no delta', d[2].length === 0, d[2]);
  check('all clients: oldest record has no delta', d[1].length === 0, d[1]);
  check('all clients: +2 (and its bike +5) are the only deltas in the whole table', out.rows.flatMap(r => r.deltas).join() === '+2,+5', out.rows);
  check('renderHist still refreshes the client list', out.clientsRendered === 1);
}

// ---- filtered (single client) mode ----
{
  const out = render(MIX, { clientId: 'A' }), d = deltas(out);
  check('filtered: only the open client is listed', out.rows.map(r => r.id).join() === '4,2,1', out.rows);
  check('filtered: race is compared with race, skipping the tt row between them', d[4].join() === '+2,+5', d[4]);
  check('filtered: tt row and oldest race row have no delta', d[2].length === 0 && d[1].length === 0, d);
  const b = render(MIX, { clientId: 'B' });
  check('filtered: a client with a single record shows no delta', b.rows.length === 1 && b.rows[0].deltas.length === 0, b.rows);
  const c = render(MIX, { clientId: 'C' });
  check('filtered: a client without records shows the empty note', c.rows.length === 0 && c.html.includes('這位客戶還沒有紀錄'), c.html);
}

// ---- a later same-key pair chains through the nearest earlier record only ----
{
  const recs = [rec(5, 'A', 'race', 152, 700), rec(4, 'B', 'race', 120, 650), rec(3, 'A', 'race', 150, 700), rec(2, 'B', 'race', 123, 650), rec(1, 'A', 'race', 141, 690)];
  const d = deltas(render(recs, { all: true, clientId: 'A' }));
  check('nearest earlier same-client record is the baseline', d[5].join() === '+2' && d[3].join() === '+9,+10' && d[4].join() === '-3', d);
}

// ---- missing fields ----
{
  const recs = [rec(6, undefined, 'race', 150, 700), rec(5, undefined, 'race', 140, 690), rec(4, '', 'race', 130, 680), rec(3, '', 'race', 120, 670),
    rec(2, null, 'race', 110, 660), rec(1, null, 'race', 100, 650)];
  const all = render(recs, { all: true, clientId: 'A' });
  check('missing / empty / null clientId: no baseline, even between identical ids', all.rows.length === 6 && all.rows.every(r => r.deltas.length === 0), all.rows);
  const own = render(recs.slice(0, 2), {}); // legacy session without a client id: rows are listed but not compared
  check('filtered with no client id: legacy rows listed without deltas', own.rows.length === 2 && own.rows.every(r => r.deltas.length === 0), own.rows);
}
{
  const recs = [rec(4, 'A', undefined, 150, 700), rec(3, 'A', '', 140, 690), rec(2, 'A', undefined, 130, 680), rec(1, 'A', '', 120, 670)];
  const out = render(recs, { clientId: 'A' });
  check('missing / empty discipline: no baseline', out.rows.length === 4 && out.rows.every(r => r.deltas.length === 0), out.rows);
}
{
  const recs = [rec(4, 'A', 'race', 150, 700), rec(3, 'A', undefined, 100, 600), rec(2, undefined, 'race', 100, 600), rec(1, 'A', 'race', 148, 695)];
  const d = deltas(render(recs, { all: true, clientId: 'A' }));
  check('records lacking an id or discipline are skipped as baselines', d[4].join() === '+2,+5' && !d[3].length && !d[2].length && !d[1].length, d);
}
{
  // Baseline lacks kneeExt and bike C; current lacks hr. Same rule for every metric: no value → no delta, no fallback to older rows.
  const recs = [rec(3, 'A', 'race', 150, 700, { torso: 44, power: 210 }), rec(2, 'A', 'race', undefined, undefined, { torso: 40, power: 200, hr: 150 }), rec(1, 'A', 'race', 148, 695, { torso: 41 })];
  const d = deltas(render(recs, { clientId: 'A' }));
  check('metric missing on the baseline → no delta for it; other metrics still compared', d[3].join() === '+4,+10', d[3]);
  check('metric missing on the current record → no delta for it', d[2].join() === '-1', d[2]);
}
{
  const recs = [rec(2, 'A', 'race', 150.4, 700), rec(1, 'A', 'race', 150.2, 700)];
  check('a difference that rounds to zero is not shown', render(recs, { clientId: 'A' }).rows[0].deltas.length === 0);
}

// ---- nothing is written, explicit note in zh / en / ja ----
{
  const before = JSON.stringify(MIX);
  let wrote = false;
  const hist = { innerHTML: '' };
  vm.runInNewContext(SRC, {
    LANG: 'zh', I18N, S: { clientId: 'A' }, renderClients() {},
    localStorage: { getItem: () => before, setItem: () => { wrote = true; }, removeItem: () => { wrote = true; } },
    $: s => (s === '#hist' ? hist : { checked: true }),
  });
  check('rendering stores no new data', !wrote);
}
{
  const ZH = '</tbody></table><p class="note">括號內為與同一客戶、同一項目前一筆已儲存紀錄的差異；沒有可比對的紀錄時不顯示。</p>';
  const zh = render(MIX, { clientId: 'A', lang: 'zh' }).html, en = render(MIX, { clientId: 'A', lang: 'en' }).html, ja = render(MIX, { clientId: 'A', lang: 'ja' }).html;
  check('zh note states same client and same discipline', zh.endsWith(ZH), zh.slice(-120));
  check('note key has an exact i18n entry', Array.isArray(I18N[ZH]) && I18N[ZH].length === 2, Object.keys(I18N).filter(k => k.includes('括號內')));
  check('old ambiguous note key is gone', !Object.keys(I18N).some(k => k.includes('括號內為與前一筆的差異')) && !html.includes('括號內為與前一筆的差異'));
  check('en note states same client and same discipline', /same client's previous saved record in the same discipline/.test(en) && !en.includes('括號'), en.slice(-200));
  check('ja note states same client and same discipline', ja.includes('同じクライアント・同じ種目の前回の保存記録との差') && !ja.includes('括號'), ja.slice(-200));
  check('deltas are identical in every language', [zh, en, ja].every(h => (h.match(/\(\+2\)/g) || []).length === 1));
}

console.log(fail ? '\n' + fail + ' FAILED' : '\nall passed');
process.exit(fail ? 1 : 0);
