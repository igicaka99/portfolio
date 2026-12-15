(()=>{
const cover=document.querySelector(".cover.dkh");if(!cover)return;
const hb=document.createElement("div");hb.className="hb";hb.setAttribute("aria-hidden","true");
cover.insertBefore(hb,cover.firstChild.nextSibling);
const root=document.documentElement,fine=matchMedia("(pointer:fine)").matches,rm=matchMedia("(prefers-reduced-motion: reduce)").matches;
const L=[["bloocare-hero"],["ss-jazz",1],["vabene-cards"],["kaylaka-hero"],["ss-elitsa",1],["cal-hero"],["leader-book"],["ss-padel"],["butcher-hero"],["bloocare-tins"],["azzaro-box",1],["vabene-front",1],["dp-spreads",1],["leader-foil"]];

/* A — ring */
const ring=document.createElement("div");ring.className="hb-ring";
const cards=L.map(([f,p])=>{const c=document.createElement("div");c.className="hb-card"+(p?" p":"");c.innerHTML=`<img src="img/${f}.webp" alt="" decoding="async">`;ring.appendChild(c);return c});
const veil=document.createElement("div");veil.className="hb-veil";

/* B — studio */
const st=document.createElement("div");st.className="hb-st";
const src=innerWidth<810?"../assets/img/hero-studio-1000.webp":"../assets/img/hero-studio-1600.webp";
st.innerHTML=`<img class="lo" src="${src}" alt=""><img class="hi" src="${src}" alt=""><div class="warm"></div>`;
const shade=document.createElement("div");shade.className="hb-shade";

let mode=location.hash==="#b"?"b":"a";
function setMode(m){mode=m;hb.replaceChildren(...(m==="a"?[ring,veil]:[st,shade]));root.classList.toggle("hb-a",m==="a");root.classList.toggle("hb-b",m==="b");
  hb.classList.remove("hb-on");requestAnimationFrame(()=>requestAnimationFrame(()=>hb.classList.add("hb-on")));
  sw.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.m===m));history.replaceState(null,"","#"+m);t0=performance.now()}
const sw=document.createElement("div");sw.className="hbsw";sw.innerHTML='<button data-m="a">Работи</button><button data-m="b">Студио</button>';
document.body.appendChild(sw);sw.addEventListener("click",e=>{const b=e.target.closest("button");if(b)setMode(b.dataset.m)});

let W=0,H=0,mx=.5,my=.5,sx=.5,sy=.5,has=!1,ang=0,spin=0,t0=performance.now(),last=0,raf=0,inView=!0,scY=scrollY,scS=scrollY;
function size(){const r=cover.getBoundingClientRect();W=r.width;H=r.height}
addEventListener("pointermove",e=>{if(e.pointerType!=="mouse")return;mx=e.clientX/W;my=e.clientY/H;has=!0},{passive:!0});
addEventListener("scroll",()=>{scY=scrollY;loop()},{passive:!0});

function stepA(dt,t){
  const mob=W<810,N=cards.length,intro=Math.min(1,t/1.8),ei=1-Math.pow(1-intro,3);
  const ds=(scY-scS);scS+=ds*Math.min(1,dt*8);
  const want=(rm?.02:.07)+(has?(sx-.5)*.9:0);spin+=(want-spin)*Math.min(1,dt*2.5);
  ang+=spin*dt+ds*.0009;
  const Rx=(mob?.66:.47)*W*(.55+.45*ei),Ry=(mob?.3:.3+(has?(sy-.5)*.16:0))*H*(.55+.45*ei),cx=W/2+(has?(sx-.5)*-24:0),cy=H*(mob?.5:.46);
  for(let i=0;i<N;i++){const a=ang+i*Math.PI*2/N,d=Math.cos(a),k=(d+1)/2;
    const x=cx+Rx*Math.sin(a),y=cy+Ry*d,s=.58+.42*k;
    const c=cards[i];c.style.transform=`translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${s.toFixed(3)})`;
    c.style.zIndex=Math.round(k*100);c.style.setProperty("--fog",(.72-.62*k).toFixed(3))}
}
function stepB(dt,t){
  let lx,ly;
  if(has){lx=sx;ly=sy}else{lx=.58+.2*Math.sin(t*.23);ly=.42+.16*Math.sin(t*.31+1)}
  hb.style.setProperty("--lx",(lx*100).toFixed(2)+"%");hb.style.setProperty("--ly",(ly*100).toFixed(2)+"%");
  st.style.transform=`translate3d(${((lx-.5)*-22).toFixed(1)}px,${((ly-.5)*-14).toFixed(1)}px,0) scale(1.02)`;
}
function tick(now){raf=0;const dt=Math.min(.05,last?(now-last)/1e3:.016);last=now;
  const k=Math.min(1,dt*(mode==="b"?5:3.5));sx+=(mx-sx)*k;sy+=(my-sy)*k;
  (mode==="a"?stepA:stepB)(dt,(now-t0)/1e3);loop()}
function loop(){const on=inView&&!document.hidden&&scrollY<H*1.1;if(on&&!raf)raf=requestAnimationFrame(tick);if(!on)last=0}
let rz;addEventListener("resize",()=>{clearTimeout(rz);rz=setTimeout(()=>{size();loop()},120)});
document.addEventListener("visibilitychange",loop);
window.IntersectionObserver&&new IntersectionObserver(e=>{inView=e[0].isIntersecting;loop()}).observe(cover);
size();setMode(mode);loop();
})();
