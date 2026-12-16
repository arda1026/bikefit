// Tests for the camera placement check (ccStart / ccFeed / ccFinish) in index.html.
// Run: node tests/placement.cjs   (no dependencies; exits non-zero on failure)
// Code is pulled out of index.html by name, not by line number, so edits elsewhere do not break it.
const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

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
const SRC = ['var cc=null;', line('CC_MS'), line('fPct'), line('r2'), line('esc'), fn('ccStart'), fn('ccFeed'), fn('ccFinish')].join('\n');

// ---- a fake page: clock, interval timers, <video>, canvas size, the few DOM nodes the check touches ----
function world({ kind = 'cam', W = 1920, H = 1080 } = {}) {
  let now = 0, id = 0;
  const timers = new Map(), els = {};
  const vid = { paused: false, ended: false, readyState: 4, src: '', srcObject: kind === 'cam' ? { id: 'A' } : null,
    play() { vid.paused = false; vid.ended = false; return Promise.resolve(); } };
  if (kind === 'file') vid.src = 'blob:one';
  const ctx = vm.createContext({
    performance: { now: () => now }, Math, Number, String, Object,
    setInterval: (f, ms) => { timers.set(++id, { f, ms, next: now + ms }); return id; },
    clearInterval: i => { timers.delete(i); },
    setTimeout: () => { throw new Error('placement check should not use setTimeout'); },
    $: s => els[s] || (els[s] = { style: {}, textContent: '', innerHTML: '', disabled: false }),
    tr: x => x, stamp: () => 'now', save: () => true, S: {}, vid, cv: { width: W, height: H }, srcKind: kind,
  });
  vm.runInContext(SRC, ctx);
  const w = {
    ctx, vid, timers, els, get now() { return now; },
    head: () => ctx.$('#ccHead').textContent, list: () => ctx.$('#ccList').innerHTML,
    running: () => !!ctx.cc,
    // advance the clock, firing due timers in order
    tick(ms) {
      const end = now + ms;
      for (;;) {
        let t = null;
        for (const x of timers.values()) if (x.next <= end && (!t || x.next < t.next)) t = x;
        if (!t) break;
        now = Math.max(now, t.next); t.next += t.ms; t.f();
      }
      now = end;
    },
    // advance while delivering 30 fps frames with a detected rider (what loop() does)
    play(ms, rider = {}) {
      const end = now + ms;
      while (now < end - 1e-6) {
        w.tick(Math.min(1000 / 30, end - now));
        if (ctx.cc) { const f = frame(now, ctx.cv.width, ctx.cv.height, rider); ctx.ccFeed(f.lm, f.m, now); }
      }
    },
  };
  return w;
}

// A side-on rider described in pixels, then normalised the way MediaPipe does (x/W, y/H).
// Near (left) leg: thigh horizontal + shank vertical. Far (right) leg: thigh + shank both vertical.
// Both legs are exactly 400 px long, so the near/far ratio is 1 only if lengths are measured in pixels.
function frame(t, W, H, { dx = 0, side = 'L', nearScale = 1, legsHidden = false } = {}) {
  // the layout is drawn for 1920×1080 and fitted into other frame sizes with one uniform scale (pixels stay square)
  const k = Math.min(W / 1920, H / 1080), ox = (W - 1920 * k) / 2, oy = (H - 1080 * k) / 2;
  const px = (x, y) => ({ x: (x + dx) * k + ox, y: y * k + oy });
  const P = (x, y) => { const p = px(x, y); return { x: p.x / W, y: p.y / H, visibility: 1 }; };
  const lm = Array.from({ length: 33 }, () => P(960, 400));
  lm[0] = P(1150, 150);
  lm[23] = P(900, 500); lm[25] = P(900 + 200 * nearScale, 500); lm[27] = P(900 + 200 * nearScale, 500 + 200 * nearScale);
  lm[24] = P(900, 500); lm[26] = P(900, 700); lm[28] = P(900, 900);
  if (side === 'R') [lm[23], lm[24], lm[25], lm[26], lm[27], lm[28]] = [lm[24], lm[23], lm[26], lm[25], lm[28], lm[27]];
  if (legsHidden) [24, 26, 28].forEach(i => { lm[i].visibility = 0.1; });
  const th = 2 * Math.PI * 1.5 * t / 1000; // 90 rpm pedal circle, radius 85 px
  const m = { side, pts: { ball: px(960 + 85 * Math.cos(th), 750 + 85 * Math.sin(th)), hip: px(900, 500) } };
  return { lm, m };
}

let fail = 0;
function check(name, cond, info) {
  console.log((cond ? 'ok   ' : 'FAIL ') + name + (cond ? '' : '  →  ' + JSON.stringify(info)));
  if (!cond) fail++;
}
const CHECKING = /^檢查中/, SHORT = /^有效畫面不足/;
let w;

// ---- limb lengths in pixels, not in normalised units ----
for (const [W, H] of [[1920, 1080], [1080, 1920], [1000, 1000]]) {
  for (const side of ['L', 'R']) {
    w = world({ W, H }); w.ctx.ccStart(); w.play(8300, { side });
    check(`${W}×${H}, near side ${side}: equal-length legs → no perspective distortion (0%)`,
      !w.running() && /透視變形小/.test(w.list()) && /遠近兩腳長度差 0%/.test(w.list()), { head: w.head(), list: w.list() });
  }
}
w = world(); w.ctx.ccStart(); w.play(8300);
check('well placed camera → all good, result saved', w.head() === '鏡頭位置良好' && w.ctx.S.camChk && w.ctx.S.camChk.ok === true && !/⚠️/.test(w.list()), { head: w.head(), list: w.list() });
check('pedal circle in a 16:9 frame reads as round', /鏡頭與車身垂直/.test(w.list()), w.list());
w = world({ W: 1080, H: 1920 }); w.ctx.ccStart(); w.play(8300);
check('pedal circle in a 9:16 frame reads as round', /鏡頭與車身垂直/.test(w.list()), w.list());
w = world(); w.ctx.ccStart(); w.play(8300, { nearScale: 1.15 });
check('near leg really 15% longer → perspective distortion flagged with 15%', /透視變形明顯/.test(w.list()) && /長 15%/.test(w.list()) && w.ctx.S.camChk.ok === false, w.list());
w = world(); w.ctx.ccStart(); w.play(8300, { legsHidden: true });
check('far leg hidden → cannot judge perspective, rest still reported', /無法判斷透視變形/.test(w.list()) && /距離與構圖合適/.test(w.list()), w.list());

// ---- the 8 s limit ends the check even when no frame ever arrives ----
w = world(); w.ctx.ccStart();
check('start: bar shown, button disabled, one watchdog', w.els['#ccBar'].style.display === 'block' && w.els['#bCamChk'].disabled === true && w.timers.size === 1, w.timers.size);
w.tick(7900);
check('zero frames, 7.9 s → still checking', w.running() && CHECKING.test(w.head()), w.head());
w.tick(400);
check('zero frames, 8.3 s → finished with "not enough frames"', !w.running() && SHORT.test(w.head()) && w.els['#bCamChk'].disabled === false, w.head());
check('zero frames → watchdog cleared, nothing saved', w.timers.size === 0 && !w.ctx.S.camChk, { timers: w.timers.size, S: w.ctx.S });
w = world(); w.ctx.ccStart(); w.play(500); w.tick(7800);
check('rider seen for 0.5 s then lost → finishes at 8 s as "not enough frames"', !w.running() && SHORT.test(w.head()), w.head());

// ---- a video file that ends before 8 s ----
w = world({ kind: 'file' }); w.ctx.ccStart(); w.play(3000); w.vid.ended = true; w.vid.paused = true; w.tick(300);
check('file ends at 3 s with 90 frames → result straight away', !w.running() && w.now < 3500 && w.head() === '鏡頭位置良好' && w.timers.size === 0, { head: w.head(), now: w.now });
w = world({ kind: 'file' }); w.ctx.ccStart(); w.play(500); w.vid.ended = true; w.vid.paused = true; w.tick(300);
check('file ends at 0.5 s → "not enough frames" straight away', !w.running() && w.now < 1000 && SHORT.test(w.head()), { head: w.head(), now: w.now });
w = world({ kind: 'file' }); w.vid.ended = true; w.vid.paused = true; let played = 0;
w.vid.play = () => { played++; w.vid.paused = false; return Promise.resolve(); }; // restart not visible yet: `ended` stays true for a moment
w.ctx.ccStart(); w.tick(600);
check('started on an already-ended file → replays it, not treated as "ended"', played === 1 && w.running(), { played, head: w.head() });
w.vid.ended = false; w.play(3000); w.vid.ended = true; w.tick(300);
check('…and finishes when that replay reaches the end', !w.running() && w.head() === '鏡頭位置良好', w.head());
w = world({ kind: 'cam' }); w.ctx.ccStart(); w.vid.ended = true; w.tick(1000);
check('`ended` on a camera stream does not end the check early', w.running(), w.head());

// ---- 完成 (ccDone) and 重新檢查 (ccAgain) leave no stale timer behind ----
w = world(); w.ctx.ccStart(); w.play(1000);
w.ctx.cc = null; w.els['#ccBar'].style.display = 'none'; w.els['#ccHead'].textContent = 'closed'; // what the ccDone handler does
w.tick(20000);
check('完成 during a check → nothing fires later', w.head() === 'closed' && w.els['#ccBar'].style.display === 'none' && w.timers.size === 0 && !w.ctx.S.camChk, { head: w.head(), timers: w.timers.size });
w = world(); w.ctx.ccStart(); w.play(1000); w.ctx.cc = null; w.tick(100); w.ctx.ccStart(); w.tick(500);
check('完成 then a new check → only the new watchdog is live', w.timers.size === 1 && w.running(), w.timers.size);
w.play(7000);
check('…and the old one does not cut the new check short', w.running() && CHECKING.test(w.head()), { head: w.head(), now: w.now });
w = world(); w.ctx.ccStart(); w.play(6000, { dx: -700 }); w.ctx.ccStart();
check('重新檢查 mid-check → one watchdog, samples dropped', w.timers.size === 1 && w.ctx.cc.n === 0, { timers: w.timers.size, n: w.ctx.cc.n });
w.play(7900);
check('重新檢查 → full 8 s from the restart (still checking at 13.9 s)', w.running(), { head: w.head(), now: w.now });
w.play(400);
check('重新檢查 → result uses only the new samples', !w.running() && w.head() === '鏡頭位置良好' && /騎士在畫面中央/.test(w.list()), { head: w.head(), list: w.list() });

// ---- switching source mid-check never mixes the two media ----
w = world(); w.ctx.ccStart(); w.play(4000, { dx: -700 });          // camera A: rider far off-centre
const before = w.ctx.cc.n;
w.vid.srcObject = { id: 'B' }; const tSwitch = w.now;                // user picks another camera
w.play(1000 / 30);
check('camera switched → collected samples dropped, clock restarted', before > 100 && w.running() && w.ctx.cc.n <= 1 && w.ctx.cc.t0 >= tSwitch && w.timers.size === 1, { before, n: w.ctx.cc && w.ctx.cc.n });
w.play(7500);
check('camera switched → not finished 8 s after the original start', w.running() && w.now > 8000 + 3000, { head: w.head(), now: w.now });
w.play(1000);
check('camera switched → verdict comes from the new camera only', !w.running() && w.head() === '鏡頭位置良好' && /騎士在畫面中央/.test(w.list()), { head: w.head(), list: w.list() });

w = world(); w.ctx.ccStart(); w.play(4000, { dx: -700 });
w.vid.srcObject = null; w.vid.src = 'blob:two'; w.ctx.srcKind = 'file'; w.vid.paused = true; const t2 = w.now; // user loads a video instead
w.tick(300); // no frame yet: the watchdog notices
check('camera → file with no frame yet → restarted on the file and playing it', w.running() && w.ctx.cc.n === 0 && w.ctx.cc.t0 >= t2 && w.ctx.cc.kind === 'file' && w.vid.paused === false && w.timers.size === 1, { n: w.ctx.cc && w.ctx.cc.n, timers: w.timers.size });
w.vid.src = 'blob:three'; w.play(1000 / 30);
check('file → another file → restarted again', w.running() && w.ctx.cc.url === 'blob:three' && w.ctx.cc.n <= 1, w.ctx.cc && w.ctx.cc.url);

w = world(); w.ctx.ccStart(); w.play(4000);
w.vid.srcObject = null; w.ctx.srcKind = null; w.vid.readyState = 0; // camera closed
w.tick(300);
check('camera closed mid-check → ends as "not enough frames", no verdict from partial data', !w.running() && SHORT.test(w.head()) && !w.ctx.S.camChk && w.timers.size === 0, { head: w.head(), S: w.ctx.S });
check('camera closed → check button stays disabled (no source)', w.els['#bCamChk'].disabled === true, w.els['#bCamChk'].disabled);

w = world(); w.ctx.ccStart(); w.play(4000, { dx: -700 });
w.ctx.cv.width = 1080; w.ctx.cv.height = 1920; const t3 = w.now;   // same stream, frame size changed (rotation)
w.play(1000 / 30);
check('frame size changed mid-check → samples dropped, clock restarted', w.running() && w.ctx.cc.n <= 1 && w.ctx.cc.t0 >= t3, { n: w.ctx.cc && w.ctx.cc.n });
w.play(8300);
check('…and the verdict uses the new frame size only', !w.running() && /鏡頭與車身垂直/.test(w.list()) && /騎士在畫面中央/.test(w.list()), { head: w.head(), list: w.list() });

console.log(fail ? '\n' + fail + ' failed' : '\nall passed');
process.exit(fail ? 1 : 0);
