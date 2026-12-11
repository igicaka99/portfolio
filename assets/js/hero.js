/* Home hero: drafting grid — a hairline on the bottom edge of the top bar, 4 verticals hanging from it, dots drifting along them.
   The background under it is the sky (sky.js). */
(()=>{
const cover=document.querySelector(".cover.dkh"),hx=cover&&cover.querySelector(".hx");if(!hx)return;
const nav=document.querySelector(".nav");
const rm=matchMedia("(prefers-reduced-motion: reduce)").matches,SLOW=rm?.45:1;

const grid=document.createElement("div");grid.className="hgrid";grid.setAttribute("aria-hidden","true");
grid.innerHTML='<i class="hz"></i>'+[0,1,2,3].map(i=>`<span class="vl v${i}"><b></b><b></b></span>`).join("");
hx.appendChild(grid);
const dots=[...grid.querySelectorAll("b")].map((el,i)=>{
  let sp=.09+((i*55)%180)/1000;if(i%2)sp=-sp;
  return{el,start:((i*17)%80+10)/100,sp,drift:(i%2?-1:1)*(.006+((i*7)%5)/700)}});

let H=0,hz=64,raf=0,last=0,t0=performance.now(),inView=!0,scY=scrollY,scS=scrollY;
function size(){
  const r=cover.getBoundingClientRect();if(!r.width)return;H=r.height;
  if(nav){hz=Math.round(nav.getBoundingClientRect().height)-1;hx.style.setProperty("--hz",hz+"px")}
}
function step(dt,t){
  scS+=(scY-scS)*Math.min(1,dt*6);
  const prog=Math.max(0,Math.min(1.2,scS/H)),L=H-hz;
  for(const d of dots){let f=d.start+prog*d.sp*4+t*d.drift*SLOW;f=((f%1)+1)%1;d.el.style.transform=`translate3d(0,${(f*L).toFixed(1)}px,0)`}
}
function tick(now){raf=0;const dt=Math.min(.05,last?(now-last)/1e3:.016);last=now;step(dt,(now-t0)/1e3);loop()}
function loop(){const on=inView&&!document.hidden&&scrollY<innerHeight*1.15;if(on&&!raf&&H)raf=requestAnimationFrame(tick);if(!on)last=0}
addEventListener("scroll",()=>{scY=scrollY;if(!raf)loop()},{passive:!0});
let rzT;addEventListener("resize",()=>{clearTimeout(rzT);rzT=setTimeout(()=>{size();loop()},120)});
document.addEventListener("visibilitychange",loop);
window.IntersectionObserver&&new IntersectionObserver(e=>{inView=e[0].isIntersecting;loop()}).observe(cover);
size();loop();
})();
