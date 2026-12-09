/* Home hero: drafting grid (hairlines + drifting dots) and solid dots circling the "Portfolio." wordmark */
(()=>{
const cover=document.querySelector(".cover.dkh"),hx=cover&&cover.querySelector(".hx");if(!hx)return;
const cv=hx.querySelector("canvas"),g=cv.getContext("2d");if(!g)return;
const wm=cover.querySelector(".wordmark h1")||cover.querySelector(".wordmark"),wmi=cover.querySelector(".wordmark .wm"),nav=document.querySelector(".nav");
const rm=matchMedia("(prefers-reduced-motion: reduce)").matches,touch=matchMedia("(hover: none)").matches;
const SLOW=rm?.45:1,TAU=Math.PI*2;

// --- grid: a hairline exactly on the bottom edge of the top bar + 4 verticals hanging from it
const grid=document.createElement("div");grid.className="hgrid";grid.setAttribute("aria-hidden","true");
grid.innerHTML='<i class="hz"></i>'+[0,1,2,3].map(i=>`<span class="vl v${i}"><b></b><b></b></span>`).join("");
hx.insertBefore(grid,cv);
const dots=[...grid.querySelectorAll("b")].map((el,i)=>{
  let sp=.09+((i*55)%180)/1000;if(i%2)sp=-sp;
  return{el,start:((i*17)%80+10)/100,sp,drift:(i%2?-1:1)*(.006+((i*7)%5)/700)}});

// --- soft (out-of-focus) dot sprite: flat body, feathered edge, no bright core
const soft=document.createElement("canvas");soft.width=soft.height=64;
{const c=soft.getContext("2d"),r=c.createRadialGradient(32,32,0,32,32,32);
 r.addColorStop(0,"rgba(243,243,241,1)");r.addColorStop(.55,"rgba(243,243,241,.9)");r.addColorStop(.8,"rgba(243,243,241,.35)");r.addColorStop(1,"rgba(243,243,241,0)");
 c.fillStyle=r;c.fillRect(0,0,64,64)}

let wmK="",wmFs=200,B1=null,B2=null,B3=null,LV=[],wmT=null,W=0,H=0,dpr=1,hz=64,P=[],raf=0,last=0,t0=performance.now(),inView=!0;
let cx=0,cy=0,rx=0,ry=0,sq=.62,T={cx:0,cy:0,rx:0,ry:0},seeded=!1,small=!1,scY=scrollY,scS=scrollY,vel=0;
// --- blurred copies of the title for the scroll-out
if(wmi){wmT=wmi.querySelector(".wm-t")||wmi;const t=(wmT.textContent||"").trim();
  if(t){wmi.classList.add("wmx");B1=document.createElement("span");B1.className="wm-b b1";B1.setAttribute("aria-hidden","true");B1.textContent=t;
    B2=B1.cloneNode(!0);B2.className="wm-b b2";B3=B1.cloneNode(!0);B3.className="wm-b b3";wmi.append(B1,B2,B3);LV=[wmT,B1,B2,B3]}}

const M={x:-1e4,y:-1e4,tx:-1e4,ty:-1e4,on:!1,nx:0,ny:0};
const rnd=(a,b)=>a+Math.random()*(b-a);

function make(){
  const u=Math.random(),z=u<.5?rnd(.15,.42):u<.86?rnd(.45,.72):rnd(.8,1);   // depth: far / mid / near
  return{z,a:rnd(0,TAU),k:small?.5+Math.pow(Math.random(),.7)*.82:.32+Math.pow(Math.random(),.85)*.98,tl:rnd(-.22,.22),
    w:(Math.random()<.78?1:-1)*rnd(.025,.075)*(.5+z),wb:rnd(.25,.7),ph:rnd(0,TAU),br:rnd(.03,.08),
    r:z<.42?rnd(.8,1.4):z<.72?rnd(1.6,2.6):rnd(4.5,8.5),
    al:z<.42?rnd(.32,.55):z<.72?rnd(.55,.85):rnd(.1,.2),soft:z>=.8,
    dx:0,dy:0,ux:0,uy:0,px:0,py:0,fa:1}}
function size(){
  const r=cover.getBoundingClientRect();if(!r.width)return;
  const d=Math.min(2,devicePixelRatio||1);
  if(Math.abs(r.width-W)>.5||Math.abs(r.height-H)>.5||d!==dpr){
    W=r.width;H=r.height;dpr=d;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);g.setTransform(dpr,0,0,dpr,0,0)}
  if(nav){hz=Math.round(nav.getBoundingClientRect().height)-1;hx.style.setProperty("--hz",hz+"px")}
  wmFs=parseFloat(getComputedStyle(wm).fontSize)||200;if(B1){wmi.style.setProperty("--b1",Math.max(1.2,wmFs*.009).toFixed(1)+"px");wmi.style.setProperty("--b2",Math.max(3,wmFs*.025).toFixed(1)+"px");wmi.style.setProperty("--b3",Math.max(7,wmFs*.062).toFixed(1)+"px")}
  const was=small;small=W<810;
  measure();
  const n=small?64:96;if(was!==small)P.length=0;while(P.length<n)P.push(make());P.length=n;
}
// where the swarm lives: measured from the title (only at rest, not mid-scroll), then eased toward
function measure(){
  if(!W||(scrollY>2&&seeded))return;
  const r=cover.getBoundingClientRect(),w=wm.getBoundingClientRect();if(!w.width)return;
  T.cx=w.left-r.left+w.width/2;T.cy=w.top-r.top+w.height*.52;
  if(small){T.rx=W*.56;T.ry=Math.max(w.height*1.6,H*.27);sq=.92}
  else{T.rx=w.width*.5;T.ry=Math.max(w.height*1.15,H*.2);sq=.62}
  if(!seeded){cx=T.cx;cy=T.cy;rx=T.rx;ry=T.ry;seeded=!0}
}
function step(dt,t){
  {const e=Math.min(1,dt*2.5);cx+=(T.cx-cx)*e;cy+=(T.cy-cy)*e;rx+=(T.rx-rx)*e;ry+=(T.ry-ry)*e}
  M.x+=(M.tx-M.x)*Math.min(1,dt*14);M.y+=(M.ty-M.y)*Math.min(1,dt*14);
  const tnx=M.on?M.tx/W-.5:0,tny=M.on?M.ty/H-.5:0;M.nx+=(tnx-M.nx)*Math.min(1,dt*3);M.ny+=(tny-M.ny)*Math.min(1,dt*3);
  scS+=(scY-scS)*Math.min(1,dt*6);const v=Math.min(1,Math.abs(scY-scS)/(H*.25));vel+=(v-vel)*Math.min(1,dt*5);
  const mul=(1+vel*6)*SLOW,R=touch?110:150,R2=R*R,oy=-.12*H*Math.min(1,scS/(H*.9));   // follow the title as it rises on scroll
  for(const p of P){
    p.a+=p.w*dt*mul;
    const k=p.k*(1+p.br*Math.sin(t*p.wb*SLOW+p.ph)),ex=Math.cos(p.a)*rx*k,ey=Math.sin(p.a)*ry*k*sq;
    const bx=cx+ex*Math.cos(p.tl)-ey*Math.sin(p.tl),by=cy+oy+ex*Math.sin(p.tl)+ey*Math.cos(p.tl);
    let x=bx+p.dx,y=by+p.dy;
    if(M.on){const ax=x-M.x,ay=y-M.y,d2=ax*ax+ay*ay;if(d2<R2&&d2>.01){const d=Math.sqrt(d2),f=(1-d/R)**2*2200*(.3+p.z);p.ux+=ax/d*f*dt;p.uy+=ay/d*f*dt}}
    p.ux+=-p.dx*6*dt;p.uy+=-p.dy*6*dt;const kk=Math.exp(-dt*3);p.ux*=kk;p.uy*=kk;p.dx+=p.ux*dt;p.dy+=p.uy*dt;
    p.px=x-M.nx*34*(p.z-.4);p.py=y-M.ny*22*(p.z-.4);
    p.fa=k>1.02?Math.max(0,1-(k-1.02)/.32):1;            // fade toward the edge of the swarm
  }
  const prog=Math.max(0,Math.min(1.2,scS/H)),L=H-hz;
  // the title dissolves back into the blur it arrived from, in step with the page sliding over it.
  // Two pre-blurred copies are cross-faded (opacity + scale only: no per-frame blur work for the GPU)
  if(wmi&&wmi.classList.contains("done")&&B1){const q=Math.min(1,scS/(H*.92)),e=q*q*(3-2*q),k=e.toFixed(3);
    if(k!==wmK){wmK=k;const S=[.03,.2,.46,.86];let i=0;while(i<2&&e>S[i+1])i++;
      const t=Math.min(1,Math.max(0,(e-S[i])/(S[i+1]-S[i])));
      for(let j=0;j<4;j++){const o=j===i?1-t:j===i+1?t:0;LV[j].style.opacity=o.toFixed(3)}
      wmi.style.transform=e>.001?`scale(${(1-.07*e).toFixed(4)})`:"";wmi.style.opacity=e>.001?(1-.3*e).toFixed(3):""}}
  for(const d of dots){let f=d.start+prog*d.sp*4+t*d.drift*SLOW;f=((f%1)+1)%1;d.el.style.transform=`translate3d(0,${(f*L).toFixed(1)}px,0)`}
}
function draw(){
  g.clearRect(0,0,W,H);g.fillStyle="#f3f3f1";
  for(const p of P){
    const a=p.al*p.fa;if(a<.01)continue;g.globalAlpha=a;
    if(p.soft){const s=p.r*2.4;g.drawImage(soft,p.px-s/2,p.py-s/2,s,s)}
    else{g.beginPath();g.arc(p.px,p.py,p.r,0,TAU);g.fill()}
  }
  g.globalAlpha=1;
}
function tick(now){raf=0;const dt=Math.min(.05,last?(now-last)/1e3:.016);last=now;step(dt,(now-t0)/1e3);draw();loop()}
// animate only while the hero can be seen (sticky: stop once the page covers it)
function loop(){const on=inView&&!document.hidden&&scrollY<innerHeight*1.15;if(on&&!raf&&W)raf=requestAnimationFrame(tick);if(!on)last=0}
addEventListener("scroll",()=>{scY=scrollY;if(scY<=2)measure();if(!raf)loop()},{passive:!0});

const loc=e=>{M.tx=e.clientX;M.ty=e.clientY;if(!M.on){M.x=M.tx;M.y=M.ty}M.on=!0};
cover.addEventListener("pointermove",loc,{passive:!0});
cover.addEventListener("pointerdown",e=>{loc(e);for(const p of P){const ax=p.px-M.tx,ay=p.py-M.ty,d=Math.hypot(ax,ay)||1;if(d<300){const f=(1-d/300)*480;p.ux+=ax/d*f;p.uy+=ay/d*f}}},{passive:!0});
const off=()=>{M.on=!1;M.tx=M.ty=-1e4};
cover.addEventListener("pointerleave",off);cover.addEventListener("pointerup",e=>{e.pointerType!=="mouse"&&setTimeout(off,250)});cover.addEventListener("pointercancel",off);

let rzT;addEventListener("resize",()=>{clearTimeout(rzT);rzT=setTimeout(()=>{size();loop()},120)});
document.addEventListener("visibilitychange",loop);
window.IntersectionObserver&&new IntersectionObserver(e=>{inView=e[0].isIntersecting;loop()}).observe(cover);
size();loop();
document.fonts&&document.fonts.ready&&document.fonts.ready.then(measure);
setTimeout(measure,1200);setTimeout(measure,2600);   // the title settles after its intro; targets ease, nothing jumps
})();
