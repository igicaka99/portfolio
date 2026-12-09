/* Home hero: fine drafting grid with drifting dots + rising spark particles (monochrome), grain via CSS */
(()=>{
const cover=document.querySelector(".cover.dkh"),hx=cover&&cover.querySelector(".hx");if(!hx)return;
const cv=hx.querySelector("canvas"),g=cv.getContext("2d");if(!g)return;
const rm=matchMedia("(prefers-reduced-motion: reduce)").matches,touch=matchMedia("(hover: none)").matches;
const SLOW=rm?.45:1;

// --- drafting grid: 1 horizontal + 5 vertical hairlines, two dots riding each line
const grid=document.createElement("div");grid.className="hgrid";grid.setAttribute("aria-hidden","true");
grid.innerHTML='<i class="hz"></i>'+[0,1,2,3,4].map(i=>`<span class="vl v${i}"><b></b><b></b></span>`).join("");
hx.insertBefore(grid,cv);
const dots=[...grid.querySelectorAll("b")].map((el,i)=>{
  let sp=.09+((i*55)%180)/1000;if(i%2)sp=-sp;          // fraction of the line per second of scroll-progress
  return{el,start:((i*17)%80+10)/100,sp,drift:(i%2?-1:1)*(.006+((i*7)%5)/700)}});

// --- spark sprite: soft white core -> transparent (drawn once, reused)
const spr=document.createElement("canvas");spr.width=spr.height=48;
{const c=spr.getContext("2d"),r=c.createRadialGradient(24,24,0,24,24,24);
 r.addColorStop(0,"rgba(255,253,248,1)");r.addColorStop(.16,"rgba(255,253,248,.9)");r.addColorStop(.4,"rgba(255,253,248,.28)");r.addColorStop(1,"rgba(255,253,248,0)");
 c.fillStyle=r;c.fillRect(0,0,48,48)}

let W=0,H=0,dpr=1,P=[],raf=0,last=0,t0=performance.now(),pulse=0,awake=!0,inView=!0;
let scY=scrollY,scS=scrollY,vel=0,prog=0;
const M={x:-1e4,y:-1e4,tx:-1e4,ty:-1e4,on:!1,nx:0,ny:0};
const rnd=(a,b)=>a+Math.random()*(b-a);

function make(p,anywhere){
  const z=Math.pow(Math.random(),1.35)*.85+.15;          // depth 0.15 (far) .. 1 (near); more far ones
  p.z=z;p.x=rnd(-.05,1.05)*W;p.y=anywhere?rnd(0,H):H+rnd(10,60);
  p.vy=rnd(14,34)*(.35+z);p.vx=rnd(-5,5)*(.35+z);
  p.sw=rnd(.5,2);p.sa=rnd(4,16)*(.4+z);p.ph=rnd(0,6.283);
  p.r=.55+z*z*2.3;p.al=(.22+z*.62)*rnd(.75,1);p.tw=rnd(.6,1.8);
  p.dx=p.dy=p.ux=p.uy=0;p.px=p.x;p.py=p.y;p.a=0;return p}
function size(){
  const r=cover.getBoundingClientRect();if(!r.width)return;
  W=r.width;H=r.height;dpr=Math.min(2,devicePixelRatio||1);
  cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);g.setTransform(dpr,0,0,dpr,0,0);
  const n=Math.round(Math.min(touch?120:260,Math.max(70,W*H/(touch?2600:5200))));
  while(P.length<n)P.push(make({},!0));P.length=n;
  for(const p of P)if(p.x>W+40||p.y>H+80)make(p,!0);
}
function step(dt,t){
  M.x+=(M.tx-M.x)*Math.min(1,dt*14);M.y+=(M.ty-M.y)*Math.min(1,dt*14);
  const tnx=M.on?M.tx/W-.5:0,tny=M.on?M.ty/H-.5:0;M.nx+=(tnx-M.nx)*Math.min(1,dt*3);M.ny+=(tny-M.ny)*Math.min(1,dt*3);
  // scroll: smoothed position + velocity -> sparks speed up and swirl when you scroll fast
  scS+=(scY-scS)*Math.min(1,dt*6);const v=Math.min(1,Math.abs(scY-scS)/(H*.25));vel+=(v-vel)*Math.min(1,dt*5);
  const mul=(1+vel*7)*SLOW,turb=1+vel*4;pulse*=Math.exp(-dt*2.4);
  const R=touch?110:150,R2=R*R;
  for(const p of P){
    p.y-=p.vy*dt*mul;p.x+=(p.vx*mul+Math.sin(t*p.sw+p.ph)*p.sa*turb)*dt;
    if(p.y<-30||p.x<-60||p.x>W+60){make(p,!1);continue}
    let x=p.x+p.dx,y=p.y+p.dy;
    if(M.on){const ax=x-M.x,ay=y-M.y,d2=ax*ax+ay*ay;if(d2<R2&&d2>.01){const d=Math.sqrt(d2),f=(1-d/R)**2*2200*(.3+p.z);p.ux+=ax/d*f*dt;p.uy+=ay/d*f*dt}}
    p.ux+=-p.dx*6*dt;p.uy+=-p.dy*6*dt;const k=Math.exp(-dt*3);p.ux*=k;p.uy*=k;p.dx+=p.ux*dt;p.dy+=p.uy*dt;
    // depth parallax with the pointer: near sparks move more
    p.px=x-M.nx*36*(p.z-.4);p.py=y-M.ny*24*(p.z-.4);
    p.a=p.al*(.72+.28*Math.sin(t*p.tw+p.ph*2));
  }
  // dots riding the grid lines
  prog=Math.max(0,Math.min(1.2,scS/H));
  for(const d of dots){let f=d.start+prog*d.sp*4+t*d.drift*SLOW;f=((f%1)+1)%1;d.el.style.transform=`translate3d(0,${(f*H).toFixed(1)}px,0)`}
}
function draw(){
  g.globalCompositeOperation="source-over";g.clearRect(0,0,W,H);g.globalCompositeOperation="lighter";
  for(const p of P){const s=p.r*7;g.globalAlpha=p.a;g.drawImage(spr,p.px-s/2,p.py-s/2,s,s)}
  g.globalAlpha=1;
}
function tick(now){
  raf=0;const dt=Math.min(.05,last?(now-last)/1e3:.016);last=now;
  const t=(now-t0)/1e3;step(dt,t);draw();loop();
}
// run only while the hero can be seen (it is sticky; once the white page covers it, stop)
function loop(){awake=inView&&!document.hidden&&scrollY<innerHeight*1.15;if(awake&&!raf&&W)raf=requestAnimationFrame(tick);if(!awake)last=0}
addEventListener("scroll",()=>{scY=scrollY;if(!raf)loop()},{passive:!0});

// pointer: repel + parallax; click / tap sends a soft shock wave
const loc=e=>{const r=cover.getBoundingClientRect();M.tx=e.clientX-r.left;M.ty=e.clientY-r.top;if(!M.on){M.x=M.tx;M.y=M.ty}M.on=!0};
cover.addEventListener("pointermove",loc,{passive:!0});
cover.addEventListener("pointerdown",e=>{loc(e);for(const p of P){const ax=p.px-M.tx,ay=p.py-M.ty,d=Math.hypot(ax,ay)||1;if(d<300){const f=(1-d/300)*480;p.ux+=ax/d*f;p.uy+=ay/d*f}}},{passive:!0});
const off=()=>{M.on=!1;M.tx=M.ty=-1e4};
cover.addEventListener("pointerleave",off);cover.addEventListener("pointerup",e=>{e.pointerType!=="mouse"&&setTimeout(off,250)});cover.addEventListener("pointercancel",off);

let rzT;addEventListener("resize",()=>{clearTimeout(rzT);rzT=setTimeout(()=>{size();loop()},120)});
document.addEventListener("visibilitychange",loop);
window.IntersectionObserver&&new IntersectionObserver(e=>{inView=e[0].isIntersecting;loop()}).observe(cover);
size();loop();
})();
