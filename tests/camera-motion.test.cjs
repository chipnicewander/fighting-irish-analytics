'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),M=require('../camera-motion.js');
const w=240,h=136;
function texture(seed){let x=seed>>>0;const a=new Uint8Array(w*h);for(let i=0;i<a.length;i++){x=(Math.imul(x,1664525)+1013904223)>>>0;a[i]=x>>>24}return a}
function shift(a,dx,dy){const b=new Uint8Array(a.length);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const sx=x-dx,sy=y-dy;b[y*w+x]=sx>=0&&sx<w&&sy>=0&&sy<h?a[sy*w+sx]:0}return b}
test('background translation: direction, pixel size, reliability',()=>{const a=texture(5),b=shift(a,-14,8),r=M.estimate(a,b,w,h);assert(r.ok,JSON.stringify(r));const p=M.point(r.matrix,100,50);assert(Math.abs(p[0]-86)<1.5);assert(Math.abs(p[1]-58)<1.5)});
test('unrelated frames and blank frames fail safely',()=>{assert(!M.estimate(texture(8),texture(29),w,h).ok);assert(!M.estimate(new Uint8Array(w*h),new Uint8Array(w*h),w,h).ok)});
test('affine consensus with moving objects / outliers',()=>{const mat=[1.03,.04,-12,-.025,.98,7],pairs=[];for(let y=12;y<h-12;y+=20)for(let x=15;x<w-12;x+=25){const [u,v]=M.point(mat,x,y);pairs.push({x,y,u,v})}for(let i=0;i<20;i++)pairs.push({x:i*7+8,y:40+i%4*10,u:190-i*3,v:80+i%3*15});const r=M.registration(pairs,w,h);assert(r.ok,JSON.stringify(r));assert(Math.abs(r.matrix[2]+12)<.5);assert(Math.abs(r.matrix[5]-7)<.5)});
test('clipping preserves boundary intersections and moving box follows pan',()=>{const a=[1,0,-.25,0,1,.1],poly=[[.1,.4],[.8,.4],[.8,.9],[.1,.9]],p=M.clip(M.polygon(a,poly));assert(p.every(([x,y])=>x>=-1e-8&&x<=1+1e-8&&y>=-1e-8&&y<=1+1e-8));assert(Math.abs(M.area(p)-.275)<1e-8);const b=M.box(a,[100,100,50,100],400,200);assert(Math.abs(b[0])<1e-8);assert(Math.abs(b[1]-120)<1e-8);assert(Math.abs(b[2]-50)<1e-8)});
test('cumulative motion and inverse compose to identity',()=>{const a=[1.01,.03,.07,.02,.99,-.02],b=M.inverse(a);assert(M.compose(a,b).every((v,i)=>Math.abs(v-M.identity()[i])<1e-8))});
