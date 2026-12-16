/* BikeFit v1.40 — supplementary measurements (display only; nothing here feeds a metric, a scale or a recommendation).
   Plain script: window.FitMeasure in the browser, require('./measure.js') in Node. No dependencies.

   1. Lateral knee excursion, left vs right (front / rear camera, one accumulator per camera slot)
      Per frame and per leg: signed perpendicular distance of the knee from that leg's hip–ankle line. A frame counts only as a PAIR:
      both hips, knees and ankles finite with visibility ≥ 0.5 and both legs geometrically usable. Reported per leg as P95 − P5 of
      the paired frames, in image pixels (always labelled as such). If window.FitCal exists and FitCal.token(n) is a non-empty string,
      the six original pixel points go through FitCal.map(n,pt,W,H); when all six come back as finite {x,y} (mm) the same quantity is
      also accumulated in calibrated planar mm. The mm series belongs to one calibration token: any token change discards it.
      Needs ≥ 20 valid pairs. No ratio, no score, no diagnosis.
      Long recordings are sampled: up to CAP (8192) pairs per series everything is kept; beyond that the percentiles come from a
      uniform random sample of CAP pairs (seeded reservoir sampling, deterministic, left and right always from the same frames).
      The reported n is always the total number of valid pairs, not the sample size.

   2. Torso drift over the whole recording (side camera)
      One value per accepted cycle (the tracker's pTorso), recorded side only, counted beyond the tracker's rolling 60 cycles.
      Early window = first 30 s, late window = last 30 s, compared only when the recording spans ≥ 2 min of uninterrupted timestamps
      (media time for files). A seek, gap or source change invalidates the comparison until the next recording.
      Memory is bounded: per-cycle values of the two windows only (≤ 256 each), never frames. */
(function (root) {
  'use strict';
  const VIS = .5, MIN = 20, CAP = 8192;                 // landmark visibility, valid pairs needed, kept samples per series
  const WIN = 30, NEED = 120, CMIN = 5, CCAP = 256;     // window length (s), recording length needed (s), cycles needed per window, cap per window
  const fin = v => typeof v === 'number' && Number.isFinite(v);
  const r1 = v => Math.round(v * 10) / 10;
  const sorted = a => a.filter(fin).sort((x, y) => x - y);
  const quant = (s, p) => { const i = (s.length - 1) * p, l = Math.floor(i), h = Math.ceil(i); return s[l] + (s[h] - s[l]) * (i - l); };

  /* ---------- 1. lateral knee excursion ---------- */
  // signed perpendicular distance of the knee from the hip–ankle line; NaN when the line is too short, the knee projects well
  // outside the segment, or the distance exceeds the segment length (not a leg)
  function latOff(h, k, a, minLen) {
    const dx = a.x - h.x, dy = a.y - h.y, len = Math.hypot(dx, dy);
    if (!(len >= minLen)) return NaN;
    const kx = k.x - h.x, ky = k.y - h.y, t = (kx * dx + ky * dy) / (len * len);
    if (!(t >= -.25 && t <= 1.25)) return NaN;
    const off = (kx * dy - ky * dx) / len;
    return Math.abs(off) <= len ? off : NaN;
  }
  // both legs from six points [hL,kL,aL,hR,kR,aR]; null unless both are usable and the hips are apart
  function pair(q, minLen, minHip) {
    if (!(Math.hypot(q[0].x - q[3].x, q[0].y - q[3].y) >= minHip)) return null;
    const l = latOff(q[0], q[1], q[2], minLen), r = latOff(q[3], q[4], q[5], minLen);
    return fin(l) && fin(r) ? [l, r] : null;
  }
  // paired series with bounded memory: reservoir sampling (Algorithm R). The first CAP pairs are all kept, in order; from then
  // on pair number n replaces a uniformly chosen kept pair with probability CAP / n, so the kept set is always a uniform random
  // sample of every valid pair seen. A fixed stride (keep every 2nd, 4th, …) must not be used here: it aliases with periodic
  // pedalling and can keep one phase of the stroke only. Left and right of a frame share one slot index, so they are kept or
  // replaced together. The generator (mulberry32) keeps its state on the series itself and starts from the same fixed seed in
  // every new series: no state is shared between series, cameras or recordings, no global random source is used, and the same
  // frames always give the same result. n counts every valid pair, sampled or not.
  const SEED = 0x9E3779B9;
  const mkS = () => ({ l: [], r: [], n: 0, g: SEED });
  function rnd(s) {                                      // uniform in [0, 1), advances s.g
    let t = (s.g = (s.g + 0x6D2B79F5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function addS(s, l, r) {
    s.n++;
    if (s.l.length < CAP) { s.l.push(l); s.r.push(r); return; }
    const j = Math.floor(rnd(s) * s.n);                  // 0 … n − 1
    if (j < CAP) { s.l[j] = l; s.r[j] = r; }
  }
  const kneeNew = () => ({ v: 1, W: 0, H: 0, px: mkS(), mm: mkS(), tok: null, resets: 0 });

  // holder: any per-recording object of one camera (index.html passes the slot's F, which is replaced on every new recording,
  // camera change and view change). P: fCompute's points (already left/right-mapped for the rear view). n: camera slot (2 / 3).
  // cal: calibration object, default window.FitCal. Returns true when the frame was counted as a pixel pair.
  function kneeAdd(holder, P, W, H, n, cal) {
    if (!holder || typeof holder !== 'object') return false;
    const K = holder.kx || (holder.kx = kneeNew());
    const c = cal === undefined ? root && root.FitCal : cal;
    let tok = null;
    if (c && typeof c.map === 'function' && typeof c.token === 'function') { try { tok = c.token(n); } catch (e) { tok = null; } if (typeof tok !== 'string' || !tok) tok = null; }
    if (tok !== K.tok) { if (K.mm.n) K.resets++; K.mm = mkS(); K.tok = tok; }
    if (W !== K.W || H !== K.H) { K.px = mkS(); K.mm = mkS(); K.W = W; K.H = H; }
    if (!P || !(W > 0) || !(H > 0)) return false;
    const q = [P.hL, P.kL, P.aL, P.hR, P.kR, P.aR];
    if (!q.every(o => o && fin(o.x) && fin(o.y) && fin(o.v) && o.v >= VIS)) return false;
    const px = pair(q, Math.max(8, H * .05), Math.max(4, W * .01));
    if (!px) return false;
    addS(K.px, px[0], px[1]);
    if (tok) {
      const m = [];
      for (const o of q) { let w = null; try { w = c.map(n, o, W, H); } catch (e) { w = null; } if (!w || !fin(w.x) || !fin(w.y)) break; m.push(w); }
      if (m.length === 6) { const mm = pair(m, 150, 30); if (mm) addS(K.mm, mm[0], mm[1]); }
    }
    return true;
  }
  function kneeSummary(K) {
    if (!K || typeof K !== 'object' || !K.px) return null;
    const one = s => {
      const out = { n: s.n, L: null, R: null, d: null }, l = sorted(s.l), r = sorted(s.r);
      if (s.n >= MIN && l.length >= MIN && r.length >= MIN) { out.L = r1(quant(l, .95) - quant(l, .05)); out.R = r1(quant(r, .95) - quant(r, .05)); out.d = r1(out.L - out.R); }
      return out;
    };
    const o = { v: 1, min: MIN, px: one(K.px) };
    if (K.tok) o.mm = one(K.mm);
    if (K.resets) o.calResets = K.resets;
    return o;
  }

  /* ---------- 2. torso drift ---------- */
  const mkD = () => ({ n: 0, e: [], lt: [], lv: [] });
  const driftNew = () => ({ v: 1, t0: null, last: null, src: null, broken: 0, s: { L: mkD(), R: mkD() } });
  function driftBreak(T) {
    if (!T || typeof T !== 'object') return;
    const D = T.drift || (T.drift = driftNew());
    D.broken++; D.s = { L: mkD(), R: mkD() };
  }
  // T: the tracker (state lives on T.drift, so a new tracker = a new recording). t: timestamp (ms) of the accepted cycle's end.
  // cy: the cycle ({pTorso, side}). src: source key; a different key later in the same recording invalidates it.
  function driftAdd(T, t, cy, src) {
    if (!T || typeof T !== 'object' || !cy) return;
    const D = T.drift || (T.drift = driftNew());
    if (D.broken) return;
    if (src != null) { if (D.src == null) D.src = src; else if (D.src !== src) { driftBreak(T); return; } }
    if (!fin(t)) return;
    if (D.last != null && t < D.last) { driftBreak(T); return; }
    D.last = t;
    if (D.t0 == null) D.t0 = fin(T.tA) && T.tA <= t ? T.tA : t;
    if ((cy.side !== 'L' && cy.side !== 'R') || !fin(cy.pTorso)) return;
    const s = D.s[cy.side];
    s.n++;
    if (t - D.t0 < WIN * 1000 && s.e.length < CCAP) s.e.push(cy.pTorso);
    s.lt.push(t); s.lv.push(cy.pTorso);
    while (s.lt.length && (s.lt[0] < t - WIN * 1000 || s.lt.length > CCAP)) { s.lt.shift(); s.lv.shift(); }
  }
  function driftSummary(T) {
    if (!T || typeof T !== 'object') return null;
    const D = T.drift, el = fin(T.tA) && fin(T.tB) && T.tB > T.tA ? (T.tB - T.tA) / 1000 : null;
    if (!D && el == null) return null;
    const o = { v: 1, win: WIN, need: NEED, min: CMIN, secs: el == null ? null : Math.round(el), side: null, cycles: 0, state: 'short' };
    if (D && D.broken) { o.state = 'broken'; return o; }
    let side = T.lock && (T.lock.side === 'L' || T.lock.side === 'R') ? T.lock.side : null;
    if (!side && D) side = D.s.L.n > D.s.R.n ? 'L' : D.s.R.n > D.s.L.n ? 'R' : null;
    const s = D && side ? D.s[side] : mkD();
    o.side = side; o.cycles = s.n;
    if (el == null || el < NEED) return o;
    const st = a => { a = sorted(a); return a.length >= CMIN ? { n: a.length, med: r1(quant(a, .5)), p5: r1(quant(a, .05)), p95: r1(quant(a, .95)) } : { n: a.length, med: null, p5: null, p95: null }; };
    const lo = T.tB - WIN * 1000;
    o.early = { from: 0, to: WIN, ...st(s.e) };
    o.late = { from: Math.round(el) - WIN, to: Math.round(el), ...st(s.lv.filter((_, i) => s.lt[i] >= lo && s.lt[i] <= T.tB)) };
    const ok = o.early.med != null && o.late.med != null;
    o.state = ok ? 'ok' : 'few'; o.d = ok ? r1(o.late.med - o.early.med) : null;
    return o;
  }

  // attach both results to a finished analysis summary: s.front.lat / s.cam3.lat (only where that camera has a summary) and s.drift
  function commit(s, o) {
    if (!s || typeof s !== 'object') return s;
    o = o || {};
    [['front', o.front], ['cam3', o.cam3]].forEach(([k, F]) => {
      if (s[k] && typeof s[k] === 'object' && F && F.kx) { const q = kneeSummary(F.kx); if (q) s[k].lat = q; }
    });
    const d = driftSummary(o.T);
    if (d) s.drift = d;
    return s;
  }

  /* ---------- report ---------- */
  // [zh, en, ja]
  const STR = {
    kTitle: ['左右膝側向位移範圍（同畫格成對比較）', 'Lateral knee excursion, left vs right (same-frame pairs)', '左右の膝の横方向の移動範囲（同一フレームでの比較）'],
    front: ['正面鏡頭', 'Front camera', '正面カメラ'], rear: ['後方鏡頭', 'Rear camera', '後方カメラ'],
    unit: ['單位', 'Unit', '単位'], lk: ['左膝', 'Left knee', '左膝'], rk: ['右膝', 'Right knee', '右膝'], diff: ['左 − 右', 'Left − right', '左 − 右'], pairs: ['成對畫格', 'Paired frames', 'ペアのフレーム数'],
    px: ['影像像素（未校正）', 'Image pixels (uncalibrated)', '画像ピクセル（未校正）'], mm: ['校正平面（mm）', 'Calibrated plane (mm)', '校正平面（mm）'],
    fr: [' 格', ' frames', ' フレーム'], cy: [' 圈', ' strokes', ' 回転'], low: ['資料不足', 'Not enough data', 'データ不足'], needA: ['（需 ≥', ' (needs ≥', '（≥'], needB: ['）', ')', ' が必要）'],
    to: [' ～ ', ' to ', ' ～ '],
    rearNote: ['後方視角以畫面位置判定左右（騎士左側＝畫面左側）。', 'From behind, left and right are assigned by image position (rider\'s left = image left).', '後方からは画面上の位置で左右を判定します（ライダーの左＝画面の左）。'],
    calNote: ['記錄期間校正曾變更：mm 數值只計入最後一次校正之後的畫格，不同校正的資料不混用。', 'The calibration changed during the recording: the mm values use only frames since the last change; data from different calibrations is never mixed.', '記録中に校正が変更されました。mm の値は最後の変更以降のフレームのみを使用し、異なる校正のデータは混在させません。'],
    kNote: ['數值＝膝蓋到同側髖–踝連線的垂直距離，在記錄期間的 P95 − P5 範圍。只計入左右髖、膝、踝六個關節點可見度皆 ≥0.5 且幾何有效的畫格，左右兩側來自同一批畫格；至少需要 20 個成對畫格，不足時顯示「資料不足」。記錄較長、成對畫格超過 ' + CAP + ' 個時，會從全部成對畫格中均勻隨機抽樣 ' + CAP + ' 對來計算範圍（固定種子，同一段記錄結果相同；左右仍取自同一畫格），「成對畫格」顯示的是全部計入的畫格數，不是抽樣數。像素值未經校正，只能在同一鏡頭、同一次記錄內左右互比，不能換算成長度，也不能跨記錄比較。mm 值只在校正平面上成立，膝蓋離開該平面時仍有透視誤差。這是影像上的位置量測，不是對稱性評分，不代表診斷，也不代表左右腿出力。',
      'Value = the P95 − P5 range, over the recording, of the knee\'s perpendicular distance from the hip–ankle line of the same leg. Only frames in which both hips, knees and ankles had visibility ≥0.5 and usable geometry are counted, and both sides come from the same frames; at least 20 paired frames are needed, otherwise "Not enough data" is shown. Long recordings are sampled: beyond ' + CAP + ' paired frames the range is computed from a uniform random sample of ' + CAP + ' of all paired frames (fixed seed, so the same recording gives the same result; left and right still come from the same frames), while "Paired frames" shows the total counted, not the sample size. Pixel values are uncalibrated: compare left with right within this camera and this recording only; they are not lengths and are not comparable across recordings. The mm values hold in the calibration plane only; a knee outside that plane still carries perspective error. This is a position measurement in the image, not a symmetry score, not a diagnosis, and it says nothing about left / right power.',
      '値＝記録中の、膝から同じ側の股関節–足首を結ぶ線までの垂直距離の P95 − P5 の範囲。左右の股関節・膝・足首の 6 点すべての可視度が 0.5 以上で、形状が有効なフレームのみを数え、左右は同じフレームから求めます。ペアのフレームが 20 以上必要で、足りない場合は「データ不足」と表示します。記録が長く、ペアのフレームが ' + CAP + ' を超える場合は、すべてのペアから一様に無作為抽出した ' + CAP + ' ペアで範囲を計算します（シード固定のため同じ記録からは同じ結果になり、左右は同じフレームのままです）。「ペアのフレーム数」は抽出数ではなく、数えた総数です。ピクセル値は未校正のため、同じカメラ・同じ記録の中での左右比較にのみ使えます。長さには換算できず、別の記録とも比較できません。mm の値は校正平面上でのみ成り立ち、膝がその平面から外れると遠近による誤差が残ります。これは画像上の位置の計測であり、対称性のスコアや診断ではなく、左右の出力を示すものでもありません。'],
    dTitle: ['軀幹角前後段比較（側面，整段記錄）', 'Torso angle, early vs late (side camera, whole recording)', '体幹角度の前半・後半比較（側面、記録全体）'],
    sideL: ['記錄側：左', 'Recorded side: left', '記録側：左'], sideR: ['記錄側：右', 'Recorded side: right', '記録側：右'], sideU: ['記錄側：未知', 'Recorded side: unknown', '記録側：不明'],
    len: ['記錄長度 ', 'Recording length ', '記録時間 '], tot: ['整段有效圈數 ', 'Valid strokes in the whole recording: ', '記録全体の有効回転数 '], sep: ['・', ' · ', '・'],
    win: ['時段', 'Window', '区間'], time: ['時間範圍', 'Time range', '時間範囲'], med: ['中位數', 'Median', '中央値'], p: ['P5–P95', 'P5–P95', 'P5–P95'], n: ['有效圈數', 'Valid strokes', '有効回転数'],
    early: ['前段', 'Early', '前半'], late: ['後段', 'Late', '後半'],
    chg: ['變化（後段 − 前段）：', 'Change (late − early): ', '変化（後半 − 前半）：'],
    short1: ['記錄長度 ', 'The recording is ', '記録時間は '], short2: ['，不足 ', ' long, shorter than ', ' で、'], short3: ['，未比較前後段。連續記錄至少 2 分鐘即可取得。', ', so early and late are not compared. Record continuously for at least 2 minutes to get this.', ' に満たないため、前半と後半は比較していません。2 分以上連続して記録すると表示されます。'],
    broken: ['記錄期間時間軸中斷（拖曳影片時間軸、畫面停頓超過 1 秒或更換影像來源），前後段無法對應，未做比較。重新連續記錄即可取得。', 'The timeline was interrupted during the recording (video seek, a stall longer than 1 s, or a change of source), so early and late cannot be aligned and are not compared. Record again without interruption to get this.', '記録中に時間軸が途切れました（動画のシーク、1 秒を超える停止、または映像ソースの変更）。前半と後半を対応づけられないため比較していません。中断せずに記録し直すと表示されます。'],
    dNote: ['軀幹角＝肩–髖連線與水平線的夾角（不是脊椎彎曲度）。每個被接受、且肩與髖關節點可靠的完整圈取一個中位數，只計記錄側，涵蓋整段記錄；前段為最初 30 秒、後段為最後 30 秒，時間依影像時間戳記，各需至少 5 圈。變化為後段中位數減前段中位數，正值＝後段較直立。這只描述這次記錄內的姿勢變化，無法判斷原因，不是疲勞或任何狀況的診斷，不影響其他量測與調整建議；數值來自錄影記錄，不包含之後的手動校正。',
      'Torso angle = the shoulder–hip line against horizontal (not spinal curvature). One median per accepted pedal stroke with a reliable shoulder and hip, recorded side only, over the whole recording; early = the first 30 s, late = the last 30 s by media timestamps, each needing at least 5 strokes. Change = late median minus early median; positive = more upright later. This only describes how posture changed within this recording; it cannot tell why, is not a diagnosis of fatigue or anything else, and does not affect any other measurement or recommendation. Values come from the recording and do not include later manual corrections.',
      '体幹角度＝肩と股関節を結ぶ線と水平線のなす角（背骨の曲がり具合ではありません）。採用され、肩と股関節の点が信頼できる回転ごとに中央値を 1 つ取り、記録側のみ、記録全体を対象とします。前半は最初の 30 秒、後半は最後の 30 秒（映像のタイムスタンプ基準）で、それぞれ 5 回転以上が必要です。変化は後半の中央値から前半の中央値を引いた値で、正の値＝後半のほうが上体が起きています。この記録内での姿勢の変化を示すだけで、原因は判断できません。疲労などの診断ではなく、他の計測や調整の提案にも影響しません。値は録画記録に基づき、その後の手動補正は含みません。']
  };
  const isO = o => !!o && typeof o === 'object', cnt = v => (Number.isInteger(v) && v >= 0 ? v : 0);
  const f1 = v => r1(v).toFixed(1), fs = v => (r1(v) > 0 ? '+' : '') + f1(v), f0 = v => String(Math.round(v)), s0 = v => (Math.round(v) > 0 ? '+' : '') + f0(v);
  const clock = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

  // a: a stored analysis. Everything is re-validated; anything that is not a finite number with enough samples shows as
  // insufficient, never as 0. Records without this data (older versions, sample data) render nothing.
  function html(a, lang) {
    if (!isO(a) || a.sample) return '';
    const li = lang === 'en' ? 1 : lang === 'ja' ? 2 : 0, t = k => STR[k][li];
    const need = m => t('needA') + m + t('needB');
    let h = '';
    const cams = [a.front, a.cam3].filter(f => isO(f) && isO(f.lat) && isO(f.lat.px));
    if (cams.length) {
      h += '<h3>' + t('kTitle') + '</h3>';
      let resets = false;
      cams.forEach(f => {
        const rv = f.view === 'rear', q = f.lat;
        const row = (lbl, s, fmt, sf, u) => {
          const n = cnt(isO(s) ? s.n : 0), ok = n >= MIN && fin(s.L) && fin(s.R) && s.L >= 0 && s.R >= 0 && fin(s.d);
          return '<tr><td>' + lbl + '</td><td class="num">' + (ok ? fmt(s.L) + u : t('low')) + '</td><td class="num">' + (ok ? fmt(s.R) + u : t('low')) + '</td><td class="num">' + (ok ? sf(s.d) + u : '–')
            + '</td><td class="num">' + n + t('fr') + (ok ? '' : need(MIN)) + '</td></tr>';
        };
        h += '<p><b>' + (rv ? t('rear') : t('front')) + '</b></p><table class="stack"><thead><tr><th>' + t('unit') + '</th><th class="num">' + t('lk') + '</th><th class="num">' + t('rk') + '</th><th class="num">' + t('diff')
          + '</th><th class="num">' + t('pairs') + '</th></tr></thead><tbody>' + row(t('px'), q.px, f1, fs, ' px') + (isO(q.mm) ? row(t('mm'), q.mm, f0, s0, ' mm') : '') + '</tbody></table>';
        if (rv) h += '<p class="note">' + t('rearNote') + '</p>';
        if (cnt(q.calResets) > 0) resets = true;
      });
      if (resets) h += '<p class="note">' + t('calNote') + '</p>';
      h += '<p class="note">' + t('kNote') + '</p>';
    }
    const d = a.drift;
    if (isO(d) && typeof d.state === 'string') {
      const secs = fin(d.secs) && d.secs >= 0 ? d.secs : null;
      let dh = '';
      if (d.state === 'broken') dh = '<p class="note">' + t('broken') + '</p>';
      else if (d.state === 'short' || secs == null || secs < NEED || !isO(d.early) || !isO(d.late)) {
        if (secs != null) dh = '<p class="note">' + t('short1') + clock(secs) + t('short2') + clock(NEED) + t('short3') + '</p>';
      } else {
        const okW = w => cnt(w.n) >= CMIN && fin(w.med) && fin(w.p5) && fin(w.p95) && w.p5 <= w.med && w.med <= w.p95;
        const rng = w => (fin(w.from) && fin(w.to) && w.from >= 0 && w.to >= w.from ? clock(w.from) + '–' + clock(w.to) : '–');
        const row = (lbl, w) => {
          const ok = okW(w);
          return '<tr><td>' + lbl + '</td><td class="num">' + rng(w) + '</td><td class="num">' + (ok ? f1(w.med) + '°' : t('low')) + '</td><td class="num">' + (ok ? f1(w.p5) + '°' + t('to') + f1(w.p95) + '°' : '–')
            + '</td><td class="num">' + cnt(w.n) + t('cy') + (ok ? '' : need(CMIN)) + '</td></tr>';
        };
        const both = okW(d.early) && okW(d.late);
        dh = '<p class="note">' + (d.side === 'L' ? t('sideL') : d.side === 'R' ? t('sideR') : t('sideU')) + t('sep') + t('len') + clock(secs) + t('sep') + t('tot') + cnt(d.cycles) + t('cy') + '</p>'
          + '<table class="stack"><thead><tr><th>' + t('win') + '</th><th class="num">' + t('time') + '</th><th class="num">' + t('med') + '</th><th class="num">' + t('p') + '</th><th class="num">' + t('n') + '</th></tr></thead><tbody>'
          + row(t('early'), d.early) + row(t('late'), d.late) + '</tbody></table>'
          + '<p><b>' + t('chg') + (both ? fs(r1(d.late.med) - r1(d.early.med)) + '°' : t('low')) + '</b></p>';
      }
      if (dh) h += '<h3>' + t('dTitle') + '</h3>' + dh + '<p class="note">' + t('dNote') + '</p>';
    }
    return h;
  }

  const api = { VIS, MIN, CAP, WIN, NEED, CMIN, CCAP, latOff, kneeNew, kneeAdd, kneeSummary, driftNew, driftAdd, driftBreak, driftSummary, commit, html, STR };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.FitMeasure = api;
})(typeof window !== 'undefined' ? window : typeof globalThis !== 'undefined' ? globalThis : this);
