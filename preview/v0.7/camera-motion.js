/* Local-only, low-resolution background registration. No dependencies or network. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CourtMotion=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const identity=()=>[1,0,0,0,1,0];
const point=(m,x,y)=>[m[0]*x+m[1]*y+m[2],m[3]*x+m[4]*y+m[5]];
function compose(a,b){return [a[0]*b[0]+a[1]*b[3],a[0]*b[1]+a[1]*b[4],a[0]*b[2]+a[1]*b[5]+a[2],a[3]*b[0]+a[4]*b[3],a[3]*b[1]+a[4]*b[4],a[3]*b[2]+a[4]*b[5]+a[5]]}
function inverse(a){const d=a[0]*a[4]-a[1]*a[3];if(Math.abs(d)<1e-8)return null;return [a[4]/d,-a[1]/d,(a[1]*a[5]-a[4]*a[2])/d,-a[3]/d,a[0]/d,(a[3]*a[2]-a[0]*a[5])/d]}
function affine3(p,q,r){const d=(q.x-p.x)*(r.y-p.y)-(r.x-p.x)*(q.y-p.y);if(Math.abs(d)<40)return null;
 const solve=k=>{const a=((q[k]-p[k])*(r.y-p.y)-(r[k]-p[k])*(q.y-p.y))/d,b=((q.x-p.x)*(r[k]-p[k])-(r.x-p.x)*(q[k]-p[k]))/d;return [a,b,p[k]-a*p.x-b*p.y]};return [...solve('u'),...solve('v')]}
function leastSquares(pairs){const M=Array.from({length:3},()=>[0,0,0,0,0]);for(const p of pairs){const a=[p.x,p.y,1];for(let i=0;i<3;i++){for(let j=0;j<3;j++)M[i][j]+=a[i]*a[j];M[i][3]+=a[i]*p.u;M[i][4]+=a[i]*p.v}}
 for(let i=0;i<3;i++){let k=i;for(let j=i+1;j<3;j++)if(Math.abs(M[j][i])>Math.abs(M[k][i]))k=j;[M[i],M[k]]=[M[k],M[i]];const d=M[i][i];if(Math.abs(d)<1e-7)return null;for(let j=i;j<5;j++)M[i][j]/=d;for(let k=0;k<3;k++)if(k!==i){const f=M[k][i];for(let j=i;j<5;j++)M[k][j]-=f*M[i][j]}}
 return [M[0][3],M[1][3],M[2][3],M[0][4],M[1][4],M[2][4]]}
function sane(m,w,h){if(!m||m.some(x=>!Number.isFinite(x)))return false;const sx=Math.hypot(m[0],m[3]),sy=Math.hypot(m[1],m[4]),det=m[0]*m[4]-m[1]*m[3];return sx>.72&&sx<1.32&&sy>.72&&sy<1.32&&det>.55&&det<1.65&&Math.abs(m[1])<.34&&Math.abs(m[3])<.34&&Math.abs(m[2])<w*.33&&Math.abs(m[5])<h*.34}
function score(m,pairs){let err=0;const inliers=[];for(const p of pairs){const [x,y]=point(m,p.x,p.y),e=Math.hypot(x-p.u,y-p.v);if(e<=2.8){inliers.push(p);err+=e}}return {inliers,err}}
function registration(pairs,w,h){
 if(pairs.length<7)return {ok:false,reason:'too few background matches',matches:pairs.length};
 let best=null;function offer(m){if(!sane(m,w,h))return;const s=score(m,pairs);if(!best||s.inliers.length>best.inliers.length||(s.inliers.length===best.inliers.length&&s.err<best.err))best={...s,m}}
 // Translation models, then deterministic pseudo-random affine candidates.
 for(const p of pairs)offer([1,0,p.u-p.x,0,1,p.v-p.y]);let seed=731;const next=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%pairs.length};
 for(let i=0;i<220;i++){const a=next(),b=next(),c=next();if(a!==b&&a!==c&&b!==c)offer(affine3(pairs[a],pairs[b],pairs[c]))}
 if(!best)return {ok:false,reason:'motion beyond safe range',matches:pairs.length};
 if(best.inliers.length>=7)offer(leastSquares(best.inliers));
 const {inliers,m,err}=best,n=inliers.length,ratio=n/pairs.length;const xs=inliers.map(p=>p.x),ys=inliers.map(p=>p.y),spreadX=Math.max(...xs)-Math.min(...xs),spreadY=Math.max(...ys)-Math.min(...ys);
 const ok=n>=7&&ratio>=.53&&spreadX>=w*.30&&spreadY>=h*.22&&err/n<2.1;
 return {ok,matrix:ok?m:null,matches:pairs.length,inliers:n,confidence:Math.round(ratio*100),error:n?err/n:Infinity,reason:ok?'background aligned':'background alignment uncertain'};
}
function features(a,w,h,exclude){
 const out=[],rad=3;for(let cy=8;cy<h-8;cy+=16)for(let cx=8;cx<w-8;cx+=18){let best=null;
 for(let y=Math.max(5,cy-5);y<=Math.min(h-6,cy+5);y+=2)for(let x=Math.max(5,cx-5);x<=Math.min(w-6,cx+5);x+=2){if(exclude.some(b=>x>=b[0]-4&&x<=b[0]+b[2]+4&&y>=b[1]-4&&y<=b[1]+b[3]+4))continue;let xx=0,yy=0,xy=0;for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){const k=(y+j)*w+x+i,gx=a[k+1]-a[k-1],gy=a[k+w]-a[k-w];xx+=gx*gx;yy+=gy*gy;xy+=gx*gy}const k=(xx+yy-Math.sqrt((xx-yy)**2+4*xy*xy))/2;if(!best||k>best.k)best={x,y,k}}
 if(best&&best.k>300)out.push(best)}
 return out.sort((a,b)=>b.k-a.k).slice(0,65)
}
function patch(a,w,x,y){const v=[];let sum=0;for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){const z=a[(y+j)*w+x+i];v.push(z);sum+=z}const mean=sum/49;let norm=0;for(let i=0;i<49;i++){v[i]-=mean;norm+=v[i]*v[i]}return {v,norm}}
function search(b,w,h,p,template,radius){
 const loX=Math.max(4,p.x-radius),hiX=Math.min(w-5,p.x+radius),loY=Math.max(4,p.y-radius),hiY=Math.min(h-5,p.y+radius);let best={cost:Infinity,x:p.x,y:p.y};const candidates=[];
 function cost(x,y){let sum=0,sq=0,dot=0,k=0;for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){const z=b[(y+j)*w+x+i];sum+=z;sq+=z*z;dot+=z*template.v[k++]};const norm=sq-sum*sum/49;if(norm<100)return 2;return 1-dot/Math.sqrt(norm*template.norm)}
 for(let y=loY;y<=hiY;y+=2)for(let x=loX;x<=hiX;x+=2){const c=cost(x,y);candidates.push({x,y,cost:c});if(c<best.cost)best={x,y,cost:c}}
 const bx=best.x,by=best.y;for(let y=Math.max(loY,by-2);y<=Math.min(hiY,by+2);y++)for(let x=Math.max(loX,bx-2);x<=Math.min(hiX,bx+2);x++){const c=cost(x,y);if(c<best.cost)best={x,y,cost:c}}
 let second=2;for(const c of candidates)if(Math.hypot(c.x-best.x,c.y-best.y)>=5)second=Math.min(second,c.cost);
 return best.cost<.23&&second-best.cost>.055?best:null;
}
function estimate(a,b,w,h,{exclude=[],radius=34}={}){
 if(!a||!b||a.length!==w*h||b.length!==w*h)return {ok:false,reason:'frame size changed',matches:0};
 const pairs=[];for(const p of features(a,w,h,exclude)){const t=patch(a,w,p.x,p.y);if(t.norm<700)continue;const hit=search(b,w,h,p,t,Math.min(55,radius));if(hit)pairs.push({x:p.x,y:p.y,u:hit.x,v:hit.y})}
 return registration(pairs,w,h);
}
function normalized(m,w,h){return [m[0],m[1]*h/w,m[2]/w,m[3]*w/h,m[4],m[5]/h]}
function box(m,b,w,h){const p=[[b[0],b[1]],[b[0]+b[2],b[1]],[b[0],b[1]+b[3]],[b[0]+b[2],b[1]+b[3]]].map(([x,y])=>point(m,x/w,y/h));const xs=p.map(q=>q[0]*w),ys=p.map(q=>q[1]*h);return [Math.min(...xs),Math.min(...ys),Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys)]}
function polygon(m,pts){return pts.map(([x,y])=>point(m,x,y))}
// Clip polygon to the visible frame; never clamp individual vertices (that distorts edges).
function clip(pts){let p=pts.slice();for(const [axis,edge,dir] of [[0,0,1],[0,1,-1],[1,0,1],[1,1,-1]]){const out=[];for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],ia=(a[axis]-edge)*dir>=0,ib=(b[axis]-edge)*dir>=0;if(ia)out.push(a);if(ia!==ib){const f=(edge-a[axis])/(b[axis]-a[axis]);out.push([a[0]+f*(b[0]-a[0]),a[1]+f*(b[1]-a[1])])}}p=out}return p}
function area(p){let a=0;for(let i=0;i<p.length;i++){const x=p[i],y=p[(i+1)%p.length];a+=x[0]*y[1]-x[1]*y[0]}return Math.abs(a)/2}
return {identity,point,compose,inverse,estimate,registration,normalized,box,polygon,clip,area};
});
