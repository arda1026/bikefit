/* BikeFit v1.60 — ride file parser (FIT + CSV). Plain script: window.RideParser in the browser, CommonJS in Node.
   No dependencies, no network, no storage. A pure function of (name, bytes); nothing is kept between calls.

   RideParser.parse(name, arrayBuffer) → [{ t, v, p, c, hr, h, g }, …] in time order
     t   elapsed seconds, first sample = 0, strictly increasing; gaps stay gaps (nothing is filled, resampled or smoothed)
     v   speed km/h          p   power W             c   cadence rpm
     hr  heart rate bpm      h   altitude m          g   grade %
   Every channel is a finite number or null. Missing / invalid is null, never 0; a recorded 0 (stopped, coasting) stays 0.
   Nothing is estimated: no speed from distance or GPS, no power from speed, no grade from altitude.
   arrayBuffer may also be any typed-array view (Uint8Array, Node Buffer). name only selects the format (a FIT signature
   wins; .fit → FIT; .csv / .tsv / .txt / no extension → CSV; any other extension → format error) and is not kept.
   The returned array has a non-enumerable .info summary: format and counts only.

   Errors: an Error with .code one of
     format   not a supported file: bad FIT signature / header size / protocol / architecture, chained FIT, non-activity
              FIT, malformed FIT definitions or messages, not UTF-8 text, UTF-16, binary data in text, unsupported extension
     size     over LIMITS.MAX_BYTES (20 MiB), over LIMITS.MAX_RECORDS (200 000 records / data rows), truncated FIT
     crc      FIT header CRC (when not 0) or file CRC mismatch
     headers  CSV header: no time column, no data column, two columns for one channel, unsupported unit, unclear delimiter
     time     missing / unparseable / non-increasing time, mixed time styles, FIT record without a timestamp
     empty    no records / data rows, or no channel has a single value
     row      CSV row that does not parse: wrong field count, not a number, outside the plausible range, bad quoting
   CSV errors carry .line: the 1-based physical line (blank lines and line breaks inside quoted fields are counted).

   Privacy: FIT position_lat / position_long, distance, file_id serial numbers / product ids, developer data and every other
   field are never decoded; unknown CSV columns (lat, lon, names, …) are never read. Only the seven channels leave here.

   FIT — native minimal decoder for Garmin / Wahoo cycling activity files
     12- or 14-byte header, protocol 1.x or 2.x, ".FIT" signature; the declared data size must match the file exactly
     (shorter → size; longer → format, so chained files are rejected); header CRC (if not 0) and file CRC (CRC-16, FIT SDK
     nibble table, over header + data) are checked before anything is decoded. Little- and big-endian definitions, local
     message types redefined at any point, developer fields skipped by their declared size, compressed-timestamp record
     headers (5-bit offset with rollover against the last full timestamp of any message). file_id must precede every
     record and have type 4 (activity). Only record messages (global 20) make samples, from these fields:
       253 timestamp · 73 enhanced_speed, falling back to 6 speed when absent or invalid · 78 enhanced_altitude, falling
       back to 2 altitude · 7 power · 4 cadence (+ 53 fractional_cadence) · 3 heart_rate · 9 grade
     Invalid sentinels (0xFF, 0xFFFF, 0x7FFF, 0xFFFFFFFF) and a field whose size does not match its profile type are null;
     heart rate 0 is null (no strap contact); a value outside RANGE is null and counted in .info.implausible. Records with
     the same timestamp are merged (later valid values win, .info.merged). A timestamp going backwards → time error.

   CSV — UTF-8 (optional BOM); comma, semicolon or tab, detected from the header line or set by an Excel "sep=;" first
     line; RFC 4180 quotes ("" escapes, quoted line breaks); CRLF, LF or CR; blank lines ignored; leading/trailing spaces
     trimmed. Header names are matched case-insensitively after folding every run of other characters (spaces, brackets,
     slashes, %, full-width punctuation) to "_": "Speed (km/h)" → speed_km_h, "心率(bpm)" → 心率_bpm, "坡度(%)" → 坡度.
     Accepted names (folded form):
       time      time_s time time_sec time_seconds elapsed elapsed_s elapsed_time elapsed_time_s seconds secs timestamp
                 datetime date_time 时间 時間 时间_s 時間_s 时间_秒 時間_秒 秒 用时 用時 时间戳 時間戳
       speed km/h (a unitless speed column is km/h)
                 speed_kmh speed speed_km_h speed_kph kmh km_h kph velocity velocity_kmh 速度 速度_kmh 速度_km_h 时速 時速
                 车速 車速
       speed m/s (converted to km/h)
                 speed_mps speed_m_s mps m_s velocity_mps velocity_m_s 速度_mps 速度_m_s
       power W   power_w power watts power_watts 功率 功率_w
       cadence   cadence_rpm cadence rpm 踏频 踏頻 踏频_rpm 踏頻_rpm
       heart rate
                 heart_rate_bpm heart_rate heartrate hr hr_bpm bpm 心率 心率_bpm 心跳 心跳_bpm
       altitude  altitude_m altitude elevation elevation_m alt alt_m ele 海拔 海拔_m 高度 高度_m
       grade %   grade_pct grade grade_percent gradient gradient_pct slope slope_pct 坡度 坡度_pct
     Rejected with a headers error (unsupported unit): speed_mph mph speed_mi_h mi_h speed_knots speed_kn altitude_ft
       altitude_feet elevation_ft elevation_feet alt_ft time_ms timestamp_ms elapsed_ms time_min power_kw 速度_mph 海拔_ft
       时间_ms 時間_ms
     Other columns are ignored. A time column and at least one data column are required; one column per channel.
     Time values, one style per file: elapsed seconds (any number; made relative to the first row), ISO 8601 date-time
       2026-05-01T08:00:00[.sss][Z|±hh:mm] (space instead of T allowed; no zone → all rows read as UTC), or [h]h:mm:ss[.s]
       (a clock time that drops by more than 12 h is carried past midnight). Must strictly increase.
     Numbers: plain decimals, exponent allowed; a decimal comma is accepted when the delimiter is ";" or tab. Missing cells:
       empty, NA, N/A, null, NaN, none, -, --. Anything else that is not a number is a row error; no row is dropped silently.
   RANGE (plausibility, both formats; app heuristics): v 0–150 km/h, p 0–3000 W, c 0–250 rpm, hr 25–250 bpm,
     h −500–9000 m, g −60–60 %. In CSV a value outside is a row error; in FIT it becomes null. */
(function () {
  'use strict';
  const VERSION = '1.60';
  const CODES = Object.freeze(['format', 'size', 'crc', 'headers', 'time', 'empty', 'row']);
  const LIMITS = Object.freeze({ MAX_BYTES: 20 * 1024 * 1024, MAX_RECORDS: 200000, MAX_COLS: 256, MAX_TIME_S: 1e10 });
  const RANGE = Object.freeze({ v: [0, 150], p: [0, 3000], c: [0, 250], hr: [25, 250], h: [-500, 9000], g: [-60, 60] });
  const CH = ['v', 'p', 'c', 'hr', 'h', 'g'];
  const LABEL = { t: 'time', v: 'speed', p: 'power', c: 'cadence', hr: 'heart rate', h: 'altitude', g: 'grade' };
  const UNIT = { v: 'km/h', p: 'W', c: 'rpm', hr: 'bpm', h: 'm', g: '%' };
  const TEXT_EXT = ['csv', 'tsv', 'txt'];

  const HEADERS = {
    t: ['time_s', 'time', 'time_sec', 'time_seconds', 'elapsed', 'elapsed_s', 'elapsed_time', 'elapsed_time_s', 'seconds', 'secs',
      'timestamp', 'datetime', 'date_time', '时间', '時間', '时间_s', '時間_s', '时间_秒', '時間_秒', '秒', '用时', '用時', '时间戳', '時間戳'],
    v: ['speed_kmh', 'speed', 'speed_km_h', 'speed_kph', 'kmh', 'km_h', 'kph', 'velocity', 'velocity_kmh', '速度', '速度_kmh', '速度_km_h',
      '时速', '時速', '车速', '車速'],
    vms: ['speed_mps', 'speed_m_s', 'mps', 'm_s', 'velocity_mps', 'velocity_m_s', '速度_mps', '速度_m_s'],
    p: ['power_w', 'power', 'watts', 'power_watts', '功率', '功率_w'],
    c: ['cadence_rpm', 'cadence', 'rpm', '踏频', '踏頻', '踏频_rpm', '踏頻_rpm'],
    hr: ['heart_rate_bpm', 'heart_rate', 'heartrate', 'hr', 'hr_bpm', 'bpm', '心率', '心率_bpm', '心跳', '心跳_bpm'],
    h: ['altitude_m', 'altitude', 'elevation', 'elevation_m', 'alt', 'alt_m', 'ele', '海拔', '海拔_m', '高度', '高度_m'],
    g: ['grade_pct', 'grade', 'grade_percent', 'gradient', 'gradient_pct', 'slope', 'slope_pct', '坡度', '坡度_pct']
  };
  const REJECT = ['speed_mph', 'mph', 'speed_mi_h', 'mi_h', 'speed_knots', 'speed_kn', 'altitude_ft', 'altitude_feet', 'elevation_ft',
    'elevation_feet', 'alt_ft', 'time_ms', 'timestamp_ms', 'elapsed_ms', 'time_min', 'power_kw', '速度_mph', '海拔_ft', '时间_ms', '時間_ms'];
  Object.keys(HEADERS).forEach(k => Object.freeze(HEADERS[k]));
  Object.freeze(HEADERS); Object.freeze(REJECT);
  const ALIAS = Object.create(null), REJECT_SET = Object.create(null);
  Object.keys(HEADERS).forEach(k => HEADERS[k].forEach(n => { ALIAS[n] = { key: k === 'vms' ? 'v' : k, mps: k === 'vms' }; }));
  REJECT.forEach(n => { REJECT_SET[n] = true; });

  // ------------------------------------------------------------------ shared helpers
  function fail(code, msg, line) {
    const e = new Error(line != null ? 'line ' + line + ': ' + msg : msg);
    e.name = 'RideParseError';
    e.code = code;
    if (line != null) e.line = line;
    return e;
  }
  const r6 = x => (Math.abs(x) < 1e9 ? Math.round(x * 1e6) / 1e6 : x) || 0;   // trims float noise, never yields -0
  const row0 = t => ({ t, v: null, p: null, c: null, hr: null, h: null, g: null });
  const hasValues = rows => rows.some(r => CH.some(k => r[k] !== null));
  const q = s => JSON.stringify(String(s).slice(0, 40));
  function finish(rows, info) {
    Object.defineProperty(rows, 'info', { value: Object.freeze(info), enumerable: false });
    return rows;
  }
  function bytesOf(buf) {
    if (Object.prototype.toString.call(buf) === '[object ArrayBuffer]') return new Uint8Array(buf);
    if (typeof ArrayBuffer !== 'undefined' && ArrayBuffer.isView(buf)) return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
    throw fail('format', 'expected the file contents as an ArrayBuffer');
  }
  function extOf(name) {
    if (typeof name !== 'string') return '';
    const m = /\.([A-Za-z0-9]{1,10})$/.exec(name);
    return m ? m[1].toLowerCase() : '';
  }

  // ------------------------------------------------------------------ FIT
  const CRC_T = [0x0000, 0xCC01, 0xD801, 0x1400, 0xF001, 0x3C00, 0x2800, 0xE401, 0xA001, 0x6C00, 0x7800, 0xB401, 0x5000, 0x9C01, 0x8801, 0x4400];
  function crc16(b, from, to) {
    let crc = 0;
    for (let i = from; i < to; i++) {
      const x = b[i];
      let t = CRC_T[crc & 0xF];
      crc = ((crc >> 4) & 0x0FFF) ^ t ^ CRC_T[x & 0xF];
      t = CRC_T[crc & 0xF];
      crc = ((crc >> 4) & 0x0FFF) ^ t ^ CRC_T[(x >> 4) & 0xF];
    }
    return crc;
  }
  const fitMagic = (b, at) => b.length >= at + 12 && b[at + 8] === 0x2E && b[at + 9] === 0x46 && b[at + 10] === 0x49 && b[at + 11] === 0x54;
  // profile types used here: [size, signed, invalid]
  const T_U8 = [1, false, 0xFF], T_U16 = [2, false, 0xFFFF], T_S16 = [2, true, 0x7FFF], T_U32 = [4, false, 0xFFFFFFFF];
  function fld(dv, d, base, num, type) {
    const f = d.byNum[num];
    if (f === undefined || f.size !== type[0]) return null;
    const o = base + f.off;
    const x = type[0] === 1 ? dv.getUint8(o)
      : type[0] === 2 ? (type[1] ? dv.getInt16(o, d.le) : dv.getUint16(o, d.le))
        : dv.getUint32(o, d.le);
    return x === type[2] ? null : x;
  }

  function parseFit(b) {
    const N = b.length;
    if (N < 12) throw fail('size', 'FIT file is truncated: ' + N + ' bytes, shorter than the 12-byte header');
    const hs = b[0];
    if (hs !== 12 && hs !== 14) throw fail('format', 'unsupported FIT header size ' + hs + ' (expected 12 or 14)');
    if (!fitMagic(b, 0)) throw fail('format', 'missing ".FIT" signature');
    // Garmin JS SDK 21.223.0 emits 0x02 as well as the usual packed version 0x20.
    const major = b[1] === 2 ? 2 : b[1] >> 4, minor = b[1] === 2 ? 0 : b[1] & 15;
    if (major < 1 || major > 2) throw fail('format', 'unsupported FIT protocol version ' + major + '.' + minor);
    if (N < hs) throw fail('size', 'FIT file is truncated inside its header');
    if (hs === 14) {
      const hc = b[12] | (b[13] << 8);
      if (hc !== 0 && hc !== crc16(b, 0, 12)) throw fail('crc', 'FIT header CRC mismatch');
    }
    const dataSize = b[4] + b[5] * 0x100 + b[6] * 0x10000 + b[7] * 0x1000000, dataEnd = hs + dataSize;
    if (dataSize === 0) throw fail('empty', 'FIT file declares no data records');
    if (N < dataEnd + 2) throw fail('size', 'FIT file is truncated: ' + N + ' bytes, the header declares ' + (dataEnd + 2));
    if (N > dataEnd + 2) {
      const at = dataEnd + 2;
      if (fitMagic(b, at) && (b[at] === 12 || b[at] === 14)) throw fail('format', 'chained FIT files (several files in one) are not supported');
      throw fail('format', (N - at) + ' unexpected bytes after the end of the FIT file');
    }
    if ((b[dataEnd] | (b[dataEnd + 1] << 8)) !== crc16(b, 0, dataEnd)) throw fail('crc', 'FIT file CRC mismatch: the file is damaged or incomplete');

    const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
    const defs = [], rows = [];
    const info = { format: 'fit', protocol: major + '.' + minor, records: 0, merged: 0, implausible: 0, compressed: 0 };
    let p = hs, last = null, fileId = false, prevTs = null, ts0 = null;
    const need = n => { if (p + n > dataEnd) throw fail('format', 'FIT message runs past the end of the data (byte ' + p + ')'); };
    const keep = (k, x) => {
      if (x === null) return null;
      const lim = RANGE[k];
      if (!(x >= lim[0] && x <= lim[1])) { info.implausible++; return null; }
      return r6(x);
    };

    while (p < dataEnd) {
      const h = b[p++];
      let local, cts = null;
      if (h & 0x80) {                                   // compressed timestamp header (always a data message)
        local = (h >> 5) & 3;
        if (last === null) throw fail('time', 'FIT compressed timestamp before any full timestamp');
        const off = h & 0x1F, lo = last % 32;
        cts = last - lo + off + (off >= lo ? 0 : 32);
        last = cts;
      } else if (h & 0x40) {                            // definition message
        local = h & 0x0F;
        need(5);
        const arch = b[p + 1];
        if (arch > 1) throw fail('format', 'unknown FIT architecture byte ' + arch);
        const le = arch === 0, gnum = dv.getUint16(p + 2, le), nf = b[p + 4];
        p += 5;
        need(nf * 3);
        const byNum = [];
        let size = 0;
        for (let k = 0; k < nf; k++, p += 3) {
          const sz = b[p + 1];
          if (sz === 0) throw fail('format', 'FIT field definition with size 0');
          if (byNum[b[p]] === undefined) byNum[b[p]] = { off: size, size: sz };
          size += sz;
        }
        if (h & 0x20) {                                 // developer fields: only their sizes matter (skipped)
          need(1);
          const nd = b[p++];
          need(nd * 3);
          for (let k = 0; k < nd; k++, p += 3) size += b[p + 1];
        }
        defs[local] = { gnum, le, byNum, size };
        continue;
      } else local = h & 0x0F;                          // normal data message

      const d = defs[local];
      if (!d) throw fail('format', 'FIT data message uses undefined local message type ' + local);
      need(d.size);
      const base = p;
      p += d.size;
      const ts = fld(dv, d, base, 253, T_U32);
      if (ts !== null) last = ts;

      if (d.gnum === 0) {                               // file_id: only the file type is looked at
        if (!fileId) {
          fileId = true;
          const type = fld(dv, d, base, 0, T_U8);
          if (type !== 4) throw fail('format', type === null ? 'FIT file_id has no file type' : 'not a FIT activity file (file type ' + type + ')');
        }
      } else if (d.gnum === 20) {                       // record
        if (!fileId) throw fail('format', 'FIT record before the file_id message');
        const t = ts !== null ? ts : cts;
        if (t === null) throw fail('time', 'FIT record without a timestamp');
        if (prevTs !== null && t < prevTs) throw fail('time', 'FIT record timestamps go backwards (' + (t - ts0) + ' s after ' + (prevTs - ts0) + ' s)');
        if (ts === null) info.compressed++;
        const es = fld(dv, d, base, 73, T_U32), sp = es !== null ? es : fld(dv, d, base, 6, T_U16);
        const ea = fld(dv, d, base, 78, T_U32), al = ea !== null ? ea : fld(dv, d, base, 2, T_U16);
        const hr = fld(dv, d, base, 3, T_U8), cad = fld(dv, d, base, 4, T_U8), fc = fld(dv, d, base, 53, T_U8);
        const pw = fld(dv, d, base, 7, T_U16), gr = fld(dv, d, base, 9, T_S16);
        const r = row0(0);
        r.v = keep('v', sp === null ? null : sp * 0.0036);              // mm/s → km/h
        r.p = keep('p', pw);
        r.c = keep('c', cad === null ? null : cad + (fc !== null ? fc / 128 : 0));
        r.hr = keep('hr', hr === null || hr === 0 ? null : hr);
        r.h = keep('h', al === null ? null : al / 5 - 500);
        r.g = keep('g', gr === null ? null : gr / 100);
        if (prevTs !== null && t === prevTs) {
          const L = rows[rows.length - 1];
          for (const k of CH) if (r[k] !== null) L[k] = r[k];
          info.merged++;
        } else {
          if (rows.length >= LIMITS.MAX_RECORDS) throw fail('size', 'more than ' + LIMITS.MAX_RECORDS + ' records');
          if (ts0 === null) ts0 = t;
          r.t = t - ts0;
          rows.push(r);
        }
        prevTs = t;
      }
    }
    if (!fileId) throw fail('format', 'no FIT file_id message');
    if (!rows.length) throw fail('empty', 'FIT file has no record messages');
    if (!hasValues(rows)) throw fail('empty', 'FIT records carry no speed, power, cadence, heart rate, altitude or grade');
    info.records = rows.length;
    return finish(rows, info);
  }

  // ------------------------------------------------------------------ CSV
  const NUM_RE = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d{1,3})?$/;
  const DEC_RE = /^[+-]?\d+,\d+$/;
  const MISSING_RE = /^(?:na|n\/a|null|nan|none|-|--)$/i;
  const ISO_RE = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2}):(\d{2})(?:[.,](\d{1,9}))? ?(Z|[+-]\d{2}(?::?\d{2})?)?$/i;
  const HMS_RE = /^(\d{1,3}):([0-5]\d):([0-5]\d)(?:[.,](\d{1,6}))?$/;
  const KIND = { sec: 'elapsed seconds value', iso: 'ISO 8601 date-time', hms: 'hh:mm:ss time' };

  const norm = s => String(s).toLowerCase().replace(/[^a-z0-9㐀-鿿]+/g, '_').replace(/^_+|_+$/g, '');
  const isMissing = s => s === '' || MISSING_RE.test(s);
  function num(s, dec) {
    let x = null;
    if (NUM_RE.test(s)) x = Number(s);
    else if (dec && DEC_RE.test(s)) x = Number(s.replace(',', '.'));
    return x !== null && isFinite(x) ? x : null;
  }
  function timeKind(s, dec, line) {
    if (num(s, dec) !== null) return 'sec';
    if (ISO_RE.test(s)) return 'iso';
    if (HMS_RE.test(s)) return 'hms';
    throw fail('time', 'time ' + q(s) + ' is not elapsed seconds, an ISO 8601 date-time or hh:mm:ss', line);
  }
  function parseTime(s, kind, dec) {
    if (kind === 'sec') {
      const x = num(s, dec);
      return x !== null && Math.abs(x) <= LIMITS.MAX_TIME_S ? x : null;
    }
    if (kind === 'hms') {
      const m = HMS_RE.exec(s);
      return m ? +m[1] * 3600 + +m[2] * 60 + +m[3] + (m[4] ? +('0.' + m[4]) : 0) : null;
    }
    const m = ISO_RE.exec(s);
    if (!m) return null;
    const y = +m[1], mo = +m[2], d = +m[3], hh = +m[4], mi = +m[5], ss = +m[6];
    if (y < 1900 || y > 2200 || mo < 1 || mo > 12 || d < 1 || hh > 23 || mi > 59 || ss > 59) return null;
    const ms = Date.UTC(y, mo - 1, d, hh, mi, ss);
    if (new Date(ms).getUTCDate() !== d) return null;             // e.g. 30 February
    let off = 0;
    if (m[8] && m[8].toUpperCase() !== 'Z') {
      const z = /^([+-])(\d{2})(?::?(\d{2}))?$/.exec(m[8]);
      if (!z) return null;
      const oh = +z[2], om = z[3] ? +z[3] : 0;
      if (oh > 23 || om > 59) return null;
      off = (z[1] === '-' ? -1 : 1) * (oh * 60 + om);
    }
    return ms / 1000 + (m[7] ? +('0.' + m[7]) : 0) - off * 60;
  }
  function lineAt(text, pos) {
    let n = 1;
    for (let i = 0; i < pos; i++) {
      const ch = text.charCodeAt(i);
      if (ch === 10) n++;
      else if (ch === 13) { n++; if (text.charCodeAt(i + 1) === 10) i++; }
    }
    return n;
  }
  function skipBlank(text, i) {                         // → start of the next line with visible content, or text.length
    const n = text.length;
    for (;;) {
      let j = i;
      while (j < n && (text[j] === ' ' || text[j] === '\t')) j++;
      if (j >= n) return n;
      if (text[j] !== '\r' && text[j] !== '\n') return i;
      i = j + (text[j] === '\r' && text[j + 1] === '\n' ? 2 : 1);
    }
  }
  function sniff(text, from, line) {                    // delimiter = the most frequent of , ; tab outside quotes in the header
    const ds = [',', ';', '\t'], cnt = [0, 0, 0];
    let inq = false;
    for (let i = from; i < text.length; i++) {
      const ch = text[i];
      if (ch === '"') inq = !inq;
      else if (!inq) {
        if (ch === '\n' || ch === '\r') break;
        const k = ds.indexOf(ch);
        if (k >= 0) cnt[k]++;
      }
    }
    const best = Math.max(cnt[0], cnt[1], cnt[2]);
    if (best === 0) throw fail('headers', 'the header needs a time column and at least one data column, separated by comma, semicolon or tab', line);
    if (cnt.filter(x => x === best).length > 1) throw fail('headers', 'the header mixes delimiters (comma, semicolon, tab); cannot tell which one separates columns', line);
    return ds[cnt.indexOf(best)];
  }
  function tokenize(text, from, line0, delim) {         // → [{ line, fields }], blank rows after the header skipped
    const rows = [], n = text.length, maxRows = LIMITS.MAX_RECORDS + 1;
    let i = from, line = line0;
    while (i < n) {
      const start = line, fields = [];
      for (;;) {
        let j = i;
        while (j < n && text[j] === ' ') j++;
        if (j < n && text[j] === '"') {
          let k = j + 1, buf = '';
          for (;;) {
            if (k >= n) throw fail('row', 'unterminated quoted field', start);
            const ch = text[k];
            if (ch === '"') {
              if (text[k + 1] === '"') { buf += '"'; k += 2; continue; }
              k++;
              break;
            }
            if (ch === '\n' || ch === '\r') {
              line++;
              if (ch === '\r' && text[k + 1] === '\n') { buf += '\r'; k++; }
            }
            buf += text[k];
            k++;
          }
          while (k < n && (text[k] === ' ' || (text[k] === '\t' && delim !== '\t'))) k++;
          if (k < n && text[k] !== delim && text[k] !== '\n' && text[k] !== '\r') throw fail('row', 'unexpected text after a closing quote', line);
          fields.push(buf.trim());
          i = k;
        } else {
          let k = i;
          while (k < n) {
            const ch = text[k];
            if (ch === delim || ch === '\n' || ch === '\r') break;
            if (ch === '"') throw fail('row', 'stray quote inside an unquoted field', line);
            k++;
          }
          fields.push(text.slice(i, k).trim());
          i = k;
        }
        if (fields.length > LIMITS.MAX_COLS) throw fail(rows.length ? 'row' : 'headers', 'more than ' + LIMITS.MAX_COLS + ' columns', start);
        if (i >= n) break;
        if (text[i] === delim) {
          i++;
          if (i >= n) { fields.push(''); break; }
          continue;
        }
        i += text[i] === '\r' && text[i + 1] === '\n' ? 2 : 1;
        line++;
        break;
      }
      if (!rows.length || fields.some(f => f !== '')) {
        rows.push({ line: start, fields });
        if (rows.length > maxRows) throw fail('size', 'more than ' + LIMITS.MAX_RECORDS + ' data rows', start);
      }
    }
    return rows;
  }

  function parseCsv(b) {
    if ((b[0] === 0xFF && b[1] === 0xFE) || (b[0] === 0xFE && b[1] === 0xFF)) throw fail('format', 'UTF-16 text is not supported; save the CSV as UTF-8');
    const bom = b.length >= 3 && b[0] === 0xEF && b[1] === 0xBB && b[2] === 0xBF;
    if (typeof TextDecoder === 'undefined') throw fail('format', 'this environment cannot decode UTF-8 text');
    let text;
    try { text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bom ? b.subarray(3) : b); } catch (e) {
      throw fail('format', 'not a FIT file and not valid UTF-8 text');
    }
    if (text.indexOf('\u0000') >= 0) throw fail('format', 'binary data (NUL bytes) in a text file');
    let from = skipBlank(text, 0), delim = null;
    if (from >= text.length) throw fail('empty', 'the file has no header and no data');
    const sep = /^sep=(.)[ \t]*(?:\r\n|\r|\n|$)/i.exec(text.slice(from, from + 32));
    if (sep) {
      if (sep[1] !== ',' && sep[1] !== ';' && sep[1] !== '\t') throw fail('headers', 'unsupported "sep=" delimiter (use comma, semicolon or tab)', lineAt(text, from));
      delim = sep[1];
      from = skipBlank(text, from + sep[0].length);
      if (from >= text.length) throw fail('empty', 'the file has no header and no data');
    }
    const line0 = lineAt(text, from);
    if (!delim) delim = sniff(text, from, line0);
    const rows = tokenize(text, from, line0, delim);

    const names = rows[0].fields, hl = rows[0].line, cols = [], seen = Object.create(null);
    for (let i = 0; i < names.length; i++) {
      const k = norm(names[i]);
      if (!k) continue;
      if (REJECT_SET[k]) throw fail('headers', 'column ' + q(names[i]) + ' uses an unsupported unit (speed in km/h or m/s, altitude in m, time in s)', hl);
      const a = ALIAS[k];
      if (!a) continue;
      if (seen[a.key] !== undefined) throw fail('headers', 'columns ' + q(names[seen[a.key]]) + ' and ' + q(names[i]) + ' both give ' + LABEL[a.key], hl);
      seen[a.key] = i;
      cols.push({ i, key: a.key, mps: a.mps, name: names[i] });
    }
    const tc = cols.filter(c => c.key === 't')[0], dcols = cols.filter(c => c.key !== 't');
    if (!tc) throw fail('headers', 'no time column (time_s, timestamp, 时间, …)', hl);
    if (!dcols.length) throw fail('headers', 'no data column (speed_kmh, speed_mps, power_w, cadence_rpm, heart_rate_bpm, altitude_m, grade_pct)', hl);

    const dec = delim !== ',', out = [];
    let kind = null, t0 = 0, prev = null, day = 0;
    for (let r = 1; r < rows.length; r++) {
      const ln = rows[r].line, f = rows[r].fields;
      if (f.length !== names.length) throw fail('row', 'expected ' + names.length + ' fields like the header, found ' + f.length, ln);
      const ts = f[tc.i];
      if (isMissing(ts)) throw fail('time', 'missing time value', ln);
      if (kind === null) kind = timeKind(ts, dec, ln);
      let s = parseTime(ts, kind, dec);
      if (s === null) throw fail('time', 'time ' + q(ts) + ' is not a valid ' + KIND[kind] + ' (one time style per file)', ln);
      if (kind === 'hms' && prev !== null && s + day < prev - 43200) day += 86400;   // clock time past midnight
      s += day;
      if (prev === null) t0 = s;
      const t = r6(s - t0);                             // compared after rounding, so t is strictly increasing as returned
      if (prev !== null && !(t > out[out.length - 1].t)) throw fail('time', 'time ' + q(ts) + ' does not increase (previous row at ' + out[out.length - 1].t + ' s)', ln);
      prev = s;
      const o = row0(t);
      for (const c of dcols) {
        const raw = f[c.i];
        if (isMissing(raw)) continue;
        let x = num(raw, dec);
        if (x === null) throw fail('row', 'column ' + q(c.name) + ': ' + q(raw) + ' is not a number', ln);
        if (c.mps) x *= 3.6;
        const lim = RANGE[c.key];
        if (x < lim[0] || x > lim[1]) {
          throw fail('row', 'column ' + q(c.name) + ': ' + q(raw) + ' is outside the plausible ' + LABEL[c.key] + ' range ' + lim[0] + '–' + lim[1] + ' ' + UNIT[c.key] +
            (c.key === 'hr' && x === 0 ? ' (leave the cell empty when there is no reading)' : ''), ln);
        }
        o[c.key] = r6(x);
      }
      out.push(o);
    }
    if (!out.length) throw fail('empty', 'the CSV has a header but no data rows');
    if (!hasValues(out)) throw fail('empty', 'no data column has any value');
    return finish(out, { format: 'csv', delimiter: delim, time: kind, columns: dcols.map(c => c.key), records: out.length });
  }

  // ------------------------------------------------------------------ entry point
  function parse(name, buf) {
    const b = bytesOf(buf);
    if (b.length > LIMITS.MAX_BYTES) throw fail('size', 'file is larger than ' + (LIMITS.MAX_BYTES / 1048576) + ' MiB');
    if (b.length === 0) throw fail('empty', 'the file is empty');
    const ext = extOf(name);
    if ((fitMagic(b, 0) && (b[0] === 12 || b[0] === 14)) || ext === 'fit') return parseFit(b);
    if (ext !== '' && TEXT_EXT.indexOf(ext) < 0) throw fail('format', 'unsupported file type ".' + ext + '" (use a .fit or .csv file)');
    return parseCsv(b);
  }

  const api = {
    VERSION, CODES, LIMITS, RANGE, HEADERS, REJECT, parse,
    crc16: (b, from, to) => crc16(b, from || 0, to === undefined ? b.length : to),
    normalizeHeader: norm
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.RideParser = api;
})();
