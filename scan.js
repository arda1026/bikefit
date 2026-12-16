// 3D scan for the aero page (GPL-3.0).
// Camera / photo scan: MediaPipe pose segmentation gives a person mask per view; views are scaled
// (front: hand or elbow width, side: torso length, others: matched height) and anchored at the hip
// centre, then a voxel visual hull is carved and meshed with surface nets. Orthographic cameras are
// assumed, so keep cameras 3 m+ away. Imported scans (GLB/OBJ/STL/PLY) are normalised and placed on the ground.
import * as THREE from './vendor/three-r187.min.js';

const DICT={
'3D 掃描':['3D scan','3D スキャン'],'攝影機／照片掃描':['Camera / photo scan','カメラ／写真スキャン'],'匯入掃描檔':['Import a scan file','スキャンファイル読込'],
'騎士穿好車衣、戴好安全帽坐上訓練台，曲柄放水平，保持不動，整個人（含雙腳和安全帽）都要入鏡。攝影機距離 3 公尺以上、高度約在腰部。兩台攝影機（正面＋側面）會同時拍；拍越多角度，3D 形狀越準（可以移動其中一台再拍，或用手機照片補）。':['Rider in kit and helmet on the trainer, cranks level, holding still, whole body including feet and helmet in frame. Cameras at least 3 m away, about waist high. Both cameras (front + side) shoot together; more angles give a better 3D shape (move one camera and shoot again, or add phone photos).','ライダーはウェアとヘルメットを着けてトレーナーに乗り、クランク水平で静止し、足とヘルメットを含む全身を画面に入れます。カメラは 3 m 以上離し、腰の高さ程度。2 台（正面＋側面）同時に撮影し、角度を増やすほど 3D 形状が正確になります（1 台を動かして再撮影、またはスマホ写真を追加）。'],
'開啟攝影機':['Open cameras','カメラを開く'],'拍下這個姿勢':['Capture this pose','この姿勢を撮影'],
'新照片的角度':['Angle of new photos','新しい写真の角度'],'自動判斷（正面／側面）':['Auto (front / side)','自動（正面／側面）'],
'右前方 45°':['Front-right 45°','右前 45°'],'左前方 45°':['Front-left 45°','左前 45°'],'右後方 135°':['Rear-right 135°','右後 135°'],'左後方 135°':['Rear-left 135°','左後 135°'],'正後方':['Rear','真後ろ'],
'從照片加入':['Add from photos','写真から追加'],'比例參考':['Scale reference','スケール基準'],'雙手握點寬度（＝把手寬）':['Hand width (= bar width)','両手の握り幅（＝ハンドル幅）'],'兩肘寬度（＝墊肘寬）':['Elbow width (= pad width)','両肘の幅（＝パッド幅）'],
'參考寬度（mm）':['Reference width (mm)','基準幅（mm）'],'建立 3D 模型':['Build 3D model','3D モデルを作成'],'改回簡化模型':['Back to simple model','簡易モデルに戻す'],
'用 iPhone LiDAR 或 Polycam、Scaniverse、KIRI Engine 等 App 繞騎士掃一圈，匯出 GLB、OBJ、STL 或 PLY 檔再匯入。':['Scan around the rider with iPhone LiDAR or an app such as Polycam, Scaniverse or KIRI Engine, export GLB, OBJ, STL or PLY, then import it here.','iPhone LiDAR や Polycam・Scaniverse・KIRI Engine などでライダーの周りをスキャンし、GLB・OBJ・STL・PLY を書き出して読み込みます。'],
'單位':['Units','単位'],'自動':['Auto','自動'],'上方軸':['Up axis','上方向の軸'],'轉向（讓騎士朝向畫面右前方的 +X）':['Rotate (rider should face +X)','回転（ライダーが +X を向くように）'],
'掃描檔已經包含單車':['The scan already includes the bike','スキャンにバイクが含まれている'],
'AI 模型載入中…':['Loading AI model…','AI モデル読み込み中…'],'AI 模型載入失敗：':['AI model failed to load: ','AI モデルの読み込みに失敗：'],
'此環境不允許使用攝影機。':['This page cannot use cameras here.','この環境ではカメラを使えません。'],
'攝影機已開啟：':['Cameras open: ','カメラ起動：'],'台。':['.',' 台。'],
'分析中…':['Analysing…','解析中…'],'這張找不到騎士，請換一張或調整光線。':['No rider found in this image. Try another one or better light.','ライダーが見つかりません。別の画像か照明を調整してください。'],
'正面':['Front','正面'],'背面':['Rear','背面'],'右側':['Right side','右側面'],'左側':['Left side','左側面'],
'刪除':['Remove','削除'],'實測正面面積（騎士）':['Measured frontal area (rider)','実測前面投影面積（ライダー）'],
'比例 ':['Scale ','スケール '],' mm/像素':[' mm/px',' mm/px'],'無法定比例：':['Cannot set scale: ','スケール不明：'],
'找不到雙手或雙肘':['hands or elbows not found','両手または両肘が見つかりません'],'需要正面照，或先有動態分析的軀幹長':['needs a front view, or torso length from a dynamic analysis','正面画像、または動的分析の体幹長が必要'],
'至少需要一張正面和一張側面。':['Needs at least one front and one side view.','正面と側面が最低 1 枚ずつ必要です。'],
'3D 模型完成：':['3D model done: ','3D モデル完成：'],' 個角度，':[' views, ',' 方向、'],' 個面。':[' faces.',' 面。'],
'雕出來的形狀太小，角度或比例可能不對，請檢查每張的角度。':['The carved shape is too small; check each view\'s angle and scale.','形状が小さすぎます。各画像の角度とスケールを確認してください。'],
'請讓騎士（含雙腳和安全帽）整個入鏡。':['Keep the whole rider (feet and helmet included) in frame.','ライダー全体（足とヘルメットを含む）を画面に入れてください。'],
'讀取中…':['Reading…','読み込み中…'],'已匯入：':['Imported: ','読み込み完了：'],'無法讀取這個檔案：':['Could not read this file: ','このファイルを読めません：'],
'已改回簡化模型。':['Back to the simple model.','簡易モデルに戻しました。'],
'整體高度 ':['Overall height ','全高 '],
};

let A,T;const $=id=>document.getElementById(id);
const st=t=>{$('scSt').textContent=t};
export function init(api){
 A=api;Object.assign(A.D,DICT);T=A.tr;
 document.querySelectorAll('#scanCard [data-t]').forEach(el=>{el.textContent=T(el.textContent.trim())});
 document.querySelectorAll('[data-sm]').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('[data-sm]').forEach(x=>x.setAttribute('aria-pressed',x===b));$('smCam').hidden=b.dataset.sm!=='cam';$('smFile').hidden=b.dataset.sm!=='file'}));
 const useTT=A.isTT;$('scRef').value=useTT?'PW':'L';
 const refDef=()=>$('scRef').value==='PW'?(+A.BIKE.PW||300):(+A.BIKE.L||420);$('scRefMm').value=refDef();
 $('scRef').addEventListener('change',()=>{$('scRefMm').value=refDef();rescale()});
 $('scRefMm').addEventListener('change',rescale);
 $('scCam').addEventListener('click',openCams);
 $('scShot').addEventListener('click',shoot);
 $('scFile').addEventListener('change',async e=>{for(const f of e.target.files){const img=await fileImg(f);await addView(img,$('scAng').value)}e.target.value=''});
 $('scBuild').addEventListener('click',build);
 $('scOff').addEventListener('click',()=>{A.setScan(null);$('scOff').disabled=true;st(T('已改回簡化模型。'))});
 $('scImp').addEventListener('change',e=>{const f=e.target.files[0];if(f)importFile(f)});
 for(const id of ['scUnit','scUp','scHasBike'])$(id).addEventListener('change',()=>IMP&&placeImport());
 $('scRot').addEventListener('input',e=>{e.target.nextElementSibling.textContent=e.target.value+'°';IMP&&placeImport()});$('scRot').nextElementSibling.textContent='0°';
 window.__scan={addView,addMaskView,build,views:()=>VIEWS,carve,importFile};
}

/* ---------- MediaPipe (IMAGE mode with segmentation masks) ---------- */
let seg=null;
async function loadSeg(){
 if(seg)return seg;
 seg=(async()=>{st(T('AI 模型載入中…'));
  const CDN='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.34/',MODEL_CDN='https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/latest/pose_landmarker_full.task';
  const tries=[[new URL('mp/',location.href).href,new URL('mp',location.href).href,new URL('mp/pose_landmarker_full.b64.txt',location.href).href],[CDN,CDN+'wasm',MODEL_CDN]];let err;
  for(const [b,w,m] of tries){try{
   const V=await import(b+'vision_bundle.mjs'),fs=await V.FilesetResolver.forVisionTasks(w);let mb=null;
   if(m.endsWith('.b64.txt')){const r=await fetch(m);if(!r.ok)throw new Error('model '+r.status);const bin=atob((await r.text()).trim());mb=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)mb[i]=bin.charCodeAt(i)}
   const opt=d=>({baseOptions:mb?{modelAssetBuffer:mb,delegate:d}:{modelAssetPath:m,delegate:d},runningMode:'IMAGE',numPoses:1,outputSegmentationMasks:true,minPoseDetectionConfidence:.4,minPosePresenceConfidence:.4});
   let l;try{l=await V.PoseLandmarker.createFromOptions(fs,opt('GPU'))}catch(e){l=await V.PoseLandmarker.createFromOptions(fs,opt('CPU'))}
   st('');return l}catch(e){err=e;console.warn(e)}}
  seg=null;st(T('AI 模型載入失敗：')+(err&&err.message||err));throw err})();
 return seg;
}

/* ---------- views ---------- */
const VIEWS=[];
const MAXW=960;
function toCanvas(src,w,h){const s=Math.min(1,MAXW/w),c=document.createElement('canvas');c.width=Math.round(w*s);c.height=Math.round(h*s);c.getContext('2d').drawImage(src,0,0,c.width,c.height);return c}
function fileImg(f){return new Promise((res,rej)=>{const u=URL.createObjectURL(f),i=new Image();i.onload=()=>{res(toCanvas(i,i.naturalWidth,i.naturalHeight));URL.revokeObjectURL(u)};i.onerror=rej;i.src=u})}
async function addView(canvas,ang){
 st(T('分析中…'));const l=await loadSeg();const r=l.detect(canvas);
 if(!r.landmarks||!r.landmarks.length||!r.segmentationMasks||!r.segmentationMasks.length){r.segmentationMasks&&r.segmentationMasks.forEach(m=>m.close());st(T('這張找不到騎士，請換一張或調整光線。'));return}
 const mk=r.segmentationMasks[0],w=mk.width,h=mk.height,f=mk.getAsFloat32Array(),mask=new Uint8Array(w*h);for(let i=0;i<f.length;i++)mask[i]=f[i]>.5?1:0;
 r.segmentationMasks.forEach(m=>m.close());
 const lm=r.landmarks[0].map(p=>({x:p.x*w,y:p.y*h,v:p.visibility??1}));
 addMaskView({mask,w,h,lm,img:canvas,ang});
}
// also used by tests with synthetic masks: {mask,w,h,lm,img?,ang,scale?,anchor?}
function addMaskView(v){
 v.yaw=v.ang==='auto'||v.ang==null?autoYaw(v.lm):+v.ang;v.id=Math.random().toString(36).slice(2);
 VIEWS.push(v);rescale();return v;
}
const mid=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function autoYaw(lm){
 const sh=mid(lm[11],lm[12]),hp=mid(lm[23],lm[24]),span=Math.abs(lm[11].x-lm[12].x),tor=dist(sh,hp);
 if(span>.45*tor)return lm[12].x<lm[11].x?0:180;
 return lm[0].x>hp.x?90:-90;
}
const isFront=y=>Math.abs(y)<25||Math.abs(y)>155;const isSide=y=>Math.abs(Math.abs(y)-90)<25;
function maskBox(v){let top=v.h,bot=-1,n=0;for(let y=0;y<v.h;y++){const o=y*v.w;for(let x=0;x<v.w;x++)if(v.mask[o+x]){if(y<top)top=y;bot=y;n++}}return{top,bot,n}}
function rescale(){
 const ref=(+$('scRefMm').value||420)/1000,useEl=$('scRef').value==='PW';
 for(const v of VIEWS){v.box=v.box||maskBox(v);v.anc=v.anchor||mid(v.lm[23],v.lm[24]);v.s=v.scale||null;v.err='';
  if(!v.scale&&isFront(v.yaw)){const a=useEl?[13,14]:[15,16],d=dist(v.lm[a[0]],v.lm[a[1]]);if(d>5)v.s=ref/d;else v.err=T('找不到雙手或雙肘')}}
 const fr=VIEWS.find(v=>isFront(v.yaw)&&v.s);
 for(const v of VIEWS){if(v.s)continue;
  if(isSide(v.yaw)&&A.P.trunk){const d=dist(mid(v.lm[11],v.lm[12]),mid(v.lm[23],v.lm[24]));if(d>5){v.s=A.P.trunk/d;continue}}
  if(fr){v.s=(fr.box.bot-fr.box.top)*fr.s/Math.max(1,v.box.bot-v.box.top);continue}
  v.err=T('需要正面照，或先有動態分析的軀幹長')}
 // with a front view, refine side scales by matching the overall height (more robust than torso landmarks)
 if(fr)for(const v of VIEWS)if(v!==fr&&!v.scale&&isSide(v.yaw)){const hs=(fr.box.bot-fr.box.top)*fr.s/Math.max(1,v.box.bot-v.box.top);v.s=v.s?(v.s+hs)/2:hs}
 list();
}
const yawName=y=>isFront(y)?T(Math.abs(y)<25?'正面':'背面'):isSide(y)?T(y>0?'右側':'左側'):y+'°';
function list(){
 const el=$('scList');el.innerHTML='';
 for(const v of VIEWS){const row=document.createElement('div');row.className='vw';
  const c=document.createElement('canvas'),k=96/v.w;c.width=96;c.height=Math.round(v.h*k);const g=c.getContext('2d');
  if(v.img)g.drawImage(v.img,0,0,c.width,c.height);const id=g.getImageData(0,0,c.width,c.height);
  for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){const m=v.mask[Math.floor(y/k)*v.w+Math.floor(x/k)],o=(y*c.width+x)*4;if(m){id.data[o]=id.data[o]*.4+225*.6;id.data[o+1]*=.4;id.data[o+2]*=.4}}
  g.putImageData(id,0,0);
  const info=document.createElement('div');
  const sel=document.createElement('select');for(const y of [0,45,90,135,180,-135,-90,-45]){const o=document.createElement('option');o.value=y;o.textContent=yawName(y)+(isFront(y)||isSide(y)?' ('+y+'°)':'');sel.append(o)}
  sel.value=String(Math.round(v.yaw/45)*45===-180?180:Math.round(v.yaw/45)*45);sel.addEventListener('change',()=>{v.yaw=+sel.value;v.scale=null;rescale()});
  let t=v.s?T('比例 ')+(v.s*1000).toFixed(2)+T(' mm/像素'):T('無法定比例：')+v.err;
  if(isFront(v.yaw)&&v.s){v.frontA=v.box.n*v.s*v.s;t+=' · '+T('實測正面面積（騎士）')+' '+v.frontA.toFixed(3)+' m²'}
  if(v.s)t+=' · '+T('整體高度 ')+Math.round((v.box.bot-v.box.top)*v.s*100)+' cm';
  info.append(sel,document.createElement('br'),document.createTextNode(t));
  const del=document.createElement('button');del.textContent=T('刪除');del.addEventListener('click',()=>{VIEWS.splice(VIEWS.indexOf(v),1);list()});
  row.append(c,info,del);el.append(row)}
 $('scBuild').disabled=!(VIEWS.some(v=>isFront(v.yaw)&&v.s)&&VIEWS.some(v=>!isFront(v.yaw)&&v.s));
}

/* ---------- cameras ---------- */
let streams=[];
async function openCams(){
 if(!navigator.mediaDevices?.getUserMedia){st(T('此環境不允許使用攝影機。'));return}
 try{streams.forEach(s=>s.getTracks().forEach(t=>t.stop()));streams=[];
  let ds=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='videoinput');
  if(!ds.some(d=>d.label)){const t=await navigator.mediaDevices.getUserMedia({video:true});t.getTracks().forEach(x=>x.stop());ds=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='videoinput')}
  const BUILTIN=/integrated|built-?in|internal|facetime|front|user facing|前置|內建|ir camera/i;
  ds.sort((a,b)=>BUILTIN.test(a.label)-BUILTIN.test(b.label));
  for(const d of ds.slice(0,2)){try{streams.push(await navigator.mediaDevices.getUserMedia({audio:false,video:{deviceId:{exact:d.deviceId},width:{ideal:1920},height:{ideal:1080}}}))}catch(e){console.warn(e)}}
  const vs=[$('scV1'),$('scV2')];vs.forEach((v,i)=>{v.hidden=!streams[i];if(streams[i]){v.srcObject=streams[i];v.play()}});
  $('scVids').hidden=!streams.length;$('scShot').disabled=!streams.length;
  st(T('攝影機已開啟：')+streams.length+T('台。'));loadSeg().catch(()=>{});
 }catch(e){st(T('此環境不允許使用攝影機。')+' '+(e.message||e))}
}
async function shoot(){
 const frames=[$('scV1'),$('scV2')].filter(v=>!v.hidden&&v.videoWidth).map(v=>toCanvas(v,v.videoWidth,v.videoHeight));
 for(const c of frames)await addView(c,'auto');
}

/* ---------- visual hull ---------- */
const RES=.012,X0=-.75,X1=1.1,Y0=-1.2,Y1=1.0,Z0=-.45,Z1=.45; // grid around the hip centre (m)
function dilate(v,r){const {w,h,mask}=v,o=new Uint8Array(w*h);if(r<1)return mask;
 const tmp=new Uint8Array(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){let m=0;for(let k=-r;k<=r&&!m;k++){const xx=x+k;if(xx>=0&&xx<w&&mask[y*w+xx])m=1}tmp[y*w+x]=m}
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){let m=0;for(let k=-r;k<=r&&!m;k++){const yy=y+k;if(yy>=0&&yy<h&&tmp[yy*w+x])m=1}o[y*w+x]=m}return o}
function carve(views){
 const nx=Math.round((X1-X0)/RES)+1,ny=Math.round((Y1-Y0)/RES)+1,nz=Math.round((Z1-Z0)/RES)+1,occ=new Float32Array(nx*ny*nz).fill(1);
 for(const v of views){if(!v.s)continue;
  const b=v.yaw*Math.PI/180,rx=Math.sin(b),rz=-Math.cos(b),dm=dilate(v,Math.round(.004/v.s)),is=1/v.s;
  for(let k=0;k<nz;k++){const z=Z0+k*RES;for(let i=0;i<nx;i++){const x=X0+i*RES,u=Math.round(v.anc.x+(x*rx+z*rz)*is);
   for(let j=0;j<ny;j++){const n=i+nx*(j+ny*k);if(!occ[n])continue;const vv=Math.round(v.anc.y-(Y0+j*RES)*is);
    if(u<0||u>=v.w||vv<0||vv>=v.h||!dm[vv*v.w+u])occ[n]=0}}}} // outside the photo counts as empty: keep the whole rider in frame
 // clear the outer shell so the mesh closes
 for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)if(!i||!j||!k||i===nx-1||j===ny-1||k===nz-1)occ[i+nx*(j+ny*k)]=0;
 return{occ,nx,ny,nz};
}
function blur(f,nx,ny,nz){const g=new Float32Array(f.length),s=[1,nx,nx*ny],n=[nx,ny,nz];let a=f,b=g;
 for(let ax=0;ax<3;ax++){const st=s[ax];for(let idx=0;idx<a.length;idx++){const c=ax===0?idx%nx:ax===1?Math.floor(idx/nx)%ny:Math.floor(idx/(nx*ny));
  b[idx]=(a[idx]*2+(c>0?a[idx-st]:0)+(c<n[ax]-1?a[idx+st]:0))/4}[a,b]=[b,a]}return a}
function surfaceNets(f,nx,ny,nz,org,res,iso=.5){
 const cx=nx-1,cy=ny-1,cz=nz-1,cell=new Int32Array(cx*cy*cz).fill(-1),pos=[],ind=[],sx=1,sy=cx,sz=cx*cy;
 const E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]],val=new Float32Array(8);
 for(let z=0;z<cz;z++)for(let y=0;y<cy;y++)for(let x=0;x<cx;x++){
  let m=0;for(let c=0;c<8;c++){const v=f[(x+(c&1))+nx*((y+(c>>1&1))+ny*(z+(c>>2&1)))];val[c]=v;if(v>iso)m|=1<<c}
  if(m===0||m===255)continue;
  let px=0,py=0,pz=0,n=0;
  for(const [a,b] of E){if(((m>>a)&1)===((m>>b)&1))continue;const t=(iso-val[a])/(val[b]-val[a]);
   px+=(a&1)+t*((b&1)-(a&1));py+=(a>>1&1)+t*((b>>1&1)-(a>>1&1));pz+=(a>>2&1)+t*((b>>2&1)-(a>>2&1));n++}
  const ci=x+sy*y+sz*z;cell[ci]=pos.length/3;pos.push(org[0]+(x+px/n)*res,org[1]+(y+py/n)*res,org[2]+(z+pz/n)*res);
  const co=[x,y,z],du=[sx,sy,sz];
  for(let i=0;i<3;i++){if(((m>>0)&1)===((m>>(1<<i))&1))continue;const iu=(i+1)%3,iv=(i+2)%3;if(!co[iu]||!co[iv])continue;
   const a=cell[ci],b=cell[ci-du[iu]],c=cell[ci-du[iu]-du[iv]],d=cell[ci-du[iv]];if(b<0||c<0||d<0)continue;
   if(m&1)ind.push(a,b,c,a,c,d);else ind.push(a,d,c,a,c,b)}
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(ind);g.computeVertexNormals();return g;
}
function bodiesFromOcc({occ,nx,ny,nz}){ // 6 cm cells → spheres for the flow animation
 const step=5,B=[];for(let k=0;k<nz;k+=step)for(let j=0;j<ny;j+=step)for(let i=0;i<nx;i+=step){let c=0,t=0;
  for(let kk=k;kk<Math.min(nz,k+step);kk++)for(let jj=j;jj<Math.min(ny,j+step);jj++)for(let ii=i;ii<Math.min(nx,i+step);ii++){t++;if(occ[ii+nx*(jj+ny*kk)]>.5)c++}
  if(c>t*.35)B.push({c:new THREE.Vector3(X0+(i+step/2)*RES,Y0+(j+step/2)*RES,Z0+(k+step/2)*RES),r:step*RES*.6})}return B}
const SCANMAT=()=>new THREE.MeshStandardMaterial({color:0xd8dce3,roughness:.55,side:THREE.DoubleSide});
function build(){
 const vs=VIEWS.filter(v=>v.s);
 if(!(vs.some(v=>isFront(v.yaw))&&vs.some(v=>!isFront(v.yaw)))){st(T('至少需要一張正面和一張側面。'));return}
 const t0=performance.now(),cv=carve(vs);let filled=0;for(const v of cv.occ)if(v)filled++;
 if(filled*RES**3<.02){st(T('雕出來的形狀太小，角度或比例可能不對，請檢查每張的角度。'));return}
 const f=blur(blur(cv.occ,cv.nx,cv.ny,cv.nz),cv.nx,cv.ny,cv.nz),g=surfaceNets(f,cv.nx,cv.ny,cv.nz,[X0,Y0,Z0],RES);
 const mesh=new THREE.Mesh(g,SCANMAT());
 const fr=vs.find(v=>isFront(v.yaw));
 A.setScan(mesh,{kind:'cam',bike:false,anchor:'hip',bodies:bodiesFromOcc(cv),frontA:fr.frontA||null,views:vs.length});
 $('scOff').disabled=false;
 st(T('3D 模型完成：')+vs.length+T(' 個角度，')+(g.index.count/3)+T(' 個面。'));
 console.log('scan build ms',Math.round(performance.now()-t0),'volume m3',(filled*RES**3).toFixed(3));
}

/* ---------- import a scan file ---------- */
let IMP=null; // {obj, name}
async function importFile(f){
 st(T('讀取中…'));
 try{const ext=f.name.split('.').pop().toLowerCase(),buf=await f.arrayBuffer();let obj;
  if(ext==='glb'||ext==='gltf'){const g=await new Promise((res,rej)=>new THREE.GLTFLoader().parse(buf,'',res,rej));obj=g.scene}
  else if(ext==='obj'){obj=new THREE.OBJLoader().parse(new TextDecoder().decode(buf));obj.traverse(o=>{if(o.isMesh&&(!o.material||Array.isArray(o.material)||o.material.type==='MeshPhongMaterial'&&!o.material.map))o.material=SCANMAT()})}
  else if(ext==='stl'){obj=new THREE.Mesh(new THREE.STLLoader().parse(buf),SCANMAT())}
  else if(ext==='ply'){const g=new THREE.PLYLoader().parse(buf);if(!g.index&&!g.attributes.normal&&g.attributes.position.count%3)throw new Error('point cloud');g.computeVertexNormals();obj=new THREE.Mesh(g,g.attributes.color?new THREE.MeshStandardMaterial({vertexColors:true,roughness:.6,side:THREE.DoubleSide}):SCANMAT())}
  else throw new Error(ext);
  IMP={obj,name:f.name};placeImport();
 }catch(e){console.error(e);st(T('無法讀取這個檔案：')+(e.message||e))}
}
function placeImport(){
 const {obj}=IMP,piv=new THREE.Group(),inner=new THREE.Group();inner.add(obj);piv.add(inner);
 obj.position.set(0,0,0);obj.rotation.set(0,0,0);obj.scale.set(1,1,1);obj.updateMatrixWorld(true);
 let box=new THREE.Box3().setFromObject(obj);const size=box.getSize(new THREE.Vector3());
 let u=$('scUnit').value;const big=Math.max(size.x,size.y,size.z);u=u==='auto'?(big>50?.001:big>5?.01:1):+u;
 if($('scUp').value==='z')inner.rotation.x=-Math.PI/2;
 inner.scale.setScalar(u);piv.rotation.y=-(+$('scRot').value)*Math.PI/180;piv.updateMatrixWorld(true);
 box=new THREE.Box3().setFromObject(piv);const c=box.getCenter(new THREE.Vector3());
 piv.position.set(.1-c.x,-A.BBH-box.min.y,-c.z);piv.updateMatrixWorld(true);
 // flow spheres from vertex samples on a 6 cm grid
 const cells=new Map(),v=new THREE.Vector3();
 piv.traverse(o=>{if(!o.isMesh)return;const p=o.geometry.attributes.position,stp=Math.max(1,Math.floor(p.count/60000));for(let i=0;i<p.count;i+=stp){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);const k=[Math.floor(v.x/.06),Math.floor(v.y/.06),Math.floor(v.z/.06)].join();if(!cells.has(k))cells.set(k,v.clone())}});
 const bodies=[...cells.values()].map(c=>({c,r:.04}));
 const hb=$('scHasBike').checked;
 A.setScan(piv,{kind:'file',bike:hb,anchor:'none',bodies,frontA:null});$('scOff').disabled=false;
 const sz=box.getSize(new THREE.Vector3());st(T('已匯入：')+IMP.name+' · '+T('整體高度 ')+Math.round(sz.y*100)+' cm');
}
