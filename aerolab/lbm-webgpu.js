// BikeFit virtual wind tunnel — D3Q19 lattice Boltzmann (BGK + Smagorinsky LES) on WebGPU.
// Same scheme as src/lbm.c: flow along +x, velocity inlet at x=0, zero-gradient outlet with a viscous sponge,
// periodic y/z, halfway bounce-back on solid cells, drag by momentum exchange.
// run({mask:Uint8Array, Nx,Ny,Nz, U, steps, avgFrom, Cs, onProgress}) → {cdaCells, series}
const WG=128; // every must be ≥ 2
const shader=(Nx,Ny,Nz,U,Cs)=>/*wgsl*/`
const NX:i32=${Nx};const NY:i32=${Ny};const NZ:i32=${Nz};const N:u32=${Nx*Ny*Nz}u;
const U0:f32=${U.toFixed(6)};const CS:f32=${Cs.toFixed(4)};const TAU0:f32=${(0.5+3e-5).toFixed(6)};const SP0:i32=${Math.floor(Nx*0.85)};
const CX=array<i32,19>(0,1,-1,0,0,0,0,1,-1,1,-1,1,-1,1,-1,0,0,0,0);
const CY=array<i32,19>(0,0,0,1,-1,0,0,1,-1,-1,1,0,0,0,0,1,-1,1,-1);
const CZ=array<i32,19>(0,0,0,0,0,1,-1,0,0,0,0,1,-1,-1,1,1,-1,-1,1);
const OP=array<u32,19>(0u,2u,1u,4u,3u,6u,5u,8u,7u,10u,9u,12u,11u,14u,13u,16u,15u,18u,17u);
const W=array<f32,19>(1./3.,1./18.,1./18.,1./18.,1./18.,1./18.,1./18.,1./36.,1./36.,1./36.,1./36.,1./36.,1./36.,1./36.,1./36.,1./36.,1./36.,1./36.,1./36.);
@group(0) @binding(0) var<storage,read> f:array<f32>;
@group(0) @binding(1) var<storage,read_write> g:array<f32>;
@group(0) @binding(2) var<storage,read> S:array<u32>;
@group(0) @binding(3) var<storage,read_write> part:array<f32>;
var<workgroup> red:array<f32,${WG}>;
fn solid(n:u32)->bool{return ((S[n>>2u]>>((n&3u)*8u))&255u)!=0u;}
fn feq0(i:u32)->f32{let cu=3.*f32(CX[i])*U0;return W[i]*(1.+cu+.5*cu*cu-1.5*U0*U0);}
@compute @workgroup_size(${WG})
fn step(@builtin(global_invocation_id) gid:vec3<u32>,@builtin(local_invocation_index) li:u32,@builtin(workgroup_id) wid:vec3<u32>,@builtin(num_workgroups) nwg:vec3<u32>){
 let n=gid.x+gid.y*nwg.x*${WG}u;var fx:f32=0.;
 if(n<N){
  let z=i32(n%u32(NZ));let y=i32((n/u32(NZ))%u32(NY));let x=i32(n/u32(NZ*NY));
  if(solid(n)){for(var i=0u;i<19u;i++){g[i*N+n]=f[i*N+n];}}
  else{
   var fi:array<f32,19>;
   for(var i=0u;i<19u;i++){
    let xs=x-CX[i];let ys=(y-CY[i]+NY)%NY;let zs=(z-CZ[i]+NZ)%NZ;
    if(xs<0){fi[i]=feq0(i);continue;}
    let xc=min(xs,NX-1);let m=u32((xc*NY+ys)*NZ+zs);
    if(solid(m)){let v=f[OP[i]*N+n];fi[i]=v;fx+=2.*v*f32(CX[OP[i]]);}
    else{fi[i]=f[i*N+m];}
   }
   if(x==NX-1){let m=u32(((x-1)*NY+y)*NZ+z);for(var i=0u;i<19u;i++){if(CX[i]<0){fi[i]=f[i*N+m];}}}
   var r:f32=0.;var ux:f32=0.;var uy:f32=0.;var uz:f32=0.;
   for(var i=0u;i<19u;i++){r+=fi[i];ux+=fi[i]*f32(CX[i]);uy+=fi[i]*f32(CY[i]);uz+=fi[i]*f32(CZ[i]);}
   ux/=r;uy/=r;uz/=r;let uu=ux*ux+uy*uy+uz*uz;
   var fe:array<f32,19>;var pxx:f32=0.;var pyy:f32=0.;var pzz:f32=0.;var pxy:f32=0.;var pxz:f32=0.;var pyz:f32=0.;
   for(var i=0u;i<19u;i++){let c=vec3<f32>(f32(CX[i]),f32(CY[i]),f32(CZ[i]));let cu=3.*dot(c,vec3<f32>(ux,uy,uz));
    fe[i]=W[i]*r*(1.+cu+.5*cu*cu-1.5*uu);let d=fi[i]-fe[i];
    pxx+=d*c.x*c.x;pyy+=d*c.y*c.y;pzz+=d*c.z*c.z;pxy+=d*c.x*c.y;pxz+=d*c.x*c.z;pyz+=d*c.y*c.z;}
   let Q=sqrt(pxx*pxx+pyy*pyy+pzz*pzz+2.*(pxy*pxy+pxz*pxz+pyz*pyz));
   var tb=TAU0;if(x>SP0){let s=f32(x-SP0)/f32(NX-SP0);tb=TAU0+.5*s*s;}
   let tau=.5*(tb+sqrt(tb*tb+18.*1.41421356*CS*CS*Q/r));let om=1./tau;
   for(var i=0u;i<19u;i++){g[i*N+n]=fi[i]-om*(fi[i]-fe[i]);}
  }
 }
 red[li]=fx;workgroupBarrier();
 for(var s=${WG/2}u;s>0u;s>>=1u){if(li<s){red[li]+=red[li+s];}workgroupBarrier();}
 if(li==0u){part[wid.x+wid.y*nwg.x]=red[0];}
}`;
export async function run({mask,Nx,Ny,Nz,U=0.08,steps=6000,avgFrom=3000,Cs=0.16,every=50,onProgress}){
 if(!navigator.gpu)throw new Error('WebGPU not available');
 const ad=await navigator.gpu.requestAdapter({powerPreference:'high-performance'});if(!ad)throw new Error('no adapter');
 const N=Nx*Ny*Nz,bytes=N*19*4;
 const dev=await ad.requestDevice({requiredLimits:{maxStorageBufferBindingSize:Math.min(ad.limits.maxStorageBufferBindingSize,Math.max(bytes,134217728)),maxBufferSize:Math.min(ad.limits.maxBufferSize,Math.max(bytes,268435456))}});
 const nWG=Math.ceil(N/WG),gx=Math.min(nWG,65535),gy=Math.ceil(nWG/gx),nPart=gx*gy;
 const init=new Float32Array(N*19),w=[1/3,...Array(6).fill(1/18),...Array(12).fill(1/36)],cx=[0,1,-1,0,0,0,0,1,-1,1,-1,1,-1,1,-1,0,0,0,0];
 for(let i=0;i<19;i++){const cu=3*cx[i]*U,fe=w[i]*(1+cu+.5*cu*cu-1.5*U*U);for(let n=0;n<N;n++)init[i*N+n]=mask[n]?w[i]:fe}
 const mk=(size,usage)=>dev.createBuffer({size,usage});const SU=GPUBufferUsage;
 const A=mk(bytes,SU.STORAGE|SU.COPY_DST),B=mk(bytes,SU.STORAGE|SU.COPY_DST);dev.queue.writeBuffer(A,0,init);dev.queue.writeBuffer(B,0,init);
 const m4=new Uint8Array(Math.ceil(N/4)*4);m4.set(mask);const Sb=mk(m4.byteLength,SU.STORAGE|SU.COPY_DST);dev.queue.writeBuffer(Sb,0,m4);
 const parts=[0,1].map(()=>mk(nPart*4,SU.STORAGE|SU.COPY_SRC));const rb=mk(nPart*8,SU.MAP_READ|SU.COPY_DST);
 const mod=dev.createShaderModule({code:shader(Nx,Ny,Nz,U,Cs)});const info=await mod.getCompilationInfo();for(const m of info.messages)if(m.type==='error')throw new Error(m.message);
 const pipe=dev.createComputePipeline({layout:'auto',compute:{module:mod,entryPoint:'step'}});
 const bg=[[A,B],[B,A]].map(([s,d],k)=>dev.createBindGroup({layout:pipe.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:s}},{binding:1,resource:{buffer:d}},{binding:2,resource:{buffer:Sb}},{binding:3,resource:{buffer:parts[k]}}]}));
 let sum=0,cnt=0;const series=[];const q=.5*U*U;let tFirst=0,stepsTimed=0;
 try{
 for(let t=0;t<steps;t+=every){
  const enc=dev.createCommandEncoder();
  for(let k=0;k<every&&t+k<steps;k++){const p=enc.beginComputePass();p.setPipeline(pipe);p.setBindGroup(0,bg[(t+k)&1]);p.dispatchWorkgroups(gx,gy);p.end();}
  const last=Math.min(t+every,steps)-1;// the force alternates between odd and even steps, so average the last two steps
  enc.copyBufferToBuffer(parts[0],0,rb,0,nPart*4);enc.copyBufferToBuffer(parts[1],0,rb,nPart*4,nPart*4);dev.queue.submit([enc.finish()]);
  await rb.mapAsync(GPUMapMode.READ);const a=new Float32Array(rb.getMappedRange());let F=0;for(let i=0;i<2*nPart;i++)F+=a[i];F/=2;rb.unmap();
  const now=performance.now();if(!tFirst)tFirst=now;else stepsTimed=last+1-every;
  series.push([last,F]);if(last>=avgFrom){sum+=F;cnt++}
  onProgress&&onProgress(last+1,steps,F/q);
 }
 }finally{try{dev.destroy()}catch(e){}}
 const secs=(performance.now()-tFirst)/1000;
 return {cdaCells:cnt?sum/cnt/q:NaN,series,mlups:stepsTimed>0?N*stepsTimed/secs/1e6:NaN,adapterInfo:ad.info?{vendor:ad.info.vendor,architecture:ad.info.architecture,description:ad.info.description}:{},limits:{maxBufferSize:ad.limits.maxBufferSize,maxStorageBufferBindingSize:ad.limits.maxStorageBufferBindingSize}};
}
