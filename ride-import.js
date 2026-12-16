/* BikeFit v1.60 — ride file import for the field CdA estimator. Plain script: window.RideImport in the browser, CommonJS in Node.
   No dependencies. Own zh / en / ja dictionary and scoped CSS (.ri).

   Flow: a local .fit / .csv file (max 20 MiB) → RideParser.parse(name, arrayBuffer) (ride-parser.js, owned elsewhere) → rows
   {t,v,p,c,hr,h,g} (elapsed s, km/h, W, rpm, bpm, m, %; missing = null) → columns (missing = NaN, never 0) → grade from the file,
   else from smoothed altitude over distance → non-overlapping steady windows → merged segments → chart + table → the selected
   segments are written into the estimator's #ffRows (input event) with its condition checkboxes cleared. Nothing is estimated,
   confirmed or saved here, nothing is uploaded, and no ride data is ever written to any storage (FitField.ctx only reads bf.state).

   Steady windows (every number in TH is an app heuristic, not from a study or standard): candidate TH.WIN-second windows, checked
   every TH.STEP s, time-weighted (sample-and-hold: each sample counts until the next). First failing check rejects:
   gap (dt > TH.GAP or missing speed) · stop (any speed < field minimum) · power (any missing or mean < field minimum) · range
   (mean outside the field limits) · accel (|weighted LS speed trend × duration| > TH.DV_KMH) · slope (|mean grade| > TH.G_MEAN or
   any |grade| > TH.G_LOCAL) · pvar (power CV > TH.P_CV) · vvar (speed CV > TH.V_CV). An accepted window jumps the start to its end
   (no overlap). Windows with any unknown grade are kept as gKnown:false and need an explicit level confirmation to transfer.
   Accepted windows ≤ TH.MERGE_GAP s apart and within TH.MERGE_KMH / TH.MERGE_P / TH.MERGE_G of the running segment are merged,
   so one sustained effort becomes one row (no pseudoreplication). */
(function (root) {
  'use strict';
  const V = '1.60', MAX_BYTES = 20 * 1024 * 1024;
  const HEADER = 'time_s,speed_kmh,power_w,cadence_rpm,heart_rate_bpm,altitude_m,grade_pct';
  const TH = {
    WIN: 30, STEP: 5, GAP: 5,                       // window s, candidate step s, max sample interval s
    DV_KMH: 1,                                      // max speed trend across a window, km/h
    G_MEAN: 0.5, G_LOCAL: 2,                        // max |mean grade| and |any grade|, %
    P_CV: 0.2, V_CV: 0.03,                          // max time-weighted coefficient of variation
    MERGE_GAP: 15, MERGE_KMH: 1, MERGE_P: 0.05, MERGE_G: 0.5,
    G_HALF: 50, G_SPAN: 40, G_PTS: 64,              // altitude grade: ±m around each sample, min span m (one-sided ok), max points per fit
  };
  const DEF = { KMH: [10, 90], W: [30, 2000], WIND: 8, MAX_N: 200 };   // = FitField.LIMITS (checked by the tests)
  const lim = () => { const L = root && root.FitField && root.FitField.LIMITS; return L ? { KMH: L.KMH, W: L.W, WIND: L.WIND, MAX_N: L.MAX_N } : DEF; };
  const REASONS = ['gap', 'stop', 'power', 'range', 'accel', 'slope', 'pvar', 'vvar'];
  const ERRS = ['type', 'size', 'empty', 'format', 'crc', 'headers', 'time', 'row', 'read', 'noparser', 'unknown'];
  const TRACKS = [{ k: 'p', u: 'W', d: 0, col: '#e1262d' }, { k: 'v', u: 'km/h', d: 1, col: '#1d7fd1' }, { k: 'g', u: '%', d: 1, col: '#c27a00' },
    { k: 'c', u: 'rpm', d: 0, col: '#2a9d5c' }, { k: 'hr', u: 'bpm', d: 0, col: '#a33ca0' }];
  const NUM = /^[+-]?(?:\d+\.?\d*|\.\d+)$/;
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const ok = x => x === x;                                             // not NaN
  const inR = (v, r) => typeof v === 'number' && v >= r[0] && v <= r[1];
  const fail = (code, line) => { const e = new Error(code); e.code = code; if (line) e.line = line; return e; };
  const fmtT = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = s % 60, p = n => String(n).padStart(2, '0'); return (h ? h + ':' + p(m) : m) + ':' + p(x); };

  /* ---------- dictionary: key → [zh, en, ja]; {n} placeholders; trusted HTML only where noted ---------- */
  const T = {
    title: ['匯入騎乘紀錄（.fit／.csv）', 'Import a ride file (.fit / .csv)', 'ライドファイルの読み込み（.fit／.csv）'],
    intro: ['在瀏覽器裡讀取騎乘紀錄，畫出功率、速度、坡度、踏頻與心率，並自動找出可用在下方「實測 CdA 估算」的穩定路段。檔案只在這台裝置上處理，不會上傳，也不會儲存。',
      'Reads a ride file in this browser, charts power, speed, grade, cadence and heart rate, and finds steady segments for the field CdA estimate below. The file is processed on this device only: nothing is uploaded or stored.',
      'ライドファイルをこのブラウザ内で読み込み、パワー・速度・勾配・ケイデンス・心拍をグラフにして、下の「実走 CdA 推定」に使える定常区間を自動で探します。ファイルはこの端末内だけで処理し、アップロードも保存もしません。'],
    pick: ['選擇檔案', 'Choose file', 'ファイルを選択'],
    drop: ['或把檔案拖放到這裡（.fit／.csv，最大 20 MiB）', 'or drop a file here (.fit / .csv, max. 20 MiB)', 'またはここにドロップ（.fit／.csv、最大 20 MiB）'],
    nofile: ['尚未選擇檔案', 'No file chosen', 'ファイル未選択'],
    clear: ['清除', 'Clear', '消去'],
    fmtH: ['檔案格式說明', 'File formats', 'ファイル形式について'],
    fmt: ['CSV：純文字、逗號分隔，第一行是標題列，小數點用「.」，每一行一筆取樣。欄位名稱：time_s（從開始起算的經過秒數，必須遞增）、speed_kmh、power_w、cadence_rpm、heart_rate_bpm、altitude_m、grade_pct。缺少的數值請留空（圖上顯示為中斷，不會當成 0）。找穩定路段需要速度與功率；沒有 grade_pct 時會用 altitude_m 計算坡度。FIT：碼表或訓練 App 匯出的活動檔。最大 20 MiB，檔案不會離開這台裝置。',
      'CSV: plain text, comma-separated, the first line is the header, "." as decimal point, one row per sample. Column names: time_s (elapsed seconds from the start, increasing), speed_kmh, power_w, cadence_rpm, heart_rate_bpm, altitude_m, grade_pct. Leave a cell empty when a value is missing (it is shown as a gap, never as 0). Speed and power are needed to find steady segments; without grade_pct the grade is computed from altitude_m. FIT: the activity file from a bike computer or training app. Max. 20 MiB; the file never leaves this device.',
      'CSV：カンマ区切りのテキストで、1 行目が見出し行、小数点は「.」、1 行に 1 サンプル。列名：time_s（開始からの経過秒、増加していること）、speed_kmh、power_w、cadence_rpm、heart_rate_bpm、altitude_m、grade_pct。欠けている値は空欄にしてください（グラフでは途切れとして表示し、0 としては扱いません）。定常区間を探すには速度とパワーが必要です。grade_pct がない場合は altitude_m から勾配を計算します。FIT：サイクルコンピューターやトレーニングアプリから書き出したアクティビティファイル。最大 20 MiB。ファイルはこの端末から出ません。'],
    ex: ['下載範例 CSV（只有標題列）', 'Download example CSV (header row only)', 'サンプル CSV をダウンロード（見出し行のみ）'],
    reading: ['讀取中…', 'Reading…', '読み込み中…'],
    loaded: ['{0}：{1} 筆取樣，時間長度 {2}。', '{0}: {1} samples over {2}.', '{0}：{1} サンプル、時間 {2}。'],
    'g.direct': ['坡度取自檔案。', 'Grade from the file.', '勾配はファイルの値です。'],
    'g.alt': ['坡度由平滑後的海拔對距離計算（前後各 {0} m）。', 'Grade computed from smoothed altitude over distance (±{0} m).', '勾配は平滑化した標高と距離から計算しています（前後 {0} m）。'],
    'g.mixed': ['坡度優先取自檔案，缺少時由海拔計算。', 'Grade from the file where present, otherwise computed from altitude.', '勾配はファイルの値を優先し、ない部分は標高から計算しています。'],
    'g.none': ['沒有坡度也沒有海拔資料：坡度未知。', 'No grade or altitude data: grade is unknown.', '勾配も標高もないため、勾配は不明です。'],
    noSP: ['這個檔案缺少速度或功率資料，無法找出穩定路段；圖表仍可檢視。', 'This file has no speed or no power data, so no steady segments can be found; the chart is still available.', 'このファイルには速度またはパワーのデータがないため、定常区間を探せません。グラフは確認できます。'],
    'n.p': ['功率', 'Power', 'パワー'], 'n.v': ['速度', 'Speed', '速度'], 'n.g': ['坡度', 'Grade', '勾配'], 'n.c': ['踏頻', 'Cadence', 'ケイデンス'], 'n.hr': ['心率', 'Heart rate', '心拍'],
    gAlt: ['（由海拔計算）', ' (from altitude)', '（標高から計算）'],
    chartA: ['騎乘資料圖：功率、速度、坡度、踏頻與心率共用同一條時間軸，選取的路段以底色標示。可在圖上移動或拖曳，或用下方滑桿檢視各時間點的數值。',
      'Ride chart: power, speed, grade, cadence and heart rate share one time axis; selected segments are shaded. Hover or drag on the chart, or use the slider below, to read the values at any time.',
      'ライドデータのグラフ：パワー・速度・勾配・ケイデンス・心拍が同じ時間軸を共有し、選択した区間は背景色で示します。グラフ上でポインターを動かすかドラッグするか、下のスライダーで各時刻の値を確認できます。'],
    cursor: ['游標時間（方向鍵逐秒移動）', 'Cursor time (arrow keys move 1 s)', 'カーソル時刻（矢印キーで 1 秒ずつ移動）'],
    inSeg: ['路段 {0}', 'segment {0}', '区間 {0}'],
    segH: ['穩定路段', 'Steady segments', '定常区間'],
    ruleH: ['篩選規則與門檻', 'Selection rules and thresholds', '選別のルールと基準'],
    rule: ['以 {0} 秒為一個候選視窗、每 {1} 秒檢查一次，並以時間加權平均（每筆取樣代表到下一筆為止的時間）。視窗遇到第一個不合格的項目就排除：資料中斷超過 {2} 秒或缺少速度；任一時刻速度低於 {3} km/h；缺少任何功率或平均低於 {4} W；平均速度或功率超出估算接受的範圍；整個視窗的速度趨勢變化超過 {5} km/h（加速／煞車）；平均坡度超過 ±{6}%，或任一點超過 ±{7}%（局部爬坡）；功率變異係數超過 {8}%；速度變異係數超過 {9}%。前後相隔不超過 {10} 秒、速度相差不超過 {11} km/h、功率相差不超過 {12}%、坡度相差不超過 {13} 個百分點的通過視窗會合併成一段，讓同一次持續的騎乘只算一次。所有門檻都是本 App 自訂的經驗值。',
      'Candidate {0}-s windows are checked every {1} s and averaged over time (each sample counts for the time until the next one). A window is rejected at the first failing check: a data gap over {2} s or missing speed; any speed below {3} km/h; any missing power or a mean below {4} W; mean speed or power outside the estimator\'s range; a speed trend over {5} km/h across the window (accelerating / braking); mean grade beyond ±{6}% or any point beyond ±{7}% (local climbs); power variation (CV) above {8}%; speed variation above {9}%. Accepted windows no more than {10} s apart that differ by at most {11} km/h, {12}% in power and {13} grade points are merged into one segment, so one sustained effort counts once. All thresholds are this app\'s own heuristics.',
      '{0} 秒の候補ウィンドウを {1} 秒ごとに確認し、時間で重み付けして平均します（各サンプルは次のサンプルまでの時間を代表します）。最初に該当した理由でウィンドウを除外します：{2} 秒を超えるデータの途切れ・速度なし；どこかで速度が {3} km/h 未満；パワーの欠け、または平均が {4} W 未満；平均速度・パワーが推定の受付範囲外；ウィンドウ全体の速度の傾向が {5} km/h を超える（加速・ブレーキ）；平均勾配が ±{6}% を超える、またはどこかで ±{7}% を超える（局所的な上り）；パワーの変動係数が {8}% を超える；速度の変動係数が {9}% を超える。{10} 秒以内に続き、速度差 {11} km/h・パワー差 {12}%・勾配差 {13} ポイント以内の合格ウィンドウは 1 区間にまとめ、同じ持続的な走りを 1 回として数えます。基準はすべて本アプリ独自の目安です。'],
    unkNote: ['沒有坡度資料的視窗仍會保留，但標示為「坡度未知」；必須先確認它們是在平路上騎的才能使用。', 'Windows without grade data are kept but marked "grade unknown"; they can only be used after you confirm they were ridden on level ground.', '勾配データのないウィンドウも残しますが「勾配不明」と表示し、平坦な道で走ったことを確認するまで使えません。'],
    cand: ['共檢查 {0} 個候選視窗：{1} 個通過，合併為 {2} 個路段。', '{0} candidate windows checked: {1} accepted, merged into {2} segments.', '候補ウィンドウ {0} 個を確認：{1} 個が合格し、{2} 区間にまとめました。'],
    rejH: ['排除的候選視窗（彼此重疊，只計第一個不合格的原因）：', 'Rejected candidate windows (overlapping; first failing check only):', '除外した候補ウィンドウ（重なりあり、最初に該当した理由のみ）：'],
    rejI: ['{0}：{1}', '{0}: {1}', '{0}：{1}'],
    'r.gap': ['資料中斷或缺少速度', 'data gap or missing speed', 'データの途切れ・速度なし'], 'r.stop': ['停車或速度過低', 'stopped or too slow', '停止・低速'],
    'r.power': ['缺少功率或功率過低', 'missing or too little power', 'パワーなし・低すぎ'], 'r.range': ['速度或功率超出估算範圍', 'speed or power outside the estimator range', '速度またはパワーが推定の範囲外'],
    'r.accel': ['加速或減速', 'accelerating or braking', '加速・減速'], 'r.slope': ['坡度（含局部爬坡）', 'grade (incl. local climbs)', '勾配（局所的な上りを含む）'],
    'r.pvar': ['功率不穩定', 'unsteady power', 'パワーが不安定'], 'r.vvar': ['速度不穩定', 'unsteady speed', '速度が不安定'],
    none: ['這個檔案沒有符合條件的穩定路段。圖表仍可用來檢視資料。', 'No steady segments qualified in this file. The chart is still available to review the ride.', 'このファイルには条件を満たす定常区間がありません。グラフでデータは確認できます。'],
    cap: ['估算最多接受 {0} 段，已預先勾選前 {0} 段。', 'The estimator accepts at most {0} segments; the first {0} are preselected.', '推定で使えるのは最大 {0} 区間です。最初の {0} 区間を選択済みにしました。'],
    hUse: ['使用', 'Use', '使用'], hStart: ['開始', 'Start', '開始'], hDur: ['長度', 'Duration', '時間'], hP: ['功率 W', 'Power W', 'パワー W'],
    hV: ['速度 km/h', 'Speed km/h', '速度 km/h'], hG: ['坡度 %', 'Grade %', '勾配 %'], hW: ['風 m/s（選填，逆風 +）', 'Wind m/s (optional, head +)', '風 m/s（任意、向かい風 +）'],
    gUnk: ['未知', 'unknown', '不明'],
    merged: ['合併 {0} 個視窗', '{0} windows merged', '{0} 個を統合'],
    useA: ['使用路段 {0}', 'Use segment {0}', '区間 {0} を使用'],
    windA: ['路段 {0} 的風速（m/s，逆風為正、順風為負）', 'Wind for segment {0} (m/s, headwind +, tailwind −)', '区間 {0} の風速（m/s、向かい風が正、追い風が負）'],
    jumpA: ['在圖上顯示路段 {0}（{1}）', 'Show segment {0} on the chart ({1})', '区間 {0}（{1}）をグラフに表示'],
    level: ['我確認標示「坡度未知」的已選路段都是在平路上騎的。', 'I confirm that the selected segments marked "grade unknown" were ridden on level ground.', '「勾配不明」の選択区間はすべて平坦な道で走ったことを確認しました。'],
    sel: ['已選 {0}／{1} 段（最多 {2} 段）', '{0} of {1} selected (max. {2})', '{1} 区間中 {0} 区間を選択（最大 {2}）'],
    go: ['把選取的路段填入下方估算', 'Fill the estimator below with the selected segments', '選択した区間を下の推定に入力'],
    replaceQ: ['下方估算的路段欄位已經有內容。要用選取的 {0} 段取代嗎？原本的內容會被覆蓋。', 'The estimator below already has segment rows. Replace them with the {0} selected segments? The current rows will be overwritten.', '下の推定の区間データ欄にはすでに内容があります。選択した {0} 区間で置き換えますか？元の内容は上書きされます。'],
    replace: ['取代', 'Replace', '置き換える'], cancel: ['取消', 'Cancel', 'キャンセル'],
    done: ['已把 {0} 段填入下方估算的路段欄位，並重設了測試條件的勾選。請逐項確認測試條件、選擇功率計位置並輸入空氣密度，再按「估算」。沒有自動估算或儲存任何資料。',
      '{0} segments were written into the estimator\'s segment box below and its test-condition checkboxes were reset. Confirm each condition, choose the power meter location and enter the air density, then press "Estimate". Nothing was estimated or saved automatically.',
      '{0} 区間を下の推定の区間データ欄に入力し、テスト条件のチェックをリセットしました。テスト条件を一つずつ確認し、パワーメーターの位置と空気密度を入力してから「推定する」を押してください。自動で推定・保存はしていません。'],
    goField: ['前往估算', 'Go to the estimator', '推定へ移動'],
    't.none': ['請至少選擇一段。', 'Select at least one segment.', '少なくとも 1 区間を選んでください。'],
    't.many': ['最多只能選 {0} 段。', 'Select at most {0} segments.', '選べるのは最大 {0} 区間です。'],
    't.wind': ['路段 {0}：風速必須是 ±{1} m/s 以內的數字，且順風要小於騎行速度。', 'Segment {0}: wind must be a number within ±{1} m/s, and a tailwind must be below the riding speed.', '区間 {0}：風速は ±{1} m/s 以内の数値で、追い風は走行速度より小さくしてください。'],
    't.level': ['已選的路段中有坡度未知的路段，請先確認它們是在平路上騎的。', 'Some selected segments have unknown grade; confirm they were ridden on level ground first.', '選択した区間に勾配不明のものがあります。平坦な道で走ったことを先に確認してください。'],
    't.row': ['路段 {0} 的數值超出估算接受的範圍。', 'Segment {0} is outside the range the estimator accepts.', '区間 {0} の値が推定で受け付ける範囲の外です。'],
    't.demo': ['下方估算目前是合成示範模式，沒有填入任何資料。請先按「清除示範資料」。', 'The estimator below is showing the synthetic demo; nothing was filled in. Press "Clear demo data" first.', '下の推定は合成デモ表示中のため、何も入力していません。先に「デモデータを消去」を押してください。'],
    't.stale': ['工作台目前的客戶或騎乘項目已經和這個頁面載入時（或讀取檔案時）不同，沒有填入任何資料。請重新整理頁面後再匯入。', 'The active client or discipline in the workbench differs from when this page (or this file) was loaded; nothing was filled in. Reload the page and import again.', 'ワークベンチの現在のクライアントまたは種目が、このページ（またはファイル）を読み込んだ時と異なるため、何も入力していません。ページを再読み込みしてから読み込み直してください。'],
    't.nofield': ['找不到下方的估算工具，沒有填入任何資料。', 'The estimator below was not found; nothing was filled in.', '下の推定ツールが見つからないため、何も入力していません。'],
    't.cancel': ['已取消，下方欄位沒有變更。', 'Cancelled; the estimator was not changed.', 'キャンセルしました。下の欄は変更していません。'],
    'e.type': ['只能匯入 .fit 或 .csv 檔。', 'Only .fit or .csv files can be imported.', '.fit または .csv ファイルだけを読み込めます。'],
    'e.size': ['檔案超過 20 MiB。', 'The file is larger than 20 MiB.', 'ファイルが 20 MiB を超えています。'],
    'e.empty': ['檔案裡沒有可用的資料。', 'The file has no usable records.', 'ファイルに使えるデータがありません。'],
    'e.format': ['無法把這個檔案讀成 FIT 或 CSV 騎乘紀錄。', 'The file could not be read as a FIT or CSV ride file.', 'このファイルを FIT または CSV のライドファイルとして読み取れませんでした。'],
    'e.crc': ['FIT 檔的完整性檢查（CRC）失敗，檔案可能已損壞或不完整。', 'The FIT file failed its integrity check (CRC); it may be damaged or incomplete.', 'FIT ファイルの整合性チェック（CRC）に失敗しました。ファイルが壊れているか不完全な可能性があります。'],
    'e.headers': ['無法辨識 CSV 的標題列，請使用格式說明中的欄位名稱。', 'The CSV header is not recognised; use the column names from the format help.', 'CSV の見出し行を認識できません。形式の説明にある列名を使ってください。'],
    'e.time': ['時間欄缺少、沒有遞增，或不是經過秒數。', 'The time values are missing, not increasing, or not elapsed seconds.', '時刻の値がない、増加していない、または経過秒ではありません。'],
    'e.row': ['有一行資料無法解讀。', 'A row could not be read.', '読み取れない行があります。'],
    'e.read': ['瀏覽器無法讀取這個檔案。', 'The browser could not read the file.', 'ブラウザがファイルを読み込めませんでした。'],
    'e.noparser': ['騎乘紀錄解析器（ride-parser.js）沒有載入，沒有讀取任何資料。', 'The ride parser (ride-parser.js) is not loaded; nothing was read.', 'ライドファイルの解析器（ride-parser.js）が読み込まれていないため、何も読み取っていません。'],
    'e.unknown': ['無法匯入這個檔案。', 'The file could not be imported.', 'このファイルを読み込めませんでした。'],
    atLine: ['（第 {0} 行）', ' (line {0})', '（{0} 行目）'],
  };
  const LI = { zh: 0, en: 1, ja: 2 };
  function tx(lang, key) {
    const e = T[key];
    if (!e) return key;
    let s = e[own(LI, lang) ? LI[lang] : 0];
    for (let i = 2; i < arguments.length; i++) s = s.split('{' + (i - 2) + '}').join(String(arguments[i]));
    return s;
  }

  /* ---------- file gate ---------- */
  function checkFile(name, size) {
    if (!/\.(fit|csv)$/i.test(String(name || ''))) return 'type';
    if (!(size > 0)) return 'empty';
    return size > MAX_BYTES ? 'size' : '';
  }
  const errCode = e => (e && ERRS.indexOf(e.code) >= 0 ? e.code : 'unknown');

  /* ---------- columns: missing stays NaN; distance only across gap-free intervals; grade from file else altitude ---------- */
  function prepare(rows) {
    if (!Array.isArray(rows) || rows.length < 2) throw fail('empty');
    const n = rows.length, A = () => new Float64Array(n), t = A(), v = A(), p = A(), c = A(), hr = A(), h = A(), g = A();
    const num = x => (typeof x === 'number' && Number.isFinite(x) ? x : NaN), pos = x => { x = num(x); return x >= 0 ? x : NaN; };
    for (let i = 0; i < n; i++) {
      const r = rows[i] || {};
      t[i] = num(r.t);
      if (!(t[i] >= 0) || (i && !(t[i] > t[i - 1]))) throw fail('time');   // row index ≠ file line, so no .line
      v[i] = pos(r.v); p[i] = pos(r.p); c[i] = pos(r.c); hr[i] = pos(r.hr); h[i] = num(r.h); g[i] = num(r.g);
    }
    const dist = A(), seg = new Int32Array(n);
    for (let i = 1; i < n; i++) {
      const dt = t[i] - t[i - 1];
      if (dt <= TH.GAP && ok(v[i - 1])) { dist[i] = dist[i - 1] + v[i - 1] / 3.6 * dt; seg[i] = seg[i - 1]; } else { dist[i] = dist[i - 1]; seg[i] = seg[i - 1] + 1; }
    }
    const ga = altGrade(h, dist, seg), ge = A();
    let nd = 0, na = 0;
    for (let i = 0; i < n; i++) { if (ok(g[i])) { ge[i] = g[i]; nd++; } else if (ok(ga[i])) { ge[i] = ga[i]; na++; } else ge[i] = NaN; }
    const any = a => { for (let i = 0; i < n; i++) if (ok(a[i])) return true; return false; };
    return { n, t, v, p, c, hr, h, g, ga, ge, dist, seg, dur: t[n - 1] - t[0], gSrc: nd && na ? 'mixed' : nd ? 'direct' : na ? 'alt' : 'none', hasV: any(v), hasP: any(p) };
  }
  // least-squares altitude-vs-distance slope over ±G_HALF m of continuous riding (strided to ≤ G_PTS points), in %
  function altGrade(h, dist, seg) {
    const n = h.length, out = new Float64Array(n).fill(NaN);
    let lo = 0, hi = 0;
    for (let i = 0; i < n; i++) {
      while (seg[lo] !== seg[i] || dist[lo] < dist[i] - TH.G_HALF) lo++;
      if (hi < i) hi = i;
      while (hi + 1 < n && seg[hi + 1] === seg[i] && dist[hi + 1] <= dist[i] + TH.G_HALF) hi++;
      if (!ok(h[i])) continue;
      const step = Math.max(1, Math.ceil((hi - lo + 1) / TH.G_PTS));
      let m = 0, sx = 0, sy = 0;
      for (let k = lo; k <= hi; k += step) if (ok(h[k])) { m++; sx += dist[k]; sy += h[k]; }
      if (m < 3) continue;
      const mx = sx / m, my = sy / m;
      let sxx = 0, sxy = 0, x0 = Infinity, x1 = -Infinity;
      for (let k = lo; k <= hi; k += step) if (ok(h[k])) { const dx = dist[k] - mx; sxx += dx * dx; sxy += dx * (h[k] - my); if (dist[k] < x0) x0 = dist[k]; if (dist[k] > x1) x1 = dist[k]; }
      if (x1 - x0 >= TH.G_SPAN && sxx > 0) out[i] = 100 * sxy / sxx;
    }
    return out;
  }

  /* ---------- steady windows ---------- */
  function evalWin(D, i, j) {           // samples i..j-1, ending at t[j]
    const t = D.t, L = lim();
    let W = 0, sv = 0, sp = 0, sc = 0, wc = 0, sh = 0, wh = 0, sg = 0, gMax = 0, gUnk = false, vMin = Infinity, pMiss = false, stw = 0;
    for (let k = i; k < j; k++) {
      const dt = t[k + 1] - t[k], vk = D.v[k], pk = D.p[k], gk = D.ge[k];
      if (dt > TH.GAP || !ok(vk)) return { why: 'gap' };
      if (vk < vMin) vMin = vk;
      if (!ok(pk)) pMiss = true; else sp += pk * dt;
      W += dt; sv += vk * dt; stw += (t[k] + dt / 2) * dt;
      if (ok(D.c[k])) { sc += D.c[k] * dt; wc += dt; }
      if (ok(D.hr[k])) { sh += D.hr[k] * dt; wh += dt; }
      if (ok(gk)) { sg += gk * dt; if (Math.abs(gk) > gMax) gMax = Math.abs(gk); } else gUnk = true;
    }
    if (vMin < L.KMH[0]) return { why: 'stop' };
    const mv = sv / W, mp = sp / W;
    if (pMiss || !(mp >= L.W[0])) return { why: 'power' };
    if (mv > L.KMH[1] || mp > L.W[1]) return { why: 'range' };
    const tm = stw / W;
    let sxx = 0, sxy = 0, vv = 0, pv = 0;
    for (let k = i; k < j; k++) {
      const dt = t[k + 1] - t[k], x = t[k] + dt / 2 - tm, dv = D.v[k] - mv, dp = D.p[k] - mp;
      sxx += dt * x * x; sxy += dt * x * dv; vv += dt * dv * dv; pv += dt * dp * dp;
    }
    if (Math.abs(sxy / sxx) * W > TH.DV_KMH) return { why: 'accel' };
    const g = gUnk ? null : sg / W;
    if (gMax > TH.G_LOCAL || (g !== null && Math.abs(g) > TH.G_MEAN)) return { why: 'slope' };
    if (Math.sqrt(pv / W) > TH.P_CV * mp) return { why: 'pvar' };
    if (Math.sqrt(vv / W) > TH.V_CV * mv) return { why: 'vvar' };
    return { t0: t[i], t1: t[j], i0: i, i1: j, dur: W, v: mv, p: mp, c: wc ? sc / wc : null, cw: wc, hr: wh ? sh / wh : null, hw: wh, g, gMax: gUnk ? null : gMax, gKnown: !gUnk, nWin: 1 };
  }
  function merge(wins) {
    const out = [], wm = (a, wa, b, wb) => (wa + wb ? ((wa ? a * wa : 0) + (wb ? b * wb : 0)) / (wa + wb) : null);
    for (const w of wins) {
      const s = out[out.length - 1];
      if (s && w.t0 - s.t1 <= TH.MERGE_GAP && s.gKnown === w.gKnown && Math.abs(w.v - s.v) <= TH.MERGE_KMH && Math.abs(w.p - s.p) <= TH.MERGE_P * s.p &&
        (!s.gKnown || Math.abs(w.g - s.g) <= TH.MERGE_G)) {
        const W = s.dur + w.dur;
        s.v = (s.v * s.dur + w.v * w.dur) / W; s.p = (s.p * s.dur + w.p * w.dur) / W;
        if (s.gKnown) { s.g = (s.g * s.dur + w.g * w.dur) / W; s.gMax = Math.max(s.gMax, w.gMax); }
        s.c = wm(s.c, s.cw, w.c, w.cw); s.cw += w.cw; s.hr = wm(s.hr, s.hw, w.hr, w.hw); s.hw += w.hw;
        s.dur = W; s.t1 = w.t1; s.i1 = w.i1; s.nWin += w.nWin; s.parts.push([w.t0, w.t1]);
      } else out.push(Object.assign({}, w, { parts: [[w.t0, w.t1]] }));
    }
    return out;
  }
  function extract(D) {
    const n = D.n, t = D.t, rej = {}, wins = [];
    REASONS.forEach(r => { rej[r] = 0; });
    let i = 0, j = 0, nCand = 0;
    if (D.hasV && D.hasP) while (i < n - 1) {
      if (j < i) j = i;
      while (j < n && t[j] < t[i] + TH.WIN) j++;
      if (j >= n) break;
      const r = evalWin(D, i, j);
      nCand++;
      if (!r.why) { wins.push(r); i = j; continue; }
      rej[r.why]++;
      const nx = t[i] + TH.STEP;
      do i++; while (i < n && t[i] < nx);
    }
    return { wins, segs: merge(wins), rej, nCand, nRej: nCand - wins.length };
  }
  function analyze(rows) { const D = prepare(rows); return { D, ex: extract(D) }; }
  const defaultSel = segs => segs.map((s, i) => i < lim().MAX_N);

  /* ---------- rows for #ffRows: "km/h, W[, wind]" — always within the estimator's own parse limits ---------- */
  function buildRows(segs, sel, winds, level) {
    const L = lim(), idx = [];
    (segs || []).forEach((s, i) => { if (sel && sel[i]) idx.push(i); });
    if (!idx.length) return { ok: false, code: 'none' };
    if (idx.length > L.MAX_N) return { ok: false, code: 'many', a: [L.MAX_N] };
    const lines = [];
    for (const i of idx) {
      const s = segs[i], w = String(winds && winds[i] != null ? winds[i] : '').trim(), vs = s.v.toFixed(2), ps = s.p.toFixed(1);
      if (!s.gKnown && level !== true) return { ok: false, code: 'level' };
      if (!inR(+vs, L.KMH) || !inR(+ps, L.W)) return { ok: false, code: 'row', a: [i + 1] };
      let line = vs + ', ' + ps;
      if (w !== '') {
        const x = NUM.test(w) ? Number(w) : NaN;
        if (!(Math.abs(x) <= L.WIND) || !(+vs / 3.6 + x > 0)) return { ok: false, code: 'wind', a: [i + 1, L.WIND] };
        line += ', ' + w;
      }
      lines.push(line);
    }
    return { ok: true, n: lines.length, text: lines.join('\n') };
  }

  /* ---------- scope: never fill a demo estimator, or one whose client / discipline is no longer the workbench's ---------- */
  const scopeKey = c => (c ? (c.cid || '') + '|' + (c.disc || '') : '');
  function scopeCode(ui, now, loadKey) {
    if (!ui || typeof ui !== 'object') return 'nofield';
    if (ui.demo) return 'demo';
    const s = ui.scope;
    if (s ? !(now && now.cid === s.cid && now.disc === s.disc) : !!(now && now.cid && now.disc)) return 'stale';
    if (loadKey !== undefined && loadKey !== scopeKey(now)) return 'stale';
    return '';
  }

  /* ---------- chart helpers: per-column min/max runs, broken at gaps and missing values (never drawn as 0) ---------- */
  function decimate(t, y, t0, t1, cols, gap) {
    const runs = [], span = Math.max(1e-9, t1 - t0);
    let run = null, last = -1, pt = NaN, prev = false;
    for (let i = 0; i < t.length; i++) {
      const v = y[i];
      if (v == null || !ok(v)) { prev = false; continue; }
      const col = Math.min(cols - 1, Math.max(0, Math.floor((t[i] - t0) / span * cols)));
      if (!prev || t[i] - pt > gap) { run = []; runs.push(run); last = -1; }
      if (col !== last) { run.push(col, v, v); last = col; } else { const k = run.length; if (v < run[k - 2]) run[k - 2] = v; if (v > run[k - 1]) run[k - 1] = v; }
      pt = t[i]; prev = true;
    }
    return runs;
  }
  function at(D, x) {                   // sample-and-hold index at time x, -1 inside a gap / outside the ride
    const t = D.t;
    if (!(x >= t[0]) || x > t[D.n - 1]) return -1;
    let lo = 0, hi = D.n - 1;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (t[m] <= x) lo = m; else hi = m - 1; }
    return lo < D.n - 1 && t[lo + 1] - t[lo] > TH.GAP ? -1 : lo;
  }
  function yRange(a, k) {
    const step = Math.max(1, Math.floor(a.length / 5000)), v = [];
    for (let i = 0; i < a.length; i += step) if (ok(a[i])) v.push(a[i]);
    if (!v.length) return null;
    v.sort((x, y) => x - y);
    const q = f => v[Math.floor(f * (v.length - 1))];
    let lo, hi;
    if (k === 'g') { hi = Math.max(3, -q(0.005), q(0.995)); lo = -hi; }
    else if (k === 'hr') { lo = q(0); hi = q(1); }
    else { lo = Math.min(0, q(0)); hi = k === 'p' ? q(0.995) : q(1); }
    if (!(hi > lo)) hi = lo + 1;
    const pad = k === 'g' ? 0 : (hi - lo) * 0.06;
    return [lo < 0 || k === 'hr' ? lo - pad : lo, hi + pad];
  }

  /* ---------- card ---------- */
  const CSS = '.ri .ri-drop{position:relative;display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;border:2px dashed var(--line);border-radius:12px;padding:10px 12px;margin:10px 0}' +
    '.ri .ri-drop.on{border-color:var(--ok);background:var(--soft)}.ri .ri-vh{position:absolute;width:1px;height:1px;opacity:0;overflow:hidden;clip:rect(0 0 0 0)}' +
    '.ri .ri-pick{background:var(--red);border-color:var(--red);color:#fff}.ri .ri-vh:focus-visible+.ri-pick{outline:3px solid var(--ok);outline-offset:2px}' +
    '.ri .ri-name{font-weight:600;overflow-wrap:anywhere;flex:1 1 160px}.ri summary{cursor:pointer;font-weight:600;padding:6px 0}' +
    '.ri .ri-hdr{font:13px/1.4 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;background:var(--soft);border-radius:8px;padding:6px 8px;overflow-x:auto;white-space:pre;margin:6px 0}' +
    '.ri .ri-msg{border-left:3px solid var(--red);background:var(--soft);border-radius:0 10px 10px 0;padding:8px 10px}' +
    '.ri .ri-warn{border-left:3px solid var(--warn);background:var(--soft);border-radius:0 10px 10px 0;padding:8px 10px;margin:8px 0}.ri .ri-warn p{margin:0}' +
    '.ri .ri-chart{position:relative;margin:10px 0 4px;touch-action:pan-y;user-select:none;-webkit-user-select:none}.ri canvas{display:block;width:100%}' +
    '.ri .ri-ov{position:absolute;left:0;top:0;cursor:crosshair}.ri .ri-cur{display:flex;flex-direction:column;gap:2px;font-size:14px;color:var(--mut)}' +
    '.ri .ri-cur input{width:100%;min-height:32px;padding:0;accent-color:var(--red)}.ri .ri-read{font-size:14px;font-variant-numeric:tabular-nums;margin:4px 0 8px;min-height:1.6em}' +
    '.ri .ri-scroll{overflow-x:auto}.ri .ri-tab th,.ri .ri-tab td{white-space:nowrap}.ri .ri-tab tr.on td{background:var(--soft)}.ri .ri-tab small{color:var(--mut)}' +
    '.ri input[type=checkbox]{width:22px;height:22px;min-height:0;padding:0;margin:0;accent-color:var(--red);flex:none}' +
    '.ri .ri-tab input[type=number]{width:88px;min-height:36px;padding:4px 6px;text-align:right}.ri .ri-jump{min-height:36px;padding:4px 10px;font-variant-numeric:tabular-nums}' +
    '.ri .ri-ck{display:flex;gap:10px;align-items:flex-start;padding:8px 0;font-size:15px;cursor:pointer}.ri .ri-unk{color:var(--warn);font-weight:600}' +
    '.ri .ri-rej{margin:4px 0;padding-left:20px;columns:2 220px}.ri .ri-probe{position:absolute;width:0;height:0;overflow:hidden;color:var(--mut);background:var(--ok);border:1px solid var(--line)}' +
    '@media(max-width:600px){.ri .ri-tab{font-size:14px}.ri .ri-tab th,.ri .ri-tab td{padding:6px 5px}}';
  const PADL = 48, PADR = 8, TRH = 64, LBL = 16, TRG = 8, AXH = 22;

  function init(el, lang, fieldUI, opts) {
    opts = opts || {};
    const doc = opts.document || (root && root.document);
    if (!el || !doc) return null;
    const L = own(LI, lang) ? lang : 'zh', t = function () { return tx.apply(null, [L].concat([].slice.call(arguments))); };
    el.classList.add('ri');
    if (!el.hasAttribute('aria-labelledby')) el.setAttribute('aria-labelledby', 'riH');
    const LM = lim(), rule = t('rule', TH.WIN, TH.STEP, TH.GAP, LM.KMH[0], LM.W[0], TH.DV_KMH, TH.G_MEAN, TH.G_LOCAL, TH.P_CV * 100, TH.V_CV * 100, TH.MERGE_GAP, TH.MERGE_KMH, TH.MERGE_P * 100, TH.MERGE_G);
    el.innerHTML = '<style>' + CSS + '</style><i class="ri-probe" aria-hidden="true"></i><h2 id="riH">' + t('title') + '</h2><p class="note">' + t('intro') + '</p>' +
      '<div class="ri-drop" id="riDrop"><input type="file" id="riFile" class="ri-vh" accept=".fit,.csv"><label for="riFile" class="btn ri-pick">' + t('pick') + '</label>' +
      '<span class="ri-name" id="riName">' + t('nofile') + '</span><span class="note">' + t('drop') + '</span><button type="button" id="riClr" disabled>' + t('clear') + '</button></div>' +
      '<details><summary>' + t('fmtH') + '</summary><p class="note">' + t('fmt') + '</p><pre class="ri-hdr" translate="no">' + HEADER + '</pre>' +
      '<button type="button" id="riEx">' + t('ex') + '</button></details>' +
      '<p class="ri-msg" id="riMsg" role="alert" hidden></p><p class="note" id="riSt" role="status"></p>' +
      '<div id="riBody" hidden><div class="ri-chart" id="riWrap"><canvas id="riC" aria-hidden="true"></canvas><canvas id="riO" class="ri-ov" role="img" aria-label="' + t('chartA') + '"></canvas></div>' +
      '<label class="ri-cur"><span>' + t('cursor') + '</span><input type="range" id="riCur" min="0" max="0" step="1" value="0" aria-describedby="riRead"></label><p class="ri-read" id="riRead"></p>' +
      '<h3>' + t('segH') + '</h3><details><summary>' + t('ruleH') + '</summary><p class="note">' + rule + ' ' + t('unkNote') + '</p></details>' +
      '<div id="riRej" class="note"></div><div id="riSegs"></div>' +
      '<label class="ri-ck" id="riLvlL" hidden><input type="checkbox" id="riLvl"> <span>' + t('level') + '</span></label>' +
      '<div class="row"><button type="button" id="riGo" class="pri">' + t('go') + '</button><span class="note" id="riCnt"></span></div>' +
      '<div class="ri-warn" id="riAsk" hidden><p id="riAskT"></p><div class="row"><button type="button" id="riYes">' + t('replace') + '</button><button type="button" id="riNo">' + t('cancel') + '</button></div></div>' +
      '<p class="note" id="riOut" role="status"></p></div>';
    const q = s => el.querySelector(s);
    const E = { file: q('#riFile'), drop: q('#riDrop'), name: q('#riName'), clr: q('#riClr'), ex: q('#riEx'), msg: q('#riMsg'), st: q('#riSt'), body: q('#riBody'), wrap: q('#riWrap'),
      c: q('#riC'), o: q('#riO'), cur: q('#riCur'), read: q('#riRead'), rej: q('#riRej'), segs: q('#riSegs'), lvlL: q('#riLvlL'), lvl: q('#riLvl'), go: q('#riGo'), cnt: q('#riCnt'),
      ask: q('#riAsk'), askT: q('#riAskT'), yes: q('#riYes'), no: q('#riNo'), out: q('#riOut'), probe: q('.ri-probe') };
    let seq = 0, data = null, cache = null, G = null, cursor = 0, raf = 0, lastW = 0;

    const curCtx = () => { try { const F = root.FitField; return F && F.ctx ? F.ctx(root.localStorage) : null; } catch (e) { return null; } };
    const mkEv = n => { try { return new root.Event(n, { bubbles: true }); } catch (e) { const x = doc.createEvent('Event'); x.initEvent(n, true, true); return x; } };
    const say = (node, s, html) => { if (html) node.innerHTML = s; else node.textContent = s; };
    const err = (code, line) => { E.msg.textContent = t('e.' + code) + (line ? t('atLine', line) : ''); E.msg.hidden = false; E.st.textContent = ''; };
    const hideAsk = () => { E.ask.hidden = true; };

    function reset() {
      seq++; data = null; cache = null; G = null;
      E.body.hidden = true; E.msg.hidden = true; E.msg.textContent = ''; E.st.textContent = ''; E.out.textContent = ''; E.segs.innerHTML = ''; E.rej.innerHTML = '';
      E.lvl.checked = false; hideAsk();
    }
    function onFile(f) {
      reset();
      const my = seq;
      E.name.textContent = f ? f.name : t('nofile'); E.clr.disabled = !f;
      if (!f) return;
      const bad = checkFile(f.name, f.size);
      if (bad) return err(bad);
      const P = root.RideParser;
      if (!P || typeof P.parse !== 'function') return err('noparser');
      const key = scopeKey(curCtx());
      E.st.textContent = t('reading');
      const read = typeof f.arrayBuffer === 'function' ? f.arrayBuffer() : new Promise((res, rej) => { const r = new root.FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(fail('read')); r.readAsArrayBuffer(f); });
      read.then(buf => (my === seq ? P.parse(f.name, buf) : null), () => { throw fail('read'); })
        .then(rows => { if (my === seq) show(f.name, analyze(rows), key); })
        .catch(e => { if (my === seq) err(errCode(e), e && e.line); });
    }
    function show(name, r, key) {
      const D = r.D;
      data = { D, ex: r.ex, sel: defaultSel(r.ex.segs), wind: r.ex.segs.map(() => ''), key, tracks: [] };
      TRACKS.forEach(tr => { const rg = yRange(arr(tr.k), tr.k); if (rg) data.tracks.push(Object.assign({ r: rg }, tr)); });
      E.st.textContent = t('loaded', name, D.n, fmtT(D.dur)) + ' ' + t('g.' + D.gSrc, TH.G_HALF);
      E.body.hidden = false;
      E.cur.max = String(Math.ceil(D.dur)); E.cur.value = '0'; cursor = D.t[0];
      renderSegs(); draw();
    }
    const arr = k => (k === 'g' ? data.D.ge : data.D[k]);

    function renderSegs() {
      const ex = data.ex, segs = ex.segs, M = lim().MAX_N;
      say(E.rej, !data.D.hasV || !data.D.hasP ? '<p>' + t('noSP') + '</p>' : '<p>' + t('cand', ex.nCand, ex.wins.length, segs.length) + '</p>' + (ex.nRej ? '<p>' + t('rejH') + '</p><ul class="ri-rej">' +
        REASONS.filter(k => ex.rej[k]).map(k => '<li>' + t('rejI', t('r.' + k), '<b>' + ex.rej[k] + '</b>') + '</li>').join('') + '</ul>' : '') + (segs.length > M ? '<p>' + t('cap', M) + '</p>' : ''), true);
      E.segs.innerHTML = !segs.length ? '<p class="note">' + t('none') + '</p>' : '<div class="ri-scroll" role="region" tabindex="0" aria-label="' + t('segH') + '"><table class="ri-tab"><thead><tr>' +
        ['hUse', '#', 'hStart', 'hDur', 'hP', 'hV', 'hG', 'hW'].map(k => '<th scope="col">' + (k === '#' ? '#' : t(k)) + '</th>').join('') + '</tr></thead><tbody>' +
        segs.map((s, i) => '<tr data-i="' + i + '"><td><input type="checkbox" data-ri-sel="' + i + '" aria-label="' + t('useA', i + 1) + '"></td><td>' + (i + 1) + '</td>' +
          '<td><button type="button" class="ri-jump" data-ri-go="' + i + '" aria-label="' + t('jumpA', i + 1, fmtT(s.t0)) + '">' + fmtT(s.t0) + '</button></td>' +
          '<td>' + fmtT(s.dur) + (s.nWin > 1 ? ' <small>' + t('merged', s.nWin) + '</small>' : '') + '</td><td>' + Math.round(s.p) + '</td><td>' + s.v.toFixed(1) + '</td>' +
          '<td>' + (s.gKnown ? (s.g > 0.05 ? '+' : s.g < -0.05 ? '−' : '') + Math.abs(s.g).toFixed(1) : '<span class="ri-unk">' + t('gUnk') + '</span>') + '</td>' +
          '<td><input type="number" step="0.1" min="-' + lim().WIND + '" max="' + lim().WIND + '" placeholder="0" data-ri-wind="' + i + '" aria-label="' + t('windA', i + 1) + '"></td></tr>').join('') + '</tbody></table></div>';
      [].forEach.call(E.segs.querySelectorAll('[data-ri-sel]'), c => { c.checked = !!data.sel[+c.getAttribute('data-ri-sel')]; });
      E.lvlL.hidden = !segs.some(s => !s.gKnown);
      count();
    }
    function count() {
      const segs = data.ex.segs, n = data.sel.filter(Boolean).length, M = lim().MAX_N;
      E.cnt.textContent = segs.length ? t('sel', n, segs.length, M) : '';
      E.go.disabled = !n || n > M;
      [].forEach.call(E.segs.querySelectorAll('tr[data-i]'), r => r.classList.toggle('on', !!data.sel[+r.getAttribute('data-i')]));
    }

    /* chart */
    function colors() {
      const cs = root.getComputedStyle ? root.getComputedStyle(E.probe) : null, ce = root.getComputedStyle ? root.getComputedStyle(el) : null;
      return { ink: (ce && ce.color) || '#222', mut: (cs && cs.color) || '#777', line: (cs && cs.borderTopColor) || '#ddd', ok: (cs && cs.backgroundColor) || '#1d5fd1', font: (ce && ce.fontFamily) || 'sans-serif' };
    }
    function draw() {
      if (!data) return;
      const w = Math.max(240, E.wrap.clientWidth || 0), h = data.tracks.length * (LBL + TRH + TRG) + AXH, dpr = root.devicePixelRatio || 1, D = data.D, span = Math.max(1, D.dur);
      G = { w, h, pw: w - PADL - PADR, dpr, t0: D.t[0], span, col: colors() }; lastW = E.wrap.clientWidth;
      E.wrap.style.height = h + 'px';
      [E.c, E.o].forEach(cv => { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.height = h + 'px'; });
      const x = E.c.getContext && E.c.getContext('2d');
      if (!x) return;
      const C = G.col, cols = Math.max(1, Math.round(G.pw)), cw = G.pw / cols, X = s => PADL + (s - G.t0) / span * G.pw;
      if (!cache || cache.cols !== cols) cache = { cols, runs: data.tracks.map(tr => decimate(D.t, arr(tr.k), G.t0, G.t0 + span, cols, TH.GAP)) };
      x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, w, h); x.lineJoin = 'round';
      data.tracks.forEach((tr, ti) => {
        const top = ti * (LBL + TRH + TRG) + LBL, bot = top + TRH, lo = tr.r[0], hi = tr.r[1], Y = v => bot - (Math.min(hi, Math.max(lo, v)) - lo) / (hi - lo) * TRH;
        x.fillStyle = C.ink; x.font = '600 12px ' + C.font; x.textBaseline = 'bottom'; x.textAlign = 'left';
        x.fillText(t('n.' + tr.k) + (tr.k === 'g' && D.gSrc === 'alt' ? t('gAlt') : '') + ' (' + tr.u + ')', PADL, top - 2);
        x.fillStyle = C.mut; x.font = '11px ' + C.font; x.textAlign = 'right';
        x.textBaseline = 'top'; x.fillText(hi.toFixed(tr.d ? 1 : 0), PADL - 4, top); x.textBaseline = 'bottom'; x.fillText(lo.toFixed(tr.d ? 1 : 0), PADL - 4, bot);
        x.strokeStyle = C.line; x.lineWidth = 1; x.beginPath(); x.moveTo(PADL, top + 0.5); x.lineTo(PADL + G.pw, top + 0.5); x.moveTo(PADL, bot - 0.5); x.lineTo(PADL + G.pw, bot - 0.5);
        if (lo < 0 && hi > 0) { x.moveTo(PADL, Math.round(Y(0)) + 0.5); x.lineTo(PADL + G.pw, Math.round(Y(0)) + 0.5); }
        x.stroke();
        data.ex.segs.forEach((s, i) => { x.globalAlpha = data.sel[i] ? 0.28 : 0.1; x.fillStyle = data.sel[i] ? C.ok : C.mut; s.parts.forEach(p => x.fillRect(X(p[0]), top, Math.max(1.5, X(p[1]) - X(p[0])), TRH)); });
        x.globalAlpha = 1; x.save(); x.beginPath(); x.rect(PADL, top, G.pw, TRH); x.clip();
        x.strokeStyle = tr.col; x.fillStyle = tr.col; x.lineWidth = 1.25;
        for (const run of cache.runs[ti]) {
          if (run.length === 3) { const a = Y(run[2]); x.fillRect(PADL + (run[0] + 0.5) * cw - 1, a - 1, 2, Math.max(2, Y(run[1]) - a + 1)); continue; }
          x.beginPath();
          for (let k = 0; k < run.length; k += 3) { const cx = PADL + (run[k] + 0.5) * cw, a = Y(run[k + 1]), b = Y(run[k + 2]); if (k) x.lineTo(cx, a); else x.moveTo(cx, a); if (b !== a) x.lineTo(cx, b); }
          x.stroke();
        }
        x.restore();
      });
      const steps = [30, 60, 120, 300, 600, 900, 1800, 3600, 7200, 14400], st = steps.find(s => span / s <= G.pw / 70) || 28800, ay = h - AXH;
      x.fillStyle = C.mut; x.strokeStyle = C.line; x.font = '11px ' + C.font; x.textAlign = 'center'; x.textBaseline = 'top'; x.beginPath();
      for (let s = Math.ceil(G.t0 / st) * st; s <= G.t0 + span; s += st) { const xx = Math.round(X(s)) + 0.5; x.moveTo(xx, ay); x.lineTo(xx, ay + 4); x.fillText(fmtT(s), Math.min(w - 20, Math.max(PADL + 12, xx)), ay + 6); }
      x.stroke();
      drawCursor();
    }
    function readout(i) {
      const si = data.ex.segs.findIndex(s => cursor >= s.t0 && cursor <= s.t1);
      return fmtT(cursor) + ' · ' + data.tracks.map(tr => { const v = i < 0 ? NaN : arr(tr.k)[i]; return t('n.' + tr.k) + ' ' + (ok(v) ? (tr.k === 'g' && v > 0 ? '+' : '') + v.toFixed(tr.d) : '–') + ' ' + tr.u; }).join(' · ') +
        (si >= 0 ? ' · ' + t('inSeg', si + 1) : '');
    }
    function drawCursor() {
      raf = 0;
      if (!data || !G) return;
      const x = E.o.getContext && E.o.getContext('2d'), i = at(data.D, cursor), txt = readout(i);
      E.read.textContent = txt; E.cur.setAttribute('aria-valuetext', txt);
      if (!x) return;
      const C = G.col, xx = Math.round(PADL + (cursor - G.t0) / G.span * G.pw) + 0.5;
      x.setTransform(G.dpr, 0, 0, G.dpr, 0, 0); x.clearRect(0, 0, G.w, G.h);
      x.strokeStyle = C.ink; x.globalAlpha = 0.55; x.lineWidth = 1; x.beginPath(); x.moveTo(xx, LBL); x.lineTo(xx, G.h - AXH); x.stroke(); x.globalAlpha = 1;
      if (i >= 0) data.tracks.forEach((tr, ti) => {
        const v = arr(tr.k)[i];
        if (!ok(v)) return;
        const top = ti * (LBL + TRH + TRG) + LBL, y = top + TRH - (Math.min(tr.r[1], Math.max(tr.r[0], v)) - tr.r[0]) / (tr.r[1] - tr.r[0]) * TRH;
        x.fillStyle = tr.col; x.beginPath(); x.arc(xx, y, 3.5, 0, 7); x.fill();
      });
    }
    function setCursor(s, fromSlider) {
      if (!data) return;
      cursor = Math.min(data.D.t[0] + data.D.dur, Math.max(data.D.t[0], s));
      if (!fromSlider) E.cur.value = String(Math.round(cursor - data.D.t[0]));
      if (!raf) raf = root.requestAnimationFrame ? root.requestAnimationFrame(drawCursor) : (drawCursor(), 0);
    }
    const fromPtr = e => { if (!G) return; const r = E.o.getBoundingClientRect(); setCursor(G.t0 + (e.clientX - r.left - PADL) / G.pw * G.span); };
    E.o.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || e.buttons) fromPtr(e); });
    E.o.addEventListener('pointerdown', fromPtr);
    E.cur.addEventListener('input', () => { if (data) setCursor(data.D.t[0] + Number(E.cur.value), true); });
    const onResize = () => { const w = E.wrap.clientWidth; if (data && !E.body.hidden && w !== lastW) { lastW = w; draw(); } };
    if (root.ResizeObserver) new root.ResizeObserver(onResize).observe(E.wrap); else if (root.addEventListener) root.addEventListener('resize', onResize);
    try { root.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', draw); } catch (e) {}

    /* segment table */
    E.segs.addEventListener('change', e => {
      const a = e.target.getAttribute && e.target.getAttribute('data-ri-sel');
      if (a === null || !data) return;
      data.sel[+a] = e.target.checked; hideAsk(); E.out.textContent = ''; count(); draw();
    });
    E.segs.addEventListener('input', e => {
      const a = e.target.getAttribute && e.target.getAttribute('data-ri-wind');
      if (a === null || !data) return;
      data.wind[+a] = e.target.validity && e.target.validity.badInput ? 'x' : e.target.value; hideAsk(); E.out.textContent = '';
    });
    E.segs.addEventListener('click', e => {
      const b = e.target.closest && e.target.closest('[data-ri-go]');
      if (b && data) { const s = data.ex.segs[+b.getAttribute('data-ri-go')]; setCursor(s.t0); E.cur.focus(); }
    });
    E.lvl.addEventListener('change', () => { hideAsk(); E.out.textContent = ''; });

    /* transfer: re-validated on every click, including "Replace" */
    function go(force) {
      hideAsk(); E.out.textContent = '';
      if (!data) return;
      const fail2 = (k, a) => say(E.out, tx.apply(null, [L, 't.' + k].concat(a || [])));
      const sc = scopeCode(fieldUI, curCtx(), data.key);
      if (sc) return fail2(sc);
      const box = doc.getElementById('ffRows'), card = doc.getElementById('fieldCard');
      if (!box || !card || !card.contains(box) || box.readOnly) return fail2(box && box.readOnly ? 'demo' : 'nofield');
      const b = buildRows(data.ex.segs, data.sel, data.wind, E.lvl.checked);
      if (!b.ok) return fail2(b.code, b.a);
      if (!force && box.value.trim()) { E.askT.textContent = t('replaceQ', b.n); E.ask.hidden = false; E.yes.focus(); return; }
      box.value = b.text;
      [].forEach.call(card.querySelectorAll('[data-ff-ck]'), c => { if (c.checked) { c.checked = false; c.dispatchEvent(mkEv('change')); } });
      box.dispatchEvent(mkEv('input'));
      say(E.out, t('done', b.n) + ' <a href="#fieldCard">' + t('goField') + '</a>', true);
    }
    E.go.addEventListener('click', () => go(false));
    E.yes.addEventListener('click', () => go(true));
    E.no.addEventListener('click', () => { hideAsk(); E.out.textContent = t('t.cancel'); E.go.focus(); });

    /* file input, drop, clear, example */
    E.file.addEventListener('change', () => onFile(E.file.files && E.file.files[0]));
    E.drop.addEventListener('dragover', e => { e.preventDefault(); E.drop.classList.add('on'); });
    E.drop.addEventListener('dragleave', () => E.drop.classList.remove('on'));
    E.drop.addEventListener('drop', e => { e.preventDefault(); E.drop.classList.remove('on'); E.file.value = ''; onFile(e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]); });
    E.clr.addEventListener('click', () => { E.file.value = ''; onFile(null); E.file.focus(); });
    E.ex.addEventListener('click', () => {
      const u = root.URL.createObjectURL(new root.Blob([HEADER + '\n'], { type: 'text/csv' })), a = doc.createElement('a');
      a.href = u; a.download = 'ride-example.csv'; doc.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => root.URL.revokeObjectURL(u), 1000);
    });
    return { lang: L, get data() { return data; }, load: onFile, clear: () => { E.file.value = ''; onFile(null); } };
  }

  const api = { V, MAX_BYTES, HEADER, TH, DEF, REASONS, ERRS, T, tx, fmtT, checkFile, errCode, prepare, altGrade, evalWin, merge, extract, analyze, defaultSel, buildRows,
    scopeKey, scopeCode, decimate, at, yRange, init };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.RideImport = api;
})(typeof window !== 'undefined' ? window : typeof globalThis !== 'undefined' ? globalThis : this);
