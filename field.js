/* BikeFit v1.50 — field CdA estimator (steady-speed power regression). Plain script: window.FitField in the browser, CommonJS in
   Node. No dependencies. Own zh / en / ja dictionary.

   Method (regression approach of Lim et al. 2011, Med Sci Sports Exerc 43(5), PMID 20881880):
     one row per controlled, level, steady-state segment: ground speed (km/h), power (W, real power meter), optional steady
     direct wind along the road (m/s, + headwind, − tailwind; never crosswind).
       y = power × efficiency ÷ ground speed [N]        x = (ground speed + wind)² [m²/s²]
     ordinary least squares y = F0 + k·x  →  CdA = 2k ÷ ρ,  F0 = effective constant resistance (N).
     Efficiency: crank-side meters use an assumed drivetrain efficiency, hub meters use 1 (already after the drivetrain).
     One air density ρ for the whole test, entered by the user.

   Everything in LIMITS is an app heuristic (not from the study or a standard). A result is produced only when every pasted line
   parses (no row is ever dropped silently), the test conditions are confirmed, the design is adequate and the fit is physical
   and tight. The estimate is separate from the illustrative 3D CdA: nothing here reads, overrides or corrects bf.aero*.

   Storage: only an explicit save, only a result summary (never the pasted rows), under bf.field.<clientId> → {v:1,d:{<disc>:rec}}.
   The client and discipline are captured once from bf.state at init; a save or clear is refused when bf.state no longer matches.
   No unscoped key is ever read or written. Stored data is validated on every read. */
(function (root) {
  'use strict';
  const V = 1, METHOD = 'lim2011-ols-1', KEY = 'bf.field.', URL = 'https://pubmed.ncbi.nlm.nih.gov/20881880/';
  const DISCS = ['race', 'endu', 'tt', 'tri', 'mtb'], NCONF = 6, SETUP_MAX = 80;
  // app heuristics
  const LIMITS = {
    KMH: [10, 90], W: [30, 2000], WIND: 8,              // per-row plausibility (ground km/h, W, |wind| m/s)
    RHO: [0.7, 1.45], EFF: [0.9, 1],                    // air density kg/m³, crank drivetrain efficiency
    MAX_N: 200, MIN_N: 4, MIN_AIR: 3, AIR_GAP: 0.5,     // segments, distinct air speeds, m/s apart to count as distinct
    SPREAD: 3,                                          // max − min air speed, m/s
    CDA: [0.15, 0.7], F0: [1, 20],                      // accepted CdA (m²) and intercept (N)
    R2: 0.95, RMSE_REL: 0.05, CI_REL: 0.2,              // min R², max RMSE ÷ mean force, max CdA half-interval ÷ CdA
    RES_FLAG: 0.05,                                     // per-segment flag: |residual| above this share of the fitted force
  };
  const FIELDS = ['v', 'm', 'clientId', 'disc', 'savedAt', 'testDate', 'setup', 'pm', 'eff', 'rho', 'n', 'nAir', 'cda', 'cdaCi', 'f0', 'f0Ci',
    'r2', 'rmse', 'vMin', 'vMax', 'aMin', 'aMax', 'windMin', 'windMax', 'confirmed'];

  const fin = v => typeof v === 'number' && Number.isFinite(v);
  const inR = (v, r) => fin(v) && v >= r[0] && v <= r[1];
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const rd = (v, d) => { const k = Math.pow(10, d); return Math.round(v * k) / k; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const isDate = s => { if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false; const d = new Date(s + 'T00:00:00Z'); return !isNaN(d) && d.toISOString().slice(0, 10) === s; };
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

  // display formats: no more digits than the fit supports
  const fx = (v, d) => Number(v).toFixed(d);
  const ciUp = (v, d) => { const k = Math.pow(10, d); return Math.max(1 / k, Math.ceil(v * k - 1e-9) / k).toFixed(d); };   // rounded up, never 0
  // (HTML text: these two are only ever inserted as markup)
  const r2Txt = v => !fin(v) ? '–' : v < 0 ? '&lt;0' : v >= 0.9995 ? '&gt;0.999' : (Math.floor(v * 1000 + 1e-9) / 1000).toFixed(3);
  const rmseTxt = v => !fin(v) ? '–' : v < 0.05 ? '&lt;0.1' : v.toFixed(1);
  const sg = (v, d) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(d);

  /* ---------- dictionary: key → [zh, en, ja]; {n} placeholders; strings are trusted HTML, arguments are escaped by the caller ---------- */
  const T = {
    title: ['實測 CdA 估算（定速功率迴歸）', 'Field CdA estimate (steady-speed power regression)', '実走 CdA 推定（定速パワー回帰）'],
    intro: ['在同一段平路上，用數個不同的穩定速度各騎一段，把真實功率計的平均功率與平均速度貼到下面。每一段算出 y＝功率×傳動效率÷地面速度（N）與 x＝相對空氣速度的平方，再做線性迴歸：CdA＝2×斜率÷空氣密度，截距是等效的固定阻力（滾動阻力等，單位 N）。迴歸方法參考 {0}。',
      'Ride several segments at different steady speeds on the same level stretch and paste the average power (real power meter) and average speed of each below. Each segment gives y = power × efficiency ÷ ground speed (N) and x = relative air speed squared; a linear regression then gives CdA = 2 × slope ÷ air density, and the intercept is the effective constant resistance (rolling resistance etc., in N). The regression approach follows {0}.',
      '同じ平坦区間を、いくつかの異なる一定速度で走り、各区間の平均パワー（実際のパワーメーター）と平均速度を下に貼り付けます。各区間から y＝パワー×駆動効率÷対地速度（N）と x＝対気速度の二乗を求めて線形回帰し、CdA＝2×傾き÷空気密度、切片を等価な一定抵抗（転がり抵抗など、N）とします。回帰の方法は {0} を参考にしています。'],
    sep: ['這個估算和本頁的 3D 示意 CdA 完全分開：不會覆蓋、校正或套用到 3D 的任何數值，也不會用在調整建議。下面的接受門檻都是本 App 自訂的經驗值，不是研究或標準規定的界線；本 App 也沒有驗證這個結果。',
      'This estimate is kept separate from the illustrative 3D CdA on this page: it never overrides, corrects or feeds any 3D number, nor any fit recommendation. The acceptance thresholds below are this app\'s own heuristics, not limits set by the study or by any standard, and the app has not validated the result.',
      'この推定は、このページの 3D による参考 CdA とは完全に別のものです。3D 側の数値を上書き・補正したり、調整の提案に使ったりすることはありません。下記の合格基準はすべて本アプリ独自の目安で、研究や規格が定めた値ではありません。本アプリは結果を検証していません。'],
    scope: ['目前客戶：{0}・騎乘項目：{1}。儲存的結果只屬於這位客戶的這個項目。', 'Active client: {0} · discipline: {1}. A saved result belongs to this client and discipline only.', '現在のクライアント：{0}・種目：{1}。保存した結果はこのクライアントのこの種目だけに属します。'],
    noscope: ['工作台目前沒有可用的客戶或騎乘項目：可以估算，但無法儲存。請先回工作台建立或開啟客戶。', 'The workbench has no active client or discipline: you can estimate, but nothing can be saved. Create or open a client in the workbench first.', 'ワークベンチに有効なクライアントまたは種目がありません。推定はできますが保存はできません。先にワークベンチでクライアントを作成するか開いてください。'],
    unnamed: ['未命名客戶', 'Unnamed client', '名前のないクライアント'],
    'd.race': ['公路・競賽', 'Road · race', 'ロード・レース'],
    'd.endu': ['公路・耐力／休閒', 'Road · endurance / leisure', 'ロード・エンデュランス／レジャー'],
    'd.tt': ['計時車 TT（UCI）', 'Time trial (UCI)', 'タイムトライアル（UCI）'],
    'd.tri': ['鐵人三項', 'Triathlon', 'トライアスロン'],
    'd.mtb': ['登山車／礫石', 'MTB / gravel', 'MTB／グラベル'],
    confL: ['測試條件（每一項都確認後才能估算）', 'Test conditions (confirm every item before estimating)', 'テスト条件（すべて確認してから推定できます）'],
    c0: ['每一段都在同一段沒有坡度的平路或場地上實際騎乘，不是訓練台或滾筒。', 'Every segment was ridden on the same level stretch of road or track (no gradient) — not on a trainer or rollers.', 'すべての区間を、同じ勾配のない平坦な道路またはトラックで実際に走行した（トレーナーやローラーではない）。'],
    c1: ['每一段都是穩定狀態：速度固定，速度與功率只取穩定部分的平均；沒有加速、煞車或滑行。', 'Each segment was steady state: constant speed, with speed and power averaged over the steady part only — no accelerating, braking or coasting.', '各区間は定常状態：速度は一定で、速度とパワーは安定した部分だけの平均。加速・ブレーキ・惰行はない。'],
    c2: ['功率來自這台車上已歸零校正的真實功率計，不是推估或虛擬功率。', 'Power comes from a real, zeroed power meter on this bike — not estimated or virtual power.', 'パワーはこの自転車に付けたゼロ校正済みの実際のパワーメーターの値で、推定値や仮想パワーではない。'],
    c3: ['每一段的騎姿、單車、輪組、輪胎與胎壓、服裝和安全帽都相同。', 'Rider position, bike, wheels, tyres and pressure, clothing and helmet were the same in every segment.', 'すべての区間で、乗車姿勢・自転車・ホイール・タイヤと空気圧・ウェア・ヘルメットが同じ。'],
    c4: ['沒有跟車：前方近處沒有其他騎士或車輛，也沒有車輛超越。', 'No drafting: no riders or vehicles close ahead, and none passing.', 'ドラフティングなし：すぐ前に他のライダーや車両がおらず、追い越しもなかった。'],
    c5: ['無風，或風穩定且正對路線方向（逆風／順風）並已逐段填入；沒有側風或陣風。整個測試只用同一個已知的空氣密度。', 'The air was calm, or the wind was steady and directly along the road (head / tail) and is entered per segment; no crosswind or gusts. One known air density applies to the whole test.', '無風、または風が安定して進行方向に沿っており（向かい風／追い風）区間ごとに入力済み。横風や突風はない。テスト全体で既知の空気密度を一つだけ使う。'],
    pm: ['功率計位置', 'Power meter location', 'パワーメーターの位置'],
    pmCrank: ['曲柄／踏板／大盤（套用傳動效率）', 'Crank / pedal / spider (drivetrain efficiency applied)', 'クランク／ペダル／スパイダー（駆動効率を適用）'],
    pmHub: ['後花鼓（已在傳動系統之後，不再修正）', 'Rear hub (measured after the drivetrain; no correction)', 'リアハブ（駆動系の後で計測・補正なし）'],
    eff: ['傳動效率（%，假設值；只用於曲柄端功率計）', 'Drivetrain efficiency (%, an assumption; crank-side meters only)', '駆動効率（%、仮定値。クランク側のメーターのみ）'],
    rho: ['測試當時的空氣密度 ρ（kg/m³）', 'Air density ρ during the test (kg/m³)', 'テスト時の空気密度 ρ（kg/m³）'],
    rhoH: ['空氣密度沒有預設值，也不會自動帶入 3D 頁面的數值：請依測試當時量到的氣溫、氣壓與濕度算出後自行輸入（參考：海平面、15 °C 的乾空氣約 1.225）。整個測試只用這一個數值。',
      'Air density has no default and is not taken from the 3D section: work it out from the temperature, pressure and humidity measured at the test and enter it yourself (for reference, dry air at sea level and 15 °C is about 1.225). This single value is used for the whole test.',
      '空気密度に既定値はなく、3D 側の値も引き継ぎません。テスト時に測った気温・気圧・湿度から求めて入力してください（参考：海面・15 °C の乾燥空気で約 1.225）。テスト全体でこの一つの値を使います。'],
    date: ['測試日期', 'Test date', 'テスト日'],
    setup: ['設定／姿勢備註（會隨結果儲存，最多 80 字）', 'Setup / position note (saved with the result, max. 80 characters)', 'セットアップ／姿勢のメモ（結果と一緒に保存、80 文字まで）'],
    rows: ['路段資料（每行一段）', 'Segments (one per line)', '区間データ（1 行に 1 区間）'],
    rowsH: ['格式：地面速度 km/h, 功率 W, 風速 m/s（選填）。風速只填沿路線方向的穩定風，逆風為正、順風為負，沒填視為 0。可用逗號、分號、Tab 或空白分隔；小數點請用「.」，不要標題列。只要有一行無法解讀或超出範圍，整份資料都不會計算（不會自動略過任何一行）。這些輸入不會自動儲存。',
      'Format: ground speed km/h, power W, wind m/s (optional). Wind is only the steady component along the road: headwind positive, tailwind negative; blank means 0. Separate with commas, semicolons, tabs or spaces; use "." for decimals and no header line. If any line cannot be read or is out of range, nothing is calculated (no line is ever skipped silently). These inputs are never saved automatically.',
      '形式：対地速度 km/h, パワー W, 風速 m/s（任意）。風速は進行方向に沿った安定した成分だけを入力します（向かい風が正、追い風が負、空欄は 0）。区切りはカンマ・セミコロン・タブ・空白。小数点は「.」を使い、見出し行は入れないでください。読み取れない行や範囲外の行が一つでもあると全体を計算しません（行を黙って無視することはありません）。これらの入力は自動保存されません。'],
    run: ['估算', 'Estimate', '推定する'],
    demo: ['載入合成示範資料', 'Load synthetic demo data', '合成デモデータを読み込む'],
    demoClr: ['清除示範資料', 'Clear demo data', 'デモデータを消去'],
    reset: ['清空輸入', 'Clear inputs', '入力を消去'],
    demoBan: ['<b>合成示範，不是量測。</b>這些數字是用公式產生的假資料（設定 CdA 0.32 m²、固定阻力 6 N，再加少量雜訊），不屬於任何騎士。示範資料不能儲存；按「清除示範資料」後才能輸入並儲存自己的資料。',
      '<b>Synthetic demo — not a measurement.</b> These numbers are made up from the formula (CdA set to 0.32 m², constant resistance 6 N, plus a little noise) and belong to no rider. Demo data cannot be saved; press "Clear demo data" before entering and saving your own.',
      '<b>合成デモであり、測定値ではありません。</b>これらの数値は式から作った架空のデータ（CdA 0.32 m²、一定抵抗 6 N に少しノイズを加えたもの）で、どのライダーのものでもありません。デモデータは保存できません。「デモデータを消去」を押してから自分のデータを入力・保存してください。'],
    demoTag: ['合成示範，不是量測', 'synthetic demo, not a measurement', '合成デモ・測定値ではありません'],
    fix: ['請先修正以下項目（尚未計算）：', 'Fix the following first (nothing was calculated):', '先に次の点を直してください（計算していません）：'],
    rej: ['未通過檢查：這次結果不能儲存，也不應使用。', 'Rejected: this result cannot be saved and should not be used.', '不合格：この結果は保存できず、使用すべきではありません。'],
    heur: ['所有門檻都是本 App 自訂的經驗值。', 'All thresholds are this app\'s own heuristics.', 'すべての基準は本アプリ独自の目安です。'],
    'e.confirm': ['請先確認每一項測試條件。', 'Confirm every test condition first.', 'すべてのテスト条件を確認してください。'],
    'e.pm': ['請選擇功率計位置。', 'Choose the power meter location.', 'パワーメーターの位置を選んでください。'],
    'e.rho': ['請輸入 {0}–{1} kg/m³ 之間的空氣密度。', 'Enter an air density between {0} and {1} kg/m³.', '空気密度を {0}–{1} kg/m³ の範囲で入力してください。'],
    'e.eff': ['傳動效率必須在 {0}–{1}% 之間。', 'Drivetrain efficiency must be between {0} and {1}%.', '駆動効率は {0}–{1}% の範囲にしてください。'],
    'e.empty': ['請貼上路段資料。', 'Paste the segment data.', '区間データを貼り付けてください。'],
    'e.rows': ['下列各行有問題，整份資料都沒有計算：', 'These lines have problems, so none of the data was calculated:', '次の行に問題があるため、全体を計算していません：'],
    line: ['第 {0} 行：', 'Line {0}: ', '{0} 行目：'],
    'r.cols': ['需要 2 或 3 個欄位（速度, 功率, 選填的風速）', 'needs 2 or 3 fields (speed, power, optional wind)', '2 つまたは 3 つの項目が必要です（速度, パワー, 任意の風速）'],
    'r.num': ['含有不是一般數字的內容', 'contains something that is not a plain number', '通常の数値ではない内容があります'],
    'r.speed': ['速度需在 {0}–{1} km/h 之間', 'speed must be {0}–{1} km/h', '速度は {0}–{1} km/h にしてください'],
    'r.power': ['功率需在 {0}–{1} W 之間', 'power must be {0}–{1} W', 'パワーは {0}–{1} W にしてください'],
    'r.wind': ['風速需在 ±{0} m/s 以內', 'wind must be within ±{0} m/s', '風速は ±{0} m/s 以内にしてください'],
    'r.air': ['順風不小於騎行速度；相對空氣速度必須大於 0', 'the tailwind is not below the ground speed; relative air speed must be above 0', '追い風が対地速度以上です。対気速度は 0 より大きい必要があります'],
    'r.many': ['最多 {0} 段', 'at most {0} segments', '最大 {0} 区間までです'],
    'e.few': ['至少需要 {0} 段有效資料（目前 {1} 段）。', 'At least {0} valid segments are needed (now {1}).', '有効な区間が {0} 以上必要です（現在 {1}）。'],
    'e.distinct': ['至少需要 {0} 個明顯不同的相對空氣速度（彼此相差至少 {1} m/s；目前 {2} 個）。', 'At least {0} clearly different relative air speeds are needed (at least {1} m/s apart; now {2}).', '明確に異なる対気速度が {0} 以上必要です（互いに {1} m/s 以上の差。現在 {2}）。'],
    'e.spread': ['相對空氣速度的範圍太小：最高與最低至少要相差 {0} m/s（目前 {1} m/s）。', 'The relative air speeds are too close together: highest and lowest must differ by at least {0} m/s (now {1} m/s).', '対気速度の範囲が狭すぎます。最大と最小の差が {0} m/s 以上必要です（現在 {1} m/s）。'],
    'e.slope': ['迴歸斜率不是正值：阻力沒有隨空氣速度增加，資料不符合模型。', 'The regression slope is not positive: resistance does not rise with air speed, so the data do not fit the model.', '回帰の傾きが正ではありません。抵抗が対気速度とともに増えておらず、データがモデルに合いません。'],
    'e.cda': ['擬合出的 CdA（{0} m²）超出可接受範圍 {1}–{2} m²。', 'The fitted CdA ({0} m²) is outside the accepted range {1}–{2} m².', '当てはめた CdA（{0} m²）が許容範囲 {1}–{2} m² の外です。'],
    'e.icptNeg': ['截距（固定阻力 {0} N）不是正值，不符合物理。', 'The intercept (constant resistance {0} N) is not positive, which is not physical.', '切片（一定抵抗 {0} N）が正ではなく、物理的にあり得ません。'],
    'e.icpt': ['截距（固定阻力 {0} N）超出可接受範圍 {1}–{2} N。', 'The intercept (constant resistance {0} N) is outside the accepted range {1}–{2} N.', '切片（一定抵抗 {0} N）が許容範囲 {1}–{2} N の外です。'],
    'e.r2': ['R² {0} 低於門檻 {1}。', 'R² {0} is below the threshold {1}.', 'R² {0} が基準 {1} を下回っています。'],
    'e.rmse': ['RMSE {0} N 超過平均阻力的 {1}%（{2} N）。', 'RMSE {0} N is above {1}% of the mean force ({2} N).', 'RMSE {0} N が平均抵抗の {1}%（{2} N）を超えています。'],
    'e.wide': ['CdA 的不確定範圍（±{0} m²）超過估計值的 {1}%。', 'The CdA uncertainty (±{0} m²) is more than {1}% of the estimate.', 'CdA の不確かさ（±{0} m²）が推定値の {1}% を超えています。'],
    resH: ['估算結果', 'Estimate', '推定結果'],
    cda: ['估算 CdA', 'Estimated CdA', '推定 CdA'],
    f0: ['等效固定阻力', 'Effective constant resistance', '等価な一定抵抗'],
    qual: ['擬合品質', 'Fit quality', '当てはめの質'],
    segs: ['{0} 段', '{0} segments', '{0} 区間'],
    ci: ['± 是只由迴歸殘差推得的約 95% 範圍，不包含功率計、空氣密度、坡度或風速的系統誤差。', 'The ± is an approximate 95% range from the regression residuals only; it does not include systematic error in the power meter, air density, gradient or wind.', '± は回帰の残差だけから求めたおよそ 95% の範囲で、パワーメーター・空気密度・勾配・風の系統誤差は含みません。'],
    diag: ['各段診斷', 'Per-segment diagnostics', '区間ごとの診断'],
    hN: ['行', 'Line', '行'], hV: ['地面速度 km/h', 'Ground km/h', '対地 km/h'], hWd: ['風 m/s', 'Wind m/s', '風 m/s'], hA: ['空氣速度 m/s', 'Air speed m/s', '対気速度 m/s'],
    hP: ['功率 W', 'Power W', 'パワー W'], hY: ['阻力 N', 'Force N', '抵抗 N'], hF: ['擬合 N', 'Fitted N', '当てはめ N'], hR: ['殘差 N', 'Residual N', '残差 N'],
    flag: ['⚠ 表示殘差超過擬合值的 {0}%。阻力＝功率×效率÷地面速度。', '⚠ marks a residual above {0}% of the fitted value. Force = power × efficiency ÷ ground speed.', '⚠ は残差が当てはめ値の {0}% を超えることを示します。抵抗＝パワー×効率÷対地速度。'],
    scnH: ['情境：克服空氣阻力的功率', 'Scenario: power to overcome air resistance', 'シナリオ：空気抵抗に必要なパワー'],
    scnV: ['地面速度（km/h）', 'Ground speed (km/h)', '対地速度（km/h）'],
    scnW: ['沿路線方向的風（m/s，逆風為正、順風為負）', 'Wind along the road (m/s, headwind +, tailwind −)', '進行方向の風（m/s、向かい風 +、追い風 −）'],
    scnOut: ['{0}以 CdA {1} m² 與測試當時的空氣密度 {2} kg/m³ 計算，克服空氣阻力大約需要 <b>{3} W</b>（依 ± 範圍約 {4}–{5} W）。這是輪上的功率，不含滾動阻力、坡度與傳動損失，也沒有套用到本頁的 3D 數值。',
      '{0}With CdA {1} m² and the test air density {2} kg/m³, overcoming air resistance takes about <b>{3} W</b> (about {4}–{5} W across the ± range). This is power at the wheel, excluding rolling resistance, gradient and drivetrain loss, and it is not applied to the 3D numbers on this page.',
      '{0}CdA {1} m² とテスト時の空気密度 {2} kg/m³ で計算すると、空気抵抗に必要なパワーはおよそ <b>{3} W</b>（± の範囲でおよそ {4}–{5} W）です。これはホイールでのパワーで、転がり抵抗・勾配・駆動損失を含まず、このページの 3D の数値にも適用されません。'],
    scnCur: ['根據目前的估算：', 'From the current estimate: ', '現在の推定から：'],
    scnSaved: ['根據已儲存的結果（{0}）：', 'From the saved result ({0}): ', '保存済みの結果（{0}）から：'],
    scnDemo: ['根據合成示範（不是量測）：', 'From the synthetic demo (not a measurement): ', '合成デモ（測定値ではありません）から：'],
    scnBad: ['請輸入 {0}–{1} km/h 的速度與 ±{2} m/s 以內的風速。', 'Enter a speed of {0}–{1} km/h and a wind within ±{2} m/s.', '速度は {0}–{1} km/h、風速は ±{2} m/s 以内で入力してください。'],
    scnTail: ['順風不小於騎行速度時沒有迎面的氣流，這個模型不適用。', 'With a tailwind at or above the ground speed there is no oncoming air; the model does not apply.', '追い風が対地速度以上のときは向かってくる気流がなく、このモデルは使えません。'],
    save: ['儲存這次結果', 'Save this result', 'この結果を保存'],
    clr: ['清除已儲存的結果', 'Clear the saved result', '保存済みの結果を消去'],
    's.saved': ['已儲存到這位客戶的這個騎乘項目。只儲存結果摘要，不包含逐段輸入。', 'Saved for this client and discipline. Only the result summary is stored, not the pasted segments.', 'このクライアントのこの種目に保存しました。保存するのは結果の要約だけで、貼り付けた区間データは含みません。'],
    's.cleared': ['已清除這位客戶這個騎乘項目的實測結果。', 'The field result of this client and discipline was cleared.', 'このクライアントのこの種目の実走結果を消去しました。'],
    's.noscope': ['沒有可用的客戶或騎乘項目，沒有儲存。', 'No active client or discipline; nothing was saved.', '有効なクライアントまたは種目がないため、保存していません。'],
    's.stale': ['工作台目前的客戶或騎乘項目已經和這個頁面載入時不同，沒有變更任何資料。請重新整理頁面。', 'The active client or discipline in the workbench is no longer the one this page was loaded with; nothing was changed. Reload the page.', 'ワークベンチの現在のクライアントまたは種目が、このページを読み込んだ時と異なります。何も変更していません。ページを再読み込みしてください。'],
    's.invalid': ['結果沒有通過驗證，沒有儲存。', 'The result did not pass validation; nothing was saved.', '結果が検証に通らなかったため、保存していません。'],
    's.storage': ['瀏覽器無法寫入儲存空間，沒有儲存。', 'The browser could not write to storage; nothing was saved.', 'ブラウザが保存領域に書き込めなかったため、保存していません。'],
    's.demo': ['合成示範資料不能儲存。請先清除示範資料。', 'Synthetic demo data cannot be saved. Clear the demo first.', '合成デモデータは保存できません。先にデモを消去してください。'],
    's.none': ['目前沒有通過檢查的估算可以儲存。請先按「估算」。', 'There is no accepted estimate to save. Press "Estimate" first.', '保存できる合格した推定がありません。先に「推定する」を押してください。'],
    's.date': ['請輸入有效的測試日期。', 'Enter a valid test date.', '有効なテスト日を入力してください。'],
    's.changed': ['輸入已變更，先前的結果已移除。請重新估算。', 'The inputs changed, so the previous result was removed. Estimate again.', '入力が変更されたため、前の結果を取り消しました。もう一度推定してください。'],
    savedH: ['這位客戶這個項目已儲存的結果', 'Saved result for this client and discipline', 'このクライアント・種目の保存済み結果'],
    none: ['這位客戶的這個騎乘項目還沒有已儲存的實測結果。', 'No field result is saved for this client and discipline yet.', 'このクライアントのこの種目には、まだ保存済みの実走結果がありません。'],
    hItem: ['項目', 'Item', '項目'], hVal: ['內容', 'Value', '内容'],
    rDate: ['測試日期／儲存日期', 'Test date / saved on', 'テスト日／保存日'],
    rSetup: ['設定／姿勢', 'Setup / position', 'セットアップ／姿勢'],
    rPm: ['功率計', 'Power meter', 'パワーメーター'],
    rCrank: ['曲柄端，假設傳動效率 {0}%', 'crank side, assumed drivetrain efficiency {0}%', 'クランク側、駆動効率 {0}% を仮定'],
    rHub: ['後花鼓，未做傳動修正', 'rear hub, no drivetrain correction', 'リアハブ、駆動系の補正なし'],
    rRho: ['空氣密度（使用者輸入）', 'Air density (entered by the user)', '空気密度（ユーザー入力）'],
    rRange: ['速度範圍', 'Speed range', '速度の範囲'],
    rRangeV: ['地面 {0}–{1} km/h；相對空氣速度 {2}–{3} m/s', 'ground {0}–{1} km/h; relative air speed {2}–{3} m/s', '対地 {0}–{1} km/h、対気速度 {2}–{3} m/s'],
    rWind: ['風', 'Wind', '風'],
    rWind0: ['未輸入（視為無風）', 'none entered (treated as calm)', '入力なし（無風として扱う）'],
    rWind1: ['逐段輸入，{0} 至 {1} m/s（逆風為正）', 'entered per segment, {0} to {1} m/s (headwind positive)', '区間ごとに入力、{0} ～ {1} m/s（向かい風が正）'],
    rNote: ['依 {0} 的迴歸方法，以定速路段的功率與速度估算。操作者在測試頁面確認了：平路、穩定速度、真實功率計、相同姿勢與裝備、無跟車、無側風或陣風、單一空氣密度。接受門檻是本 App 自訂的經驗值，本 App 沒有驗證這個結果；它和 3D 示意 CdA 分開，不取代也不校正後者，也不用於調整建議。',
      'Estimated from the power and speed of steady segments with the regression approach of {0}. The operator confirmed on the test page: level ground, steady speed, real power meter, same position and equipment, no drafting, no crosswind or gusts, one air density. The acceptance thresholds are this app\'s own heuristics and the app has not validated the result; it is separate from the illustrative 3D CdA, neither replaces nor corrects it, and is not used for fit recommendations.',
      '{0} の回帰の方法で、定速区間のパワーと速度から推定しました。操作者はテストページで次を確認しています：平坦、一定速度、実際のパワーメーター、同じ姿勢と機材、ドラフティングなし、横風・突風なし、単一の空気密度。合格基準は本アプリ独自の目安で、本アプリは結果を検証していません。3D による参考 CdA とは別のもので、それを置き換えたり補正したりせず、調整の提案にも使いません。'],
  };
  const LI = { zh: 0, en: 1, ja: 2 };
  function tx(lang, key) {
    const e = T[key];
    if (!e) return key;
    let s = e[own(LI, lang) ? LI[lang] : 0];
    for (let i = 2; i < arguments.length; i++) s = s.split('{' + (i - 2) + '}').join(String(arguments[i]));
    return s;
  }
  const link = () => '<a href="' + URL + '" target="_blank" rel="noopener noreferrer">Lim et al. 2011, Med Sci Sports Exerc 43(5):853–860 (PMID 20881880)</a>';
  function pickLang(l) {
    if (own(LI, l)) return l;
    let v = '';
    try { v = new URLSearchParams(root.location.search).get('lang') || ''; } catch (e) {}
    if (!v) try { v = root.localStorage.getItem('bf.lang') || ''; } catch (e) {}
    if (!v) try { const n = String(root.navigator.language || 'zh').toLowerCase(); v = n.startsWith('zh') ? 'zh' : n.startsWith('ja') ? 'ja' : 'en'; } catch (e) {}
    return own(LI, v) ? v : 'zh';
  }

  /* ---------- parsing: every non-blank line is a row or an error, never dropped ---------- */
  const NUM = /^[+-]?(?:\d+\.?\d*|\.\d+)$/;
  function parse(text) {
    const rows = [], errors = [], L = LIMITS;
    String(text == null ? '' : text).split(/\r\n|\r|\n/).forEach((raw, i) => {
      const s = raw.trim(), line = i + 1;
      if (!s) return;                                                    // blank lines only
      const p = (/[,;\t]/.test(s) ? s.split(/[,;\t]/) : s.split(/\s+/)).map(x => x.trim());
      if (p.length < 2 || p.length > 3) return void errors.push({ line, code: 'cols' });
      if (p.length === 3 && p[2] === '') p[2] = '0';                     // "35,200," — the optional wind left empty
      if (!p.every(x => NUM.test(x))) return void errors.push({ line, code: 'num' });
      const kmh = Number(p[0]), w = Number(p[1]), wind = p.length === 3 ? Number(p[2]) : 0;
      if (!inR(kmh, L.KMH)) return void errors.push({ line, code: 'speed', a: L.KMH });
      if (!inR(w, L.W)) return void errors.push({ line, code: 'power', a: L.W });
      if (!(Math.abs(wind) <= L.WIND)) return void errors.push({ line, code: 'wind', a: [L.WIND] });
      const vg = kmh / 3.6, va = vg + wind;
      if (!(va > 0)) return void errors.push({ line, code: 'air' });
      rows.push({ line, kmh, w, wind, vg, va });
    });
    if (rows.length + errors.length > L.MAX_N) errors.push({ line: 0, code: 'many', a: [L.MAX_N] });
    return { rows, errors };
  }

  /* ---------- regression ---------- */
  const TQ = [12.706, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262, 2.228, 2.201, 2.179, 2.16, 2.145, 2.131, 2.12, 2.11, 2.101, 2.093, 2.086,
    2.08, 2.074, 2.069, 2.064, 2.06, 2.056, 2.052, 2.048, 2.045, 2.042];
  const tq = df => df < 1 ? NaN : df <= 30 ? TQ[df - 1] : df <= 60 ? 2.042 : 2;     // two-sided 95% Student t; 31–60 df use the 30 df value (slightly wide)
  function fit(rows, rho, eff) {
    const n = rows.length;
    const pts = rows.map(r => { const vg = r.kmh / 3.6, va = vg + r.wind; return { line: r.line, kmh: r.kmh, w: r.w, wind: r.wind, vg, va, x: va * va, y: r.w * eff / vg }; });
    let mx = 0, my = 0;
    for (const p of pts) { mx += p.x; my += p.y; }
    mx /= n; my /= n;
    let sxx = 0, sxy = 0, sst = 0, sse = 0;
    for (const p of pts) { sxx += (p.x - mx) * (p.x - mx); sxy += (p.x - mx) * (p.y - my); sst += (p.y - my) * (p.y - my); }
    const slope = sxy / sxx, icpt = my - slope * mx;
    for (const p of pts) { p.fit = icpt + slope * p.x; p.res = p.y - p.fit; p.flag = Math.abs(p.res) > LIMITS.RES_FLAG * Math.abs(p.fit); sse += p.res * p.res; }
    const s = n > 2 ? Math.sqrt(sse / (n - 2)) : NaN, t = tq(n - 2);
    return {
      n, slope, icpt, cda: 2 * slope / rho, cdaCi: 2 * t * (s / Math.sqrt(sxx)) / rho, f0: icpt, f0Ci: t * s * Math.sqrt(1 / n + mx * mx / sxx),
      r2: sst > 0 ? 1 - sse / sst : NaN, rmse: Math.sqrt(sse / n), meanY: my, rows: pts,
    };
  }

  /* ---------- synthetic demo: generated from the model, never measured ---------- */
  const DEMO = (function () {
    const cda = 0.32, f0 = 6, rho = 1.2, eff = 0.975, seg = [[25, 0], [30, 0], [35, 0.5], [40, -0.5], [45, 0], [30, 1], [40, 0]], nz = [2, -3, 3, -2, 4, -3, 1];
    const rows = seg.map((s, i) => { const vg = s[0] / 3.6, va = vg + s[1]; return { kmh: s[0], w: Math.round((0.5 * rho * cda * va * va + f0) * vg / eff) + nz[i], wind: s[1] }; });
    return { cda, f0, rho, eff, pm: 'crank', rows, text: rows.map(r => r.kmh + ', ' + r.w + ', ' + r.wind).join('\n') };
  })();
  const isDemoRows = rows => rows.length === DEMO.rows.length && rows.every((r, i) => r.kmh === DEMO.rows[i].kmh && r.w === DEMO.rows[i].w && r.wind === DEMO.rows[i].wind);

  /* ---------- full analysis: {ok, stage:'input'|'design'|'fit', demo, errors:[{code,a,lines}], rows, fit, input, nAir, spread} ---------- */
  function analyze(inp) {
    inp = inp || {};
    const L = LIMITS, errors = [], text = typeof inp.text === 'string' ? inp.text : '', p = parse(text);
    const demo = inp.demo === true || (!p.errors.length && isDemoRows(p.rows));     // the demo rows stay a demo however they arrive
    const pm = inp.pm === 'hub' || inp.pm === 'crank' ? inp.pm : null, rho = inp.rho, eff = pm === 'hub' ? 1 : inp.eff;
    if (!demo && !(Array.isArray(inp.confirm) && inp.confirm.length === NCONF && inp.confirm.every(x => x === true))) errors.push({ code: 'confirm' });
    if (!pm) errors.push({ code: 'pm' });
    if (!inR(rho, L.RHO)) errors.push({ code: 'rho', a: L.RHO });
    if (pm === 'crank' && !inR(eff, L.EFF)) errors.push({ code: 'eff', a: [Math.round(L.EFF[0] * 100), Math.round(L.EFF[1] * 100)] });
    if (!text.trim()) errors.push({ code: 'empty' });
    else if (p.errors.length) errors.push({ code: 'rows', lines: p.errors });
    if (errors.length) return { ok: false, stage: 'input', demo, errors };

    const rows = p.rows, n = rows.length, airs = rows.map(r => r.va).sort((a, b) => a - b);
    let nAir = n ? 1 : 0;
    for (let i = 1; i < n; i++) if (airs[i] - airs[i - 1] >= L.AIR_GAP) nAir++;
    const spread = n ? airs[n - 1] - airs[0] : 0;
    if (n < L.MIN_N) errors.push({ code: 'few', a: [L.MIN_N, n] });
    if (nAir < L.MIN_AIR) errors.push({ code: 'distinct', a: [L.MIN_AIR, L.AIR_GAP, nAir] });
    if (!(spread >= L.SPREAD)) errors.push({ code: 'spread', a: [L.SPREAD, fx(spread, 1)] });
    if (errors.length) return { ok: false, stage: 'design', demo, errors, rows, nAir, spread };

    const f = fit(rows, rho, eff);
    if (!(f.slope > 0)) errors.push({ code: 'slope' });
    else if (!inR(f.cda, L.CDA)) errors.push({ code: 'cda', a: [fx(f.cda, 2), L.CDA[0], L.CDA[1]] });
    if (!(f.f0 > 0)) errors.push({ code: 'icptNeg', a: [fin(f.f0) ? sg(f.f0, 1) : '–'] });
    else if (!inR(f.f0, L.F0)) errors.push({ code: 'icpt', a: [fx(f.f0, 1), L.F0[0], L.F0[1]] });
    if (!(f.r2 >= L.R2)) errors.push({ code: 'r2', a: [r2Txt(f.r2), L.R2] });
    if (!(f.rmse <= L.RMSE_REL * f.meanY)) errors.push({ code: 'rmse', a: [rmseTxt(f.rmse), Math.round(L.RMSE_REL * 100), fin(f.meanY) ? fx(L.RMSE_REL * f.meanY, 1) : '–'] });
    if (f.slope > 0 && !(f.cdaCi <= L.CI_REL * f.cda)) errors.push({ code: 'wide', a: [fin(f.cdaCi) ? ciUp(f.cdaCi, 2) : '–', Math.round(L.CI_REL * 100)] });
    return { ok: errors.length === 0, stage: 'fit', demo, errors, rows: f.rows, fit: f, input: { rho, pm, eff }, nAir, spread };
  }

  /* ---------- scenario: aerodynamic power at the wheel for a ground speed and direct wind, from one estimate ---------- */
  function scenario(est, kmh, wind) {
    if (!est || !fin(est.cda) || !fin(est.rho)) return null;
    if (!inR(kmh, LIMITS.KMH) || !fin(wind) || Math.abs(wind) > LIMITS.WIND) return { code: 'bad' };
    const vg = kmh / 3.6, va = vg + wind, ci = fin(est.cdaCi) ? est.cdaCi : 0;
    if (!(va > 0)) return { code: 'tail' };
    const w = c => 0.5 * est.rho * c * va * va * vg;
    return { air: va, w: w(est.cda), lo: w(Math.max(0, est.cda - ci)), hi: w(est.cda + ci) };
  }

  /* ---------- stored record: a summary only, never the rows ---------- */
  function record(r, meta, c, savedAt) {
    if (!r || r.ok !== true || r.demo || r.stage !== 'fit' || !r.fit || !c || !c.cid || !c.disc) return null;
    meta = meta || {};
    const f = r.fit, col = k => r.rows.map(x => x[k]), mn = a => Math.min.apply(null, a), mxv = a => Math.max.apply(null, a);
    return {
      v: V, m: METHOD, clientId: c.cid, disc: c.disc, savedAt: savedAt || today(), testDate: meta.testDate,
      setup: String(meta.setup == null ? '' : meta.setup).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, SETUP_MAX),
      pm: r.input.pm, eff: rd(r.input.eff, 4), rho: rd(r.input.rho, 4), n: r.rows.length, nAir: r.nAir,
      cda: rd(f.cda, 3), cdaCi: rd(f.cdaCi, 3), f0: rd(f.f0, 1), f0Ci: rd(f.f0Ci, 1), r2: rd(f.r2, 4), rmse: rd(f.rmse, 2),
      vMin: rd(mn(col('kmh')), 1), vMax: rd(mxv(col('kmh')), 1), aMin: rd(mn(col('va')), 1), aMax: rd(mxv(col('va')), 1),
      windMin: rd(mn(col('wind')), 1), windMax: rd(mxv(col('wind')), 1), confirmed: true,
    };
  }
  // strict: the record must belong to exactly this client and discipline and every number must be inside the acceptance limits
  function valid(r, cid, disc) {
    try {
      const L = LIMITS;
      if (!r || typeof r !== 'object' || Array.isArray(r)) return false;
      if (r.v !== V || r.m !== METHOD || r.confirmed !== true || 'demo' in r) return false;
      if (typeof cid !== 'string' || !cid || r.clientId !== cid || DISCS.indexOf(disc) < 0 || r.disc !== disc) return false;
      if (!isDate(r.savedAt) || !isDate(r.testDate)) return false;
      if (typeof r.setup !== 'string' || r.setup.length > SETUP_MAX) return false;
      if (r.pm === 'hub' ? r.eff !== 1 : !(r.pm === 'crank' && inR(r.eff, L.EFF))) return false;
      if (!inR(r.rho, L.RHO)) return false;
      if (!Number.isInteger(r.n) || r.n < L.MIN_N || r.n > L.MAX_N || !Number.isInteger(r.nAir) || r.nAir < L.MIN_AIR || r.nAir > r.n) return false;
      if (!inR(r.cda, L.CDA) || !fin(r.cdaCi) || r.cdaCi < 0 || r.cdaCi > L.CI_REL * r.cda + 0.002) return false;
      if (!inR(r.f0, L.F0) || !fin(r.f0Ci) || r.f0Ci < 0) return false;
      if (!inR(r.r2, [L.R2, 1]) || !fin(r.rmse) || r.rmse < 0) return false;
      if (!inR(r.vMin, L.KMH) || !inR(r.vMax, L.KMH) || r.vMin > r.vMax) return false;
      if (!fin(r.aMin) || !fin(r.aMax) || r.aMin < 0 || r.aMax - r.aMin < L.SPREAD - 0.11) return false;
      if (!fin(r.windMin) || !fin(r.windMax) || r.windMin > r.windMax || r.windMin < -L.WIND || r.windMax > L.WIND) return false;
      return true;
    } catch (e) { return false; }
  }

  /* ---------- scoped storage ---------- */
  const safeLS = () => { try { return root.localStorage || null; } catch (e) { return null; } };
  const lsGet = (st, k) => { try { return JSON.parse(st.getItem(k)); } catch (e) { return null; } };
  // the active client and discipline as the workbench last saved them; no defaults
  function ctx(st) {
    const s = st ? lsGet(st, 'bf.state') : null;
    if (!s || typeof s !== 'object') return null;
    return {
      cid: typeof s.clientId === 'string' && s.clientId ? s.clientId : null, disc: DISCS.indexOf(s.disc) >= 0 ? s.disc : null,
      name: s.rider && typeof s.rider.name === 'string' ? s.rider.name : '',
    };
  }
  const sameCtx = (a, b) => !!(a && b && a.cid && a.disc && a.cid === b.cid && a.disc === b.disc);
  function box(st, cid) {                                // the valid records of one client, by discipline
    const b = lsGet(st, KEY + cid), d = {};
    if (b && typeof b === 'object' && b.v === V && b.d && typeof b.d === 'object') for (const k of DISCS) if (own(b.d, k) && valid(b.d[k], cid, k)) d[k] = b.d[k];
    return d;
  }
  function load(cid, disc, st) {
    if (st === undefined) st = safeLS();
    if (!st || typeof cid !== 'string' || !cid || DISCS.indexOf(disc) < 0) return null;
    const d = box(st, cid);
    return own(d, disc) ? d[disc] : null;
  }
  function guard(c, st) {                                // '' when the captured scope is still the workbench's active one
    if (!st || !c || !c.cid || !c.disc) return 'noscope';
    return sameCtx(c, ctx(st)) ? '' : 'stale';
  }
  function save(rec, c, st) {
    if (st === undefined) st = safeLS();
    const g = guard(c, st);
    if (g) return { ok: false, code: g };
    if (!valid(rec, c.cid, c.disc)) return { ok: false, code: 'invalid' };
    const clean = {};
    for (const k of FIELDS) clean[k] = rec[k];
    try {
      const d = box(st, c.cid);
      d[c.disc] = clean;
      st.setItem(KEY + c.cid, JSON.stringify({ v: V, d }));
    } catch (e) { return { ok: false, code: 'storage' }; }
    return load(c.cid, c.disc, st) ? { ok: true } : { ok: false, code: 'storage' };
  }
  function clear(c, st) {
    if (st === undefined) st = safeLS();
    const g = guard(c, st);
    if (g) return { ok: false, code: g };
    try {
      const d = box(st, c.cid);
      delete d[c.disc];
      if (Object.keys(d).length) st.setItem(KEY + c.cid, JSON.stringify({ v: V, d })); else st.removeItem(KEY + c.cid);
    } catch (e) { return { ok: false, code: 'storage' }; }
    return { ok: true };
  }

  /* ---------- rendering shared by the aero page and the Fit report ---------- */
  function recTable(r, lang, cls) {
    const t = function () { return tx.apply(null, [lang].concat([].slice.call(arguments))); };
    const rows = [
      [t('cda'), '<b>' + fx(r.cda, 2) + ' m²</b> ± ' + ciUp(r.cdaCi, 2)],
      [t('f0'), fx(r.f0, 1) + ' N ± ' + ciUp(r.f0Ci, 1)],
      [t('qual'), 'R² ' + r2Txt(r.r2) + ' · RMSE ' + rmseTxt(r.rmse) + ' N · ' + t('segs', r.n)],
      [t('rDate'), esc(r.testDate) + ' / ' + esc(r.savedAt)],
    ];
    if (r.setup) rows.push([t('rSetup'), esc(r.setup)]);
    rows.push([t('rPm'), r.pm === 'hub' ? t('rHub') : t('rCrank', fx(r.eff * 100, 1))]);
    rows.push([t('rRho'), fx(r.rho, 3) + ' kg/m³']);
    rows.push([t('rRange'), t('rRangeV', fx(r.vMin, 1), fx(r.vMax, 1), fx(r.aMin, 1), fx(r.aMax, 1))]);
    rows.push([t('rWind'), r.windMin === 0 && r.windMax === 0 ? t('rWind0') : t('rWind1', sg(r.windMin, 1), sg(r.windMax, 1))]);
    return '<table' + (cls ? ' class="' + cls + '"' : '') + '><thead><tr><th scope="col">' + t('hItem') + '</th><th scope="col">' + t('hVal') + '</th></tr></thead><tbody>' +
      rows.map(x => '<tr><td>' + x[0] + '</td><td>' + x[1] + '</td></tr>').join('') + '</tbody></table>' +
      '<p class="note">' + t('rNote', link()) + ' ' + t('ci') + '</p>';
  }
  // Fit report section for exactly this client and discipline; '' when nothing valid is stored. Never throws.
  function reportHtml(cid, disc, lang, st) {
    try {
      const r = load(cid, disc, st);
      if (!r) return '';
      const L = own(LI, lang) ? lang : 'zh';
      return '<h3>' + tx(L, 'title') + '</h3>' + recTable(r, L, 'stack');
    } catch (e) { return ''; }
  }
  function errHtml(r, lang) {
    const li = r.errors.map(e => {
      if (e.code !== 'rows') return '<li>' + tx.apply(null, [lang, 'e.' + e.code].concat(e.a || [])) + '</li>';
      return '<li>' + tx(lang, 'e.rows') + '<ul>' + e.lines.map(x => '<li>' + (x.line ? tx(lang, 'line', x.line) : '') + tx.apply(null, [lang, 'r.' + x.code].concat(x.a || [])) + '</li>').join('') + '</ul></li>';
    }).join('');
    return '<p><b>' + tx(lang, r.stage === 'input' ? 'fix' : 'rej') + '</b></p><ul>' + li + '</ul>' + (r.stage === 'input' ? '' : '<p class="note">' + tx(lang, 'heur') + '</p>');
  }
  function diagHtml(r, lang) {
    const t = function () { return tx.apply(null, [lang].concat([].slice.call(arguments))); };
    return '<div class="ff-scroll" role="region" tabindex="0" aria-label="' + t('diag') + '"><table><caption>' + t('diag') + '</caption><thead><tr>' +
      ['hN', 'hV', 'hWd', 'hA', 'hP', 'hY', 'hF', 'hR'].map(k => '<th scope="col">' + t(k) + '</th>').join('') + '</tr></thead><tbody>' +
      r.rows.map(p => '<tr><td>' + p.line + '</td><td>' + fx(p.kmh, 1) + '</td><td>' + sg(p.wind, 1) + '</td><td>' + fx(p.va, 2) + '</td><td>' + fx(p.w, 0) + '</td><td>' + fx(p.y, 1) + '</td><td>' +
        fx(p.fit, 1) + '</td><td>' + sg(p.res, 1) + (p.flag ? ' ⚠' : '') + '</td></tr>').join('') + '</tbody></table></div>' +
      '<p class="note">R² ' + r2Txt(r.fit.r2) + ' · RMSE ' + rmseTxt(r.fit.rmse) + ' N · ' + t('segs', r.rows.length) + '. ' + t('flag', Math.round(LIMITS.RES_FLAG * 100)) + '</p>';
  }

  /* ---------- aero page card ---------- */
  const CSS = '.ff a{color:var(--ok)}.ff .ff-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:8px 12px;margin:10px 0}' +
    '.ff .ff-lab{display:flex;flex-direction:column;gap:2px;font-size:14px;color:var(--mut)}.ff .ff-lab input,.ff .ff-lab select{width:100%;color:var(--ink)}.ff .ff-wide{grid-column:1/-1}' +
    '.ff textarea{display:block;width:100%;min-height:170px;font:16px/1.45 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:var(--ink);background:var(--card);border:1px solid var(--line);border-radius:10px;padding:8px 10px;resize:vertical}' +
    '.ff fieldset{border:1px solid var(--line);border-radius:10px;padding:6px 12px;margin:10px 0}.ff legend{font-weight:700;padding:0 6px}' +
    '.ff .ff-ck{display:flex;gap:10px;align-items:flex-start;padding:8px 0;min-height:44px;font-size:15px;cursor:pointer}.ff .ff-ck input{min-height:0;width:22px;height:22px;flex:none;margin:1px 0 0;padding:0;accent-color:var(--red)}' +
    '.ff .ff-err{border-left:3px solid var(--red);background:var(--soft);border-radius:0 10px 10px 0;padding:8px 10px;margin:8px 0}.ff .ff-err p{margin:0 0 4px}.ff .ff-err ul{margin:4px 0;padding-left:20px}' +
    '.ff .ff-big{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:8px;margin:6px 0 10px}.ff .ff-big div{background:var(--soft);border-radius:12px;padding:8px 10px}' +
    '.ff .ff-big span{display:block;font-size:13px;color:var(--mut)}.ff .ff-big b{font-size:24px;line-height:1.15}.ff .ff-big small{font-size:13px;color:var(--mut)}' +
    '.ff .ff-scroll{overflow-x:auto}.ff caption{text-align:left;font-weight:700;padding:6px 0}.ff [readonly],.ff select:disabled,.ff input:disabled{opacity:.7}';

  function init(el, opts) {
    opts = opts || {};
    const doc = opts.document || (root && root.document);
    if (!el || !doc) return null;
    const st = opts.storage === undefined ? safeLS() : opts.storage, L = pickLang(opts.lang);
    const t = function () { return tx.apply(null, [L].concat([].slice.call(arguments))); };
    const C = ctx(st), scoped = !!(C && C.cid && C.disc);                 // captured once; never re-read to pick a different target
    let cur = null, demo = false, stale = false, saved = scoped ? load(C.cid, C.disc, st) : null;

    const ck = []; for (let i = 0; i < NCONF; i++) ck.push('<label class="ff-ck"><input type="checkbox" data-ff-in data-ff-ck> <span>' + t('c' + i) + '</span></label>');
    el.classList.add('ff');
    el.innerHTML = '<style>' + CSS + '</style><h2 id="ffH">' + t('title') + '</h2>' +
      '<p class="note">' + t('intro', link()) + '</p><p class="note assume">' + t('sep') + '</p>' +
      '<p class="src">' + (scoped ? t('scope', esc(C.name || t('unnamed')), t('d.' + C.disc)) : t('noscope')) + '</p>' +
      '<fieldset><legend>' + t('confL') + '</legend>' + ck.join('') + '</fieldset>' +
      '<div class="ff-grid">' +
      '<label class="ff-lab"><span>' + t('pm') + '</span><select id="ffPm" data-ff-in><option value="crank">' + t('pmCrank') + '</option><option value="hub">' + t('pmHub') + '</option></select></label>' +
      '<label class="ff-lab"><span>' + t('eff') + '</span><input id="ffEff" data-ff-in type="number" inputmode="decimal" min="90" max="100" step="0.1" value="97.5"></label>' +
      '<label class="ff-lab"><span>' + t('rho') + '</span><input id="ffRho" data-ff-in type="number" inputmode="decimal" min="' + LIMITS.RHO[0] + '" max="' + LIMITS.RHO[1] + '" step="0.001" aria-describedby="ffRhoH"></label>' +
      '<label class="ff-lab"><span>' + t('date') + '</span><input id="ffDate" type="date"></label>' +
      '<label class="ff-lab ff-wide"><span>' + t('setup') + '</span><input id="ffSetup" type="text" maxlength="' + SETUP_MAX + '" autocomplete="off"></label>' +
      '</div><p class="note" id="ffRhoH">' + t('rhoH') + '</p>' +
      '<label class="ff-lab" for="ffRows"><span>' + t('rows') + '</span></label>' +
      '<textarea id="ffRows" data-ff-in rows="8" spellcheck="false" autocapitalize="off" autocomplete="off" aria-describedby="ffRowsH" placeholder="30, 150&#10;35, 215, 0.5&#10;40, 300, -0.5"></textarea>' +
      '<p class="note" id="ffRowsH">' + t('rowsH') + '</p>' +
      '<div class="row"><button type="button" id="ffRun" class="pri">' + t('run') + '</button><button type="button" id="ffDemo">' + t('demo') + '</button>' +
      '<button type="button" id="ffDemoClr" hidden>' + t('demoClr') + '</button><button type="button" id="ffReset">' + t('reset') + '</button></div>' +
      '<p class="note assume" id="ffBan" hidden>' + t('demoBan') + '</p>' +
      '<div class="ff-err" id="ffMsg" role="alert" tabindex="-1" hidden></div><div id="ffOut"></div>' +
      '<div id="ffScn" hidden><h3>' + t('scnH') + '</h3><div class="ff-grid">' +
      '<label class="ff-lab"><span>' + t('scnV') + '</span><input id="ffSv" type="number" inputmode="decimal" min="' + LIMITS.KMH[0] + '" max="' + LIMITS.KMH[1] + '" step="1" value="40"></label>' +
      '<label class="ff-lab"><span>' + t('scnW') + '</span><input id="ffSw" type="number" min="-' + LIMITS.WIND + '" max="' + LIMITS.WIND + '" step="0.1" value="0"></label>' +
      '</div><p id="ffSo" role="status"></p></div>' +
      '<div class="row"><button type="button" id="ffSave">' + t('save') + '</button><button type="button" id="ffClr">' + t('clr') + '</button></div>' +
      '<p class="note" id="ffSt" role="status"></p><div id="ffSaved"></div>';
    const q = s => el.querySelector(s), num = e => (String(e.value).trim() === '' ? NaN : Number(e.value));
    const E = { pm: q('#ffPm'), eff: q('#ffEff'), rho: q('#ffRho'), date: q('#ffDate'), setup: q('#ffSetup'), rows: q('#ffRows'), msg: q('#ffMsg'), out: q('#ffOut'), scn: q('#ffScn'),
      sv: q('#ffSv'), sw: q('#ffSw'), so: q('#ffSo'), save: q('#ffSave'), clr: q('#ffClr'), st: q('#ffSt'), saved: q('#ffSaved'), ban: q('#ffBan'), demo: q('#ffDemo'), demoClr: q('#ffDemoClr') };
    const cks = [].slice.call(el.querySelectorAll('[data-ff-ck]'));
    E.date.value = today();
    const status = k => { E.st.textContent = k ? t(k) : ''; };

    function buttons() {
      if (scoped && !stale && guard(C, st)) stale = true;
      E.save.disabled = !scoped || stale || demo;
      E.clr.disabled = !scoped || stale || !saved;
      if (stale) status('s.stale');
    }
    function showSaved() {
      E.saved.innerHTML = !scoped ? '' : saved ? '<h3>' + t('savedH') + '</h3>' + recTable(saved, L, '') : '<p class="note">' + t('none') + '</p>';
    }
    function showScn() {
      const est = cur && cur.ok ? { cda: cur.fit.cda, cdaCi: cur.fit.cdaCi, rho: cur.input.rho, src: cur.demo ? t('scnDemo') : t('scnCur') }
        : saved ? { cda: saved.cda, cdaCi: saved.cdaCi, rho: saved.rho, src: t('scnSaved', esc(saved.testDate)) } : null;
      E.scn.hidden = !est;
      if (!est) return;
      const s = scenario(est, num(E.sv), num(E.sw));
      E.so.innerHTML = !s ? '' : s.code === 'bad' ? t('scnBad', LIMITS.KMH[0], LIMITS.KMH[1], LIMITS.WIND) : s.code === 'tail' ? t('scnTail')
        : t('scnOut', est.src, fx(est.cda, 2), fx(est.rho, 3), Math.round(s.w), Math.round(s.lo), Math.round(s.hi));
    }
    function wipe() { cur = null; E.out.innerHTML = ''; E.msg.innerHTML = ''; E.msg.hidden = true; }
    function run() {
      wipe(); status('');
      const r = analyze(demo ? { text: DEMO.text, rho: DEMO.rho, pm: DEMO.pm, eff: DEMO.eff, demo: true }
        : { text: E.rows.value, rho: num(E.rho), pm: E.pm.value, eff: num(E.eff) / 100, confirm: cks.map(c => c.checked) });
      let h = '';
      if (!r.ok) { E.msg.innerHTML = errHtml(r, L); E.msg.hidden = false; }
      else {
        cur = r;
        const f = r.fit;
        h += '<h3>' + t('resH') + (r.demo ? '（' + t('demoTag') + '）' : '') + '</h3><div class="ff-big">' +
          '<div><span>' + t('cda') + '</span><b>' + fx(f.cda, 2) + '</b> <small>m² ± ' + ciUp(f.cdaCi, 2) + '</small></div>' +
          '<div><span>' + t('f0') + '</span><b>' + fx(f.f0, 1) + '</b> <small>N ± ' + ciUp(f.f0Ci, 1) + '</small></div>' +
          '<div><span>' + t('qual') + '</span><b>R² ' + r2Txt(f.r2) + '</b> <small>RMSE ' + rmseTxt(f.rmse) + ' N · ' + t('segs', r.rows.length) + '</small></div></div>' +
          '<p class="note">' + t('ci') + ' ' + t('heur') + '</p>';
      }
      if (r.stage === 'fit') h += diagHtml(r, L);
      E.out.innerHTML = h;
      showScn(); buttons();
      if (!r.ok && E.msg.focus) E.msg.focus();
    }
    function lock(on) {
      demo = on;
      E.rows.readOnly = on; E.rho.readOnly = on; E.eff.readOnly = on; E.pm.disabled = on;
      cks.forEach(c => { c.disabled = on; });
      E.ban.hidden = !on; E.demoClr.hidden = !on; E.demo.hidden = on;
    }
    function empty(all) {
      E.rows.value = ''; E.rho.value = ''; E.pm.value = 'crank'; E.eff.value = '97.5'; E.eff.disabled = false;
      if (all) { cks.forEach(c => { c.checked = false; }); E.setup.value = ''; E.date.value = today(); }
      wipe(); status(''); showScn(); buttons();
    }

    q('#ffRun').addEventListener('click', run);
    E.demo.addEventListener('click', () => { lock(true); E.rows.value = DEMO.text; E.rho.value = String(DEMO.rho); E.pm.value = DEMO.pm; E.eff.value = '97.5'; E.eff.disabled = false; run(); });
    E.demoClr.addEventListener('click', () => { lock(false); empty(false); E.rows.focus(); });
    q('#ffReset').addEventListener('click', () => { if (demo) lock(false); empty(true); });
    const changed = e => {
      const x = e.target;
      if (!x || !x.hasAttribute || demo) return;
      if (x === E.pm) E.eff.disabled = E.pm.value === 'hub';
      if (x === E.sv || x === E.sw) return void showScn();
      if (!x.hasAttribute('data-ff-in')) return;
      if (cur || !E.msg.hidden) { wipe(); status('s.changed'); showScn(); buttons(); }
    };
    el.addEventListener('input', changed); el.addEventListener('change', changed);
    // the scenario inputs stay live during the demo too
    [E.sv, E.sw].forEach(x => x.addEventListener('input', () => { if (demo) showScn(); }));
    E.save.addEventListener('click', () => {
      if (demo || (cur && cur.demo)) return status('s.demo');
      if (!cur || !cur.ok) return status('s.none');
      if (!isDate(E.date.value)) { status('s.date'); return E.date.focus(); }
      const rec = record(cur, { testDate: E.date.value, setup: E.setup.value }, C, today()), r = rec ? save(rec, C, st) : { ok: false, code: scoped ? 'invalid' : 'noscope' };
      if (r.ok) { saved = load(C.cid, C.disc, st); showSaved(); showScn(); }
      if (r.code === 'stale') stale = true;
      status(r.ok ? 's.saved' : 's.' + r.code); buttons();
    });
    E.clr.addEventListener('click', () => {
      const r = clear(C, st);
      if (r.ok) { saved = null; showSaved(); showScn(); }
      if (r.code === 'stale') stale = true;
      status(r.ok ? 's.cleared' : 's.' + r.code); buttons();
    });
    // another tab switched the client or discipline, or changed this client's stored result
    if (root && root.addEventListener) root.addEventListener('storage', e => {
      if (!scoped || (e && e.key && e.key !== 'bf.state' && e.key !== KEY + C.cid)) return;
      if (!guard(C, st)) { saved = load(C.cid, C.disc, st); showSaved(); showScn(); }
      buttons();
    });
    showSaved(); showScn(); buttons();
    return { lang: L, scope: scoped ? { cid: C.cid, disc: C.disc } : null, run, get result() { return cur; }, get demo() { return demo; } };
  }

  const api = { V, METHOD, KEY, URL, DISCS, LIMITS, FIELDS, DEMO, T, tx, parse, fit, analyze, scenario, record, valid, ctx, load, save, clear, reportHtml, init };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.FitField = api;
})(typeof window !== 'undefined' ? window : typeof globalThis !== 'undefined' ? globalThis : this);
