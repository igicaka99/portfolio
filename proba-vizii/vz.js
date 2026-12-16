(()=>{const cover=document.querySelector(".cover.dkh");if(!cover)return;document.documentElement.classList.add("vz");if(location.hash==="#b")document.documentElement.classList.add("vzb");
const P={"kaylaka-gardens":"kaylaka-hero","va-bene":"vabene-cards","bloocare":"bloocare-hero"};
const box=document.createElement("div");box.className="vz-hero";box.setAttribute("aria-hidden","true");
const pv=document.createElement("div");pv.className="pv";box.appendChild(pv);
const figs={};for(const k in P){const f=document.createElement("figure");f.innerHTML=`<img src="../assets/img/${P[k]}-1600.webp" srcset="../assets/img/${P[k]}-1000.webp 1000w, ../assets/img/${P[k]}-1600.webp 1600w, ../assets/img/${P[k]}.webp 2400w" sizes="100vw" alt="" decoding="async">`;pv.appendChild(f);figs[k]=f}
cover.insertBefore(box,cover.firstChild);
const roll=cover.querySelector(".roll");
function sync(){const a=roll&&roll.querySelector("a.on")||roll&&roll.querySelector("a");if(!a)return;const k=(a.getAttribute("href").match(/work\/([^/]+)/)||[])[1];for(const n in figs){const on=n===k;if(on&&!figs[n].classList.contains("on")){figs[n].classList.add("on")}else if(!on)figs[n].classList.remove("on")}}
roll&&new MutationObserver(sync).observe(roll,{subtree:!0,attributes:!0,attributeFilter:["class"]});sync();
let mx=0,my=0,sx=0,sy=0,raf=0;addEventListener("pointermove",e=>{if(e.pointerType!=="mouse")return;mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5;if(!raf)raf=requestAnimationFrame(t)},{passive:!0});
function t(){raf=0;sx+=(mx-sx)*.08;sy+=(my-sy)*.08;pv.style.transform=`translate3d(${(sx*-22).toFixed(2)}px,${(sy*-14).toFixed(2)}px,0)`;if(Math.abs(mx-sx)+Math.abs(my-sy)>.001)raf=requestAnimationFrame(t)}
/* full-bleed break after the statement */
const st=document.querySelector("section.statement");
if(st){const b=document.createElement("section");b.className="vz-break";b.setAttribute("data-tint","");
b.innerHTML=`<div class="img"><img src="../assets/img/leader-book-1600.webp" srcset="../assets/img/leader-book-1000.webp 1000w, ../assets/img/leader-book-1600.webp 1600w, ../assets/img/leader-book.webp 2400w" sizes="100vw" alt="" loading="lazy" decoding="async"></div><a class="lbl" href="../bg/work/leader-consulting/index.html" style="color:inherit;text-decoration:none"><p class="d">Leader Consulting</p><span class="cap">Брандинг · Книга · Печат</span></a>`;
const host=st.closest(".stack")||st.parentNode;(st.closest(".stack")?host.parentNode.insertBefore(b,host.nextSibling):st.after(b));
const im=b.querySelector(".img");const f=()=>{const r=b.getBoundingClientRect(),h=innerHeight,p=Math.max(-1,Math.min(1,(r.top+r.height/2-h/2)/(h)));im.style.transform=`translate3d(0,${(p*8).toFixed(2)}%,0) scale(${(1.16-.1*(1-Math.abs(p))).toFixed(3)})`};addEventListener("scroll",f,{passive:!0});f()}
})();
