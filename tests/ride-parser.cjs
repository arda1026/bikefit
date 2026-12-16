// v1.60 ride file parser (ride-parser.js): FIT decoding on generated binaries with real CRCs (12/14-byte headers, endianness,
// local type redefinition, developer fields, compressed timestamps, sentinels, enhanced fallbacks, fractional cadence, gaps,
// merges), FIT rejection (CRC, truncation, chaining, non-activity, malformed definitions, time order), CSV parsing (BOM,
// delimiters, quoting, units, English + zh aliases, time styles, missing cells) and CSV rejection with line numbers, limits,
// privacy, documentation of header names, the browser export and a bounded fuzz pass over damaged input.
// Run: node tests/ride-parser.cjs   (no dependencies; exits non-zero on failure)
'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const R = require('../ride-parser.js');
const src = fs.readFileSync(path.join(__dirname, '..', 'ride-parser.js'), 'utf8');

let fail = 0;
function check(name, cond, info) {
  console.log((cond ? 'ok   ' : 'FAIL ') + name + (cond ? '' : '  →  ' + JSON.stringify(info)));
  if (!cond) fail++;
}
const J = JSON.stringify, near = (a, b, e = 1e-6) => typeof a === 'number' && Math.abs(a - b) <= e;
function caught(fn) { try { fn(); return null; } catch (e) { return e; } }
function expectErr(name, fn, code, line, re) {
  const e = caught(fn);
  const ok = !!e && e instanceof Error && e.code === code && (line === undefined || e.line === line) && (!re || re.test(e.message));
  check(name, ok, e ? { code: e.code, line: e.line, message: e.message } : 'no error thrown');
}
const KEYS = 't,v,p,c,hr,h,g';
function validRows(rows) { // structural contract of every successful parse
  if (!Array.isArray(rows) || !rows.length || rows[0].t !== 0) return false;
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    if (Object.keys(r).join() !== KEYS || !Number.isFinite(r.t) || (i && !(r.t > rows[i - 1].t))) return false;
    for (const k of ['v', 'p', 'c', 'hr', 'h', 'g']) {
      if (r[k] === null) continue;
      if (!Number.isFinite(r[k]) || r[k] < R.RANGE[k][0] || r[k] > R.RANGE[k][1]) return false;
    }
  }
  return true;
}

// ================================================================ FIT writer (independent of the module)
// CRC-16/ARC, bit by bit (poly 0xA001 reflected, init 0) — the FIT file CRC, written without the SDK nibble table
function crcArc(bytes) {
  let c = 0;
  for (const x of bytes) { c ^= x; for (let k = 0; k < 8; k++) c = (c & 1) ? (c >>> 1) ^ 0xA001 : c >>> 1; }
  return c;
}
function put(out, v, size, le) {
  if (v < 0) v += 2 ** (8 * size);
  for (let k = 0; k < size; k++) out.push(Math.floor(v / 2 ** (8 * (le ? k : size - 1 - k))) & 0xFF);
}
const ENUM = 0x00, U8 = 0x02, S16 = 0x83, U16 = 0x84, S32 = 0x85, U32 = 0x86, U32Z = 0x8C, BYTE = 0x0D;
// fields: [[fieldNum, size, baseType], …]; o.dev: developer fields [[num, size, devIndex], …]; o.le === false → big-endian
function defMsg(local, gnum, fields, o = {}) {
  const le = o.le !== false, out = [0x40 | (o.dev ? 0x20 : 0) | local, 0, le ? 0 : 1];
  put(out, gnum, 2, le);
  out.push(fields.length);
  for (const f of fields) out.push(f[0], f[1], f[2]);
  if (o.dev) { out.push(o.dev.length); for (const f of o.dev) out.push(f[0], f[1], f[2]); }
  return out;
}
// values in definition order; o.compressed = 5-bit time offset (compressed-timestamp header); o.extra = developer bytes
function dataMsg(local, fields, values, o = {}) {
  const le = o.le !== false;
  const out = [o.compressed !== undefined ? 0x80 | (local << 5) | o.compressed : local];
  fields.forEach((f, i) => put(out, values[i], f[1], le));
  if (o.extra) for (const x of o.extra) out.push(x);
  return out;
}
function fitFile(msgs, o = {}) {
  const data = [];
  for (const m of msgs) for (const x of m) data.push(x);
  const hs = o.hs || 14, h = [hs, o.proto === undefined ? 0x20 : o.proto];
  put(h, 2132, 2, true);
  put(h, o.dataSize === undefined ? data.length : o.dataSize, 4, true);
  h.push(0x2E, 0x46, 0x49, 0x54);                                   // ".FIT"
  if (hs === 14) put(h, o.headerCrc === undefined ? crcArc(h) : o.headerCrc, 2, true);
  const body = h;
  for (const x of data) body.push(x);
  put(body, o.crc === undefined ? crcArc(body) : o.crc, 2, true);
  return new Uint8Array(body);
}
const concat = (...parts) => { const out = new Uint8Array(parts.reduce((s, p) => s + p.length, 0)); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out; };
function reseal(u) { // recompute header CRC and file CRC after tampering, so the decoder (not the CRC) meets the damage
  const m = u.slice();
  if (m.length >= 14 && m[0] === 14) { const c = crcArc(m.subarray(0, 12)); m[12] = c & 0xFF; m[13] = c >> 8; }
  const c = crcArc(m.subarray(0, m.length - 2)); m[m.length - 2] = c & 0xFF; m[m.length - 1] = c >> 8;
  return m;
}

const T0 = 1100000030;                       // FIT seconds since 1989-12-31; T0 % 32 === 30 (for rollover tests)
const SERIAL = 3912345678, LAT = 298634562, LON = 1443045880, DIST = 1234567;
const FILE_ID_F = [[0, 1, ENUM], [1, 2, U16], [2, 2, U16], [3, 4, U32Z], [4, 4, U32]];
const fileId = (local = 0, o = {}) => defMsg(local, 0, FILE_ID_F, o).concat(dataMsg(local, FILE_ID_F, [o.type === undefined ? 4 : o.type, 1, 3121, SERIAL, T0], o));
// record: timestamp, position_lat, position_long, altitude, heart_rate, cadence, distance, speed, power, grade
const RF = [[253, 4, U32], [0, 4, S32], [1, 4, S32], [2, 2, U16], [3, 1, U8], [4, 1, U8], [5, 4, U32], [6, 2, U16], [7, 2, U16], [9, 2, S16]];
const altRaw = m => Math.round((m + 500) * 5), spdRaw = kmh => Math.round(kmh / 3.6 * 1000), grdRaw = pct => Math.round(pct * 100);
function recVals(ts, o = {}) {
  const pick = (k, enc, inv) => (o[k] === undefined || o[k] === null ? inv : enc(o[k]));
  return [ts, LAT, LON, pick('h', altRaw, 0xFFFF), pick('hr', x => x, 0xFF), pick('c', x => x, 0xFF), DIST, pick('v', spdRaw, 0xFFFF), pick('p', x => x, 0xFFFF), pick('g', grdRaw, 0x7FFF)];
}
const RIDE = [
  { v: 30, p: 200, c: 85, hr: 120, h: 100, g: 2.5 },
  { v: 31, p: 210, c: 86, hr: 121, h: 100.2, g: 2.4 },
  { v: 0, p: 0, c: 0, hr: 118, h: 100.2, g: 0 },          // stopped: zeros must stay zeros
  { v: 12.3, p: 150, c: 70, hr: 119, h: 99.8, g: -1.5 }
];
function basicFit(o = {}) {
  const le = o.le !== false, msgs = [fileId(0, { le }), defMsg(1, 20, RF, { le })];
  RIDE.forEach((r, i) => msgs.push(dataMsg(1, RF, recVals(T0 + i, r), { le })));
  return fitFile(msgs, o);
}
const sameRide = (rows, exp) => rows.length === exp.length && rows.every((r, i) => r.t === i && near(r.v, spdRaw(exp[i].v) * 0.0036) &&
  r.p === exp[i].p && r.c === exp[i].c && r.hr === exp[i].hr && near(r.h, exp[i].h) && near(r.g, exp[i].g));
const fit = (u, name = 'ride.fit') => R.parse(name, u);
const brief = rows => rows.map(r => [r.t, r.v, r.p, r.c, r.hr, r.h, r.g]);

// ================================================================ API, CRC, limits, documentation
{
  check('API: parse, crc16, codes, limits, ranges and header lists are exported', typeof R.parse === 'function' && typeof R.crc16 === 'function' &&
    J(R.CODES) === J(['format', 'size', 'crc', 'headers', 'time', 'empty', 'row']) && R.LIMITS.MAX_BYTES === 20 * 1024 * 1024 && R.LIMITS.MAX_RECORDS === 200000 && R.VERSION === '1.60');
  const v = new TextEncoder().encode('123456789');
  check('crc16: CRC-16/ARC check value 0xBB3D, equal to the independent bitwise CRC', R.crc16(v) === 0xBB3D && crcArc(v) === 0xBB3D, R.crc16(v).toString(16));
  const f = basicFit();
  check('crc16: a sealed FIT file checks to 0 over header + data + CRC', R.crc16(f) === 0 && R.crc16(f, 0, f.length - 2) === (f[f.length - 2] | f[f.length - 1] << 8));
  const head = src.slice(0, src.indexOf('*/'));
  const names = [].concat(...Object.values(R.HEADERS), R.REJECT);
  check('docs: every accepted and rejected CSV header name appears in the file header comment', names.every(n => head.includes(n)), names.filter(n => !head.includes(n)));
  check('docs: header names are stored in folded form and are unique', names.every(n => R.normalizeHeader(n) === n) && new Set(names).size === names.length,
    names.filter(n => R.normalizeHeader(n) !== n));
  check('folding: brackets, slashes, %, spaces and full-width punctuation fold to "_"', R.normalizeHeader(' Speed (km/h) ') === 'speed_km_h' &&
    R.normalizeHeader('心率(bpm)') === '心率_bpm' && R.normalizeHeader('坡度(%)') === '坡度' && R.normalizeHeader('时间（秒）') === '时间_秒' && R.normalizeHeader('Heart-Rate') === 'heart_rate');
  check('source: no network, storage, module loading or dynamic code', !/\brequire\s*\(|\bimport\s*[({'"*]|\bimport\s+\w|\bfetch\s*\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon|localStorage|sessionStorage|indexedDB|document\.cookie|\beval\s*\(|new\s+Function\b/.test(src));
  const sandbox = { window: {}, TextDecoder };
  vm.runInNewContext(src, sandbox);
  const W = sandbox.window.RideParser;
  const wf = W && caught(() => W.parse('a.fit', basicFit())), wc = W && W.parse('a.csv', new TextEncoder().encode('time_s,power_w\n0,100\n1,110'));
  check('browser: plain script sets window.RideParser (no module object) and it parses FIT and CSV', !!W && wf === null && sameRide(W.parse('a.fit', basicFit()), RIDE) && J(brief(wc)) === J([[0, null, 100, null, null, null, null], [1, null, 110, null, null, null, null]]), wf && wf.message);
}

// ================================================================ FIT: decoding
{
  const rows = fit(basicFit());
  check('FIT basic (14-byte header, little-endian): every channel decoded with units', sameRide(rows, RIDE), brief(rows));
  check('FIT basic: row keys are exactly t,v,p,c,hr,h,g', rows.every(r => Object.keys(r).join() === KEYS));
  check('FIT units: speed mm/s → km/h (8333 → 29.9988), altitude raw/5 − 500, grade raw/100', near(rows[0].v, 29.9988) && near(rows[0].h, 100) && near(rows[0].g, 2.5) && near(rows[3].g, -1.5));
  check('FIT stop: speed, power and cadence 0 stay 0 (not null)', rows[2].v === 0 && rows[2].p === 0 && rows[2].c === 0 && rows[2].g === 0);
  const blob = J(rows) + J(rows.info);
  check('FIT privacy: no position, distance or serial number in the result or its info', ![LAT, LON, DIST, SERIAL].some(x => blob.includes(String(x))) && !/lat|lon|serial|ride\.fit/i.test(blob), blob);
  check('FIT info: non-enumerable summary with format and counts', rows.info.format === 'fit' && rows.info.records === 4 && rows.info.merged === 0 && !Object.keys(rows).includes('info') && J(rows).startsWith('[{'));
  check('FIT 12-byte header', sameRide(fit(basicFit({ hs: 12 })), RIDE));
  check('FIT 14-byte header with header CRC 0 (not computed) is accepted', sameRide(fit(basicFit({ headerCrc: 0 })), RIDE));
  check('FIT protocol 1.0 accepted', sameRide(fit(basicFit({ proto: 0x10 })), RIDE));
  const p2 = fit(basicFit({ proto: 0x02 }));
  check('FIT protocol byte 0x02 (Garmin JS SDK) read as 2.0', sameRide(p2, RIDE) && p2.info.protocol === '2.0', p2.info);
  check('FIT big-endian definitions and data', sameRide(fit(basicFit({ le: false })), RIDE), brief(fit(basicFit({ le: false }))));
  const u = basicFit(), pad = new Uint8Array(u.length + 9); pad.set(u, 5);
  check('FIT from a Uint8Array view with a byte offset, and from a FIT signature under a .csv name', sameRide(fit(pad.subarray(5, 5 + u.length)), RIDE) && sameRide(R.parse('export.csv', u.slice().buffer), RIDE));
  check('FIT from a plain ArrayBuffer and a Node Buffer', sameRide(fit(u.slice().buffer), RIDE) && sameRide(fit(Buffer.from(u)), RIDE));
}
{ // enhanced speed / altitude and their fallbacks
  const EF = [[253, 4, U32], [2, 2, U16], [6, 2, U16], [73, 4, U32], [78, 4, U32]];
  const rows = fit(fitFile([fileId(), defMsg(1, 20, EF),
    dataMsg(1, EF, [T0, altRaw(50), spdRaw(20), 12500, altRaw(1234.4)]),
    dataMsg(1, EF, [T0 + 1, altRaw(50), spdRaw(20), 0xFFFFFFFF, 0xFFFFFFFF]),
    dataMsg(1, EF, [T0 + 2, 0xFFFF, 0xFFFF, 0xFFFFFFFF, 0xFFFFFFFF])]));
  check('FIT enhanced_speed / enhanced_altitude win over speed / altitude', near(rows[0].v, 45) && near(rows[0].h, 1234.4), brief(rows));
  check('FIT invalid enhanced fields fall back to speed / altitude', near(rows[1].v, spdRaw(20) * 0.0036) && near(rows[1].h, 50), brief(rows));
  check('FIT all speed / altitude invalid → null, row kept', rows.length === 3 && rows[2].v === null && rows[2].h === null && rows[2].t === 2, brief(rows));
  const E2 = [[253, 4, U32], [73, 4, U32], [78, 4, U32]];
  const only = fit(fitFile([fileId(), defMsg(1, 20, E2), dataMsg(1, E2, [T0, 8000, altRaw(-20)])]));
  check('FIT enhanced fields alone (no legacy fields defined)', near(only[0].v, 28.8) && near(only[0].h, -20), brief(only));
}
{ // sentinels, missing fields, hr 0, size mismatch, implausible values, fractional cadence
  const rows = fit(fitFile([fileId(), defMsg(1, 20, RF),
    dataMsg(1, RF, [T0, LAT, LON, 0xFFFF, 0xFF, 0xFF, DIST, 0xFFFF, 0xFFFF, 0x7FFF]),
    dataMsg(1, RF, recVals(T0 + 1, { p: 180, hr: 0 })),
    dataMsg(1, RF, recVals(T0 + 2, { p: 5000, v: 30, g: -3 }))]));
  check('FIT invalid sentinels (0xFF, 0xFFFF, 0x7FFF) → null, never 0', J(brief(rows)[0]) === J([0, null, null, null, null, null, null]), brief(rows));
  check('FIT heart rate 0 → null', rows[1].hr === null && rows[1].p === 180);
  check('FIT implausible power 5000 W → null and counted; other fields of the row kept', rows[2].p === null && near(rows[2].v, spdRaw(30) * 0.0036) && rows[2].g === -3 && rows.info.implausible === 1, rows.info);
  const MF = [[253, 4, U32], [3, 1, U8]];
  const miss = fit(fitFile([fileId(), defMsg(1, 20, MF), dataMsg(1, MF, [T0, 140]), dataMsg(1, MF, [T0 + 1, 141])]));
  check('FIT power / speed / cadence not recorded → null (no estimate)', miss.every(r => r.p === null && r.v === null && r.c === null && r.h === null && r.g === null) && miss[1].hr === 141, brief(miss));
  const BAD = [[253, 4, U32], [7, 1, U8], [3, 1, U8]];
  const bad = fit(fitFile([fileId(), defMsg(1, 20, BAD), dataMsg(1, BAD, [T0, 200, 150])]));
  check('FIT field whose size does not match its type (power as 1 byte) → null, rest decoded', bad[0].p === null && bad[0].hr === 150, brief(bad));
  const FC = [[253, 4, U32], [4, 1, U8], [53, 1, U8]];
  const fc = fit(fitFile([fileId(), defMsg(1, 20, FC), dataMsg(1, FC, [T0, 90, 64]), dataMsg(1, FC, [T0 + 1, 91, 0xFF])]));
  check('FIT fractional cadence adds raw/128; invalid fraction ignored', fc[0].c === 90.5 && fc[1].c === 91, brief(fc));
}
{ // gaps, stops, merges
  const rows = fit(fitFile([fileId(), defMsg(1, 20, RF),
    dataMsg(1, RF, recVals(T0, { v: 25, p: 180 })), dataMsg(1, RF, recVals(T0 + 1, { v: 0, p: 0 })),
    dataMsg(1, RF, recVals(T0 + 30, { v: 0, p: 0 })), dataMsg(1, RF, recVals(T0 + 31, { v: 20, p: 150 }))]));
  check('FIT timestamp gap kept as a gap (t = 0, 1, 30, 31; nothing filled)', J(rows.map(r => r.t)) === J([0, 1, 30, 31]) && rows[2].v === 0 && rows[2].p === 0);
  const F = [[253, 4, U32], [7, 2, U16], [3, 1, U8]];
  const m = fit(fitFile([fileId(), defMsg(1, 20, F), dataMsg(1, F, [T0, 200, 0xFF]), dataMsg(1, F, [T0, 0xFFFF, 140]), dataMsg(1, F, [T0 + 1, 210, 141])]));
  check('FIT records sharing a timestamp are merged (later valid values win)', m.length === 2 && m[0].p === 200 && m[0].hr === 140 && m.info.merged === 1, brief(m));
}
{ // compressed timestamps (5-bit rollover, reference from any message), local type switching
  const CF = [[3, 1, U8], [7, 2, U16]], EV = [[253, 4, U32], [0, 1, ENUM], [1, 1, ENUM]];
  const rows = fit(fitFile([fileId(), defMsg(0, 20, RF), dataMsg(0, RF, recVals(T0, { p: 200, hr: 120 })),
    defMsg(1, 20, CF),
    dataMsg(1, CF, [121, 205], { compressed: 31 }),   // low 5 bits 30 → 31: T0 + 1
    dataMsg(1, CF, [122, 210], { compressed: 1 }),    // 31 → 1 rolls over: T0 + 3
    dataMsg(1, CF, [123, 215], { compressed: 3 }),    // 1 → 3: T0 + 5
    defMsg(2, 21, EV), dataMsg(2, EV, [T0 + 40, 0, 4]),  // event timestamp becomes the reference
    dataMsg(1, CF, [124, 220], { compressed: (T0 + 41) % 32 })]));
  check('FIT compressed timestamps: offsets, 5-bit rollover and reference from a non-record message', J(rows.map(r => r.t)) === J([0, 1, 3, 5, 41]), rows.map(r => r.t));
  check('FIT compressed records decode their own fields; undefined channels null', rows[4].p === 220 && rows[4].hr === 124 && rows[4].v === null && rows.info.compressed === 4, brief(rows));
  const F2 = [[253, 4, U32], [7, 2, U16]];
  const sw = fit(fitFile([fileId(0), defMsg(0, 20, RF), dataMsg(0, RF, recVals(T0, { v: 30, p: 200 })),
    defMsg(0, 21, EV), dataMsg(0, EV, [T0 + 1, 0, 0]),
    defMsg(0, 20, F2), dataMsg(0, F2, [T0 + 2, 230]),
    defMsg(0, 20, RF, { le: false }), dataMsg(0, RF, recVals(T0 + 3, { v: 33, p: 240 }), { le: false })]));
  check('FIT local type 0 redefined four times (file_id → record → event → shorter record → big-endian record)',
    J(sw.map(r => [r.t, r.p])) === J([[0, 200], [2, 230], [3, 240]]) && near(sw[2].v, spdRaw(33) * 0.0036) && sw[1].v === null, brief(sw));
}
{ // developer fields and developer messages skipped
  const DID = [[1, 16, BYTE], [3, 1, U8]], F = [[253, 4, U32], [7, 2, U16], [4, 1, U8]], dev = [[0, 3, 0], [1, 2, 0]];
  const rows = fit(fitFile([fileId(), defMsg(3, 207, DID), dataMsg(3, DID, [0, 0])
    .slice(0, 1).concat(new Array(16).fill(0xAB), [0]),
  defMsg(1, 20, F, { dev }),
  dataMsg(1, F, [T0, 250, 90], { extra: [1, 2, 3, 4, 5] }), dataMsg(1, F, [T0 + 1, 260, 92], { extra: [0xFF, 0xFF, 0xFF, 0xFF, 0xFF] })]));
  check('FIT developer fields skipped by size; standard fields around them intact', J(brief(rows)) === J([[0, null, 250, 90, null, null, null], [1, null, 260, 92, null, null, null]]), brief(rows));
}

// ================================================================ FIT: rejection
{
  expectErr('FIT header CRC mismatch → crc', () => fit(basicFit({ headerCrc: 0x1234 })), 'crc');
  const u = basicFit(); u[30] ^= 0x01;
  expectErr('FIT one flipped data bit → crc', () => fit(u), 'crc');
  expectErr('FIT wrong file CRC → crc', () => fit(basicFit({ crc: 0 })), 'crc');
  const f = basicFit();
  expectErr('FIT truncated by 10 bytes → size', () => fit(f.slice(0, f.length - 10)), 'size');
  expectErr('FIT truncated to its header → size', () => fit(f.slice(0, 14)), 'size');
  expectErr('FIT shorter than 12 bytes → size', () => fit(f.slice(0, 8)), 'size');
  expectErr('FIT chained files → format', () => fit(concat(basicFit(), basicFit())), 'format', undefined, /chained/);
  expectErr('FIT trailing junk after the CRC → format', () => fit(concat(basicFit(), new Uint8Array([0, 1, 2]))), 'format');
  const m = basicFit(); m[9] = 0x58;
  expectErr('FIT bad ".FIT" signature → format', () => fit(m), 'format', undefined, /signature/);
  const hs = basicFit(); hs[0] = 13;
  expectErr('FIT header size 13 → format', () => fit(hs), 'format');
  expectErr('FIT protocol 3.0 → format', () => fit(basicFit({ proto: 0x30 })), 'format', undefined, /protocol/);
  expectErr('FIT data size 0 → empty', () => fit(fitFile([])), 'empty');
  expectErr('FIT course file (type 6) → format (not an activity)', () => fit(fitFile([fileId(0, { type: 6 }), defMsg(1, 20, RF), dataMsg(1, RF, recVals(T0, { p: 1 }))])), 'format', undefined, /activity/);
  const NT = [[1, 2, U16]];
  expectErr('FIT file_id without a type → format', () => fit(fitFile([defMsg(0, 0, NT), dataMsg(0, NT, [1]), defMsg(1, 20, RF), dataMsg(1, RF, recVals(T0, { p: 1 }))])), 'format');
  const F = [[253, 4, U32], [7, 2, U16]], EV = [[253, 4, U32], [0, 1, ENUM]];
  expectErr('FIT record before file_id → format', () => fit(fitFile([defMsg(1, 20, F), dataMsg(1, F, [T0, 100]), fileId()])), 'format');
  expectErr('FIT no file_id at all → format', () => fit(fitFile([defMsg(2, 21, EV), dataMsg(2, EV, [T0, 0])])), 'format', undefined, /file_id/);
  const a = defMsg(1, 20, F); a[2] = 2;
  expectErr('FIT unknown architecture byte → format', () => fit(fitFile([fileId(), a, dataMsg(1, F, [T0, 100])])), 'format');
  expectErr('FIT field definition of size 0 → format', () => fit(fitFile([fileId(), defMsg(1, 20, [[253, 0, U32]])])), 'format');
  expectErr('FIT data message overrunning the data section → format', () => fit(fitFile([fileId(), defMsg(1, 20, RF), [1, 0, 0, 0]])), 'format');
  expectErr('FIT definition overrunning the data section → format', () => fit(fitFile([fileId(), [0x41, 0, 0, 20, 0, 9, 253, 4]])), 'format');
  expectErr('FIT data message with an undefined local type → format', () => fit(fitFile([fileId(), dataMsg(5, F, [T0, 100])])), 'format', undefined, /undefined local/);
  const CF = [[7, 2, U16]];
  expectErr('FIT compressed timestamp before any timestamp → time', () => fit(fitFile([fileId(), defMsg(1, 20, CF), dataMsg(1, CF, [100], { compressed: 3 })])), 'time');
  expectErr('FIT record without a timestamp field → time', () => fit(fitFile([fileId(), defMsg(1, 20, CF), dataMsg(1, CF, [100])])), 'time');
  expectErr('FIT record with an invalid timestamp (0xFFFFFFFF) → time', () => fit(fitFile([fileId(), defMsg(1, 20, F), dataMsg(1, F, [0xFFFFFFFF, 100])])), 'time');
  expectErr('FIT timestamps going backwards → time', () => fit(fitFile([fileId(), defMsg(1, 20, F), dataMsg(1, F, [T0 + 5, 100]), dataMsg(1, F, [T0 + 4, 100])])), 'time', undefined, /backwards/);
  expectErr('FIT file_id only, no records → empty', () => fit(fitFile([fileId()])), 'empty');
  const TS = [[253, 4, U32]];
  expectErr('FIT records with timestamps only → empty', () => fit(fitFile([fileId(), defMsg(1, 20, TS), dataMsg(1, TS, [T0]), dataMsg(1, TS, [T0 + 1])])), 'empty');
  expectErr('FIT records with only invalid values → empty', () => fit(fitFile([fileId(), defMsg(1, 20, F), dataMsg(1, F, [T0, 0xFFFF])])), 'empty');
  expectErr('CSV text under a .fit name → format', () => R.parse('ride.fit', new TextEncoder().encode('time_s,power_w\n0,100\n1,100\n')), 'format');
}
{ // record limit (200 000) — exactly at the limit is accepted, one more is a size error
  const F = [[253, 4, U32], [7, 2, U16]];
  const big = n => { const d = []; for (let i = 0; i < n; i++) { d.push(1); put(d, T0 + i, 4, true); put(d, 150, 2, true); } return fitFile([fileId(), defMsg(1, 20, F), d]); };
  const ok = caught(() => { const r = fit(big(200000)); if (r.length !== 200000 || r[199999].t !== 199999) throw new Error('bad length'); });
  check('FIT 200 000 records accepted', ok === null, ok && ok.message);
  expectErr('FIT 200 001 records → size', () => fit(big(200001)), 'size');
}

// ================================================================ input, size, type
{
  expectErr('over 20 MiB → size (checked before parsing)', () => R.parse('big.csv', new ArrayBuffer(20 * 1024 * 1024 + 1)), 'size');
  expectErr('exactly 20 MiB is not a size error (zeros are binary → format)', () => R.parse('big.csv', new ArrayBuffer(20 * 1024 * 1024)), 'format');
  expectErr('empty buffer → empty', () => R.parse('a.csv', new ArrayBuffer(0)), 'empty');
  expectErr('a string instead of an ArrayBuffer → format', () => R.parse('a.csv', 'time_s,power_w'), 'format');
  expectErr('null instead of an ArrayBuffer → format', () => R.parse('a.csv', null), 'format');
  expectErr('unsupported extension (.gpx) → format', () => R.parse('ride.gpx', new TextEncoder().encode('time_s,power_w\n0,1')), 'format', undefined, /gpx/);
}

// ================================================================ CSV: parsing
const enc = s => new TextEncoder().encode(s);
const csv = (s, name = 'ride.csv') => R.parse(name, typeof s === 'string' ? enc(s).slice().buffer : s);
{
  const rows = csv('﻿time_s,speed_kmh,power_w,cadence_rpm,heart_rate_bpm,altitude_m,grade_pct\n0,30.5,210,88,140,12.5,1.5\n1,31,0,0,141,12.6,-2\n2,0,0,0,,12.6,0\n5,,,,,,\n6,25,190,85,139,13,0.5\n');
  check('CSV BOM + standard English headers: every channel', J(brief(rows)) === J([[0, 30.5, 210, 88, 140, 12.5, 1.5], [1, 31, 0, 0, 141, 12.6, -2], [2, 0, 0, 0, null, 12.6, 0], [5, null, null, null, null, null, null], [6, 25, 190, 85, 139, 13, 0.5]]), brief(rows));
  check('CSV stops stay 0, empty cells null, a time-only row kept as a hole, the 2 → 5 s gap kept', rows[2].v === 0 && rows[2].hr === null && rows.length === 5 && rows[3].t === 5);
  check('CSV info: format, delimiter, time style, columns (non-enumerable)', rows.info.format === 'csv' && rows.info.delimiter === ',' && rows.info.time === 'sec' && J(rows.info.columns) === J(['v', 'p', 'c', 'hr', 'h', 'g']) && !Object.keys(rows).includes('info'));
  const semi = csv('time_s;speed_kmh;power_w\r\n0;30,5;200\r\n1;31,25;205\r\n');
  check('CSV semicolon + decimal comma + CRLF', J(brief(semi)) === J([[0, 30.5, 200, null, null, null, null], [1, 31.25, 205, null, null, null, null]]), brief(semi));
  const tab = csv('time_s\tspeed_mps\theart_rate_bpm\n0\t10\t120\n1\t8,5\t121', 'ride.tsv');
  check('CSV tab-separated, speed_mps → km/h (10 m/s = 36 km/h), no trailing newline', near(tab[0].v, 36) && near(tab[1].v, 30.6) && tab[1].hr === 121 && tab.info.delimiter === '\t', brief(tab));
  const qt = csv('"time_s","Speed (km/h)","Power, W","note"\n"0","30","200","hello, ""world"""\n1, 31 ,"205" ,x\n');
  check('CSV quoted headers / values, "" escapes, commas inside quotes, spaces trimmed, unknown column ignored', J(brief(qt)) === J([[0, 30, 200, null, null, null, null], [1, 31, 205, null, null, null, null]]), brief(qt));
  const cr = csv('time_s,power_w\r0,200\r1,210\r');
  check('CSV lone CR line endings', J(cr.map(r => r.p)) === J([200, 210]));
  const sep = csv('sep=;\ntime_s;power_w\n0;200\n');
  check('CSV Excel "sep=;" first line', sep.length === 1 && sep[0].p === 200 && sep.info.delimiter === ';');
  const nm = csv('time_s,power_w\n0,200\n1,210', 'ride');
  const txt = csv('time_s,power_w\n0,200\n1,210', 'ride.TXT');
  check('CSV without extension and with .TXT', nm.length === 2 && txt.length === 2);
  check('CSV from a Node Buffer (pooled, non-zero byteOffset)', csv(Buffer.from('time_s,power_w\n0,200\n1,210')).length === 2);
  const tr = csv('time_s,power_w,\n0,200,\n1,,\n');
  check('CSV trailing delimiter on every line (empty header column ignored)', J(tr.map(r => r.p)) === J([200, null]));
  const miss = csv('time_s,power_w,heart_rate_bpm\n0,NA,140\n1,n/a,null\n2,-,--\n3,NaN,none\n4,,141');
  check('CSV missing tokens (NA, n/a, null, -, --, NaN, none, empty) → null', miss.every(r => r.p === null) && miss[0].hr === 140 && miss[1].hr === null && miss[4].hr === 141);
  const pr = csv('time_s,lat,lon,power_w,athlete\n0,25.0330,121.5654,200,Jane Rider\n');
  check('CSV privacy: lat / lon / name columns never read or returned', Object.keys(pr[0]).join() === KEYS && !/25\.033|121\.565|Jane/.test(J(pr) + J(pr.info)));
  const ex = csv('time_s,power_w,altitude_m\n0,2.5e2,-1.2E1\n1,+210,.5\n');
  check('CSV exponent, explicit sign and leading-dot decimals', J(brief(ex)) === J([[0, null, 250, null, null, -12, null], [1, null, 210, null, null, 0.5, null]]), brief(ex));
}
{ // header aliases
  const zh = csv('时间,速度,功率,踏频,心率,海拔,坡度\n0,30,200,90,150,100,3\n');
  check('CSV zh (simplified) headers', J(brief(zh)) === J([[0, 30, 200, 90, 150, 100, 3]]), brief(zh));
  const zht = csv('時間(s),速度(km/h),功率(W),踏頻(rpm),心率(bpm),海拔(m),坡度(%)\n0,30,200,90,150,100,3\n');
  check('CSV zh (traditional) headers with units in brackets', J(brief(zht)) === J([[0, 30, 200, 90, 150, 100, 3]]), brief(zht));
  const fw = csv('时间（秒）,速度（m/s）,心跳\n0,10,150\n');
  check('CSV full-width brackets, 速度(m/s) converted to km/h', near(fw[0].v, 36) && fw[0].hr === 150, brief(fw));
  const en = csv('Time (s),Speed (m/s),Power (W),Cadence (rpm),Heart Rate (bpm),Altitude (m),Grade (%)\n0,5,100,80,120,10,1\n');
  check('CSV English headers with spaces and units in brackets', J(brief(en)) === J([[0, 18, 100, 80, 120, 10, 1]]), brief(en));
  const un = csv('time,speed,watts,rpm,hr,elevation,gradient\n0,36,100,80,120,10,1\n');
  check('CSV unitless speed is km/h; short aliases', J(brief(un)) === J([[0, 36, 100, 80, 120, 10, 1]]), brief(un));
  const ts = csv('timestamp,power\n100,1\n101.5,2\n');
  check('CSV timestamp column with elapsed seconds, made relative', J(ts.map(r => r.t)) === J([0, 1.5]));
}
{ // time styles
  const iso = csv('timestamp,power_w\n2026-05-01T08:00:00Z,200\n2026-05-01T08:00:01.5Z,210\n2026-05-01T10:00:05+02:00,220\n2026-05-01T03:00:07-0500,230\n');
  check('CSV ISO 8601 with Z, fractions and ±hh:mm / ±hhmm offsets', J(iso.map(r => r.t)) === J([0, 1.5, 5, 7]) && iso.info.time === 'iso', iso.map(r => r.t));
  const iso2 = csv('timestamp,power_w\n2026-05-01 08:00:00,200\n2026-05-01 08:01:00,210\n2026-05-02 08:01:00,210\n');
  check('CSV ISO with a space and no zone; gap over a day boundary', J(iso2.map(r => r.t)) === J([0, 60, 86460]));
  const hms = csv('time,power_w\n00:00:00,100\n00:00:01,110\n01:00:00.5,120\n');
  check('CSV hh:mm:ss elapsed with fraction', J(hms.map(r => r.t)) === J([0, 1, 3600.5]) && hms.info.time === 'hms');
  const mid = csv('time,power_w\n23:59:58,100\n23:59:59,110\n00:00:01,120\n');
  check('CSV clock time carried past midnight', J(mid.map(r => r.t)) === J([0, 1, 3]));
  const neg = csv('time_s;power_w\n-1,5;100\n0;110\n');
  check('CSV elapsed seconds with a decimal comma (semicolon file) and a negative start', J(neg.map(r => r.t)) === J([0, 1.5]));
}
{ // limits
  const lines = ['time_s,power_w'];
  for (let i = 0; i < 200000; i++) lines.push(i + ',200');
  const ok = caught(() => { if (csv(lines.join('\n')).length !== 200000) throw new Error('bad length'); });
  check('CSV 200 000 data rows accepted', ok === null, ok && ok.message);
  lines.push('200000,200');
  expectErr('CSV 200 001 data rows → size', () => csv(lines.join('\n')), 'size');
  expectErr('CSV more than 256 columns → headers', () => csv('time_s,' + new Array(300).fill('x').join(',') + '\n'), 'headers');
}

// ================================================================ CSV: rejection
{
  expectErr('CSV no time column → headers', () => csv('speed_kmh,power_w\n30,200'), 'headers', 1, /time/);
  expectErr('CSV no data column → headers', () => csv('time_s,note\n0,x'), 'headers', 1);
  expectErr('CSV two speed columns (km/h and m/s) → headers', () => csv('time_s,speed_kmh,speed_mps\n0,1,2'), 'headers', 1, /both/);
  expectErr('CSV two time columns → headers', () => csv('time_s,timestamp,power_w\n0,0,1'), 'headers');
  expectErr('CSV speed in mph → headers', () => csv('time_s,Speed (mph)\n0,20'), 'headers', 1, /unit/);
  expectErr('CSV altitude in feet → headers', () => csv('time_s,elevation_ft\n0,20'), 'headers');
  expectErr('CSV time in milliseconds → headers', () => csv('time_ms,power_w\n0,20'), 'headers');
  expectErr('CSV mixed delimiters in the header → headers', () => csv('time_s,power_w;cadence_rpm\n0,1;2'), 'headers', 1);
  expectErr('CSV single column → headers', () => csv('time_s\n0\n1\n'), 'headers');
  expectErr('CSV header line number after leading blank lines', () => csv('\n\nspeed_kmh,power_w\n1,2'), 'headers', 3);
  expectErr('CSV unsupported sep= character → headers', () => csv('sep=|\ntime_s|power_w\n'), 'headers', 1);
  expectErr('CSV row with an extra field → row with line', () => csv('time_s,power_w\n0,200\n1,200,5\n'), 'row', 3);
  expectErr('CSV row with a missing field → row with line', () => csv('time_s,power_w,cadence_rpm\n0,200,90\n1,200\n'), 'row', 3);
  expectErr('CSV non-numeric value → row with line', () => csv('time_s,power_w\n0,abc'), 'row', 2, /power_w/);
  expectErr('CSV malformed number 12.5.3 → row', () => csv('time_s,speed_kmh\n0,12.5.3'), 'row', 2);
  expectErr('CSV decimal comma in a comma file is a field-count error, not a silent split', () => csv('time_s,power_w\n0,20,5'), 'row', 2);
  expectErr('CSV thousands separator in a semicolon file (1.234,5) → row', () => csv('time_s;power_w\n0;1.234,5'), 'row', 2);
  expectErr('CSV negative speed → row', () => csv('time_s,speed_kmh\n0,-1'), 'row', 2, /range/);
  expectErr('CSV heart rate 0 → row (leave empty instead)', () => csv('time_s,heart_rate_bpm\n0,0'), 'row', 2, /empty/);
  expectErr('CSV grade 80 % → row', () => csv('time_s,grade_pct\n0,80'), 'row', 2);
  expectErr('CSV speed 50 m/s (180 km/h) → row', () => csv('time_s,speed_mps\n0,50'), 'row', 2);
  expectErr('CSV infinite value (1e999) → row', () => csv('time_s,power_w\n0,1e999'), 'row', 2);
  expectErr('CSV unterminated quote → row at its start line', () => csv('time_s,power_w\n0,200\n1,"200\n2,3\n'), 'row', 3, /unterminated/);
  expectErr('CSV text after a closing quote → row', () => csv('time_s,power_w\n0,"200"x\n'), 'row', 2);
  expectErr('CSV stray quote inside a field → row', () => csv('time_s,power_w\n0,20"0\n'), 'row', 2);
  expectErr('CSV line numbers count BOM-less blank lines and quoted line breaks', () => csv('time_s,power_w,note\n0,200,"multi\nline"\n\n1,abc,x\n'), 'row', 5);
  expectErr('CSV line numbers with CRLF, leading blanks and sep= line', () => csv('\r\nsep=;\r\ntime_s;power_w\r\n0;1\r\n1;x\r\n'), 'row', 5);
  expectErr('CSV time not increasing (duplicate) → time with line', () => csv('time_s,power_w\n0,1\n0,2'), 'time', 3, /increase/);
  expectErr('CSV times closer than 1 µs (equal once rounded) → time', () => csv('time_s,power_w\n0,1\n1e-9,2'), 'time', 3);
  expectErr('CSV time going backwards → time with line',() => csv('time_s,power_w\n5,1\n6,1\n4,1'), 'time', 4);
  expectErr('CSV mixed time styles → time', () => csv('time_s,power_w\n0,1\n00:00:01,2'), 'time', 3);
  expectErr('CSV ISO month 13 → time', () => csv('timestamp,power_w\n2026-13-01T00:00:00Z,1'), 'time', 2);
  expectErr('CSV ISO 30 February → time', () => csv('timestamp,power_w\n2026-02-30T00:00:00Z,1'), 'time', 2);
  expectErr('CSV ISO hour 24 → time', () => csv('timestamp,power_w\n2026-02-01T24:00:00Z,1'), 'time', 2);
  expectErr('CSV hh:mm:ss with minute 61 → time', () => csv('time,power_w\n00:61:00,1'), 'time', 2);
  expectErr('CSV empty time cell → time', () => csv('time_s,power_w\n0,1\n,200'), 'time', 3, /missing/);
  expectErr('CSV unrecognised time "8am" → time', () => csv('time_s,power_w\n8am,1'), 'time', 2);
  expectErr('CSV absurd elapsed seconds (1e12) → time', () => csv('time_s,power_w\n0,1\n1e12,1'), 'time', 3);
  expectErr('CSV header only → empty', () => csv('time_s,power_w\n'), 'empty');
  expectErr('CSV header and blank lines → empty', () => csv('time_s,power_w\n\n  \n\n'), 'empty');
  expectErr('CSV whitespace only → empty', () => csv('   \n\t\n'), 'empty');
  expectErr('CSV every value missing → empty', () => csv('time_s,power_w\n0,\n1,NA'), 'empty');
  expectErr('CSV invalid UTF-8 → format', () => csv(concat(enc('time_s,power_w\n0,'), new Uint8Array([0xC3, 0x28]))), 'format');
  expectErr('CSV UTF-16 (BOM FF FE) → format', () => csv(new Uint8Array([0xFF, 0xFE, 0x74, 0x00, 0x2C, 0x00])), 'format', undefined, /UTF-16/);
  expectErr('CSV with a NUL byte → format', () => csv('time_s,power_w\n0,2\u00000'), 'format');
}

// ================================================================ bounded fuzz: damaged input only ever yields rows or a coded error
function outcome(fn) {
  try { const r = fn(); return validRows(r) ? null : { invalid: brief(r).slice(0, 3) }; } catch (e) {
    return e instanceof Error && R.CODES.includes(e.code) ? null : { name: e && e.name, message: e && e.message, code: e && e.code };
  }
}
function rng(seed) { // mulberry32
  return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
{
  const CF = [[3, 1, U8], [7, 2, U16]], DF = [[253, 4, U32], [7, 2, U16], [4, 1, U8], [73, 4, U32], [78, 4, U32], [9, 2, S16]];
  const msgs = [fileId(), defMsg(2, 20, DF, { dev: [[0, 2, 0]] }), defMsg(1, 20, CF)];
  for (let i = 0; i < 12; i++) {
    msgs.push(dataMsg(2, DF, [T0 + i * 3, 200 + i, 85, 9000 + i, altRaw(100 + i), grdRaw(i / 4)], { extra: [i, i] }));
    msgs.push(dataMsg(1, CF, [130 + i, 180 + i], { compressed: (T0 + i * 3 + 1) % 32 }));
  }
  const base = fitFile(msgs);
  check('fuzz base file parses', validRows(fit(base)) && fit(base).length === 24, outcome(() => fit(base)));
  const bad = [], rnd = rng(1060);
  for (let n = 0; n < base.length; n++) { const o = outcome(() => fit(base.slice(0, n))); if (o) bad.push({ truncate: n, o }); }
  for (let it = 0; it < 3000; it++) {
    const m = base.slice(), k = 1 + Math.floor(rnd() * 3);
    for (let j = 0; j < k; j++) m[Math.floor(rnd() * m.length)] = Math.floor(rnd() * 256);
    const o = outcome(() => fit(reseal(m))) || outcome(() => fit(m));
    if (o) bad.push({ it, o });
  }
  let crcMiss = 0;
  for (let it = 0; it < 500; it++) { // any single damaged data byte without resealing must be caught by the file CRC
    const m = base.slice(), at = 14 + Math.floor(rnd() * (m.length - 16));
    m[at] ^= 1 + Math.floor(rnd() * 255);
    const e = caught(() => fit(m));
    if (!e || e.code !== 'crc') crcMiss++;
  }
  check('fuzz FIT: every truncation and 3000 resealed random mutations give valid rows or a coded error', bad.length === 0, bad.slice(0, 5));
  check('fuzz FIT: 500 single-byte data corruptions without resealing are all crc errors', crcMiss === 0, crcMiss);

  const toks = ['0', '1', '9', '.', ',', ';', '\t', '"', '""', '\n', '\r\n', '\r', ' ', '-', 'e', ':', 'T', 'Z', '+', 'NA', '时间', 'time_s', 'power_w',
    'speed_mps', 'heart_rate_bpm', '2026-05-01T08:00:0', '00:00:0', '﻿', 'sep=;', '%', '速度'];
  const cbad = [];
  for (let it = 0; it < 3000; it++) {
    let s = it % 2 ? 'time_s,power_w,speed_kmh\n' : '';
    const n = Math.floor(rnd() * 40);
    for (let j = 0; j < n; j++) s += toks[Math.floor(rnd() * toks.length)];
    const o = outcome(() => csv(s));
    if (o) cbad.push({ s, o });
  }
  check('fuzz CSV: 3000 random token streams give valid rows or a coded error', cbad.length === 0, cbad.slice(0, 5));
  const gbad = [];
  for (let it = 0; it < 500; it++) { // random bytes under every name
    const u = new Uint8Array(Math.floor(rnd() * 64));
    for (let j = 0; j < u.length; j++) u[j] = Math.floor(rnd() * 256);
    for (const nm of ['x.fit', 'x.csv', 'x']) { const o = outcome(() => R.parse(nm, u)); if (o) gbad.push({ nm, o }); }
  }
  check('fuzz: 1500 random byte blobs (.fit / .csv / no extension) give a coded error or valid rows', gbad.length === 0, gbad.slice(0, 5));
}

console.log(fail ? '\n' + fail + ' FAILED' : '\nall passed');
process.exit(fail ? 1 : 0);
