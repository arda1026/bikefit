// 3D rider aero estimate for Bike fitting 工作台 (GPL-3.0).
// Builds a parametric rider + helmet + bike from the saved fit, measures projected frontal area at several
// yaw angles by rendering silhouettes, and turns that into a CdA / watts estimate. Flow animation is
// potential flow around a chain of spheres plus a cosmetic wake: illustration only.
import * as THREE from './vendor/three-r187.min.js';

/* ---------- i18n (key = 繁中, value = [English, 日本語]) ---------- */
const LANG=(()=>{let l='';const q=new URLSearchParams(location.search).get('lang');if(q){try{localStorage.setItem('bf.lang',q)}catch(e){}l=q}try{l=l||localStorage.getItem('bf.lang')||''}catch(e){}if(!l){const n=(navigator.language||'zh').toLowerCase();l=n.startsWith('zh')?'zh':n.startsWith('ja')?'ja':'en'}return ['zh','en','ja'].includes(l)?l:'zh'})();
const D={
'示範影片（1 分 48 秒）':['Demo video (1:48)','デモ動画（1分48秒）'],
'從建模、切換視角、氣流與側風，到 3D 掃描的完整操作示範（中英雙字幕）。':['A full walkthrough: building the model, switching views, airflow and crosswind, through to 3D scanning (Chinese and English subtitles).','モデル作成、視点切り替え、気流と横風から 3D スキャンまでの操作をひと通り紹介（中国語・英語字幕）。'],
'3D 風阻測試（估算）':['3D aero test (estimate)','3D 空気抵抗テスト（推定）'],
'用 fit 量測建出 3D 騎士與安全帽，估算多個側風角度的迎風面積、CdA 與耗功':['Builds a 3D rider and helmet from your fit and estimates frontal area, CdA and power at several yaw angles','フィット計測から 3D ライダーとヘルメットを作り、複数のヨー角で前面投影面積・CdA・パワーを推定'],
'← 回到 Bike fitting 工作台':['← Back to Bike fitting','← Bike fitting に戻る'],
'正面':['Front','正面'],'側面':['Side','側面'],'俯視':['Top','上面'],'斜前方':['Front 3/4','斜め前'],
'氣流動畫':['Airflow','気流アニメ'],'迎風壓力示意':['Wind pressure (illustr.)','風圧イメージ'],'顯示單車':['Show bike','バイク表示'],'踩踏動畫':['Pedalling','ペダリング'],
'動畫的側風角度（偏航角，右側來風為正）':['Yaw angle for the animation (wind from the right = positive)','アニメのヨー角（右からの風＝正）'],
'各側風角度結果':['Results by yaw angle','ヨー角ごとの結果'],
'迎風面積（0°）':['Frontal area (0°)','前面投影面積（0°）'],'CdA 估算（0°）':['Est. CdA (0°)','推定 CdA（0°）'],
'情境比較':['Compare scenarios','シナリオ比較'],
'先把目前設定存成基準，再改姿勢、安全帽或肘寬，就能看到差多少。':['Save the current setup as the baseline, then change position, helmet or elbow width to see the difference.','現在の設定を基準として保存し、姿勢・ヘルメット・肘幅を変えると差が分かります。'],
'把目前設定存為基準':['Save current as baseline','現在の設定を基準に保存'],'清除基準':['Clear baseline','基準をクリア'],
'資料來源':['Data source','データ元'],'身高（cm）':['Height (cm)','身長（cm）'],'體重（kg）':['Weight (kg)','体重（kg）'],
'姿勢':['Position','姿勢'],'握變把':['Hoods','ブラケット'],'握下把':['Drops','下ハン'],'休息把／TT':['Aero bars / TT','DH バー／TT'],
'軀幹角（對水平）':['Torso angle (to horizontal)','体幹角（水平に対して）'],'肩角（軀幹–上臂）':['Shoulder angle (torso–upper arm)','肩角（体幹–上腕）'],'肘角':['Elbow angle','肘角'],
'兩肘寬度（cm）':['Elbow width (cm)','両肘の幅（cm）'],'頭部高低（cm，負值＝壓低）':['Head height (cm, negative = lower)','頭の高さ（cm、負＝低く）'],
'安全帽':['Helmet','ヘルメット'],'一般公路帽':['Vented road','通常ロード'],'氣動公路帽':['Aero road','エアロロード'],'計時帽':['TT helmet','TT ヘルメット'],
'騎乘條件':['Riding conditions','走行条件'],'速度（km/h）':['Speed (km/h)','速度（km/h）'],'氣溫（°C）':['Air temp (°C)','気温（°C）'],'海拔（m）':['Altitude (m)','標高（m）'],'空氣密度':['Air density','空気密度'],
'匯出 3D 模型':['Export 3D model','3D モデルを書き出し'],
'STL 單位為 mm，騎行方向為 +X、向上為 +Y。可匯入 SimScale、OpenFOAM 等 CFD 軟體做真正的風洞模擬。':['STL in mm, riding direction +X, up +Y. Import it into SimScale, OpenFOAM or other CFD software for a real simulation.','STL は mm 単位、進行方向 +X、上 +Y。SimScale や OpenFOAM などの CFD で本格的なシミュレーションに使えます。'],
'下載騎士＋安全帽 STL':['Download rider + helmet STL','ライダー＋ヘルメット STL'],'連同單車一起下載':['Download with bike','バイク込みで書き出し'],
'方法與限制':['Method and limits','方法と限界'],
'3D 騎士由側拍的關節角度與肢段長度、正拍的肩／肘／髖寬度組成，再用身高體重推算各部位粗細。迎風面積是把模型沿風向投影後算像素（每 5 mm 一格），踩踏一圈取 8 個曲柄位置平均。':['The 3D rider uses joint angles and segment lengths from the side camera and shoulder/elbow/hip widths from the front camera; segment thickness is scaled from height and weight. Frontal area is the model projected along the wind direction and counted in 5 mm pixels, averaged over 8 crank positions.','3D ライダーは側面カメラの関節角と体節長、正面カメラの肩・肘・股幅から作り、太さは身長と体重から推定します。前面投影面積は風向きに投影したモデルを 5 mm ピクセルで数え、クランク 8 位置で平均します。'],
'CdA＝阻力係數 Cd × 迎風面積。Cd 沒辦法從外形直接算出，這裡依軀幹角套用公開風洞與 CFD 研究的典型範圍（約 0.64–0.80），安全帽差異也用研究的典型值。側風時只計入側面面積增加量的 30%。所以這些數字適合比較「同一個人改姿勢、換安全帽」的相對差異，不能取代風洞、場地測試或 CFD。':['CdA = drag coefficient Cd × frontal area. Cd cannot be derived from shape alone, so it follows the typical range from published wind-tunnel and CFD studies by torso angle (about 0.64–0.80); helmet effects also use typical published values. In crosswind only 30% of the added side area is counted. Use the numbers to compare changes for the same rider (position, helmet), not as a replacement for a wind tunnel, track test or CFD.','CdA＝抗力係数 Cd × 前面投影面積。Cd は形状だけでは求まらないため、公開された風洞・CFD 研究の典型値を体幹角に応じて使います（約 0.64–0.80）。ヘルメットの差も典型値です。横風では増えた側面面積の 30% のみ加算します。同じ人の姿勢やヘルメットの変更による相対差の比較用で、風洞・トラックテスト・CFD の代わりにはなりません。'],
'氣流動畫用勢流（把身體近似成一串球體）加上簡單的尾流示意，只用來看氣流大致怎麼繞過身體，不代表真實流場。':['The airflow animation is potential flow around the body approximated by spheres, plus a simple wake. It shows roughly how air goes around the body and is not a real flow field.','気流アニメは身体を球の連なりで近似したポテンシャル流と簡単な後流の表示で、実際の流れ場ではありません。'],
'讀取到最新動態分析（':['Using your latest dynamic analysis (','最新の動的分析を使用（'],'）':[')','）'],
'還沒有動態分析，先用範例姿勢。到「1 動態分析」錄一段後再回來，就會換成你的數據。':['No dynamic analysis yet, so a sample position is used. Record one in "1 Dynamic analysis" and come back to use your own data.','動的分析がまだないため、サンプル姿勢を使っています。「1 動的分析」で記録すると自分のデータになります。'],
'目前是範例數據。':['This is sample data.','サンプルデータです。'],
'有正面分析：肩寬 ':['Front analysis found: shoulder width ','正面分析あり：肩幅 '],'、肘寬 ':[', elbow width ','、肘幅 '],
'沒有正面分析，肩寬與肘寬用身高推算。':['No front analysis, so shoulder and elbow widths are estimated from height.','正面分析がないため、肩幅と肘幅は身長から推定しています。'],
'騎乘項目：':['Discipline: ','種目：'],
'偏航角':['Yaw','ヨー角'],'迎風面積':['Frontal area','投影面積'],'其中騎士':['Rider only','うちライダー'],'估算耗功':['Est. aero power','推定空力パワー'],
'速度 ':['Power at ','速度 '],' 的空氣阻力耗功':[' (aero only)',' の空気抵抗パワー'],
'CdA 每少 0.01 m²，在 ':['Each 0.01 m² less CdA saves about ','CdA が 0.01 m² 減るごとに '],' km/h 約省 ':[' W at ',' km/h で約 '],' W。':[' km/h.',' W 節約。'],
'計算中…':['Calculating…','計算中…'],
'項目':['Item','項目'],'基準':['Baseline','基準'],'目前':['Current','現在'],'差異':['Difference','差'],
'還沒有基準。':['No baseline yet.','基準はまだありません。'],
'姿勢 ':['Position ','姿勢 '],'安全帽 ':['Helmet ','ヘルメット '],
'快的氣流':['faster air','速い流れ'],'慢的氣流／尾流':['slow air / wake','遅い流れ／後流'],'迎風面受壓大':['high windward pressure','風圧が高い面'],
'受壓小':['low','低い'],
'只拍了 2–3 個角度時，側風角度的面積會偏大，多拍幾個斜角會更準。':['With only 2–3 views the yawed areas come out too large; add a few diagonal views for better numbers.','2〜3 方向だけだとヨー角での面積が大きめに出ます。斜めの角度を追加すると正確になります。'],
'目前使用掃描模型計算面積；Cd 仍依軀幹角滑桿估算。':['Area now comes from the scanned model; Cd is still estimated from the torso-angle slider.','面積はスキャンモデルから計算中。Cd は体幹角スライダーから推定します。'],
'計時帽的尾巴翹起太多（頭壓太低），優勢會變小。':['The TT helmet tail is lifted (head too low), so its advantage shrinks.','TT ヘルメットの尾が上がっていて（頭が低すぎ）、効果が小さくなります。'],
'公路・競賽':['Road race','ロード・レース'],'公路・耐力／休閒':['Road endurance','ロード・エンデュランス'],'計時車 TT（UCI）':['TT (UCI)','TT（UCI）'],'鐵人三項':['Triathlon','トライアスロン'],'登山車／礫石':['MTB / gravel','MTB／グラベル']
};
const tr=s=>{if(LANG==='zh')return s;const v=D[s];return v?v[LANG==='en'?0:1]:s};
document.documentElement.lang=LANG==='zh'?'zh-Hant':LANG;
document.querySelectorAll('[data-t]').forEach(el=>{el.textContent=tr(el.textContent.trim())});
if(LANG!=='zh')document.title=tr('3D 風阻測試（估算）')+' · Bike fitting';
{const sel=document.getElementById('lang');sel.value=LANG;sel.addEventListener('change',()=>{try{localStorage.setItem('bf.lang',sel.value)}catch(e){}location.replace(location.pathname+'?lang='+sel.value)})}

/* ---------- read the saved fit ---------- */
const LS=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}};
const ST=LS('bf.state')||{};
// aero results are stored per client (id captured once at page load); without an id nothing is read or written
const CID=typeof ST.clientId==='string'&&ST.clientId?ST.clientId:null;
const aKey=k=>CID?k+'.'+CID:null;
const aGet=k=>{const key=aKey(k);return key?LS(key):null};
const aSet=(k,v)=>{const key=aKey(k);if(!key)return;try{if(v==null)localStorage.removeItem(key);else localStorage.setItem(key,JSON.stringify(v))}catch(e){}};
const AN=ST.analysis&&!ST.analysis.sample?ST.analysis:null;
const RIDER=ST.rider||{},BIKE=ST.bike||{};
const DISC=ST.disc||'race';
const DISCN={race:'公路・競賽',endu:'公路・耐力／休閒',tt:'計時車 TT（UCI）',tri:'鐵人三項',mtb:'登山車／礫石'};
const num=(v,lo,hi)=>{v=+v;return Number.isFinite(v)&&v>=lo&&v<=hi?v:null};
const isTT=DISC==='tt'||DISC==='tri';
const POSDEF={hoods:{torso:37,shoulder:88,elbow:158},drops:{torso:28,shoulder:91,elbow:146},aero:{torso:16,shoulder:92,elbow:95}};
const DISCDEF={race:POSDEF.hoods,endu:{torso:48,shoulder:85,elbow:160},tt:POSDEF.aero,tri:{torso:22,shoulder:90,elbow:100},mtb:{torso:52,shoulder:80,elbow:155}};

const P={ // all lengths in metres, angles in degrees
 H:(num(RIDER.height,140,210)||175)/100, W:num(RIDER.weight,40,130)||70,
 pos:isTT?'aero':'hoods', helmet:isTT?'tt':'road',
 torso:0,shoulder:0,elbow:0,elW:0,head:0,
 kneeExt:num(AN?.kneeExt,120,175)||145,
 crankL:(num(BIKE.U,150,185)||172.5)/1000, sta:num(BIKE.N,65,85)||(isTT?78:74),
 shW:null,hipW:null,handW:null, v:40,T:25,alt:0
};
const fr=AN?.front||null;
P.shW=num(fr?.shW,250,550)/1000||num(RIDER.shoulder,25,55)/100||.225*P.H;
P.hipW=num(fr?.hipW,120,300)/1000||.1*P.H;
P.elW0=num(fr?.elW,180,650)/1000||null;
P.handW0=num(fr?.wrW,100,600)/1000||num(BIKE.L,300,500)/1000||.41;
const seg=(k,f,lo,hi)=>{const d=f*P.H,v=num(AN?.[k],0,2000);return v&&v/1000>d*lo&&v/1000<d*hi?v/1000:d};
P.thigh=seg('thigh',.245,.7,1.35);P.shank=seg('shank',.246,.7,1.35);P.ua=seg('ua',.172,.7,1.35);P.fa=seg('fa',.146,.7,1.35);P.trunk=seg('trunk',.30,.7,1.35);
function setPos(pos,init){
 // init: first load, where the saved analysis (or the discipline default) seeds the sliders
 P.pos=pos;const d=init&&!AN?DISCDEF[DISC]||POSDEF[pos]:POSDEF[pos];
 const useAn=!!(AN&&Number.isFinite(+AN.torso)&&((pos==='aero')===isTT)&&(init||pos!=='drops'));
 P.torso=useAn?+AN.torso:d.torso;
 P.shoulder=useAn&&Number.isFinite(+AN.shoulder)?+AN.shoulder:d.shoulder;
 P.elbow=useAn&&Number.isFinite(+AN.elbow)?+AN.elbow:d.elbow;
 P.elW=pos==='aero'?(useAn&&P.elW0?P.elW0:.30):(useAn&&P.elW0?P.elW0:Math.max(P.shW*1.05,P.handW0*.95));
 P.handW=pos==='aero'?Math.min(P.elW*.6,.16):P.handW0;
}
setPos(P.pos,true);

/* ---------- source box ---------- */
{const el=document.getElementById('src'),dot=LANG==='zh'?'。':'.',out=[];
 out.push(AN?tr('讀取到最新動態分析（')+(AN.date||'')+tr('）')+dot:tr('還沒有動態分析，先用範例姿勢。到「1 動態分析」錄一段後再回來，就會換成你的數據。'));
 out.push(fr&&num(fr.shW,250,550)?tr('有正面分析：肩寬 ')+Math.round(fr.shW/10)+' cm'+(num(fr.elW,180,650)?tr('、肘寬 ')+Math.round(fr.elW/10)+' cm':'')+dot:tr('沒有正面分析，肩寬與肘寬用身高推算。'));
 out.push(tr('騎乘項目：')+tr(DISCN[DISC]||DISC));
 el.textContent=out.join(LANG==='zh'?'':' ');
}

/* ---------- three.js scene ---------- */
const view=document.getElementById('view');
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:false});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
view.prepend(renderer.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color(0x0c0d10);
const cam=new THREE.PerspectiveCamera(35,4/3,.05,50);cam.layers.enable(1);cam.layers.enable(2);
const ctl=new THREE.OrbitControls(cam,renderer.domElement);ctl.target.set(.1,.95,0);ctl.enableDamping=true;
scene.add(new THREE.HemisphereLight(0xffffff,0x334455,1.6));
const sun=new THREE.DirectionalLight(0xffffff,2.2);sun.position.set(3,5,2);scene.add(sun);
const fill=new THREE.DirectionalLight(0xffffff,.6);fill.position.set(-3,2,-3);scene.add(fill);
const grid=new THREE.GridHelper(6,24,0x3a404a,0x22262c);scene.add(grid);
const BBH=.27; // bottom-bracket height above ground
const world=new THREE.Group();world.position.y=BBH;scene.add(world);
const riderG=new THREE.Group(),bikeG=new THREE.Group(),scanG=new THREE.Group();world.add(riderG,bikeG,scanG);
// SCAN: a scanned / imported body replaces the parametric rider. {kind:'cam'|'file', bike:bool (scan already has the bike), anchor:'hip'|'none', bodies:[{c,r}] local, frontA}
let SCAN=null;

const VIEWS={front:[3.2,1.05,0],side:[0,1.0,3.6],top:[.1,4.2,.01],iso:[2.4,1.7,2.2]};
function setView(k){const v=VIEWS[k];cam.position.set(v[0],v[1],v[2]);ctl.target.set(.1,.9,0);ctl.update()}
setView('iso');
function resize(){const w=view.clientWidth,h=view.clientHeight;renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
new ResizeObserver(resize).observe(view);resize();

/* materials */
const M={
 jersey:new THREE.MeshStandardMaterial({color:0xe1262d,roughness:.6}),
 shorts:new THREE.MeshStandardMaterial({color:0x1b1d22,roughness:.7}),
 skin:new THREE.MeshStandardMaterial({color:0xd9a07a,roughness:.7}),
 shoe:new THREE.MeshStandardMaterial({color:0xf2f2f2,roughness:.5}),
 helmetW:new THREE.MeshStandardMaterial({color:0xf4f4f4,roughness:.35}),
 helmetD:new THREE.MeshStandardMaterial({color:0x22252b,roughness:.25,metalness:.2}),
 vent:new THREE.MeshStandardMaterial({color:0x2a2d33,roughness:.8}),
 visor:new THREE.MeshStandardMaterial({color:0x5aa0ff,roughness:.1,metalness:.3,transparent:true,opacity:.55}),
 frame:new THREE.MeshStandardMaterial({color:0x3a3f48,roughness:.4,metalness:.4}),
 tyre:new THREE.MeshStandardMaterial({color:0x111111,roughness:.9}),
};
const PRESS=new THREE.ShaderMaterial({uniforms:{wind:{value:new THREE.Vector3(-1,0,0)}},
 vertexShader:'varying vec3 vN;void main(){vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}',
 fragmentShader:'uniform vec3 wind;varying vec3 vN;void main(){float c=dot(normalize(vN),-wind);float p=clamp(c,0.,1.);p=p*p;vec3 lo=vec3(.16,.32,.75),mid=vec3(.2,.75,.55),hi=vec3(.95,.18,.15);vec3 col=p<.5?mix(lo,mid,p*2.):mix(mid,hi,p*2.-1.);float sh=.55+.45*max(dot(normalize(vN),normalize(vec3(.4,.8,.3))),0.);gl_FragColor=vec4(col*sh,1.);}'});

/* ---------- geometry helpers ---------- */
const V=(x,y,z=0)=>new THREE.Vector3(x,y,z);
const dir2=(deg)=>{const r=deg*Math.PI/180;return V(Math.cos(r),Math.sin(r))};
const UP=V(0,1,0);
function placeLimb(mesh,a,b){const d=b.clone().sub(a),L=d.length()||1e-4;mesh.position.copy(a).addScaledVector(d,.5);mesh.quaternion.setFromUnitVectors(UP,d.divideScalar(L));mesh.scale.set(1,L,1)}
// 2-link IK in the sagittal (x,y) plane; bend chooses which side the middle joint goes (+1 forward)
function ik(a,b,L1,L2,bend){const dx=b.x-a.x,dy=b.y-a.y;let d=Math.hypot(dx,dy);d=Math.min(Math.max(d,Math.abs(L1-L2)+1e-4),L1+L2-1e-4);
 const A=Math.acos((L1*L1+d*d-L2*L2)/(2*L1*d)),base=Math.atan2(dy,dx),ang=base+bend*A;return V(a.x+L1*Math.cos(ang),a.y+L1*Math.sin(ang))}

/* ---------- rider pose ---------- */
// Coordinates: x = riding direction, y = up, z = rider's right. Origin = bottom bracket.
function pose(crankDeg){
 const J={},H=P.H,u=dir2(180-P.sta); // u: from BB up the seat tube (backwards-up)
 // hip on the seat-tube line, placed so the leg at bottom dead centre has the measured knee extension
 const dLeg=Math.sqrt(P.thigh**2+P.shank**2-2*P.thigh*P.shank*Math.cos(P.kneeExt*Math.PI/180));
 const ankOff=V(-.055,.075),far=u.clone().multiplyScalar(-P.crankL).add(ankOff);
 // |t*u - far| = dLeg  → t² - 2t(u·far) + |far|² - dLeg² = 0
 const bq=u.dot(far),t=bq+Math.sqrt(Math.max(bq*bq-far.lengthSq()+dLeg*dLeg,0));
 const hip=u.clone().multiplyScalar(t).add(V(.0,.0));J.hip=hip;J.saddle=hip.clone().add(V(-.02,-.07));
 const th=P.torso,al=P.shoulder,be=P.elbow;
 const sh=hip.clone().addScaledVector(dir2(th),P.trunk);J.shC=sh;
 const el=sh.clone().addScaledVector(dir2(180+th+al),P.ua),a2=th+al-be,wr=el.clone().addScaledVector(dir2(a2),P.fa),hand=wr.clone().addScaledVector(dir2(a2),.06);
 for(const s of [-1,1]){const k=s<0?'L':'R';
  J['sh'+k]=sh.clone().setZ(s*(P.shW/2-.035));J['el'+k]=el.clone().setZ(s*P.elW/2);J['wr'+k]=wr.clone().setZ(s*P.handW/2);J['hd'+k]=hand.clone().setZ(s*P.handW/2);
  J['hip'+k]=hip.clone().setZ(s*P.hipW/2);
  const ca=(crankDeg+(s<0?180:0))*Math.PI/180,ped=V(P.crankL*Math.cos(ca),-P.crankL*Math.sin(ca),s*.11);
  const an=ped.clone().add(ankOff);an.z=s*.105;
  const kn=ik(J['hip'+k],an,P.thigh,P.shank,1);kn.z=s*(P.hipW/2+.01);
  J['ped'+k]=ped;J['an'+k]=an;J['kn'+k]=kn;J['toe'+k]=ped.clone().add(V(.09,-.01));J['toe'+k].z=s*.1;J['heel'+k]=an.clone().add(V(-.05,-.035));
 }
 // neck and head: head stays roughly level, neck extends more when the torso is low
 const neckBase=sh.clone().addScaledVector(dir2(th),.03);J.neck=neckBase;
 const na=Math.min(th+48,88),hs=H/1.75;
 J.head=neckBase.clone().addScaledVector(dir2(na),.15*hs);J.head.y+=P.head/100;
 J.headPitch=Math.max(0,(32-th)*.35)-P.head*1.2; // nose-down degrees (positive = looking down)
 J.torsoAng=th;J.hs=hs;
 return J;
}

/* ---------- build meshes ---------- */
let parts=[];const geoPool=[];
function disposeGroup(g){g.traverse(o=>{if(o.geometry)o.geometry.dispose()});g.clear()}
function limb(a,b,r1,r2,mat,layer=1,grp=riderG){const g=new THREE.CylinderGeometry(r2,r1,1,20,1,true),m=new THREE.Mesh(g,mat);m.layers.set(layer);grp.add(m);parts.push({m,upd:J=>placeLimb(m,typeof a==='string'?J[a]:a(J),typeof b==='string'?J[b]:b(J))});return m}
function ball(j,r,mat,layer=1,grp=riderG){const m=new THREE.Mesh(new THREE.SphereGeometry(r,20,14),mat);m.layers.set(layer);grp.add(m);parts.push({m,upd:J=>m.position.copy(typeof j==='string'?J[j]:j(J))});return m}
let flowBodies=[]; // spheres for the flow field: {c:Vector3 local, r}
function buildRider(){
 disposeGroup(riderG);parts=parts.filter(p=>p.bike);
 const f=Math.sqrt((P.W/(P.H*P.H))/22),hs=P.H/1.75; // girth factor from BMI, size factor from height
 const rTh=.078*f*hs,rKn=.05*f*hs,rSh=.052*f*hs,rAn=.036*hs,rUa=.046*f*hs,rEl=.038*f*hs,rFa=.034*f*hs,rWr=.027*hs;
 for(const k of ['L','R']){
  limb('hip'+k,'kn'+k,rTh,rKn*1.05,M.shorts);ball('kn'+k,rKn*1.05,M.shorts);
  limb('kn'+k,'an'+k,rKn,rAn,M.skin);ball('an'+k,rAn,M.skin);
  limb('heel'+k,'toe'+k,.04,.03,M.shoe);ball('heel'+k,.04,M.shoe);ball('toe'+k,.03,M.shoe);
  limb('sh'+k,'el'+k,rUa,rEl,M.jersey);ball('sh'+k,rUa*1.15,M.jersey);ball('el'+k,rEl,M.skin);
  limb('el'+k,'wr'+k,rEl*.95,rWr,M.skin);limb('wr'+k,'hd'+k,rWr,.03,M.skin);ball('hd'+k,.038*hs,M.skin);
 }
 // pelvis and chest as oriented ellipsoids along the torso line
 const ell=(cf,len,w,d,mat)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(1,28,18),mat);m.layers.set(1);riderG.add(m);
  parts.push({m,upd:J=>{const c=J.hip.clone().lerp(J.shC,cf);m.position.copy(c);m.rotation.set(0,0,J.torsoAng*Math.PI/180);m.scale.set(len,d,w)}});return m};
 ell(.18,.2*hs,P.hipW/2+.085*f*hs,.11*f*hs,M.shorts);
 ell(.62,.27*hs*(P.trunk/(.3*P.H)),Math.max(P.shW/2-.005,.15),.115*f*hs,M.jersey);
 limb('shL','shR',rSh,rSh,M.jersey);
 limb('neck',J=>J.head.clone().add(V(-.02,-.06*J.hs)),.055*hs,.05*hs,M.skin);
 const head=new THREE.Mesh(new THREE.SphereGeometry(1,28,18),M.skin);head.layers.set(1);riderG.add(head);
 const gl=new THREE.Mesh(new THREE.SphereGeometry(1,24,8,Math.PI*.62,Math.PI*.76,Math.PI*.4,Math.PI*.14),M.helmetD);gl.layers.set(1);head.add(gl);gl.scale.setScalar(1.06);
 parts.push({m:head,upd:J=>{head.position.copy(J.head);head.rotation.set(0,0,-J.headPitch*Math.PI/180);head.scale.set(.1*J.hs,.115*J.hs,.078*J.hs)}});
 buildHelmet();
}
function buildHelmet(){
 const hg=new THREE.Group();riderG.add(hg);
 const add=(g,mat)=>{const m=new THREE.Mesh(g,mat);m.layers.set(1);hg.add(m);return m};
 if(P.helmet==='tt'){
  // teardrop lathe: axis along +y, then rotated so the tail points backwards
  const pts=[];const L=.40,R=.112;
  for(let i=0;i<=24;i++){const t=i/24;const y=-.12+t*L;const r=t<.32?R*Math.sqrt(Math.max(0,1-((.32-t)/.32)**2)):R*(1-((t-.32)/.68)**1.6);pts.push(new THREE.Vector2(Math.max(r,.004),y))}
  const g=new THREE.LatheGeometry(pts,40);g.rotateZ(Math.PI/2);g.scale(1,.95,.88);
  const m=add(g,M.helmetD);m.position.set(.0,.02,0);
  const vis=add(new THREE.SphereGeometry(.118,24,12,Math.PI*.58,Math.PI*.84,Math.PI*.45,Math.PI*.22),M.visor);vis.scale.set(1,1,.92);
 }else{
  const cover=P.helmet==='aero'?.56:.5;
  const shell=add(new THREE.SphereGeometry(.128,36,20,0,Math.PI*2,0,Math.PI*cover),P.helmet==='aero'?M.helmetD:M.helmetW);shell.scale.set(1.16,.92,.9);
  if(P.helmet==='road'){for(const z of [-.05,0,.05]){const v=add(new THREE.BoxGeometry(.2,.012,.016),M.vent);v.position.set(.0,.118,z);v.scale.set(1,1,1)}
   const tail=add(new THREE.SphereGeometry(.06,16,10),M.helmetW);tail.position.set(-.12,.02,0);tail.scale.set(.9,.7,1.3)}
  else{const tail=add(new THREE.SphereGeometry(.07,16,10),M.helmetD);tail.position.set(-.115,.03,0);tail.scale.set(1.1,.75,1.25)}
 }
 parts.push({m:hg,upd:J=>{hg.position.copy(J.head).add(V(-.012*J.hs,.035*J.hs));hg.rotation.set(0,0,-J.headPitch*Math.PI/180);hg.scale.setScalar(J.hs)}});
 hg.traverse(o=>o.layers.set(1));
}
function buildBike(){
 disposeGroup(bikeG);parts=parts.filter(p=>!p.bike);
 const J=pose(0),L2=2,mk=(fn)=>{const before=parts.length;fn();for(let i=before;i<parts.length;i++)parts[i].bike=true};
 // cockpit follows the rider's hands
 const hand=J.hdR.clone().setZ(0),seatC=J.saddle.clone().add(V(.03,-.06));
 let barTop,stem;
 if(P.pos==='aero'){barTop=J.elR.clone().setZ(0).add(V(.06,-.07));stem=barTop.clone().add(V(-.02,-.02))}
 else if(P.pos==='drops'){barTop=hand.clone().add(V(-.03,.12));stem=barTop.clone().add(V(-.06,-.01))}
 else{barTop=hand.clone().add(V(-.06,-.035));stem=barTop.clone().add(V(-.08,-.01))}
 const ha=73*Math.PI/180,htTop=stem.clone().add(V(-.01,-.03)),hd=V(Math.cos(ha),-Math.sin(ha)); // head-tube direction going down-forward
 const axY=.335-BBH,tAx=(axY-htTop.y)/hd.y,fAx=htTop.clone().addScaledVector(hd,tAx).add(V(.045,0)),htBot=htTop.clone().addScaledVector(hd,.14),rAx=V(-.41,axY);
 const ST=J.saddle.clone().add(V(.06,-.13));
 mk(()=>{
  const T=(a,b,r)=>limb(()=>a,()=>b,r,r,M.frame,L2,bikeG);
  T(V(0,0),ST,.018);T(ST,J.saddle.clone().add(V(0,-.02)),.0135);T(ST,htTop,.017);T(V(0,0),htBot,.022);T(htTop,htBot,.022);T(htBot,fAx,.014);
  for(const z of [-.065,.065]){T(V(0,0,z/1.6),rAx.clone().setZ(z),.011);T(ST.clone().setZ(z/2.2),rAx.clone().setZ(z),.009)}
  T(htTop,stem,.016);
  const sd=new THREE.Mesh(new THREE.SphereGeometry(1,18,10),M.shorts);sd.layers.set(L2);bikeG.add(sd);sd.position.copy(J.saddle).add(V(.03,-.005));sd.scale.set(.13,.022,.06);
  for(const ax of [rAx,fAx]){const w=new THREE.Mesh(new THREE.TorusGeometry(.335,.013,10,64),M.tyre);w.layers.set(L2);bikeG.add(w);w.position.copy(ax);
   const rim=new THREE.Mesh(new THREE.TorusGeometry(.305,.012,6,64),M.frame);rim.layers.set(L2);bikeG.add(rim);rim.position.copy(ax);rim.scale.set(1,1,1.6)}
  const bw=P.pos==='aero'?.40:Math.max(P.handW0,.36);
  T(stem.clone().setZ(-bw/2),stem.clone().setZ(bw/2),.013);
  for(const s of [-1,1]){const z=s*bw/2,a=stem.clone().setZ(z);
   if(P.pos==='aero'){const pad=J.elR.clone().setZ(s*P.elW/2).add(V(0,-.05));T(a,pad.clone().add(V(0,-.02)),.012);T(pad,J.hdR.clone().setZ(s*P.handW/2).add(V(-.02,-.03)),.012);
    const pm=new THREE.Mesh(new THREE.BoxGeometry(.12,.02,.07),M.shorts);pm.layers.set(L2);bikeG.add(pm);pm.position.copy(pad)}
   else{const fw=a.clone().add(V(.08,-.01)),lo=fw.clone().add(V(.01,-.12)),end=lo.clone().add(V(-.07,-.01));T(a,fw,.012);T(fw,lo,.012);T(lo,end,.012);
    const hood=new THREE.Mesh(new THREE.BoxGeometry(.07,.04,.03),M.frame);hood.layers.set(L2);bikeG.add(hood);hood.position.copy(fw).add(V(.015,.015))}
  }
  for(const k of ['L','R'])limb(()=>V(0,0,k==='L'?-.06:.06),J2=>J2['ped'+k],.012,.012,M.frame,L2,bikeG);
 });
}
let J0=null,crank=0;
function rebuild(){buildBike();buildRider();updatePose(crank);placeScan()}
function placeScan(){if(SCAN&&SCAN.anchor==='hip')scanG.position.copy(pose(0).hip);else scanG.position.set(0,0,0)}
function bikeVis(){bikeG.visible=OPT.bike&&!(SCAN&&SCAN.bike)}
function setScan(obj,info){
 disposeGroup(scanG);SCAN=null;
 if(obj){scanG.add(obj);obj.traverse(o=>{o.layers.set(1);if(o.isMesh&&OPT.press){o.userData.mat=o.material;o.material=PRESS}});SCAN=info}
 riderG.visible=!SCAN;bikeVis();placeScan();flowBodies=bodies();changed(false);
}
function updatePose(c){J0=pose(c);for(const p of parts)p.upd(J0)}

/* ---------- projected area ---------- */
const AW=480,AH=440,PX=.005; // 5 mm per pixel → 2.4 m × 2.2 m window
const rt=new THREE.WebGLRenderTarget(AW,AH);const buf=new Uint8Array(AW*AH*4);
const ocam=new THREE.OrthographicCamera(-AW*PX/2,AW*PX/2,AH*PX/2,-AH*PX/2,.1,20);
const white=new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide});
function silhouette(yaw,layers){
 const b=yaw*Math.PI/180;ocam.position.set(6*Math.cos(b),1.05,6*Math.sin(b));ocam.up.set(0,1,0);ocam.lookAt(0,1.05,0);ocam.updateMatrixWorld();
 ocam.layers.disableAll();layers.forEach(l=>ocam.layers.enable(l));
 const bg=scene.background,ov=scene.overrideMaterial;scene.background=null;scene.overrideMaterial=white;
 renderer.setRenderTarget(rt);renderer.setClearColor(0x000000,1);renderer.clear();renderer.render(scene,ocam);
 renderer.readRenderTargetPixels(rt,0,0,AW,AH,buf);renderer.setRenderTarget(null);scene.background=bg;scene.overrideMaterial=ov;
 let n=0;for(let i=0;i<buf.length;i+=4)if(buf[i]>127)n++;return n*PX*PX;
}
// test helper: rider silhouette as a mask image (top row first) plus the hip centre in pixels
function maskAt(yaw){silhouette(yaw,[1]);const mask=new Uint8Array(AW*AH);for(let y=0;y<AH;y++)for(let x=0;x<AW;x++)mask[(AH-1-y)*AW+x]=buf[(y*AW+x)*4]>127?1:0;
 const h=pose(0).hip.clone().add(world.position).project(ocam);return{mask,w:AW,h:AH,s:PX,anchor:{x:(h.x+1)/2*AW,y:(1-h.y)/2*AH}}}
const YAWS=[0,5,10,15,20];
function measure(){
 const out=YAWS.map(y=>({yaw:y,A:0,Ar:0})),N=SCAN?1:8,bv=bikeG.visible;bikeG.visible=!(SCAN&&SCAN.bike);
 for(let i=0;i<N;i++){updatePose(i*360/N);out.forEach(o=>{o.A+=silhouette(o.yaw,[1,2])/N;o.Ar+=silhouette(o.yaw,[1])/N})}
 bikeG.visible=bv;updatePose(crank);return out;
}

/* ---------- aero model ---------- */
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const cdOf=th=>clamp(.58+.004*th,.62,.82);
function helmetD(J){ // ΔCdA (m²) relative to a vented road helmet
 if(P.helmet==='aero')return{d:-.004,warn:false};
 if(P.helmet==='tt'){const tail=J.headPitch;const k=clamp(1-(tail-10)/15,0,1);return{d:-.009*k+.004*(1-k),warn:tail>12}}
 return{d:0,warn:false};
}
const rho=()=>{const p=101325*Math.pow(1-2.25577e-5*P.alt,5.25588);return p/(287.05*(P.T+273.15))};
const watts=(cda,v=P.v)=>.5*rho()*cda*Math.pow(v/3.6,3);
let RES=null;
function compute(){
 const m=measure(),cd=cdOf(P.torso),h=helmetD(pose(0));
 // a camera scan is calibrated to the frontal area measured directly on the front photo
 if(SCAN&&SCAN.frontA&&m[0].Ar>0){const k=SCAN.frontA/m[0].Ar;for(const o of m){o.A+=(k-1)*o.Ar;o.Ar*=k}}
 const A0=m[0].A;
 RES={cd,helmet:h,rows:m.map(o=>{const cda=cd*(A0+.3*(o.A-A0))+h.d;return{...o,cda,W:watts(cda)}})};
 RES.cda=RES.rows[0].cda;RES.A=A0;RES.W=RES.rows[0].W;
 aSet('bf.aero',{date:new Date().toISOString().slice(0,10),pos:P.pos,helmet:P.helmet,torso:P.torso,A:+A0.toFixed(3),cda:+RES.cda.toFixed(3),v:P.v,W:Math.round(RES.W),yaw:RES.rows.map(r=>({y:r.yaw,A:+r.A.toFixed(3),cda:+r.cda.toFixed(3)})),scan:SCAN?SCAN.kind:null,frontA:SCAN&&SCAN.frontA?+SCAN.frontA.toFixed(3):null});
 show();
}
const f3=v=>v.toFixed(3),f0=v=>Math.round(v);
const POSN={hoods:'握變把',drops:'握下把',aero:'休息把／TT'},HELN={road:'一般公路帽',aero:'氣動公路帽',tt:'計時帽'};
let BASE=aGet('bf.aeroBase');
function show(){
 const R=RES;document.getElementById('kA').textContent=f3(R.A);document.getElementById('kC').textContent=f3(R.cda);
 document.getElementById('kW').textContent=f0(R.W);document.getElementById('kWl').textContent=tr('速度 ')+P.v+' km/h'+tr(' 的空氣阻力耗功');
 let h=`<tr><th>${tr('偏航角')}</th><th>${tr('迎風面積')} m²</th><th>${tr('其中騎士')} m²</th><th>CdA m²</th><th>${tr('估算耗功')} W</th></tr>`;
 for(const r of R.rows)h+=`<tr><td>${r.yaw}°</td><td>${f3(r.A)}</td><td>${f3(r.Ar)}</td><td>${f3(r.cda)}</td><td>${f0(r.W)}</td></tr>`;
 document.getElementById('tYaw').innerHTML=h;
 document.getElementById('perCda').textContent=tr('CdA 每少 0.01 m²，在 ')+P.v+tr(' km/h 約省 ')+(watts(.01)).toFixed(1)+tr(' W。')+(R.helmet.warn&&!SCAN?' '+tr('計時帽的尾巴翹起太多（頭壓太低），優勢會變小。'):'')+(SCAN?' '+tr('目前使用掃描模型計算面積；Cd 仍依軀幹角滑桿估算。')+(SCAN.kind==='cam'&&SCAN.views<4?' '+tr('只拍了 2–3 個角度時，側風角度的面積會偏大，多拍幾個斜角會更準。'):''):'');
 showCmp();
}
function snapshot(){return{pos:P.pos,helmet:P.helmet,torso:P.torso,shoulder:P.shoulder,elbow:P.elbow,elW:P.elW,head:P.head,A:RES.A,cda:RES.cda,W:RES.W,v:P.v}}
function showCmp(){
 const t=document.getElementById('tCmp');if(!BASE||!RES){t.innerHTML=`<tr><td class="note">${tr('還沒有基準。')}</td></tr>`;return}
 const C=snapshot(),Wb=watts(BASE.cda);
 const d=(a,b,fmt,lowGood=true)=>{const x=b-a;if(Math.abs(x)<1e-9)return'0';const cls=(x<0)===lowGood?'better':'worse';return`<span class="${cls}">${x>0?'+':''}${fmt(x)}</span>`};
 const rows=[[tr('姿勢 '),tr(POSN[BASE.pos]),tr(POSN[C.pos]),''],[tr('安全帽 '),tr(HELN[BASE.helmet]),tr(HELN[C.helmet]),''],
  [tr('軀幹角（對水平）'),BASE.torso+'°',C.torso+'°',''],[tr('兩肘寬度（cm）'),f0(BASE.elW*100),f0(C.elW*100),''],[tr('頭部高低（cm，負值＝壓低）'),BASE.head,C.head,''],
  [tr('迎風面積')+' m²',f3(BASE.A),f3(C.A),d(BASE.A,C.A,f3)],['CdA m²',f3(BASE.cda),f3(C.cda),d(BASE.cda,C.cda,f3)],
  [tr('估算耗功')+` W @ ${P.v} km/h`,f0(Wb),f0(C.W),d(Wb,C.W,v=>f0(v))]];
 t.innerHTML=`<tr><th>${tr('項目')}</th><th>${tr('基準')}</th><th>${tr('目前')}</th><th>${tr('差異')}</th></tr>`+rows.map(r=>`<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td></tr>`).join('');
}

/* ---------- flow visualisation ---------- */
const NP=1300,U=1.1;
const fp=new Float32Array(NP*3),fv=new Float32Array(NP*3),fw=new Uint8Array(NP),fage=new Float32Array(NP);
const lpos=new Float32Array(NP*6),lcol=new Float32Array(NP*6);
const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.BufferAttribute(lpos,3));lg.setAttribute('color',new THREE.BufferAttribute(lcol,3));
const lines=new THREE.LineSegments(lg,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.85}));lines.frustumCulled=false;scene.add(lines);
let wind=V(-1,0,0),side=V(0,0,1),yawV=0;
function setYaw(y){yawV=y;const b=y*Math.PI/180;wind.set(-Math.cos(b),0,-Math.sin(b));side.set(-Math.sin(b),0,Math.cos(b));PRESS.uniforms.wind.value.copy(wind)}
const CEN=V(.1,1.0,0);
function spawn(i,anywhere){
 const s=(Math.random()-.5)*1.3,h=.2+Math.random()*1.55,ahead=anywhere?(Math.random()*3.4-1.7):1.7+Math.random()*.2;
 const p=CEN.clone().addScaledVector(wind,-ahead).addScaledVector(side,s);p.y=h;fp[i*3]=p.x;fp[i*3+1]=p.y;fp[i*3+2]=p.z;fw[i]=0;fage[i]=0;
}
function bodies(){ // sphere chain in world coordinates
 if(SCAN){const o=scanG.position.clone().add(V(0,BBH,0));return SCAN.bodies.map(b=>({c:b.c.clone().add(o),r:b.r}))}
 const J=J0,B=[],o=V(0,BBH,0),f=Math.sqrt((P.W/(P.H*P.H))/22)*J.hs;
 const chain=(a,b,r)=>{const d=a.distanceTo(b),n=Math.max(1,Math.ceil(d/(r*1.2)));for(let i=0;i<=n;i++)B.push({c:a.clone().lerp(b,i/n).add(o),r})};
 for(const k of ['L','R']){chain(J['hip'+k],J['kn'+k],.07*f);chain(J['kn'+k],J['an'+k],.048*f);chain(J['sh'+k],J['el'+k],.045*f);chain(J['el'+k],J['hd'+k],.035*f)}
 for(let i=0;i<=6;i++){const c=J.hip.clone().lerp(J.shC,i/6);for(const z of [-1,0,1])B.push({c:c.clone().add(V(0,0,z*Math.max(P.shW/2-.08,.08)*(.6+.4*i/6))).add(o),r:.12*f})}
 B.push({c:J.head.clone().add(o),r:.14*J.hs});
 return B;
}
function vel(x,y,z,out){
 let vx=U*wind.x,vy=0,vz=U*wind.z,inside=false;
 for(const b of flowBodies){const rx=x-b.c.x,ry=y-b.c.y,rz=z-b.c.z,r2=rx*rx+ry*ry+rz*rz,a=b.r;if(r2>(a*6)**2)continue;
  if(r2<a*a){inside=b;continue}
  const r=Math.sqrt(r2),k=a*a*a/(2*r2*r),ud=(U*wind.x*rx+U*wind.z*rz)/r2;
  vx+=k*(U*wind.x-3*ud*rx);vy+=k*(-3*ud*ry);vz+=k*(U*wind.z-3*ud*rz);}
 const s=Math.hypot(vx,vy,vz);if(s>2.2*U){vx*=2.2*U/s;vy*=2.2*U/s;vz*=2.2*U/s}
 out[0]=vx;out[1]=vy;out[2]=vz;return inside;
}
const tmp=[0,0,0];
function stepFlow(dt){
 for(let i=0;i<NP;i++){
  const j=i*3;let x=fp[j],y=fp[j+1],z=fp[j+2];
  const ins=vel(x,y,z,tmp);
  if(ins){fw[i]=1;const rx=x-ins.c.x,ry=y-ins.c.y,rz=z-ins.c.z,r=Math.hypot(rx,ry,rz)||1;x=ins.c.x+rx/r*ins.r*1.01;y=ins.c.y+ry/r*ins.r*1.01;z=ins.c.z+rz/r*ins.r*1.01}
  let vx=tmp[0],vy=tmp[1],vz=tmp[2];
  const along=(x-CEN.x)*wind.x+(z-CEN.z)*wind.z; // >0 downstream of the rider
  if(fw[i]&&along>0){const k=.45;vx*=k;vy=vy*k+(Math.random()-.5)*.5;vz=vz*k+(Math.random()-.5)*.5}
  // particles that pass very close to the body also become wake
  if(!fw[i]&&along>-.2&&along<.4){for(const b of flowBodies){const dx=x-b.c.x,dy=y-b.c.y,dz=z-b.c.z;if(dx*dx+dy*dy+dz*dz<(b.r*1.6)**2){fw[i]=1;break}}}
  x+=vx*dt;y+=vy*dt;z+=vz*dt;fp[j]=x;fp[j+1]=y;fp[j+2]=z;fv[j]=vx;fv[j+1]=vy;fv[j+2]=vz;fage[i]+=dt;
  if(along>1.8||y<.02||y>2.3||Math.abs((x-CEN.x)*side.x+(z-CEN.z)*side.z)>1.2||fage[i]>8)spawn(i,false);
 }
 for(let i=0;i<NP;i++){const j=i*3,o=i*6,sp=Math.hypot(fv[j],fv[j+1],fv[j+2])/U,L=.07;
  lpos[o]=fp[j];lpos[o+1]=fp[j+1];lpos[o+2]=fp[j+2];lpos[o+3]=fp[j]-fv[j]*L;lpos[o+4]=fp[j+1]-fv[j+1]*L;lpos[o+5]=fp[j+2]-fv[j+2]*L;
  let r,g,b;if(fw[i]){r=1;g=.55;b=.15}else if(sp>1.08){const t=Math.min((sp-1.08)/.4,1);r=.35-.25*t;g=.85;b=1}else if(sp<.85){const t=Math.min((.85-sp)/.4,1);r=1;g=.75-.3*t;b=.3}else{r=.75;g=.85;b=.95}
  lcol[o]=r;lcol[o+1]=g;lcol[o+2]=b;lcol[o+3]=r*.15;lcol[o+4]=g*.15;lcol[o+5]=b*.15}
 lg.attributes.position.needsUpdate=true;lg.attributes.color.needsUpdate=true;
}
function legend(){const el=document.getElementById('legend');let h='';
 if(OPT.flow)h+=`<div><i style="background:#5ad8ff"></i>${tr('快的氣流')}<i style="background:#ff8c26"></i>${tr('慢的氣流／尾流')}</div>`;
 if(OPT.press)h+=`<div><i style="background:linear-gradient(90deg,#2952bf,#33bf8c,#f22e26)"></i>${tr('受壓小')} → ${tr('迎風面受壓大')}</div>`;
 el.innerHTML=h;el.hidden=!h}

/* ---------- UI ---------- */
const OPT={flow:true,press:false,bike:true,spin:true};
const SL={sTorso:'torso',sShoulder:'shoulder',sElbow:'elbow',sElw:'elW',sHead:'head'};
function syncUI(){
 for(const [id,k] of Object.entries(SL)){const el=document.getElementById(id),v=k==='elW'?Math.round(P[k]*100):Math.round(P[k]);el.value=v;el.nextElementSibling.textContent=v+(k==='elW'||k==='head'?'':'°')}
 document.querySelectorAll('[data-pos]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.pos===P.pos));
 document.querySelectorAll('[data-helmet]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.helmet===P.helmet));
 document.getElementById('iH').value=Math.round(P.H*100);document.getElementById('iW').value=P.W;
 document.getElementById('oRho').value=rho().toFixed(3)+' kg/m³';
 document.getElementById('oYaw').textContent=yawV+'°';
}
let tmr=0;const busy=document.getElementById('busy');
function changed(geo=true){syncUI();if(geo){rebuild();flowBodies=bodies()}busy.textContent=tr('計算中…');busy.hidden=false;clearTimeout(tmr);tmr=setTimeout(()=>{compute();busy.hidden=true},180)}
for(const [id,k] of Object.entries(SL))document.getElementById(id).addEventListener('input',e=>{const v=+e.target.value;P[k]=k==='elW'?v/100:v;if(k==='elW'&&P.pos==='aero')P.handW=Math.min(P.elW*.6,.16);changed()});
document.querySelectorAll('[data-pos]').forEach(b=>b.addEventListener('click',()=>{setPos(b.dataset.pos,false);changed()}));
document.querySelectorAll('[data-helmet]').forEach(b=>b.addEventListener('click',()=>{P.helmet=b.dataset.helmet;changed()}));
document.querySelectorAll('[data-cam]').forEach(b=>b.addEventListener('click',()=>setView(b.dataset.cam)));
const scaleLen=(f)=>{for(const k of ['thigh','shank','ua','fa','trunk'])P[k]*=f};
document.getElementById('iH').addEventListener('change',e=>{const v=num(e.target.value,140,210);if(!v)return syncUI();const f=v/100/P.H;scaleLen(f);P.shW*=f;P.hipW*=f;P.H=v/100;changed()});
document.getElementById('iW').addEventListener('change',e=>{const v=num(e.target.value,40,130);if(!v)return syncUI();P.W=v;changed()});
for(const [id,k] of [['iV','v'],['iT','T'],['iAlt','alt']])document.getElementById(id).addEventListener('change',e=>{const v=+e.target.value;if(Number.isFinite(v))P[k]=v;changed(false)});
const tog=(id,k,fn)=>document.getElementById(id).addEventListener('click',e=>{OPT[k]=!OPT[k];e.currentTarget.setAttribute('aria-pressed',OPT[k]);fn&&fn();legend()});
tog('tFlow','flow',()=>{lines.visible=OPT.flow});
tog('tPress','press',()=>[riderG,scanG].forEach(g=>g.traverse(o=>{if(o.isMesh&&!o.material.transparent){o.userData.mat=o.userData.mat||o.material;o.material=OPT.press?PRESS:o.userData.mat}})));
tog('tBike','bike',bikeVis);
tog('tSpin','spin');
document.getElementById('vYaw').addEventListener('input',e=>{setYaw(+e.target.value);syncUI()});
document.getElementById('bBase').addEventListener('click',()=>{if(!RES)return;BASE=snapshot();aSet('bf.aeroBase',BASE);showCmp()});
document.getElementById('bClr').addEventListener('click',()=>{BASE=null;aSet('bf.aeroBase',null);showCmp()});

/* ---------- STL export (binary, mm) ---------- */
function exportSTL(withBike){
 const tris=[];const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();
 const take=g=>g.traverse(o=>{if(!o.isMesh||o.material===M.visor)return;o.updateMatrixWorld(true);const geo=o.geometry,pos=geo.attributes.position,idx=geo.index,n=idx?idx.count:pos.count;
  for(let i=0;i<n;i+=3){const i0=idx?idx.getX(i):i,i1=idx?idx.getX(i+1):i+1,i2=idx?idx.getX(i+2):i+2;
   a.fromBufferAttribute(pos,i0).applyMatrix4(o.matrixWorld);b.fromBufferAttribute(pos,i1).applyMatrix4(o.matrixWorld);c.fromBufferAttribute(pos,i2).applyMatrix4(o.matrixWorld);
   tris.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z)}});
 take(SCAN?scanG:riderG);if(withBike&&!(SCAN&&SCAN.bike))take(bikeG);
 const nt=tris.length/9,dv=new DataView(new ArrayBuffer(84+nt*50));
 const hdr='BikeFit aero model, mm, +X forward, +Y up';for(let i=0;i<hdr.length;i++)dv.setUint8(i,hdr.charCodeAt(i));
 dv.setUint32(80,nt,true);let o=84;const n=new THREE.Vector3(),e1=new THREE.Vector3(),e2=new THREE.Vector3();
 for(let t=0;t<nt;t++){const q=t*9;a.set(tris[q],tris[q+1],tris[q+2]);b.set(tris[q+3],tris[q+4],tris[q+5]);c.set(tris[q+6],tris[q+7],tris[q+8]);
  n.crossVectors(e1.subVectors(b,a),e2.subVectors(c,a)).normalize();
  for(const v of [n.x,n.y,n.z]){dv.setFloat32(o,v,true);o+=4}
  for(const v of [a,b,c]){dv.setFloat32(o,v.x*1000,true);dv.setFloat32(o+4,v.y*1000,true);dv.setFloat32(o+8,v.z*1000,true);o+=12}
  dv.setUint16(o,0,true);o+=2}
 const url=URL.createObjectURL(new Blob([dv.buffer],{type:'model/stl'})),l=document.createElement('a');l.href=url;l.download=`bikefit-aero-${P.pos}-${P.helmet}${withBike?'-bike':''}.stl`;document.body.append(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
document.getElementById('bStl').addEventListener('click',()=>exportSTL(false));
document.getElementById('bStlB').addEventListener('click',()=>exportSTL(true));

/* ---------- start ---------- */
setYaw(0);syncUI();rebuild();flowBodies=bodies();for(let i=0;i<NP;i++)spawn(i,true);legend();
compute();
let last=performance.now();
function loop(){const now=performance.now(),dt=Math.min((now-last)/1000,.05);last=now;
 if(OPT.spin){crank=(crank+dt*120)%360;updatePose(crank);if(OPT.flow&&!SCAN)flowBodies=bodies()}
 if(OPT.flow)stepFlow(dt);ctl.update();renderer.render(scene,cam);requestAnimationFrame(loop)}
requestAnimationFrame(loop);
window.__aero={maskAt,updatePose,setScan,get SCAN(){return SCAN},D,tr,LANG,BBH,AN,BIKE,isTT,P,get RES(){return RES},compute,setPos,rebuild,measure,pose,setYaw,stepFlow,renderer,scene,cam,setView,OPT};
import('./scan.js?v=2').then(m=>m.init(window.__aero)).catch(e=>console.error(e));
