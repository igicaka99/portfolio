/* Home hero: particles orbiting the wordmark, soft colour fields, periodic title roll */
(()=>{
const cover=document.querySelector(".cover"),hx=cover&&cover.querySelector(".hx");if(!hx)return;
const cv=hx.querySelector("canvas"),g=cv.getContext("2d"),wm=cover.querySelector(".wordmark h1"),wt=cover.querySelector(".wm-t");
const rm=matchMedia("(prefers-reduced-motion: reduce)").matches,touch=matchMedia("(hover: none)").matches,TAU=Math.PI*2;
// dots only, in three depths: far = tiny and slow, near = bigger, softer and quicker -> a sense of space
let W=0,H=0,dpr=1,P=[],cx=0,cy=0,rx=0,ry=0,vis=!0,raf=0,last=0,t0=performance.now(),pulse=0;
const M={x:-1e4,y:-1e4,tx:-1e4,ty:-1e4,on:!1};
const rnd=(a,b)=>a+Math.random()*(b-a);
function seed(n){
  P=[];
  for(let i=0;i<n;i++){
    const u=Math.random(),z=u<.55?rnd(.15,.4):u<.88?rnd(.45,.7):rnd(.78,1); // depth
    const orb=Math.random()<.6;
    P.push({
      z,orb,a:rnd(0,TAU),k:Math.pow(Math.random(),.6)*1.25+.7,
      w:(Math.random()<.8?1:-1)*rnd(.02,.06)*(.5+z),tl:rnd(-.2,.2),
      fx:rnd(0,W),fy:rnd(0,H),vx:rnd(-6,6)*(.4+z),vy:rnd(-4,4)*(.4+z),
      r:z<.42?rnd(.7,1.3):z<.72?rnd(1.6,2.8):rnd(4,8.5),
      al:z<.42?rnd(.3,.55):z<.72?rnd(.5,.8):rnd(.14,.26),
      soft:z>.75,ph:rnd(0,TAU),wb:rnd(.3,.8),
      dx:0,dy:0,ux:0,uy:0,px:0,py:0
    });
  }
  P.sort((a,b)=>a.z-b.z);
}

function size(){
  const r=cover.getBoundingClientRect();if(!r.width)return;
  W=r.width;H=r.height;dpr=Math.min(2,devicePixelRatio||1);
  cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);g.setTransform(dpr,0,0,dpr,0,0);
  const w=wm.getBoundingClientRect();
  cx=w.left-r.left+w.width/2;cy=w.top-r.top+w.height*.52;rx=w.width*.56;ry=Math.max(w.height*.95,H*.2);
  const n=Math.round(Math.max(34,Math.min(touch?48:80,W*H/(touch?7000:15000))));
  if(Math.abs(P.length-n)>8||!P.length)seed(n);
}
function step(dt,t){
  M.x+=(M.tx-M.x)*Math.min(1,dt*14);M.y+=(M.ty-M.y)*Math.min(1,dt*14);
  pulse*=Math.exp(-dt*2.2);
  const R=touch?120:150,R2=R*R;
  for(const p of P){
    let bx,by;
    if(p.orb){
      p.a+=p.w*dt;
      const wob=1+.06*Math.sin(t*p.wb+p.ph),ex=Math.cos(p.a)*rx*p.k*wob,ey=Math.sin(p.a)*ry*p.k*.62*wob;
      bx=cx+ex*Math.cos(p.tl)-ey*Math.sin(p.tl);by=cy+ex*Math.sin(p.tl)+ey*Math.cos(p.tl);
    }else{
      p.fx+=p.vx*dt;p.fy+=(p.vy+Math.sin(t*.6+p.ph)*4)*dt;
      if(p.fx<-20)p.fx=W+20;if(p.fx>W+20)p.fx=-20;if(p.fy<-20)p.fy=H+20;if(p.fy>H+20)p.fy=-20;
      bx=p.fx;by=p.fy;
    }
    // pointer: push away, spring back
    let x=bx+p.dx,y=by+p.dy;
    if(M.on){const ddx=x-M.x,ddy=y-M.y,d2=ddx*ddx+ddy*ddy;if(d2<R2&&d2>.01){const d=Math.sqrt(d2),f=(1-d/R)**2*2600*(.35+p.z);p.ux+=ddx/d*f*dt;p.uy+=ddy/d*f*dt}}
    if(pulse>.01){const ddx=x-cx,ddy=y-cy,d=Math.hypot(ddx,ddy)||1;p.ux+=ddx/d*pulse*140*dt;p.uy+=ddy/d*pulse*140*dt}
    p.ux+=-p.dx*7*dt;p.uy+=-p.dy*7*dt;const k=Math.exp(-dt*3.2);p.ux*=k;p.uy*=k;
    p.dx+=p.ux*dt;p.dy+=p.uy*dt;
    const pz=(p.z-.5)*2;p.px=bx+p.dx-(M.on?(M.x-W/2)*.025*pz:0);p.py=by+p.dy-(M.on?(M.y-H/2)*.025*pz:0);
  }
}
function draw(){
  g.clearRect(0,0,W,H);
  for(const p of P){
    if(p.soft){
      const gr=g.createRadialGradient(p.px,p.py,0,p.px,p.py,p.r*1.6);
      gr.addColorStop(0,`rgba(243,243,241,${p.al})`);gr.addColorStop(.55,`rgba(243,243,241,${p.al*.75})`);gr.addColorStop(1,"rgba(243,243,241,0)");
      g.fillStyle=gr;g.beginPath();g.arc(p.px,p.py,p.r*1.6,0,TAU);g.fill();
    }else{g.fillStyle=`rgba(243,243,241,${p.al})`;g.beginPath();g.arc(p.px,p.py,p.r,0,TAU);g.fill()}
  }
}
function tick(now){
  raf=0;const dt=Math.min(.05,last?(now-last)/1e3:.016);last=now;
  step(dt,(now-t0)/1e3);draw();
  if(vis&&!document.hidden)raf=requestAnimationFrame(tick);
}
const go=()=>{if(!raf&&!rm){last=0;raf=requestAnimationFrame(tick)}};
// pointer (mouse anywhere over the hero; touch moves without blocking the scroll)
const loc=e=>{const r=cover.getBoundingClientRect();M.tx=e.clientX-r.left;M.ty=e.clientY-r.top;if(!M.on){M.x=M.tx;M.y=M.ty}M.on=!0;
  hx.style.setProperty("--mx",((e.clientX-r.left)/r.width-.5).toFixed(3));hx.style.setProperty("--my",((e.clientY-r.top)/r.height-.5).toFixed(3))};
cover.addEventListener("pointermove",loc,{passive:!0});
cover.addEventListener("pointerdown",e=>{loc(e);
  // tap / click: a soft shock wave from that point
  for(const p of P){const dx=p.px-M.tx,dy=p.py-M.ty,d=Math.hypot(dx,dy)||1;if(d<320){const f=(1-d/320)*520;p.ux+=dx/d*f;p.uy+=dy/d*f}}},{passive:!0});
const off=()=>{M.on=!1;M.tx=M.ty=-1e4};
cover.addEventListener("pointerleave",off);cover.addEventListener("pointerup",e=>{e.pointerType!=="mouse"&&setTimeout(off,250)});cover.addEventListener("pointercancel",off);
addEventListener("resize",()=>{size();rm&&draw()});
document.addEventListener("visibilitychange",()=>{document.hidden||go()});
const start=()=>{size();rm?draw():go()};
document.fonts&&document.fonts.ready?document.fonts.ready.then(start):start();
window.IntersectionObserver&&new IntersectionObserver(e=>{vis=e[0].isIntersecting;vis&&go()}).observe(cover);
setTimeout(size,2800); // wordmark finishes its intro scale; re-measure the orbit
})();
