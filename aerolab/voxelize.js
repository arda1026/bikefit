// Voxelize the aero page's rider (three.js primitives) analytically at cell size h (m).
// meshes: visible THREE.Mesh list with updated matrixWorld. Returns {lab:Uint8Array (mesh index+1), n:[nx,ny,nz], lo:[x,y,z], h}
function invert(e){const [a00,a10,a20,,a01,a11,a21,,a02,a12,a22,,a03,a13,a23]=e;
 const det=a00*(a11*a22-a12*a21)-a01*(a10*a22-a12*a20)+a02*(a10*a21-a11*a20);
 const i00=(a11*a22-a12*a21)/det,i01=-(a01*a22-a02*a21)/det,i02=(a01*a12-a02*a11)/det,i10=-(a10*a22-a12*a20)/det,i11=(a00*a22-a02*a20)/det,i12=-(a00*a12-a02*a10)/det,i20=(a10*a21-a11*a20)/det,i21=-(a00*a21-a01*a20)/det,i22=(a00*a11-a01*a10)/det;
 return [i00,i01,i02,-(i00*a03+i01*a13+i02*a23),i10,i11,i12,-(i10*a03+i11*a13+i12*a23),i20,i21,i22,-(i20*a03+i21*a13+i22*a23)]}
function wbox(o){const g=o.geometry;g.computeBoundingBox();const bb=g.boundingBox,e=o.matrixWorld.elements,l=[1e9,1e9,1e9],u=[-1e9,-1e9,-1e9];
 for(const x of[bb.min.x,bb.max.x])for(const y of[bb.min.y,bb.max.y])for(const z of[bb.min.z,bb.max.z]){const w=[e[0]*x+e[4]*y+e[8]*z+e[12],e[1]*x+e[5]*y+e[9]*z+e[13],e[2]*x+e[6]*y+e[10]*z+e[14]];for(let k=0;k<3;k++){l[k]=Math.min(l[k],w[k]);u[k]=Math.max(u[k],w[k])}}return[l,u]}
function inside(t,P,x,y,z){
 switch(t){
  case'CylinderGeometry':{const H=P.height;if(Math.abs(y)>H/2)return false;const r=P.radiusBottom+(P.radiusTop-P.radiusBottom)*(y+H/2)/H;return x*x+z*z<=r*r}
  case'SphereGeometry':{const R=P.radius,d=Math.hypot(x,y,z),thin=P.thetaLength<1;if(d>R||(thin&&d<R*.9))return false;if(P.thetaLength>3.1&&P.phiLength>6.2)return true;
   const th=Math.acos(Math.max(-1,Math.min(1,y/(d||1e-9))));let ph=Math.atan2(z,-x);if(ph<0)ph+=2*Math.PI;const dp=(((ph-P.phiStart)%(2*Math.PI))+2*Math.PI)%(2*Math.PI);
   return th>=P.thetaStart&&th<=P.thetaStart+P.thetaLength&&dp<=P.phiLength}
  case'BoxGeometry':return Math.abs(x)<=P.width/2&&Math.abs(y)<=P.height/2&&Math.abs(z)<=P.depth/2;
  case'TorusGeometry':{const q=Math.hypot(x,y)-P.radius;return q*q+z*z<=P.tube*P.tube}
  case'CapsuleGeometry':{const yy=Math.max(-P.height/2,Math.min(P.height/2,y));return x*x+(y-yy)**2+z*z<=P.radius**2}
  case'LatheGeometry':{const rr=Math.hypot(x,z),p=P.points;for(let k=0;k+1<p.length;k++){const a=p[k],b=p[k+1];if(a.y!==b.y&&(y-a.y)*(y-b.y)<=0&&rr<=a.x+(b.x-a.x)*(y-a.y)/(b.y-a.y))return true}return false}
 }return false}
export function voxelize(meshes,h){
 let lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];const B=meshes.map(wbox);for(const[l,u]of B)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],l[k]);hi[k]=Math.max(hi[k],u[k])}
 lo=lo.map(v=>Math.floor(v/h)*h-h);hi=hi.map(v=>Math.ceil(v/h)*h+h);const n=[0,1,2].map(k=>Math.round((hi[k]-lo[k])/h));const lab=new Uint8Array(n[0]*n[1]*n[2]);
 meshes.forEach((o,i)=>{const m=invert(o.matrixWorld.elements),t=o.geometry.type,P=o.geometry.parameters,[l,u]=B[i];
  const i0=l.map((v,k)=>Math.max(0,Math.floor((v-lo[k])/h))),i1=u.map((v,k)=>Math.min(n[k]-1,Math.ceil((v-lo[k])/h)));
  for(let a=i0[0];a<=i1[0];a++)for(let b=i0[1];b<=i1[1];b++)for(let c=i0[2];c<=i1[2];c++){const X=lo[0]+(a+.5)*h,Y=lo[1]+(b+.5)*h,Z=lo[2]+(c+.5)*h;
   if(inside(t,P,m[0]*X+m[1]*Y+m[2]*Z+m[3],m[4]*X+m[5]*Y+m[6]*Z+m[7],m[8]*X+m[9]*Y+m[10]*Z+m[11])){const idx=(a*n[1]+b)*n[2]+c;if(!lab[idx])lab[idx]=i+1}}});
 return{lab,n,lo,h}}
// wind-tunnel mask: flip x (rider faces +x, flow runs +x), pad 1 m upstream, 2.6 m downstream, 0.45 m above/below, 0.55 m each side
export function tunnelMask({lab,n,h},pad={up:1,down:2.6,y:.45,z:.55}){
 const P=[Math.round(pad.up/h),Math.round(pad.down/h),Math.round(pad.y/h),Math.round(pad.z/h)];
 const Nx=n[0]+P[0]+P[1],Ny=n[1]+2*P[2],Nz=n[2]+2*P[3],S=new Uint8Array(Nx*Ny*Nz);let front=new Uint8Array(n[1]*n[2]);
 for(let a=0;a<n[0];a++)for(let b=0;b<n[1];b++)for(let c=0;c<n[2];c++)if(lab[(a*n[1]+b)*n[2]+c]){const x=P[0]+(n[0]-1-a);S[(x*Ny+b+P[2])*Nz+c+P[3]]=1;front[b*n[2]+c]=1}
 let fa=0;for(const v of front)fa+=v;return{S,Nx,Ny,Nz,frontA:fa*h*h,blockage:fa/(Ny*Nz)}}
