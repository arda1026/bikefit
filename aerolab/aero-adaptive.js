// Adaptive virtual wind tunnel: detect the GPU, benchmark it, pick the finest grid that fits its memory and a time budget.
import {run} from './lbm-webgpu.js';import {voxelize,tunnelMask} from './voxelize.js';
// Accuracy per cell size, measured on 2026-12-17 against Defraeye 2010 (time-trial ÷ upright drag ratio, wind tunnel 0.694)
export const TIERS=[
 {h:.03, name:'快速預覽',  ratioErr:+4.9},
 {h:.02, name:'標準',      ratioErr:+7.6},
 {h:.015,name:'精細',      ratioErr:+3.4},
 {h:.01, name:'高精細',    ratioErr:+3.8},
 {h:.0075,name:'極精細',   ratioErr:null}];
const U=.08,REF={h:.02,cells:2.37e6,steps:3200};      // rider-only tunnel at 2 cm (measured domain)
export const cost=h=>{const s=REF.h/h;return{cells:REF.cells*s**3,steps:Math.round(REF.steps*s),get work(){return this.cells*this.steps}}};
export async function benchmark(){ // ~1 s: empty 96×64×64 box
 const Nx=96,Ny=64,Nz=64,r=await run({mask:new Uint8Array(Nx*Ny*Nz),Nx,Ny,Nz,U,steps:120,avgFrom:1e9,every:20});
 return{mlups:r.mlups,info:r.adapterInfo,limits:r.limits}}
export function plan({mlups,limits},budgetSec=60){
 const maxBind=limits.maxStorageBufferBindingSize,maxBuf=limits.maxBufferSize;
 const rows=TIERS.map(t=>{const c=cost(t.h),bytes=c.cells*19*4;return{...t,...c,work:c.work,memMB:Math.round(2*bytes/1048576),
   fitsMem:bytes<=Math.min(maxBind,maxBuf),estSec:c.work/(mlups*1e6)}});
 const ok=rows.filter(r=>r.fitsMem&&r.estSec<=budgetSec);
 return{rows,choice:ok.length?ok[ok.length-1]:rows[0],tooSlow:!ok.length}}
// full pipeline on the aero page (window.__aero)
export async function autoTunnel(aero,{budgetSec=60,force,onProgress,onStage,bench}={}){
 onStage&&onStage('bench');const b=bench||await benchmark(),p=plan(b,budgetSec),t=force?{h:force,name:'forced',...cost(force)}:p.choice;
 const meshes=[];aero.scene.updateMatrixWorld(true);aero.scene.traverse(o=>{if(!o.isMesh)return;let v=true,q=o;while(q){if(!q.visible)v=false;q=q.parent}if(v&&o.layers.mask===2)meshes.push(o)});
 onStage&&onStage('grid');const vx=voxelize(meshes,t.h),m=tunnelMask(vx),steps=t.steps,N=m.Nx*m.Ny*m.Nz;
 const every=Math.max(2,Math.min(50,2*Math.round(b.mlups*1e6/N/2)));// about one progress update per second
 onStage&&onStage('run');onProgress&&onProgress(0,steps,NaN);
 const r=await run({mask:m.S,Nx:m.Nx,Ny:m.Ny,Nz:m.Nz,U,steps,avgFrom:Math.round(steps*.62),every,onProgress});
 return{tier:t,bench:b,plan:p,frontA:m.frontA,blockage:m.blockage,cdaRaw:r.cdaCells*t.h*t.h,cells:m.Nx*m.Ny*m.Nz,steps,mlups:r.mlups}}
