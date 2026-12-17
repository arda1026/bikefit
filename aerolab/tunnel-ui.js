// Virtual wind tunnel (experimental) card for aero.html. Uses aero-adaptive.js (WebGPU lattice-Boltzmann, GPU auto-tiering).
// Raw CdA from this coarse grid reads about 2.3× a real wind tunnel, so it is shown as "uncalibrated"; it is meant for
// relative comparisons at the same grid size, or scaled by one field-measured CdA of the baseline position.
const DICT={
 '虛擬風洞（實驗功能）':['Virtual wind tunnel (experimental)','バーチャル風洞（実験機能）'],
 '用顯示卡在瀏覽器裡跑真的流體模擬（格子波茲曼法），模擬上方 3D 模型的騎士（目前不含單車；3D 掃描的模型則照掃描內容）。程式會先測試你的顯示卡，再挑在時間內跑得完的最細網格（1.5 cm 是準確度與時間的甜蜜點）。':['Runs a real fluid simulation (lattice Boltzmann) on your graphics card, in the browser, around the 3D rider above (the bike is not included yet; a 3D scan is used as scanned). It first benchmarks your GPU, then picks the finest grid that finishes within your time budget (1.5 cm is the sweet spot for accuracy vs. time).','ブラウザ内でグラフィックカードを使い、上の 3D ライダーの周り（現在は自転車を含みません。3D スキャンはスキャン内容のまま）の流体シミュレーション（格子ボルツマン法）を実行します。まず GPU を測定し、時間内に終わる最も細かい格子を選びます（1.5 cm が精度と時間のバランス点）。'],
 '注意：這是實驗功能。網格比真實風洞粗很多，算出來的 CdA 絕對值大約是風洞的 2 倍多，不能直接拿來用。比較同一個人「改姿勢前後」的相對差異比較可靠（在論文資料上 TT÷一般姿勢的比值誤差約 3–8%）。要得到真的 CdA，請用場地實測的 CdA 校正。':['Note: experimental. The grid is far coarser than a real wind tunnel, so the absolute CdA reads roughly 2× too high and cannot be used as is. Relative changes for the same rider (before vs. after a position change) are more reliable (the TT÷upright ratio was within about 3–8% of published wind-tunnel data). For a real CdA, calibrate with a field-measured CdA.','注意：実験機能です。格子は実際の風洞よりずっと粗く、CdA の絶対値は風洞の約 2 倍以上になるため、そのままでは使えません。同じ人のポジション変更前後の相対差の方が信頼できます（文献データで TT÷通常姿勢の比の誤差は約 3〜8%）。本当の CdA を得るには、実走で測った CdA で校正してください。'],
 '時間上限':['Time budget','時間の上限'],'30 秒':['30 s','30 秒'],'1 分鐘':['1 min','1 分'],'2 分鐘':['2 min','2 分'],'5 分鐘':['5 min','5 分'],'10 分鐘':['10 min','10 分'],
 '網格':['Grid','格子'],'自動（依顯示卡）':['Auto (by GPU)','自動（GPU に合わせる）'],
 '快速預覽':['Quick preview','クイックプレビュー'],'標準':['Standard','標準'],'精細':['Fine','精細'],'高精細':['High','高精細'],'極精細':['Ultra','超精細'],
 '偵測顯示卡':['Test my GPU','GPU を測定'],'開始模擬':['Run simulation','シミュレーション開始'],'停止':['Stop','停止'],
 '把這次結果存為基準':['Save this result as baseline','この結果を基準に保存'],'清除基準':['Clear baseline','基準をクリア'],
 '場地實測 CdA（基準姿勢，選填）':['Field-measured CdA for the baseline position (optional)','基準姿勢の実走 CdA（任意）'],
 '這個瀏覽器不支援 WebGPU，沒辦法跑虛擬風洞。請用新版 Chrome 或 Edge（Windows／Mac）開這頁。':['This browser has no WebGPU, so the virtual wind tunnel cannot run. Open this page in a recent Chrome or Edge (Windows/Mac).','このブラウザは WebGPU 非対応のため、バーチャル風洞を実行できません。最新の Chrome または Edge（Windows／Mac）で開いてください。'],
 '測試顯示卡中…（通常幾秒鐘）':['Testing your GPU… (usually a few seconds)','GPU を測定中…（通常数秒）'],
 '顯示卡':['GPU','GPU'],'速度':['Speed','速度'],'記憶體':['Memory','メモリ'],'預估時間':['Est. time','予想時間'],'準確度（比值誤差）':['Accuracy (ratio error)','精度（比の誤差）'],
 '放不下':['too big','入りません'],'未測':['not measured','未測定'],'← 會用這個':['← will use','← これを使用'],
 '這張顯示卡在時間上限內連最粗的網格都跑不完，結果只能當參考。可以把時間上限調長，或換有獨立顯示卡的電腦。':['This GPU cannot finish even the coarsest grid within the time budget, so results are only indicative. Raise the time budget or use a computer with a dedicated GPU.','この GPU では時間内に最も粗い格子も終わらないため、結果は参考程度です。時間の上限を延ばすか、専用 GPU のある PC を使ってください。'],
 '建立網格中…':['Building the grid…','格子を作成中…'],'模擬中':['Simulating','シミュレーション中'],'完成':['Done','完了'],'已停止':['Stopped','停止しました'],
 '模擬失敗：':['Simulation failed: ','シミュレーション失敗：'],
 '原始 CdA（未校正）':['Raw CdA (uncalibrated)','生の CdA（未校正）'],'迎風面積':['Frontal area','前面投影面積'],'格點':['Cells','格子点'],'阻塞比':['Blockage','閉塞率'],
 '和基準比':['vs. baseline','基準との差'],'校正後 CdA 估計':['Calibrated CdA estimate','校正後の CdA 推定'],
 '基準的網格大小不同，不能直接比，請用同樣的網格再存一次基準。':['The baseline used a different grid size, so they cannot be compared. Save a new baseline at the same grid.','基準は格子サイズが違うため比較できません。同じ格子で基準を保存し直してください。'],
 '基準':['Baseline','基準'],'還沒有基準。先跑一次目前姿勢，按「把這次結果存為基準」，改姿勢後再跑就能看到差多少。':['No baseline yet. Run the current position, press “Save this result as baseline”, then change the position and run again to see the difference.','基準がまだありません。今の姿勢で実行して「この結果を基準に保存」を押し、姿勢を変えてもう一度実行すると差が分かります。'],
 '秒':[' s',' 秒'],'小時':[' h',' 時間'],'分':[' min',' 分'],'步':[' steps',' ステップ'],'找不到 3D 模型。':['No 3D model found.','3D モデルが見つかりません。']
};
const KEY='bf.tunnel';
const LS={get(){try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(e){return{}}},set(v){try{localStorage.setItem(KEY,JSON.stringify(v))}catch(e){}}};
const fmtT=(s,T)=>s<90?Math.round(s)+T('秒'):s<7200?(s/60).toFixed(s<600?1:0)+T('分'):(s/3600).toFixed(s<36000?1:0)+T('小時');
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
export function init(aero,host){
 const LANG=aero.LANG,T=s=>{if(LANG==='zh')return s;const v=DICT[s];return v?v[LANG==='en'?0:1]:s};
 const card=document.createElement('div');card.className='card';card.id='tunnelCard';
 card.innerHTML=`<h2>${T('虛擬風洞（實驗功能）')} <small class="note" style="font-weight:400">β</small></h2>
 <p class="note">${T('用顯示卡在瀏覽器裡跑真的流體模擬（格子波茲曼法），模擬上方 3D 模型的騎士（目前不含單車；3D 掃描的模型則照掃描內容）。程式會先測試你的顯示卡，再挑在時間內跑得完的最細網格（1.5 cm 是準確度與時間的甜蜜點）。')}</p>
 <p class="note" style="border-left:3px solid #e0a000;padding-left:8px">${T('注意：這是實驗功能。網格比真實風洞粗很多，算出來的 CdA 絕對值大約是風洞的 2 倍多，不能直接拿來用。比較同一個人「改姿勢前後」的相對差異比較可靠（在論文資料上 TT÷一般姿勢的比值誤差約 3–8%）。要得到真的 CdA，請用場地實測的 CdA 校正。')}</p>
 <div class="row"><label><span>${T('時間上限')}</span> <select id="wtBudget"><option value="30">${T('30 秒')}</option><option value="60" selected>${T('1 分鐘')}</option><option value="120">${T('2 分鐘')}</option><option value="300">${T('5 分鐘')}</option><option value="600">${T('10 分鐘')}</option></select></label>
 <label><span>${T('網格')}</span> <select id="wtTier"><option value="">${T('自動（依顯示卡）')}</option>${[.03,.02,.015,.01,.0075].map(h=>`<option value="${h}">${h*100} cm</option>`).join('')}</select></label></div>
 <div class="row"><button id="wtBench">${T('偵測顯示卡')}</button><button id="wtRun" class="pri">${T('開始模擬')}</button><button id="wtStop" hidden>${T('停止')}</button></div>
 <progress id="wtProg" max="1" value="0" hidden style="width:100%"></progress>
 <p class="note" id="wtSt" aria-live="polite"></p>
 <div id="wtPlan" style="overflow-x:auto"></div>
 <div id="wtRes"></div>
 <div class="row"><button id="wtBase" disabled>${T('把這次結果存為基準')}</button><button id="wtClr">${T('清除基準')}</button></div>
 <label style="display:block;margin-top:6px"><span>${T('場地實測 CdA（基準姿勢，選填）')}</span> <input id="wtRef" type="number" min="0.1" max="0.6" step="0.001" placeholder="0.250" style="width:7em"> m²</label>`;
 host.parentNode.insertBefore(card,host);
 const $=id=>card.querySelector('#'+id),st=$('wtSt');let mod=null,bench=null,last=null,stop=false,busy=false;
 const S=LS.get();if(S.ref)$('wtRef').value=S.ref;
 $('wtRef').addEventListener('change',()=>{const s=LS.get(),v=+$('wtRef').value;s.ref=v>0?v:null;LS.set(s);showRes()});
 if(!navigator.gpu){st.textContent=T('這個瀏覽器不支援 WebGPU，沒辦法跑虛擬風洞。請用新版 Chrome 或 Edge（Windows／Mac）開這頁。');$('wtBench').disabled=$('wtRun').disabled=true}
 const load=async()=>mod||(mod=await import('./aero-adaptive.js?v=1'));
 const tierName=t=>T(t.name||'');
 function showPlan(p){
  const ch=p.choice;
  $('wtPlan').innerHTML=`<p class="note">${T('顯示卡')}: ${esc([bench.info.vendor,bench.info.architecture,bench.info.description].filter(Boolean).join(' ')||'WebGPU')} · ${T('速度')} ${bench.mlups.toFixed(bench.mlups<10?2:0)} MLUPS</p>
  <table><tr><th>${T('網格')}</th><th>${T('記憶體')}</th><th>${T('預估時間')}</th><th>${T('準確度（比值誤差）')}</th><th></th></tr>${p.rows.map(r=>`<tr><td>${r.h*100} cm ${tierName(r)}</td><td>${r.fitsMem?r.memMB+' MB':T('放不下')}</td><td>${fmtT(r.estSec,T)}</td><td>${r.ratioErr==null?T('未測'):(r.ratioErr>0?'+':'')+r.ratioErr+'%'}</td><td>${r===ch?T('← 會用這個'):''}</td></tr>`).join('')}</table>
  ${p.tooSlow?`<p class="note" style="color:#c33">${T('這張顯示卡在時間上限內連最粗的網格都跑不完，結果只能當參考。可以把時間上限調長，或換有獨立顯示卡的電腦。')}</p>`:''}`}
 async function doBench(){st.textContent=T('測試顯示卡中…（通常幾秒鐘）');const m=await load();bench=await m.benchmark();const p=m.plan(bench,+$('wtBudget').value);showPlan(p);st.textContent='';return p}
 $('wtBudget').addEventListener('change',async()=>{if(bench&&mod)showPlan(mod.plan(bench,+$('wtBudget').value))});
 $('wtBench').addEventListener('click',async()=>{if(busy)return;busy=true;try{await doBench()}catch(e){st.textContent=T('模擬失敗：')+e.message}busy=false});
 $('wtStop').addEventListener('click',()=>{stop=true});
 $('wtRun').addEventListener('click',async()=>{
  if(busy)return;busy=true;stop=false;$('wtRun').disabled=true;$('wtStop').hidden=false;const pg=$('wtProg');
  try{
   const m=await load();if(!aero.scene)throw new Error(T('找不到 3D 模型。'));
   const p=bench?m.plan(bench,+$('wtBudget').value):await doBench();
   const force=+$('wtTier').value||(p.choice.h);
   st.textContent=T('建立網格中…');await new Promise(r=>setTimeout(r,30));
   pg.hidden=false;pg.value=0;const t0=performance.now();
   const r=await m.autoTunnel(aero,{budgetSec:+$('wtBudget').value,force,bench,onStage:k=>{if(k==='grid')st.textContent=T('建立網格中…')},onProgress:(s,n)=>{pg.value=s/n;const el=(performance.now()-t0)/1000;
     st.textContent=`${T('模擬中')} ${Math.round(100*s/n)}% · ${s}/${n}${T('步')} · ${fmtT(el,T)} / ~${fmtT(el*n/Math.max(s,1),T)}`;if(stop)throw new Error('STOP')}});
   const tier=m.TIERS.find(x=>Math.abs(x.h-force)<1e-6)||{h:force,name:''};
   last={raw:r.cdaRaw,h:force,name:tier.name,frontA:r.frontA,cells:r.cells,blockage:r.blockage,mlups:r.mlups,ts:Date.now()};
   st.textContent=`${T('完成')} · ${fmtT((performance.now()-t0)/1000,T)}`;$('wtBase').disabled=false;showRes();
  }catch(e){st.textContent=e.message==='STOP'?T('已停止'):T('模擬失敗：')+e.message}
  pg.hidden=true;$('wtRun').disabled=false;$('wtStop').hidden=true;busy=false});
 $('wtBase').addEventListener('click',()=>{if(!last)return;const s=LS.get();s.base=last;LS.set(s);showRes()});
 $('wtClr').addEventListener('click',()=>{const s=LS.get();delete s.base;LS.set(s);showRes()});
 function showRes(){
  const s=LS.get(),b=s.base,el=$('wtRes');let h='';
  if(last){h+=`<table><tr><td>${T('網格')}</td><td>${last.h*100} cm ${T(last.name||'')}</td></tr><tr><td>${T('原始 CdA（未校正）')}</td><td><b>${last.raw.toFixed(3)}</b> m²</td></tr><tr><td>${T('迎風面積')}</td><td>${last.frontA.toFixed(3)} m²</td></tr><tr><td>${T('格點')}</td><td>${(last.cells/1e6).toFixed(2)} M · ${T('阻塞比')} ${(100*last.blockage).toFixed(1)}%</td></tr>`;
   if(b){if(Math.abs(b.h-last.h)>1e-6)h+=`<tr><td colspan="2" class="note">${T('基準的網格大小不同，不能直接比，請用同樣的網格再存一次基準。')}</td></tr>`;
    else{const d=100*(last.raw/b.raw-1);h+=`<tr><td>${T('和基準比')}</td><td><b style="color:${Math.abs(d)<.05?'inherit':d<0?'#1a7f37':'#c33'}">${d>0?'+':''}${d.toFixed(1)}%</b></td></tr>`;
     if(s.ref)h+=`<tr><td>${T('校正後 CdA 估計')}</td><td><b>${(s.ref*last.raw/b.raw).toFixed(3)}</b> m²</td></tr>`}}
   h+='</table>'}
  h+=b?`<p class="note">${T('基準')}: ${b.raw.toFixed(3)} m² · ${b.h*100} cm · ${new Date(b.ts).toLocaleString()}</p>`:`<p class="note">${T('還沒有基準。先跑一次目前姿勢，按「把這次結果存為基準」，改姿勢後再跑就能看到差多少。')}</p>`;
  el.innerHTML=h}
 showRes();
}
export {DICT};
