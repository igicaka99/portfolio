/* Home hero name, scroll effect (WebGL). Scrolling down lifts the name like a liquid: it rises unevenly,
   presses into the top edge and spreads sideways along it. The warp refracts like glass, so white splits
   into its red, green and blue, with a light blur; moving faster makes it flow and split more.
   At rest the real DOM text is shown; the canvas only takes over while the effect is visible. */
(()=>{
const cover=document.querySelector(".cover.dkh"),host=cover&&cover.querySelector(".hx"),h1=cover&&cover.querySelector(".wordmark h1.wm");
if(!host||!h1)return;
const cv=document.createElement("canvas");cv.className="wmgl";
const gl=cv.getContext("webgl",{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1,powerPreference:"high-performance"});
if(!gl)return;
const de=document.documentElement,nav=document.querySelector(".nav");

const VS="attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
const FS=`precision highp float;
uniform sampler2D T;uniform vec2 R;uniform vec4 B;uniform float Q,E,TM,K,YE,RISE,FILM,O;uniform vec3 C;
float hs(vec2 p){p=fract(p*vec2(.1031,.103));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}
float fb(vec2 p){return .62*vn(p)+.38*vn(p*2.13+7.7);}
vec2 warp(vec2 s,out vec2 rig){
  float cx=(B.x+B.z)*.5,th=B.w-B.y;
  float fl=fb(vec2(s.x/(R.x*.2),TM*.14))-.5;
  float st=Q*(.55+fl*.7);
  float e=s.y-YE,u=e,w=0.;
  if(FILM>.5&&e<FILM){float g=max(e,.35);u=FILM+FILM*log(g/FILM);w=1.-g/FILM;}
  float yp=YE+u;
  float yb=B.w-RISE;
  vec2 src=vec2(s.x,B.w-(yb-yp)/(1.+st));
  src.x=cx+(s.x-cx)/(1.+w*w*(.35+1.6*Q));
  vec2 q=s/(K*120.);
  vec2 n=vec2(fb(q+vec2(TM*.08,0.)),fb(q+vec2(4.3,-TM*.07)))-.5;
  src+=n*(Q*9.+E*22.)*K*(.3+w*1.3);
  rig=vec2(0.,RISE+th*.5*st);
  return src;
}
float tap(vec2 p){return texture2D(T,p/R).a;}
void main(){
  vec2 s=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y);
  vec2 rig;vec2 src=warp(s,rig);
  vec2 dd=(src-s)-rig;
  vec2 sp=dd*(.045+.03*Q+.08*E)+vec2(0.,(E*5.+Q*1.2)*K);
  float rb=(Q*2.2+E*3.)*K;
  float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831;
  vec3 c=vec3(0.);
  for(int i=0;i<6;i++){
    float an=float(i)*1.0472+j;vec2 o=vec2(cos(an),sin(an))*rb*(i<3?.45:1.);
    c.r+=tap(src+sp+o);c.g+=tap(src+o);c.b+=tap(src-sp+o);
  }
  c=c/6.*O;
  float a=max(c.r,max(c.g,c.b));
  gl_FragColor=vec4(C*c,a);
}`;
function sh(t,s){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return gl.getShaderParameter(o,gl.COMPILE_STATUS)?o:null}
const vs=sh(gl.VERTEX_SHADER,VS),fs=sh(gl.FRAGMENT_SHADER,FS);if(!vs||!fs)return;
const pr=gl.createProgram();gl.attachShader(pr,vs);gl.attachShader(pr,fs);gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))return;
gl.useProgram(pr);
const bf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,bf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
const al=gl.getAttribLocation(pr,"a");gl.enableVertexAttribArray(al);gl.vertexAttribPointer(al,2,gl.FLOAT,!1,0,0);
const U={};["T","R","B","Q","E","TM","K","YE","RISE","FILM","O","C"].forEach(k=>U[k]=gl.getUniformLocation(pr,k));
const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T].forEach(k=>gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE));
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
gl.uniform1i(U.T,0);
const tc=document.createElement("canvas"),tx=tc.getContext("2d");

let FSZ=100,BB=[0,0,0,0],W=0,H=0,K=1,ye=60,col=[.953,.953,.945];
function draw(){
  const r=cover.getBoundingClientRect();if(!r.width)return!1;
  const ph=innerWidth<810;K=Math.min(devicePixelRatio||1,ph?1.5:2);
  W=Math.round(r.width*K);H=Math.round(r.height*K);
  cv.width=W;cv.height=H;tc.width=W;tc.height=H;gl.viewport(0,0,W,H);
  ye=nav?Math.round(nav.getBoundingClientRect().height):60;
  de.classList.add("wmm");
  const cr=cover.getBoundingClientRect(),cs=getComputedStyle(h1),up=cs.textTransform==="uppercase";
  const m=cs.color.match(/[\d.]+/g);if(m)col=[m[0]/255,m[1]/255,m[2]/255];
  tx.clearRect(0,0,W,H);tx.font=`${cs.fontStyle} ${cs.fontWeight} ${parseFloat(cs.fontSize)*K}px ${cs.fontFamily}`;
  tx.fillStyle="#fff";tx.textBaseline="alphabetic";
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  const rg=document.createRange(),tw=document.createTreeWalker(h1,NodeFilter.SHOW_TEXT),nodes=[];
  for(let n;n=tw.nextNode();)nodes.push(n);
  for(const n of nodes){const s=n.nodeValue;if(!s.trim())continue;
    const mk=document.createElement("span");mk.style.cssText="display:inline-block;width:0;height:0;vertical-align:baseline";
    n.parentNode.insertBefore(mk,n);const bl=mk.getBoundingClientRect().bottom;mk.remove();
    for(let i=0;i<s.length;i++){const ch=s[i];if(/\s/.test(ch))continue;
      rg.setStart(n,i);rg.setEnd(n,i+1);const q=rg.getClientRects()[0];if(!q)continue;
      tx.fillText(up?ch.toUpperCase():ch,(q.left-cr.left)*K,(bl-cr.top)*K);
      x0=Math.min(x0,q.left-cr.left);x1=Math.max(x1,q.right-cr.left);y0=Math.min(y0,q.top-cr.top);y1=Math.max(y1,q.bottom-cr.top)}}
  de.classList.remove("wmm");
  BB=[x0*K,y0*K,x1*K,y1*K];FSZ=parseFloat(cs.fontSize)*K;
  gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,tc);
  return!0;
}

let ps=0,E=0,lastY=scrollY,lastT=performance.now(),raf=0,t0=lastT,idle=0,on=!1,ready=!1;
const sm=t=>t*t*(3-2*t);
function frame(now){
  raf=0;const dt=Math.min(.05,Math.max(.001,(now-lastT)/1e3));lastT=now;
  const y=scrollY,chh=H/K||innerHeight;
  const v=Math.abs(y-lastY)/dt;lastY=y;
  const p=Math.max(0,Math.min(1.2,y/chh));
  ps+=(p-ps)*(1-Math.exp(-dt*5.5));
  const et=Math.min(1,v/2400);E+=(et-E)*(1-Math.exp(-dt*(et>E?4:2)));
  let Q=ps<1e-4?0:sm(Math.min(1,ps/.72));const F=window.__wmf;if(F){Q=F[0];E=F[1]}
  const act=Q>.003||E>.004;
  if(act!==on){on=act;de.classList.toggle("glwm",on)}
  if(on&&y<chh*1.25){
    const yE=ye*K,film=(10+38*Q)*K,lift=Q*Math.max(0,(BB[1]-yE)-(BB[3]-BB[1])*.55*Q+FSZ*.26);
    gl.uniform2f(U.R,W,H);gl.uniform4f(U.B,BB[0],BB[1],BB[2],BB[3]);
    gl.uniform1f(U.Q,Q);gl.uniform1f(U.E,E);gl.uniform1f(U.TM,F&&F[3]!=null?F[3]:(now-t0)/1e3);gl.uniform1f(U.K,K);
    gl.uniform1f(U.YE,yE);gl.uniform1f(U.RISE,lift);gl.uniform1f(U.FILM,Q>.002?film:0);gl.uniform1f(U.O,1-.08*Q);
    gl.uniform3f(U.C,col[0],col[1],col[2]);
    gl.disable(gl.SCISSOR_TEST);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
    const pad=(40+40*Q+60*E)*K,sp=(BB[2]-BB[0])*.5*(.2+.9*Q);
    const x0=Math.max(0,BB[0]-pad-sp),x1=Math.min(W,BB[2]+pad+sp),yt=Math.max(0,yE-4*K),yb=Math.min(H,BB[3]-lift+pad+(BB[3]-BB[1])*.3);
    if(x1>x0&&yb>yt){gl.enable(gl.SCISSOR_TEST);gl.scissor(Math.floor(x0),Math.floor(H-yb),Math.ceil(x1-x0),Math.ceil(yb-yt));gl.drawArrays(gl.TRIANGLES,0,3)}
  }
  const moving=Math.abs(p-ps)>2e-4||E>.002||!!(F&&!F[2]);
  idle=moving?0:idle+1;
  if(idle<3)raf=requestAnimationFrame(frame);
}
const kick=()=>{if(ready&&!raf){lastT=performance.now();raf=requestAnimationFrame(frame)}};
function start(){
  if(ready)return;
  (document.fonts?document.fonts.ready:Promise.resolve()).then(()=>{
    if(!draw())return;
    host.appendChild(cv);ready=!0;lastY=scrollY;ps=Math.max(0,Math.min(1.2,scrollY/(H/K)));
    frame(performance.now());
  });
}
if(h1.classList.contains("done"))start();
else{h1.addEventListener("animationend",e=>{e.animationName==="wm-in"&&setTimeout(start,30)});setTimeout(start,3600)}
addEventListener("scroll",kick,{passive:!0});
let rt=0,lw=innerWidth;
addEventListener("resize",()=>{clearTimeout(rt);rt=setTimeout(()=>{if(!ready)return;if(innerWidth===lw&&innerWidth<810){kick();return}lw=innerWidth;draw();kick()},150)});
cv.addEventListener("webglcontextlost",e=>{e.preventDefault();ready=!1;de.classList.remove("glwm")});
})();
