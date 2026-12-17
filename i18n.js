// UI translations: 繁中 key -> [English, 日本語]
window.I18N={
  "騎乘檔案與場地風阻比較": [
    "Ride import and field comparisons",
    "走行データの読み込みと実走比較"
  ],
  "在裝置上讀取 FIT 或 CSV，對照速度、功率、坡度、踏頻與心率曲線。": [
    "Open FIT or CSV files locally and review speed, power, grade, cadence and heart rate together.",
    "端末上で FIT または CSV を読み込み、速度、パワー、勾配、ケイデンス、心拍数を比較できます。"
  ],
  "自動挑選穩定路段，確認坡度與風況後再估算 CdA。": [
    "Review suggested steady segments and confirm grade and wind before estimating CdA.",
    "自動抽出した安定区間の勾配と風の条件を確認してから CdA を推定します。"
  ],
  "保存 A、B 兩次測試，在報告比較 CdA 與同速無風下的風阻功率估值。": [
    "Save tests A and B to compare CdA and estimated aerodynamic power at the same speed in still air in the report.",
    "テスト A・B を保存し、レポートで CdA と無風・同速度での空気抵抗に要する推定パワーを比較できます。"
  ],
  "場地 CdA 估算": [
    "Field CdA estimate",
    "フィールド CdA 推定"
  ],
  "在「6 風阻測試」貼上至少 4 段平路定速騎乘的平均車速和功率，可逐段輸入順逆風速。頁面會檢查資料品質並顯示各段誤差。": [
    "Under Aero, paste average speed and power for at least four steady segments on level ground. Add headwind or tailwind per segment and review fit quality and residuals.",
    "空力テストで平坦路の定速走行 4 区間以上の平均速度とパワーを貼り付けます。区間ごとに向かい風・追い風を入力し、推定の品質と残差を確認できます。"
  ],
  "通過檢查的結果可按騎士和騎乘項目儲存，在 Fit 報告中與 3D 模型示意值分開顯示。": [
    "Save accepted results per rider and discipline. The Fit report displays these separately from the illustrative 3D model.",
    "チェックを通過した結果はライダー・種目別に保存できます。Fit レポートでは 3D モデルの参考値と分けて表示します。"
  ],
  "鏡頭校正與動態量測": [
    "Camera calibration and motion tracking",
    "カメラ校正と動作計測"
  ],
  "在「動態分析」用已知尺寸的矩形逐台校正鏡頭。可輸入鏡頭參數修正畸變，換算距離只適用於參考平面。": [
    "In Motion Analysis, calibrate each camera with a rectangle of known dimensions. Enter lens parameters to correct distortion. Distances apply only in the reference plane.",
    "動作解析で寸法の分かる長方形を使い、カメラごとに校正できます。レンズのパラメーターで歪みを補正できます。距離の換算は基準平面内に限ります。"
  ],
  "Fit 報告用同一畫格比較左右膝的側向擺幅。正面和後方分開統計，各需至少 20 個有效畫格。": [
    "The Fit report compares left and right knee excursions using matched frames. Front and rear views each require at least 20 valid frames.",
    "Fit レポートでは同じフレームで左右の膝の横振れ幅を比較します。正面・背面は別々に集計し、それぞれ有効なフレームが 20 枚以上必要です。"
  ],
  "連續記錄至少 2 分鐘，比較最初和最後 30 秒的軀幹角。每段至少需要 5 個有效踩踏週期。": [
    "Record continuously for at least two minutes to compare torso angle in the first and last 30 seconds. Each window requires five valid pedal cycles.",
    "2 分以上連続で記録すると、最初と最後の 30 秒間の体幹角を比較できます。各区間に有効なペダル回転が 5 回以上必要です。"
  ],
  "風阻模擬與 3D 掃描": [
    "Aerodynamic estimates and 3D scanning",
    "空力推定と 3D スキャン"
  ],
  "用照片或攝影機建立 3D 模型，也可匯入掃描檔。正面照片可用已知長度設定比例。": [
    "Build a 3D model from photos or cameras, or import a scan. Scale a front photo using a known length.",
    "写真やカメラから 3D モデルを作成するか、スキャンを読み込めます。正面写真は既知の長さで縮尺を設定できます。"
  ],
  "參數模型每圈取樣 24 個曲柄位置，比較不同偏航角的投影面積。CdA 與功率為示意值，未經風洞實測驗證。": [
    "The parametric model samples 24 crank positions per turn to compare projected areas at different yaw angles. CdA and power are illustrative and have not been validated in a wind tunnel.",
    "クランク 1 回転の 24 位置でモデルを計算し、ヨー角ごとの投影面積を比較します。CdA とパワーは風洞実験で検証していない参考値です。"
  ],
  "騎姿量測與比較": [
    "Posture measurement and comparison",
    "ライディングフォームの計測と比較"
  ],
  "支援三鏡頭和拍攝位置檢查。Fit 報告顯示每圈 24 個時間區間的膝角，以及頭部、肩膀、手肘和軀幹的穩定度。": [
    "Use three cameras and check their placement. The Fit report charts knee angles across 24 time intervals per cycle and describes head, shoulder, elbow and torso stability.",
    "カメラを 3 台同時に使い、撮影位置を確認できます。Fit レポートには 1 回転を時間で 24 等分した膝角度と、頭・肩・肘・体幹の安定性を表示します。"
  ],
  "在歷史紀錄中選擇同一騎士、同一項目的兩次量測，並排查看中位數、變動範圍與差值。": [
    "In History, choose two sessions for the same rider and discipline to compare medians, ranges and differences.",
    "履歴で同じライダー・種目の 2 回の計測を選び、中央値、変動範囲、差分を比較できます。"
  ],
  "查看當日各版本明細": [
    "Release details for this day",
    "この日のバージョン別の詳細"
  ],
  "過往版本": [
    "Earlier releases",
    "過去のバージョン"
  ],
  "歷史紀錄新增姿勢比較。選擇同一騎士、同一項目的兩筆紀錄，並排查看各視角的中位數、P5–P95 範圍、有效數量與差值。": [
    "Compare two saved sessions for the same rider and discipline in History. View medians, P5–P95 ranges, valid counts and differences for each camera view.",
    "履歴で同じライダー、同じ種目の記録を 2 件選び、各視点の中央値、P5–P95 の範囲、有効数と差分を比較できます。"
  ],
  "Fit 報告新增上半身姿勢穩定度。側面按圈統計軀幹角，正面與後方按畫格統計肩膀傾斜與手肘間距，只有正面顯示鼻尖位置。": [
    "Fit reports now show upper-body stability. Side views summarize torso angle by cycle. Front and rear views summarize shoulder tilt and elbow spacing by frame. Nose position is shown only from the front.",
    "Fit レポートに上半身の姿勢の安定性を追加しました。側面はペダル 1 回転ごとに体幹角、正面と背面はフレームごとに肩の傾きと肘の間隔を集計します。鼻先の位置は正面のみ表示します。"
  ],
  "歷史紀錄的差值只與同一位騎士、同一騎乘項目的前一筆紀錄比較。": [
    "History differences now use the previous saved record for the same rider and discipline only.",
    "履歴の差分は、同じライダーの同じ種目で前回保存した記録とのみ比較します。"
  ],
  "Fit 報告新增側拍膝角曲線。每圈按時間分成 24 段，可展開查看膝角中位數和有效圈數。少於 3 圈的區間留白。": [
    "Fit reports now chart side-view knee angles across 24 time intervals per pedal cycle. Expand the table for median angles and contributing cycles. Intervals with fewer than 3 cycles are left blank.",
    "Fit レポートに側面から見た膝角度のグラフを追加しました。1 回転を時間で 24 等分し、表を開くと中央値と有効な回転数を確認できます。3 回転分に満たない区間は空白になります。"
  ],
  "正面照片可用已知長度定標。3D 騎士模型每圈取樣 24 次，顯示投影面積的平均值與範圍。": [
    "Calibrate front photos with a known length. The 3D rider model samples 24 positions per turn and shows the mean and range of projected area.",
    "正面写真に既知の長さを使って縮尺を設定できます。3D ライダーモデルではペダル 1 回転につき 24 回投影面積を測り、平均と範囲を表示します。"
  ],
  "風阻結果與比較基準依客戶分開儲存。報告標明 CdA 和功率為示意值，並取消固定的安全帽減阻加成。": [
    "Aero results and baselines are saved separately for each client. Reports label CdA and power as illustrative. Fixed helmet drag reductions have been removed.",
    "空力の結果と比較基準を顧客別に保存します。レポートでは CdA とパワーを参考値と明記し、ヘルメットによる固定の抵抗低減補正を廃止しました。"
  ],
  "修正多鏡頭重複選取、切換後殘留舊資料、鏡頭位置檢查及 TT 寬度換算問題。": [
    "Fixed duplicate camera selection, stale measurements after switching cameras, camera placement checks and TT width scaling.",
    "カメラの重複選択、切り替え後に残る測定データ、カメラ位置チェック、TT の幅の換算に関する問題を修正しました。"
  ],
"公路・競賽": [
"Road · Race",
"ロード・レース"
],
"公路・耐力／休閒": [
"Road · Endurance / Leisure",
"ロード・エンデュランス／レジャー"
],
"計時車 TT（UCI）": [
"Time trial TT (UCI)",
"タイムトライアル TT（UCI）"
],
"鐵人三項": [
"Triathlon",
"トライアスロン"
],
"登山車／礫石": [
"MTB / Gravel",
"MTB／グラベル"
],
"膝角・下死點（最大伸展）": [
"Knee angle · BDC (max extension)",
"膝角度・下死点（最大伸展）"
],
"膝蓋太彎，坐墊可能偏低": [
"Knee too bent, saddle may be low",
"膝が曲がりすぎ、サドルが低い可能性"
],
"腿伸太直，坐墊可能偏高": [
"Leg too straight, saddle may be high",
"脚が伸びすぎ、サドルが高い可能性"
],
"膝角・上死點（最小屈曲）": [
"Knee angle · TDC (min flexion)",
"膝角度・上死点（最小屈曲）"
],
"膝蓋太擠，坐墊偏低或曲柄偏長": [
"Knee too cramped: saddle low or cranks long",
"膝が詰まりすぎ：サドルが低いかクランクが長い"
],
"上死點偏開": [
"TDC fairly open",
"上死点でやや開き気味"
],
"髖角・最小（上死點閉合）": [
"Hip angle · min (closed at TDC)",
"股関節角度・最小（上死点で閉じる）"
],
"髖部太閉合，容易壓迫、出力受限": [
"Hip too closed: compression, limited power",
"股関節が閉じすぎ：圧迫・出力低下の恐れ"
],
"髖角開，姿勢偏直立": [
"Hip open, posture fairly upright",
"股関節が開き、姿勢がやや起き気味"
],
"軀幹角（對水平）": [
"Torso angle (to horizontal)",
"体幹角度（水平に対して）"
],
"姿勢太低，把手可能太低或太遠": [
"Too low: bars may be too low or far",
"低すぎ：ハンドルが低い／遠い可能性"
],
"姿勢太高，把手可能太高或太近": [
"Too high: bars may be too high or close",
"高すぎ：ハンドルが高い／近い可能性"
],
"肩角（軀幹–上臂）": [
"Shoulder angle (torso–upper arm)",
"肩角度（体幹–上腕）"
],
"手臂太收，reach 偏短": [
"Arms too tucked, reach short",
"腕が縮こまり、リーチが短い"
],
"手臂前伸過多，reach 偏長": [
"Arms overextended, reach long",
"腕が伸びすぎ、リーチが長い"
],
"肘角": [
"Elbow angle",
"肘角度"
],
"手肘彎太多，reach 偏短": [
"Elbows too bent, reach short",
"肘が曲がりすぎ、リーチが短い"
],
"手臂太直，reach 偏長或把手太低": [
"Arms too straight: reach long or bars low",
"腕が伸びすぎ：リーチが長いかハンドルが低い"
],
"踝關節活動範圍": [
"Ankle range of motion",
"足首の可動域"
],
"腳踝很少動作": [
"Very little ankle movement",
"足首がほとんど動いていない"
],
"腳踝動作過大，可能在補償坐墊高度": [
"Too much ankle movement, may be compensating saddle height",
"足首の動きが大きすぎ、サドル高を補っている可能性"
],
"KOPS：膝蓋前緣相對踏板軸（3 點鐘）": [
"KOPS: front of knee vs pedal spindle (3 o'clock)",
"KOPS：膝前縁とペダル軸（3時）"
],
"膝蓋在踏板軸後方": [
"Knee behind pedal spindle",
"膝がペダル軸より後ろ"
],
"膝蓋在踏板軸前方": [
"Knee ahead of pedal spindle",
"膝がペダル軸より前"
],
"踏頻": [
"Cadence",
"ケイデンス"
],
"車架與曲柄": [
"Frame & cranks",
"フレームとクランク"
],
"有效座管角度": [
"Effective seat tube angle",
"実効シート角"
],
"車架 Reach": [
"Frame reach",
"フレームリーチ"
],
"車架 Stack": [
"Frame stack",
"フレームスタック"
],
"曲柄長度": [
"Crank length",
"クランク長"
],
"坐墊": [
"Saddle",
"サドル"
],
"坐墊高度（BB 至坐墊）": [
"Saddle height (BB to saddle)",
"サドル高（BB〜サドル）"
],
"坐墊後移": [
"Saddle setback",
"サドルセットバック"
],
"坐墊參考點後移": [
"Saddle reference point setback",
"サドル基準点セットバック"
],
"坐墊角度（正值＝上仰）": [
"Saddle angle (+ = nose up)",
"サドル角度（＋＝前上がり）"
],
"踏板至坐墊最大距離（C＋曲柄）": [
"Max pedal-to-saddle (C + crank)",
"ペダル〜サドル最大距離（C＋クランク）"
],
"坐墊參考點至龍頭距離": [
"Saddle reference point to stem",
"サドル基準点〜ステム距離"
],
"把手": [
"Handlebar",
"ハンドル"
],
"把手 Reach（自坐墊）": [
"Handlebar reach (from saddle)",
"ハンドルリーチ（サドルから）"
],
"把手 Drop（坐墊高於把手）": [
"Handlebar drop (saddle above bar)",
"ハンドルドロップ（サドルとの落差）"
],
"把手直線距離（自坐墊鼻）": [
"Handlebar direct distance (from saddle nose)",
"ハンドル直線距離（サドル先端から）"
],
"把手 Reach（自 BB）": [
"Handlebar reach (from BB)",
"ハンドルリーチ（BBから）"
],
"把手 Stack（自 BB）": [
"Handlebar stack (from BB)",
"ハンドルスタック（BBから）"
],
"握把": [
"Grips / hoods",
"グリップ／ブラケット"
],
"把手寬度": [
"Handlebar width",
"ハンドル幅"
],
"握把 Reach（自 BB）": [
"Grip reach (from BB)",
"グリップリーチ（BBから）"
],
"握把 Reach（自坐墊）": [
"Grip reach (from saddle)",
"グリップリーチ（サドルから）"
],
"握把直線距離（自坐墊中心）": [
"Grip direct distance (from saddle centre)",
"グリップ直線距離（サドル中心から）"
],
"握把 Drop": [
"Grip drop",
"グリップドロップ"
],
"握把 Reach（自把手）": [
"Grip reach (from handlebar)",
"グリップリーチ（ハンドルから）"
],
"計時車／鐵人休息把": [
"TT / tri aerobars",
"TT／トライ用DHバー"
],
"墊肘 Stack（BB 至墊肘中心，垂直）": [
"Pad stack (BB to pad centre, vertical)",
"パッドスタック（BB〜パッド中心、垂直）"
],
"墊肘 Reach（BB 至墊肘中心，水平）": [
"Pad reach (BB to pad centre, horizontal)",
"パッドリーチ（BB〜パッド中心、水平）"
],
"延伸把前端距 BB（水平，UCI 量法）": [
"Extension front from BB (horizontal, UCI method)",
"エクステンション先端〜BB（水平、UCI計測法）"
],
"延伸把最高點高於墊肘": [
"Extension highest point above pad",
"エクステンション最高点のパッドからの高さ"
],
"延伸把上揚角度": [
"Extension tilt angle",
"エクステンション上向き角度"
],
"墊肘寬度（中到中）": [
"Pad width (centre to centre)",
"パッド幅（芯々）"
],
"坐墊鼻端在 BB 垂線後方": [
"Saddle nose behind BB vertical",
"サドル先端のBB垂線からの後退量"
],
"坐墊高於墊肘（落差）": [
"Saddle above pads (drop)",
"サドルとパッドの落差"
],
"姓名": [
"Name",
"氏名"
],
"量測日期": [
"Measurement date",
"計測日"
],
"身高": [
"Height",
"身長"
],
"體重": [
"Weight",
"体重"
],
"跨高（胯下到地面）": [
"Inseam (crotch to floor)",
"股下（股〜床）"
],
"大轉子高（大腿外側凸骨到地面）": [
"Greater trochanter height (to floor)",
"大転子高（床まで）"
],
"軀幹長（胸骨上緣到胯下）": [
"Torso length (sternal notch to crotch)",
"体幹長（胸骨上端〜股）"
],
"手臂長（肩峰到握拳中心）": [
"Arm length (acromion to fist centre)",
"腕の長さ（肩峰〜握りこぶし中心）"
],
"肩寬（左右肩峰）": [
"Shoulder width (acromion to acromion)",
"肩幅（左右の肩峰）"
],
"坐骨寬": [
"Sit bone width",
"坐骨幅"
],
"腳長": [
"Foot length",
"足長"
],
"未命名客戶": [
"Unnamed client",
"名称未設定のクライアント"
],
"側面：": [
"Side: ",
"側面："
],
"正面：": [
"Front: ",
"正面："
],
"　": [
"  ",
"　"
],
"（°）": [
" (°)",
"（°）"
],
"（": [
" (",
"（"
],
"）": [
")",
"）"
],
"<div class=\"fr fr2\"><label for=\"r_flex\">柔軟度（坐姿體前彎）</label><select id=\"r_flex\"><option value=\"low\">差：碰不到腳尖</option><option value=\"mid\">普通：剛好碰到</option><option value=\"high\">好：手掌可貼地</option></select></div>": [
"<div class=\"fr fr2\"><label for=\"r_flex\">Flexibility (sit-and-reach)</label><select id=\"r_flex\"><option value=\"low\">Poor: can't reach toes</option><option value=\"mid\">Average: just touch toes</option><option value=\"high\">Good: palms flat on floor</option></select></div>",
"<div class=\"fr fr2\"><label for=\"r_flex\">柔軟性（長座体前屈）</label><select id=\"r_flex\"><option value=\"low\">低い：つま先に届かない</option><option value=\"mid\">普通：ちょうど届く</option><option value=\"high\">高い：手のひらが床につく</option></select></div>"
],
"<label for=\"r_notes\" style=\"display:block;margin-top:10px;font-size:15px\">傷痛、騎乘目標、鞋與卡踏備註</label><textarea id=\"r_notes\">": [
"<label for=\"r_notes\" style=\"display:block;margin-top:10px;font-size:15px\">Injuries, riding goals, shoes & cleat notes</label><textarea id=\"r_notes\">",
"<label for=\"r_notes\" style=\"display:block;margin-top:10px;font-size:15px\">ケガ・目標・シューズとクリートのメモ</label><textarea id=\"r_notes\">"
],
"坐墊高度・LeMond（跨高×0.883）": [
"Saddle height · LeMond (inseam×0.883)",
"サドル高・LeMond（股下×0.883）"
],
"BB 中心到坐墊頂。目前 ": [
"BB centre to saddle top. Current ",
"BB中心〜サドル上面。現在 "
],
" mm（差 ": [
" mm (diff ",
" mm（差 "
],
"坐墊高度・Hamley 109%": [
"Saddle height · Hamley 109%",
"サドル高・Hamley 109%"
],
"跨高×1.09 為踏板到坐墊，再扣曲柄 ": [
"Inseam×1.09 = pedal to saddle, minus crank ",
"股下×1.09＝ペダル〜サドル、クランク "
],
" mm 換成 BB 到坐墊": [
" mm to get BB to saddle",
" mm を引いて BB〜サドルに換算"
],
"坐墊高度・Ferrer-Roca（跨高×108.6–110.4%）": [
"Saddle height · Ferrer-Roca (inseam×108.6–110.4%)",
"サドル高・Ferrer-Roca（股下×108.6–110.4%）"
],
"研究建議的踏板到坐墊距離，已扣曲柄換成 BB 到坐墊（JSCR 2012）": [
"Research-recommended pedal-to-saddle, converted to BB-to-saddle minus crank (JSCR 2012)",
"研究推奨のペダル〜サドル距離をクランク分引いてBB〜サドルに換算（JSCR 2012）"
],
"坐墊高度・Holmes": [
"Saddle height · Holmes",
"サドル高・Holmes"
],
"靜態膝屈 25–35°": [
"Static knee flexion 25–35°",
"静的膝屈曲 25–35°"
],
"靜態量測；動態量測約多 8°，對應本軟體動態膝角約 137–147°（Bini & Hume 2016）": [
"Static measurement; dynamic reads ~8° more, i.e. about 137–147° dynamic knee angle here (Bini & Hume 2016)",
"静的計測。動的では約8°大きく、本ソフトの動的膝角約137–147°に相当（Bini & Hume 2016）"
],
"車架尺寸（中心到頂）": [
"Frame size (centre to top)",
"フレームサイズ（C-T）"
],
"LeMond：跨高×0.665": [
"LeMond: inseam×0.665",
"LeMond：股下×0.665"
],
"建議曲柄長度": [
"Suggested crank length",
"推奨クランク長"
],
"依跨高的傳統參考；髖角太閉合時可再縮短": [
"Traditional reference from inseam; go shorter if hip angle is too closed",
"股下からの従来目安。股関節が閉じすぎなら短めに"
],
"坐墊高度・大轉子 97%": [
"Saddle height · trochanter 97%",
"サドル高・大転子 97%"
],
"坐墊高＋曲柄約等於大轉子高的 95–99%（Holliday & Swart 2021），已扣曲柄": [
"Saddle height + crank ≈ 95–99% of trochanter height (Holliday & Swart 2021), crank subtracted",
"サドル高＋クランク ≈ 大転子高の95–99%（Holliday & Swart 2021）、クランク分を差し引き済み"
],
"上管＋龍頭（LeMond）": [
"Top tube + stem (LeMond)",
"トップチューブ＋ステム（LeMond）"
],
"(軀幹＋手臂)÷2＋4 cm，屬傳統水平上管概念": [
"(torso + arm) ÷ 2 + 4 cm, classic horizontal top tube concept",
"（体幹＋腕）÷2＋4 cm、従来のホリゾンタルトップチューブの考え方"
],
"約等於肩峰寬，目前 ": [
"About shoulder (acromion) width, current ",
"肩峰幅とほぼ同じ。現在 "
],
" mm（中到中）": [
" mm (c-c)",
" mm（芯々）"
],
"坐墊寬度": [
"Saddle width",
"サドル幅"
],
"坐骨寬＋20–30 mm；姿勢越前傾可越窄": [
"Sit bone width + 20–30 mm; narrower as you lean further forward",
"坐骨幅＋20–30 mm。前傾が深いほど細めでも可"
],
"坐墊與把手落差": [
"Saddle-to-bar drop",
"サドルとハンドルの落差"
],
"依柔軟度的起始值，目前 Drop E＝": [
"Starting value by flexibility, current drop E = ",
"柔軟性に応じた初期値。現在のドロップ E＝"
],
"卡踏位置": [
"Cleat position",
"クリート位置"
],
"較後置": [
"Further back",
"やや後ろ"
],
"腳掌球下": [
"Under ball of foot",
"母趾球の下"
],
"第一蹠骨球位於踏板軸正上方或略前": [
"1st metatarsal head directly over the pedal spindle or slightly ahead",
"第1中足骨頭がペダル軸の真上かやや前"
],
"；TT 常把卡踏後移以減輕小腿負擔": [
"; TT riders often move cleats back to unload the calves",
"。TTではふくらはぎの負担軽減のためクリートを後ろにすることが多い"
],
"<p class=\"note\">輸入跨高、軀幹、手臂、肩寬後，這裡會顯示起始尺寸。</p>": [
"<p class=\"note\">Enter inseam, torso, arm and shoulder width to see starting dimensions here.</p>",
"<p class=\"note\">股下・体幹・腕・肩幅を入力すると、ここに初期寸法が表示されます。</p>"
],
"參考值（AI 量踝關節誤差大）": [
"Reference only (AI ankle error is large)",
"参考値（AIの足首計測は誤差大）"
],
"範圍內": [
"In range",
"範囲内"
],
"略後": [
"Slightly back",
"やや後ろ"
],
"略前": [
"Slightly forward",
"やや前"
],
"略低": [
"Slightly low",
"やや低い"
],
"略高": [
"Slightly high",
"やや高い"
],
"偏後": [
"Too far back",
"後ろすぎ"
],
"偏前": [
"Too far forward",
"前すぎ"
],
"偏低": [
"Too low",
"低すぎ"
],
"偏高": [
"Too high",
"高すぎ"
],
"即時": [
"Live",
"リアルタイム"
],
"目前畫面的瞬時角度。按「開始記錄」逐圈統計下死點、上死點與 KOPS。": [
"Instant angles of the current frame. Press \"Start recording\" to collect BDC, TDC and KOPS per pedal stroke.",
"現在の画面の瞬間角度。「記録開始」を押すと1回転ごとに下死点・上死点・KOPSを集計します。"
],
"範例數據": [
"Sample data",
"サンプルデータ"
],
"這是示範用的範例數據，完成第一次記錄後就會取代。": [
"This is sample data for demonstration; it is replaced after your first recording.",
"デモ用のサンプルデータです。最初の記録後に置き換わります。"
],
" 圈": [
" strokes",
" 回転"
],
"手動標點": [
"Manual points",
"手動ポイント"
],
"貼紙模式・": [
"Sticker mode · ",
"シール モード・"
],
"AI 模式（膝、髖誤差約 ±3–6°）・": [
"AI mode (knee/hip error about ±3–6°) · ",
"AIモード（膝・股関節の誤差 約±3–6°）・"
],
"記錄時間 ": [
"Recorded ",
"記録時刻 "
],
" 秒）": [
" s)",
" 秒）"
],
"・": [
" · ",
"・"
],
"・下死點膝角一致性 ±": [
" · BDC knee consistency ±",
"・下死点膝角の一貫性 ±"
],
"・圈數偏少，建議記錄 10 圈以上": [
" · Few strokes, record 10+ strokes",
" ・回転数が少ないため10回転以上の記録を推奨"
],
"・手動校正：": [
" · Manual correction: ",
"・手動補正："
],
"、": [
", ",
"、"
],
"尚無資料": [
"No data yet",
"データなし"
],
"膝角（即時）": [
"Knee angle (live)",
"膝角度（リアルタイム）"
],
"髖角（即時）": [
"Hip angle (live)",
"股関節角度（リアルタイム）"
],
"軀幹角": [
"Torso angle",
"体幹角度"
],
"肩角": [
"Shoulder angle",
"肩角度"
],
"</div><div class=\"ms\"><span>建議 ": [
"</div><div class=\"ms\"><span>Target ",
"</div><div class=\"ms\"><span>推奨 "
],
"：": [
": ",
"："
],
"AI 模型載入中…": [
"Loading AI model…",
"AIモデルを読み込み中…"
],
"AI 模型就緒。": [
"AI model ready.",
"AIモデル準備完了。"
],
"AI 模型載入失敗：": [
"AI model failed to load: ",
"AIモデルの読み込みに失敗："
],
"。請確認網路連線後重新整理。": [
". Check your connection and reload.",
"。接続を確認して再読み込みしてください。"
],
"攝影機 ": [
"Camera ",
"カメラ "
],
"<option value=\"\">預設攝影機</option>": [
"<option value=\"\">Default camera</option>",
"<option value=\"\">既定のカメラ</option>"
],
"無法使用攝影機": [
"Camera unavailable",
"カメラを使用できません"
],
"這個頁面所在的環境不允許開啟鏡頭（例如嵌在 Claude 裡的預覽）。請用本機版（在 Chrome 或 Edge 開啟 index.html），或改用「上傳側拍影片」。": [
"This page's environment does not allow the camera (e.g. a preview embedded in Claude). Use the local version (open index.html in Chrome or Edge), or use \"Upload side video\".",
"このページの環境ではカメラを使用できません（Claude内のプレビューなど）。ローカル版（Chrome／Edgeでindex.htmlを開く）を使うか、「側面動画をアップロード」を利用してください。"
],
"關閉攝影機": [
"Turn camera off",
"カメラをオフ"
],
"攝影機已開啟：開始穩定踩踏後，按下方紅色「開始記錄」，踩約 30 秒再按「停止記錄」。": [
"Camera on: once pedalling steadily, press the red \"Start recording\" below, ride about 30 s, then press \"Stop recording\".",
"カメラ起動：安定してペダリングしたら下の赤い「記録開始」を押し、約30秒こいで「記録停止」を押してください。"
],
"攝影機開啟失敗": [
"Could not open camera",
"カメラを開けませんでした"
],
"在 Claude 裡開啟的頁面不能使用鏡頭。請到桌面 BikeFit 資料夾雙擊 Start-BikeFit.bat，用瀏覽器開啟本機版。": [
"Pages opened inside Claude cannot use the camera. Double-click Start-BikeFit.bat in the BikeFit folder on your desktop to open the local version.",
"Claude内で開いたページはカメラを使えません。デスクトップのBikeFitフォルダにあるStart-BikeFit.batをダブルクリックしてローカル版を開いてください。"
],
"瀏覽器不允許直接開啟的檔案使用鏡頭。請改為雙擊同資料夾的 Start-BikeFit.bat 啟動。": [
"The browser does not allow files opened directly to use the camera. Double-click Start-BikeFit.bat in the same folder instead.",
"直接開いたファイルではカメラを使えません。同じフォルダのStart-BikeFit.batをダブルクリックして起動してください。"
],
"鏡頭權限被拒絕。請點網址列左側的鎖頭圖示，把「攝影機」改為允許後重新整理；也請確認 Windows 設定 > 隱私權與安全性 > 相機 中已允許「讓應用程式存取相機」與「讓桌面應用程式存取相機」。": [
"Camera permission denied. Click the lock icon left of the address bar, allow \"Camera\", then reload; also check Windows Settings > Privacy & security > Camera allows \"Let apps access your camera\" and \"Let desktop apps access your camera\".",
"カメラの許可が拒否されました。アドレスバー左の鍵アイコンで「カメラ」を許可して再読み込みしてください。Windowsの 設定 > プライバシーとセキュリティ > カメラ で「アプリにカメラへのアクセスを許可」と「デスクトップアプリにカメラへのアクセスを許可」も確認してください。"
],
"攝影機正被其他程式使用（例如視訊會議或相機 App），請先關閉該程式再試。": [
"The camera is being used by another program (e.g. a video call or the Camera app). Close it and try again.",
"カメラが他のプログラム（ビデオ会議やカメラアプリなど）で使用中です。閉じてから再試行してください。"
],
"找不到攝影機，請確認已接上並在上方選單選擇正確的攝影機。": [
"No camera found. Check it is connected and choose the right camera in the menu above.",
"カメラが見つかりません。接続を確認し、上のメニューで正しいカメラを選んでください。"
],
"開啟攝影機": [
"Turn camera on",
"カメラをオン"
],
"攝影機已關閉": [
"Camera is off",
"カメラはオフです"
],
"按「開啟攝影機」重新開始，或上傳側拍影片。": [
"Press \"Turn camera on\" to start again, or upload a side video.",
"「カメラをオン」で再開するか、側面動画をアップロードしてください。"
],
"攝影機已關閉。": [
"Camera turned off.",
"カメラをオフにしました。"
],
"這段影片無法播放": [
"This video can't be played",
"この動画は再生できません"
],
"瀏覽器解不開這個影片格式。iPhone 拍的 .mov 常用 HEVC 編碼：可在 iPhone「設定 > 相機 > 格式」改成「最相容」後重拍，或直接在 iPhone 上用 Safari 開啟網站分析；電腦上也可以先用 Edge 試試。": [
"The browser can't decode this video format. iPhone .mov files often use HEVC: set iPhone Settings > Camera > Formats to \"Most Compatible\" and record again, or open the site in Safari on the iPhone; on a computer you can also try Edge.",
"ブラウザがこの動画形式をデコードできません。iPhoneの.movはHEVCが多いため、iPhoneの 設定 > カメラ > フォーマット を「互換性優先」にして撮り直すか、iPhoneのSafariでサイトを開いて解析してください。パソコンではEdgeも試せます。"
],
"影片無法播放：": [
"Video can't be played: ",
"動画を再生できません："
],
"影片已載入：按下方「分析整段影片」，跑完會自動出結果。": [
"Video loaded: press \"Analyze whole video\" below; results appear when it finishes.",
"動画を読み込みました：下の「動画全体を解析」を押すと、終了後に結果が出ます。"
],
"影片已載入：": [
"Video loaded: ",
"動画を読み込みました："
],
"。按「分析整段影片」自動逐圈分析。": [
". Press \"Analyze whole video\" to analyze stroke by stroke.",
"。「動画全体を解析」で1回転ずつ自動解析します。"
],
"暫停": [
"Pause",
"一時停止"
],
"播放": [
"Play",
"再生"
],
"停止記錄": [
"Stop recording",
"記録停止"
],
"軀幹 ": [
"Torso ",
"体幹 "
],
"開始記錄": [
"Start recording",
"記録開始"
],
"偵測到的完整踩踏圈數不足（": [
"Not enough complete pedal strokes detected (",
"検出された完全な回転数が不足しています（"
],
" 圈），請確認整個腳與踏板都在畫面中，並記錄更久一點。": [
" strokes). Make sure the whole foot and pedal are in frame and record longer.",
" 回転）。足とペダル全体が画面に入っているか確認し、もう少し長く記録してください。"
],
"完成：分析 ": [
"Done: analyzed ",
"完了："
],
"＋正面 ": [
" + front ",
" ＋正面 "
],
" 格": [
" frames",
" フレーム"
],
"。到「Fit 報告」查看調整建議。": [
". See \"Fit report\" for adjustment suggestions.",
" を解析。「Fitレポート」で調整提案を確認してください。"
],
"畫面中找不到騎士，請調整鏡頭讓全身入鏡。": [
"No rider found in frame. Adjust the camera so the whole body is visible.",
"画面にライダーが見つかりません。全身が映るようカメラを調整してください。"
],
"貼紙 ": [
"Stickers ",
"シール "
],
"（未偵測到的用 AI 補）": [
" (missing ones filled by AI)",
"（未検出分はAIで補完）"
],
"膝角": [
"Knee",
"膝"
],
"髖角": [
"Hip",
"股関節"
],
"軀幹": [
"Torso",
"体幹"
],
"（即時）</span><b>": [
" (live)</span><b>",
"（リアルタイム）</span><b>"
],
"記錄中 ": [
"Recording ",
"記録中 "
],
"記錄中": [
"Recording",
"記録中"
],
"記錄中… ": [
"Recording… ",
"記録中… "
],
"左": [
"Left",
"左"
],
"右": [
"Right",
"右"
],
"側・已完成 ": [
" side · completed ",
"側・完了 "
],
"下死點膝角 ": [
"BDC knee angle ",
"下死点の膝角度 "
],
"坐墊高度 ": [
"Saddle height ",
"サドル高を "
],
"降低": [
"lower",
"下げる"
],
"升高": [
"raise",
"上げる"
],
" 約 ": [
" by about ",
" 約 "
],
"°，建議 ": [
"°, target ",
"°、推奨 "
],
"°。": [
"°.",
"°。"
],
"以 ": [
"Converted using ",
"目標 "
],
"° 為目標換算": [
"° as the target",
"° で換算"
],
"（用一般腿長估算）": [
" (estimated from typical leg proportions)",
"（一般的な脚の比率で推定）"
],
"。每次調整不超過 5 mm，騎 2–3 次再複測。": [
". Adjust no more than 5 mm at a time; ride 2–3 times before re-testing.",
"。1回の調整は5 mm以内、2〜3回乗ってから再計測してください。"
],
"坐墊高度合適": [
"Saddle height is good",
"サドル高は適正"
],
"°，在建議範圍內。": [
"°, within the target range.",
"°、推奨範囲内です。"
],
"上死點膝蓋偏擠": [
"Knee cramped at TDC",
"上死点で膝が詰まっている"
],
"上死點膝角 ": [
"TDC knee angle ",
"上死点の膝角度 "
],
"°（建議 ≥": [
"° (target ≥",
"°（推奨 ≥"
],
"°）。": [
"°).",
"°）。"
],
"若坐墊高度已合適，代表曲柄相對偏長，可考慮再短 2.5–5 mm（目前 ": [
"If saddle height is already right, the cranks are relatively long; consider 2.5–5 mm shorter (currently ",
"サドル高が適正なら、クランクが相対的に長いため2.5〜5 mm短くすることを検討（現在 "
],
" mm）。": [
" mm).",
" mm）。"
],
"髖角過度閉合": [
"Hip angle too closed",
"股関節が閉じすぎ"
],
"最小髖角 ": [
"Minimum hip angle ",
"最小股関節角度 "
],
"優先升高把手或縮短 reach；": [
"First raise the bars or shorten reach; ",
"まずハンドルを上げるかリーチを短く。"
],
"可把墊肘升高、或坐墊前移並同步升高，維持髖角開放": [
"Raise the pads, or move the saddle forward and up together, to keep the hip open",
"パッドを上げる、またはサドルを前に出して同時に上げ、股関節を開いた状態に保つ"
],
"（注意 UCI 坐墊後移 50 mm 規定）": [
" (mind the UCI 50 mm saddle setback rule)",
"（UCIのサドル後退50 mm規定に注意）"
],
"。": [
".",
"。"
],
"也可考慮更短的曲柄。": [
"Shorter cranks are also an option.",
"より短いクランクも選択肢です。"
],
"注意 UCI 坐墊後移限制": [
"Mind the UCI saddle setback limit",
"UCIのサドル後退制限に注意"
],
"建議前移後坐墊鼻端只在 BB 垂線後方 ": [
"After moving forward, the saddle nose would be only ",
"前に出すとサドル先端はBB垂線から "
],
" mm，低於 UCI 規定的 50 mm。": [
" mm behind the BB vertical, under the UCI minimum of 50 mm.",
" mm 後ろとなり、UCI規定の50 mmを下回ります。"
],
"可改用短鼻 TT 坐墊、申請身材特例，或只前移到 50 mm 並把卡踏後移。": [
"Use a short-nose TT saddle, apply for the morphological exemption, or move forward only to 50 mm and move cleats back.",
"ショートノーズのTTサドルを使う、体格による特例を申請する、または50 mmまで前に出しクリートを後ろにしてください。"
],
"後移": [
" back",
"を後ろへ"
],
"前移": [
" forward",
"を前へ"
],
"3 點鐘時膝蓋在踏板軸": [
"At 3 o'clock the knee is ",
"3時の位置で膝はペダル軸の"
],
"前方 ": [
"ahead of the spindle by ",
"前方 "
],
"後方 ": [
"behind the spindle by ",
"後方 "
],
" mm，建議 ": [
" mm, target ",
" mm、推奨 "
],
" 至 ": [
" to ",
" 〜 "
],
" mm。": [
" mm.",
" mm。"
],
"KOPS 沒有經過科學驗證（Holliday & Swart 2021），只當起始參考，最終以舒適與出力為準。坐墊移動後到把手的距離也會跟著改變，已計入下方建議值。": [
"KOPS is not scientifically validated (Holliday & Swart 2021); use it only as a starting point and let comfort and power decide. Moving the saddle also changes the distance to the bars, which is included in the suggestions below.",
"KOPSは科学的に検証されていません（Holliday & Swart 2021）。出発点として使い、最終的には快適さと出力で判断してください。サドルを動かすとハンドルまでの距離も変わり、下の提案値に反映済みです。"
],
"坐墊前後位置合適": [
"Saddle fore-aft is good",
"サドル前後位置は適正"
],
" mm，在建議範圍內。": [
" mm, within the target range.",
" mm、推奨範囲内です。"
],
"軀幹角 ": [
"Torso angle ",
"体幹角度 "
],
"°（建議 ": [
"° (target ",
"°（推奨 "
],
"°）": [
"°)",
"°）"
],
"肘角 ": [
"Elbow angle ",
"肘角度 "
],
"肩角 ": [
"Shoulder angle ",
"肩角度 "
],
"°，上臂接近垂直）": [
"°, upper arm near vertical)",
"°、上腕はほぼ垂直）"
],
"°，可調延伸把角度或長度）": [
"°; adjust extension angle or length)",
"°、エクステンションの角度や長さで調整）"
],
"墊肘": [
"Pads ",
"パッドを"
],
"，": [
", ",
"、"
],
"；": [
"; ",
"；"
],
"TT 姿勢以墊肘 stack／reach 調整為主（墊片、墊肘座前後孔位）；延伸把會跟著移動，調整後請確認 UCI 長度限制。": [
"TT position is tuned mainly by pad stack/reach (spacers, pad mount holes); the extensions move with them, so re-check UCI length limits after adjusting.",
"TTポジションは主にパッドのスタック／リーチ（スペーサー、パッド台座の穴位置）で調整します。エクステンションも一緒に動くため、調整後はUCIの長さ制限を確認してください。"
],
"休息把姿勢建議": [
"Aerobar position suggestion",
"DHバーポジションの提案"
],
"肘角主要由延伸把角度與長度決定。": [
"Elbow angle is mainly set by extension angle and length.",
"肘角度は主にエクステンションの角度と長さで決まります。"
],
" mm（墊圈或龍頭角度）": [
" mm (spacers or stem angle)",
" mm（スペーサーまたはステム角度）"
],
"加長": [
"lengthen",
"長くする"
],
"縮短": [
"shorten",
"短くする"
],
" mm（龍頭長度）": [
" mm (stem length)",
" mm（ステム長）"
],
"龍頭每 10 mm 長度約改變 reach 10 mm；換負角度龍頭也會同時改變高度，請一併確認。": [
"Each 10 mm of stem length changes reach by about 10 mm; a negative-angle stem also changes height, so check both.",
"ステム長10 mmでリーチは約10 mm変わります。マイナス角のステムは高さも変わるので両方確認してください。"
],
"休息把位置合適": [
"Aerobar position is good",
"DHバーの位置は適正"
],
"把手位置合適": [
"Handlebar position is good",
"ハンドル位置は適正"
],
"°、肘角 ": [
"°, elbow ",
"°、肘 "
],
"° 都在建議範圍內。": [
"° are both within target range.",
"° ともに推奨範囲内です。"
],
"腳踝動作偏大": [
"Ankle movement is large",
"足首の動きが大きい"
],
"踝關節活動 ": [
"Ankle range ",
"足首の可動域 "
],
"常見於坐墊偏高時用腳尖補償，或卡踏太前。先處理坐墊高度，再複測。": [
"Often from pointing the toes to compensate a high saddle, or cleats too far forward. Fix saddle height first, then re-test.",
"サドルが高いのをつま先で補っているか、クリートが前すぎることが多いです。まずサドル高を直してから再計測してください。"
],
"把手寬度可考慮": [
"Consider handlebar width: ",
"ハンドル幅の検討："
],
"加寬": [
"wider",
"広く"
],
"縮窄": [
"narrower",
"狭く"
],
"約 ": [
"about ",
"約 "
],
"肩寬 ": [
"Shoulder width ",
"肩幅 "
],
" cm、目前把寬 ": [
" cm, current bar width ",
" cm、現在のハンドル幅 "
],
"公路車把寬接近肩峰寬最常見；追求空力可略窄。": [
"Road bar width close to acromion width is most common; slightly narrower for aero.",
"ロードのハンドル幅は肩峰幅に近いのが一般的。エアロ重視ならやや狭くても可。"
],
"接近邊界，建議用貼紙模式複測": [
"Near the limit, re-test with sticker mode",
"境界付近：シールモードで再計測を推奨"
],
" 略超出建議範圍，但差距在 AI 量測誤差（約 3–6°）內。": [
" is slightly outside the target range, but within AI measurement error (about 3–6°).",
" が推奨範囲をわずかに外れていますが、AI計測誤差（約3–6°）の範囲内です。"
],
"貼上螢光綠貼紙、確認鏡頭與車身垂直後再錄一次，若仍超出再調整。": [
"Apply neon green stickers, make sure the camera is perpendicular to the bike, and record again; adjust only if still outside.",
"蛍光グリーンのシールを貼り、カメラが車体と垂直か確認して再記録してください。それでも外れる場合に調整します。"
],
"坐墊角度確認": [
"Check saddle angle",
"サドル角度の確認"
],
"目前 ": [
"Currently ",
"現在 "
],
"多數騎士在 0 至 −3° 之間較穩定，過度上仰易壓迫，過度前傾手部負擔增加。": [
"Most riders are most stable between 0 and −3°; too much nose-up causes pressure, too much nose-down loads the hands.",
"多くのライダーは0〜−3°で安定します。前上がりすぎは圧迫、前下がりすぎは手の負担が増えます。"
],
"≥ 50 mm（身材特例可申請放寬）": [
"≥ 50 mm (morphological exemption possible)",
"≥ 50 mm（体格による特例申請可）"
],
"延伸把前端距 BB（水平）": [
"Extension front from BB (horizontal)",
"エクステンション先端〜BB（水平）"
],
" mm（身高類別 ": [
" mm (height category ",
" mm（身長区分 "
],
"需填身高": [
"Height required",
"身長の入力が必要"
],
"坐墊高度以膝屈 25–30° 為佳；坐墊高度改 5% 會讓膝關節動作改變約 35%": [
"Saddle height best at 25–30° knee flexion; a 5% saddle height change alters knee motion by about 35%",
"サドル高は膝屈曲25–30°が最適。サドル高を5%変えると膝の動きが約35%変化"
],
"動態膝屈 30–40°（＝膝角 140–150°）；106–109% 跨高法有 26% 的人不在此範圍，建議 108.6–110.4%": [
"Dynamic knee flexion 30–40° (= knee angle 140–150°); with the 106–109% inseam method 26% of riders fall outside this, 108.6–110.4% recommended",
"動的膝屈曲30–40°（＝膝角140–150°）。股下106–109%法では26%がこの範囲外、108.6–110.4%を推奨"
],
"6 點鐘靜態比動態：膝角小 8°、踝角小 8°、髖角大 5°，靜態與動態標準不能混用": [
"Static vs dynamic at 6 o'clock: knee 8° smaller, ankle 8° smaller, hip 5° larger; don't mix static and dynamic standards",
"6時の静的と動的の差：膝角8°小、足首8°小、股関節5°大。静的と動的の基準を混同しないこと"
],
"Husband et al. (2024) J Sports Sciences 系統性回顧": [
"Husband et al. (2024) J Sports Sciences systematic review",
"Husband et al. (2024) J Sports Sciences システマティックレビュー"
],
"動態膝屈 25–35°（重功率取小、重效率取大）；坐墊後移提高做功效率但可能增加膝剪力；曲柄 ±5 mm 不影響效率": [
"Dynamic knee flexion 25–35° (lower for power, higher for efficiency); saddle setback raises efficiency but may increase knee shear; ±5 mm crank length does not affect efficiency",
"動的膝屈曲25–35°（パワー重視は小さめ、効率重視は大きめ）。サドル後退は効率を上げるが膝のせん断力が増す可能性。クランク±5 mmは効率に影響なし"
],
"KOPS 與常見軀幹角範圍都未經科學驗證；坐墊高＋曲柄約為大轉子高的 97%": [
"KOPS and common torso angle ranges are not scientifically validated; saddle height + crank ≈ 97% of trochanter height",
"KOPSと一般的な体幹角度範囲は科学的に未検証。サドル高＋クランク ≈ 大転子高の97%"
],
"曲柄 150–190 mm 對平均關節功率影響很小，但會改變髖、膝活動範圍：縮短曲柄是為了開髖角，不是為了功率": [
"Cranks of 150–190 mm barely affect average joint power but change hip and knee range of motion: shorter cranks are for opening the hip, not for power",
"クランク150–190 mmは平均関節パワーにほぼ影響しないが、股関節・膝の可動域は変わる。短いクランクは股関節を開くためで、パワーのためではない"
],
"神經網路姿勢估計 vs 動作捕捉（2023，Sport Sci Health）": [
"Neural-network pose estimation vs motion capture (2023, Sport Sci Health)",
"ニューラルネット姿勢推定 vs モーションキャプチャ（2023, Sport Sci Health）"
],
"MediaPipe 膝、髖誤差約 3–6°，踝 5–9° 且相關性差：踝角只當參考": [
"MediaPipe knee/hip error about 3–6°, ankle 5–9° with poor correlation: treat ankle angle as reference only",
"MediaPipeの膝・股関節誤差は約3–6°、足首は5–9°で相関も低い：足首角度は参考のみ"
],
"2D 與 3D 角度有顯著差異（踝最多約 28°），鏡頭必須與車身垂直，且同一套方法前後比較": [
"2D and 3D angles differ significantly (ankle up to about 28°); the camera must be perpendicular to the bike, and compare using the same method",
"2Dと3Dの角度には有意差（足首で最大約28°）。カメラは車体と垂直にし、同じ方法で比較すること"
],
"TT 墊肘高度對風阻與效率的影響因人而異，需個人化測試": [
"Effect of TT pad height on drag and efficiency is individual; test personally",
"TTパッド高が空気抵抗と効率に与える影響は個人差が大きく、個別テストが必要"
],
"</b>：": [
"</b>: ",
"</b>："
],
"\" target=\"_blank\" rel=\"noopener\">來源</a></li>": [
"\" target=\"_blank\" rel=\"noopener\">Source</a></li>",
"\" target=\"_blank\" rel=\"noopener\">出典</a></li>"
],
" · 動態姿勢分析": [
" · Dynamic posture analysis",
"・動的姿勢解析"
],
" · 目前顯示範例數據": [
" · Showing sample data",
"・サンプルデータを表示中"
],
"<div class=\"rhead\"><div><span>騎士</span><strong>": [
"<div class=\"rhead\"><div><span>Rider</span><strong>",
"<div class=\"rhead\"><div><span>ライダー</span><strong>"
],
"</strong></div><div><span>報告日期</span><strong>": [
"</strong></div><div><span>Report date</span><strong>",
"</strong></div><div><span>レポート日</span><strong>"
],
"</strong></div><div><span>騎乘項目</span><strong>": [
"</strong></div><div><span>Discipline</span><strong>",
"</strong></div><div><span>種目</span><strong>"
],
"</strong></div><div><span>分析</span><strong>": [
"</strong></div><div><span>Analysis</span><strong>",
"</strong></div><div><span>解析</span><strong>"
],
"尚未分析": [
"Not analyzed yet",
"未解析"
],
"<div><span>記錄時間</span><strong>": [
"<div><span>Recorded</span><strong>",
"<div><span>記録時刻</span><strong>"
],
"<div><span>量測設備</span><strong>": [
"<div><span>Equipment</span><strong>",
"<div><span>計測機材</span><strong>"
],
"<div><span>Fitting 執行</span><strong>": [
"<div><span>Fitted by</span><strong>",
"<div><span>フィッティング担当</span><strong>"
],
"<h3>動態關節角度</h3>": [
"<h3>Dynamic joint angles</h3>",
"<h3>動的関節角度</h3>"
],
"<table class=\"stack\"><thead><tr><th>項目</th><th class=\"num\">量測</th><th class=\"num\">建議範圍</th><th>判定</th></tr></thead><tbody>": [
"<table class=\"stack\"><thead><tr><th>Item</th><th class=\"num\">Measured</th><th class=\"num\">Target range</th><th>Result</th></tr></thead><tbody>",
"<table class=\"stack\"><thead><tr><th>項目</th><th class=\"num\">計測値</th><th class=\"num\">推奨範囲</th><th>判定</th></tr></thead><tbody>"
],
"<p class=\"note\">KOPS：AI 抓到的是膝關節中心（": [
"<p class=\"note\">KOPS: the AI tracks the knee joint centre (",
"<p class=\"note\">KOPS：AIが捉えるのは膝関節中心（"
],
" mm），傳統 KOPS 是從膝蓋前緣（髕骨下方脛骨粗隆）垂線量，已用小腿長 ×0.11（約 ": [
" mm); classic KOPS plumbs from the front of the knee (tibial tuberosity below the kneecap), so it is converted using shank length × 0.11 (about ",
" mm）。従来のKOPSは膝前縁（膝蓋骨下の脛骨粗面）からの垂線のため、下腿長×0.11（約 "
],
" mm）換算成膝蓋前緣。</p>": [
" mm) to the front of the knee.</p>",
" mm）で膝前縁に換算しています。</p>"
],
"<p class=\"note\">比例尺依曲柄 ": [
"<p class=\"note\">Scale from crank ",
"<p class=\"note\">スケールはクランク "
],
" mm 換算：約 ": [
" mm: about ",
" mm から換算：約 "
],
" mm／像素。下死點膝角逐圈一致性 ±": [
" mm/pixel. BDC knee consistency per stroke ±",
" mm／ピクセル。下死点膝角の回転ごとの一貫性 ±"
],
"°，踏頻 ": [
"°, cadence ",
"°、ケイデンス "
],
" rpm。</p>": [
" rpm.</p>",
" rpm。</p>"
],
"<p class=\"note\">尚未分析。先到「動態分析」錄影或上傳影片。</p>": [
"<p class=\"note\">Not analyzed yet. Record or upload a video in \"Dynamic analysis\" first.</p>",
"<p class=\"note\">未解析です。まず「動的解析」で録画するか動画をアップロードしてください。</p>"
],
"左 ": [
"L ",
"左 "
],
"% / 右 ": [
"% / R ",
"% / 右 "
],
"單邊功率計（左腿 ×2），無左右平衡": [
"Single-sided power meter (left ×2), no L/R balance",
"片側パワーメーター（左×2）、左右バランスなし"
],
"<h3>騎乘數據（記錄期間）</h3><table class=\"stack\"><thead><tr><th>平均功率</th><th>最大功率</th><th>平均心率</th><th>最大心率</th><th>踏頻</th><th>左右平衡</th></tr></thead><tbody><tr><td>": [
"<h3>Ride data (during recording)</h3><table class=\"stack\"><thead><tr><th>Avg power</th><th>Max power</th><th>Avg HR</th><th>Max HR</th><th>Cadence</th><th>L/R balance</th></tr></thead><tbody><tr><td>",
"<h3>走行データ（記録中）</h3><table class=\"stack\"><thead><tr><th>平均パワー</th><th>最大パワー</th><th>平均心拍</th><th>最大心拍</th><th>ケイデンス</th><th>左右バランス</th></tr></thead><tbody><tr><td>"
],
"</td></tr></tbody></table><p class=\"note\">調整前後在相同功率或心率下比較角度，結果最有意義。</p>": [
"</td></tr></tbody></table><p class=\"note\">Comparing angles before and after adjustment at the same power or heart rate is most meaningful.</p>",
"</td></tr></tbody></table><p class=\"note\">調整前後は同じパワーまたは心拍で角度を比較すると最も有意義です。</p>"
],
"<h3>關鍵位置截圖</h3><div class=\"snaps\">": [
"<h3>Key position snapshots</h3><div class=\"snaps\">",
"<h3>主要ポジションのスナップショット</h3><div class=\"snaps\">"
],
"下死點（膝角最大）": [
"BDC (max knee angle)",
"下死点（膝角最大）"
],
"上死點（膝角最小）": [
"TDC (min knee angle)",
"上死点（膝角最小）"
],
"3 點鐘（KOPS）": [
"3 o'clock (KOPS)",
"3時（KOPS）"
],
"<h3>調整建議</h3>": [
"<h3>Adjustment suggestions</h3>",
"<h3>調整提案</h3>"
],
"<p class=\"note\">完成動態分析後產生。</p>": [
"<p class=\"note\">Generated after dynamic analysis.</p>",
"<p class=\"note\">動的解析の完了後に生成されます。</p>"
],
"<h3>UCI 計時車規則檢查（以建議值計算）</h3><table class=\"stack\"><thead><tr><th>項目</th><th>限制</th><th class=\"num\">數值</th><th>判定</th></tr></thead><tbody>": [
"<h3>UCI TT rule check (using suggested values)</h3><table class=\"stack\"><thead><tr><th>Item</th><th>Limit</th><th class=\"num\">Value</th><th>Result</th></tr></thead><tbody>",
"<h3>UCI TT規則チェック（提案値で計算）</h3><table class=\"stack\"><thead><tr><th>項目</th><th>制限</th><th class=\"num\">数値</th><th>判定</th></tr></thead><tbody>"
],
"未填": [
"Not entered",
"未入力"
],
"符合": [
"OK",
"適合"
],
"超出": [
"Exceeds",
"超過"
],
"</tbody></table><p class=\"note\">依 UCI 技術規則（身高類別：未滿 180、180–189.9、190 cm 以上）。比賽前請以 UCI 最新規則與裁判量測為準；身高請填在「騎士身材」。</p>": [
"</tbody></table><p class=\"note\">Per UCI technical rules (height categories: under 180, 180–189.9, 190 cm and above). Before racing, follow the latest UCI rules and commissaire measurement; enter height in \"Rider body\".</p>",
"</tbody></table><p class=\"note\">UCI技術規則による（身長区分：180未満、180–189.9、190 cm以上）。レース前はUCI最新規則とコミッセールの計測に従ってください。身長は「ライダー体格」に入力してください。</p>"
],
"<h3>單車尺寸：目前與建議</h3><table class=\"stack\"><thead><tr><th>代號</th><th>項目</th><th class=\"num\">目前</th><th class=\"num\">調整</th><th class=\"num\">建議值</th></tr></thead><tbody>": [
"<h3>Bike dimensions: current vs suggested</h3><table class=\"stack\"><thead><tr><th>Code</th><th>Item</th><th class=\"num\">Current</th><th class=\"num\">Change</th><th class=\"num\">Suggested</th></tr></thead><tbody>",
"<h3>バイク寸法：現在と提案</h3><table class=\"stack\"><thead><tr><th>記号</th><th>項目</th><th class=\"num\">現在</th><th class=\"num\">調整</th><th class=\"num\">提案値</th></tr></thead><tbody>"
],
"</tbody></table><p class=\"note\">建議值由關節角度與身體比例幾何推算，屬估計值；請分次調整並複測。</p>": [
"</tbody></table><p class=\"note\">Suggested values are geometric estimates from joint angles and body proportions; adjust in steps and re-test.</p>",
"</tbody></table><p class=\"note\">提案値は関節角度と体の比率からの幾何学的推定です。少しずつ調整して再計測してください。</p>"
],
"<h3>身材推算參考</h3><table class=\"stack\"><thead><tr><th>項目</th><th>數值</th><th>說明</th></tr></thead><tbody>": [
"<h3>Body-based reference</h3><table class=\"stack\"><thead><tr><th>Item</th><th>Value</th><th>Notes</th></tr></thead><tbody>",
"<h3>体格からの参考値</h3><table class=\"stack\"><thead><tr><th>項目</th><th>数値</th><th>説明</th></tr></thead><tbody>"
],
"<h3>研究依據</h3><p class=\"note\">建議範圍與流程參考以下運動科學文獻；調整值為幾何估算，仍以騎士感受與複測為準。</p>": [
"<h3>Research basis</h3><p class=\"note\">Target ranges and workflow follow the sports science literature below; adjustments are geometric estimates, the rider's feel and re-testing decide.</p>",
"<h3>研究根拠</h3><p class=\"note\">推奨範囲と手順は以下のスポーツ科学文献に基づきます。調整値は幾何学的推定で、最終的にはライダーの感覚と再計測で判断します。</p>"
],
"<h3>Fitter 備註</h3><textarea id=\"repNotes\" aria-label=\"Fitter 備註\">": [
"<h3>Fitter notes</h3><textarea id=\"repNotes\" aria-label=\"Fitter notes\">",
"<h3>フィッターメモ</h3><textarea id=\"repNotes\" aria-label=\"フィッターメモ\">"
],
"<span style=\"display:inline-block;padding:2px 10px;border-radius:999px;background:rgba(0,0,0,.25);font-size:13px\">訪客 <b>": [
"<span style=\"display:inline-block;padding:2px 10px;border-radius:999px;background:rgba(0,0,0,.25);font-size:13px\">Visitors <b>",
"<span style=\"display:inline-block;padding:2px 10px;border-radius:999px;background:rgba(0,0,0,.25);font-size:13px\">訪問者 <b>"
],
"</b> 人</span>": [
"</b></span>",
"</b> 人</span>"
],
"版本：": [
"Version: ",
"バージョン："
],
"瀏覽器：": [
"Browser: ",
"ブラウザ："
],
"模式：": [
"Mode: ",
"モード："
],
"專業 fitter": [
"Pro fitter",
"プロフィッター"
],
"標記：": [
"Markers: ",
"マーカー："
],
"螢光綠貼紙": [
"Neon green stickers",
"蛍光グリーンシール"
],
"攝影機：": [
"Camera: ",
"カメラ："
],
"未記錄": [
"Not recorded",
"未記録"
],
"感測器：": [
"Sensors: ",
"センサー："
],
"無": [
"None",
"なし"
],
" ＋ ": [
" + ",
" ＋ "
],
"已送出，謝謝！": [
"Sent, thank you!",
"送信しました。ありがとうございます！"
],
"驗證答案不對，請再算一次。": [
"Wrong answer, please try again.",
"答えが違います。もう一度計算してください。"
],
"請多寫一點內容。": [
"Please write a bit more.",
"もう少し詳しく書いてください。"
],
"送出中…": [
"Sending…",
"送信中…"
],
"已送出，謝謝！我們會盡快處理。": [
"Sent, thank you! We'll look into it soon.",
"送信しました。ありがとうございます！できるだけ早く対応します。"
],
"送出失敗，請檢查網路後再試。": [
"Sending failed, check your connection and try again.",
"送信に失敗しました。接続を確認して再試行してください。"
],
"請先完成一次分析。": [
"Please complete an analysis first.",
"先に解析を1回完了してください。"
],
"已下載原始數據檔。": [
"Raw data file downloaded.",
"生データファイルをダウンロードしました。"
],
"若沒有跳出列印視窗，代表此環境不允許列印，請用本機版或「複製文字摘要」。": [
"If no print dialog appeared, this environment blocks printing; use the local version or \"Copy text summary\".",
"印刷ダイアログが出ない場合、この環境では印刷できません。ローカル版か「テキスト要約をコピー」を使ってください。"
],
"\n項目：": [
"\nDiscipline: ",
"\n種目："
],
"\n\n[動態角度]\n": [
"\n\n[Dynamic angles]\n",
"\n\n[動的角度]\n"
],
"（建議 ": [
" (target ",
"（推奨 "
],
"平均功率：": [
"Avg power: ",
"平均パワー："
],
"平均心率：": [
"Avg HR: ",
"平均心拍："
],
"\n[調整建議]\n": [
"\n[Suggestions]\n",
"\n[調整提案]\n"
],
"\n\n[尺寸建議]\n": [
"\n\n[Dimension suggestions]\n",
"\n\n[寸法提案]\n"
],
"）\n": [
")\n",
"）\n"
],
"\n[備註]\n": [
"\n[Notes]\n",
"\n[メモ]\n"
],
"已複製文字摘要。": [
"Text summary copied.",
"テキスト要約をコピーしました。"
],
"無法存取剪貼簿。": [
"Can't access the clipboard.",
"クリップボードにアクセスできません。"
],
"範例數據不會儲存，請先完成一次分析。": [
"Sample data is not saved; complete an analysis first.",
"サンプルデータは保存されません。先に解析を完了してください。"
],
"已儲存到紀錄。": [
"Saved to records.",
"記録に保存しました。"
],
"此瀏覽器無法儲存紀錄。": [
"This browser can't save records.",
"このブラウザでは記録を保存できません。"
],
"<p class=\"note\">這位客戶還沒有紀錄。</p>": [
"<p class=\"note\">This client has no records yet.</p>",
"<p class=\"note\">このクライアントにはまだ記録がありません。</p>"
],
"膝伸": [
"Knee ext",
"膝伸展"
],
"膝屈": [
"Knee flex",
"膝屈曲"
],
"功率": [
"Power",
"パワー"
],
"心率": [
"Heart rate",
"心拍"
],
"座高": [
"Saddle ht",
"サドル高"
],
"<table><thead><tr><th>日期</th><th>騎士</th><th>項目</th>": [
"<table><thead><tr><th>Date</th><th>Rider</th><th>Discipline</th>",
"<table><thead><tr><th>日付</th><th>ライダー</th><th>種目</th>"
],
"\" aria-label=\"刪除\">刪除</button></td></tr>": [
"\" aria-label=\"Delete\">Delete</button></td></tr>",
"\" aria-label=\"削除\">削除</button></td></tr>"
],
"</tbody></table><p class=\"note\">括號內為與同一客戶、同一項目前一筆已儲存紀錄的差異；沒有可比對的紀錄時不顯示。</p>": [
"</tbody></table><p class=\"note\">Values in brackets are the change from the same client's previous saved record in the same discipline; nothing is shown when there is no such record.</p>",
"</tbody></table><p class=\"note\">括弧内は同じクライアント・同じ種目の前回の保存記録との差です。該当する記録がない場合は表示されません。</p>"
],
" 筆 fit 紀錄": [
" fit records",
" 件のフィット記録"
],
"・目前": [
" · current",
"・現在"
],
"\">開啟</button><button data-delc=\"": [
"\">Open</button><button data-delc=\"",
"\">開く</button><button data-delc=\""
],
"\">刪除</button>": [
"\">Delete</button>",
"\">削除</button>"
],
"確定刪除？": [
"Delete this?",
"削除しますか？"
],
"膝 ": [
"Knee ",
"膝 "
],
"°・髖 ": [
"° · hip ",
"°・股関節 "
],
"°・軀幹 ": [
"° · torso ",
"°・体幹 "
],
"°・肩 ": [
"° · shoulder ",
"°・肩 "
],
"°・肘 ": [
"° · elbow ",
"°・肘 "
],
"點「後輪軸心」": [
"Click the rear axle centre",
"「後輪の軸中心」をクリック"
],
"點「前輪軸心」": [
"Click the front axle centre",
"「前輪の軸中心」をクリック"
],
"點地面或牆角的一條水平線：第 1 點（可略過）": [
"Click a horizontal line on the floor or wall: point 1 (optional)",
"床や壁の水平線をクリック：1点目（省略可）"
],
"點同一條水平線：第 2 點": [
"Click the same horizontal line: point 2",
"同じ水平線をクリック：2点目"
],
"完成。可點「重新點選」再量一次。": [
"Done. Click \"Re-pick\" to measure again.",
"完了。「選び直す」でもう一度計測できます。"
],
"步驟 ": [
"Step ",
"ステップ "
],
"。這條線用來扣除鏡頭本身的傾斜，沒有可按「略過」。": [
". This line removes the camera's own tilt; press \"Skip\" if there isn't one.",
"。この線でカメラ自体の傾きを差し引きます。ない場合は「省略」を押してください。"
],
"水平（": [
"Level (",
"水平（"
],
"前高後低 ": [
"Front high ",
"前上がり "
],
"前低後高 ": [
"Front low ",
"前下がり "
],
"°・約 ": [
"° · about ",
"°・約 "
],
"前後輪軸高度差在 ±0.3° 內，可以了。": [
"Axle height difference within ±0.3°, good to go.",
"前後の軸の高低差は±0.3°以内、OKです。"
],
"前輪墊太高，墊塊要降低約 ": [
"Front riser too high, lower it by about ",
"前輪台が高すぎます。約 "
],
"前輪要再墊高約 ": [
"Raise the front wheel by about ",
"前輪をさらに約 "
],
" mm（例如換成固定高度的前輪墊塊，比紙盒穩定）。": [
" mm (e.g. a fixed-height front wheel block is more stable than a cardboard box).",
" mm 調整（段ボール箱より高さ固定の前輪ブロックが安定します）。"
],
" 已扣除鏡頭傾斜 ": [
" Camera tilt removed ",
" カメラの傾きを差し引き済み "
],
" 沒有地面參考，結果包含鏡頭本身的傾斜；手機可先用水平儀 App 擺正。": [
" No floor reference; the result includes the camera's own tilt. Level a phone first with a level app.",
" 床の基準がないため、結果にはカメラ自体の傾きが含まれます。スマホは水準器アプリで先に水平にしてください。"
],
" 毫米數以軸距 1000 mm 估算，完成一次動態分析後會用曲柄比例尺換算。": [
" mm estimated with a 1000 mm wheelbase; after a dynamic analysis it uses the crank scale.",
" mm はホイールベース1000 mmで推定。動的解析後はクランクのスケールで換算します。"
],
" 軸距約 ": [
" Wheelbase about ",
" ホイールベース 約 "
],
" 車子不水平時，軀幹角與髖角也會跟著偏，建議先調水平再錄影。": [
" When the bike isn't level, torso and hip angles shift too; level it before recording.",
" バイクが水平でないと体幹角や股関節角もずれます。録画前に水平にしてください。"
],
"°、髖角 ": [
"°, hip ",
"°、股関節 "
],
"KOPS 需要比例尺：請先自動分析一次（用曲柄長度換算），再手動校正。": [
"KOPS needs a scale: run an automatic analysis first (scaled by crank length), then correct manually.",
"KOPSにはスケールが必要です。まず自動解析を1回行い（クランク長で換算）、その後手動補正してください。"
],
"°、肩 ": [
"°, shoulder ",
"°、肩 "
],
"°、肘 ": [
"°, elbow ",
"°、肘 "
],
"已套用：": [
"Applied: ",
"適用："
],
"<span style=\"font-size:16px\">單邊（左腿 ×2）</span>": [
"<span style=\"font-size:16px\">Single-sided (left ×2)</span>",
"<span style=\"font-size:16px\">片側（左×2）</span>"
],
" / 右 ": [
" / R ",
" / 右 "
],
"<div><span>功率・3 秒 ": [
"<div><span>Power · 3 s ",
"<div><span>パワー・3秒 "
],
"</b><small> W</small></div><div><span>踏頻</span><b>": [
"</b><small> W</small></div><div><span>Cadence</span><b>",
"</b><small> W</small></div><div><span>ケイデンス</span><b>"
],
"</b><small> rpm</small></div><div><span>心率</span><b>": [
"</b><small> rpm</small></div><div><span>Heart rate</span><b>",
"</b><small> rpm</small></div><div><span>心拍</span><b>"
],
"</b><small> bpm</small></div><div><span>左右平衡</span><b style=\"font-size:20px\">": [
"</b><small> bpm</small></div><div><span>L/R balance</span><b style=\"font-size:20px\">",
"</b><small> bpm</small></div><div><span>左右バランス</span><b style=\"font-size:20px\">"
],
"電量：": [
"Battery: ",
"バッテリー："
],
"已連接：": [
"Connected: ",
"接続済み："
],
" 每秒約 ": [
" about ",
" 毎秒約 "
],
" 個（共 ": [
" /s (total ",
" 件（合計 "
],
"，最後 ": [
", last ",
"、最終 "
],
" 秒前）：": [
" s ago): ",
" 秒前）："
],
"｜": [
" | ",
"｜"
],
"已連接但沒收到數據：請踩幾圈踏板喚醒功率計；若仍沒有，先關掉碼錶、手機 App 或 Zwift 對它的連線再重連。": [
"Connected but no data: pedal a few strokes to wake the power meter; if still nothing, disconnect it from your bike computer, phone app or Zwift, then reconnect.",
"接続済みですがデータがありません：数回ペダルを回してパワーメーターを起こしてください。それでもない場合はサイコン、スマホアプリ、Zwiftとの接続を切ってから再接続してください。"
],
"訓練台": [
"Trainer",
"トレーナー"
],
"iPhone 的 Safari／Chrome 都不支援網頁藍牙。可以改用支援 Web Bluetooth 的 Bluefy 瀏覽器（App Store 免費）開啟本網址，或用電腦連感測器、iPhone 只負責拍攝。": [
"Safari/Chrome on iPhone do not support Web Bluetooth. Open this site in the Bluefy browser (free on the App Store), or connect sensors on a computer and use the iPhone only as a camera.",
"iPhoneのSafari／ChromeはWeb Bluetoothに対応していません。Web Bluetooth対応のBluefyブラウザ（App Storeで無料）でこのサイトを開くか、センサーはパソコンに接続しiPhoneは撮影だけに使ってください。"
],
"這個瀏覽器或環境不支援藍牙，請用 Chrome 或 Edge 開啟網址版。": [
"This browser or environment doesn't support Bluetooth; open the site in Chrome or Edge.",
"このブラウザまたは環境はBluetoothに対応していません。ChromeかEdgeでサイトを開いてください。"
],
"連接中：": [
"Connecting: ",
"接続中："
],
"裝置": [
"Device",
"デバイス"
],
"這個裝置沒有提供標準的功率／心率／踏頻藍牙服務": [
"This device doesn't offer standard power/HR/cadence Bluetooth services",
"このデバイスは標準のパワー／心拍／ケイデンスBluetoothサービスを提供していません"
],
"（服務：": [
" (services: ",
"（サービス："
],
"。可能只支援 ANT+，或需要在原廠 App 開啟藍牙功能。": [
". It may support ANT+ only, or Bluetooth must be enabled in the maker's app.",
"。ANT+専用か、メーカーアプリでBluetoothを有効にする必要があるかもしれません。"
],
" 已斷線，請重新連接。": [
" disconnected, please reconnect.",
" が切断されました。再接続してください。"
],
"已取消選擇裝置。": [
"Device selection cancelled.",
"デバイスの選択をキャンセルしました。"
],
"連接失敗：": [
"Connection failed: ",
"接続失敗："
],
"此環境不允許藍牙，請用 Chrome／Edge 開啟網址版。": [
"Bluetooth is not allowed here; open the site in Chrome/Edge.",
"この環境ではBluetoothを使えません。Chrome／Edgeでサイトを開いてください。"
],
"這個瀏覽器不支援錄下畫面。": [
"This browser can't record the screen.",
"このブラウザは画面を録画できません。"
],
"請先開啟攝影機或載入影片，再錄下分析畫面。": [
"Turn on the camera or load a video first, then record the analysis view.",
"先にカメラをオンにするか動画を読み込んでから、解析画面を録画してください。"
],
"錄影啟動失敗：": [
"Recording failed to start: ",
"録画を開始できません："
],
"● 錄下分析畫面": [
"● Record analysis view",
"● 解析画面を録画"
],
"已存下分析畫面影片（": [
"Analysis video saved (",
"解析画面の動画を保存しました（"
],
" MB）。": [
" MB).",
" MB）。"
],
"■ 停止錄影": [
"■ Stop recording",
"■ 録画停止"
],
"正在錄下分析畫面（含骨架與角度），再按一次停止並存檔。": [
"Recording the analysis view (with skeleton and angles); press again to stop and save.",
"解析画面（骨格と角度付き）を録画中。もう一度押すと停止して保存します。"
],
"此環境不允許使用攝影機。": [
"Camera isn't allowed in this environment.",
"この環境ではカメラを使用できません。"
],
"正面分析模型載入失敗：": [
"Front-view model failed to load: ",
"正面解析モデルの読み込みに失敗："
],
"只偵測到一台攝影機。接上第二台後，在第二畫面右上角選擇它。": [
"Only one camera detected. After connecting a second one, choose it at the top right of the second view.",
"カメラが1台しか検出されません。2台目を接続したら、第2画面の右上で選択してください。"
],
"第二鏡頭開啟失敗：": [
"Second camera failed to open: ",
"第2カメラを開けませんでした："
],
"無法讀取攝影機，請確認其他程式已釋放鏡頭後重試。": [
"Cannot read the camera. Close other apps using it and try again.",
"カメラを読み取れません。使用中のアプリを閉じてから再試行してください。"
],
"骨盆 ": [
"Pelvis ",
"骨盤 "
],
"肩 ": [
"Shoulders ",
"肩 "
],
"<div><span>正面</span><b style=\"font-size:16px\">找不到騎士</b></div>": [
"<div><span>Front</span><b style=\"font-size:16px\">No rider found</b></div>",
"<div><span>正面</span><b style=\"font-size:16px\">ライダーが見つかりません</b></div>"
],
"骨盆傾斜": [
"Pelvic tilt",
"骨盤の傾き"
],
"骨盆擺動": [
"Pelvic rocking",
"骨盤の揺れ"
],
"左膝側擺": [
"Left knee sway",
"左膝の横ブレ"
],
"右膝側擺": [
"Right knee sway",
"右膝の横ブレ"
],
"頭部偏移": [
"Head offset",
"頭部のずれ"
],
"（正面）</span><b>": [
" (front)</span><b>",
"（正面）</span><b>"
],
"墊肘寬度 PW ": [
"Pad width PW ",
"パッド幅 PW "
],
"把手寬度 L ": [
"Bar width L ",
"ハンドル幅 L "
],
" mm（以握點寬度換算）": [
" mm (scaled from grip width)",
" mm（グリップ幅で換算）"
],
"膝側向擺動偏大（": [
" knee lateral sway is large (",
"膝の横ブレが大きい（"
],
"踩踏時膝蓋左右晃動幅度較大。": [
"The knee moves side to side a lot while pedalling.",
"ペダリング中に膝が左右に大きく揺れています。"
],
"常見原因：鞋底板旋轉角或左右位置不合、足弓塌陷、坐墊太高。先檢查鞋底板與鞋墊／楔形墊，再用貼紙模式複測。": [
"Common causes: cleat rotation or stance width, collapsing arch, saddle too high. Check cleats and insoles/wedges first, then re-test with sticker mode.",
"主な原因：クリートの角度や左右位置、土踏まずの落ち込み、サドルが高すぎ。まずクリートとインソール／ウェッジを確認し、シールモードで再計測してください。"
],
"左右膝蓋軌跡不對稱": [
"Left and right knee tracks are asymmetric",
"左右の膝の軌跡が非対称"
],
"檢查兩腳鞋底板是否一致、長短腳或單側足弓差異；可配合左右功率平衡一起看。": [
"Check that both cleats match, leg length difference or one-sided arch differences; look at L/R power balance too.",
"両足のクリートが揃っているか、脚長差や片側の土踏まずの差を確認。左右パワーバランスも合わせて見てください。"
],
"膝蓋軌跡左右大致對稱": [
"Knee tracks are roughly symmetric",
"膝の軌跡は左右ほぼ対称"
],
"骨盆": [
"Pelvis: ",
"骨盤："
],
"側偏低 ": [
" side lower by ",
"側が低い "
],
"騎乘時骨盆平均傾斜超過 3°。": [
"Average pelvic tilt while riding exceeds 3°.",
"走行中の骨盤の平均傾きが3°を超えています。"
],
"先確認坐墊是否擺正、相機是否水平；若持續，可能是長短腳或單側柔軟度，可考慮在短腳側加墊片並複測。": [
"First check the saddle is straight and the camera level; if it persists it may be leg length or one-sided flexibility; consider a shim under the shorter leg's cleat and re-test.",
"まずサドルがまっすぐか、カメラが水平かを確認。続く場合は脚長差や片側の柔軟性の可能性があり、短い脚側のクリートにシムを入れて再計測を検討してください。"
],
"骨盆左右擺動偏大（": [
"Pelvis rocks side to side a lot (",
"骨盤の左右の揺れが大きい（"
],
"踩踏時臀部左右晃動。": [
"The hips rock side to side while pedalling.",
"ペダリング中にお尻が左右に揺れています。"
],
"常見於坐墊過高或過度伸展；若下死點膝角也偏大，優先降低坐墊。": [
"Often a saddle too high or overextension; if the BDC knee angle is also large, lower the saddle first.",
"サドルが高すぎるか伸ばしすぎが多いです。下死点の膝角も大きければ、まずサドルを下げてください。"
],
"肩膀": [
"Shoulders: ",
"肩："
],
"上半身不對稱。": [
"Upper body is asymmetric.",
"上半身が非対称です。"
],
"檢查握把／變把位置是否左右一致，以及是否跟骨盆傾斜同側。": [
"Check that hoods/shifters are level left and right, and whether it's on the same side as the pelvic tilt.",
"ブラケット／シフターの位置が左右揃っているか、骨盤の傾きと同じ側かを確認してください。"
],
"頭部偏向": [
"Head leans toward the ",
"頭部が"
],
"畫面右": [
"frame right",
"画面右"
],
"畫面左": [
"frame left",
"画面左"
],
"側": [
" side",
"側に偏っている"
],
"鼻尖偏離肩膀中線 ": [
"Nose is off the shoulder midline by ",
"鼻先が肩の中心線から "
],
"% 肩寬。": [
"% of shoulder width.",
"%（肩幅比）ずれています。"
],
"可能是習慣或頸部緊繃，長時間騎乘留意頸肩痠痛。": [
"Could be habit or neck tension; watch for neck and shoulder pain on long rides.",
"癖や首のこわばりの可能性。長時間走行では首・肩の痛みに注意してください。"
],
"%。": [
"% of shoulder width.",
"%。"
],
"<h3>正面分析（第二鏡頭）</h3><table class=\"stack\"><thead><tr><th>項目</th><th class=\"num\">量測</th><th>說明</th></tr></thead><tbody>": [
"<h3>Front-view analysis (second camera)</h3><table class=\"stack\"><thead><tr><th>Item</th><th class=\"num\">Measured</th><th>Notes</th></tr></thead><tbody>",
"<h3>正面解析（第2カメラ）</h3><table class=\"stack\"><thead><tr><th>項目</th><th class=\"num\">計測値</th><th>説明</th></tr></thead><tbody>"
],
"左膝側向擺動": [
"Left knee lateral sway",
"左膝の横ブレ"
],
"膝蓋偏離髖–踝連線的左右擺動幅度（5–95%）": [
"Side-to-side knee travel off the hip–ankle line (5–95%)",
"股関節–足首線からの膝の左右ブレ幅（5–95%）"
],
"右膝側向擺動": [
"Right knee lateral sway",
"右膝の横ブレ"
],
"左膝平均位置": [
"Left knee mean position",
"左膝の平均位置"
],
"正值＝偏向內側（往車架）": [
"Positive = inward (toward the frame)",
"正の値＝内側（フレーム側）"
],
"右膝平均位置": [
"Right knee mean position",
"右膝の平均位置"
],
"骨盆傾斜（平均）": [
"Pelvic tilt (mean)",
"骨盤の傾き（平均）"
],
"正值＝左側較低": [
"Positive = left side lower",
"正の値＝左側が低い"
],
"骨盆左右擺動": [
"Pelvic side-to-side rocking",
"骨盤の左右の揺れ"
],
"超過約 8° 常代表坐墊偏高": [
"Above about 8° often means the saddle is high",
"約8°を超えるとサドルが高いことが多い"
],
"肩膀傾斜": [
"Shoulder tilt",
"肩の傾き"
],
"頭部左右偏移": [
"Head lateral offset",
"頭部の左右のずれ"
],
"以肩寬百分比表示": [
"As % of shoulder width",
"肩幅に対する%"
],
"頭部高於肩線": [
"Head above shoulder line",
"肩ラインからの頭の高さ"
],
"肩寬": [
"Shoulder width",
"肩幅"
],
"手肘寬度": [
"Elbow width",
"肘幅"
],
"計時車：對照墊肘寬度 PW": [
"TT: compare with pad width PW",
"TT：パッド幅PWと比較"
],
"握點寬度": [
"Grip width",
"グリップ幅"
],
"正面輪廓面積": [
"Frontal outline area",
"前面輪郭面積"
],
"關節包絡面積，只適合同一人前後比較，不等於 CdA": [
"Joint envelope area; only for before/after comparison of the same rider, not CdA",
"関節の包絡面積。同一人物の前後比較用で、CdAではありません"
],
"</tbody></table><p class=\"note\">正面共 ": [
"</tbody></table><p class=\"note\">Front view: ",
"</tbody></table><p class=\"note\">正面 合計 "
],
" 個畫格。": [
" frames. ",
" フレーム。"
],
"比例尺依 ": [
"Scale from ",
"スケールは "
],
"，膝蓋比握把更靠近鏡頭，mm 數值屬估計。": [
"; the knees are closer to the camera than the grips, so mm values are estimates.",
"。膝はグリップよりカメラに近いため、mm値は推定です。"
],
"未填把手寬度 L（或計時車的 PW），長度以像素表示。": [
"Bar width L (or PW for TT) not entered; lengths shown in pixels.",
"ハンドル幅L（TTはPW）が未入力のため、長さはピクセル表示です。"
],
"正面 AI 關節點誤差較大，接近門檻的結果請用貼紙模式複測。</p>": [
" Front-view AI landmarks have larger error; re-test results near thresholds with sticker mode.</p>",
"正面のAI関節点は誤差が大きいため、閾値付近の結果はシールモードで再計測してください。</p>"
],
"\" alt=\"正面\"><figcaption>正面視角</figcaption></figure></div>": [
"\" alt=\"Front\"><figcaption>Front view</figcaption></figure></div>",
"\" alt=\"正面\"><figcaption>正面ビュー</figcaption></figure></div>"
],
"功率計": [
"Power meter",
"パワーメーター"
],
"心率帶": [
"HR strap",
"心拍ベルト"
],
"全新": [
"New",
"新品"
],
"良好": [
"Good",
"良好"
],
"尚可": [
"OK",
"まずまず"
],
"很低，請更換": [
"Very low, replace",
"非常に低い、交換してください"
],
" V）": [
" V)",
" V）"
],
"ANT+ 接收器已啟動，正在搜尋附近的功率計、心率帶與訓練台（約 10 秒）。請踩踏板喚醒功率計。": [
"ANT+ stick started, searching for nearby power meters, HR straps and trainers (about 10 s). Pedal to wake the power meter.",
"ANT+ドングルを起動しました。近くのパワーメーター、心拍ベルト、トレーナーを検索中（約10秒）。ペダルを回してパワーメーターを起こしてください。"
],
"這個瀏覽器不支援 ANT+ 接收器連接，請用電腦版 Chrome 或 Edge 開啟網址版。": [
"This browser can't connect an ANT+ stick; open the site in desktop Chrome or Edge.",
"このブラウザはANT+ドングルに対応していません。パソコン版のChromeかEdgeでサイトを開いてください。"
],
"ANT+ 接收器已中斷。": [
"ANT+ stick disconnected.",
"ANT+ドングルが切断されました。"
],
"清單中沒有看到接收器：請確認已插上；若是舊款 USB2 接收器，請改按「舊款 ANT USB2 接收器」。": [
"No stick in the list: make sure it's plugged in; for an older USB2 stick press \"Older ANT USB2 stick\" instead.",
"一覧にドングルがありません：差し込まれているか確認してください。旧型USB2ドングルの場合は「旧型 ANT USB2 ドングル」を押してください。"
],
"ANT+ 連接失敗：": [
"ANT+ connection failed: ",
"ANT+接続失敗："
],
"接收器正被其他程式使用（例如 Zwift、Garmin Express），請先關閉。": [
"The stick is used by another program (e.g. Zwift, Garmin Express); close it first.",
"ドングルが他のプログラム（Zwift、Garmin Expressなど）で使用中です。先に閉じてください。"
],
"這個瀏覽器不支援 USB 連接，請用電腦版 Chrome 或 Edge。": [
"This browser doesn't support USB; use desktop Chrome or Edge.",
"このブラウザはUSBに対応していません。パソコン版ChromeかEdgeを使ってください。"
],
"已取消或沒有找到接收器。": [
"Cancelled or no stick found.",
"キャンセルされたか、ドングルが見つかりません。"
],
"ANT USB2 連接失敗：": [
"ANT USB2 connection failed: ",
"ANT USB2接続失敗："
],
"Windows 上舊款 USB2 接收器需先用 Zadig 安裝 WinUSB 驅動，或改用 USB-m 新款接收器。": [
"On Windows, older USB2 sticks need the WinUSB driver installed with Zadig first, or use a newer USB-m stick.",
"Windowsでは旧型USB2ドングルは先にZadigでWinUSBドライバーを入れるか、新型USB-mドングルを使ってください。"
],
"1／5 基本資料": [
"1/5 Basics",
"1／5 基本情報"
],
"<p>先告訴我你的身材與騎乘方式，用來算起始坐墊高度。</p><div class=\"gq\"><label>騎乘項目<select data-g=\"disc\">": [
"<p>Tell me your body size and riding style to compute a starting saddle height.</p><div class=\"gq\"><label>Discipline<select data-g=\"disc\">",
"<p>体格と乗り方を教えてください。初期サドル高の計算に使います。</p><div class=\"gq\"><label>種目<select data-g=\"disc\">"
],
"</select></label><label>身高（cm）<input type=\"number\" inputmode=\"decimal\" data-gr=\"height\" value=\"": [
"</select></label><label>Height (cm)<input type=\"number\" inputmode=\"decimal\" data-gr=\"height\" value=\"",
"</select></label><label>身長（cm）<input type=\"number\" inputmode=\"decimal\" data-gr=\"height\" value=\""
],
"\"></label><label>跨高（cm，赤腳量胯下到地面）<input type=\"number\" inputmode=\"decimal\" data-gr=\"inseam\" value=\"": [
"\"></label><label>Inseam (cm, barefoot crotch to floor)<input type=\"number\" inputmode=\"decimal\" data-gr=\"inseam\" value=\"",
"\"></label><label>股下（cm、裸足で股〜床）<input type=\"number\" inputmode=\"decimal\" data-gr=\"inseam\" value=\""
],
"2／5 目前單車": [
"2/5 Current bike",
"2／5 現在のバイク"
],
"<p>量你現在的坐墊高度：從五通（BB）中心沿座管量到坐墊頂面。</p><div class=\"gq\"><label>坐墊高度（mm）<input type=\"number\" inputmode=\"decimal\" data-gb=\"C\" value=\"": [
"<p>Measure your current saddle height: from the bottom bracket (BB) centre along the seat tube to the top of the saddle.</p><div class=\"gq\"><label>Saddle height (mm)<input type=\"number\" inputmode=\"decimal\" data-gb=\"C\" value=\"",
"<p>現在のサドル高を測ります：BB中心からシートチューブに沿ってサドル上面まで。</p><div class=\"gq\"><label>サドル高（mm）<input type=\"number\" inputmode=\"decimal\" data-gb=\"C\" value=\""
],
"\"></label><label>曲柄長度（mm，刻在曲柄內側）<input type=\"number\" inputmode=\"decimal\" data-gb=\"U\" value=\"": [
"\"></label><label>Crank length (mm, stamped inside the crank)<input type=\"number\" inputmode=\"decimal\" data-gb=\"U\" value=\"",
"\"></label><label>クランク長（mm、クランク内側に刻印）<input type=\"number\" inputmode=\"decimal\" data-gb=\"U\" value=\""
],
"<p class=\"note\">依跨高推算的起始坐墊高度約 <b>": [
"<p class=\"note\">Starting saddle height from inseam is about <b>",
"<p class=\"note\">股下から推定した初期サドル高は約 <b>"
],
"，你目前 ": [
", you're currently ",
"、現在 "
],
" mm）": [
" mm)",
" mm）"
],
"。這只是參考，下一步用影片量膝角才準。</p>": [
". This is only a reference; the next step measures knee angle on video for accuracy.</p>",
"。これは参考値です。次のステップで動画から膝角を測ると正確になります。</p>"
],
"3／5 架設鏡頭": [
"3/5 Camera setup",
"3／5 カメラ設置"
],
"<p>全部打勾再開始，量測會準很多。</p>": [
"<p>Tick everything before starting; measurements will be much more accurate.</p>",
"<p>すべてチェックしてから始めると、計測がずっと正確になります。</p>"
],
"手機或攝影機放在車子正側面，鏡頭與車身垂直": [
"Phone or camera directly beside the bike, lens perpendicular to the bike",
"スマホやカメラをバイクの真横に置き、レンズを車体と垂直に"
],
"鏡頭高度大約和五通（BB）同高": [
"Camera height about the same as the bottom bracket (BB)",
"カメラの高さはBBとほぼ同じ"
],
"距離 2.5–4 公尺，整台車和整個人都在畫面內": [
"2.5–4 m away, whole bike and rider in frame",
"距離2.5–4 m、バイクと全身が画面内に"
],
"穿貼身車衣褲，靠鏡頭那側沒有東西擋住": [
"Wear tight cycling kit, nothing blocking the camera side",
"体にフィットするウェアを着用し、カメラ側を遮るものがない"
],
"單車固定在訓練台上，已熱身 5 分鐘": [
"Bike fixed on a trainer, warmed up 5 minutes",
"バイクをトレーナーに固定し、5分間ウォームアップ済み"
],
"4／5 錄影分析": [
"4/5 Record & analyze",
"4／5 録画と解析"
],
"<p class=\"gbig\">用平常的踏頻與力道踩，手放在最常握的位置。</p><p>按下方「開始」後會自動記錄 30 秒並分析。如果你是用手機另外錄好的影片，按上方「上傳側拍影片」再按「分析整段影片」。</p><div class=\"bar\"><button class=\"pri\" id=\"gGo\">開啟攝影機並開始 30 秒記錄</button></div><p class=\"note\" id=\"gSt\"></p>": [
"<p class=\"gbig\">Pedal at your usual cadence and effort, hands where you hold most often.</p><p>Press \"Start\" below to record 30 s and analyze automatically. If you recorded a video separately on a phone, press \"Upload side video\" above, then \"Analyze whole video\".</p><div class=\"bar\"><button class=\"pri\" id=\"gGo\">Turn on camera and record 30 s</button></div><p class=\"note\" id=\"gSt\"></p>",
"<p class=\"gbig\">普段のケイデンスと強度でこぎ、手はいちばんよく握る位置に。</p><p>下の「開始」を押すと30秒自動記録して解析します。スマホで別に撮った動画なら、上の「側面動画をアップロード」を押してから「動画全体を解析」を押してください。</p><div class=\"bar\"><button class=\"pri\" id=\"gGo\">カメラをオンにして30秒記録</button></div><p class=\"note\" id=\"gSt\"></p>"
],
"5／5 結果": [
"5/5 Results",
"5／5 結果"
],
"<p>還沒有分析結果，請回到上一步錄影。</p>": [
"<p>No results yet; go back a step and record.</p>",
"<p>まだ解析結果がありません。前のステップに戻って録画してください。</p>"
],
"<p class=\"gbig\">看起來都在建議範圍內，不需要調整。</p>": [
"<p class=\"gbig\">Everything looks within the target range, no adjustment needed.</p>",
"<p class=\"gbig\">すべて推奨範囲内のようです。調整は不要です。</p>"
],
"<p class=\"note\">先做這一項：</p><p class=\"gbig\">": [
"<p class=\"note\">Do this first:</p><p class=\"gbig\">",
"<p class=\"note\">まずこれを：</p><p class=\"gbig\">"
],
"<p class=\"note\">其他可以之後再處理：": [
"<p class=\"note\">Others can wait: ",
"<p class=\"note\">ほかは後でOK："
],
"<p class=\"note\">已經 OK：": [
"<p class=\"note\">Already OK: ",
"<p class=\"note\">すでにOK："
],
"<ul class=\"note\"><li>一次只調整一項，每次不超過 5 mm，騎 2–3 次適應後再錄一次。</li><li>調整前用膠帶在座管上做記號，方便還原。</li><li>如果有膝蓋、下背或手麻等疼痛，請找專業 fitter 或醫療人員評估。</li></ul>": [
"<ul class=\"note\"><li>Change one thing at a time, no more than 5 mm each time; ride 2–3 times to adapt, then record again.</li><li>Mark the seatpost with tape before adjusting so you can go back.</li><li>If you have knee, lower back pain or numb hands, see a professional fitter or medical professional.</li></ul>",
"<ul class=\"note\"><li>一度に調整するのは1項目、1回5 mm以内。2〜3回乗って慣れてから再録画してください。</li><li>調整前にシートポストにテープで印を付けると元に戻せます。</li><li>膝や腰の痛み、手のしびれがある場合は、プロのフィッターや医療専門家に相談してください。</li></ul>"
],
"調整後重新錄影": [
"Record again after adjusting",
"調整後に再録画"
],
"下一步": [
"Next",
"次へ"
],
"記錄中，約 30 秒後自動完成…": [
"Recording, finishes automatically in about 30 s…",
"記録中、約30秒で自動終了します…"
],
"Bike fitting 工作台": [
"Bike Fitting Workbench",
"バイクフィッティング・ワークベンチ"
],
"側拍 AI 姿勢分析 · 單車尺寸 · 身材推算 · Fit 報告": [
"Side-view AI posture analysis · Bike dimensions · Body estimates · Fit report",
"側面AI姿勢解析・バイク寸法・体格推定・Fitレポート"
],
"模式": [
"Mode",
"モード"
],
"Self-fit 引導": [
"Self-fit guide",
"セルフフィット・ガイド"
],
"騎乘項目": [
"Discipline",
"種目"
],
"意見回饋": [
"Feedback",
"フィードバック"
],
"1 動態分析": [
"1 Dynamic analysis",
"1 動的解析"
],
"2 單車尺寸": [
"2 Bike dimensions",
"2 バイク寸法"
],
"3 騎士身材": [
"3 Rider body",
"3 ライダー体格"
],
"4 Fit 報告": [
"4 Fit report",
"4 Fitレポート"
],
"5 客戶與紀錄": [
"5 Clients & records",
"5 クライアントと記録"
],
"更新紀錄": [
"Changelog",
"更新履歴"
],
"上一步": [
"Back",
"戻る"
],
"預設攝影機": [
"Default camera",
"既定のカメラ"
],
"上傳側拍影片": [
"Upload side video",
"側面動画をアップロード"
],
"自動判斷靠鏡頭側": [
"Auto-detect side facing camera",
"カメラ側を自動判定"
],
"左側靠鏡頭": [
"Left side facing camera",
"左側がカメラ側"
],
"右側靠鏡頭": [
"Right side facing camera",
"右側がカメラ側"
],
"AI 關節點": [
"AI landmarks",
"AI関節点"
],
"螢光綠貼紙＋AI": [
"Neon green stickers + AI",
"蛍光グリーンシール＋AI"
],
"開始一次動態 fitting": [
"Start a dynamic fitting",
"動的フィッティングを開始"
],
"① 按「開啟攝影機」或「上傳側拍影片」（10–30 秒、穩定踏頻）。": [
"① Press \"Turn camera on\" or \"Upload side video\" (10–30 s, steady cadence).",
"① 「カメラをオン」または「側面動画をアップロード」を押す（10–30秒、一定のケイデンス）。"
],
"② 攝影機：按下方「開始記錄」，踩約 30 秒後按「停止記錄」。影片：按「分析整段影片」。": [
"② Camera: press \"Start recording\" below, ride about 30 s, press \"Stop recording\". Video: press \"Analyze whole video\".",
"② カメラ：下の「記録開始」を押し、約30秒こいで「記録停止」。動画：「動画全体を解析」を押す。"
],
"AI 會自動找出下死點、上死點與 3 點鐘位置。": [
"AI automatically finds BDC, TDC and the 3 o'clock position.",
"AIが下死点・上死点・3時の位置を自動で検出します。"
],
"關閉": [
"Close",
"閉じる"
],
"分析整段影片": [
"Analyze whole video",
"動画全体を解析"
],
"手動校正": [
"Manual correction",
"手動補正"
],
"水平檢查": [
"Level check",
"水平チェック"
],
"＋ 第二鏡頭（正面分析）": [
"+ Second camera (front analysis)",
"＋ 第2カメラ（正面解析）"
],
"略過地面參考": [
"Skip floor reference",
"床の基準を省略"
],
"重新點選": [
"Re-pick",
"選び直す"
],
"完成": [
"Done",
"完了"
],
"拖曳畫面上的白色關節點到正確位置（可用骨盆大轉子、膝蓋外側、外踝等骨性標記）。角度會即時更新，再把這個畫面設為對應位置。": [
"Drag the white joint points to the correct positions (use bony landmarks like the greater trochanter, lateral knee, lateral malleolus). Angles update live; then set this frame as the matching position.",
"画面上の白い関節点を正しい位置にドラッグしてください（大転子、膝の外側、外くるぶしなどの骨の目印を利用）。角度はリアルタイムで更新されます。その後、この画面を該当する位置に設定してください。"
],
"設為下死點": [
"Set as BDC",
"下死点に設定"
],
"設為上死點": [
"Set as TDC",
"上死点に設定"
],
"設為 3 點鐘（KOPS）": [
"Set as 3 o'clock (KOPS)",
"3時（KOPS）に設定"
],
"設為上半身姿勢": [
"Set as upper-body posture",
"上半身の姿勢に設定"
],
"AI 模型尚未載入，開啟影像時會自動載入（第一次約 20 MB）。": [
"AI model not loaded yet; it loads automatically when you open video (about 20 MB the first time).",
"AIモデルは未読み込みです。映像を開くと自動で読み込みます（初回は約20 MB）。"
],
"感測器連接（藍牙／ANT+）": [
"Sensors (Bluetooth / ANT+)",
"センサー接続（Bluetooth／ANT+）"
],
"未連接": [
"Not connected",
"未接続"
],
"連接功率計／智慧訓練台": [
"Connect power meter / smart trainer",
"パワーメーター／スマートトレーナーを接続"
],
"連接心率帶": [
"Connect HR strap",
"心拍ベルトを接続"
],
"連接踏頻器": [
"Connect cadence sensor",
"ケイデンスセンサーを接続"
],
"找不到裝置？顯示全部藍牙裝置": [
"Can't find it? Show all Bluetooth devices",
"見つからない？すべてのBluetoothデバイスを表示"
],
"ANT+ 接收器（搜尋功率計／心率／訓練台）": [
"ANT+ stick (search power / HR / trainer)",
"ANT+ドングル（パワー／心拍／トレーナーを検索）"
],
"舊款 ANT USB2 接收器": [
"Older ANT USB2 stick",
"旧型 ANT USB2 ドングル"
],
"使用 Chrome 或 Edge。藍牙支援 BLE 標準的功率計、智慧訓練台（FTMS）、心率帶與踏頻器；ANT+ 需要插上 ANT+ USB 接收器（Garmin USB-m、Wahoo、CycPlus 等），會自動配對附近的功率計、心率帶和 FE-C 訓練台。記錄時會一起統計平均值。": [
"Use Chrome or Edge. Bluetooth supports BLE-standard power meters, smart trainers (FTMS), HR straps and cadence sensors; ANT+ needs an ANT+ USB stick (Garmin USB-m, Wahoo, CycPlus etc.) and auto-pairs nearby power meters, HR straps and FE-C trainers. Averages are recorded with each analysis.",
"ChromeかEdgeを使用してください。BluetoothはBLE標準のパワーメーター、スマートトレーナー（FTMS）、心拍ベルト、ケイデンスセンサーに対応。ANT+はANT+ USBドングル（Garmin USB-m、Wahoo、CycPlusなど）が必要で、近くのパワーメーター、心拍ベルト、FE-Cトレーナーと自動ペアリングします。記録時に平均値も集計します。"
],
"踩踏量測": [
"Pedalling measurement",
"ペダリング計測"
],
"架設攝影機": [
"Camera setup",
"カメラの設置"
],
"鏡頭放在騎士正側面、與五通（BB）同高，距離 2.5–4 公尺，畫面要拍到整台車與騎士。鏡頭要與車身垂直，不要俯拍或斜拍。": [
"Place the camera directly beside the rider at bottom bracket (BB) height, 2.5–4 m away, with the whole bike and rider in frame. Keep the lens perpendicular to the bike, not tilted down or at an angle.",
"カメラはライダーの真横、BBと同じ高さ、2.5–4 m離して、バイクと全身が映るように置きます。レンズは車体と垂直にし、見下ろしや斜めからの撮影は避けてください。"
],
"騎士準備": [
"Rider preparation",
"ライダーの準備"
],
"穿貼身車衣褲，手放在最常握的位置（公路車通常握變把），用平常的踏頻與力道踩 1–2 分鐘熱身後再記錄。": [
"Wear tight kit, hands where you hold most often (usually the hoods on a road bike), and warm up 1–2 minutes at your usual cadence and effort before recording.",
"体にフィットするウェアを着て、手はいちばんよく握る位置（ロードは通常ブラケット）に。普段のケイデンスと強度で1–2分ウォームアップしてから記録してください。"
],
"記錄長度": [
"Recording length",
"記録の長さ"
],
"至少 10 圈，建議 20 秒以上。結果取每一圈的中位數，「圈數」與「一致性」越好代表數據越可靠。": [
"At least 10 strokes, 20 s or more recommended. Results use the median of each stroke; better stroke count and consistency mean more reliable data.",
"最低10回転、20秒以上を推奨。結果は各回転の中央値を使用し、「回転数」と「一貫性」が良いほど信頼できます。"
],
"選「螢光綠貼紙＋AI」後，貼紙會取代 AI 關節點。貼在靠鏡頭側：肩峰、手肘外側、手腕外側、大轉子、膝蓋外側、外踝、鞋跟後方、小趾根部（第五蹠骨頭）。背景與衣服避免綠色。": [
"With \"Neon green stickers + AI\", the stickers replace AI landmarks. Put them on the camera side: acromion, lateral elbow, lateral wrist, greater trochanter, lateral knee, lateral malleolus, back of heel, base of little toe (5th metatarsal head). Avoid green in the background and clothing.",
"「蛍光グリーンシール＋AI」を選ぶと、シールがAI関節点の代わりになります。カメラ側に貼ってください：肩峰、肘の外側、手首の外側、大転子、膝の外側、外くるぶし、かかとの後ろ、小指の付け根（第5中足骨頭）。背景や服に緑色は避けてください。"
],
"尺寸換算": [
"Scale conversion",
"スケール換算"
],
"KOPS 與調整毫米數用曲柄長度換算比例尺，請先在「單車尺寸」確認曲柄長度（目前": [
"KOPS and adjustment millimetres are scaled by crank length; first confirm crank length in \"Bike dimensions\" (currently ",
"KOPSと調整量（mm）はクランク長でスケールを換算します。先に「バイク寸法」でクランク長を確認してください（現在 "
],
"mm）。": [
" mm).",
"mm）。"
],
"單車尺寸（目前設定）": [
"Bike dimensions (current setup)",
"バイク寸法（現在の設定）"
],
"代號沿用 3D 動態量測報告的 A–U 標示，單位 mm。分析後的建議值會在 Fit 報告中列出。": [
"Codes follow the A–U labels of 3D dynamic fit reports, in mm. Suggested values after analysis are listed in the Fit report.",
"記号は3D動的計測レポートのA–U表記に準拠、単位mm。解析後の提案値はFitレポートに表示されます。"
],
"騎士資料與身材量測": [
"Rider data & body measurements",
"ライダー情報と体格計測"
],
"赤腳、背靠牆量測，單位 cm。跨高用書本或水平尺頂住胯下量到地面。": [
"Measure barefoot, back against a wall, in cm. For inseam, press a book or level up into the crotch and measure to the floor.",
"裸足で壁に背をつけて計測、単位cm。股下は本や水平器を股に当てて床までを測ります。"
],
"起始尺寸推算": [
"Starting dimension estimates",
"初期寸法の推定"
],
"公式只是起點，最後以動態分析的關節角度為準。": [
"Formulas are only a starting point; the dynamic joint angles decide in the end.",
"公式は出発点にすぎず、最終的には動的解析の関節角度で判断します。"
],
"研究依據與 fitting 流程": [
"Research basis & fitting workflow",
"研究根拠とフィッティングの手順"
],
"先用身材公式（Ferrer-Roca／LeMond／大轉子 97%）設定起始坐墊高度。": [
"Set the starting saddle height with body formulas (Ferrer-Roca / LeMond / trochanter 97%).",
"まず体格の公式（Ferrer-Roca／LeMond／大転子97%）で初期サドル高を設定。"
],
"調整訓練台水平，鏡頭放正側面與車身垂直（2D 量測對鏡頭角度很敏感）。": [
"Level the trainer and place the camera square to the side of the bike (2D measurement is very sensitive to camera angle).",
"トレーナーを水平にし、カメラを真横に車体と垂直に置く（2D計測はカメラ角度に非常に敏感）。"
],
"貼螢光綠貼紙，熱身後錄 20 秒以上，以動態膝角 140–150° 微調坐墊高度，每次 ≤5 mm。": [
"Apply neon green stickers, warm up, record 20 s or more, and fine-tune saddle height to a dynamic knee angle of 140–150°, ≤5 mm at a time.",
"蛍光グリーンのシールを貼り、ウォームアップ後20秒以上録画。動的膝角140–150°を目安にサドル高を1回5 mm以内で微調整。"
],
"坐墊前後以舒適與出力為主，KOPS 只當參考。": [
"Saddle fore-aft is mainly about comfort and power; KOPS is only a reference.",
"サドル前後は快適さと出力を優先し、KOPSは参考のみ。"
],
"最後調整把手或墊肘：先處理髖角是否太閉合，再看軀幹與肩肘角。": [
"Finally adjust the bars or pads: first check whether the hip angle is too closed, then torso and shoulder/elbow angles.",
"最後にハンドルやパッドを調整：まず股関節が閉じすぎていないか、次に体幹と肩・肘の角度。"
],
"每次調整後用同一套設定複測並存紀錄，前後比較。": [
"After each adjustment, re-test with the same setup and save a record to compare.",
"調整のたびに同じ設定で再計測して記録を保存し、前後を比較。"
],
"列印／存成 PDF": [
"Print / Save as PDF",
"印刷／PDF保存"
],
"複製文字摘要": [
"Copy text summary",
"テキスト要約をコピー"
],
"下載原始數據": [
"Download raw data",
"生データをダウンロード"
],
"儲存到紀錄": [
"Save to records",
"記録に保存"
],
"客戶": [
"Clients",
"クライアント"
],
"目前客戶：": [
"Current client: ",
"現在のクライアント："
],
"。切換客戶會一起切換身材、單車尺寸與備註。": [
". Switching clients also switches body data, bike dimensions and notes.",
"。クライアントを切り替えると、体格・バイク寸法・メモも切り替わります。"
],
"新增客戶": [
"Add client",
"クライアントを追加"
],
"Fit 紀錄比較": [
"Fit record comparison",
"フィット記録の比較"
],
"每次調整後重新分析並在報告頁「儲存到紀錄」，就能比較前後差異。資料只存在這台電腦的瀏覽器中。": [
"Re-analyze after each adjustment and press \"Save to records\" on the report page to compare before and after. Data is stored only in this computer's browser.",
"調整のたびに再解析し、レポートページで「記録に保存」を押すと前後を比較できます。データはこのパソコンのブラウザにのみ保存されます。"
],
"顯示所有客戶的紀錄": [
"Show records of all clients",
"全クライアントの記録を表示"
],
"新的在最上面。有問題或建議，歡迎按右上角「意見回饋」。": [
"Newest first. Questions or ideas? Press \"Feedback\" at the top right.",
"新しいものが上です。質問や提案は右上の「フィードバック」からどうぞ。"
],
"一起優化": [
"Improve it together",
"一緒に改善しよう"
],
"這個工具的原始碼公開在": [
"The source code of this tool is open at",
"このツールのソースコードは公開されています："
],
"。整個 App 就是一個": [
". The whole app is a single",
". アプリ全体はひとつの"
],
"，改好直接開 Pull Request 即可；發現問題可以開 Issue，或用右上角「意見回饋」免登入回報。說明見": [
"; edit it and open a Pull Request. Found a problem? Open an Issue, or use \"Feedback\" at the top right without logging in. See",
"を編集してPull Requestを送るだけです。問題を見つけたらIssueを作成するか、右上の「フィードバック」からログイン不要で報告できます。詳細は"
],
"原始碼公開連結放上網頁（右上角 GitHub），歡迎大家一起優化": [
"Source code link added to the site (GitHub at the top right); everyone is welcome to help improve it",
"ソースコードへのリンクをサイトに追加（右上のGitHub）。どなたでも改善に参加できます"
],
"新增「更新紀錄」頁面": [
"Added the \"Changelog\" page",
"「更新履歴」ページを追加"
],
"採用 GPL-3.0 開源授權：可自由使用與修改，衍生版本也必須開源": [
"Licensed under GPL-3.0: free to use and modify, derivatives must also be open source",
"GPL-3.0ライセンスを採用：自由に利用・改変でき、派生版もオープンソースにする必要があります"
],
"意見回饋改成網頁內小視窗，訪客不用登入；加入算術驗證與防機器人機制": [
"Feedback is now an in-page form, no login needed; with a math check and anti-bot protection",
"フィードバックをページ内フォームに変更、ログイン不要。計算問題とボット対策を追加"
],
"訪客計數改為不重複訪客（同一個瀏覽器只算一次）": [
"Visitor counter now counts unique visitors (once per browser)",
"訪問者カウンターをユニーク訪問者に変更（同じブラウザは1回のみ）"
],
"標題下方顯示訪客人數": [
"Visitor count shown under the title",
"タイトル下に訪問者数を表示"
],
"支援 iPhone：Safari 直接開啟即可用後鏡頭即時分析，分析時螢幕不會自動變暗": [
"iPhone support: open in Safari to analyze live with the rear camera; the screen stays on while analyzing",
"iPhone対応：Safariで開けば背面カメラでリアルタイム解析、解析中は画面が暗くならない"
],
"新增「● 錄下分析畫面」，把畫面連同骨架與角度存成影片": [
"Added \"● Record analysis view\" to save the view with skeleton and angles as a video",
"「● 解析画面を録画」を追加、骨格と角度付きの画面を動画で保存"
],
"iPhone HEVC 影片無法播放時顯示解決方法": [
"Shows a fix when an iPhone HEVC video can't be played",
"iPhoneのHEVC動画が再生できないときに対処法を表示"
],
"新增意見回饋功能": [
"Added feedback",
"フィードバック機能を追加"
],
"結果、紀錄與報告標示量測設備（攝影機型號）": [
"Results, records and reports show the measuring equipment (camera model)",
"結果・記録・レポートに計測機材（カメラ型番）を表示"
],
"KOPS 改以膝蓋前緣計算（AI 抓的是膝關節中心，已自動換算），舊紀錄也一併修正": [
"KOPS now measured from the front of the knee (AI tracks the joint centre, converted automatically); old records corrected too",
"KOPSを膝前縁で計算するよう変更（AIは膝関節中心を検出、自動換算）。過去の記録も修正"
],
"Fit 報告可下載原始數據（.json）": [
"Fit report can download raw data (.json)",
"Fitレポートで生データ（.json）をダウンロード可能に"
],
"第二鏡頭正面分析：膝蓋左右擺動、骨盆與肩膀傾斜、頭部位置、肩寬與手肘寬、正面輪廓面積，並寫入報告": [
"Second-camera front analysis: knee lateral sway, pelvic and shoulder tilt, head position, shoulder and elbow width, frontal outline area, included in the report",
"第2カメラによる正面解析：膝の横ブレ、骨盤と肩の傾き、頭の位置、肩幅と肘幅、前面輪郭面積をレポートに記載"
],
"每次分析加上記錄時間與秒數": [
"Each analysis is stamped with recording time and duration",
"各解析に記録時刻と秒数を付与"
],
"開啟攝影機或載入影片後，下一步要按的按鈕會變紅色，並加上步驟提示": [
"After turning on the camera or loading a video, the next button to press turns red, with step hints",
"カメラ起動または動画読み込み後、次に押すボタンが赤くなり、手順のヒントを表示"
],
"預設使用 USB 外接攝影機，不用筆電內建鏡頭，並記住手動選擇": [
"Uses the external USB camera by default instead of the laptop's built-in one, and remembers manual choices",
"ノートPC内蔵ではなく外付けUSBカメラを既定で使用し、手動選択を記憶"
],
"依運動科學文獻調整流程：考慮 AI 量測誤差，接近邊界時建議用貼紙複測；加入研究依據清單與更多坐墊高度公式": [
"Workflow tuned to sports science literature: accounts for AI measurement error and suggests sticker re-tests near limits; research list and more saddle height formulas added",
"スポーツ科学文献に基づき手順を調整：AI計測誤差を考慮し境界付近はシールでの再計測を推奨。研究リストとサドル高の公式を追加"
],
"版面整理：即時數值固定在畫面上方，不用捲動；支援第二鏡頭分割畫面": [
"Layout tidy-up: live values pinned at the top, no scrolling; split view for a second camera",
"レイアウト整理：リアルタイム値を上部に固定しスクロール不要。第2カメラの分割表示に対応"
],
"功率顯示改為即時值，停止踩踏後更快歸零": [
"Power shows the instantaneous value and drops to zero faster when you stop pedalling",
"パワーを瞬間値で表示し、ペダルを止めるとより早くゼロに"
],
"同時連功率計和訓練台時，以功率計為準": [
"With both a power meter and a trainer connected, the power meter wins",
"パワーメーターとトレーナーを同時接続時はパワーメーターを優先"
],
"顯示感測器電量與封包速率（診斷用）": [
"Shows sensor battery and packet rate (diagnostics)",
"センサーのバッテリーとパケット頻度を表示（診断用）"
],
"Stages 等單邊功率計顯示為「左腿 ×2」": [
"Single-sided meters such as Stages shown as \"left ×2\"",
"Stagesなど片側パワーメーターを「左×2」と表示"
],
"支援 ANT+ USB 接收器（功率計、心率帶、智慧訓練台）": [
"ANT+ USB stick support (power meter, HR strap, smart trainer)",
"ANT+ USBドングルに対応（パワーメーター、心拍ベルト、スマートトレーナー）"
],
"練習台水平檢查": [
"Trainer level check",
"トレーナーの水平チェック"
],
"新增關閉攝影機按鈕": [
"Added a camera off button",
"カメラをオフにするボタンを追加"
],
"新增計時車（UCI）與鐵人三項 fitting，含休息把尺寸與 UCI 規則檢查": [
"Added time trial (UCI) and triathlon fitting with aerobar dimensions and UCI rule checks",
"タイムトライアル（UCI）とトライアスロンのフィッティングを追加、DHバー寸法とUCI規則チェック付き"
],
"螢光綠貼紙標記模式": [
"Neon green sticker marker mode",
"蛍光グリーンシールのマーカーモード"
],
"藍牙連接功率計、心率帶、踏頻器，配對與錯誤訊息改善": [
"Bluetooth power meter, HR strap and cadence sensor; better pairing and error messages",
"Bluetoothでパワーメーター、心拍ベルト、ケイデンスセンサーに接続。ペアリングとエラー表示を改善"
],
"第一版上線：側拍 AI 姿勢分析（膝角、髖角、軀幹、肩肘角、KOPS）": [
"First release: side-view AI posture analysis (knee, hip, torso, shoulder/elbow angles, KOPS)",
"初版公開：側面AI姿勢解析（膝・股関節・体幹・肩肘の角度、KOPS）"
],
"單車尺寸（A–U 代號）、騎士身材推算、Fit 報告（可存 PDF）": [
"Bike dimensions (A–U codes), rider body estimates, Fit report (save as PDF)",
"バイク寸法（A–U記号）、体格推定、Fitレポート（PDF保存可）"
],
"客戶資料庫與多次紀錄比較、手動校正關節點、Self-fit 引導模式": [
"Client database with multi-fit comparison, manual landmark correction, Self-fit guide mode",
"クライアントDBと複数記録の比較、関節点の手動補正、セルフフィット・ガイドモード"
],
"不用登入，直接填寫送出。請勿填寫姓名、身高體重等個人資料。": [
"No login needed, just fill in and send. Please don't include names, height, weight or other personal data.",
"ログイン不要、入力して送信するだけ。氏名・身長・体重などの個人情報は書かないでください。"
],
"類型": [
"Type",
"種類"
],
"錯誤": [
"Bug",
"不具合"
],
"量測不對": [
"Measurement looks wrong",
"計測が正しくない"
],
"功能建議": [
"Feature idea",
"機能の提案"
],
"其他": [
"Other",
"その他"
],
"發生了什麼？／你的建議": [
"What happened? / Your idea",
"何が起きましたか？／ご提案"
],
"使用環境（自動帶入，可修改）": [
"Environment (auto-filled, editable)",
"利用環境（自動入力、編集可）"
],
"防機器人驗證：": [
"Anti-bot check: ",
"ボット対策："
],
"送出": [
"Send",
"送信"
],
"取消": [
"Cancel",
"キャンセル"
],
"原始碼在 GitHub，歡迎一起優化": [
"Source code on GitHub, help improve it",
"ソースコードはGitHubにあります。改善にご協力ください"
],
"選擇攝影機": [
"Select camera",
"カメラを選択"
],
"分析側": [
"Analysis side",
"解析する側"
],
"標記點模式": [
"Marker mode",
"マーカーモード"
],
"第二鏡頭": [
"Second camera",
"第2カメラ"
],
"播放速度": [
"Playback speed",
"再生速度"
],
"影片位置": [
"Video position",
"動画の位置"
],
"單車尺寸示意圖": [
"Bike dimension diagram",
"バイク寸法の図"
],
"工作室名稱": [
"Studio name",
"スタジオ名"
],
"Fitter 名稱": [
"Fitter name",
"フィッター名"
],
"側面攝影機型號": [
"Side camera model",
"側面カメラの型番"
],
"正面攝影機型號": [
"Front camera model",
"正面カメラの型番"
],
"新客戶姓名": [
"New client name",
"新しいクライアント名"
],
"你做了哪些步驟、看到什麼、原本預期什麼": [
"What you did, what you saw, what you expected",
"行った手順、起きたこと、期待していたこと"
],
"影片分析": [
"Video analysis",
"動画解析"
],
"攝影機即時": [
"Live camera",
"カメラ（リアルタイム）"
],
"範例": [
"Sample",
"サンプル"
],
"下死點": [
"BDC",
"下死点"
],
"上死點": [
"TDC",
"上死点"
],
"上半身": [
"Upper body",
"上半身"
],
"新增英文與日文版本，依瀏覽器語言自動切換，右上角可手動選擇並記住": [
"Added English and Japanese versions, chosen automatically from the browser language; pick manually at the top right and it is remembered",
"英語版と日本語版を追加。ブラウザの言語で自動切替、右上で手動選択すると記憶されます"
],
"▶ 1 分鐘教學": [
"▶ 1-min tutorial",
"▶ 1分チュートリアル"
],
"1 分鐘快速上手": [
"Get started in 1 minute",
"1分でわかる使い方"
],
"（影片字幕為中文）": [
"(subtitles in Chinese)",
"（字幕は中国語です）"
],
"右上角新增「▶ 1 分鐘教學」示範影片": [
"Added a \"▶ 1-min tutorial\" demo video at the top right",
"右上に「▶ 1分チュートリアル」のデモ動画を追加"
],
"字體改為 Apple 風格的系統字體（蘋果裝置用蘋方／SF，Windows 用微軟正黑體／Segoe UI），載入更快": [
"Switched to Apple-style system fonts (SF / PingFang on Apple devices, Segoe UI / Microsoft JhengHei on Windows); loads faster",
"Apple風のシステムフォントに変更（Apple端末はSF／ヒラギノ、WindowsはSegoe UI／游ゴシック）、読み込みも高速化"
],
"修正切換語言時，瀏覽器自動翻譯或舊快取造成的顯示錯亂": [
"Fixed garbled display when switching languages, caused by browser auto-translate or stale cache",
"言語切替時にブラウザの自動翻訳や古いキャッシュで表示が乱れる問題を修正"
],
"Bike fitting 工作台｜免費 AI 單車姿勢分析": [
"Bike fitting workbench | Free AI bike fit posture analysis",
"Bike fitting ワークベンチ｜無料 AI バイクフィッティング姿勢分析"
],
"分享網址到 LINE、Facebook、X 等時，會顯示標題、說明與預覽圖": [
"Sharing the link on LINE, Facebook, X, etc. now shows a title, description and preview image",
"LINE・Facebook・X などでリンクを共有するとタイトル・説明・プレビュー画像が表示されるように"
],
"改善搜尋引擎收錄（網站說明、sitemap）": [
"Better search engine indexing (site description, sitemap)",
"検索エンジン向けの改善（サイト説明・sitemap）"
],
"🔒 本網站絕不上傳或儲存任何人的 fitting 紀錄、影片與身體資料。": [
"🔒 This site never uploads or stores anyone's fitting records, videos or body data.",
"🔒 本サイトは、誰のフィッティング記録・動画・身体データも一切アップロード・保存しません。"
],
"分析全部在你的瀏覽器內完成，紀錄只存在你自己的裝置，清除瀏覽器資料即刪除。": [
"All analysis runs inside your browser; records stay only on your own device, and clearing browser data deletes them.",
"解析はすべてブラウザ内で行われ、記録はご自身の端末にのみ保存されます。ブラウザのデータを消去すると削除されます。"
],
"僅有的對外連線：匿名訪客人數計數（不含任何 fitting 資料），以及你主動按「意見回饋」送出的文字。": [
"The only outside connections: an anonymous visitor count (no fitting data), and text you choose to send with \"Feedback\".",
"外部への通信は、匿名の訪問者数カウント（フィッティングデータは含まない）と、「フィードバック」で自分から送信した文章のみです。"
],
"網頁上方加註隱私聲明：絕不上傳或儲存任何人的 fitting 紀錄與資料": [
"Privacy notice at the top: the site never uploads or stores anyone's fitting records or data",
"ページ上部にプライバシー表示：フィッティング記録やデータを一切アップロード・保存しないことを明記"
],
"更新於 ": [
"updated ",
"更新 "
],
"首頁標題下方顯示目前版本與更新日期，點一下可看更新紀錄（使用者回饋）": [
"Current version and update date shown under the title; click to see the changelog (user feedback)",
"タイトル下に現在のバージョンと更新日を表示、クリックで更新履歴へ（ユーザーの要望）"
],
"無貼紙命中紀錄，視同 AI 量測・": [
"No marker hits recorded, treated as AI measurement · ",
"マーカー検出記録なし、AI 計測として扱う・"
],
"貼紙命中 ": [
"Marker hits ",
"マーカー検出 "
],
"・捨棄 ": [
" · discarded ",
"・除外 "
],
"另有 ": [
" Another ",
"ほかに "
],
" 圈因速度異常、踏板行程太小或關節被遮擋而捨棄。": [
" cycles were discarded for abnormal timing, too little pedal travel or occluded joints.",
" 周期を速度異常・ペダル移動量不足・関節の遮蔽のため除外しました。"
],
"（捨棄 ": [
" (discarded ",
"（除外 "
],
" 圈）": [
" cycles)",
" 周期）"
],
"目前版本只給方向，不自動換算毫米數。每次只改一項、幅度 3–5 mm，騎 2–3 次後用相同條件複測。": [
"This version gives the direction only and does not convert to millimetres. Change one thing at a time by 3–5 mm, ride 2–3 times, then re-test under the same conditions.",
"このバージョンは方向のみを示し、ミリ単位には換算しません。1 回に 1 項目だけ 3–5 mm 変更し、2–3 回走ってから同じ条件で再測定してください。"
],
"坐墊高度可考慮": [
"Consider saddle height: ",
"サドルの高さ："
],
"先確認卡踏位置與腳踝動作。": [
"First check cleat position and ankle motion. ",
"まずクリート位置と足首の動きを確認してください。"
],
"目前坐墊鼻端在 BB 垂線後方 ": [
"The saddle nose is currently behind the BB vertical by ",
"現在サドル先端は BB 垂線の後方 "
],
" mm，接近 UCI 規定的 50 mm，前移空間有限。": [
" mm, close to the UCI 50 mm limit, so there is little room to move forward.",
" mm で、UCI 規定の 50 mm に近く前方に動かす余地は少ない。"
],
"坐墊可考慮": [
"Consider moving the saddle",
"サドル"
],
"KOPS 毫米數是用曲柄長與腳掌水平行程推估比例尺，腳掌角度、鏡頭角度或曲柄長度填錯都會放大誤差，調整前請先確認。KOPS 也沒有經過科學驗證（Holliday & Swart 2021），只當起始參考。": [
"The KOPS millimetres use a scale estimated from crank length and the foot's horizontal travel; foot angle, camera angle or a wrong crank length all magnify the error, so check these before adjusting. KOPS is also not scientifically validated (Holliday & Swart 2021); use it only as a starting reference. ",
"KOPS のミリ値はクランク長と足の水平移動量から縮尺を推定しているため、足の角度・カメラ角度・クランク長の入力ミスで誤差が拡大します。調整前に確認してください。KOPS は科学的に検証されていない（Holliday & Swart 2021）ため、出発点の目安としてのみ使ってください。"
],
"墊肘可考慮": [
"Consider moving the arm pads",
"アームパッド"
],
"墊肘高度可考慮": [
"Consider arm pad height: ",
"アームパッドの高さ："
],
"把手高度可考慮": [
"Consider bar height: ",
"ハンドルの高さ："
],
"reach 可考慮": [
"consider reach: ",
"リーチ："
],
"上半身角度建議複測": [
"Re-test upper-body angles",
"上半身の角度は再測定を推奨"
],
"各角度指向的 reach 方向不一致，先確認握位與拍攝角度再決定。": [
"The angles point to different reach directions; check hand position and camera angle before deciding. ",
"各角度が示すリーチの方向が一致しません。握り位置と撮影角度を確認してから判断してください。"
],
"TT 姿勢以墊肘 stack／reach 調整為主（墊片、墊肘座前後孔位），肘角主要由延伸把角度與長度決定；調整後請確認 UCI 長度限制。": [
"In a TT position adjust mainly the pad stack/reach (spacers, pad bracket holes); the elbow angle is set mostly by extension angle and length. Check UCI length limits afterwards. ",
"TT ポジションはパッドのスタック／リーチ（スペーサー、パッド台座の穴位置）で調整し、肘角は主にエクステンションの角度と長さで決まります。調整後は UCI の長さ制限を確認してください。"
],
"軀幹角也受骨盆前傾、柔軟度與騎乘目標影響，請先用相同握位複測。": [
"Torso angle also depends on pelvic tilt, flexibility and riding goals; re-test with the same hand position first. ",
"体幹角は骨盤の前傾・柔軟性・走行目的にも左右されるため、まず同じ握り位置で再測定してください。"
],
"接近邊界，建議複測": [
"Near the limit, re-test recommended",
"境界付近、再測定を推奨"
],
" 略超出建議範圍，差距在目前量測誤差內（角度約 3–6°、KOPS 約 5 mm），且沒有貼紙命中或手動校正可以確認。": [
" slightly outside the recommended range, but within measurement error (about 3–6° for angles, about 5 mm for KOPS), and not confirmed by marker hits or manual correction.",
" が推奨範囲をわずかに外れていますが、計測誤差（角度約 3–6°、KOPS 約 5 mm）の範囲内で、マーカー検出や手動補正による確認もありません。"
],
"貼上螢光綠貼紙並確認畫面上偵測得到、鏡頭與車身垂直後再錄一次，或暫停畫面手動校正關節點；若仍超出再調整。": [
"Apply fluorescent green markers and confirm they are detected on screen, set the camera perpendicular to the bike and record again, or pause and correct the joints by hand; adjust only if it is still out of range.",
"蛍光グリーンのマーカーを貼って画面上で検出されることを確認し、カメラを車体と垂直にして再撮影するか、一時停止して関節点を手動補正してください。それでも範囲外なら調整します。"
],
"量測品質：": [
"Measurement quality: ",
"計測品質："
],
"側（記錄時鎖定）": [
" side (locked while recording)",
"側（記録中は固定）"
],
"AI 模式・": [
"AI mode · ",
"AI モード・"
],
"比例尺由曲柄長與腳掌水平行程推估，未經校正。": [
"Scale estimated from crank length and foot travel, not calibrated.",
"縮尺はクランク長と足の水平移動量から推定、未校正。"
],
"<h3>UCI 計時車規則檢查（以目前尺寸計算）</h3><table class=\"stack\"><thead><tr><th>項目</th><th>限制</th><th class=\"num\">數值</th><th>判定</th></tr></thead><tbody>": [
"<h3>UCI time trial rule check (current dimensions)</h3><table class=\"stack\"><thead><tr><th>Item</th><th>Limit</th><th class=\"num\">Value</th><th>Result</th></tr></thead><tbody>",
"<h3>UCI タイムトライアル規則チェック（現在の寸法で計算）</h3><table class=\"stack\"><thead><tr><th>項目</th><th>制限</th><th class=\"num\">数値</th><th>判定</th></tr></thead><tbody>"
],
"</tbody></table><p class=\"note\">目前版本只依角度給調整方向，不自動計算建議值；請分次調整並複測。</p>": [
"</tbody></table><p class=\"note\">This version only gives adjustment directions from the angles and does not calculate target values; adjust in small steps and re-test.</p>",
"</tbody></table><p class=\"note\">このバージョンは角度から調整の方向のみを示し、推奨値は計算しません。少しずつ調整して再測定してください。</p>"
],
"\n[尺寸建議]\n": [
"\n[Size suggestions]\n",
"\n[寸法の提案]\n"
],
"肩": [
"shoulder",
"肩"
],
"肘": [
"elbow",
"肘"
],
"腕": [
"wrist",
"手首"
],
"髖": [
"hip",
"股関節"
],
"膝": [
"knee",
"膝"
],
"踝": [
"ankle",
"足首"
],
"跟": [
"heel",
"かかと"
],
"掌": [
"ball of foot",
"母趾球"
],
"調整建議暫停自動換算毫米數，只給調整方向與複測步驟（舊版會把角度直接換算成零件位移，例如登山車建議縮把 340 mm、軀幹角推出把手降低 106 mm）": [
"Adjustment advice no longer converts angles to millimetres; it gives the direction and a re-test step (older versions turned angles straight into part offsets, e.g. narrowing an MTB bar by 340 mm or lowering the bar by 106 mm)",
"調整アドバイスはミリ単位の自動換算を停止し、方向と再測定の手順のみ表示（旧版は角度をそのまま部品の移動量に換算し、MTB でハンドル幅 340 mm 縮小やハンドル 106 mm 下げなどを提示していた）"
],
"貼紙模式改以實際命中判定：關鍵畫面沒有偵測到貼紙時視同 AI 量測，不會直接觸發調整；手動校正的關節點也算確認": [
"Marker mode now checks actual hits: if markers were not detected at the key frames the result is treated as AI-only and does not trigger an adjustment; manually corrected points also count as confirmed",
"マーカーモードは実際の検出で判定：重要なフレームでマーカーが検出されなければ AI 計測と同じ扱いになり調整を出さない。手動補正した関節点も確認済みとして扱う"
],
"KOPS 分開「範圍內」「接近邊界」「超出」，接近邊界時改為建議複測，不再顯示「合適」": [
"KOPS now separates \"in range\", \"near the limit\" and \"out of range\"; near the limit asks for a re-test instead of saying it fits",
"KOPS を「範囲内」「境界付近」「範囲外」に区別し、境界付近では「適正」ではなく再測定を提案"
],
"把手寬度建議只用於公路彎把，登山車、TT 與鐵人不再套用肩寬規則": [
"Bar width advice now applies to road drop bars only; the shoulder-width rule is no longer used for MTB, TT or triathlon",
"ハンドル幅のアドバイスはロードのドロップハンドルのみに適用し、MTB・TT・トライアスロンには肩幅ルールを使わない"
],
"記錄時鎖定量測側與方向，避免兩條腿拼成一圈；關節被遮擋太多、速度異常的圈會被捨棄，報告顯示捨棄圈數與貼紙命中率": [
"Side and direction are locked while recording so the two legs are not mixed into one cycle; cycles with too much occlusion or abnormal timing are discarded, and the report shows discarded cycles and marker hit rates",
"記録中は計測側と向きを固定し、左右の脚が 1 周期に混ざらないように。関節の遮蔽が多い周期や速度異常の周期は除外し、レポートに除外数とマーカー検出率を表示"
],
"影片分析改用影片本身的時間分圈與計算踏頻，暫停、拖曳或改變播放速度不再影響結果": [
"Video analysis now uses the video's own timeline for cycles and cadence, so pausing, seeking or changing playback speed no longer skews results",
"動画解析は動画自体の時間で周期とケイデンスを計算し、一時停止・シーク・再生速度変更の影響を受けない"
],
"Self-fit 模式 30 秒自動停止記錄，畫面暫時找不到騎士時也會生效": [
"Self-fit mode now stops recording after 30 seconds even when the rider is temporarily not detected",
"Self-fit モードの 30 秒自動停止が、ライダーを一時的に検出できないときも動作するように"
],
"這個瀏覽器目前無法儲存資料（可能是無痕模式或儲存空間已滿），關閉頁面後設定與紀錄會消失。請用「下載原始數據」或列印 PDF 保存結果。": [
"This browser can't save data right now (private mode or storage full). Your settings and records will be lost when you close the page. Use \"Download raw data\" or print to PDF to keep your results.",
"このブラウザは現在データを保存できません（プライベートモードまたは容量不足の可能性）。ページを閉じると設定と記録は消えます。「生データをダウンロード」または PDF 印刷で結果を保存してください。"
],
"知道了": [
"Got it",
"了解"
],
"此瀏覽器無法儲存紀錄（可能是無痕模式或儲存空間已滿），請改用「下載原始數據」或列印 PDF 保存。": [
"This browser can't save records (private mode or storage full). Use \"Download raw data\" or print to PDF instead.",
"このブラウザでは記録を保存できません（プライベートモードまたは容量不足の可能性）。「生データをダウンロード」または PDF 印刷で保存してください。"
],
"儲存失敗時會顯示提示：瀏覽器無法儲存資料（例如無痕模式或空間已滿）時，頁面上方出現紅色提醒，請改用「下載原始數據」或列印 PDF 保存（Codex 審查回饋）": [
"Save failures are now shown: when the browser can't store data (e.g. private mode or full storage), a red notice appears at the top asking you to use \"Download raw data\" or print to PDF (Codex review feedback)",
"保存に失敗したときに通知を表示：ブラウザがデータを保存できない場合（プライベートモードや容量不足など）、ページ上部に赤い通知が出て「生データをダウンロード」または PDF 印刷での保存を案内します（Codex レビューのフィードバック）"
],
"高（貼紙或手動校正確認）": [
"High (confirmed by markers or manual correction)",
"高（マーカーまたは手動補正で確認）"
],
"中（AI 量測，膝、髖誤差約 3–6°，未經貼紙確認）": [
"Medium (AI measurement, knee/hip error about 3–6°, not confirmed by markers)",
"中（AI 計測、膝・股関節の誤差約 3–6°、マーカー未確認）"
],
"°（膝屈曲 ": [
"° (knee flexion ",
"°（膝屈曲 "
],
"°），建議 ": [
"°), recommended ",
"°）、推奨 "
],
"°（屈曲 ": [
"° (flexion ",
"°（屈曲 "
],
"低（差距在量測誤差內）": [
"Low (difference within measurement error)",
"低（差が計測誤差の範囲内）"
],
"可信度：": [
"Confidence: ",
"信頼度："
],
"（可信度：": [
" (confidence: ",
"（信頼度："
],
"<p class=\"note\">膝角量法：本系統量的是動態踩踏中膝蓋伸最直時的內夾角（屈曲角 = 180° − 內夾角），本次屈曲 ": [
"<p class=\"note\">How knee angle is measured: this app measures the interior knee angle at maximum extension while pedalling (flexion = 180° − interior angle). Flexion this session: ",
"<p class=\"note\">膝角の計測方法：本アプリはペダリング中に膝が最も伸びた時の内角を計測します（屈曲角 = 180° − 内角）。今回の屈曲 "
],
"°。不同量法的參考範圍不同，不能混用（Millour 等 2019）：靜態下死點 25–35°、動態最大伸展 30–40°、動態 6 點鐘 33–43°。動態與靜態平均差約 8°。</p>": [
"°. Reference ranges depend on the method and must not be mixed (Millour et al. 2019): static bottom dead centre 25–35°, dynamic maximum extension 30–40°, dynamic 6 o'clock 33–43°. Dynamic and static differ by about 8° on average.</p>",
"°。計測方法によって参考範囲が異なり、混用できません（Millour ら 2019）：静的下死点 25–35°、動的最大伸展 30–40°、動的 6 時 33–43°。動的と静的の平均差は約 8°。</p>"
],
"膝屈曲參考範圍依量法不同：靜態下死點 25–35°、動態最大伸展 30–40°、動態 6 點鐘 33–43°；動態與靜態平均差約 8°": [
"Knee flexion reference depends on method: static BDC 25–35°, dynamic max extension 30–40°, dynamic 6 o'clock 33–43°; dynamic vs static differ by about 8° on average",
"膝屈曲の参考範囲は計測方法で異なる：静的下死点 25–35°、動的最大伸展 30–40°、動的 6 時 33–43°；動的と静的の平均差は約 8°"
],
"調整建議加上「可信度」（貼紙或手動校正確認為高、純 AI 為中、接近邊界為低）；膝角同時顯示屈曲角，報告說明靜態與動態量法的參考範圍不同，並加入 Millour 等（2019）研究（使用者回饋）": [
"Recommendations now show a confidence level (high when confirmed by markers or manual correction, medium for AI only, low near the range limit); knee angle also shows flexion, and the report explains that static and dynamic methods use different reference ranges, citing Millour et al. (2019) (user feedback)",
"調整提案に「信頼度」を追加（マーカーまたは手動補正で確認＝高、AI のみ＝中、範囲の境界付近＝低）。膝角に屈曲角も表示し、静的と動的の計測方法で参考範囲が異なることをレポートで説明、Millour ら（2019）の研究を追加（ユーザーフィードバック）"
],
"作者 Chi-Ta He（何啟達）・": [
"By Chi-Ta He (何啟達) · ",
"作者 Chi-Ta He（何啟達）・"
],
"首頁標題下方加上作者姓名與聯絡 email": [
"Added the author's name and contact email under the title",
"タイトルの下に作者名と連絡先メールを追加"
],
"6 風阻測試": [
"6 Aero test",
"6 空力テスト"
],
"握變把": [
"Hoods",
"ブラケット"
],
"握下把": [
"Drops",
"下ハンドル"
],
"休息把／TT": [
"Aero bars / TT",
"DHバー／TT"
],
"一般公路帽": [
"Road helmet",
"ロードヘルメット"
],
"氣動公路帽": [
"Aero road helmet",
"エアロロードヘルメット"
],
"計時帽": [
"TT helmet",
"TTヘルメット"
],
"<h3>3D 投影面積與風阻示意（未驗證）</h3><p>": [
"<h3>3D projected area and illustrative aero (unvalidated)</h3><p>",
"<h3>3D 投影面積と空力の参考値（未検証）</h3><p>"
],
"正面投影面積 ": [
"Projected frontal area ",
"前面投影面積 "
],
"（踩踏一圈 ": [
" (mean of ",
"（ペダル 1 回転 "
],
" 個曲柄位置平均，最小 ": [
" crank phases over one pedal turn, min ",
" 位置の平均、最小 "
],
"、最大 ": [
", max ",
"、最大 "
],
"（照片輪廓面積 ": [
" (photo silhouette area ",
"（写真のシルエット面積 "
],
"比例來源：": [
"scale source: ",
"スケール基準："
],
"已知長度參考（只在參考物所在的平面準確）": [
"known-length reference (exact only in the plane of the reference)",
"既知の長さの基準（基準物のある平面でのみ正確）"
],
"雙手寬備援（AI 關節點，較粗略）": [
"hand-width fallback (AI landmarks, rougher)",
"両手幅による代替（AI ランドマーク、粗い）"
],
"兩肘寬備援（AI 關節點，較粗略）": [
"elbow-width fallback (AI landmarks, rougher)",
"両肘幅による代替（AI ランドマーク、粗い）"
],
"示意 CdA（未驗證假設）": [
"Illustrative CdA (unvalidated assumption)",
"参考 CdA（未検証の仮定）"
],
" km/h 示意耗功約 ": [
" km/h illustrative power ≈ ",
" km/h の参考パワー 約 "
],
"正面面積 ": [
"Frontal area ",
"前面投影面積 "
],
" km/h 約 ": [
" km/h ≈ ",
" km/h 約 "
],
"（估算日期 ": [
" (estimated ",
"（推定日 "
],
"）</p>": [
")</p>",
"）</p>"
],
"<table class=\"stack\"><thead><tr><th>偏航角</th><th class=\"num\">投影面積</th><th class=\"num\">示意 CdA（未驗證）</th></tr></thead><tbody>": [
"<table class=\"stack\"><thead><tr><th>Yaw</th><th class=\"num\">Projected area</th><th class=\"num\">Illustrative CdA (unvalidated)</th></tr></thead><tbody>",
"<table class=\"stack\"><thead><tr><th>ヨー角</th><th class=\"num\">投影面積</th><th class=\"num\">参考 CdA（未検証）</th></tr></thead><tbody>"
],
"<p class=\"note\">投影面積由「6 風阻測試」頁的 3D 模型投影計算。CdA、耗功與各偏航角的數值只是示意：Cd 是假設值，側風修正也是簡化假設，沒有用風洞、場地測試或 CFD 驗證，不是量測到的阻力；該頁的氣流動畫同樣只是示意，不是 CFD。</p>": [
"<p class=\"note\">Projected area is computed by projecting the 3D model on the \"6 Aero test\" page. CdA, watts and the yaw rows are illustrative only: Cd is an assumed value and the crosswind correction is a simplified assumption, none of it validated against a wind tunnel, field test or CFD, and it is not measured drag. The airflow animation on that page is likewise an illustration, not CFD.</p>",
"<p class=\"note\">投影面積は「6 空力テスト」ページの 3D モデルを投影して計算しています。CdA・パワー・各ヨー角の値は参考例にすぎません：Cd は仮定値、横風補正も簡易な仮定で、風洞・実走テスト・CFD による検証はしておらず、実測の抗力ではありません。同ページの気流アニメも同じくイメージであり、CFD ではありません。</p>"
],
"新增「6 風阻測試」頁：依 fitting 數據建立 3D 騎士與安全帽模型，估算正面面積與多個偏航角的 CdA、顯示氣流示意，並可匯出 STL 給 CFD 使用；估算結果會顯示在 Fit 報告（使用者需求）": [
"New \"6 Aero test\" page: builds a 3D rider and helmet from your fit data, estimates frontal area and CdA across several yaw angles, shows an airflow view and exports STL for CFD; the estimate appears in the Fit report (user request)",
"「6 空力テスト」ページを追加：フィッティングデータから 3D のライダーとヘルメットを作り、前面投影面積と複数のヨー角での CdA を推定、気流を表示し、CFD 用に STL を書き出せます。推定結果は Fit レポートに表示（ユーザー要望）"
],
"掃描模型": [
"Scanned model",
"スキャンモデル"
],
"（實測正面面積 ": [
" (measured frontal area ",
"（実測前面投影面積 "
],
" m²）": [
" m²)",
" m²）"
],
"風阻測試頁新增「3D 掃描」：用兩台攝影機或照片自動去背，重建騎士 3D 外形，並用正面照實測正面面積校正；也可匯入手機掃描 App 的 GLB／OBJ／STL／PLY 檔。Fit 報告會標示是否使用掃描模型（使用者需求）": [
"Aero page adds \"3D scan\": two cameras or photos are auto-segmented to rebuild the rider's 3D shape, calibrated by the frontal area measured on the front photo; GLB/OBJ/STL/PLY files from phone scan apps can also be imported. The Fit report notes when a scanned model was used (user request)",
"空力テストページに「3D スキャン」を追加：2 台のカメラまたは写真から自動で人物を切り抜き、ライダーの 3D 形状を再構築、正面写真で実測した前面投影面積で補正します。スマホのスキャンアプリの GLB／OBJ／STL／PLY も読み込み可能。Fit レポートにスキャンモデル使用の有無を表示（ユーザー要望）"
],
"風阻測試頁加上 3D 建模示範影片（1 分 48 秒，中英雙字幕）": ["Added a 3D modelling demo video (1:48, Chinese and English subtitles) to the aero test page", "空力テストページに 3D モデリングのデモ動画を追加（1分48秒、中国語・英語字幕）"],
"後方：": [
"Rear: ",
"後方："
],
"後方": [
"Rear",
"後方"
],
"正面": [
"Front",
"正面"
],
"</span><b style=\"font-size:16px\">找不到騎士</b></div>": [
"</span><b style=\"font-size:16px\">No rider found</b></div>",
"</span><b style=\"font-size:16px\">ライダーが見つかりません</b></div>"
],
"<h3>後方分析（第二鏡頭）</h3>": [
"<h3>Rear-view analysis (second camera)</h3>",
"<h3>後方解析（2台目カメラ）</h3>"
],
"<h3>正面分析（第二鏡頭）</h3>": [
"<h3>Front-view analysis (second camera)</h3>",
"<h3>正面解析（2台目カメラ）</h3>"
],
"<table class=\"stack\"><thead><tr><th>項目</th><th class=\"num\">量測</th><th>說明</th></tr></thead><tbody>": [
"<table class=\"stack\"><thead><tr><th>Item</th><th class=\"num\">Measured</th><th>Notes</th></tr></thead><tbody>",
"<table class=\"stack\"><thead><tr><th>項目</th><th class=\"num\">計測値</th><th>説明</th></tr></thead><tbody>"
],
"</tbody></table><p class=\"note\">後方共 ": [
"</tbody></table><p class=\"note\">Rear view: ",
"</tbody></table><p class=\"note\">後方 計 "
],
"後方視角看骨盆擺動與膝蓋軌跡最清楚；AI 從背後判斷左右時以畫面位置為準（騎士左側＝畫面左側），接近門檻的結果請用貼紙模式複測。</p>": [
"The rear view shows pelvic sway and knee tracking most clearly. From behind, left and right are assigned by image position (rider's left = image left). Re-test results near a threshold with markers.</p>",
"後方視点は骨盤の揺れと膝の軌跡が最もよく見えます。背後からの左右は画面上の位置で判定します（ライダーの左＝画面の左）。しきい値に近い結果はマーカーモードで再測定してください。</p>"
],
"後方視角": [
"Rear view",
"後方視点"
],
"正面視角": [
"Front view",
"正面視点"
],
"＋ 第二鏡頭（正面／後方分析）": [
"+ Second camera (front / rear analysis)",
"＋ 2台目カメラ（正面／後方解析）"
],
"第二鏡頭可選「正面」或「後方」：後方視角最適合看骨盆左右擺動、骨盆高低差與左右膝蓋軌跡，左右以畫面位置判斷；報告會標示為後方分析（使用者需求）": [
"The second camera can be set to \"Front\" or \"Rear\". The rear view is best for pelvic sway, pelvic height difference and left/right knee tracking; sides are assigned by image position, and the report labels it as rear-view analysis (user request)",
"2台目カメラを「正面」または「後方」に設定可能に。後方視点は骨盤の左右の揺れ・高さの差・左右の膝の軌跡を見るのに最適で、左右は画面上の位置で判定。レポートには後方解析と表示（ユーザー要望）"
],
"後方輪廓面積": ["Rear outline area","後方輪郭面積"],
"＋ 第三鏡頭（": [
"+ Third camera (",
"＋ 3台目カメラ（"
],
"分析）": [
" analysis)",
"解析）"
],
"分析模型載入失敗：": [
" analysis model failed to load: ",
"解析モデルの読み込みに失敗："
],
"只偵測到兩台攝影機。接上第三台後，在第三畫面右上角選擇它。": [
"Only two cameras detected. Connect a third one, then pick it at the top right of the third view.",
"カメラが 2 台しか検出されません。3 台目を接続し、3 つ目の画面右上で選択してください。"
],
"第三鏡頭開啟失敗：": [
"Third camera failed to open: ",
"3台目カメラを開けません："
],
"這台攝影機已用於另一個畫面，請選另一台。": [
"This camera is already used by another view; choose a different one.",
"このカメラは別の画面で使用中です。別のカメラを選んでください。"
],
"沒有其他可用的攝影機，請再接上一台。": [
"No spare camera available; connect another one.",
"空いているカメラがありません。もう1台接続してください。"
],
"<h3>後方分析</h3>": [
"<h3>Rear-view analysis</h3>",
"<h3>後方解析</h3>"
],
"<h3>正面分析</h3>": [
"<h3>Front-view analysis</h3>",
"<h3>正面解析</h3>"
],
"第二鏡頭方向": [
"Second camera direction",
"2台目カメラの向き"
],
"第三鏡頭": [
"Third camera",
"3台目カメラ"
],
"第二鏡頭（正面／後方）型號": [
"Second camera (front / rear) model",
"2台目カメラ（正面／後方）の機種"
],
"第二鏡頭型號": [
"Second camera model",
"2台目カメラの機種"
],
"第三鏡頭型號": [
"Third camera model",
"3台目カメラの機種"
],
"＋ 第三鏡頭（後方分析）": [
"+ Third camera (rear analysis)",
"＋ 3台目カメラ（後方解析）"
],
"可以三個鏡頭同時開：側面＋正面＋後方。開了第二鏡頭後會出現「＋ 第三鏡頭」，第三鏡頭自動取第二鏡頭的另一個方向（第二選正面，第三就是後方），報告會分別列出正面分析與後方分析（使用者需求）": [
"All three cameras can run at once: side + front + rear. After opening the second camera, a \"+ Third camera\" button appears; the third camera automatically takes the other direction (if the second is front, the third is rear), and the report lists front and rear analysis separately (user request)",
"3 台のカメラを同時に使用可能に：側面＋正面＋後方。2台目を開くと「＋ 3台目カメラ」が表示され、3台目は自動的に2台目と反対の向き（2台目が正面なら3台目は後方）になります。レポートには正面解析と後方解析を別々に表示（ユーザー要望）"
],
"三鏡頭分析方式": [
"Three-camera analysis mode",
"3 台カメラの解析方式"
],
"三鏡頭同時分析": [
"Analyse all three cameras at once",
"3 台同時に解析"
],
"正面／後方輪流（每 10 秒）": [
"Alternate front / rear (every 10 s)",
"正面／後方を交互に（10 秒ごと）"
],
"正面／後方輪流（每 20 秒）": [
"Alternate front / rear (every 20 s)",
"正面／後方を交互に（20 秒ごと）"
],
"正面／後方輪流（每 30 秒）": [
"Alternate front / rear (every 30 s)",
"正面／後方を交互に（30 秒ごと）"
],
"</span><b style=\"font-size:16px\">輪流暫停，": [
"</span><b style=\"font-size:16px\">Paused (alternating), analysing in ",
"</span><b style=\"font-size:16px\">交互解析で一時停止、あと "
],
" 秒後分析</b></div>": [
" s</b></div>",
" 秒で解析</b></div>"
],
"三鏡頭可選「正面／後方輪流分析」（每 10、20 或 30 秒切換）：側面一直分析，正面與後方輪流跑 AI，電腦負擔約減少三分之一；沒輪到的畫面照常顯示（使用者建議）": [
"Three cameras can now use \"alternate front / rear\" analysis (switching every 10, 20 or 30 s): the side view is always analysed while front and rear take turns running the AI, cutting the load by about a third; the idle view keeps showing live video (user suggestion)",
"3 台カメラで「正面／後方を交互に解析」を選択可能に（10・20・30 秒ごとに切替）：側面は常に解析し、正面と後方が交互に AI を実行するため負荷が約 3 分の 1 減ります。待機中の画面も映像は表示されます（ユーザー提案）"
],
"檢查中…請騎士正常踩踏約 8 秒": [
"Checking… keep pedalling normally for about 8 seconds",
"チェック中…約 8 秒間ふだん通りペダリングしてください"
],
"有效畫面不足，請確認騎士全身入鏡並持續踩踏後再檢查一次。": [
"Not enough usable frames. Make sure the whole rider is in view and keep pedalling, then check again.",
"有効なフレームが足りません。ライダー全身が映っていることを確認し、ペダリングを続けてから再チェックしてください。"
],
"騎士碰到畫面邊緣": [
"Rider touches the frame edge",
"ライダーが画面の端にかかっています"
],
"身體有部分超出或貼近畫面邊緣，邊緣是廣角變形最大的位置。": [
"Part of the body is outside or close to the frame edge, where wide-angle distortion is largest.",
"体の一部が画面外か端に近く、端は広角の歪みが最も大きい位置です。"
],
"攝影機往後退，或改用 1×／2× 鏡頭，讓整個人和單車都在畫面內並留一點空間。": [
"Move the camera back or switch to the 1×/2× lens so the whole rider and bike fit with some margin.",
"カメラを後ろに下げるか 1×／2× レンズに切り替え、ライダーとバイク全体が余裕をもって収まるようにしてください。"
],
"鏡頭太近": [
"Camera too close",
"カメラが近すぎます"
],
"騎士佔畫面高度約 ": [
"Rider fills about ",
"ライダーが画面の高さの約 "
],
"退到 3–5 公尺並用較窄的畫角（1× 或 2×），佔畫面 6–8 成即可。": [
"Move back to 3–5 m and use a narrower field of view (1× or 2×); 60–80% of the frame is enough.",
"3–5 m 下がって画角を狭く（1× か 2×）し、画面の 6–8 割に収めてください。"
],
"鏡頭太遠": [
"Camera too far",
"カメラが遠すぎます"
],
"騎士只佔畫面高度約 ": [
"Rider fills only about ",
"ライダーが画面の高さの約 "
],
"%，關節點解析度不足。": [
"% of the frame height, too few pixels for the joints.",
"% しかなく、関節点の解像度が足りません。"
],
"靠近一點或用 2× 鏡頭，讓騎士佔畫面約 6–8 成。": [
"Move closer or use the 2× lens so the rider fills about 60–80% of the frame.",
"少し近づくか 2× レンズを使い、ライダーが画面の 6–8 割になるようにしてください。"
],
"距離與構圖合適": [
"Distance and framing are good",
"距離と構図は適切です"
],
"騎士不在畫面中央": [
"Rider is not centred",
"ライダーが画面の中央にいません"
],
"偏向畫面": [
"Offset toward the ",
"画面の"
],
"側約 ": [
" by about ",
"側に約 "
],
"% 畫面寬。": [
"% of the frame width.",
"%（画面幅比）ずれています。"
],
"把鏡頭對準 BB 與坐墊之間，讓騎士在畫面正中央；越靠邊緣變形越大。": [
"Aim the camera between the BB and the saddle so the rider is in the middle; distortion grows toward the edges.",
"BB とサドルの間にカメラを向け、ライダーを画面中央にしてください。端に行くほど歪みが大きくなります。"
],
"騎士在畫面中央": [
"Rider is centred",
"ライダーは画面中央です"
],
"偏移約 ": [
"Offset about ",
"ずれ約 "
],
"透視變形明顯": [
"Strong perspective distortion",
"遠近の歪みが大きいです"
],
"靠鏡頭那條腿看起來比另一條長 ": [
"The leg nearer the camera looks longer than the other by ",
"カメラ側の脚がもう一方より長く見えます："
],
"鏡頭離騎士太近。退到 3–5 公尺再用 2× 拉近，遠近兩腳的比例會接近 1。": [
"The camera is too close to the rider. Move back to 3–5 m and zoom with 2×; the near/far leg ratio will approach 1.",
"カメラがライダーに近すぎます。3–5 m 下がって 2× でズームすると、手前と奥の脚の比率が 1 に近づきます。"
],
"有些透視變形": [
"Some perspective distortion",
"やや遠近の歪みがあります"
],
"可以再退後一點，角度會更準。": [
"Moving back a little more will make the angles more accurate.",
"もう少し下がると角度がより正確になります。"
],
"透視變形小": [
"Little perspective distortion",
"遠近の歪みは小さいです"
],
"遠近兩腳長度差 ": [
"Near/far leg length difference ",
"手前と奥の脚の長さの差 "
],
"無法判斷透視變形": [
"Can't judge perspective distortion",
"遠近の歪みを判定できません"
],
"另一側的腿被擋住，AI 看不到。": [
"The far leg is hidden, so the AI can't see it.",
"奥側の脚が隠れていて AI が見えません。"
],
"不影響量測；只要確認攝影機距離 3 公尺以上即可。": [
"This doesn't affect measurement; just make sure the camera is at least 3 m away.",
"計測には影響しません。カメラが 3 m 以上離れていることだけ確認してください。"
],
"鏡頭可能沒有正對車身側面": [
"Camera may not be square to the bike",
"カメラがバイクの真横を向いていない可能性"
],
"腳的踩踏軌跡左右被壓扁（寬高比 ": [
"The pedalling path is squashed horizontally (aspect ",
"ペダリングの軌跡が左右につぶれています（縦横比 "
],
"）。": [
").",
"）。"
],
"鏡頭朝車頭或車尾偏了，請轉到和車身垂直，角度會被低估或高估。": [
"The camera points toward the front or rear of the bike. Turn it perpendicular to the bike, otherwise angles are under- or over-estimated.",
"カメラが前輪側か後輪側を向いています。バイクと垂直になるように回してください。角度が過小・過大になります。"
],
"鏡頭可能往上或往下傾斜": [
"Camera may be tilted up or down",
"カメラが上下に傾いている可能性"
],
"腳的踩踏軌跡上下被壓扁（寬高比 ": [
"The pedalling path is squashed vertically (aspect ",
"ペダリングの軌跡が上下につぶれています（縦横比 "
],
"把鏡頭放在 BB 到坐墊之間的高度並保持水平，不要俯拍或仰拍。": [
"Place the camera between BB and saddle height and keep it level; don't shoot from above or below.",
"カメラを BB からサドルの間の高さに置いて水平に保ち、見下ろしや見上げで撮らないでください。"
],
"鏡頭與車身垂直": [
"Camera is square to the bike",
"カメラはバイクと垂直です"
],
"踩踏軌跡寬高比 ": [
"Pedalling path aspect ",
"ペダリング軌跡の縦横比 "
],
"，接近正圓。": [
", close to a circle.",
"、ほぼ正円です。"
],
"鏡頭可能太高": [
"Camera may be too high",
"カメラが高すぎる可能性"
],
"畫面中心高於骨盆。": [
"The frame centre is above the pelvis.",
"画面の中心が骨盤より上です。"
],
"把鏡頭降到 BB 與坐墊之間的高度。": [
"Lower the camera to between BB and saddle height.",
"カメラを BB とサドルの間の高さまで下げてください。"
],
"鏡頭可能太低": [
"Camera may be too low",
"カメラが低すぎる可能性"
],
"畫面中心低於腳踏位置。": [
"The frame centre is below the pedals.",
"画面の中心がペダルより下です。"
],
"把鏡頭升到 BB 與坐墊之間的高度。": [
"Raise the camera to between BB and saddle height.",
"カメラを BB とサドルの間の高さまで上げてください。"
],
"鏡頭位置需要調整": [
"Camera position needs adjusting",
"カメラ位置の調整が必要です"
],
"大致可以，有幾點可以再改善": [
"Mostly fine, a few things could be better",
"おおむね良好、いくつか改善できます"
],
"鏡頭位置良好": [
"Camera position is good",
"カメラ位置は良好です"
],
"鏡頭位置檢查": [
"Camera placement check",
"カメラ位置チェック"
],
"重新檢查": [
"Check again",
"再チェック"
],
"廣角鏡頭在畫面邊緣與近距離時變形最大。手機請用 1× 或 2×，不要用 0.5× 超廣角；攝影機放在車子正側面 3–5 公尺、高度約在 BB 到坐墊之間，騎士與單車放在畫面中央並佔畫面高度約 6–8 成。": [
"Wide-angle lenses distort most at the frame edges and at close range. On a phone use 1× or 2×, not the 0.5× ultra-wide. Put the camera square to the side of the bike, 3–5 m away, between BB and saddle height, with rider and bike centred and filling about 60–80% of the frame height.",
"広角レンズは画面の端と近距離で最も歪みます。スマホは 0.5× の超広角ではなく 1× か 2× を使ってください。カメラはバイクの真横 3–5 m、高さは BB からサドルの間に置き、ライダーとバイクを画面中央に、高さの 6–8 割程度に収めてください。"
],
"新增「鏡頭位置檢查」：騎士踩踏約 8 秒後，自動檢查距離與構圖、是否在畫面中央、遠近兩腳比例（透視變形）、鏡頭是否與車身垂直、鏡頭高度，並提醒手機不要用 0.5× 超廣角，避免廣角失真（使用者需求）": [
"New \"Camera placement check\": after about 8 seconds of pedalling it checks distance and framing, centring, the near/far leg ratio (perspective distortion), whether the camera is square to the bike, and camera height, and reminds phone users not to use the 0.5× ultra-wide, to avoid wide-angle distortion (user request)",
"「カメラ位置チェック」を追加：約 8 秒のペダリングで、距離と構図、画面中央か、手前と奥の脚の比率（遠近の歪み）、カメラがバイクと垂直か、カメラの高さを自動チェックし、スマホは 0.5× 超広角を使わないよう案内。広角歪みを防ぎます（ユーザー要望）"
],
"更新 1 分鐘教學影片：照最新介面重新錄製（含鏡頭位置檢查與第二、第三鏡頭），加上中英雙字幕（使用者需求）": ["Updated the 1-minute tutorial video: re-recorded on the latest interface (including the camera placement check and the second and third cameras), with Chinese and English subtitles (user request)", "1 分チュートリアル動画を更新：最新の画面で撮り直し（カメラ位置チェック、2台目・3台目カメラを含む）、中国語・英語の字幕付き（ユーザー要望）"],
"膝角曲線（側面錄影記錄）": [
"Knee angle curve (side-view recording)",
"膝角度カーブ（側面の記録）"
],
"記錄側：左": [
"Recorded side: left",
"記録側：左"
],
"記錄側：右": [
"Recorded side: right",
"記録側：右"
],
"記錄側：未知": [
"Recorded side: unknown",
"記録側：不明"
],
"納入完整圈數：": [
"Complete strokes included: ",
"採用した完全な回転数："
],
"有數值的時間區間：": [
"Time bins with a value: ",
"値のある時間区間："
],
"沒有任何時間區間累積到 3 圈可靠資料，因此不畫曲線。": [
"No time bin reached 3 strokes of reliable data, so no curve is drawn.",
"信頼できるデータが 3 回転分そろった時間区間がないため、カーブは描画しません。"
],
"一圈時間的百分比（不是曲柄角度）": [
"% of stroke time (not crank angle)",
"1 回転の時間に対する割合（クランク角ではありません）"
],
"膝角曲線圖：橫軸為一圈時間的百分比，縱軸為膝角": [
"Knee angle curve: horizontal axis is % of stroke time, vertical axis is knee angle",
"膝角度カーブ：横軸は 1 回転の時間に対する割合、縦軸は膝角度"
],
"曲線最低：": [
"Curve minimum: ",
"カーブの最小："
],
"曲線最高：": [
"Curve maximum: ",
"カーブの最大："
],
"資料不足的區間：": [
"Bins without enough data: ",
"データ不足の区間："
],
"（灰色，未內插）": [
" (grey, not interpolated)",
"（灰色、補間なし）"
],
"沒有資料不足的區間": [
"No bins without enough data",
"データ不足の区間はありません"
],
"。這些是各區間的中位數，會比上表的最大、最小膝角平緩，兩者不能互相取代。": [
". These are per-bin medians, so they are flatter than the maximum and minimum knee angles in the table above; the two are not interchangeable.",
"。これらは各区間の中央値で、上の表の最大・最小膝角度より平坦になります。互いに置き換えることはできません。"
],
"顯示各時間區間的數值表": [
"Show the table of values for each time bin",
"各時間区間の数値表を表示"
],
"時間區間": [
"Time bin",
"時間区間"
],
"膝角中位數": [
"Median knee angle",
"膝角度の中央値"
],
"納入圈數": [
"Strokes included",
"採用回転数"
],
"資料不足": [
"Not enough data",
"データ不足"
],
"橫軸是時間，不是量測到的曲柄角度：每一圈從偵測到腳掌越過踏板軌跡上方的時刻起算，到下一次為止，依實際畫格時間戳記等分成 24 個時間區間。一圈內踩踏速度並不均勻，所以時間百分比不能換算成曲柄位置。每圈先取各區間的中位數，再取各圈的中位數；可靠度不足的畫格、被捨棄的圈與量測側改變的圈都不計入，不足 3 圈的區間留空，不做內插。此曲線只供觀察，不影響其他量測與調整建議，也不用於任何風阻估算。": [
"The horizontal axis is time, not a measured crank angle: each stroke runs from the moment the foot is detected crossing over the top of the pedal path to the next such moment, and is split into 24 equal time bins using the real frame timestamps. Pedalling speed is not constant within a stroke, so % of time cannot be converted to crank position. Each stroke gives a median per bin, then the median across strokes is taken; unreliable frames, rejected strokes and strokes where the measured side changed are left out, and a bin with fewer than 3 strokes stays empty with no interpolation. This curve is for observation only: it does not affect the other measurements or the recommendations, and is not used for any aerodynamic estimate.",
"横軸は時間で、計測したクランク角ではありません。各回転は、足がペダル軌道の上側を越えたと検出した時点から次に検出した時点までとし、実際のフレームのタイムスタンプで 24 の等しい時間区間に分けます。1 回転の中でペダリング速度は一定ではないため、時間の割合をクランク位置に換算することはできません。回転ごとに各区間の中央値を取り、さらに回転間の中央値を取ります。信頼度の低いフレーム、除外された回転、計測側が変わった回転は含めず、3 回転に満たない区間は空白のままで補間しません。このカーブは観察用で、他の計測値や調整の提案には影響せず、空力の推定にも使いません。"
],
"此曲線來自錄影記錄，不包含之後的手動校正。": [
"This curve comes from the recording and does not include later manual corrections.",
"このカーブは記録時のもので、その後の手動補正は反映されません。"
],
"上半身姿勢穩定度（風阻比較用）": [
"Upper-body posture stability (for aero comparisons)",
"上半身の姿勢の安定性（空力比較用）"
],
"比較兩次風阻測試前，先確認上半身姿勢是否相同、是否穩定。每個項目列出中位數、P5–P95 區間（第 5 到第 95 百分位）與有效數量；側面以「圈」為單位，正面與後方以「畫格」為單位，各鏡頭分開統計。": [
"Before comparing two aero tests, check that the upper-body posture was the same and steady in both. Each item shows the median, the P5–P95 interval (5th to 95th percentile) and the number of valid samples. The side view is counted per pedal stroke, the front and rear views per video frame, and each camera is summarized separately.",
"2 回の空力テストを比べる前に、上半身の姿勢が同じで安定していたかを確認します。各項目に中央値、P5–P95 区間（5～95 パーセンタイル）、有効数を表示します。側面は「回転」単位、正面と後方は「フレーム」単位で、カメラごとに分けて集計します。"
],
"<table class=\"stack\"><thead><tr><th>項目</th><th class=\"num\">中位數</th><th class=\"num\">P5–P95</th><th class=\"num\">有效數</th><th>說明</th></tr></thead><tbody>": [
"<table class=\"stack\"><thead><tr><th>Item</th><th class=\"num\">Median</th><th class=\"num\">P5–P95</th><th class=\"num\">Valid</th><th>Notes</th></tr></thead><tbody>",
"<table class=\"stack\"><thead><tr><th>項目</th><th class=\"num\">中央値</th><th class=\"num\">P5–P95</th><th class=\"num\">有効数</th><th>説明</th></tr></thead><tbody>"
],
"側面鏡頭（每圈統計）": [
"Side camera (per pedal stroke)",
"側面カメラ（回転ごとの集計）"
],
"正面鏡頭（每畫格統計）": [
"Front camera (per frame)",
"正面カメラ（フレームごとの集計）"
],
"後方鏡頭（每畫格統計）": [
"Rear camera (per frame)",
"後方カメラ（フレームごとの集計）"
],
"軀幹角（肩–髖連線）": [
"Torso angle (shoulder–hip line)",
"体幹角（肩–股関節ライン）"
],
"肩–髖連線與水平線的夾角，不是脊椎彎曲度。每圈先取中位數，再跨圈統計。": [
"Angle between the shoulder–hip line and horizontal; not spinal curvature. One median per stroke, then summarized across strokes.",
"肩–股関節ラインと水平線の角度で、背骨の曲がり具合ではありません。回転ごとに中央値を取り、回転間で集計します。"
],
"手肘間距（% 肩距）": [
"Elbow span (% of shoulder span)",
"肘の間隔（肩間距離比 %）"
],
"左右手肘距離 ÷ 左右肩膀距離": [
"Distance between the elbows ÷ distance between the shoulders",
"左右の肘の距離 ÷ 左右の肩の距離"
],
"鼻尖高度（% 肩距）": [
"Nose height (% of shoulder span)",
"鼻先の高さ（肩間距離比 %）"
],
"鼻尖高於肩線的距離 ÷ 肩距；正值＝在肩線上方": [
"Height of the nose above the shoulder line ÷ shoulder span; positive = above the line",
"肩ラインから鼻先までの高さ ÷ 肩間距離。正の値＝肩ラインより上"
],
"鼻尖水平偏移（% 肩距）": [
"Nose horizontal offset (% of shoulder span)",
"鼻先の左右のずれ（肩間距離比 %）"
],
"鼻尖偏離兩肩中點的水平距離 ÷ 肩距；正值＝偏向畫面右側": [
"Horizontal distance of the nose from the shoulder midpoint ÷ shoulder span; positive = toward frame right",
"両肩の中点から鼻先までの水平距離 ÷ 肩間距離。正の値＝画面右寄り"
],
" ～ ": [
" to ",
" ～ "
],
"（需 ≥": [
" (needs ≥",
"（必要数 ≥"
],
"後方視角看不到臉，因此不量測頭部位置。": [
"The face is not visible from behind, so head position is not measured in the rear view.",
"後方からは顔が見えないため、頭の位置は計測しません。"
],
"側面": [
"Side",
"側面"
],
"此紀錄沒有以下視角的姿勢穩定度資料：": [
"This record has no posture stability data for: ",
"この記録には次の視点の姿勢安定性データがありません："
],
"門檻：側面至少要有 3 圈被接受、且肩與髖關節點可靠的完整圈；正面與後方的每個項目至少要有 20 個相關關節點（肩、肘、鼻尖）清楚可見、且肩距有效的畫格。未達門檻的項目顯示「資料不足」，不以 0 或估計值代替。這些數值只描述記錄期間的姿勢，不代表空氣阻力大小，不用於任何風阻估算，也不產生調整建議。": [
"Thresholds: the side view needs at least 3 accepted full strokes with reliable shoulder and hip landmarks. Each front or rear item needs at least 20 frames in which its landmarks (shoulders, elbows, nose) are clearly visible and the shoulder span is usable. Items below the threshold show \"Not enough data\" instead of 0 or an estimate. These figures only describe the posture during the recording. They do not indicate how much air resistance there is, are not used in any aero estimate, and produce no adjustment advice.",
"基準：側面は、採用された完全な回転のうち肩と股関節の点が信頼できるものが 3 回転以上必要です。正面と後方の各項目は、関係する点（肩、肘、鼻先）がはっきり見え、肩間距離が有効なフレームが 20 以上必要です。基準に満たない項目は「データ不足」と表示し、0 や推定値で埋めません。これらの数値は記録中の姿勢を示すだけで、空気抵抗の大小を表すものではなく、空力の推定には使わず、調整の提案も行いません。"
],
"軀幹角穩定度來自錄影記錄，不包含之後的手動校正。": [
"Torso angle stability comes from the recording and does not include later manual corrections.",
"体幹角の安定性は記録時のもので、その後の手動補正は反映されません。"
],
"沒有可用的比例尺（未填把手寬度 L／計時車的 PW，或手腕、手肘清楚可見的畫格不足 20 格），長度以像素表示。": [
"No usable scale (bar width L, or PW for TT, not entered, or fewer than 20 frames with clearly visible wrists or elbows); lengths shown in pixels.",
"使える縮尺がありません（ハンドル幅 L／TT の PW が未入力、または手首・肘がはっきり見えるフレームが 20 未満）。長さはピクセル表示です。"
],
"此紀錄來自舊版，當時未檢查頭、肘、腕關節點的可見度，因此不顯示頭部、手肘、握點數值與 mm 換算；重新記錄即可取得。": [
"This record is from an older version that did not check head, elbow and wrist landmark visibility, so head, elbow and grip values and mm conversions are not shown. Record again to get them.",
"この記録は旧バージョンのもので、頭・肘・手首の点の見え方を確認していなかったため、頭部・肘・グリップの数値と mm 換算は表示しません。記録し直すと表示されます。"
],
"沒頂風瓦數卻比別人高？還是換換病發作想改車？": ["No headwind, yet you need more watts than everyone else? Or just got the upgrade itch?", "向かい風でもないのに人よりワットが必要？それともパーツ交換病が出た？"],
"側拍 AI 姿勢診斷 · 車架與零件（龍頭/曲柄/坐墊）幾何推算 · 30 秒生成專屬 Fit 報告": ["Side-view AI posture diagnosis · Frame and part (stem / crank / saddle) geometry · Your own Fit report in 30 seconds", "側面 AI 姿勢診断 · フレームとパーツ（ステム／クランク／サドル）のジオメトリ推定 · 30 秒で専用 Fit レポート"],
"首頁換上新的主標題與副標題": ["New main title and subtitle on the home page", "トップページのタイトルとサブタイトルを変更"],
"姿勢比較（同一客戶、同一項目的兩筆紀錄）": ["Posture comparison (two saved sessions, same client and discipline)", "姿勢の比較（同じクライアント・同じ種目の 2 件の記録）"],
"A（基準）": ["A (baseline)", "A（基準）"],
"B（比較）": ["B (compared)", "B（比較）"],
"<table class=\"stack\"><thead><tr><th>項目</th><th class=\"num\">A 中位數（P5–P95）</th><th class=\"num\">B 中位數（P5–P95）</th><th class=\"num\">B − A（中位數）</th><th class=\"num\">有效數 A / B</th></tr></thead><tbody>": [
"<table class=\"stack\"><thead><tr><th>Item</th><th class=\"num\">A median (P5–P95)</th><th class=\"num\">B median (P5–P95)</th><th class=\"num\">B − A (median)</th><th class=\"num\">Valid A / B</th></tr></thead><tbody>",
"<table class=\"stack\"><thead><tr><th>項目</th><th class=\"num\">A 中央値（P5–P95）</th><th class=\"num\">B 中央値（P5–P95）</th><th class=\"num\">B − A（中央値）</th><th class=\"num\">有効数 A / B</th></tr></thead><tbody>"
],
"這兩筆紀錄沒有可比對的相同項目。": ["These two sessions have no item in common to compare.", "この 2 件の記録には比較できる共通の項目がありません。"],
"預設比較最近兩筆可比對的紀錄，也可以自行選擇。B − A 是兩筆中位數的差，正負號只表示方向。只列出兩筆紀錄都有足夠有效資料的項目：側面需為同一量測側且各至少 3 圈；正面與後方依視角配對、各至少 20 格，後方不量測頭部。這些數值只描述姿勢的差異，不表示哪一次較好。請在相同的相機位置、單車設定與騎乘強度下記錄，差異才有參考價值。": [
"The two most recent comparable sessions are shown by default; you can pick others. B − A is the difference between the two medians, and its sign only shows direction. Only items with enough valid data in both sessions are listed: the side view needs the same measured side and at least 3 strokes in each; front and rear are matched by view with at least 20 frames in each, and head position is not measured from behind. These figures only describe how the posture differed, not which session was better. Record with the same camera position, bike setup and riding intensity for the difference to be meaningful.",
"既定では比較できる直近 2 件の記録を表示します。別の記録を選ぶこともできます。B − A は 2 件の中央値の差で、符号は向きを示すだけです。両方の記録に十分な有効データがある項目だけを表示します。側面は同じ計測側で各 3 回転以上、正面と後方は視点ごとに対応させて各 20 フレーム以上が必要で、後方では頭の位置を計測しません。これらの数値は姿勢の違いを示すだけで、どちらが良いかを示すものではありません。同じカメラ位置、同じバイク設定、同じ運動強度で記録すると、差を参考にできます。"
],
"攝影機沒有送出畫面，改用較低解析度重新開啟…": ["The camera sent no frames; reopening at a lower resolution…", "カメラから映像が来ません。低い解像度で開き直しています…"],
"攝影機已改用 640×480 / 30 fps 開啟。": ["Camera reopened at 640×480 / 30 fps.", "カメラを 640×480 / 30 fps で開き直しました。"],
"攝影機沒有畫面": ["No picture from the camera", "カメラの映像がありません"],
"這台攝影機已開啟但沒有送出畫面。常見原因：多台 USB 攝影機接在同一個 USB 集線器或同一組 USB 孔，頻寬不足；或攝影機正被其他程式（Zoom、相機 App、另一個瀏覽器分頁）使用。請把攝影機分接到電腦不同側的 USB 孔、關掉其他使用相機的程式，再按「關閉攝影機」後重新開啟，或在旁邊的選單換一台。": ["The camera opened but sends no frames. Common causes: several USB cameras on one hub or one group of USB ports without enough bandwidth, or the camera is in use by another program (Zoom, the Camera app, another browser tab). Plug the cameras into USB ports on different sides of the computer, close other programs using the camera, then press \"Close camera\" and open it again, or pick another camera in the menu next to it.", "カメラは開きましたが映像が届きません。よくある原因：複数の USB カメラを同じハブや同じ USB ポート群につないで帯域が足りない、または他のプログラム（Zoom、カメラアプリ、別のブラウザタブ）がカメラを使用中。カメラをパソコンの別々の USB ポートにつなぎ、カメラを使う他のプログラムを閉じてから「カメラを閉じる」で開き直すか、隣のメニューで別のカメラを選んでください。"],
"開啟攝影機的修正": ["Camera opening fix", "カメラ起動の修正"],
"開啟攝影機後畫面沒反應時，會自動改用 640×480／30 fps 重新開啟；仍然沒有畫面時，提示多台 USB 攝影機分接不同 USB 孔或關閉占用相機的程式（使用者回報）。": ["If the camera opens but shows nothing, it is reopened automatically at 640×480 / 30 fps; if there is still no picture, a message suggests using separate USB ports for multiple cameras or closing programs that hold the camera (user report).", "カメラを開いても映像が出ない場合、自動で 640×480／30 fps で開き直します。それでも映像がなければ、複数の USB カメラを別々のポートにつなぐか、カメラを使用中のプログラムを閉じるよう案内します（ユーザー報告）。"],
"3D 掃描可以一個人完成": ["3D scan can be done alone", "3D スキャンをひとりで"],
"「3D 掃描」新增「一個人用：倒數自動拍」：按下後有 10 秒走到訓練台擺好姿勢，倒數會嗶聲並語音報數，時間到自動拍下；也可連拍 3 次（每次間隔 5 秒），拍完自動建立 3D 模型（使用者需求）。": ["\"3D scan\" adds \"Solo: countdown auto-capture\": after pressing it you have 10 s to get on the trainer and hold your position; the countdown beeps and calls out the numbers and captures automatically. A 3-shot burst (5 s apart) is also available, and the 3D model is built automatically afterwards (user request).", "「3D スキャン」に「ひとりで：カウントダウン自動撮影」を追加：押してから 10 秒でトレーナーに乗って姿勢を整えられ、カウントダウンはビープ音と音声で数えて自動撮影します。3 回連続（5 秒間隔）も選べ、撮影後は自動で 3D モデルを作成します（ユーザー要望）。"],
"完整踩踏圈數不足（": ["Not enough complete pedal cycles (", "完全なペダル回転数が不足（"],
" 圈），報告維持上一次的結果。請記錄更久一點再停止。": [" cycles); the report keeps the previous result. Record a little longer before stopping.", " 回転）。レポートは前回の結果のままです。もう少し長く記録してから停止してください。"],
"✓ Fit 報告已更新": ["✓ Fit report updated", "✓ Fit レポートを更新しました"],
"⚠️ Fit 報告沒有更新": ["⚠️ Fit report not updated", "⚠️ Fit レポートは更新されていません"],
"查看報告": ["View report", "レポートを見る"],
"停止記錄後一定會提示報告是否更新": ["Stopping a recording always says whether the report was updated", "記録停止後にレポート更新の有無を必ず表示"],
"每次按「停止記錄」，畫面下方都會出現提示：成功時顯示「✓ Fit 報告已更新」、記錄時間、圈數，以及「查看報告」按鈕，「4 Fit 報告」分頁也會標綠線；圈數不足時則顯示「Fit 報告沒有更新」與原因（使用者需求）。": ["Every time you press \"Stop recording\", a banner appears at the bottom: on success it shows \"✓ Fit report updated\" with the time, the number of cycles and a \"View report\" button, and the \"4 Fit report\" tab gets a green underline; if there were too few cycles it says \"Fit report not updated\" and why (user request).", "「記録停止」を押すたびに画面下部に表示：成功時は「✓ Fit レポートを更新しました」、記録時刻、回転数、「レポートを見る」ボタンを表示し、「4 Fit レポート」タブに緑線が付きます。回転数が足りない場合は「Fit レポートは更新されていません」と理由を表示（ユーザー要望）。"],
"Email（寄報告用）": ["Email (for sending the report)", "メール（レポート送付用）"],
"寄報告給客戶": ["Email report to client", "クライアントにレポートを送る"],
"寄給客戶": ["Email client", "クライアントに送る"],
"請先在「3 騎士身材」填寫客戶的 Email。": ["Enter the client's email under \"3 Rider body\" first.", "先に「3 ライダー体格」でクライアントのメールを入力してください。"],
"\n\n完整報告（含圖片）請見附件 PDF。": ["\n\nThe full report with images is in the attached PDF.", "\n\n画像付きの完全なレポートは添付の PDF をご覧ください。"],
"已開啟郵件程式，收件人：": ["Opened your mail app, to: ", "メールアプリを開きました。宛先："],
"。完整文字也已複製到剪貼簿；PDF 請用「列印／存成 PDF」後當附件加入。": [". The full text is also copied to the clipboard; for a PDF, use Print / Save as PDF and attach it.", "。全文はクリップボードにもコピーしました。PDF は「印刷／PDF に保存」で作成して添付してください。"],
"客戶 Email，fitting 完一鍵寄報告": ["Client email: send the report in one tap after fitting", "クライアントのメール：フィッティング後ワンタップでレポート送信"],
"「3 騎士身材」新增客戶 Email 欄位，會跟著客戶資料保存。按「停止記錄」更新報告後，提示上會多一個「寄給客戶」按鈕；Fit 報告頁也有「寄報告給客戶」。會用你電腦的郵件程式開好收件人、主旨和報告摘要，完整文字同時複製到剪貼簿，PDF 可列印存檔後當附件。報告不經過本網站的伺服器（使用者需求）。": ["\"3 Rider body\" has a new client Email field, saved with the client record. After \"Stop recording\" updates the report, the notice gains an \"Email client\" button, and the Fit report page has \"Email report to client\". It opens your own mail app with the recipient, subject and report summary filled in, copies the full text to the clipboard, and you can attach a PDF made with Print / Save as PDF. The report never passes through this site's servers (user request).", "「3 ライダー体格」にクライアントのメール欄を追加し、クライアント情報と一緒に保存。「記録停止」でレポートが更新されると通知に「クライアントに送る」ボタンが出ます。Fit レポートページにも「クライアントにレポートを送る」を追加。お使いのメールアプリで宛先・件名・レポート要約を入力済みで開き、全文はクリップボードにコピー、PDF は印刷して添付できます。レポートは本サイトのサーバーを通りません（ユーザー要望）。"],
"虛擬風洞（實驗功能）上線":["Virtual wind tunnel (experimental) is live", "バーチャル風洞（実験機能）公開"],
"「6 風阻測試」頁新增「虛擬風洞」：用你的顯示卡在瀏覽器裡跑格子波茲曼流體模擬（WebGPU），模擬 3D 騎士周圍的氣流。會先測顯示卡速度和記憶體，再依時間上限自動挑網格（3／2／1.5／1 cm，1.5 cm 是準確度與時間的甜蜜點）。這是實驗功能：CdA 絕對值偏高約 2 倍，適合比較同一個人改姿勢前後的相對差異；存一個基準，再填一次場地實測 CdA，就能換算成校正後的估計。需要新版 Chrome 或 Edge。":["The “6 Aero test” page has a new “Virtual wind tunnel”: a lattice-Boltzmann fluid simulation (WebGPU) that runs on your graphics card in the browser, around the 3D rider. It first measures your GPU speed and memory, then picks the grid for your time budget (3/2/1.5/1 cm; 1.5 cm is the sweet spot for accuracy vs. time). It is experimental: the absolute CdA reads about 2× high, so use it to compare the same rider before and after a position change; save a baseline and enter one field-measured CdA to get a calibrated estimate. Needs a recent Chrome or Edge.", "「6 空気抵抗テスト」ページに「バーチャル風洞」を追加：ブラウザ内でグラフィックカードを使い、3D ライダーの周りの格子ボルツマン流体シミュレーション（WebGPU）を実行します。まず GPU の速度とメモリを測り、時間の上限に合わせて格子（3／2／1.5／1 cm、1.5 cm が精度と時間のバランス点）を自動で選びます。実験機能のため CdA の絶対値は約 2 倍高めに出ます。同じ人のポジション変更前後の比較に使い、基準を保存して実走の CdA を 1 回入力すれば校正後の推定に換算できます。最新の Chrome または Edge が必要です。"],
"6 風阻測試（測試中）":["6 Aero test (beta)", "6 空力テスト（テスト中）"],
"風阻測試標示為測試中":["Aero test marked as beta", "空気抵抗テストを「テスト中」と表示"],
"「6 風阻測試」分頁與頁面標題加上「測試中」，提醒這一頁的功能還在驗證。":["The “6 Aero test” tab and page title now say “beta”, as its features are still being validated.", "「6 空力テスト」タブとページタイトルに「テスト中」を追加し、まだ検証中の機能であることを示しました。"]
};
