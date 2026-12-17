/* Home hero: the name is redrawn in WebGL once its intro has played. Scrolling down pulls it upward:
   it defocuses like a lens, smears up toward the top edge and splits into spectral fringes (stronger while moving).
   At rest the canvas shows the exact DOM glyphs (same positions, same device pixels). */
(()=>{
const cover=document.querySelector(".cover.dkh"),host=cover&&cover.querySelector(".hx"),h1=cover&&cover.querySelector(".wordmark h1.wm");
if(!host||!h1)return;
const cv=document.createElement("canvas");cv.className="wmgl";
const gl=cv.getContext("webgl",{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1,preserveDrawingBuffer:!1});
if(!gl)return;
const de=document.documentElement;

const VS="attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
const FS=`precision highp float;
uniform sampler2D T;uniform vec2 R;uniform float S,E,DY,TM,DP,N,O;uniform vec3 C;
float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float vn(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h1(vec2(i,7.)),h1(vec2(i+1.,7.)),f);}
vec3 band(float k){
  if(k<.5)return vec3(1.,.08,.05);if(k<1.5)return vec3(1.,.62,0.);if(k<2.5)return vec3(.35,1.,.15);
  if(k<3.5)return vec3(0.,.85,1.);if(k<4.5)return vec3(.1,.25,1.);return vec3(.75,0.,1.);}
void main(){
  vec2 p=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y);p.y+=DY;
  if(N<1.5){float a=texture2D(T,p/R).a*O;gl_FragColor=vec4(C*a,a);return;}
  float wob=.7+.6*vn(p.x/(R.x*.13)+TM*.06)*vn(p.x/(R.x*.045)-TM*.04+3.);
  float L=(S*.24+E*.20)*R.y*wob;
  float rad=(S*.0075+E*.0065)*R.y;
  vec2 D=vec2(.22,1.)*(E*.05+S*.008)*R.y;
  float jit=fract(52.9829189*fract(dot(gl_FragCoord.xy+floor(fract(TM*.37)*64.)*vec2(5.588,5.588),vec2(.06711056,.00583715))));
  float steps=floor(N/6.);
  vec3 acc=vec3(0.),ws=vec3(0.);
  for(int i=0;i<48;i++){
    float fi=float(i);if(fi>=steps*6.)break;
    float k=mod(fi,6.),j=floor(fi/6.);
    float t=(j+fract(jit+k*.137))/steps;
    float an=fi*2.39996+jit*6.2831;
    vec2 o=vec2(cos(an),sin(an))*sqrt(fract(t*5.71+jit*.61+k*.29))*rad;
    o.y+=t*t*L;
    o+=D*(k/5.-.5);
    vec3 w=band(k)*exp(-t*3.);
    acc+=w*texture2D(T,(p+o)/R).a;ws+=w;
  }
  vec3 c=clamp(acc/ws*(1.+.12*S),0.,1.)*O;
  float a=max(c.r,max(c.g,c.b));
  gl_FragColor=vec4(C*c,a);
}`;
function sh(t,s){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return gl.getShaderParameter(o,gl.COMPILE_STATUS)?o:null}
const vs=sh(gl.VERTEX_SHADER,VS),fs=sh(gl.FRAGMENT_SHADER,FS);if(!vs||!fs)return;
const pr=gl.createProgram();gl.attachShader(pr,vs);gl.attachShader(pr,fs);gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))return;
gl.useProgram(pr);
const bf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,bf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
const al=gl.getAttribLocation(pr,"a");gl.enableVertexAttribArray(al);gl.vertexAttribPointer(al,2,gl.FLOAT,!1,0,0);
const U={};["T","R","S","E","DY","TM","DP","N","O","C"].forEach(k=>U[k]=gl.getUniformLocation(pr,k));
const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T].forEach(k=>gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE));
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
gl.uniform1i(U.T,0);
const tc=document.createElement("canvas"),tx=tc.getContext("2d");

let BB=[0,0,0,0],W=0,H=0,dpr=1,vh=innerHeight,ready=!1,col=[.953,.953,.945];
function draw(){
  const r=cover.getBoundingClientRect();if(!r.width)return!1;
  dpr=Math.min(2,devicePixelRatio||1);vh=innerHeight;
  W=Math.round(r.width*dpr);H=Math.round(r.height*dpr);
  cv.width=W;cv.height=H;tc.width=W;tc.height=H;gl.viewport(0,0,W,H);
  de.classList.add("wmm");
  const cr=cover.getBoundingClientRect(),cs=getComputedStyle(h1),up=cs.textTransform==="uppercase";
  const m=cs.color.match(/[\d.]+/g);if(m)col=[m[0]/255,m[1]/255,m[2]/255];
  const font=`${cs.fontStyle} ${cs.fontWeight} ${parseFloat(cs.fontSize)*dpr}px ${cs.fontFamily}`;
  tx.clearRect(0,0,W,H);tx.font=font;tx.fillStyle="#fff";tx.textBaseline="alphabetic";
  const rg=document.createRange(),tw=document.createTreeWalker(h1,NodeFilter.SHOW_TEXT);
  let bx0=1e9,by0=1e9,bx1=-1e9,by1=-1e9;
  const nodes=[];for(let n;n=tw.nextNode();)nodes.push(n);
  for(const n of nodes){const s=n.nodeValue;if(!s.trim())continue;
    const mk=document.createElement("span");mk.style.cssText="display:inline-block;width:0;height:0;vertical-align:baseline";
    n.parentNode.insertBefore(mk,n);const bl=mk.getBoundingClientRect().bottom;mk.remove();
    for(let i=0;i<s.length;i++){const ch=s[i];if(/\s/.test(ch))continue;
      rg.setStart(n,i);rg.setEnd(n,i+1);const q=rg.getClientRects()[0];if(!q)continue;
      tx.fillText(up?ch.toUpperCase():ch,(q.left-cr.left)*dpr,(bl-cr.top)*dpr);
      bx0=Math.min(bx0,q.left-cr.left);bx1=Math.max(bx1,q.right-cr.left);by0=Math.min(by0,q.top-cr.top);by1=Math.max(by1,q.bottom-cr.top)}}
  BB=[bx0*dpr,by0*dpr,bx1*dpr,by1*dpr];
  de.classList.remove("wmm");
  gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,tc);
  return!0;
}

let ps=0,E=0,lastY=scrollY,lastT=performance.now(),raf=0,t0=lastT,idle=0;
function frame(now){
  raf=0;const dt=Math.min(.05,Math.max(.001,(now-lastT)/1e3));lastT=now;
  const y=scrollY,ch=H/dpr||vh;
  const v=Math.abs(y-lastY)/dt;lastY=y;
  const p=Math.max(0,Math.min(1.2,y/ch));
  ps+=(p-ps)*(1-Math.exp(-dt*7));
  const et=Math.min(1,v/2600);E+=(et-E)*(1-Math.exp(-dt*(et>E?5:2.4)));
  let S=ps<1e-4?0:(t=>t*t*(3-2*t))(Math.min(1,ps/.62));const F=window.__wmf;if(F){S=F[0];E=F[1]}
  const k=Math.max(S,E),Nt=k<.004?1:6*Math.round(3+5*Math.min(1,k*2.5));
  const DY=Math.min(1,y/(.9*vh))*.09*vh*dpr;
  if(y<ch*1.25){
    gl.uniform2f(U.R,W,H);gl.uniform1f(U.S,S);gl.uniform1f(U.E,E);gl.uniform1f(U.DY,DY);
    gl.uniform1f(U.TM,(now-t0)/1e3);gl.uniform1f(U.DP,dpr);gl.uniform1f(U.N,Nt);gl.uniform1f(U.O,1-.18*S);
    gl.uniform3f(U.C,col[0],col[1],col[2]);
    gl.disable(gl.SCISSOR_TEST);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
    const pad=((S*.0075+E*.0065)+(E*.05+S*.008)*.6)*H+6,Lm=(S*.24+E*.2)*H*1.35;
    const x0=Math.max(0,BB[0]-pad),x1=Math.min(W,BB[2]+pad),yt=Math.max(0,BB[1]-DY-Lm-pad),yb=Math.min(H,BB[3]-DY+pad);
    if(x1>x0&&yb>yt){gl.enable(gl.SCISSOR_TEST);gl.scissor(Math.floor(x0),Math.floor(H-yb),Math.ceil(x1-x0),Math.ceil(yb-yt));gl.drawArrays(gl.TRIANGLES,0,3)}
  }
  const moving=Math.abs(p-ps)>2e-4||E>.002;
  idle=moving?0:idle+1;
  if(idle<3)raf=requestAnimationFrame(frame);
}
const kick=()=>{if(ready&&!raf){lastT=performance.now();raf=requestAnimationFrame(frame)}};

function start(){
  if(ready)return;
  (document.fonts?document.fonts.ready:Promise.resolve()).then(()=>{
    if(!draw())return;
    host.appendChild(cv);ready=!0;lastY=scrollY;ps=Math.max(0,Math.min(1.2,scrollY/(H/dpr)));
    frame(performance.now());
    requestAnimationFrame(()=>de.classList.add("glwm"));
  });
}
if(h1.classList.contains("done"))start();
else{h1.addEventListener("animationend",e=>{e.animationName==="wm-in"&&setTimeout(start,30)});setTimeout(start,3600)}
addEventListener("scroll",kick,{passive:!0});
let rt=0;
addEventListener("resize",()=>{clearTimeout(rt);rt=setTimeout(()=>{if(!ready)return;draw();kick()},120)});
cv.addEventListener("webglcontextlost",e=>{e.preventDefault();de.classList.remove("glwm")});
})();
