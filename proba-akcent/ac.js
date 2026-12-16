(()=>{const r=document.documentElement;let c=(location.hash.slice(1)||"b");if(!["b","o","r"].includes(c))c="b";
/* slash of every section label */
document.querySelectorAll(".cap").forEach(e=>{const n=e.firstChild;if(n&&n.nodeType===3&&/^\s*\/\s/.test(n.data)){const s=document.createElement("span");s.className="acs";s.textContent="/";n.data=n.data.replace(/^\s*\//,"");e.insertBefore(s,n)}});
/* the full stop at the end of big headings */
document.querySelectorAll("h1,h2").forEach(h=>{const w=document.createTreeWalker(h,NodeFilter.SHOW_TEXT);let t,l=null;while(t=w.nextNode())if(t.data.trim())l=t;if(l&&/\.\s*$/.test(l.data)){const i=l.data.lastIndexOf(".");const s=document.createElement("span");s.className="acd";s.textContent=".";const rest=l.splitText(i);rest.data=rest.data.slice(1);l.parentNode.insertBefore(s,rest)}});
const sw=document.createElement("div");sw.className="acsw";sw.innerHTML=[["b","Кобалт","#2340ff"],["o","Оранж","#ff5418"],["r","Червено","#e8231c"]].map(([k,n,v])=>`<button data-c="${k}" style="--c:${v}"><i></i>${n}</button>`).join("");
document.body.appendChild(sw);
function set(k){c=k;r.dataset.ac=k;sw.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.c===k));history.replaceState(null,"","#"+k)}
sw.addEventListener("click",e=>{const b=e.target.closest("button");if(b)set(b.dataset.c)});set(c)})();
