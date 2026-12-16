/* BikeFit v1.60 — field CdA A/B comparison. Plain script: window.FieldCompare in the browser, CommonJS in Node. Own zh / en / ja
   dictionary. Depends only on field.js (window.FitField / require('./field.js')), read-only.

   What it does: the operator pins the field CdA result that is currently SAVED for the active client + discipline
   (FitField.load(cid, disc) — validated by field.js, never the synthetic demo, never the illustrative 3D model, never pasted rows)
   into slot A (reference) or B (comparison) under a required posture / setup name. A pin is a snapshot: a copy of the saved summary.
   Saving or clearing the field result later does not change A or B. The two snapshots are compared side by side:
     ΔCdA = B − A (m², % of A); the regression ± of both (field.js, residuals only) → overlap warning when |Δ| ≤ ±A + ±B;
     R², RMSE, segments; condition differences (power meter, air speed range, wind entry, air density);
     aero-only power at the wheel at one user-chosen ground speed, no ambient wind, the SAME air density (A's) for both:
       P = ½ · ρ_A · CdA · v³.
   Nothing here reads or writes the 3D estimate (bf.aero*), the field estimator's DOM, or its storage.

   Storage: bf.fieldCompare.<clientId> → {v:1, d:{<disc>:{a:snap, b:snap}}}, snap = {v:1, label, pinnedAt, rec:<field.js summary>}.
   Every snapshot is validated on every read (FitField.valid for exactly this client + discipline, label rules, date); invalid
   or corrupt entries are ignored and dropped at the next write. Writes are refused when bf.state no longer names the client +
   discipline captured at init (stale tab), when the slot or the saved source changed since it was displayed (another tab), when
   the other slot already holds identical data, and overwriting an occupied slot needs explicit confirmation. */
(function (root) {
  'use strict';
  const V = 1, KEY = 'bf.fieldCompare.', SLOTS = ['a', 'b'], LABEL_MAX = 60, KMH_DEF = 40;
  const DISCS = ['race', 'endu', 'tt', 'tri', 'mtb'];
  const NOT_DATA = ['savedAt', 'testDate', 'setup'];          // a re-save of the same rows changes only these: still the same data

  const J = JSON.stringify;
  const fin = v => typeof v === 'number' && Number.isFinite(v);
  const inR = (v, r) => fin(v) && v >= r[0] && v <= r[1];
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const rd = (v, d) => { const k = Math.pow(10, d); return Math.round(v * k) / k; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const isDate = s => { if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false; const d = new Date(s + 'T00:00:00Z'); return !isNaN(d) && d.toISOString().slice(0, 10) === s; };
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const fx = (v, d) => Number(v).toFixed(d);
  const ciUp = (v, d) => { const k = Math.pow(10, d); return Math.max(1 / k, Math.ceil(v * k - 1e-9) / k).toFixed(d); };
  const r2Txt = v => !fin(v) ? '–' : v < 0 ? '&lt;0' : v >= 0.9995 ? '&gt;0.999' : (Math.floor(v * 1000 + 1e-9) / 1000).toFixed(3);
  const rmseTxt = v => !fin(v) ? '–' : v < 0.05 ? '&lt;0.1' : v.toFixed(1);
  const sg = (v, d) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(d);
  const sgi = v => sg(Math.round(v) || 0, 0);
  // a posture / setup name: no control or line-separator characters, collapsed spaces, at most LABEL_MAX characters
  const cleanLabel = x => Array.from(String(x == null ? '' : x).replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g, ' ').replace(/\s+/g, ' ').trim()).slice(0, LABEL_MAX).join('').trim();

  // field.js, resolved at call time (browser global, else CommonJS sibling)
  function ff() {
    if (root && root.FitField) return root.FitField;
    try { if (typeof module !== 'undefined' && module.exports && typeof require === 'function') return require('./field.js'); } catch (e) {}
    return null;
  }
  const kmhR = F => (F && F.LIMITS && Array.isArray(F.LIMITS.KMH) ? F.LIMITS.KMH : [10, 90]);

  /* ---------- dictionary: key → [zh, en, ja]; {n} placeholders; strings are trusted HTML, arguments are escaped by the caller ---------- */
  const T = {
    title: ['實測 CdA A/B 比較（已儲存結果的快照）', 'Field CdA A/B comparison (snapshots of saved results)', '実走 CdA A/B 比較（保存済み結果のスナップショット）'],
    intro: ['把上方「實測 CdA 估算」中這位客戶這個項目<b>已儲存</b>的結果，標上騎姿／設定名稱後固定到 A（參考）或 B（比較），再並排比較兩次測試。只接受已儲存並通過驗證的真實測試結果：合成示範、3D 示意模型和貼上的逐段資料都不會被使用。',
      'Pin the result <b>saved</b> for this client and discipline in the field CdA card above to A (reference) or B (comparison) under a posture / setup name, then compare the two tests side by side. Only saved, validated real test results are accepted: the synthetic demo, the illustrative 3D model and pasted segment rows are never used.',
      '上の「実走 CdA 推定」でこのクライアント・種目に<b>保存済み</b>の結果に姿勢／セットアップ名を付けて A（基準）または B（比較）に固定し、2 つのテストを並べて比較します。保存され検証を通った実際のテスト結果だけを使います。合成デモ、3D の参考モデル、貼り付けた区間データは使いません。'],
    indep: ['固定時會複製一份當下已儲存結果的摘要。之後在上方重新儲存或清除實測結果，都不會改變 A 或 B；要移除快照，請在這裡清除該欄。',
      'Pinning copies a summary of the result saved at that moment. Saving a new field result or clearing it above later does not change A or B; to remove a snapshot, clear its slot here.',
      '固定すると、その時点で保存されている結果の要約をコピーします。あとで上の実走結果を保存し直したり消去したりしても A と B は変わりません。スナップショットを消すには、ここでその欄を消去してください。'],
    sep: ['比較只用兩次測試各自的迴歸結果，不會改變本頁的 3D 示意 CdA，也不用於調整建議。± 只包含迴歸殘差，不含功率計、空氣密度、坡度或風的系統誤差；兩次實測的差異不能證明是騎姿或設定的改變造成的。',
      'The comparison uses only the two tests\' own regression results; it does not change the illustrative 3D CdA on this page and is not used for fit recommendations. The ± covers regression residuals only, not systematic error in the power meter, air density, gradient or wind, and a difference between two field tests does not prove that the posture or setup change caused it.',
      '比較には 2 つのテストそれぞれの回帰結果だけを使い、このページの 3D による参考 CdA は変えず、調整の提案にも使いません。± は回帰の残差だけで、パワーメーター・空気密度・勾配・風の系統誤差は含みません。2 回の実走テストの差は、姿勢やセットアップの変更が原因であることを証明しません。'],
    scope: ['目前客戶：{0}・騎乘項目：{1}。A 與 B 只屬於這位客戶的這個項目。', 'Active client: {0} · discipline: {1}. A and B belong to this client and discipline only.', '現在のクライアント：{0}・種目：{1}。A と B はこのクライアントのこの種目だけに属します。'],
    unnamed: ['未命名客戶', 'Unnamed client', '名前のないクライアント'],
    noscope: ['工作台目前沒有可用的客戶或騎乘項目，無法固定或比較。請先回工作台建立或開啟客戶。', 'The workbench has no active client or discipline, so nothing can be pinned or compared. Create or open a client in the workbench first.', 'ワークベンチに有効なクライアントまたは種目がないため、固定も比較もできません。先にワークベンチでクライアントを作成するか開いてください。'],
    nostore: ['這個瀏覽器無法使用本機儲存空間，無法讀取或固定結果。', 'This browser\'s local storage is unavailable, so results cannot be read or pinned.', 'このブラウザではローカル保存領域が使えないため、結果を読み込んだり固定したりできません。'],
    noff: ['實測 CdA 估算模組沒有載入，無法比較。', 'The field CdA estimator is not loaded, so nothing can be compared.', '実走 CdA 推定モジュールが読み込まれていないため、比較できません。'],
    stale: ['工作台目前的客戶或騎乘項目已經和這個頁面載入時不同：已停止固定與清除，沒有變更任何資料。請重新整理頁面。', 'The active client or discipline in the workbench is no longer the one this page was loaded with: pinning and clearing are blocked and nothing was changed. Reload the page.', 'ワークベンチの現在のクライアントまたは種目が、このページを読み込んだ時と異なります。固定と消去を停止し、何も変更していません。ページを再読み込みしてください。'],
    corrupt: ['這位客戶有部分已儲存的比較資料無法讀取或沒有通過驗證，已略過；下次固定或清除時會被移除。', 'Some stored comparison data for this client could not be read or failed validation and is ignored; it will be removed the next time you pin or clear.', 'このクライアントの保存済み比較データの一部が読み取れないか検証に通らなかったため、無視しています。次に固定または消去したときに削除されます。'],
    'd.race': ['公路・競賽', 'Road · race', 'ロード・レース'],
    'd.endu': ['公路・耐力／休閒', 'Road · endurance / leisure', 'ロード・エンデュランス／レジャー'],
    'd.tt': ['計時車 TT（UCI）', 'Time trial (UCI)', 'タイムトライアル（UCI）'],
    'd.tri': ['鐵人三項', 'Triathlon', 'トライアスロン'],
    'd.mtb': ['登山車／礫石', 'MTB / gravel', 'MTB／グラベル'],
    curH: ['目前已儲存的實測結果', 'Currently saved field result', '現在保存されている実走結果'],
    curNone: ['這位客戶的這個項目還沒有已儲存的實測結果。請先在上方估算並按「儲存這次結果」；只有已儲存的真實結果可以固定。', 'No field result is saved for this client and discipline. Estimate and press "Save this result" in the card above first; only saved real results can be pinned.', 'このクライアントのこの種目には保存済みの実走結果がありません。先に上のカードで推定して「この結果を保存」を押してください。固定できるのは保存済みの実際の結果だけです。'],
    curV: ['CdA {0} m² ± {1}・測試 {2}・儲存 {3}', 'CdA {0} m² ± {1} · tested {2} · saved {3}', 'CdA {0} m² ± {1}・テスト {2}・保存 {3}'],
    'slot.a': ['A・參考', 'A · reference', 'A・基準'],
    'slot.b': ['B・比較', 'B · comparison', 'B・比較'],
    emptySlot: ['尚未固定。', 'Nothing pinned yet.', 'まだ固定していません。'],
    lbl: ['騎姿／設定名稱（必填，最多 60 字）', 'Posture / setup name (required, max. 60 characters)', '姿勢／セットアップ名（必須、60 文字まで）'],
    lblPh: ['例如：低把位、手肘內收', 'e.g. low hoods, elbows in', '例：ブラケット低め、肘を内側'],
    pin: ['把目前已儲存的結果固定到 {0}', 'Pin the saved result to {0}', '保存済みの結果を {0} に固定'],
    clr: ['清除 {0}', 'Clear {0}', '{0} を消去'],
    hItem: ['項目', 'Item', '項目'], hVal: ['內容', 'Value', '内容'],
    rName: ['名稱', 'Name', '名前'],
    rTest: ['測試日期', 'Test date', 'テスト日'],
    rPinned: ['固定日期／結果儲存日期', 'Pinned on / result saved on', '固定日／結果の保存日'],
    rCda: ['估算 CdA', 'Estimated CdA', '推定 CdA'],
    rQual: ['擬合品質', 'Fit quality', '当てはめの質'],
    rCi: ['± 範圍（只含迴歸）', '± range (regression only)', '± の範囲（回帰のみ）'],
    rN: ['段數', 'Segments', '区間数'],
    rSetup: ['儲存時的設定備註', 'Setup note at save', '保存時のセットアップメモ'],
    rPm: ['功率計', 'Power meter', 'パワーメーター'],
    pmCrank: ['曲柄端，假設效率 {0}%', 'crank side, assumed efficiency {0}%', 'クランク側、効率 {0}% を仮定'],
    pmHub: ['後花鼓', 'rear hub', 'リアハブ'],
    rRho: ['空氣密度', 'Air density', '空気密度'],
    rRange: ['相對空氣速度', 'Relative air speed', '対気速度'],
    rWind: ['風', 'Wind', '風'],
    wind0: ['未輸入（無風）', 'none entered (calm)', '入力なし（無風）'],
    wind1: ['{0} 至 {1} m/s', '{0} to {1} m/s', '{0} から {1} m/s'],
    segs: ['{0} 段', '{0} segments', '{0} 区間'],
    cmpH: ['B − A 比較', 'B − A comparison', 'B − A の比較'],
    cmpNeed: ['把兩個不同的已儲存結果分別固定到 A 和 B 後，才會顯示比較。', 'The comparison appears once two different saved results are pinned to A and B.', '異なる 2 つの保存済み結果を A と B に固定すると比較が表示されます。'],
    dOut: ['<b>B − A = {0} m²</b>（A 的 {1}%）', '<b>B − A = {0} m²</b> ({1}% of A)', '<b>B − A = {0} m²</b>（A の {1}%）'],
    dLower: ['B 的估算值比 A 低。', 'B\'s estimate is lower than A\'s.', 'B の推定値は A より低い値です。'],
    dHigher: ['B 的估算值比 A 高。', 'B\'s estimate is higher than A\'s.', 'B の推定値は A より高い値です。'],
    dEqual: ['A 與 B 的估算值相同。', 'A and B have the same estimate.', 'A と B の推定値は同じです。'],
    overlap: ['⚠ 兩個 ± 範圍重疊（合計 ±{0} m²）：差異在這兩次測試的迴歸不確定範圍內，這兩次測試並沒有顯示出差異。',
      '⚠ The two ± ranges overlap (combined ±{0} m²): the difference is within the regression uncertainty of these two tests, so they do not show a difference.',
      '⚠ 2 つの ± の範囲が重なっています（合計 ±{0} m²）。差はこの 2 回のテストの回帰の不確かさの範囲内で、2 回のテストは差を示していません。'],
    apart: ['兩個 ± 範圍沒有重疊（合計 ±{0} m²），但 ± 只反映迴歸的離散程度：兩次測試之間的天氣、路面、裝備、輪胎、功率計校正或輸入的空氣密度不同，都可能造成這個差距；只靠兩次實測不能證明是騎姿或設定的改變造成的。',
      'The two ± ranges do not overlap (combined ±{0} m²), but the ± reflects regression scatter only: differences in weather, road surface, equipment, tyres, power meter calibration or the entered air density between the two tests can still explain the gap, and two field tests alone do not prove that the posture or setup change caused it.',
      '2 つの ± の範囲は重なっていません（合計 ±{0} m²）が、± は回帰のばらつきだけを表します。2 回のテストの間の天候・路面・機材・タイヤ・パワーメーターの校正・入力した空気密度の違いでもこの差は生じ得ます。2 回の実走テストだけでは、姿勢やセットアップの変更が原因であることは証明できません。'],
    same: ['A 與 B 是完全相同的已儲存資料，不計算差異。', 'A and B hold identical saved data, so no difference is calculated.', 'A と B はまったく同じ保存データのため、差は計算しません。'],
    qualNote: ['R² 與 RMSE 只說明每次測試的各段與它自己的迴歸線吻合的程度，不代表準確度；品質較差的測試會讓差異更不確定。',
      'R² and RMSE only describe how tightly each test\'s segments fit its own regression line; they are not a measure of accuracy, and a lower-quality test makes the difference less certain.',
      'R² と RMSE は各テストの区間がそのテスト自身の回帰直線にどれだけ合っているかを示すだけで、精度の指標ではありません。質の低いテストがあると差はより不確かになります。'],
    condH: ['兩次測試條件的差異', 'Differences between the two test conditions', '2 回のテスト条件の違い'],
    'c.pm': ['功率的量法不同（A：{0}；B：{1}）。兩者功率數字的偏差會直接改變 CdA。', 'Power was measured differently (A: {0}; B: {1}). Any offset between the two power figures shifts CdA directly.', 'パワーの測り方が異なります（A：{0}、B：{1}）。2 つのパワー値のずれは CdA を直接変えます。'],
    'c.range': ['兩次測試的相對空氣速度範圍沒有重疊（A {0}–{1} m/s，B {2}–{3} m/s）。', 'The two tests covered relative air speed ranges that do not overlap (A {0}–{1} m/s, B {2}–{3} m/s).', '2 回のテストの対気速度の範囲が重なっていません（A {0}–{1} m/s、B {2}–{3} m/s）。'],
    'c.wind': ['{0} 有逐段輸入風速；風速的誤差會大幅影響 CdA。', 'Wind was entered per segment in {0}; any error in the wind values shifts CdA strongly.', '{0} では区間ごとに風速を入力しています。風速の誤差は CdA に大きく影響します。'],
    'c.rho': ['每個 CdA 都使用各自測試輸入的空氣密度（A {0}、B {1} kg/m³）；任一個輸入有誤都會改變該次的 CdA。', 'Each CdA uses the air density entered for its own test (A {0}, B {1} kg/m³); an error in either entry shifts that CdA.', '各 CdA はそれぞれのテストで入力した空気密度を使っています（A {0}、B {1} kg/m³）。どちらかの入力に誤りがあると、その CdA が変わります。'],
    condNone: ['兩次測試的功率計、空氣速度範圍、風的輸入與空氣密度沒有發現差異。', 'No difference was found in power meter, air speed range, wind entry or air density between the two tests.', '2 回のテストで、パワーメーター・対気速度の範囲・風の入力・空気密度に違いは見つかりませんでした。'],
    both: ['A 和 B', 'A and B', 'A と B'],
    wH: ['同一速度下只計空氣阻力的功率', 'Aero-only power at one speed', '同じ速度での空気抵抗分だけのパワー'],
    wV: ['地面速度（km/h，無風）', 'Ground speed (km/h, no wind)', '対地速度（km/h、無風）'],
    wOut: ['在 {0} km/h、無風、兩者都用 A 的空氣密度 {1} kg/m³ 計算：A 約 <b>{2} W</b>（{3}–{4} W），B 約 <b>{5} W</b>（{6}–{7} W），<b>B − A 約 {8} W</b>（依 ± 範圍約 {9} 至 {10} W）。',
      'At {0} km/h with no wind, using A\'s air density {1} kg/m³ for both: A about <b>{2} W</b> ({3}–{4} W), B about <b>{5} W</b> ({6}–{7} W), <b>B − A about {8} W</b> (about {9} to {10} W across the ± ranges).',
      '{0} km/h・無風・両方とも A の空気密度 {1} kg/m³ で計算：A はおよそ <b>{2} W</b>（{3}–{4} W）、B はおよそ <b>{5} W</b>（{6}–{7} W）、<b>B − A はおよそ {8} W</b>（± の範囲でおよそ {9} ～ {10} W）。'],
    wZero: ['⚠ 這個範圍包含 0：兩者的功率差無法和零區分。', '⚠ This range includes 0: the power difference cannot be told apart from zero.', '⚠ この範囲は 0 を含みます。パワーの差はゼロと区別できません。'],
    wNote: ['這只是輪上克服空氣阻力的功率：不含滾動阻力、坡度、傳動損失與環境風。兩者使用相同速度與空氣密度，只有 CdA 不同。這裡不會改變本頁的 3D 示意估算。',
      'This is only the power at the wheel to overcome air resistance: no rolling resistance, gradient, drivetrain loss or ambient wind. Both use the same speed and air density, so only CdA differs. Nothing here changes the illustrative 3D estimate on this page.',
      'これはホイールで空気抵抗に打ち勝つためのパワーだけで、転がり抵抗・勾配・駆動損失・周囲の風は含みません。両方とも同じ速度と空気密度を使うので、違うのは CdA だけです。このページの 3D による参考推定は変わりません。'],
    wBad: ['請輸入 {0}–{1} km/h 的速度。', 'Enter a speed of {0}–{1} km/h.', '速度は {0}–{1} km/h で入力してください。'],
    'ask.over': ['要用目前已儲存的結果「{3}」（測試 {4}）取代 {0}「{1}」（測試 {2}）嗎？', 'Replace {0} "{1}" (tested {2}) with the current saved result as "{3}" (tested {4})?', '{0}「{1}」（テスト {2}）を、現在保存されている結果「{3}」（テスト {4}）で置き換えますか？'],
    'ask.clr': ['要清除 {0}「{1}」（測試 {2}）嗎？無法復原；已儲存的實測結果不受影響。', 'Clear {0} "{1}" (tested {2})? This cannot be undone; the saved field result is not affected.', '{0}「{1}」（テスト {2}）を消去しますか？元に戻せません。保存済みの実走結果には影響しません。'],
    's.pinned': ['已把目前已儲存的結果固定到 {0}：「{1}」。', 'The saved result was pinned to {0} as "{1}".', '保存済みの結果を {0} に「{1}」として固定しました。'],
    's.cleared': ['已清除 {0}。', '{0} was cleared.', '{0} を消去しました。'],
    's.label': ['請輸入騎姿／設定名稱。', 'Enter a posture / setup name.', '姿勢／セットアップ名を入力してください。'],
    's.nosaved': ['沒有已儲存的實測結果可以固定。', 'There is no saved field result to pin.', '固定できる保存済みの実走結果がありません。'],
    's.same': ['這個結果和另一欄的資料完全相同，沒有固定。請先儲存另一次測試的結果。', 'This result is identical to the data in the other slot, so it was not pinned. Save the result of a different test first.', 'この結果はもう一方の欄とまったく同じデータのため、固定していません。先に別のテストの結果を保存してください。'],
    's.unchanged': ['{0} 已經是這個結果與名稱，沒有變更。', '{0} already holds this result and name; nothing changed.', '{0} はすでにこの結果と名前です。変更はありません。'],
    's.kept': ['沒有變更，保留原本的 {0}。', 'Nothing changed; {0} was kept.', '変更せず、元の {0} を残しました。'],
    's.changed': ['另一個分頁已經變更了 {0}，這次沒有寫入。畫面已更新，請確認後再操作。', '{0} was changed in another tab, so nothing was written. The view has been refreshed; check it and try again.', '別のタブで {0} が変更されたため、書き込んでいません。表示を更新しました。確認してからもう一度操作してください。'],
    's.srcChanged': ['已儲存的實測結果在另一個分頁變更了，這次沒有固定。畫面已更新，請確認後再操作。', 'The saved field result changed in another tab, so nothing was pinned. The view has been refreshed; check it and try again.', '保存済みの実走結果が別のタブで変更されたため、固定していません。表示を更新しました。確認してからもう一度操作してください。'],
    's.storage': ['瀏覽器無法寫入儲存空間，沒有變更。', 'The browser could not write to storage; nothing was changed.', 'ブラウザが保存領域に書き込めなかったため、何も変更していません。'],
    's.invalid': ['資料沒有通過驗證，沒有固定。', 'The data did not pass validation, so nothing was pinned.', 'データが検証に通らなかったため、固定していません。'],
    's.empty': ['{0} 目前是空的。', '{0} is already empty.', '{0} はすでに空です。'],
    repOnly: ['只固定了 {0}，還沒有可比較的另一欄。', 'Only {0} is pinned; there is nothing to compare it with yet.', '{0} だけが固定されており、まだ比較する相手がありません。'],
    repNote: ['已儲存實測結果的快照（迴歸方法參考 Lim 等 2011）。± 為只含迴歸殘差的約 95% 範圍；和 3D 示意 CdA 分開，不用於調整建議；兩次實測的差異不能證明是騎姿或設定造成的。',
      'Snapshots of saved field results (regression approach of Lim et al. 2011). The ± is an approximate 95% range from regression residuals only; separate from the illustrative 3D CdA and not used for fit recommendations; a difference between two field tests does not prove the posture or setup caused it.',
      '保存済みの実走結果のスナップショット（回帰の方法は Lim ら 2011 を参考）。± は回帰の残差だけから求めたおよそ 95% の範囲です。3D による参考 CdA とは別で、調整の提案には使いません。2 回の実走テストの差は、姿勢やセットアップが原因であることを証明しません。'],
  };
  const LI = { zh: 0, en: 1, ja: 2 };
  function tx(lang, key) {                                  // single pass: an argument containing "{1}" is never substituted again
    const e = own(T, key) ? T[key] : null;
    if (!e) return key;
    const args = [].slice.call(arguments, 2);
    return e[own(LI, lang) ? LI[lang] : 0].replace(/\{(\d+)\}/g, (m, i) => (+i < args.length ? String(args[+i]) : m));
  }
  const tf = L => function () { return tx.apply(null, [L].concat([].slice.call(arguments))); };
  const SN = s => s.toUpperCase();                          // slot letter shown to the user
  function pickLang(l) {
    if (own(LI, l)) return l;
    let v = '';
    try { v = new URLSearchParams(root.location.search).get('lang') || ''; } catch (e) {}
    if (!v) try { v = root.localStorage.getItem('bf.lang') || ''; } catch (e) {}
    if (!v) try { const n = String(root.navigator.language || 'zh').toLowerCase(); v = n.startsWith('zh') ? 'zh' : n.startsWith('ja') ? 'ja' : 'en'; } catch (e) {}
    return own(LI, v) ? v : 'zh';
  }

  /* ---------- snapshots ---------- */
  const recOf = x => (x && x.rec ? x.rec : x);
  function fpRec(F, r) { return F && r ? F.FIELDS.map(k => J(r[k])).join('|') : ''; }
  function fpSnap(F, s) { return F && s ? J([s.label, s.pinnedAt, fpRec(F, s.rec)]) : ''; }
  // the same measurement: every summary number equal (dates and the free-text note may differ after a re-save)
  function sameData(F, a, b) {
    a = recOf(a); b = recOf(b);
    if (!F || !a || !b) return false;
    return F.FIELDS.every(k => NOT_DATA.indexOf(k) >= 0 || a[k] === b[k]);
  }
  function cleanSnap(F, s) {
    const rec = {};
    for (const k of F.FIELDS) rec[k] = s.rec[k];
    return { v: V, label: s.label, pinnedAt: s.pinnedAt, rec };
  }
  function validSnap(F, s, cid, disc) {
    try {
      if (!F || !s || typeof s !== 'object' || Array.isArray(s) || s.v !== V || 'demo' in s) return false;
      if (typeof s.label !== 'string' || !s.label || cleanLabel(s.label) !== s.label) return false;
      if (!isDate(s.pinnedAt)) return false;
      if (!s.rec || typeof s.rec !== 'object' || Array.isArray(s.rec) || 'demo' in s.rec) return false;
      return F.valid(s.rec, cid, disc) === true;
    } catch (e) { return false; }
  }

  /* ---------- scoped storage ---------- */
  const safeLS = () => { try { return root.localStorage || null; } catch (e) { return null; } };
  const okCid = cid => typeof cid === 'string' && !!cid;
  // {d:{disc:{a,b}}, corrupt, err}: only valid snapshots of this client survive
  function readBox(F, st, cid) {
    const d = {};
    let raw;
    try { raw = st.getItem(KEY + cid); } catch (e) { return { d, corrupt: false, err: true }; }
    if (raw == null) return { d, corrupt: false };
    let b;
    try { b = JSON.parse(raw); } catch (e) { return { d, corrupt: true }; }
    if (!b || typeof b !== 'object' || Array.isArray(b) || b.v !== V || !b.d || typeof b.d !== 'object' || Array.isArray(b.d)) return { d, corrupt: true };
    let corrupt = false;
    for (const k of Object.keys(b.d)) {
      const e = b.d[k];
      if (DISCS.indexOf(k) < 0 || !e || typeof e !== 'object' || Array.isArray(e)) { corrupt = true; continue; }
      const o = {};
      for (const s of Object.keys(e)) {
        if (SLOTS.indexOf(s) < 0 || !validSnap(F, e[s], cid, k)) { corrupt = true; continue; }
        o[s] = cleanSnap(F, e[s]);
      }
      if (Object.keys(o).length) d[k] = o;                         // identical a / b are kept but never compared (compare → same)
    }
    return { d, corrupt };
  }
  // the two validated snapshots of exactly this client + discipline
  function pair(cid, disc, st) {
    const out = { a: null, b: null, corrupt: false };
    if (st === undefined) st = safeLS();
    const F = ff();
    if (!F || !st || !okCid(cid) || DISCS.indexOf(disc) < 0) return out;
    const bx = readBox(F, st, cid);
    if (bx.err) out.err = true;
    out.corrupt = bx.corrupt;
    if (own(bx.d, disc)) { out.a = bx.d[disc].a || null; out.b = bx.d[disc].b || null; }
    return out;
  }
  function write(st, cid, d) {
    try {
      if (Object.keys(d).length) st.setItem(KEY + cid, J({ v: V, d })); else st.removeItem(KEY + cid);
      return true;
    } catch (e) { return false; }
  }
  function guard(F, c, st) {                                // '' when the captured scope is still the workbench's active one
    if (!c || !okCid(c.cid) || DISCS.indexOf(c.disc) < 0) return 'noscope';
    const x = F.ctx(st);
    return x && x.cid === c.cid && x.disc === c.disc ? '' : 'stale';
  }
  function pre(c, st, slot) {
    const F = ff();
    if (!F) return { code: 'noff' };
    if (!st) return { code: 'nostore' };
    const g = guard(F, c, st);
    if (g) return { code: g };
    if (SLOTS.indexOf(slot) < 0) return { code: 'invalid' };
    return { F };
  }
  /* pin the currently saved field result of the captured scope c into slot 'a' | 'b'.
     o.overwrite: replace an occupied slot (only after the user confirmed); o.expect: fpSnap of the slot as displayed (other-tab check);
     o.src: fpRec of the saved result as displayed; o.today: pin date. → {ok, code?, snap?, prev?}; 'unchanged' writes nothing. */
  function pin(slot, label, c, st, o) {
    o = o || {};
    if (st === undefined) st = safeLS();
    const p = pre(c, st, slot);
    if (!p.F) return { ok: false, code: p.code };
    const F = p.F, name = cleanLabel(label);
    if (!name) return { ok: false, code: 'label' };
    const rec = F.load(c.cid, c.disc, st);                 // validated by field.js; demo results can never be saved there
    if (!rec || 'demo' in rec) return { ok: false, code: 'nosaved' };
    if (typeof o.src === 'string' && o.src !== fpRec(F, rec)) return { ok: false, code: 'srcChanged' };
    const bx = readBox(F, st, c.cid);
    if (bx.err) return { ok: false, code: 'storage' };
    const cur = bx.d[c.disc] || {}, mine = cur[slot] || null, other = cur[slot === 'a' ? 'b' : 'a'] || null;
    if (typeof o.expect === 'string' && o.expect !== fpSnap(F, mine)) return { ok: false, code: 'changed' };
    if (other && sameData(F, other, rec)) return { ok: false, code: 'same' };
    if (mine && mine.label === name && fpRec(F, mine.rec) === fpRec(F, rec)) return { ok: false, code: 'unchanged' };
    if (mine && o.overwrite !== true) return { ok: false, code: 'exists', prev: mine };
    const snap = cleanSnap(F, { label: name, pinnedAt: isDate(o.today) ? o.today : today(), rec });
    if (!validSnap(F, snap, c.cid, c.disc)) return { ok: false, code: 'invalid' };
    const nd = Object.assign({}, cur);
    nd[slot] = snap;
    bx.d[c.disc] = nd;
    if (!write(st, c.cid, bx.d)) return { ok: false, code: 'storage' };
    const back = pair(c.cid, c.disc, st)[slot];
    return back && fpSnap(F, back) === fpSnap(F, snap) ? { ok: true, snap } : { ok: false, code: 'storage' };
  }
  function clearSlot(slot, c, st, o) {
    o = o || {};
    if (st === undefined) st = safeLS();
    const p = pre(c, st, slot);
    if (!p.F) return { ok: false, code: p.code };
    const F = p.F, bx = readBox(F, st, c.cid);
    if (bx.err) return { ok: false, code: 'storage' };
    const cur = bx.d[c.disc] || {}, mine = cur[slot] || null;
    if (typeof o.expect === 'string' && o.expect !== fpSnap(F, mine)) return { ok: false, code: 'changed' };
    if (!mine && !bx.corrupt) return { ok: false, code: 'empty' };
    const nd = Object.assign({}, cur);
    delete nd[slot];
    if (Object.keys(nd).length) bx.d[c.disc] = nd; else delete bx.d[c.disc];
    if (!write(st, c.cid, bx.d)) return { ok: false, code: 'storage' };
    return pair(c.cid, c.disc, st)[slot] ? { ok: false, code: 'storage' } : { ok: true };
  }

  /* ---------- comparison (pure) ---------- */
  // B − A from two snapshots (or field.js records). null when one is missing; {same:true} for identical data.
  function compare(A, B) {
    const F = ff(), a = recOf(A), b = recOf(B);
    if (!F || !a || !b) return null;
    if (sameData(F, a, b)) return { same: true };
    const d = rd(b.cda - a.cda, 4), ci = rd(a.cdaCi + b.cdaCi, 4);
    const notes = [], wa = !(a.windMin === 0 && a.windMax === 0), wb = !(b.windMin === 0 && b.windMax === 0);
    if (a.pm !== b.pm || a.eff !== b.eff) notes.push('pm');
    if (a.aMax < b.aMin || b.aMax < a.aMin) notes.push('range');
    if (wa || wb) notes.push(wa && wb ? 'windAB' : wa ? 'windA' : 'windB');
    if (a.rho !== b.rho) notes.push('rho');
    return {
      same: false, d, pct: rd(d / a.cda * 100, 1), ci, overlap: Math.abs(d) <= ci + 1e-9, dir: d < 0 ? 'lower' : d > 0 ? 'higher' : 'equal', notes,
      a: { cda: a.cda, ci: a.cdaCi, r2: a.r2, rmse: a.rmse, n: a.n }, b: { cda: b.cda, ci: b.cdaCi, r2: b.r2, rmse: b.rmse, n: b.n },
    };
  }
  // aero-only power at the wheel, ground speed kmh, no wind, A's air density for both: P = ½ ρ_A CdA v³ (W)
  const aeroW = (cda, rho, kmh) => { const v = kmh / 3.6; return 0.5 * rho * cda * v * v * v; };
  function power(A, B, kmh) {
    const a = recOf(A), b = recOf(B);
    if (!a || !b) return null;
    if (!inR(kmh, kmhR(ff()))) return { code: 'bad' };
    const rho = a.rho, one = r => ({ w: aeroW(r.cda, rho, kmh), lo: aeroW(Math.max(0, r.cda - r.cdaCi), rho, kmh), hi: aeroW(r.cda + r.cdaCi, rho, kmh) });
    const pa = one(a), pb = one(b);
    return { kmh, rho, a: pa, b: pb, d: pb.w - pa.w, dLo: pb.lo - pa.hi, dHi: pb.hi - pa.lo };
  }

  /* ---------- rendering ---------- */
  const pmTxt = (r, L) => (r.pm === 'hub' ? tx(L, 'pmHub') : tx(L, 'pmCrank', fx(r.eff * 100, 1)));
  const windTxt = (r, L) => (r.windMin === 0 && r.windMax === 0 ? tx(L, 'wind0') : tx(L, 'wind1', sg(r.windMin, 1), sg(r.windMax, 1)));
  const cdaTxt = r => '<b>' + fx(r.cda, 3) + ' m²</b> ± ' + ciUp(r.cdaCi, 3);
  const qualTxt = (r, L) => 'R² ' + r2Txt(r.r2) + ' · RMSE ' + rmseTxt(r.rmse) + ' N · ' + tx(L, 'segs', r.n);
  const tbl = (cls, head, rows) => '<table' + (cls ? ' class="' + cls + '"' : '') + '><thead><tr>' + head.map(h => '<th scope="col">' + h + '</th>').join('') + '</tr></thead><tbody>' +
    rows.map(r => '<tr>' + r.map(c => '<td>' + c + '</td>').join('') + '</tr>').join('') + '</tbody></table>';

  function snapTable(s, L) {
    const t = tf(L), r = s.rec, rows = [
      [t('rTest'), esc(r.testDate)], [t('rPinned'), esc(s.pinnedAt) + ' / ' + esc(r.savedAt)], [t('rCda'), cdaTxt(r)], [t('rQual'), qualTxt(r, L)],
    ];
    if (r.setup) rows.push([t('rSetup'), esc(r.setup)]);
    rows.push([t('rPm'), pmTxt(r, L)], [t('rRho'), fx(r.rho, 3) + ' kg/m³'], [t('rRange'), fx(r.aMin, 1) + '–' + fx(r.aMax, 1) + ' m/s'], [t('rWind'), windTxt(r, L)]);
    return tbl('', [t('hItem'), t('hVal')], rows);
  }
  // one slot panel; o = {snap, draft, canPin, canClr}
  function slotHtml(slot, L, o) {
    const t = tf(L), U = SN(slot), s = o.snap;
    return '<div class="fc-slot" role="group" aria-labelledby="fcS' + U + '"><h3 id="fcS' + U + '">' + t('slot.' + slot) + '</h3>' +
      (s ? '<p class="fc-name"><b>' + esc(s.label) + '</b></p>' + snapTable(s, L) : '<p class="note">' + t('emptySlot') + '</p>') +
      '<label class="fc-lab"><span>' + t('lbl') + '</span><input id="fcLbl' + U + '" type="text" maxlength="' + LABEL_MAX + '" autocomplete="off" value="' + esc(o.draft || '') + '" placeholder="' + esc(t('lblPh')) + '"></label>' +
      '<div class="row"><button type="button" class="pri" data-fc="pin" data-slot="' + slot + '"' + (o.canPin ? '' : ' disabled') + '>' + t('pin', U) + '</button>' +
      '<button type="button" data-fc="clr" data-slot="' + slot + '"' + (o.canClr ? '' : ' disabled') + '>' + t('clr', U) + '</button></div></div>';
  }
  function verdict(m, L) {
    const t = tf(L);
    return t('dOut', sg(m.d, 3), sg(m.pct, 1)) + ' ' + t(m.dir === 'lower' ? 'dLower' : m.dir === 'higher' ? 'dHigher' : 'dEqual') + ' ' +
      t(m.overlap ? 'overlap' : 'apart', ciUp(m.ci, 3));
  }
  function condHtml(A, B, m, L) {
    const t = tf(L), a = A.rec, b = B.rec, li = [];
    for (const n of m.notes) {
      if (n === 'pm') li.push(t('c.pm', pmTxt(a, L), pmTxt(b, L)));
      else if (n === 'range') li.push(t('c.range', fx(a.aMin, 1), fx(a.aMax, 1), fx(b.aMin, 1), fx(b.aMax, 1)));
      else if (n === 'rho') li.push(t('c.rho', fx(a.rho, 3), fx(b.rho, 3)));
      else li.push(t('c.wind', n === 'windAB' ? t('both') : n === 'windA' ? 'A' : 'B'));
    }
    return '<h3>' + t('condH') + '</h3>' + (li.length ? '<ul class="fc-warn">' + li.map(x => '<li>' + x + '</li>').join('') + '</ul>' : '<p class="note">' + t('condNone') + '</p>');
  }
  function wHtml(A, B, kmh, L) {
    const t = tf(L), p = power(A, B, kmh);
    if (!p) return '';
    if (p.code) { const R = kmhR(ff()); return t('wBad', R[0], R[1]); }
    const r = Math.round;
    return t('wOut', esc(String(kmh)), fx(p.rho, 3), r(p.a.w), r(p.a.lo), r(p.a.hi), r(p.b.w), r(p.b.lo), r(p.b.hi), sgi(p.d), sgi(p.dLo), sgi(p.dHi)) +
      (p.dLo <= 0 && p.dHi >= 0 ? ' ' + t('wZero') : '');
  }
  // the B − A panel; kmhTxt is the raw speed input
  function cmpHtml(A, B, L, kmhTxt) {
    const t = tf(L), h = '<h3>' + t('cmpH') + '</h3>';
    if (!A || !B) return h + '<p class="note">' + t('cmpNeed') + '</p>';
    const m = compare(A, B);
    if (!m) return '';
    if (m.same) return h + '<p class="fc-warn" role="alert">' + t('same') + '</p>';
    const a = A.rec, b = B.rec, R = kmhR(ff()), kv = String(kmhTxt == null ? KMH_DEF : kmhTxt);
    const rows = [
      [t('rName'), '<b>' + esc(A.label) + '</b>', '<b>' + esc(B.label) + '</b>', ''],
      [t('rTest'), esc(a.testDate), esc(b.testDate), ''],
      [t('rCda'), cdaTxt(a), cdaTxt(b), '<b>' + sg(m.d, 3) + ' m²</b>'],
      [t('rCi'), '±' + ciUp(a.cdaCi, 3), '±' + ciUp(b.cdaCi, 3), '±' + ciUp(m.ci, 3)],
      ['R²', r2Txt(a.r2), r2Txt(b.r2), ''],
      ['RMSE', rmseTxt(a.rmse) + ' N', rmseTxt(b.rmse) + ' N', ''],
      [t('rN'), String(a.n), String(b.n), ''],
      [t('rRho'), fx(a.rho, 3) + ' kg/m³', fx(b.rho, 3) + ' kg/m³', ''],
    ];
    return h + '<div class="fc-scroll" role="region" tabindex="0" aria-label="' + esc(t('cmpH')) + '">' + tbl('', [t('hItem'), 'A', 'B', 'B − A'], rows) + '</div>' +
      '<p class="' + (m.overlap ? 'fc-warn' : 'fc-d') + '">' + verdict(m, L) + '</p><p class="note">' + t('qualNote') + '</p>' + condHtml(A, B, m, L) +
      '<h3>' + t('wH') + '</h3><label class="fc-lab fc-kmh"><span>' + t('wV') + '</span><input id="fcKmh" type="number" inputmode="decimal" min="' + R[0] + '" max="' + R[1] +
      '" step="1" value="' + esc(kv) + '"></label><p id="fcW" role="status">' + wHtml(A, B, kv.trim() === '' ? NaN : Number(kv), L) + '</p><p class="note">' + t('wNote') + '</p>';
  }

  // Fit report section for exactly this client and discipline: compact A / B table and the signed B − A. '' when nothing valid. Never throws.
  function reportHtml(cid, disc, lang, st) {
    try {
      const p = pair(cid, disc, st);
      if (!p.a && !p.b) return '';
      const L = own(LI, lang) ? lang : 'zh', t = tf(L), cols = SLOTS.filter(s => p[s]);
      const row = (k, f) => [t(k)].concat(cols.map(s => f(p[s])));
      const rows = [row('rName', s => '<b>' + esc(s.label) + '</b>'), row('rTest', s => esc(s.rec.testDate)), row('rCda', s => cdaTxt(s.rec)), row('rQual', s => qualTxt(s.rec, L))];
      let h = '<h3>' + t('title') + '</h3>' + tbl('stack', [t('hItem')].concat(cols.map(s => t('slot.' + s))), rows);
      if (p.a && p.b) {
        const m = compare(p.a, p.b);
        h += m.same ? '<p class="note">' + t('same') + '</p>' : '<p>' + verdict(m, L) + '</p>';
      } else h += '<p class="note">' + t('repOnly', SN(cols[0])) + '</p>';
      return h + '<p class="note">' + t('repNote') + '</p>';
    } catch (e) { return ''; }
  }

  /* ---------- aero page card ---------- */
  const CSS = '.fc .fc-pair{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:12px;margin:10px 0}' +
    '.fc .fc-slot{border:1px solid var(--line);border-radius:12px;padding:10px 12px;display:flex;flex-direction:column;gap:6px}.fc .fc-slot h3{margin:0 0 2px}' +
    '.fc .fc-name{margin:0;font-size:17px;overflow-wrap:anywhere}.fc td{overflow-wrap:anywhere}' +
    '.fc .fc-lab{display:flex;flex-direction:column;gap:2px;font-size:14px;color:var(--mut);margin-top:auto}.fc .fc-lab input{width:100%;color:var(--ink)}.fc .fc-kmh{max-width:260px;margin-top:0}' +
    '.fc .fc-scroll{overflow-x:auto}.fc .fc-warn{border-left:3px solid var(--warn);background:var(--soft);border-radius:0 10px 10px 0;padding:8px 10px 8px 26px;margin:8px 0}' +
    '.fc p.fc-warn{padding-left:10px}.fc .fc-d{font-size:15px}';

  // el: the empty card; lang: 'zh' | 'en' | 'ja'. opts (tests): {storage, document, window, confirm, today}
  function init(el, lang, opts) {
    opts = opts || {};
    const doc = opts.document || (root && root.document), win = opts.window || root;
    if (!el || !doc) return null;
    const F = ff(), st = opts.storage === undefined ? safeLS() : opts.storage, L = pickLang(lang), t = tf(L);
    const ask = typeof opts.confirm === 'function' ? opts.confirm : m => { try { return !!win.confirm(m); } catch (e) { return false; } };
    const day = typeof opts.today === 'function' ? opts.today : today;
    const C = F && st ? F.ctx(st) : null, scoped = !!(F && st && C && C.cid && C.disc);   // captured once
    const drafts = { a: '', b: '' }, keys = {};
    let stale = false, kmhTxt = String(KMH_DEF), cur = null, P = { a: null, b: null, corrupt: false };

    if (el.classList) el.classList.add('fc');
    if (el.setAttribute) el.setAttribute('aria-labelledby', 'fcH');
    el.innerHTML = '<style>' + CSS + '</style><h2 id="fcH">' + t('title') + '</h2><p class="note">' + t('intro') + '</p>' +
      '<p class="note assume">' + t('indep') + '</p><p class="note">' + t('sep') + '</p><div id="fcScope"></div><div id="fcCur"></div>' +
      '<div id="fcSlots" class="fc-pair"></div><div id="fcCmp"></div><p class="note" id="fcSt" role="status" aria-live="polite"></p>';
    const q = s => el.querySelector(s);
    const put = (id, key, html) => { if (keys[id] === key) return; keys[id] = key; const n = q('#' + id); if (n) n.innerHTML = html; };
    const status = s => { const n = q('#fcSt'); if (n) n.textContent = s || ''; };
    function blocked() {
      if (!F) return 'noff';
      if (!st) return 'nostore';
      if (!scoped) return 'noscope';
      if (!stale && guard(F, C, st)) stale = true;
      return stale ? 'stale' : '';
    }
    function refresh() {
      const b = blocked();
      for (const s of SLOTS) { const n = q('#fcLbl' + SN(s)); if (n && typeof n.value === 'string') drafts[s] = n.value; }
      cur = scoped ? F.load(C.cid, C.disc, st) : null;
      P = scoped ? pair(C.cid, C.disc, st) : { a: null, b: null, corrupt: false };
      const fa = fpSnap(F, P.a), fb = fpSnap(F, P.b), fc = fpRec(F, cur);
      put('fcScope', J([b, P.corrupt]), (scoped ? '<p class="src">' + t('scope', esc(C.name || t('unnamed')), t('d.' + C.disc)) + '</p>' : '') +
        (b ? '<p class="fc-warn" role="alert">' + t(b) + '</p>' : '') + (P.corrupt ? '<p class="fc-warn">' + t('corrupt') + '</p>' : ''));
      put('fcCur', J([b, fc]), !scoped ? '' : '<h3>' + t('curH') + '</h3>' + (cur ? '<p>' + t('curV', fx(cur.cda, 3), ciUp(cur.cdaCi, 3), esc(cur.testDate), esc(cur.savedAt)) +
        ' · ' + qualTxt(cur, L) + (cur.setup ? ' · ' + esc(cur.setup) : '') + '</p>' : '<p class="note">' + t('curNone') + '</p>'));
      put('fcSlots', J([b, fa, fb, fc]), SLOTS.map(s => slotHtml(s, L, { snap: P[s], draft: drafts[s], canPin: !b && !!cur, canClr: !b && !!P[s] })).join(''));
      put('fcCmp', J([fa, fb]), scoped ? cmpHtml(P.a, P.b, L, kmhTxt) : '');
      return b;
    }
    const msg = (code, slot) => {
      const k = { noff: 'noff', nostore: 'nostore', noscope: 'noscope', stale: 'stale', label: 's.label', nosaved: 's.nosaved', same: 's.same', unchanged: 's.unchanged',
        changed: 's.changed', srcChanged: 's.srcChanged', storage: 's.storage', invalid: 's.invalid', empty: 's.empty' }[code] || 's.invalid';
      return t(k, SN(slot));
    };
    function doPin(slot) {
      const b = refresh();                                   // syncs the typed name into drafts, re-reads storage
      if (b) return status(t(b));
      const n = q('#fcLbl' + SN(slot)), name = cleanLabel(drafts[slot]);
      if (!name) { status(t('s.label')); if (n && n.focus) n.focus(); return; }
      if (!cur) return status(t('s.nosaved'));
      const prev = P[slot], base = { src: fpRec(F, cur), expect: fpSnap(F, prev), today: day() };
      let r = pin(slot, name, C, st, base);
      if (r.code === 'exists') {
        if (!ask(t('ask.over', SN(slot), prev.label, prev.rec.testDate, name, cur.testDate))) { refresh(); return status(t('s.kept', SN(slot))); }
        r = pin(slot, name, C, st, Object.assign({}, base, { overwrite: true }));
      }
      if (r.code === 'stale') stale = true;
      if (r.ok) { drafts[slot] = ''; if (n) n.value = ''; }
      refresh();
      status(r.ok ? t('s.pinned', SN(slot), name) : msg(r.code, slot));
    }
    function doClr(slot) {
      const b = refresh();
      if (b) return status(t(b));
      const prev = P[slot];
      if (!prev) return status(t('s.empty', SN(slot)));
      if (!ask(t('ask.clr', SN(slot), prev.label, prev.rec.testDate))) return status(t('s.kept', SN(slot)));
      const r = clearSlot(slot, C, st, { expect: fpSnap(F, prev) });
      if (r.code === 'stale') stale = true;
      refresh();
      status(r.ok ? t('s.cleared', SN(slot)) : msg(r.code, slot));
    }
    el.addEventListener('click', e => {
      const btn = e && e.target && e.target.closest ? e.target.closest('[data-fc]') : null;
      if (!btn || btn.disabled) return;
      const act = btn.getAttribute('data-fc'), slot = btn.getAttribute('data-slot');
      if (SLOTS.indexOf(slot) < 0) return;
      if (act === 'pin') doPin(slot); else if (act === 'clr') doClr(slot);
    });
    el.addEventListener('input', e => {
      const x = e && e.target;
      if (!x) return;
      if (x.id === 'fcLblA') drafts.a = x.value;
      else if (x.id === 'fcLblB') drafts.b = x.value;
      else if (x.id === 'fcKmh') {
        kmhTxt = String(x.value == null ? '' : x.value);
        const w = q('#fcW');
        if (w && P.a && P.b) w.innerHTML = wHtml(P.a, P.b, kmhTxt.trim() === '' ? NaN : Number(kmhTxt), L);
      }
    });
    // the field card saved or cleared its result in this tab (its own click handlers have run by the time the click bubbles here)
    if (doc.addEventListener) doc.addEventListener('click', e => {
      const x = e && e.target;
      if (x && x.closest && x.closest('#ffSave, #ffClr')) refresh();
    });
    // another tab switched the client / discipline or changed this client's field result or snapshots
    if (win && win.addEventListener) win.addEventListener('storage', e => {
      if (!scoped) return;
      const k = e && e.key;
      if (!k || k === 'bf.state' || k === 'bf.field.' + C.cid || k === KEY + C.cid) refresh();
    });
    refresh();
    return { lang: L, scope: scoped ? { cid: C.cid, disc: C.disc } : null, refresh, get state() { return { cur, a: P.a, b: P.b, corrupt: P.corrupt, stale }; } };
  }

  const api = { V, KEY, SLOTS, LABEL_MAX, KMH_DEF, T, tx, cleanLabel, sameData: (a, b) => sameData(ff(), a, b), validSnap: (s, cid, disc) => validSnap(ff(), s, cid, disc),
    fpSnap: s => fpSnap(ff(), s), fpRec: r => fpRec(ff(), r), pair, pin, clearSlot, compare, power, aeroW, slotHtml, cmpHtml, wHtml, reportHtml, init };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.FieldCompare = api;
})(typeof window !== 'undefined' ? window : typeof globalThis !== 'undefined' ? globalThis : this);
