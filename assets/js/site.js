// Some mobile browsers paint page content behind their floating controls.
// Size that dark area independently of the visible text and bottom links.
(() => {
  const cover = document.querySelector('.home-page .stack > .cover.dkh');
  const paper = cover?.nextElementSibling;
  if (!paper?.classList.contains('statement')) return;
  const floatingBar = CSS.supports('-webkit-touch-callout','none');
  const phone = matchMedia('(max-width:809px), (hover:none) and (pointer:coarse) and (max-height:520px)');
  const viewport = window.visualViewport;
  let width, frame, pending = false;
  function fit() {
    frame = 0;
    if (!phone.matches) {
      if (width != null) {
        for (const prop of ['--cover-size','--cover-pad','--cover-extra']) cover.style.removeProperty(prop);
        paper.style.removeProperty('--paper-overlap');
        paper.style.removeProperty('--paper-travel');
        width = undefined;
      }
      return;
    }
    // Freeze the layout during a swipe. Refit on rotation or on return to the top.
    if (width === innerWidth && (scrollY > 0 || (viewport && viewport.scale > 1.01))) {
      pending = true;
      return;
    }
    pending = false;
    width = innerWidth;
    cover.style.removeProperty('--cover-size');
    cover.style.removeProperty('--cover-pad');
    cover.style.setProperty('--cover-extra','0px');
    const size = cover.offsetHeight;
    const pad = getComputedStyle(cover).paddingBottom;
    const visible = Math.ceil(Math.max(innerHeight, document.documentElement.clientHeight,
      viewport ? viewport.height + Math.max(0,viewport.offsetTop) : 0));
    // Some devices report portrait screen dimensions even in landscape.
    // Avoid stretching the cover to a desktop or split-screen display.
    const matchesWidth = value => Math.abs(value - width) <= 2;
    const display = matchesWidth(screen.width) ? screen.height :
      matchesWidth(screen.height) ? screen.width : 0;
    const edge = Math.max(visible, display <= visible + 200 ? display : 0) + 2;
    cover.style.setProperty('--cover-size',size+'px');
    cover.style.setProperty('--cover-pad',pad);
    const extra = Math.max(0,edge-size);
    cover.style.setProperty('--cover-extra',extra+'px');
    // Safari can paint below visualViewport, behind its floating controls.
    // Place the physical edge of the paper there, never a mask over it.
    const bottom = viewport && viewport.scale === 1 ? Math.ceil(viewport.height + Math.max(0,viewport.offsetTop)) : visible;
    const start = floatingBar ? edge : Math.max(visible, bottom) + 1;
    paper.style.setProperty('--paper-overlap',Math.max(0,size+extra-start)+'px');
    paper.style.setProperty('--paper-travel',Math.max(0,start-bottom-1)+'px');
  }
  function queue() {
    if (!frame) frame = requestAnimationFrame(fit);
  }
  fit();
  window.addEventListener('pageshow',event=>{
    if (!event.persisted) return;
    cancelAnimationFrame(frame);
    frame = 0;
    width = undefined;
    fit();
  });
  for (const event of ['resize','load']) window.addEventListener(event,queue,{passive:true});
  viewport?.addEventListener('resize',queue,{passive:true});
  window.addEventListener('scroll',() => {
    if (pending && scrollY <= 0) queue();
  },{passive:true});
})();

// On phones the artwork reads as a single gallery. Move existing nodes so
// keyboard order, captions and the flipbook stay in sync after rotation.
(() => {
  const page = document.querySelector('.project.case > .wrap');
  if (!page) return;
  const notes = page.querySelector('.case-info');
  const credit = page.querySelector('.credit');
  if (!notes || !credit) return;
  const phone = matchMedia('(max-width:809px), (hover:none) and (pointer:coarse) and (max-height:520px)');
  // Project images stay inline on phones. Logo tiles open the viewer at every size.
  const art = [...page.querySelectorAll('[data-lb]:not([data-lbg="logo"])')].map(node => ({
    node, controls: ['role','tabindex','aria-haspopup','aria-label']
      .filter(name => node.hasAttribute(name)).map(name => [name,node.getAttribute(name)])
  }));
  const action = notes.querySelector('.flip-open');
  const spreads = page.querySelector(':scope > .row');
  const invitation = page.querySelector('.va-print .invitation');
  const stationery = invitation && page.querySelector('.p-visual .col.stack');
  const logo = stationery?.querySelector('.va-logo');
  const logoLabel = logo?.nextElementSibling;
  // Two deliverables in one case: each text sits under its own artwork.
  const pair = page.parentNode.matches('[data-case="leader-consulting"],[data-case="dp-dreams"]');
  // Elsewhere every caption stays right under its own picture.
  const moves = pair || page.parentNode.matches('[data-case="butcher-shop-pleven"]');
  const details = [...page.querySelectorAll((moves ? '.capt, ' : '') + '.split > .copy, .book > .txt, .panel-note')];
  const below = pair || page.parentNode.matches('[data-case="april-uprising-1876"]');
  const second = document.createElement('div');
  second.className = 'case-info unit';
  const slots = [notes, action, ...details].filter(Boolean).map(node => {
    const marker = document.createComment('desktop');
    node.before(marker);
    return {node, marker};
  });
  const arrange = () => {
    if (phone.matches) {
      document.querySelector('.lb.on:not(.logo) .x')?.click();
      for (const {node,controls} of art)
        for (const [name] of controls) node.removeAttribute(name);
      if (action && !below) (spreads || page.querySelector('.p-intro')).append(action);
      // A second view of the same original, only on the single-column layout.
      if (invitation && !invitation.firstChild) {
        if (logo && logoLabel) stationery.prepend(logo,logoLabel);
        const image = page.querySelector('.va-menu img').cloneNode(false);
        image.alt = invitation.dataset.alt;
        invitation.append(image);
      }
      if (pair) {
        notes.classList.add('unit');
        notes.querySelector('.intro').before(details[0]);
        spreads.after(notes);
        second.append(...details.slice(1));
        credit.before(second);
      } else {
        notes.append(...details);
        credit.before(notes);
      }
      if (action && below) notes.after(action);
      page.classList.add('gallery-first','arranged');
    } else if (page.classList.contains('gallery-first')) {
      for (const {node,controls} of art)
        for (const [name,value] of controls) node.setAttribute(name,value);
      for (const {marker, node} of slots) marker.after(node);
      invitation?.replaceChildren();
      if (logo && logoLabel) stationery.append(logo,logoLabel);
      second.remove();
      notes.classList.remove('unit');
      page.classList.remove('gallery-first','arranged');
    }
  };
  arrange();
  phone.addEventListener('change', arrange);
})();

// Wide landscape phones keep the small lift. At 809px and below the
// glide controller owns the same properties, including the image zoom.
(() => {
  const page = document.querySelector('.project.case');
  if (!page || !window.IntersectionObserver || !Element.prototype.animate) return;
  const motion = matchMedia('(min-width:810px) and (prefers-reduced-motion:no-preference)');
  const active = new Set();
  // During flings leave images in their final state. No layout reads or
  // extra animation frames are needed to sample the native scroll.
  let lastY = scrollY, lastTime = performance.now(), skipUntil = 0;
  function sample() {
    const now = performance.now();
    const y = scrollY;
    if (Math.abs(y - lastY) > 1.65 * Math.min(60, Math.max(8, now - lastTime))) {
      skipUntil = now + 110;
      for (const anim of active) anim.finish();
    }
    lastTime = now;
    lastY = y;
  }
  const observer = new IntersectionObserver(entries => {
    for (const {target,isIntersecting,boundingClientRect:box} of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      if (!motion.matches || performance.now() < skipUntil || !target.closest('.gallery-first') ||
          box.top < innerHeight * .67 || window.visualViewport?.scale > 1) continue;
      const anim = target.animate([
        {opacity:.72,translate:'0 7px'},
        {opacity:1,translate:'0 0'}
      ],{duration:320,easing:'cubic-bezier(.2,.72,.24,1)'});
      active.add(anim);
      anim.onfinish = anim.oncancel = () => active.delete(anim);
    }
  });
  const watch = () => {
    observer.disconnect();
    removeEventListener('scroll',sample);
    for (const anim of active) anim.cancel();
    if (!motion.matches || !page.querySelector('.gallery-first')) return;
    lastY = scrollY;
    addEventListener('scroll',sample,{passive:true});
    for (const el of page.querySelectorAll('.fig:not(.va-print), .va-menu, .invitation, .tile, .book'))
      if (!el.closest('.panel.social')) observer.observe(el);
  };
  watch();
  motion.addEventListener('change',watch);
  new MutationObserver(watch).observe(page.querySelector(':scope > .wrap'),{attributes:true,attributeFilter:['class']});
})();

// Set the archive layout before reading anchor positions or restoring scroll.
(() => {
  const section = document.querySelector('.catalogue');
  if (section) {
    // Keep offscreen rows out of the browser's lazy-load window until the
    // visitor approaches the archive. The media box reserves its own height.
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.remove('waiting');
          observer.unobserve(entry.target);
        }
      }, { rootMargin: '720px 0px' });
      for (const media of section.querySelectorAll('.media')) {
        media.classList.add('waiting');
        observer.observe(media);
      }
    }
    // Keep the DOM, tab order and project navigation in the same sequence.
    const list = section.querySelector('.list');
    const cards = [...list.querySelectorAll('.item')];
    const wide = matchMedia('(min-width:1024px)');
    // A column's height is width × sum of aspect heights, plus the
    // fixed caption and gap for each card. Solve for equal bottom edges.
    const sums = [0,0];
    cards.forEach((card,i) => {
      const img = card.querySelector('.media img');
      sums[i%2] += Number(img.getAttribute('height')) / Number(img.getAttribute('width'));
    });
    const total = sums[0]+sums[1];
    list.style.setProperty('--share',sums[1]/total);
    list.style.setProperty('--extra',(cards.length%2)/total);
    function arrange() {
      if (!wide.matches || section.classList.contains('compact')) {
        list.classList.remove('paired');
        return;
      }
      const gap = parseFloat(getComputedStyle(list).rowGap);
      const heights = cards.map(card => parseFloat(getComputedStyle(card).height) || card.offsetHeight);
      const y = [0,0];
      cards.forEach((card, i) => {
        const col = i % 2;
        const shift = y[col].toFixed(2)+'px';
        if (card.style.getPropertyValue('--shift') !== shift) card.style.setProperty('--shift',shift);
        y[col] += heights[i]+gap;
      });
      list.classList.add('paired');
    }
    wide.addEventListener('change', arrange);
    if ('ResizeObserver' in window) {
      // Pair the columns after the current resize delivery. A new column
      // width may itself resize a card when crossing the desktop breakpoint.
      let pending = 0;
      const resize = new ResizeObserver(() => {
        if (!pending && wide.matches) pending = requestAnimationFrame(() => {
          pending = 0;
          arrange();
        });
      });
      cards.forEach(card => resize.observe(card));
    } else window.addEventListener('resize', arrange);
    arrange();
    const buttons = section.querySelectorAll('[data-layout]');
    const setView = mode => {
      section.classList.toggle('compact', mode === 'list');
      arrange();
      for (const button of buttons) button.setAttribute('aria-pressed', String(mode === button.dataset.layout));
    };
    try { if (sessionStorage.getItem('ip-layout') === 'list') setView('list'); } catch {}
    for (const button of buttons) button.addEventListener('click', () => {
      const mode = button.dataset.layout;
      setView(mode);
      try { sessionStorage.setItem('ip-layout', mode); } catch {}
    });
  }
})();

// Keyboard navigation stays inside the contact panel while it is open.
document.addEventListener('keydown', event => {
  if (event.key !== 'Tab') return;
  const panel = document.querySelector('.mp.on');
  if (!panel) return;
  const controls = [...panel.querySelectorAll('button:enabled, a[href], input:enabled, textarea:enabled')]
    .filter(node => node.tabIndex >= 0 && node.getClientRects().length);
  if (!controls.length) return;
  const first = controls[0], last = controls[controls.length - 1];
  if (!panel.contains(document.activeElement) || document.activeElement === (event.shiftKey ? first : last)) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
  }
});

window.__ip=1;(()=>{
// The phone steps use the same scroll distances in both implementations.
const stepInset = pin => {
  const style = getComputedStyle(pin);
  if (style.position === 'sticky') return parseFloat(style.top) || 0;
  if (style.animationName === 'sheet-hold')
    return parseFloat(getComputedStyle(pin.parentElement).scrollMarginTop) || 0;
  return null;
};
const p=(t,s=document)=>s.querySelector(t),w=(t,s=document)=>Array.from(s.querySelectorAll(t)),O=document.documentElement,z=(t,s,e)=>Math.max(s,Math.min(e,t)),Ht=t=>t*t*(3-2*t),Zt=!1,dt=matchMedia("(hover: none)").matches;let Y=null;window.Lenis&&!dt&&(Y=new Lenis({lerp:.085,smoothWheel:!0,wheelMultiplier:.95,gestureOrientation:"vertical",syncTouch:!1,autoRaf:!0,respectReducedMotion:!1}),window.__lenis=Y);const Wt=(t,s)=>{s=s||matchMedia("(prefers-reduced-motion: reduce)").matches;t!=null&&(Y?Y.scrollTo(t,{immediate:!!s,duration:1.5,easing:e=>1-Math.pow(1-e,4)}):typeof t=="number"?scrollTo({top:t,behavior:s?"instant":"smooth"}):t.scrollIntoView({behavior:s?"instant":"smooth"}))},Gq=e=>{/* where a menu link lands: the first project picture (desktop) or the About photo and card sit in the middle of the screen under the bar; on the phone Selected work starts right under the bar */const H=document.documentElement,nb=document.querySelector("body>.nav"),nh=nb?nb.offsetHeight:0,vh=innerHeight,av=vh-nh,mid=el=>{const t=_(el),h=el.offsetHeight;return h<av-48?t-nh-(av-h)/2:t-nh-24};let y=null;H.classList.add("cvm");try{if(e.matches(".catalogue"))y=_(e.querySelector(".side"))-nh-24;else if(e.id==="index"){const m=e.querySelector(".list .item .media");if(innerWidth>=810&&m)y=mid(m);else{const h=e.querySelector("h2");if(h)y=_(h)-nh-28}}else if(e.id==="process"){const pin=e.querySelector(".pin");y=pin&&stepInset(pin)!=null?_(e)-stepInset(pin):mid(e)}else if(e.id==="about"){const st=e.querySelector(".ab-stage");if(st)y=mid(st)}}finally{H.classList.remove("cvm")}return y==null?e:Math.max(0,Math.round(y))},J=[],et=[],gt=document.createElement("div");gt.className="viewport-probe";gt.style.cssText="position:absolute;top:0;left:0;width:0;height:100vh;height:100svh;visibility:hidden;pointer-events:none",document.body.appendChild(gt);const vt=()=>gt.offsetHeight||innerHeight;let K=vt(),yt=innerWidth,Bt=-1;const nt=()=>Y?Y.animatedScroll:scrollY,ot=t=>{const s=nt();if(!(!t&&s===Bt)){Bt=s;for(const e of J)e(s,K)}};addEventListener("scroll",()=>ot(),{passive:!0}),Y?.on("scroll",()=>ot());const _=t=>{let s=0;for(let e=t;e;e=e.offsetParent)s+=e.offsetTop;return s},bt=t=>{let s=0;for(let e=t;e;e=e.offsetParent)s+=e.offsetLeft;return s};let Lt=0;const Kt=()=>{Lt=0,K=vt(),yt=innerWidth;/* measure with the "cover" holders unstuck, so offsets inside them are their real page positions */O.classList.add("cvm");try{for(const t of et)t()}finally{O.classList.remove("cvm")}ot(!0)},ct=()=>{Lt||(Lt=requestAnimationFrame(Kt))};addEventListener("resize",()=>{(innerWidth!==yt||vt()!==K)&&ct()}),addEventListener("load",ct),document.fonts?.ready.then(ct);
if (window.ResizeObserver) {
  let lastWidth=0,lastHeight=0;
  new ResizeObserver(([entry]) => {
    const {width,height}=entry.contentRect;
    if (width===lastWidth && height===lastHeight) return;
    lastWidth=width; lastHeight=height;
    if (!document.querySelector('.service-index .b.resizing')) ct();
  }).observe(document.body);
}
const at=p(".nav .home[data-top]"),wt=p(".cover"),Et=p(".statement .big");if(at&&wt&&Et){const t=at.parentElement;let s=0,e=1,n=0,i=0,l=0;const f=()=>{const v=K,b=_(wt)+wt.offsetHeight,d=_(Et)+Et.offsetHeight/2;s=10,e=Math.max(s+1,v*.55),n=parseFloat(getComputedStyle(t).paddingLeft)||0,i=t.clientWidth,l=at.offsetWidth},h=v=>{if(innerWidth<810){at.style.transform="";return}let b=z((v-s)/(e-s),0,1);b=.4*b+.6*b*b*(3-2*b),at.style.transform=`translate3d(${(n+((i-l)/2-n)*(1-b)).toFixed(2)}px,0,0)`};at.classList.add("slide"),f(),h(nt()),et.push(f),J.push(h)}const xt="ip-back";"scrollRestoration"in history&&(history.scrollRestoration="manual"),addEventListener("pagehide",()=>{try{const t=JSON.parse(sessionStorage.getItem(xt)||"{}");t[location.pathname]={y:Math.round(nt()),dark:O.classList.contains("is-dark")},sessionStorage.setItem(xt,JSON.stringify(t))}catch{}});const Rt=location.hash.match(/^#p-([\w-]+)$/),qt=()=>{let t=null;const s=Rt&&document.querySelector(`.item[data-pid="${Rt[1]}"]`);if(s){
  const center=(innerHeight-s.offsetHeight)/2;
  t=_(s)-(s.closest(".paired")?Math.max(96,center+36):center);
}else if((performance.getEntriesByType("navigation")[0]||{}).type!=="reload")try{const e=JSON.parse(sessionStorage.getItem(xt)||"{}")[location.pathname];e&&(t=e.y)}catch{}t!=null&&(t=z(t,0,O.scrollHeight-innerHeight),window.scrollTo({top:t,behavior:"instant"}),Y?.scrollTo(t,{immediate:!0,force:!0}))};w("[data-k]").forEach((t,s)=>t.dataset.k=s);const kt="ip-pos";w("a[data-lang]").forEach(t=>t.addEventListener("click",()=>{const s=innerHeight*.4;let e=document.elementFromPoint(innerWidth/2,s);for(;e&&!e.dataset?.k;)e=e.parentElement;const n={t:Date.now(),page:scrollY/Math.max(1,O.scrollHeight-innerHeight)};if(e){const i=e.getBoundingClientRect();n.k=e.dataset.k,n.r=(s-i.top)/Math.max(1,i.height)}n.dark=O.classList.contains("is-dark");try{sessionStorage.setItem(kt,JSON.stringify(n))}catch{}}));const Ot=(()=>{let t=null;try{t=JSON.parse(sessionStorage.getItem(kt)||"null"),sessionStorage.removeItem(kt)}catch{}if(!t||Date.now()-t.t>15e3)return!1;"scrollRestoration"in history&&(history.scrollRestoration="manual");const s=t.k!=null?p(`[data-k="${t.k}"]`):null;let e;if(s){const n=s.getBoundingClientRect();e=scrollY+n.top+t.r*n.height-innerHeight*.4}else e=t.page*(O.scrollHeight-innerHeight);return window.scrollTo({top:e,behavior:"instant"}),Y?.scrollTo(e,{immediate:!0}),!0})();if(O.classList.contains("no-tr")&&requestAnimationFrame(()=>{O.style.visibility="",requestAnimationFrame(()=>requestAnimationFrame(()=>O.classList.remove("no-tr")))}),w("[data-go]").forEach(t=>t.addEventListener("click",s=>{const e=document.getElementById(t.dataset.go);e&&(s.preventDefault(),Wt(Gq(e)),history.replaceState(null,"","#"+t.dataset.go))})),!Ot&&!O.classList.contains("back")&&location.hash){const t=document.getElementById(location.hash.slice(1));t&&requestAnimationFrame(()=>Wt(Gq(t),!0))}if(w('img[loading="lazy"]').forEach(t=>{if(t.complete&&t.naturalWidth)return;t.classList.add("lz");const s=()=>(t.decode?t.decode().catch(()=>{}):Promise.resolve()).then(()=>t.classList.add("ok"));t.addEventListener("load",s,{once:!0}),t.addEventListener("error",()=>t.classList.add("ok"),{once:!0})}),!(window.CSS&&CSS.supports("animation-timeline: view()"))){const t=w(".work:not(.catalogue) .item .media .z").map(e=>({im:e,m:e.parentElement,t:0,h:1,on:!1}));et.push(()=>t.forEach(e=>{e.t=_(e.m),e.h=e.m.offsetHeight}));const s=new IntersectionObserver(e=>{e.forEach(n=>{const i=t.find(l=>l.im===n.target);i&&(i.on=n.isIntersecting)}),ot(!0)},{rootMargin:"10% 0px"});t.forEach(e=>s.observe(e.im)),J.push((e,n)=>{for(const i of t)if(i.on){const l=z((n-(i.t-e))/(n+i.h),0,1);i.im.style.transform=`scale(${(1+.07*l).toFixed(4)})`}})}{const t=new IntersectionObserver(s=>s.forEach(e=>e.target.classList.toggle("near",e.isIntersecting)),{rootMargin:"60% 0px"});w(".work .item").forEach(s=>t.observe(s))}const ft=w(".work:not(.catalogue) .item"),Mt=()=>{const t=innerWidth>=810;if(ft.forEach(e=>{e.style.width="",p(".media",e).style.aspectRatio="",p(".meta",e).classList.remove("stack")}),!t)return;const s=ft.map(e=>{const n=p(".meta .n",e).getBoundingClientRect(),i=p(".meta .tag",e)?.getBoundingClientRect()||{width:0},l=p(".media",e);return{it:e,m:l,need:Math.ceil(n.width+i.width+32),w:e.getBoundingClientRect().width,h:l.getBoundingClientRect().height,ar:+e.style.getPropertyValue("--ar"),col:e.parentElement.clientWidth}});if(s.some(e=>e.need>e.col)){ft.forEach(e=>p(".meta",e).classList.add("stack"));return}s.forEach(({it:e,m:n,need:i,w:l,h:f,ar:h})=>{if(i<=l)return;const v=Math.max(f,Math.min(i/h*.84,innerHeight*.74));e.style.width=i+"px",n.style.aspectRatio=(i/v).toFixed(4)}),ct()};if(ft.length){Mt(),document.fonts?.ready.then(Mt);let t=0;addEventListener("resize",()=>{cancelAnimationFrame(t),t=requestAnimationFrame(Mt)})}w(".steps").forEach(t=>{const SD=!1,s=w(".step",t),e=p(".rail",t),n=()=>innerWidth<810;let i=0,l=1;const f=()=>{const L=s[0],C=s[s.length-1];n()?(i=L.offsetLeft+4,l=C.offsetLeft+4,Object.assign(e.style,{left:i+"px",top:"0px",width:l-i+"px",height:"1px"})):(i=L.offsetLeft+L.offsetWidth/2,l=C.offsetLeft+C.offsetWidth/2,Object.assign(e.style,{left:i+"px",top:"0px",width:l-i+"px",height:"1px"}))};let h=0,v=1,b=[];const d=t.closest(".process"),r=d&&p(".pin",d);let o=0,a=0,m=0,g=0,E=!1,M=null,x=-2,Tg=0,Cc=-1,rf=0,lt=0,TH=[];const T=()=>{const inset=n()&&r?stepInset(r):null;if(E=inset!=null,!E){d&&(d.style.height=""),t.style.transform="",e.firstElementChild&&(e.firstElementChild.style.transform=""),t.classList.remove("sd"),M=null,x=-2,rf&&cancelAnimationFrame(rf),rf=0,Cc=-1;return}const L=getComputedStyle(r),C=r.clientWidth-parseFloat(L.paddingLeft)-parseFloat(L.paddingRight);o=Math.max(0,t.scrollWidth-C),m=r.offsetHeight*.14,a=o*.94,d.style.height=r.offsetHeight+a+2*m+"px",g=_(d)-inset;
if (L.animationName === 'sheet-hold') {
  r.style.setProperty('--step-start',g+'px');
  r.style.setProperty('--sheet-travel',(a+2*m)+'px');
}
SD&&(t.style.setProperty("--tx",-o+"px"),t.style.setProperty("--r0",g+m+"px"),t.style.setProperty("--r1",g+m+a+"px"),t.style.transform="",t.classList.add("sd"))},W=()=>{T(),f(),h=_(t),v=t.offsetHeight,b=s.map(L=>({t:L.offsetTop,c:L.offsetLeft+L.offsetWidth/2}))};W(),et.push(W);const S=L=>{t.classList.add("live");let C=1;if(L!=null){const B=s[L];C=(B.offsetLeft+(L===0?4:L===s.length-1?B.offsetWidth-4:B.offsetWidth/2)-i)/(l-i)}t.style.setProperty("--fill",n()?L==null?"1":(L/(s.length-1)).toFixed(4):z(C,0,1).toFixed(4)),s.forEach((B,R)=>B.classList.toggle("dim",L!=null&&R>L))};s.forEach((L,C)=>{L.addEventListener("pointerenter",B=>B.pointerType==="mouse"&&S(C))}),t.addEventListener("pointerleave",()=>{E||S(null)});const ap=C=>{const B=-(C*o);B!==M&&(M=B,t.style.transform=`translate3d(${B.toFixed(2)}px,0,0)`,e.firstElementChild&&(e.firstElementChild.style.transform=`scaleX(${C.toFixed(4)})`));(TH.length!==s.length||TH.k!==l-i)&&(TH=s.map($=>(($.offsetLeft-i)/Math.max(1,l-i))),TH.k=l-i);let R=0;TH.forEach(($,N)=>{C>=$-.5/(s.length-1)&&(R=N)});R!==x&&(x=R,t.classList.add("on","live","scrub"),s.forEach(($,N)=>{$.classList.toggle("dim",N>R),$.classList.toggle("on",N===R)}))},st=nw=>{rf=0;const k=Math.min(.05,Math.max(0,(nw-lt)/1e3));lt=nw;let c=Cc+(Tg-Cc)*(1-Math.exp(-k*15));Math.abs(Tg-c)<4e-4&&(c=Tg);Cc=c;ap(c);c!==Tg&&(rf=requestAnimationFrame(st))},q=L=>{if(!E)return;/* Ease into each step so a short scroll leaves a readable card. */
const count=s.length-1,progress=a?z((L-g-m)/a,0,1)*count:0,index=Math.floor(progress),part=z((progress-index-.09)/.82,0,1);
Tg=(index+part*part*(3-2*part))/count;if(Cc<0){Cc=Tg;ap(Tg);return}rf||(lt=performance.now(),rf=requestAnimationFrame(st))};;if(J.push(q),dt){t.classList.add("scrub");let L=!1,C=-2,B=-1,R=!1;const $=s.map(()=>null),N=(Q,P)=>{if(!L||E)return;const D=h-Q,G=P*.6,V=!1,u=z(V?(G-D-i)/(l-i):(G-D)/Math.max(1,v*.8),0,1),y=u.toFixed(4);y!==B&&(B=y,t.style.setProperty("--fill",y)),R||(R=!0,t.classList.add("on","live"));let c=-1;s.forEach((k,F)=>{const A=V?D+b[F].t+8<=G:D<=G&&u>=(b[F].c-i)/(l-i)-.001;A!==$[F]&&($[F]=A,k.classList.toggle("dim",!A)),A&&(c=F)}),c!==C&&(C=c,s.forEach((k,F)=>k.classList.toggle("on",F===c)))};new IntersectionObserver(Q=>{L=Q[0].isIntersecting,ot(!0)},{rootMargin:"30% 0px"}).observe(t),J.push(N)}});{const t=new IntersectionObserver(s=>s.forEach(e=>e.target.classList.toggle("off",!e.isIntersecting)));w(".steps, .dot").forEach(s=>{s.classList.add("off"),t.observe(s)})}const X=p(".big.fill");if(X){const t=X.innerHTML,s=!!(window.CSS&&CSS.supports("animation-timeline: view()"));let e=[],n=0,i=null,l=[],f="",h=-1,v=!1,b=0;const d=.12,r=.58,o=()=>{f!=="chars"&&(X.innerHTML=t,X.classList.remove("lines"),f="chars",h=-1,e=w(".c",X),n=e.length,i=new Float32Array(n).fill(-1))},a=()=>{const M=X.clientWidth;if(f==="lines"&&M===h)return;X.innerHTML=t,X.classList.remove("lines");const x=[],RG=[];let T=null;w(".w",X).forEach(L=>{const C=L.offsetTop;(T===null||Math.abs(C-T)>4)&&(x.push([]),RG.push(L.classList.contains("r")),T=C),x[x.length-1].push(L.textContent)});const W=x.map(L=>L.join(" ")),S=W.reduce((L,C)=>L+C.length,0)||1;X.textContent="",X.classList.add("lines");let q=0;l=W.map((L,ix)=>{const C=document.createElement("span");C.className="fl"+(RG[ix]?" r":""),C.setAttribute("aria-hidden","true");const B=document.createElement("span");B.className="fl-d",B.textContent=L;const R=document.createElement("span");R.className="fl-m";const $=document.createElement("span");$.className="fl-t",$.textContent=L,R.appendChild($),C.append(B,R),X.appendChild(C);const N=q/S;return q+=L.length,{el:C,m:R,t:$,a:N,b:q/S,mw:0,lx:null}}),l.forEach(L=>{L.mw=L.m.offsetWidth,L.el.style.setProperty("--mw",L.mw+"px")}),f="lines",h=M,m()},m=()=>{f!=="lines"||!s||l.forEach(M=>{const x=(d+M.a*r)*K,T=(d+M.b*r)*K,W=`cover ${x.toFixed(1)}px cover ${T.toFixed(1)}px`;M.m.style.animationRange=W,M.t.style.animationRange=W})},g=()=>{innerWidth<810?a():o(),b=_(X),m()};et.push(g),document.fonts?.ready.then(()=>{h=-1});const E=(M,x)=>{if(!v)return;const T=z((x*(1-d)-(b-M))/(x*r),0,1);if(f==="lines"){if(s)return;for(const S of l){const q=z((T-S.a)/(S.b-S.a||1),0,1),L=Math.round((q-1)*S.mw*10)/10;L!==S.lx&&(S.lx=L,S.m.style.transform=`translate3d(${L}px,0,0)`,S.t.style.transform=`translate3d(${-L}px,0,0)`)}return}const W=T*(n+8);for(let S=0;S<n;S++){const q=z((W-S)/8,0,1),L=Math.round((.16+.84*q)*12)/12;L!==i[S]&&(i[S]=L,e[S].style.opacity=L)}};new IntersectionObserver(M=>{v=M[0].isIntersecting,ot(!0)},{rootMargin:"20% 0px"}).observe(X),J.push(E),g(),s&&X.classList.add("tl"),v=!0,E(scrollY,K),v=!1}const Pt=new IntersectionObserver(t=>t.forEach(s=>{s.isIntersecting&&(s.target.classList.add("in"),Pt.unobserve(s.target))}),{threshold:.12,rootMargin:matchMedia("(max-width:809px)").matches?"0px 0px 12% 0px":"0px 0px -6% 0px"}),Gt=t=>{const s=w("img",t).filter(n=>!(n.complete&&n.naturalWidth));if(!s.length)return Promise.resolve();const e=n=>new Promise(i=>{n.addEventListener("load",i,{once:!0}),n.addEventListener("error",i,{once:!0})}).then(()=>n.decode?.().catch(()=>{}));return Promise.race([Promise.all(s.map(e)),new Promise(n=>setTimeout(n,1200))])};w(".rv").forEach(t=>{const s=t.getBoundingClientRect();if(s.top<innerHeight&&s.bottom>0){const e=performance.now(),n=Ot?0:250+Math.min(600,s.top*.4);Gt(t).then(()=>setTimeout(()=>t.classList.add("in"),Math.max(0,n-(performance.now()-e))))}else Pt.observe(t)}),requestAnimationFrame(()=>requestAnimationFrame(()=>O.classList.add("loaded"))),w(".wordmark .wm").forEach(t=>t.addEventListener("animationend",s=>{s.animationName==="wm-in"&&t.classList.add("done")})),w(".steps").forEach(t=>new IntersectionObserver((s,e)=>{s[0].isIntersecting&&(t.classList.add("on"),e.disconnect())},{threshold:.35}).observe(t));const zt=(t,s)=>{if(t._n===s)return;t._n=s;const e=t.dataset.to,n=String(s),i=n.length<e.length?n.length:n.length-1;t.innerHTML=n.slice(0,i)+"<i>"+n.slice(i)+"</i>"},Dt=new IntersectionObserver(t=>t.forEach(s=>{if(!s.isIntersecting)return;Dt.unobserve(s.target);const e=s.target,n=+e.dataset.to,i=performance.now(),l=1800,f=h=>{const v=z((h-i)/l,0,1);zt(e,Math.round(n*(1-Math.pow(1-v,4)))),v<1&&requestAnimationFrame(f)};requestAnimationFrame(f)}),{threshold:.4});w("[data-to]").forEach(t=>{zt(t,0),Dt.observe(t)}),
w(".acc .it").forEach(item => {
  const button = p(".h",item), panel = p(".b",item);
  if (item.closest(".service-index")) {
    panel.addEventListener('transitionrun', event => {
      if (event.propertyName==='grid-template-rows') panel.classList.add('resizing');
    });
    const finish = event => {
      if (event.propertyName!=='grid-template-rows') return;
      panel.classList.remove('resizing');
      ct();
    };
    panel.addEventListener('transitionend',finish);
    panel.addEventListener('transitioncancel',finish);
  }
  button.addEventListener("click", () => {
    const open = item.classList.toggle("open");
    button.setAttribute("aria-expanded",String(open));
    if (item.closest(".service-index")) {
      panel.toggleAttribute("inert",!open);
    } else {
      panel.style.height = (open ? panel.scrollHeight : 0) + "px";
      panel.style.opacity = open ? 1 : 0;
    }
  });
});
addEventListener("resize",() => w(".acc:not(.service-index) .it.open .b").forEach(panel => panel.style.height = panel.scrollHeight+"px"));
const ee=matchMedia("(max-width:809px)");w(".project .cols.gal").forEach(t=>{const s=w(".fig",t);if(s.length<2)return;const e=document.createElement("div");e.className="gdots",e.setAttribute("aria-hidden","true"),e.innerHTML=s.map(()=>"<i></i>").join(""),t.after(e);const n=w("i",e);let i=-1,l=0;const f=()=>{l=0;const h=t.getBoundingClientRect().left+parseFloat(getComputedStyle(t).paddingLeft||0);let v=0,b=1/0;s.forEach((d,r)=>{const o=Math.abs(d.getBoundingClientRect().left-h);o<b&&(b=o,v=r)}),t.scrollLeft+t.clientWidth>=t.scrollWidth-4&&(v=s.length-1),v!==i&&(n[i]?.classList.remove("on"),n[v].classList.add("on"),i=v)};t.addEventListener("scroll",()=>{l||(l=requestAnimationFrame(f))},{passive:!0}),f()});
const Vt=!!(window.CSS&&CSS.supports("-webkit-touch-callout","none"))?7:5,Qt=w(".edge").filter(t=>getComputedStyle(t).display!=="none").map(t=>({e:t,top:t.classList.contains("top"),l:p("i.l",t),tint:p("i.tint",t),v:0,q:-1})),pt=p(".nav"),lt=p(".contact");let ht=0,Nt=!1,Tt=0,Ct=0;et.push(()=>{Tt=O.scrollHeight,lt&&(Ct=_(lt))});const Yt=()=>{ht=0;const t=nt(),s=Tt-(t+K);let e=!1;if(Qt.forEach(n=>{const i=n.top?Ht(z(t/220,0,1)):Ht(z(s/320,0,1))*(t>60?1:0);n.v+=(i-n.v)*.18,Math.abs(i-n.v)<.01?n.v=i:e=!0;const l=Math.round(n.v*20)/20;if(l!==n.q&&(n.q=l,n.e.style.visibility=l>0?"visible":"hidden",l>0)){n.l.style.opacity=l}}),pt&&lt){}e&&(ht=requestAnimationFrame(Yt))},Xt=()=>{ht||(ht=requestAnimationFrame(Yt))};pt&&(J.push(n=>pt.classList.toggle("bar",n>8)),pt.classList.toggle("bar",nt()>8));if(J.push(Xt),Tt=O.scrollHeight,lt&&(Ct=_(lt)),Xt(),pt){let t=nt(),s=!1,e=0;J.push(n=>{const i=n-t;t=n;let l=s;innerWidth>=810||n<90?(l=!1,e=0):i&&(e=e>0==i>0?e+i:i,l=!1),l!==s&&(s=l,pt.classList.toggle("hid",l))})}const jt=(t,s)=>{if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;let e=0;const n=()=>e=s.period();n();const i=s.speed;let l=i(),f=0,h=-l,v=!1,b=!0,d=null,r=1,o=0,a=0,m=0,g=!1,E=!1,M=0,x=0,T=0,W=0,S=0,q=0,L=-1,C=0,B=0,R=0;const $=()=>{if(e>0){for(;f<=-e;)f+=e;for(;f>0;)f-=e}},N=()=>t.style.transform=`translate3d(${f.toFixed(2)}px,0,0)`,Q=()=>{try{return new DOMMatrixReadOnly(getComputedStyle(t).transform).m41}catch{return f}},P=()=>{a&&(cancelAnimationFrame(a),a=0),e||n(),e&&($(),N(),r=v?s.slow:1,d=t.animate([{transform:`translate3d(${f}px,0,0)`},{transform:`translate3d(${f-e}px,0,0)`}],{duration:e/l*1e3,iterations:1/0}),d.playbackRate=r,b||d.pause())},D=()=>{d&&(f=Q(),$(),N(),h=-l*d.playbackRate,d.cancel(),d=null),m=0,a||(R=performance.now(),a=requestAnimationFrame(G))},G=c=>{a=0;const k=Math.min(.05,(c-R)/1e3);R=c;const F=-(v?l*s.slow:l);if(!E&&c-C>80?(h+=(F-h)*(1-Math.exp(-k*1.6)),f+=h*k,m=Math.abs(h-F)<.6?m+k:0):m=0,$(),N(),m>.25||!b){h=F,P();return}a=requestAnimationFrame(G)},V=c=>{if(!d)return;const k=()=>{r+=(c-r)*.1,Math.abs(c-r)<.01&&(r=c),d&&(d.playbackRate=r),o=r!==c&&d?requestAnimationFrame(k):0};cancelAnimationFrame(o),o=requestAnimationFrame(k)},u=()=>{n(),e?P():setTimeout(u,200)};document.fonts?.ready.then(u),document.fonts||u(),addEventListener("load",()=>{const c=e;n(),d&&c!==e&&(f=Q(),d.cancel(),d=null,P())}),new IntersectionObserver(c=>{b=c[0].isIntersecting,d&&(b?d.play():d.pause())}).observe(t.parentElement),t.addEventListener("pointerdown",c=>{c.pointerType==="mouse"&&(!s.mouse||c.button!==0)||(g=!0,E=!1,q=0,S=0,M=T=c.clientX,x=c.clientY,W=performance.now(),L=c.pointerId)}),addEventListener("pointermove",c=>{if(!g||c.pointerId!==L)return;if(!E){const j=Math.abs(c.clientX-M),Z=Math.abs(c.clientY-x);if(c.pointerType!=="mouse"&&Z>j&&Z>8){g=!1;return}if(j<6)return;E=!0,D(),t.classList.add("grab");try{t.setPointerCapture(L)}catch{}}const k=performance.now(),F=c.clientX-T,A=Math.max(1,k-W);f+=F,q+=Math.abs(F),S=S*.6+F/A*1e3*.4,T=c.clientX,W=k,$(),N()},{passive:!0});const y=c=>{!g||c&&c.pointerId!==L||(g=!1,E&&(E=!1,t.classList.remove("grab"),performance.now()-W>90&&(S*=.15),h=z(S,-5e3,5e3),R=performance.now(),D()))};addEventListener("pointerup",y),addEventListener("pointercancel",y),addEventListener("blur",()=>y()),t.addEventListener("click",c=>{q>6&&(c.preventDefault(),c.stopPropagation(),q=0)},!0),t.addEventListener("dragstart",c=>c.preventDefault()),t.addEventListener("wheel",c=>{if(!s.mouse||Math.abs(c.deltaX)<=Math.abs(c.deltaY))return;c.preventDefault(),D();const k=performance.now(),F=k-C,A=-(c.deltaMode===1?c.deltaX*16:c.deltaX);f+=A;const j=A/z(F,8,40)*1e3;B=F>150?A*6:B*.75+j*.25,h=z(B,-3500,3500),C=k,$(),N()},{passive:!1}),t.addEventListener("pointerenter",c=>{c.pointerType==="mouse"&&(v=!0,V(s.slow))}),t.addEventListener("pointerleave",()=>{v=!1,V(1)}),addEventListener("resize",()=>{const c=l;l=i();const k=e;n(),d&&(k!==e||c!==l)&&(f=Q(),d.cancel(),d=null,P())})};w(".ticker .track").forEach(t=>jt(t,{period:()=>t.scrollWidth/2,speed:()=>60,slow:.4,mouse:!1})),w(".reel .track").forEach(t=>{const s=Array.from(t.children),e=s.length/2;jt(t,{period:()=>s[e].offsetLeft-s[0].offsetLeft,speed:()=>innerWidth<810?22:30,slow:.5,mouse:!0})});w(".marks .mk-track").forEach(t=>jt(t,{period:()=>t.children[1].offsetLeft-t.children[0].offsetLeft,speed:()=>60,slow:.22,mouse:!0}));
const I=p(".lb");if(I){let t=p("img",I);const s=p(".cnt",I),e=p(".zm",I),n=p(".hint",I),i=p(".lcap",I),l=matchMedia("(max-width:809px)");let f=[],h=0,v=!1,b=!1,d=!1;const r=w("[data-lb]");let o=1,a=0,m=0;const g=u=>{e.classList.toggle("anim",!!u),e.style.transform=o===1&&!a&&!m?"":`translate3d(${a}px,${m}px,0) scale(${o})`,I.classList.toggle("zoomed",o>1.01),I.querySelector(".view-zoom")?.setAttribute("aria-pressed",String(o>1.01))},E=()=>{const u=e.clientWidth,y=e.clientHeight,c=t.offsetLeft,k=t.offsetTop,F=t.offsetWidth,A=t.offsetHeight,j=(Z,st,ut,rt)=>{const At=ut*o,It=st*o;return It<=rt?(rt-It)/2-At:z(Z,rt-It-At,-At)};a=j(a,F,c,u),m=j(m,A,k,y)},M=(u,y,c,k)=>{const F=(y-a)/o,A=(c-m)/o;o=z(u,1,4),a=y-F*o,m=c-A*o,o<=1.01?(o=1,a=m=0):E(),g(k)},x=u=>{o=1,a=m=0,g(u)},T=p(".set",I),W=u=>(u.decode?u.decode():Promise.resolve()).catch(()=>{}).then(()=>requestAnimationFrame(()=>u.classList.add("ready"))),S=()=>{if(l.matches){i.style.top="";return}const u=f[h];if(!v||!u||!t.naturalHeight)return;const y=t.getBoundingClientRect(),c=new DOMMatrix(getComputedStyle(t).transform).a||1,k=y.height/c,F=y.top+y.height/2-k/2;i.style.top=Math.round(Math.max(F+k*(u.bb||.78)+24,s.getBoundingClientRect().top-i.offsetHeight-36))+"px"};t.addEventListener("load",S),addEventListener("resize",S);let swapTimer, revision=0;
// A decoded project image can be shown at once. Only the current slide
// may replace it when the larger file arrives.
const displayCase = (slide, src, id) => {
  const local = slide.el.matches('img') ? slide.el : slide.el.querySelector('img');
  const current = () => revision === id;
  const full = new URL(src,document.baseURI).href;
  const preview = local?.naturalWidth && local.currentSrc;
  const show = url => {
    if (!current()) return;
    t.src = url;
    t.classList.add('ready');
  };
  if (preview) show(preview);
  if (preview === full) return;
  const image = new Image();
  image.decoding = 'async';
  image.onload = async () => {
    try { await image.decode(); } catch {}
    if (current() && image.naturalWidth) show(full);
  };
  image.onerror = () => {
    if (!current() || preview) return;
    const fallback = local?.currentSrc || local?.src;
    if (fallback && fallback !== full) show(fallback);
    else { t.removeAttribute('src'); t.classList.add('ready'); }
  };
  image.src = full;
};
const slideNumber = () => String(h+1).padStart(2,'0')+' / '+String(f.length).padStart(2,'0');
// Commit the artwork, title and count together. A late decode must never
// overwrite the destination of a newer swipe or a closed viewer.
let logoFade;
function showLogo(slide,id,direction) {
  const next = new Image();
  next.alt = slide.alt || '';
  next.style.width = slide.lw;
  next.className = 'ready logo-frame';
  next.decoding = 'async';
  const commit = async () => {
    try { await next.decode(); } catch {}
    // During a burst of gestures, finish one blend and keep only the latest target.
    if (direction && logoFade) await logoFade;
    if (revision !== id || !next.naturalWidth) return;
    const prev = t;
    t = next;
    const motion = !matchMedia('(prefers-reduced-motion:reduce)').matches && next.animate;
    const swap = direction && motion && prev.naturalWidth;
    if (swap) {
      prev.after(next);
      prev.setAttribute('aria-hidden','true');
      const out = prev.animate([{opacity:1},{opacity:0}],
        {duration:230,easing:'ease-in-out',fill:'forwards'});
      out.finished.then(() => prev.remove(), () => prev.remove());
    } else prev.replaceWith(next);
    s.textContent = slideNumber();
    if (i) {
      const [name,desc] = next.alt.split(' — ');
      const title = document.createElement('b');
      title.textContent = name;
      i.replaceChildren(title);
      if (desc) {
        const dot = document.createElement('i'), detail = document.createElement('span');
        dot.textContent = '·';
        detail.textContent = desc;
        i.append(dot,detail);
      }
      S();
      if (swap) i.animate([{opacity:.25},{opacity:1}],{duration:245,easing:'ease-out'});
    }
    if (motion) logoFade = next.animate([{opacity:0},{opacity:1}],
      {duration:230,easing:'ease-in-out'}).finished.catch(() => {});
  };
  next.onload = commit;
  next.onerror = () => {
    if (revision !== id) return;
    const thumb = slide.el.querySelector('img');
    if (thumb?.naturalWidth && thumb.currentSrc !== next.src) {
      next.onerror = null;
      next.src = thumb.currentSrc;
    }
  };
  next.src = slide.src;
}
const q=(u,y=0)=>{clearTimeout(swapTimer);const id=++revision;h=(u+f.length)%f.length;const c=f[h];if(v){showLogo(c,id,y);return}t.classList.remove("ready"),w("img",T).forEach(A=>A.classList.remove("ready")),x();const k=!I.classList.contains("case-view")&&!d&&innerWidth*devicePixelRatio<=1700&&c.lbm?c.lbm:c.src,F=()=>{I.classList.toggle("social-art",!!c.el.closest(".panel.social")),I.classList.toggle("multi",!!c.set),c.set?(T.innerHTML=c.set.map(A=>`<img src="${A}" alt="">`).join(""),w("img",T).forEach(W),t.removeAttribute("src")):(T.innerHTML="",t.alt=c.alt||"",t.style.width=v?c.lw:"",I.classList.contains("case-view")?displayCase(c,k,id):(t.src=k,W(t)))};if(y)swapTimer=setTimeout(F,85);else F();s.textContent=slideNumber()},L=u=>{const y={el:u,src:u.dataset.lb,lbm:u.dataset.lbm,alt:u.dataset.alt,lw:u.dataset.lw,bb:+u.dataset.bb||0},c=u.dataset.lbset?u.dataset.lbset.split(","):null;return c?l.matches?c.map(k=>({el:u,src:k,lbm:k,alt:u.dataset.alt})):[{...y,set:c}]:[y]},C=u=>{I.classList.toggle("case-view",u.dataset.lbg==="case");v=u.dataset.lbg==="logo",d=!v&&l.matches,f=r.filter(y=>y.dataset.lbg===u.dataset.lbg).flatMap(L),I.classList.toggle("logo",v),I.classList.toggle("det",d),I.classList.toggle("social",u.dataset.lbg==="social"),I.classList.toggle("single",f.length<2),I.classList.add("vis"),q(f.findIndex(y=>y.el===u)),I.classList.add("on"),b=!0,O.classList.add("lb-open"),Y?.stop();try{history.pushState({lb:1},"")}catch{}},B=()=>{revision++;clearTimeout(swapTimer);I.classList.remove("on"),b=!1,O.classList.remove("lb-open"),Y?.start(),setTimeout(()=>{b||(t.removeAttribute("src"),T.innerHTML="",I.classList.remove("multi","vis"),x())},450)},R=()=>{history.state?.lb?history.back():B()};addEventListener("popstate",()=>{b&&B()}),r.forEach(u=>u.addEventListener("click",y=>{if(u.dataset.lbg!=="logo"&&u.closest(".gallery-first"))return;u.dataset.lbg==="det"&&!l.matches||(y.preventDefault(),C(u))})),p(".x",I).addEventListener("click",u=>{u.stopPropagation(),R()}),p(".pv",I).addEventListener("click",u=>{u.stopPropagation(),q(h-1,-1)}),p(".nx",I).addEventListener("click",u=>{u.stopPropagation(),q(h+1,1)}),I.addEventListener("click",u=>{(d||I.classList.contains("case-view"))&&u.target.tagName==="IMG"||R()}),addEventListener("keydown",u=>{b&&(u.key==="Escape"&&R(),u.key==="ArrowRight"&&f.length>1&&q(h+1,1),u.key==="ArrowLeft"&&f.length>1&&q(h-1,-1))});
/* Project viewer. The stage fills the viewport, so the existing touch zoom
   and mouse zoom share an origin and the same bounds. */
if (document.querySelector('.project.case')) {
  const zoom = document.createElement('button');
  zoom.className = 'view-zoom';
  zoom.type = 'button';
  zoom.setAttribute('aria-label', document.documentElement.lang === 'bg' ? 'Увеличение' : 'Zoom');
  zoom.setAttribute('aria-pressed','false');
  zoom.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6M6 10h8"/><path class="plus" d="M10 6v8"/></svg>';
  I.append(zoom);
  const stage = e.parentElement;
  let drag = null;
  const toggle = (px,py) => {
    if (!t.classList.contains('ready')) return;
    if (o > 1) x(true);
    else M(2,px,py,true);
  };
  zoom.addEventListener('click', event => {
    event.stopPropagation();
    toggle(e.clientWidth/2, e.clientHeight/2);
  });
  stage.addEventListener('pointerdown', event => {
    if (d || v || !b || event.button !== 0 || !event.isPrimary || event.target !== t) return;
    drag = {id:event.pointerId,x:event.clientX,y:event.clientY,a,m,moved:false};
    t.setPointerCapture(event.pointerId);
  });
  stage.addEventListener('pointermove', event => {
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
    if (Math.hypot(dx,dy) < 4 && !drag.moved) return;
    drag.moved = true;
    if (o <= 1) return;
    a = drag.a + dx;
    m = drag.m + dy;
    E();
    g();
  });
  stage.addEventListener('pointerup', event => {
    if (drag?.id !== event.pointerId) return;
    const tap = !drag.moved;
    drag = null;
    if (tap && !d && b) {
      const rect = stage.getBoundingClientRect();
      toggle(event.clientX-rect.left,event.clientY-rect.top);
    }
  });
  stage.addEventListener('lostpointercapture', () => {drag=null});
  stage.addEventListener('dragstart', event => event.preventDefault());
  addEventListener('resize', () => {
    if (!b || v) return;
    if (d !== l.matches) {
      d = l.matches;
      I.classList.toggle('det',d);
      drag = null;
      x();
    } else if (o > 1) {E(); g()}
  });
}
let $=0,N=0,Q=0,P=null,D=null,G=!1,V={t:0,x:0,y:0};I.addEventListener("touchstart",u=>{const y=u.touches;if(y.length===1&&($=y[0].clientX,N=y[0].clientY,Q=Date.now(),G=!1,d&&o>1&&(D={x:$,y:N,tx:a,ty:m})),y.length===2&&d){G=!0,D=null;const[c,k,F,A]=[y[0].clientX,y[0].clientY,y[1].clientX,y[1].clientY],j=I.getBoundingClientRect();P={d:Math.hypot(F-c,A-k),s:o,mx:(c+F)/2-j.left,my:(k+A)/2-j.top,tx:a,ty:m}}},{passive:!0}),I.addEventListener("touchmove",u=>{if(!d)return;const y=u.touches;if(P&&y.length===2){u.preventDefault();const c=I.getBoundingClientRect(),k=Math.hypot(y[1].clientX-y[0].clientX,y[1].clientY-y[0].clientY),F=(y[0].clientX+y[1].clientX)/2-c.left,A=(y[0].clientY+y[1].clientY)/2-c.top,j=z(P.s*k/P.d,1,4),Z=(P.mx-P.tx)/P.s,st=(P.my-P.ty)/P.s;o=j,a=F-Z*o,m=A-st*o,g()}else D&&y.length===1&&(u.preventDefault(),a=D.tx+y[0].clientX-D.x,m=D.ty+y[0].clientY-D.y,g())},{passive:!1}),I.addEventListener("touchend",u=>{if(u.touches.length)return;const y=u.changedTouches[0],c=y.clientX-$,k=y.clientY-N;if(d&&(P||D)){const F=!!P;if(P=null,D=null,o<=1.02?x(!0):(E(),g(!0)),F||Math.hypot(c,k)>8)return}if(!G){if(d&&Math.hypot(c,k)<10&&Date.now()-Q<300){const F=Date.now();if(F-V.t<320&&Math.hypot(y.clientX-V.x,y.clientY-V.y)<30){u.preventDefault(),V.t=0;const A=I.getBoundingClientRect();o>1.01?x(!0):M(2.5,y.clientX-A.left,y.clientY-A.top,!0);return}V={t:F,x:y.clientX,y:y.clientY};return}o>1.01||(Math.abs(c)>50&&Math.abs(c)>Math.abs(k)&&f.length>1?(u.preventDefault(),q(h+(c<0?1:-1),c<0?1:-1)):k>80&&Math.abs(k)>Math.abs(c)&&(u.preventDefault(),R()))}})}let St=null;const _t=()=>St||(St=window.FlipBook?Promise.resolve():new Promise((t,s)=>{const e=document.createElement("script");e.src=p("script[src*='site.js']").src.replace("site.js","flip.js"),e.onload=t,e.onerror=()=>{St=null,s()},document.head.appendChild(e)})),Ut=t=>{if(t._warm)return;t._warm=!0,_t().catch(()=>{}),(t.dataset.pages||"").split(",").filter(e=>e&&e!=="-").slice(0,4).forEach(e=>{const n=new Image;n.decoding="async",n.src=`${t.dataset.base}${e}-md.webp`,n.decode?.().catch(()=>{})})};if(w(".flip-open").forEach(t=>{["pointerenter","focus","touchstart"].forEach(s=>t.addEventListener(s,()=>Ut(t),{passive:!0,once:!0})),t.addEventListener("click",()=>{window.FlipBook?.current||t.dataset.loading||(t.dataset.loading="1",_t().then(()=>{delete t.dataset.loading,window.FlipBook.current||(window.FlipBook.current=new window.FlipBook(t))},()=>delete t.dataset.loading))})}),O.classList.contains("back")){qt();let t=!1;const s=()=>t=!0;addEventListener("wheel",s,{passive:!0,once:!0}),addEventListener("touchstart",s,{passive:!0,once:!0}),document.fonts?.ready.then(()=>{t||qt()}),/^#p-/.test(location.hash)&&history.replaceState(null,"",location.pathname+location.search),requestAnimationFrame(()=>{O.style.visibility="",O.classList.remove("back"),requestAnimationFrame(()=>requestAnimationFrame(()=>O.classList.remove("no-tr")))})}w(".nav .home[data-top]").forEach(t=>t.addEventListener("click",s=>{s.preventDefault(),Y?Y.scrollTo(0,{duration:1.4}):scrollTo({top:0,behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"})})),w(".status .roll").forEach(t=>{const s=w("a",t);if(s.length<2)return;let e=0,n=!0,i=0;s[0].classList.add("on");const l=()=>{const h=s[e],v=s[e=(e+1)%s.length];h.classList.remove("on"),h.classList.add("out"),h.setAttribute("aria-hidden","true"),h.tabIndex=-1,v.style.transition="none",v.classList.remove("out"),v.offsetWidth,v.style.transition="",v.classList.add("on"),v.removeAttribute("aria-hidden"),v.tabIndex=0},f=()=>{clearInterval(i),n&&!document.hidden&&!matchMedia("(prefers-reduced-motion: reduce)").matches&&(i=setInterval(l,3200))};new IntersectionObserver(h=>{n=h[0].isIntersecting,f()}).observe(t),document.addEventListener("visibilitychange",f)});const Jt=p("[data-clock]");if(Jt){const t=new Intl.DateTimeFormat("en-GB",{hour:"2-digit",minute:"2-digit",timeZone:"Europe/Sofia"}),s=()=>Jt.textContent=t.format(new Date);s(),setInterval(s,15e3)}})();
;(()=>{const sc=document.querySelector(".ab-scene");if(!sc||!window.IntersectionObserver)return;new IntersectionObserver(e=>sc.classList.toggle("off",!e[0].isIntersecting)).observe(sc)})();


;(()=>{const e=document.querySelector(".statement .st-emb");if(!e||!window.IntersectionObserver)return;new IntersectionObserver(x=>e.classList.toggle("off",!x[0].isIntersecting)).observe(e)})();
;(()=>{const h=document.querySelector(".nav .home.hm");if(!h||!document.querySelector(".cover.dkh"))return;
const cl=v=>Math.min(1,Math.max(0,v)),sm=t=>t*t*(3-2*t);let r=0,last=-1,ready=!1;
const rl=h.querySelector(".rl");let LX=0;
const f=()=>{r=0;const vh=innerHeight,y=Math.max(0,scrollY);let p;
  if(innerWidth<810){p=last===1?(y>vh*.1?1:0):(y>vh*.2?1:0);if(p===last)return;const first=last<0||!ready;last=p;
   /* phone: scroll only decides the state; the slide itself is a timed compositor transition, so it cannot stutter while iOS scrolls */
   if(lg){lg.style.transition=first?"none":"transform .7s cubic-bezier(.65,0,.25,1)";lg.style.transform=`translate3d(${(LX*(1-p)).toFixed(2)}px,0,0)`}
   if(rl){rl.style.transition=first?"none":`opacity .45s cubic-bezier(.22,.61,.36,1) ${p?".2s":"0s"}`;rl.style.opacity=p;rl.style.filter="none"}nv&&nv.classList.toggle("np1",p>.6);
   if(first){lg&&lg.offsetWidth;requestAnimationFrame(()=>{ready=!0})}return}
  if(lg&&lg.style.transform)lg.style.transform="";if(rl&&rl.style.opacity){rl.style.opacity="";rl.style.filter=""}{const b=cl((y-10)/(Math.max(11,vh*.55)-10));p=cl((b-.1)/.5)}
  p=sm(p);if(Math.abs(p-last)<.002)return;last=p;h.style.setProperty("--np",p.toFixed(3));nv.style.setProperty("--np",p.toFixed(3));nv.classList.toggle("np1",p>.6)};
/* phone: at the very top the language switch stands in the middle of the bar, and slides to its corner as the name comes in */
const nv=h.closest(".nav"),lg=nv&&nv.querySelector(".lang");
const mx=()=>{if(!lg)return;const t=lg.style.transform;lg.style.transition="none";lg.style.transform="none";const r=lg.getBoundingClientRect();LX=innerWidth/2-(r.left+r.width/2);lg.style.transform=t;lg.offsetWidth;ready=!1};
addEventListener("scroll",()=>{r||(r=requestAnimationFrame(f))},{passive:!0});let lw=innerWidth;addEventListener("resize",()=>{if(innerWidth===lw)return;lw=innerWidth;mx();last=-1;f()});addEventListener("pageshow",()=>{cancelAnimationFrame(r);mx();last=-1;f()});document.fonts&&document.fonts.ready.then(()=>{mx();last=-1;f()});mx();f()})();

/* scroll progress line in the top bar (CSS scroll timeline; JS only where it is missing) */
(()=>{const n=document.querySelector(".nav");if(!n||n.querySelector(".prog"))return;const p=document.createElement("i");p.className="prog";p.setAttribute("aria-hidden","true");p.innerHTML="<b></b>";n.appendChild(p);
if(window.CSS&&CSS.supports("animation-timeline:scroll()"))return;const b=p.firstChild;let r=0;
const u=()=>{r=0;const m=document.documentElement.scrollHeight-innerHeight,f=m>0?Math.min(1,Math.max(0,scrollY/m)):0;b.style.transform=`translateX(${((f-1)*100).toFixed(3)}%)`;b.style.opacity=f>.012?1:f/.012};
addEventListener("scroll",()=>{r||(r=requestAnimationFrame(u))},{passive:!0});addEventListener("resize",u);addEventListener("pageshow",u);u()})();

/* hero name in capitals on one line: fit it to the measure (desktop ~74% of the width, phone the full text column) */
(()=>{const h=document.querySelector(".cover.dkh .wordmark h1"),t=h&&h.querySelector(".wm-t");if(!t)return;
const mid=h.closest(".mid");const fit=()=>{h.style.fontSize="";const W=document.documentElement.clientWidth,fs=parseFloat(getComputedStyle(h).fontSize),w=t.offsetWidth;
 if(!w||!fs)return;const pad=Math.max(16,parseFloat(getComputedStyle(mid).paddingLeft)||20),target=W<810?Math.min(W-2*pad,W*.74):W*.72;h.style.fontSize=(fs*target/w).toFixed(2)+"px";place()};
/* © sits over the name: centred over the last letter on desktop, centred over the whole name on the phone */
const cap=h.parentElement.querySelector(":scope>.cap"),wm=h;const place=()=>{if(!cap)return;if(!0){cap.style.left="50%";cap.style.translate="-50% 0";return}/* ©2026 centred above the name on every screen */
 const tn=[...h.querySelectorAll(".l2")].pop()||t,txt=tn.lastChild&&tn.lastChild.nodeType===3?tn.lastChild:tn.firstChild;if(!txt||!txt.length)return;const rg=document.createRange();rg.setStart(txt,txt.length-1);rg.setEnd(txt,txt.length);
 const r=rg.getBoundingClientRect(),b=wm.getBoundingClientRect();if(!b.width)return;const k=wm.offsetWidth/b.width,cx=((r.left+r.width/2)-b.left)*k;cap.style.translate="-50% 0";cap.style.left=cx.toFixed(1)+"px"};
let rz,lastWidth=innerWidth;addEventListener("resize",()=>{if(innerWidth===lastWidth)return;lastWidth=innerWidth;clearTimeout(rz);rz=setTimeout(fit,120)});document.fonts?document.fonts.ready.then(fit):fit();fit()})();

/* logo band: the looping copy forwards clicks to the original, so the viewer opens the right logo (motion: the ticker engine, jt) */
(()=>{const sets=[...document.querySelectorAll(".marks .mk-set")];if(sets.length<2)return;const a=[...sets[0].querySelectorAll(".mk")];
sets.slice(1).forEach(st=>[...st.querySelectorAll(".mk")].forEach((el,i)=>el.addEventListener("click",e=>{e.preventDefault();a[i]&&a[i].click()})))})();

/* hold the page still while an overlay is open (instead of overflow:hidden on <html>) */
(()=>{const H=document.documentElement,open=()=>H.classList.contains("lb-open")||H.classList.contains("fb-open")||H.classList.contains("mp-open");
const inPanel=t=>{const pnl=t&&t.closest&&t.closest(".mp-panel");return pnl&&pnl.scrollHeight>pnl.clientHeight+1?pnl:null};
document.addEventListener("wheel",e=>{if(!open())return;const p=inPanel(e.target);if(p){const up=e.deltaY<0;if((up&&p.scrollTop<=0)||(!up&&p.scrollTop+p.clientHeight>=p.scrollHeight-1))e.preventDefault();return}e.preventDefault()},{passive:!1});
document.addEventListener("touchmove",e=>{if(!open())return;if(inPanel(e.target))return;e.preventDefault()},{passive:!1});
addEventListener("keydown",e=>{if(open()&&[" ","PageDown","PageUp","ArrowDown","ArrowUp","Home","End"].includes(e.key)&&!/INPUT|TEXTAREA/.test((e.target.tagName||"")))e.preventDefault()});})();

/* in-page continuation of the viewer veil under Safari's bottom bar */
(()=>{const H=document.documentElement;if(!document.querySelector(".lb"))return;const fl=document.createElement("div");fl.className="lb-floor";fl.setAttribute("aria-hidden","true");document.body.appendChild(fl);
const place=()=>{const vh=Math.max(innerHeight,(window.visualViewport&&visualViewport.height)||0);fl.style.top=Math.round(scrollY-80)+"px";fl.style.height=Math.round(vh+360)+"px"};
let was=!1,tm=0;
const fitVeil=()=>{if(was)place()};
addEventListener("resize",fitVeil,{passive:true});
window.visualViewport?.addEventListener("resize",fitVeil,{passive:true});
new MutationObserver(()=>{const on=H.classList.contains("lb-open")||H.classList.contains("mp-open");if(on&&!was){clearTimeout(tm);place()}if(!on&&was){clearTimeout(tm);tm=setTimeout(()=>{H.classList.contains("lb-open")||H.classList.contains("mp-open")||(fl.style.height="0px")},520)}was=on}).observe(H,{attributes:!0,attributeFilter:["class"]})})();

/* "cover" transition: a block slides up over the screen before it, which holds in place (sticky), dims and steps back — the same idea as
   the hero on the home page. Project pages: the contact block covers the end of the project. Home: About covers the work + logo band,
   then Services covers About. Sticky does the holding natively; JS only drives the dim/recede through a smoothed follower.
   The shade only exists while the held screen is still visible, so it can never darken anything further down */
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const root = document.documentElement;
  const project = document.querySelector('body > main > .project.case')?.parentElement;
  const bar = document.querySelector('body > .case-nav');
  const footer = document.querySelector('body > footer.contact');
  const phone = matchMedia('(max-width:809px), (hover:none) and (pointer:coarse) and (max-height:520px)');
  const apple = CSS.supports('-webkit-touch-callout','none');
  if (project && bar && footer) {
    // The hold and the shade are scroll-driven and exist only near Contact.
    if (window.IntersectionObserver) {
      const nearby = new IntersectionObserver(([entry]) => {
        root.classList.toggle('near-contact',entry.isIntersecting);
      },{rootMargin:'0px 0px 600px'});
      nearby.observe(footer);
    } else root.classList.add('near-contact');
    // Native sticky handles both directions. The inset depends only on
    // content size. Freeze the small viewport across toolbar resizes and
    // remeasure it on width changes such as rotation or split screen.
    let width;
    const probe = document.querySelector('.viewport-probe');
    const measure = () => {
      if (!phone.matches) return;
      if (width !== innerWidth) {
        width = innerWidth;
        document.body.style.setProperty('--hold-height',(probe?.offsetHeight || innerHeight)+'px');
      }
      const block = project.offsetHeight + bar.offsetHeight + 'px';
      if (document.body.style.getPropertyValue('--project-block') !== block)
        document.body.style.setProperty('--project-block',block);
    };
    const mode = () => {
      root.classList.toggle('phone-hold',phone.matches);
      if (!phone.matches) width = undefined;
      if (phone.matches) measure();
      if (apple) {
        const tablet = !phone.matches && CSS.supports('animation-timeline:view()');
        root.classList.toggle('pcv',tablet);
        if (tablet) root.style.setProperty('--fth',Math.min(footer.offsetHeight,innerHeight)+'px');
      }
    };
    mode();
    phone.addEventListener('change',mode);
    if (window.ResizeObserver) {
      const observer = new ResizeObserver(measure);
      observer.observe(project);
      observer.observe(bar);
    }
    addEventListener('resize',() => {
      if (phone.matches && (width !== innerWidth || !window.ResizeObserver)) measure();
      else if (apple && !phone.matches) mode();
    },{passive:true});
    addEventListener('load',mode);
  }
  // The home sections move with native scrolling. Measure their resting
  // edges only when the layout changes, not while the toolbar collapses.
  const work = document.querySelector('main > .work.catalogue');
  const about = document.querySelector('main > .about');
  if (work && about) {
    const sections = [work,about];
    const probe = document.querySelector('.viewport-probe');
    let height, width;
    function layout() {
      if (!phone.matches || width !== innerWidth) {
        width = innerWidth;
        height = probe?.offsetHeight || innerHeight;
      }
      const stops = sections.map(el => Math.min(0,height - el.offsetHeight));
      // Keep the paper in document coordinates, independent of the pinned cards.
      const sheet = work.parentElement;
      const paperHeight = work.offsetHeight + 'px';
      if (sheet.style.getPropertyValue('--work-paper') !== paperHeight)
        sheet.style.setProperty('--work-paper',paperHeight);
      sections.forEach((el,i) => {
        const value = stops[i] + 'px';
        if (el.style.getPropertyValue('--stop') !== value) el.style.setProperty('--stop',value);
        if (!el.classList.contains('home-pin')) el.classList.add('home-pin');
      });
    }
    layout();
    if (window.ResizeObserver) {
      let queued = 0;
      const observer = new ResizeObserver(() => {
        if (!queued) queued = requestAnimationFrame(() => { queued = 0; layout(); });
      });
      sections.forEach(el => observer.observe(el));
    }
    function refitAtTop() {
      if (scrollY > 0) return;
      removeEventListener('scroll',refitAtTop);
      width = null;
      layout();
    }
    addEventListener('resize',() => {
      if (width !== innerWidth || !phone.matches) layout();
      else if (scrollY <= 0) refitAtTop();
      else addEventListener('scroll',refitAtTop,{passive:true});
    },{passive:true});
    addEventListener('load',layout);
    document.fonts?.ready.then(layout);
    return;
  }
  if (apple) return;
  const H=document.documentElement,nv=document.querySelector("body>.nav"),NV=new Map;
const nav=()=>{let v=0;NV.forEach(x=>v=Math.max(v,x));v>0?nv.style.setProperty("--cvd",v.toFixed(3)):nv.style.removeProperty("--cvd")};
const cover=(m,f,D,z,bar)=>{m.classList.add("cvr-h");f.classList.add("cvr-c");m.style.zIndex||(m.style.zIndex=z);f.style.zIndex=z+2;
 const dm=document.createElement("i");dm.className="cvr-dim";dm.setAttribute("aria-hidden","true");dm.style.zIndex=z+1;m.after(dm);
 let fh=1,tg=0,cc=-1,rf=0,lt=0,ft=0,on=!1,lo=-1,ln=-1;
 const ap=p=>{const sh=p>.0005&&ft>0?p*D:0,nd=p>.0005&&nv&&ft>nv.offsetHeight?p*D:0;
  if(sh!==lo){lo=sh;dm.style.opacity=sh.toFixed(3)}if(nd!==ln){ln=nd;NV.set(m,nd);nv&&nav()}
  if(p<=.0005){on&&(on=!1,m.style.transform="");return}on=!0;m.style.transform=`translate3d(0,${(-p*4).toFixed(3)}svh,0) scale(${(1-p*.065).toFixed(4)})`};
 const st=n=>{rf=0;const k=Math.min(.05,Math.max(0,(n-lt)/1e3));lt=n;let c=cc+(tg-cc)*(1-Math.exp(-k*16));Math.abs(tg-c)<6e-4&&(c=tg);cc=c;ap(c);c!==tg&&(rf=requestAnimationFrame(st))};
 const sc=()=>{
   if(bar && phone.matches){
     if(rf)cancelAnimationFrame(rf);
     rf=0;cc=-1;
     if(on){on=false;m.style.transform="";dm.style.opacity="0";NV.delete(m);nav();lo=ln=-1}
     return;
   }
   const vh=innerHeight;ft=f.getBoundingClientRect().top;tg=Math.min(1,Math.max(0,(vh-ft)/Math.min(vh,fh)));if(cc<0){cc=tg;ap(tg);return}rf?0:cc===tg?(on&&ap(cc)):(lt=performance.now(),rf=requestAnimationFrame(st))};
 // Hold the project only once the entire navigation row is on screen.
 const meas=()=>{if(bar&&phone.matches){sc();return}m.style.setProperty("--mh",(m.offsetHeight+(bar?.offsetHeight||0))+"px");fh=Math.max(1,f.offsetHeight);sc()};
 addEventListener("scroll",sc,{passive:!0});addEventListener("resize",meas);if(window.ResizeObserver){const ro=new ResizeObserver(meas);ro.observe(m);if(bar)ro.observe(bar)}addEventListener("pageshow",()=>{cc=-1;sc()});meas()};
const m=document.querySelector("body>main"),f=document.querySelector("body>footer.contact");
if(m&&f&&m.querySelector(":scope>section.project")){H.classList.add("cvr");cover(m,f,.48,0,document.querySelector("body>.case-nav"))}
})();

/* work list: a project appears once its top has passed ~80% of the screen (and anything already passed appears at once) */
(()=>{const L=[...document.querySelectorAll(".work:not(.catalogue) .list .item.rv")];if(!L.length)return;if(!window.IntersectionObserver){L.forEach(e=>e.classList.add("vis"));return}
const io=new IntersectionObserver(es=>{for(const x of es){if(x.isIntersecting||x.boundingClientRect.top<0){x.target.classList.add("vis");io.unobserve(x.target)}}},{rootMargin:"0px 0px -20% 0px"});L.forEach(e=>io.observe(e))})();

(()=>{const st=document.querySelector(".cover .status"),roll=st&&st.querySelector(".roll");if(!roll||!matchMedia("(hover:hover) and (pointer:fine)").matches)return;
const imgFor=a=>{const m=(a.getAttribute("href")||"").match(/work\/([^/]+)\//);if(!m)return null;const it=document.querySelector('.work .item[data-pid="'+m[1]+'"] img');if(!it)return null;const ss=(it.getAttribute("srcset")||"").split(",").find(entry=>entry.includes("640w"))?.trim().split(" ")[0]||it.getAttribute("src");return{src:ss,ar:(+it.getAttribute("width")||4)/(+it.getAttribute("height")||3)}};
const box=document.createElement("div");box.className="npv";box.setAttribute("aria-hidden","true");document.body.appendChild(box);
const cache={};let cur=null,on=!1,raf=0,mx=0,my=0,x=0,y=0,s=.86,ts=.86,r=0,lx=0;
function show(a){const d=imgFor(a);if(!d)return;if(cur===d.src)return;cur=d.src;box.style.setProperty("--ar",Math.max(.75,Math.min(1.6,d.ar)).toFixed(3));
  let im=cache[d.src];if(!im){im=new Image();im.decoding="async";im.alt="";im.src=d.src;cache[d.src]=im;box.appendChild(im)}
  box.querySelectorAll("img").forEach(e=>e.classList.toggle("on",e===im))}
function tick(){raf=0;const k=.16;x+=(mx-x)*k;y+=(my-y)*k;s+=(ts-s)*.14;const v=(mx-lx);lx=mx;r+=((Math.max(-8,Math.min(8,(mx-x)*.06)))-r)*.12;
  box.style.transform=`translate3d(${(x+18).toFixed(1)}px,${(y-box.offsetHeight-18).toFixed(1)}px,0) rotate(${r.toFixed(2)}deg) scale(${s.toFixed(3)})`;
  if(on||Math.abs(ts-s)>.002||Math.abs(mx-x)>.3)raf=requestAnimationFrame(tick)}
const go=()=>{raf||(raf=requestAnimationFrame(tick))};
roll.addEventListener("mouseenter",e=>{mx=x=lx=e.clientX;my=y=e.clientY;const a=roll.querySelector("a.on")||roll.querySelector("a");a&&show(a);on=!0;ts=1;box.classList.add("on");go()});
roll.addEventListener("mousemove",e=>{mx=e.clientX;my=e.clientY;const a=roll.querySelector("a.on");a&&show(a);go()});
roll.addEventListener("mouseleave",()=>{on=!1;ts=.86;box.classList.remove("on");go()});
addEventListener("scroll",()=>{if(on){on=!1;ts=.86;box.classList.remove("on");go()}},{passive:!0});
new MutationObserver(()=>{if(on){const a=roll.querySelector("a.on");a&&show(a)}}).observe(roll,{subtree:!0,attributes:!0,attributeFilter:["class"]})})();
(()=>{const w=document.querySelector(".ft-wm");if(!w)return;const f=w.parentElement;let fittedWidth;const fit=()=>{fittedWidth=f.clientWidth;w.style.fontSize="100px";const W=f.clientWidth,ww=w.getBoundingClientRect().width;if(ww>0)w.style.fontSize=(100*W/ww*.975).toFixed(2)+"px"};fit();document.fonts&&document.fonts.ready.then(fit);let t;addEventListener("resize",()=>{clearTimeout(t);if(innerWidth>809||f.clientWidth!==fittedWidth)t=setTimeout(fit,120)});
document.querySelectorAll(".ft-up").forEach(a=>a.addEventListener("click",e=>{e.preventDefault();scrollTo({top:0,behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"})}))})();
(()=>{const st=document.querySelector(".cover.dkh .crow.bottom .status"),mid=document.querySelector(".cover.dkh .mid"),cb=st&&st.parentElement;if(st&&mid){const mq=matchMedia("(max-width:809px)");const place=()=>{if(mq.matches){st.parentElement!==mid&&mid.appendChild(st)}else if(st.parentElement!==cb){cb.insertBefore(st,cb.firstChild)}};place();mq.addEventListener?mq.addEventListener("change",place):mq.addListener(place)}})();
(()=>{const r=document.querySelector(".cover .status .roll");if(!r)return;const set=()=>{const a=r.querySelector("a.on")||r.querySelector("a");if(!a)return;const w=Math.ceil(a.getBoundingClientRect().width);if(w)r.style.width=w+"px"};new MutationObserver(set).observe(r,{subtree:!0,attributes:!0,attributeFilter:["class"]});document.fonts&&document.fonts.ready.then(set);addEventListener("resize",set);set()})();
(()=>{const m=document.querySelector("main");if(!m)return;let L=[];if(m.classList.contains("cvr-h"))L.push(m);else for(const e of m.children){if(e.classList.contains("stack"))L.push(...e.children);else if(e.offsetHeight>0&&!/^(I|SCRIPT)$/.test(e.tagName))L.push(e)}const bar=document.querySelector("body>.case-nav");if(bar)L.push(bar);const f=document.querySelector("footer.contact");f&&L.push(f);const sw=document.querySelector(".service-window");sw&&L.push(sw);
L=L.filter(e=>e.offsetHeight>0&&!/^(I|SCRIPT)$/.test(e.tagName));
for(const e of L){if(getComputedStyle(e).position==="static")e.style.position="relative";e.classList.add("grs");const g=document.createElement("span");g.className="grn";g.setAttribute("aria-hidden","true");g.innerHTML="<i><b></b></i>";e.appendChild(g)}
requestAnimationFrame(()=>document.documentElement.classList.add("grn-on"))})();
(()=>{const items=[...document.querySelectorAll(".work:not(.catalogue) .list .item")];if(!items.length)return;for(const it of items){const m=it.querySelector(":scope>.media"),t=it.querySelector(":scope>.meta");m&&t&&m.appendChild(t)}
const mq=matchMedia("(hover:none),(max-width:809px)");if(!window.IntersectionObserver)return;const io=new IntersectionObserver(es=>{for(const x of es)x.target.classList.toggle("eye",mq.matches&&x.isIntersecting)},{rootMargin:"-30% 0px -30% 0px"});items.forEach(i=>io.observe(i))})();
(()=>{if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;const els=[...document.querySelectorAll(".work:not(.catalogue) .list .item .media")];if(!els.length)return;els.forEach(e=>e.classList.add("wp"));const S=els.map(e=>({e,v:0,u:0,w:-1,trg:0})),W=6.2;let raf=0,last=0,dir=1,ly=scrollY;const put=s=>{const v=s.v>.9995?1:s.v<.0005?0:s.v;if(Math.abs(v-s.w)<.0006)return;s.w=v;s.e.style.clipPath=v===1?"inset(0 0 0 0 round var(--rad))":"inset("+((1-v)*100).toFixed(2)+"% 0 0 0 round var(--rad))"};const tick=now=>{const dt=last?Math.min(.05,(now-last)/1e3):1/60;last=now;const vh=innerHeight;let busy=false;for(const s of S){const r=s.e.getBoundingClientRect();if(!r.height)continue;if(r.bottom<-vh*.5){s.v=1;s.u=0;s.trg=1;put(s);continue}if(r.top>vh*1.5){s.v=0;s.u=0;s.trg=0;put(s);continue}let f=(vh*.92-r.top)/(vh*.62);f=f<0?0:f>1?1:f;f=1-(1-f)*(1-f);const on=r.top<vh*.92&&r.bottom>0;if(dir>0){if(on)s.trg=1}else s.trg=f;if(!on&&r.top>=vh*.92)s.trg=0;const d=Math.max(s.trg,dir>0?f:0);s.u+=(W*W*(d-s.v)-2*W*s.u)*dt;s.v+=s.u*dt;if(dir>0&&s.v<f){s.v=f;if(s.u<0)s.u=0}if(s.v>1){s.v=1;s.u=0}if(s.v<0){s.v=0;s.u=0}if(Math.abs(d-s.v)<.0008&&Math.abs(s.u)<.004){s.v=d;s.u=0}else busy=true;put(s)}raf=busy?requestAnimationFrame(tick):0;if(!busy)last=0};const go=()=>{const y=scrollY;if(y!==ly){dir=y>ly?1:-1;ly=y}if(!raf){last=0;raf=requestAnimationFrame(tick)}};addEventListener("scroll",go,{passive:true});addEventListener("resize",go);go()})();


/* Work pictures: a soft progressive blur that rises from the bottom edge under the project name (three stacked layers, each blurrier and shorter, masked so the picture clears smoothly upwards) */
(()=>{document.querySelectorAll(".work:not(.catalogue) .item .media").forEach(m=>{if(m.querySelector(".pb"))return;const s=document.createElement("span");s.className="pb";s.setAttribute("aria-hidden","true");s.innerHTML="<i></i><i></i><i></i>";const meta=m.querySelector(".meta");m.insertBefore(s,meta||null)})})();

/* the picture always knows the cursor is on it: hover is worked out from the cursor position on every move and every scroll frame (the browser does not update :hover while the page scrolls under a still mouse) */
(()=>{if(!document.querySelector(".work:not(.catalogue) .list .item")||matchMedia("(hover:none)").matches)return;let x=-1,y=-1,cur=null,rq=0;const set=it=>{if(it===cur)return;cur&&cur.classList.remove("hov");cur=it;it&&it.classList.add("hov")};const chk=()=>{rq=0;if(x<0)return set(null);const el=document.elementFromPoint(x,y),m=el&&el.closest(".work .item .media");set(m?m.closest(".item"):null)};const q=()=>{rq||(rq=requestAnimationFrame(chk))};addEventListener("pointermove",e=>{if(e.pointerType!=="mouse")return;x=e.clientX;y=e.clientY;q()},{passive:true});addEventListener("scroll",q,{passive:true});window.__lenis&&window.__lenis.on("scroll",q);document.addEventListener("pointerleave",()=>{x=-1;q()});addEventListener("blur",()=>{x=-1;q()})})();

(() => {
  const view = document.querySelector('.lb');
  const project = document.querySelector('.case');
  if (!project || !view) return;
  let trigger;
  const close = view.querySelector('.x');
  const buttons = [...project.querySelectorAll('[data-lb]')];
  for (const button of buttons) {
    button.addEventListener('keydown', event => {
      if (!button.hasAttribute('aria-haspopup') || (event.key !== 'Enter' && event.key !== ' ')) return;
      event.preventDefault();
      button.click();
    });
    button.addEventListener('click', () => {
      if (!view.classList.contains('on')) return;
      trigger = button;
      close.focus({preventScroll:true});
    });
  }
  view.addEventListener('keydown', event => {
    if (event.key !== 'Tab') return;
    const visible = [...view.querySelectorAll('button')].filter(el=>el.getClientRects().length);
    const next = visible.indexOf(document.activeElement) + (event.shiftKey ? -1 : 1);
    event.preventDefault();
    visible[(next + visible.length) % visible.length]?.focus();
  });
  new MutationObserver(() => {
    if (!view.classList.contains('on') && trigger) {
      trigger.focus({preventScroll:true});
      trigger = null;
    }
  }).observe(view,{attributes:true,attributeFilter:['class']});
})();

;(() => {
  const root = document.documentElement;
  const nav = document.querySelector('body > nav.nav');
  if (!nav) return;
  const intro = document.querySelector('.cover.dkh + .statement');
  const about = document.querySelector('main > .about');
  const contact = document.querySelector('footer.contact');
  const tint = document.querySelector('meta[name="theme-color"]');
  const phone = matchMedia('(max-width:809px), (hover:none) and (pointer:coarse) and (max-height:520px)');
  const band = document.querySelector('body > .case-nav');
  let frame = 0, dark, bottom, floor;
  function refresh() {
    frame = 0;
    // The opening cover stays pinned beneath the lighter introduction.
    // Follow section boundaries, never the individual photos in the grid.
    const edge = nav.offsetHeight / 2;
    const contactTop = contact ? contact.getBoundingClientRect().top : Infinity;
    const aboutTop = about ? about.getBoundingClientRect().top : Infinity;
    const next = root.classList.contains('is-dark') ||
      !!(intro && intro.getBoundingClientRect().top > edge) ||
      aboutTop <= edge ||
      contactTop <= edge;
    // The address bar reaches the dark sections before the header does.
    const atBottom = phone.matches && (aboutTop < innerHeight || contactTop < innerHeight * .85);
    // On desktop only the canvas behind the page turns dark, for the bounce past the footer.
    const atFloor = !phone.matches && contactTop < innerHeight;
    if (atFloor !== floor) root.classList.toggle('contact-floor', floor = atFloor);
    if (next === dark && atBottom === bottom) return;
    bottom = atBottom;
    root.classList.toggle('contact-edge',bottom);
    dark = next;
    document.body.classList.toggle('nav-dark', dark);
    if (tint) tint.content = dark || bottom ? '#0c0c0c' : '#efebe4';
  }
  function queue() {
    if (!frame) frame = requestAnimationFrame(refresh);
  }
  for (const type of ['scroll', 'resize', 'pageshow', 'load']) {
    window.addEventListener(type, queue, {passive:true});
  }
  new MutationObserver(records => {
    if (records.some(r => (r.oldValue || '').split(/\s+/).includes('is-dark') !== root.classList.contains('is-dark'))) queue();
  }).observe(root, {attributes:true, attributeFilter:['class'], attributeOldValue:true});
  if (window.ResizeObserver) {
    const observer = new ResizeObserver(queue);
    observer.observe(document.body);
    observer.observe(nav);
  }
  refresh();
})();
// The centre marks the actual pointer. Only the outer ring has inertia.
(() => {
  const fine = matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference) and (forced-colors:none)');
  if (!CSS.supports('mix-blend-mode','difference') || !window.PointerEvent) return;
  const root = document.documentElement;
  const mark = document.createElement('span');
  mark.className = 'ip-pointer';
  mark.setAttribute('aria-hidden','true');
  const ring = document.createElement('i'), dot = document.createElement('i');
  ring.className = 'orbit';
  dot.className = 'point';
  ring.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg>';
  mark.append(ring,dot);
  const projects = '#projects a[data-pid], .roll a[href*="/work/"]';
  document.body.append(mark);
  const links = 'a[href],button:enabled,summary,[role="button"],[role="link"],[role="tab"],[role="switch"],[data-lb],label[for],.mp-back,.lb .stage,.fb-view';
  const native = '.lb.case-view .zm>img,input,textarea,select,[contenteditable="true"],iframe,video,dialog[open],[aria-disabled="true"],button:disabled';
  const move = (item,x,y) => { item.style.transform='translate3d('+x+'px,'+y+'px,0)' };
  let x=0,y=0,rx=0,ry=0,frame=0,last=0,visible=false,dirty=false;
  // Over the big name on the home page the ring opens into a lens. Inside it is
  // a second print of the name with the two colours swapped, seen only through
  // a round clip, so it looks the same in every browser. The point is a hole.
  const name = document.querySelector('.cover.dkh .wordmark h1');
  const lens = name && CSS.supports('clip-path','path(evenodd,"M0 0Z")') && (() => {
    const box = name.parentNode, face = document.createElement('div');
    const type = ['fontFamily','fontSize','fontWeight','fontStretch','fontOpticalSizing','fontVariationSettings','fontFeatureSettings',
      'fontKerning','letterSpacing','wordSpacing','textTransform','textRendering','lineHeight'];
    let copies, edge, left, top, zoom = 1, size = 0, open = false, radius = 0, speed = 0, waiting = false;
    face.className = 'name-lens';
    face.setAttribute('aria-hidden','true');
    const prints = () => {
      copies = [name.querySelector('.wm-t'),box.querySelector('.cap')].filter(Boolean).map(source => {
        const copy = document.createElement('span');
        copy.innerHTML = source.innerHTML;
        face.append(copy);
        return {source,copy};
      });
      box.append(face);
    };
    const place = () => {
      const outer = box.getBoundingClientRect();
      zoom = outer.width / box.offsetWidth || 1;
      size = Math.max(100,parseFloat(getComputedStyle(name).fontSize) * .88);
      edge = Math.ceil(size * 1.6);
      face.style.inset = -edge + 'px';
      for (const {source,copy} of copies) {
        const from = source.getBoundingClientRect(), look = getComputedStyle(source);
        for (const key of type) copy.style[key] = look[key];
        copy.style.left = (from.left - outer.left) / zoom + edge + 'px';
        copy.style.top = (from.top - outer.top) / zoom + edge + 'px';
      }
    };
    const settled = () => {
      const {opacity,filter} = getComputedStyle(name);
      return +opacity > .88 && (filter === 'none' || parseFloat(filter.slice(5)) < 1.2);
    };
    const locate = () => {
      const outer = box.getBoundingClientRect();
      zoom = outer.width / box.offsetWidth || 1;
      left = outer.left - edge * zoom;
      top = outer.top - edge * zoom;
    };
    const circle = (cx,cy,r) => `M${(cx-r).toFixed(2)} ${cy.toFixed(2)}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0Z`;
    const shut = () => {
      open = waiting = false;radius = speed = 0;
      face.style.visibility = 'hidden';
      mark.classList.remove('on-name','wide');
    };
    return {
      shut,
      look(under,link) {
        // Go by where the name is, not by which event arrived. While it is still
        // fading in, keep looking, so a resting pointer needs no nudge or click.
        const at = name.getBoundingClientRect(), done = name.classList.contains('done');
        const inside = !link && x >= at.left && x <= at.right && y >= at.top && y <= at.bottom && box.closest('.cover').contains(under);
        const over = inside && (done || settled());
        waiting = inside && !done;
        if (over && !copies) prints();
        if (over && (!done || (!open && !radius))) place();
        open = over;
        mark.classList.toggle('on-name',over);
        if (over || radius) locate();
      },
      // A critically damped spring: starts softly, never overshoots.
      step(time) {
        if (waiting) dirty = true;
        if (!open && !radius) return waiting;
        const goal = open ? size / 2 * (mark.classList.contains('down') ? .9 : 1) : 0, pull = open ? 15 : 19;
        for (let rest = Math.min(48,time); rest > 0; rest -= 8) {
          const t = Math.min(8,rest) / 1000;
          speed += ((goal - radius) * pull * pull - 2 * pull * speed) * t;
          radius = Math.max(0,radius + speed * t);
        }
        if (!open && radius < .6) { const more = waiting;shut();waiting = more;return more; }
        const still = Math.abs(goal - radius) < .05 && Math.abs(speed) < 1;
        if (still) { radius = goal;speed = 0; }
        mark.classList.toggle('wide',radius * zoom > 18);
        const at = v => v / zoom;
        face.style.clipPath = `path(evenodd,"${circle(at(rx-left),at(ry-top),+radius.toFixed(2))}${open ? circle(at(x-left),at(y-top),3) : ''}")`;
        face.style.visibility = 'visible';
        return !still || waiting;
      }
    };
  })();
  function hide() {
    visible=false;
    root.classList.remove('ip-point');
    mark.classList.remove('active','down','on-project');
    lens?.shut();
    cancelAnimationFrame(frame);
    frame=0;
  }
  function paint(time) {
    frame=0;
    if (!visible) return;
    if (dirty) {
      dirty=false;
      const under=document.elementFromPoint(x,y);
      if (!under || under.closest(native)) return hide();
      const link=under.closest(links);
      mark.classList.toggle('active',!!link);
      mark.classList.toggle('on-project',!!link && link.matches(projects));
      lens?.look(under,link);
    }
    const lag=mark.classList.contains('on-project') ? 32 : 76;
    const passed=Math.max(0,time-last), a=1-Math.exp(-passed/lag);
    last=time;
    rx+=(x-rx)*a; ry+=(y-ry)*a;
    let moving=true;
    if (Math.hypot(x-rx,y-ry)<.12) { rx=x; ry=y; moving=false }
    move(ring,rx,ry);
    if (lens?.step(passed)) moving=true;
    if (moving && !frame) frame=requestAnimationFrame(paint);
  }
  function queue() {
    if (frame) return;
    // After a pause the first step counts as one frame, not as the whole pause.
    last=performance.now()-8;
    frame=requestAnimationFrame(paint);
  }
  function refresh() {
    if (!visible) return;
    dirty=true;
    queue();
  }
  function track(e) {
    if (!fine.matches || e.pointerType!=='mouse' || !(e.target instanceof Element) || e.target.closest(native) ||
        e.clientX>=root.clientWidth || e.clientY>=root.clientHeight) {
      if (visible) hide();
      return;
    }
    x=e.clientX;y=e.clientY;
    if (!visible) {
      rx=x; ry=y; last=performance.now();visible=true;
      move(ring,x,y);
      root.classList.add('ip-point');
    }
    move(dot,x,y);
    dirty=true;
    queue();
  }
  document.addEventListener('pointermove',track,{passive:true,capture:true});
  document.addEventListener('pointerover',track,{passive:true,capture:true});
  document.addEventListener('pointerdown',e=>{
    if (e.pointerType!=='mouse') return hide();
    if (visible && e.button===0) { mark.classList.add('down');refresh(); }
  },true);
  window.addEventListener('pointerup',()=>{mark.classList.remove('down');refresh()},true);
  document.addEventListener('pointerout',e=>{if(!e.relatedTarget)hide()},true);
  document.addEventListener('pointercancel',hide,true);
  document.addEventListener('dragstart',hide,true);
  document.addEventListener('visibilitychange',hide);
  document.addEventListener('scroll',refresh,{capture:true,passive:true});
  window.addEventListener('blur',hide);
  window.addEventListener('pagehide',hide);
  fine.addEventListener('change',hide);
})();

/* Phones: once the page is ready, fetch and decode the pictures below in order,
   so a fast flick never runs into empty frames. */
;(() => {
  if (!matchMedia('(max-width:809px)').matches || navigator.connection?.saveData) return;
  const idle = window.requestIdleCallback ? f => requestIdleCallback(f,{timeout:1500}) : f => setTimeout(f,200);
  const run = () => {
    const queue = [...document.querySelectorAll('main img[loading="lazy"]')].filter(img => img.getClientRects().length);
    const step = () => {
      const img = queue.shift();
      if (!img) return;
      const go = () => idle(step);
      if (img.complete && img.naturalWidth) return step();
      img.addEventListener('load',go,{once:true});
      img.addEventListener('error',go,{once:true});
      img.loading = 'eager';
    };
    idle(step);
  };
  if (document.readyState === 'complete') run(); else addEventListener('load',run,{once:true});
})();

/* The browser's own bars take the viewer's tone while it is open. */
;(() => {
  const root = document.documentElement;
  const tint = document.querySelector('meta[name="theme-color"]');
  if (!tint) return;
  let before = null;
  new MutationObserver(() => {
    const open = root.classList.contains('lb-open') || root.classList.contains('mp-open');
    if (open && before === null) {
      before = tint.content;
      tint.content = getComputedStyle(root).getPropertyValue('--veil-tone').trim();
    } else if (!open && before !== null) {
      tint.content = before;
      before = null;
    }
  }).observe(root,{attributes:true,attributeFilter:['class']});
})();

/* Phones: every picture and text block glides into place when it arrives,
   from below or from above, at any scroll speed. Positions come from the
   layout, not from the moving boxes. A block is only put back once it has left
   the screen completely, so nothing on screen can ever blink. */
;(function initGlide() {
  const phone = matchMedia('(max-width:809px)');
  if (!phone.matches) {
    phone.addEventListener('change',initGlide,{once:true});
    return;
  }
  const page = document.querySelector('.case > .gallery-first, .case > .wrap');
  const units = [];
  const lines = (box,list) => [...list].forEach((el,i) => {
    el.classList.add('gl-line');
    el.style.setProperty('--i',Math.min(i,6));
  });
  if (page) {
    for (const el of page.querySelectorAll('.panel.social,.catalogue-spreads,.book,.fig:not(.va-print),.va-menu,.invitation,.tile'))
      if (!units.some(unit => unit.contains(el))) units.push(el);
    units.forEach(el => el.classList.add('gl-pic'));
    for (const el of page.querySelectorAll('.case-info')) {
      lines(el,(el.querySelector(':scope > .facade-note') || el).children);
      el.classList.add('gl-text');
      units.push(el);
    }
    for (const el of page.querySelectorAll('.flip-open,.swatches,.row .capt,.piece-label')) { el.classList.add('gl-small');units.push(el); }
  } else {
    for (const el of document.querySelectorAll('.work.catalogue .list .item')) { el.classList.add('gl-card');units.push(el); }
    const side = document.querySelector('.work.catalogue .side');
    if (side) { lines(side,side.children);side.classList.add('gl-text','gl-bare');units.push(side); }
  }
  if (!units.length) return;
  // Once a sheet is pinned the document keeps scrolling, but its cards
  // are still visible. Use the same local origin for measurement and playback.
  const surface = page ? page.closest('main') : document.querySelector('.work.catalogue');
  let boxes = [], frame = 0, was = scrollY, when = 0, pace = 0;
  const measure = () => {
    boxes = units.map(el => {
      let top = 0, node = el;
      while (node && node !== surface) { top += node.offsetTop;node = node.offsetParent; }
      if (!node && surface) top -= surface.getBoundingClientRect().top + scrollY;
      return {top,height:el.offsetHeight};
    });
  };
  const update = first => {
    frame = 0;
    const y = surface ? -surface.getBoundingClientRect().top : scrollY;
    const h = innerHeight, now = performance.now(), gap = now - when;
    pace = gap > 0 && gap < 90 ? pace * .5 + (y - was) / gap * .5 : 0;
    was = y;when = now;
    // Prewarm only the next strip of artwork. Reset beyond the actual
    // viewport so a short change of direction cannot replay the entrance.
    const lead = Math.min(235,Math.abs(pace) * 135), down = pace >= 0;
    const edge = y + h, buffer = Math.min(320,h * .48);
    units.forEach((el,i) => {
      const {top,height} = boxes[i], bottom = top + height, c = el.classList;
      if (!height) return;
      c.toggle('gl-near',top < edge + buffer && bottom > y - buffer);
      if (top >= edge + (first ? 8 : down ? 260 : 120)) { if (!c.contains('gl-below')) { c.remove('gl-on','gl-above');c.add('gl-below'); } }
      else if (bottom <= y - (first ? 0 : down ? 120 : 260)) { if (!c.contains('gl-above')) { c.remove('gl-on','gl-below');c.add('gl-above'); } }
      else if (!c.contains('gl-on') && (first || (top < edge + (down ? lead : 0) && bottom > y - Math.max(112,down ? 0 : lead)))) {
        if (first) { c.remove('gl-below','gl-above');return void c.add('gl-on','gl-still'); }
        c.remove('gl-still');
        c.toggle('gl-fast',Math.abs(pace) > 1.65);
        c.toggle('gl-back',c.contains('gl-above'));
        c.add('gl-on');
        c.remove('gl-below','gl-above');
      }
    });
  };
  const queue = () => { if (phone.matches && !frame) frame = requestAnimationFrame(() => update(false)); };
  measure();
  document.documentElement.classList.add('glide');
  update(true);
  addEventListener('scroll',queue,{passive:true});
  addEventListener('pageshow',() => { measure();queue(); });
  new ResizeObserver(() => { measure();queue(); }).observe(document.querySelector('main'));
  phone.addEventListener('change',() => {
    document.documentElement.classList.toggle('glide',phone.matches);
    if (phone.matches) { measure();update(true); }
  });
})();

/* The extra text on a project page unfolds and folds back smoothly. */
;(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  for (const details of document.querySelectorAll('.facade-note details')) {
    const summary = details.querySelector('summary');
    const body = document.createElement('div');
    body.className = 'fold';
    while (summary.nextSibling) body.append(summary.nextSibling);
    details.append(body);
    let move;
    summary.addEventListener('click',event => {
      if (still.matches || !body.animate) return;
      event.preventDefault();
      const open = !details.classList.contains('unfolded');
      const from = details.open ? body.offsetHeight : 0;
      const fade = details.open ? getComputedStyle(body.firstElementChild || body).opacity : 0;
      move?.forEach(a => a.cancel());
      details.open = true;
      details.classList.toggle('unfolded',open);
      summary.setAttribute('aria-expanded',open);
      const full = body.scrollHeight;
      const time = {duration:open ? 720 : 560,easing:'cubic-bezier(.32,.72,0,1)',fill:'both'};
      move = [body.animate([{height:from + 'px'},{height:(open ? full : 0) + 'px'}],time)];
      for (const line of body.children)
        move.push(line.animate([{opacity:fade,translate:open && !+fade ? '0 16px' : '0 0'},{opacity:open ? 1 : 0,translate:open ? '0 0' : '0 8px'}],
          {duration:open ? 640 : 260,delay:open && !+fade ? 130 : 0,easing:'cubic-bezier(.22,1,.36,1)',fill:'both'}));
      const own = move;
      own[0].finished.then(() => {
        if (own !== move) return;
        if (!open) details.open = false;
        own.forEach(a => a.cancel());
      }).catch(() => {});
    });
  }
})();

/* Phones: a little weight in the scroll. The page follows the finger with a
   soft lag, a flick has a top speed and settles sooner, so pictures and texts
   always have time to arrive. Sideways swipes, pinch, pull to refresh, forms
   and open viewers stay with the browser, and so does everything if the phone
   cannot keep a steady frame rate (low power mode). */
;(() => {
  const phone = matchMedia('(max-width:809px) and (hover:none) and (pointer:coarse), (hover:none) and (pointer:coarse) and (max-height:520px)');
  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  const root = document.documentElement, view = window.visualViewport;
  const LAG = 54, SHARE = .97, TOP = 2.2, FALL = 560, DRAG = .0004, STEP = 2.8;
  let mode = '', x0 = 0, y0 = 0, base = 0, goal = 0, pos = 0, wrote = 0, speed = 0;
  let held = false, frame = 0, last = 0, caught = false, off = false, trail = [], slow = 0, seen = 0, brake = false, end = 0;
  const sideways = '.kaylaka-strip,.mk-row';
  const measure = () => { end = Math.max(0,root.scrollHeight - innerHeight); };
  const limit = () => end;
  const clamp = v => Math.max(0,Math.min(limit(),v));
  const mine = target => !off && phone.matches && !calm.matches && !(view && view.scale > 1.01) &&
    !root.classList.contains('lb-open') && !root.classList.contains('mp-open') &&
    !(target instanceof Element && target.closest('.lb,.fb,.mp,input,textarea,select,[contenteditable]'));
  function halt() {
    cancelAnimationFrame(frame);
    frame = 0;speed = 0;brake = false;
  }
  // Recognise a deliberate right swipe on the page. Horizontal galleries
  // keep their own controls. In the logo viewer only the left edge goes back.
  const touchUI = matchMedia('(pointer:coarse)');
  // Keep only public page surfaces for a same-tab return. Never copy a form
  // or an open viewer. The preview has no scripts or interactive controls.
  const snapshotKey = 'ip-return';
  const surfaces = 'body > :is(main,nav,footer)';
  const webkit = CSS.supports('-webkit-touch-callout','none');
  let settling = null;
  function saveReturn() {
    if (!touchUI.matches || calm.matches || window !== window.top) return;
    try {
      const parts = [...document.querySelectorAll(surfaces)];
      if (parts.some(el => el.querySelector('input,textarea,form,[contenteditable]'))) return;
      const markup = parts.map(el => el.outerHTML).join('').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'');
      const data = {path:location.pathname, y:scrollY, markup, lang:root.lang,
        classes:root.className, body:document.body.className, style:document.body.style.cssText};
      const saved = JSON.parse(sessionStorage.getItem(snapshotKey) || '[]');
      sessionStorage.setItem(snapshotKey,JSON.stringify([data,...saved.filter(x=>x.path!==data.path)].slice(0,3)));
    } catch {}
  }
  // A fixed element stops above Safari's floating toolbar. Anchor the
  // preview to the document, covering the whole screen during a drag.
  function sizeReturn(layer) {
    const visible = (view?.height || innerHeight) + (view?.offsetTop || 0);
    const screenHeight = touchUI.matches && Math.abs(screen.width-innerWidth)<3 ? screen.height : 0;
    layer.style.top = Math.max(0,scrollY) + 'px';
    layer.style.height = Math.ceil(Math.max(visible,innerHeight,screenHeight)) + 'px';
  }
  function preview(gesture) {
    const layer = document.createElement('div');
    layer.className = 'return-layer';
    layer.setAttribute('aria-hidden','true');
    layer.inert = true;
    sizeReturn(layer);
    document.body.append(layer);
    try {
      const nav = window.navigation;
      const url = gesture.previous ? nav?.entries?.()[nav.currentEntry.index-1]?.url || document.referrer : gesture.fallback.href;
      const source = new URL(url);
      if (source.origin !== location.origin) return layer;
      const saved = JSON.parse(sessionStorage.getItem(snapshotKey) || '[]').find(x=>x.path===source.pathname);
      if (!saved) return layer;
      layer.style.backgroundColor = saved.classes.split(' ').includes('is-dark') ? '#0c0c0c' : '#efebe4';
      const frame = document.createElement('iframe');
      frame.setAttribute('sandbox','allow-same-origin');
      frame.tabIndex = -1;
      frame.onload = () => {
        if (!frame.isConnected) return;
        frame.contentWindow.scrollTo({top:saved.y,behavior:'instant'});
        frame.style.opacity = '1';
      };
      const base = document.createElement('base');
      base.href = source.href;
      const sheet = document.createElement('link');
      sheet.rel = 'stylesheet';
      sheet.href = document.querySelector('link[rel=stylesheet]').href;
      const html = document.createElement('html');
      html.lang = saved.lang;
      html.className = saved.classes + ' returned';
      const body = document.createElement('body');
      body.className = saved.body;
      body.style.cssText = saved.style;
      html.append(body);
      frame.srcdoc = '<!doctype html>' + html.outerHTML.replace('<body',
        '<head><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'self\' \'unsafe-inline\'; img-src \'self\' data:; font-src \'self\'">'+base.outerHTML+sheet.outerHTML+
        '<style>*{animation-play-state:paused!important;transition:none!important}html{scroll-behavior:auto!important;overflow-anchor:none}</style></head><body')
        .replace('</body>',()=>saved.markup+'</body>');
      layer.append(frame);
    } catch {}
    return layer;
  }
  function position(gesture, amount) {
    const x = Math.max(0,Math.min(innerWidth,amount));
    const progress = x / innerWidth;
    for (const el of gesture.surfaces) el.style.translate = x + 'px 0';
    if (gesture.layer) {
      gesture.layer.style.clipPath = 'inset(0 '+(innerWidth-x)+'px 0 0)';
      const frame = gesture.layer.firstChild;
      if (frame) frame.style.transform = 'scale(' + (.95 + .05 * progress) + ')';
      gesture.layer.style.setProperty('--shade',.32 * (1-progress));
    }
    if (gesture.floor) gesture.floor.style.opacity = 1-progress;
  }
  function clearMotion(g) {
    if (!g) return;
    cancelAnimationFrame(g.frame);
    clearTimeout(g.timer);
    g.layer?.remove();
    for (const el of g.surfaces || []) el.style.removeProperty('translate');
    g.floor?.style.removeProperty('opacity');
    if (settling === g) settling = null;
  }
  function settle(g,commit) {
    const go = () => {
      if (!commit) return clearMotion(g);
      if (g.close) {
        g.close.click();
        g.timer = setTimeout(()=>clearMotion(g),460);
      } else {
        g.timer = setTimeout(()=>clearMotion(g),1600);
        if (g.previous) history.back();
        else location.replace(g.fallback.href);
      }
    };
    settling = g;
    if (!g.surfaces) return go();
    const start = performance.now(), end = commit ? innerWidth : 0;
    const animate = now => {
      const t = Math.min(1,Math.max(0,(now-start)/180));
      position(g,end+(g.dx-end)*(1-t)**3);
      if (t < 1) g.frame = requestAnimationFrame(animate);
      else go();
    };
    g.frame = requestAnimationFrame(animate);
  }
  addEventListener('pagehide',()=>{clearMotion(settling);resetBack()});
  document.addEventListener('click',event=>{
    const a=event.target.closest?.('a[href]');
    if (a && !event.defaultPrevented && a.origin === location.origin &&
        a.pathname !== location.pathname && !a.target && !a.hasAttribute('data-lb')) saveReturn();
  },true);
  function resizeReturn() {
    const active = back || settling;
    if (active?.layer) sizeReturn(active.layer);
  }
  view?.addEventListener('resize',resizeReturn,{passive:true});
  addEventListener('resize',resizeReturn,{passive:true});
  addEventListener('pageshow',()=>{clearMotion(settling);resetBack();halt();mode='';held=false});
  let back = null;
  function resetBack() {
    clearMotion(back);
    back = null;
  }
  function beginBack(event) {
    resetBack();
    if (settling || !touchUI.matches || event.touches.length !== 1 || view?.scale > 1.01) return;
    const target = event.target;
    if (!(target instanceof Element) || target.closest(sideways + ',.fb,input,textarea,select,[contenteditable],video')) return;
    const {clientX:x,clientY:y} = event.touches[0];
    const dialog = target.closest('.lb.on,.mp.on');
    const edge = x <= Math.min(72,innerWidth * .18);
    if (dialog && (!edge || dialog.classList.contains('zoomed'))) return;
    const close = dialog?.querySelector('.x,.mp-x');
    const previous = window.navigation?.canGoBack ??
      (history.length > 1 && document.referrer.startsWith(location.origin + '/'));
    // Safari owns the native screen-edge transition between documents.
    if (!dialog && previous && webkit && x <= 20 && !navigator.standalone) return;
    const fallback = document.querySelector('.nav .nback');
    if (!close && !previous && !fallback) return;
    back = {x,y,close,previous,fallback,tracking:false,
      distance:edge ? 60 : Math.min(120,innerWidth * .26)};
  }
  function moveBack(event) {
    if (!back) return;
    if (event.touches.length !== 1 || !event.cancelable || view?.scale > 1.01) return resetBack();
    const dx = event.touches[0].clientX - back.x;
    const dy = Math.abs(event.touches[0].clientY - back.y);
    if (!back.tracking) {
      if (Math.max(Math.abs(dx),dy) < 8) return;
      if (dx <= dy * 1.6) return resetBack();
      halt();
      mode = 'native';
      back.tracking = true;
      if (!calm.matches) {
        back.surfaces = back.close ? [back.close.closest('.mp,.lb')] : document.querySelectorAll(surfaces);
        if (back.close) back.floor = document.querySelector('.lb-floor');
        else back.layer = preview(back);
      }
    }
    event.preventDefault();
    back.dx = Math.max(0,dx);
    if (back.surfaces) position(back,back.dx);
  }
  function finishBack(event) {
    const gesture = back;
    back = null;
    if (!gesture?.tracking) return;
    if (event.type !== 'touchend' || !event.cancelable || event.touches.length) return clearMotion(gesture);
    const dx = event.changedTouches[0].clientX - gesture.x;
    const dy = Math.abs(event.changedTouches[0].clientY - gesture.y);
    event.preventDefault();
    if (gesture.close) event.stopPropagation();
    settle(gesture,dx >= gesture.distance && dx >= dy * 1.6 && !(view?.scale > 1.01));
  }
  addEventListener('popstate',resetBack);
  addEventListener('blur',resetBack);
  function tick(now) {
    frame = 0;
    const gap = now - last, time = Math.min(24,Math.max(1,gap));
    last = now;
    // Someone else moved the page (a link, the back button): step aside.
    if (Math.abs(scrollY - wrote) > 3) { halt();mode = held ? 'native' : '';return; }
    if (gap < 120) {
      seen++;
      if (gap > 25) slow++;
      if (seen >= 45) { if (slow > 27) off = true;seen = slow = 0; }
    }
    if (!held && speed) {
      const before = speed;
      speed = speed * Math.exp(-time / (brake ? 30 : FALL)) - Math.sign(speed) * DRAG * time;
      if (before * speed <= 0) speed = 0;
      goal = clamp(goal + (before + speed) / 2 * time);
      if (goal === 0 || goal === limit()) speed = 0;
    }
    const most = STEP * time, want = (goal - pos) * (1 - Math.exp(-time / LAG));
    pos += Math.max(-most,Math.min(most,want));
    const rest = !held && !speed && Math.abs(goal - pos) < .8;
    if (rest) pos = goal;
    if (Math.abs(wrote - pos) > .25) {
      scrollTo({top:pos,behavior:'instant'});
      wrote = scrollY;
    }
    if (rest || (held && Math.abs(goal - pos) < .35)) return;
    frame = requestAnimationFrame(tick);
  }
  function run() {
    if (frame) return;
    last = performance.now() - 8;
    frame = requestAnimationFrame(tick);
  }
  document.addEventListener('touchstart',e => {
    beginBack(e);
    caught = !!frame && Math.abs(speed) > .12;
    mode = e.touches.length === 1 && mine(e.target) ? 'ask' : 'native';
    held = false;
    if (mode !== 'ask') return halt();
    // A finger on a moving page brakes it softly. The next flick takes over
    // from that speed, so there is no dead stop between two swipes.
    brake = true;
    goal = pos + (goal - pos) * .35;
    measure();
    x0 = e.touches[0].clientX;y0 = e.touches[0].clientY;
    trail = [];
  },{passive:true,capture:true});
  document.addEventListener('touchmove',e => {
    moveBack(e);
    if (mode === 'native' || !mode) return;
    const touch = e.touches[0], x = touch.clientX, y = touch.clientY;
    if (e.touches.length > 1 || !e.cancelable) { mode = 'native';held = false;return; }
    if (mode === 'ask') {
      const dx = x - x0, dy = y - y0;
      if (Math.abs(dx) > Math.abs(dy) || (dy > 0 && scrollY <= 0)) { halt();mode = 'native';return; }
      if (!dy) return;
      resetBack();
      const carry = frame && speed * dy < 0 ? speed * LAG : 0;
      mode = 'own';held = true;brake = false;
      if (!frame) pos = wrote = scrollY;
      y0 = y;speed = 0;goal = base = clamp(pos + carry);
    }
    e.preventDefault();
    goal = clamp(base + (y0 - y) * SHARE);
    trail.push([e.timeStamp,y]);
    while (trail.length > 2 && e.timeStamp - trail[0][0] > 90) trail.shift();
    run();
  },{passive:false,capture:true});
  function release(e) {
    finishBack(e);
    if (mode === 'ask' && caught && e.type === 'touchend' && e.cancelable) e.preventDefault();
    if (mode === 'own' && !e.touches.length) {
      held = false;
      const a = trail[0], b = trail[trail.length - 1];
      const span = a && b ? b[0] - a[0] : 0;
      // A finger that stopped before lifting leaves no momentum.
      speed = span > 0 && e.timeStamp - b[0] < 75 ? (a[1] - b[1]) / span : 0;
      if (Math.abs(speed) < .08) speed = 0;
      brake = false;
      // Soft ceiling: a normal flick is untouched, a hard one is held back.
      speed = TOP * Math.tanh(speed / TOP);
      run();
    }
    if (!e.touches.length) mode = '';
  }
  document.addEventListener('touchend',release,{passive:false,capture:true});
  document.addEventListener('touchcancel',release,{passive:true,capture:true});
  addEventListener('pagehide',()=>{halt();mode='';held=false;});
  addEventListener('wheel',halt,{passive:true});
  addEventListener('popstate',halt);
})();

// WebKit can restore a frozen scroll timeline independently of the page's
// scroll position. Reset the timelines on return and pin their first frame
// at the top, even when Safari does not dispatch a scroll event.
;(() => {
  const root = document.documentElement;
  const mobile = matchMedia('(max-width:809px), (pointer:coarse) and (hover:none) and (max-height:520px)');
  const home = document.querySelector('.home-page .cover.dkh');
  const bar = document.querySelector('.nav .prog b');
  if (home && root.classList.contains('back')) root.classList.add('returned');
  let topState, frozenY, restoreFrame = 0, touched = false;
  function sync() {
    const atTop = mobile.matches && scrollY <= 0;
    if (atTop !== topState) {
      root.classList.toggle('at-origin',atTop);
      topState = atTop;
    }
  }
  function resume(event) {
    if (!mobile.matches) return;
    const persisted = event.persisted;
    const back = persisted || performance.getEntriesByType('navigation')[0]?.type === 'back_forward';
    if (!back) return sync();
    if (home) root.classList.add('returned');
    touched = false;
    let target = persisted ? frozenY : undefined;
    if (target == null && !location.hash.startsWith('#p-')) {
      try { target = JSON.parse(sessionStorage.getItem('ip-back') || '{}')[location.pathname]?.y; } catch {}
    }
    function refresh() {
      if (!touched && Number.isFinite(target) && Math.abs(scrollY-target)>1)
        scrollTo({top:target,behavior:'instant'});
      sync();
      // Rebind scroll-driven animations before painting the restored view.
      root.classList.add('return-sync');
      void (home || bar || root).offsetHeight;
      root.classList.remove('return-sync');
      window.dispatchEvent(new Event('scroll'));
    }
    refresh();
    restoreFrame = requestAnimationFrame(()=>{
      if (!touched) refresh();
      restoreFrame = 0;
    });
  }
  addEventListener('pagehide',()=>{
    frozenY = scrollY;
    cancelAnimationFrame(restoreFrame);
  });
  for (const type of ['touchstart','pointerdown','wheel','keydown'])
    addEventListener(type,()=>{touched=true},{capture:true,passive:true});
  addEventListener('pageshow',resume);
  addEventListener('scroll',sync,{passive:true});
  mobile.addEventListener('change',sync);
  sync();
})();
