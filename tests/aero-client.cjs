// Aero results (bf.aero / bf.aeroBase) must be scoped to a client and never leak across clients.
// Run: node tests/aero-client.cjs   (no dependencies; exits non-zero on failure)
const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const html = read('index.html'), aero = read('aero.js');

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
function store(init = {}) { // minimal localStorage
  const m = new Map(Object.entries(init));
  return { m, getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => void m.set(k, String(v)), removeItem: k => void m.delete(k) };
}

let fail = 0;
function check(name, cond, info) {
  console.log((cond ? 'ok   ' : 'FAIL ') + name + (cond ? '' : '  →  ' + JSON.stringify(info)));
  if (!cond) fail++;
}

// ---- aero.js: storage helpers ----
const ASRC = ['LS', 'CID', 'aKey', 'aGet', 'aSet'].map(n => line(aero, n)).join('\n');
const aeroRun = (ST, ls, expr) => vm.runInNewContext(ASRC + '\n' + expr, { ST, localStorage: ls });
const LEGACY = { 'bf.aero': '{"cda":0.999}', 'bf.aeroBase': '{"cda":0.888}' };

{
  const ls = store(LEGACY);
  aeroRun({ clientId: 'cA' }, ls, "aSet('bf.aero',{cda:.3});aSet('bf.aeroBase',{cda:.31})");
  check('aero.js writes under the client id', ls.m.get('bf.aero.cA') === '{"cda":0.3}' && ls.m.get('bf.aeroBase.cA') === '{"cda":0.31}', [...ls.m]);
  check('aero.js leaves legacy keys untouched', ls.m.get('bf.aero') === LEGACY['bf.aero'] && ls.m.get('bf.aeroBase') === LEGACY['bf.aeroBase'], [...ls.m]);
  check('same client reads its baseline back', aeroRun({ clientId: 'cA' }, ls, "aGet('bf.aeroBase').cda") === 0.31);
  check('another client sees no baseline', aeroRun({ clientId: 'cB' }, ls, "aGet('bf.aeroBase')") === null);
  aeroRun({ clientId: 'cB' }, ls, "aSet('bf.aeroBase',null)");
  check("clearing one client's baseline keeps the other's", ls.m.has('bf.aeroBase.cA'), [...ls.m]);
  aeroRun({ clientId: 'cA' }, ls, "aSet('bf.aeroBase',null)");
  check('clearing removes own baseline', !ls.m.has('bf.aeroBase.cA'), [...ls.m]);
}
{
  const ls = store(LEGACY), n = ls.m.size;
  const got = aeroRun({}, ls, "aSet('bf.aero',{cda:.3});aSet('bf.aeroBase',{cda:.3});[aGet('bf.aero'),aGet('bf.aeroBase')]");
  check('no client id: nothing read (legacy ignored)', got[0] === null && got[1] === null, got);
  check('no client id: nothing written', ls.m.size === n, [...ls.m]);
}
check('aero.js has no unscoped bf.aero storage access', !/(localStorage\.\w+|\bLS)\('bf\.aero/.test(aero));
check('client id is captured once at load', aeroRun({clientId:'cA'}, {}, "ST.clientId='cB';aKey('bf.aero')") === 'bf.aero.cA');

// ---- index.html: report section ----
const HSRC = fn(html, 'aeroHtml');
const rep = (S, ls) => vm.runInNewContext(HSRC + '\naeroHtml()', { S, localStorage: ls, tr: x => x, esc: x => String(x) });
{
  const rec = cda => JSON.stringify({ date: '2026-12-16', pos: 'drops', helmet: 'aero', A: 0.4, cda, v: 40, W: 200, yaw: [] });
  const ls = store({ ...LEGACY, 'bf.aero.cA': rec(0.301), 'bf.aero.cB': rec(0.277) });
  check("report shows the open client's CdA", rep({ clientId: 'cA' }, ls).includes('0.301') && !rep({ clientId: 'cA' }, ls).includes('0.277'));
  check('switching client switches the data', rep({ clientId: 'cB' }, ls).includes('0.277') && !rep({ clientId: 'cB' }, ls).includes('0.301'));
  check('client without aero data shows nothing', rep({ clientId: 'cC' }, ls) === '');
  check('missing client id shows nothing (legacy ignored)', rep({}, ls) === '');
}

// ---- index.html: client deletion ----
{
  const a = html.indexOf("$('#clients').addEventListener('click'"), b = html.indexOf('}}});', a);
  if (a < 0 || b < 0) throw new Error('client click handler not found');
  const ls = store({ ...LEGACY, 'bf.aero.cA': '1', 'bf.aeroBase.cA': '2', 'bf.aero.cB': '3', 'bf.aeroBase.cB': '4' });
  let handler, cl = [{ id: 'cA' }, { id: 'cB' }], recs = [{ clientId: 'cA' }, { clientId: 'cB' }];
  // each refresh stub records what the page would read at the moment it is called: [clients, records, cA's aero keys still stored]
  const drawn = { hist: [], pc: [] }, seen = () => [cl.length, recs.length, ['bf.aero.cA', 'bf.aeroBase.cA'].filter(k => ls.m.has(k)).length].join();
  vm.runInNewContext(html.slice(a, b + 5), {
    $: () => ({ addEventListener: (t, f) => { handler = f; } }), localStorage: ls, tr: x => x, save() {}, loadClient() {},
    renderHist() { drawn.hist.push(seen()); }, renderPc() { drawn.pc.push(seen()); },
    getCl: () => cl, putCl: c => { cl = c; }, getRecs: () => recs, putRecs: r => { recs = r; },
  });
  const target = { dataset: { delc: 'cA' }, classList: { add() {} } };
  handler({ target });
  check('first click only arms the delete', ls.m.has('bf.aero.cA') && cl.length === 2 && target.dataset.armed == 1, [...ls.m]);
  check('arming does not refresh the history or the posture comparison', drawn.hist.length === 0 && drawn.pc.length === 0, drawn);
  handler({ target });
  check('confirmed delete removes the client and its records', cl.length === 1 && cl[0].id === 'cB' && recs.length === 1);
  check('confirmed delete refreshes the history table and the posture comparison once each, after the data is gone',
    drawn.hist.join('|') === '1,1,0' && drawn.pc.join('|') === '1,1,0', drawn);
  check("confirmed delete removes the client's aero data", !ls.m.has('bf.aero.cA') && !ls.m.has('bf.aeroBase.cA'), [...ls.m]);
  check("other clients' aero data survives", ls.m.get('bf.aero.cB') === '3' && ls.m.get('bf.aeroBase.cB') === '4', [...ls.m]);
  check('legacy keys are left alone', ls.m.get('bf.aero') === LEGACY['bf.aero'] && ls.m.get('bf.aeroBase') === LEGACY['bf.aeroBase']);
}

console.log(fail ? '\n' + fail + ' FAILED' : '\nall passed');
process.exit(fail ? 1 : 0);
