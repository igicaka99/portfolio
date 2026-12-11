/* Selected work as an arc: the page pins, and scrolling turns the project titles along an arc beside the image.
   Built from the existing .item links (they stay in the page as the no-JS list). One project per step of scroll;
   each step holds, then turns, then holds — the list glides into place and the image changes with a soft blur. */
(()=>{
const work=document.querySelector(".work#index");if(!work)return;
const items=[...work.querySelectorAll(".list a.item[data-pid]")];const N=items.length;if(N<2)return;
const H=document.documentElement,EN=H.lang==="en";
const side=work.querySelector(".side"),caps=side?[...side.querySelectorAll(":scope>.cap")]:[];
const T={idx:caps[0]?.textContent||"/ Index",h2:side?.querySelector("h2")?.textContent||"",p:side?.querySelector("p")?.textContent||"",count:caps[1]?.textContent||"",
  open:EN?"View project":"Виж проекта",hint:EN?"Scroll":"Скролни"};
const P=items.map(a=>{const im=a.querySelector("img"),n=a.querySelectorAll(".n span");
  const ar=parseFloat(a.style.getPropertyValue("--arp")||a.style.getPropertyValue("--ar"))||1.4;
  return{pid:a.dataset.pid,href:a.getAttribute("href"),num:n[0]?.textContent||"",title:n[1]?.textContent||im?.alt||"",tag:a.querySelector(".tag")?.textContent||"",
    src:im?.getAttribute("src"),srcset:im?.getAttribute("srcset")||"",alt:im?.alt||"",ar:Math.max(.62,Math.min(1.62,ar)),
    glow:(a.dataset.glow||"150,150,150").split(",").map(Number),dark:a.hasAttribute("data-dark-after")}});
const darkAt=P.findIndex(p=>p.dark);
items.forEach(a=>a.removeAttribute("data-dark-after"));

// ---------- build
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const arc=document.createElement("div");arc.className="warc";
arc.innerHTML=`<div class="arc-pin"><div class="arc-glow" aria-hidden="true"></div>
 <div class="arc-head"><span class="cap">${esc(T.idx)}</span><h2 class="d">${esc(T.h2)}</h2><span class="cap arc-cnt" aria-hidden="true"><b>01</b> / ${String(N).padStart(2,"0")}</span></div>
 <div class="arc-stage">
  <div class="arc-l"><a class="arc-frame" href="${esc(P[0].href)}" aria-label="${esc(P[0].title)}">${P.map((p,i)=>`<img class="arc-im" src="${esc(p.src)}" srcset="${esc(p.srcset)}" sizes="(max-width:809px) calc(100vw - 40px), 44vw" alt="" decoding="async" ${i<3?"":'loading="lazy"'} draggable="false">`).join("")}</a></div>
  <i class="arc-link" aria-hidden="true"><b></b></i>
  <div class="arc-r"><nav class="arc-list" aria-label="${esc(T.h2)}">${P.map((p,i)=>`<a class="arc-t" href="${esc(p.href)}" data-i="${i}"><span class="arc-n cap">${esc(p.num)}</span><span class="arc-w d"><span class="arc-b">${esc(p.title)}</span><span class="arc-f" aria-hidden="true">${esc(p.title)}</span></span><span class="arc-s cap">${esc(p.tag)}</span></a>`).join("")}</nav></div>
 </div>
 <div class="arc-foot"><p>${esc(T.p)}</p><div class="arc-bar" aria-hidden="true">${P.map(()=>"<i></i>").join("")}<b></b></div><a class="pill cap ink arc-go" href="${esc(P[0].href)}">${T.open} ↗</a></div>
</div><i class="arc-mk" aria-hidden="true"></i>`;
work.classList.add("arc-on");work.appendChild(arc);
const $=s=>arc.querySelector(s),$$=s=>[...arc.querySelectorAll(s)];
const pin=$(".arc-pin"),frame=$(".arc-frame"),imgs=$$(".arc-im"),rows=$$(".arc-t"),fills=rows.map(r=>r.querySelector(".arc-f")),subs=rows.map(r=>r.querySelector(".arc-s")),
  cnt=$(".arc-cnt b"),go=$(".arc-go"),bar=$(".arc-bar b"),ticks=$$(".arc-bar i"),glow=$(".arc-glow"),lcol=$(".arc-l"),rcol=$(".arc-r"),mk=$(".arc-mk");
if(darkAt>=0)mk.setAttribute("data-dark-after","");

// ---------- geometry
let vh=innerHeight,vw=innerWidth,small=vw<810,STEP=0,top0=0,FS=40,R=600,A=.2,fw=0,fh=0,maxW=0,maxH=0,S=[],SP=[],GAP=28;
const absTop=e=>{let y=0;for(;e;e=e.offsetParent)y+=e.offsetTop;return y};
function layout(){
  vh=innerHeight;vw=innerWidth;small=vw<810;
  STEP=Math.round(vh*(small?.6:.74));
  arc.style.height=(vh+(N-1)*STEP+Math.round(vh*.22))+"px";
  top0=absTop(arc);
  FS=parseFloat(getComputedStyle(rows[0]).fontSize)||40;
  const lr=lcol.getBoundingClientRect(),lc=getComputedStyle(lcol);maxW=lr.width-parseFloat(lc.paddingLeft)-parseFloat(lc.paddingRight);maxH=lr.height-parseFloat(lc.paddingTop)-parseFloat(lc.paddingBottom);
  if(small){
    GAP=Math.round(FS*.9);R=Math.max(320,vw*1.05);
    S=rows.map(r=>r.querySelector(".arc-w").offsetWidth);SP=[0];for(let i=1;i<N;i++)SP[i]=SP[i-1]+S[i-1]/2+GAP+S[i]/2;
  }else{A=.2;R=FS*2.35/A}
  if(darkAt>=0)mk.style.top=Math.round((darkAt-.3)*STEP+vh*.55)+"px";
  fw=fh=0;
}
const cl=(v,a,b)=>v<a?a:v>b?b:v,ss=(a,b,x)=>{const t=cl((x-a)/(b-a),0,1);return t*t*(3-2*t)};
function target(){const s=cl((scrollY-top0)/STEP,0,N-1),i=Math.min(N-2,Math.floor(s));return i+ss(.26,.74,s-i)}
const sAt=pos=>{const i=Math.min(N-2,Math.floor(pos)),f=pos-i;return SP[i]+(SP[i+1]-SP[i])*f};

// ---------- render
let pos=-1,shown=-1;
function render(p){
  const i0=Math.min(N-2,Math.floor(p)),f=p-i0;
  // frame takes the shape of the image it shows
  const ar=P[i0].ar+(P[i0+1].ar-P[i0].ar)*f;
  let w=Math.min(maxW,maxH*ar),h=w/ar;if(h>maxH){h=maxH;w=h*ar}
  if(Math.abs(w-fw)>.4||Math.abs(h-fh)>.4){fw=w;fh=h;frame.style.width=w.toFixed(1)+"px";frame.style.height=h.toFixed(1)+"px"}
  for(let k=0;k<N;k++){
    const a=Math.abs(k-p),im=imgs[k];
    if(a>=1){if(im._v!==0){im._v=0;im.style.visibility="hidden";im.style.opacity=0}continue}
    const o=1-ss(0,1,a),b=Math.sin(Math.PI*a)*16;
    im._v=1;im.style.visibility="visible";im.style.opacity=o.toFixed(3);
    im.style.filter=b>.3?`blur(${b.toFixed(1)}px)`:"none";im.style.transform=`scale(${(1+.06*a).toFixed(4)})`;
  }
  const g=P[i0].glow.map((c,j)=>Math.round(c+(P[i0+1].glow[j]-c)*f));glow.style.setProperty("--g",g.join(","));
  const s0=small?sAt(p):0;
  for(let k=0;k<N;k++){
    const d=k-p,a=Math.abs(d),r=rows[k];let x,y,th,o,sc;
    if(small){const u=SP[k]-s0;th=u/R;x=R*Math.sin(th);y=R*(1-Math.cos(th));o=Math.pow(cl(1-Math.abs(u)/(vw*.66),0,1),1.3);sc=1-.08*cl(Math.abs(u)/vw,0,1)}
    else{th=d*A;x=R*(Math.cos(th)-1);y=R*Math.sin(th);o=(1-.3*a)*ss(3.15,2.2,a);sc=1-.1*cl(a/3,0,1)}
    if(o<.008){if(r._v!==0){r._v=0;r.style.visibility="hidden"}continue}
    if(r._v!==1){r._v=1;r.style.visibility="visible"}
    r.style.opacity=o.toFixed(3);
    r.style.transform=`translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) rotate(${th.toFixed(4)}rad) scale(${sc.toFixed(4)})`;
    const fl=cl(1-a*1.5,0,1),X=-24+fl*124;fills[k].style.webkitMaskImage=fills[k].style.maskImage=`linear-gradient(90deg,#000 ${X.toFixed(1)}%,transparent ${(X+24).toFixed(1)}%)`;
    subs[k].style.opacity=cl(1-a*2.4,0,1).toFixed(3);
  }
  bar.style.transform=`translateX(${(p*100).toFixed(2)}%)`;
  const act=Math.round(p);
  if(act!==shown){shown=act;const q=P[act];cnt.textContent=q.num||String(act+1).padStart(2,"0");frame.href=go.href=q.href;frame.setAttribute("aria-label",q.title);
    rows.forEach((r,k)=>r.classList.toggle("on",k===act));ticks.forEach((t,k)=>t.classList.toggle("on",k<=act))}
}

// ---------- loop: glide toward the scroll position, only while the stage can be seen
let raf=0,last=0,inView=!1;
function tick(now){raf=0;const dt=Math.min(.05,last?(now-last)/1e3:.016);last=now;const t=target();
  if(pos<0)pos=t;else pos+=(t-pos)*(1-Math.exp(-dt/.15));
  if(Math.abs(t-pos)<.0005)pos=t;
  render(pos);if(inView&&(Math.abs(t-pos)>0||!idle))raf=requestAnimationFrame(tick);else last=0}
let idle=!0,it=0;
const kick=()=>{idle=!1;clearTimeout(it);it=setTimeout(()=>idle=!0,200);if(!raf&&inView)raf=requestAnimationFrame(tick)};
addEventListener("scroll",kick,{passive:!0});
new IntersectionObserver(e=>{inView=e[0].isIntersecting;if(inView)kick()},{rootMargin:"20% 0px"}).observe(arc);
let rw=vw,rz;addEventListener("resize",()=>{clearTimeout(rz);rz=setTimeout(()=>{if(innerWidth===rw&&Math.abs(innerHeight-vh)<120&&small)return;rw=innerWidth;layout();render(pos<0?target():pos);kick()},120)});
addEventListener("load",()=>{layout();kick()});document.fonts?.ready.then(()=>{layout();kick()});

// ---------- go to a project
const yOf=k=>top0+k*STEP+1;
const goTo=k=>{const y=yOf(k);window.__lenis?__lenis.scrollTo(y,{duration:1.2,easing:t=>1-Math.pow(1-t,4)}):scrollTo({top:y,behavior:"smooth"})};
rows.forEach((r,k)=>{r.addEventListener("click",e=>{if(Math.abs(k-pos)>.45){e.preventDefault();goTo(k)}});
  r.addEventListener("focus",()=>{if(Math.abs(k-pos)>.45&&!r.matches(":hover"))goTo(k)})});
window.__arcY=pid=>{const k=P.findIndex(p=>p.pid===pid);return k<0?null:yOf(k)};
layout();render(target());
})();
