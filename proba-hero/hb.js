(()=>{
const cover=document.querySelector(".cover.dkh");if(!cover)return;
const root=document.documentElement;root.classList.add("hbm");
const hb=document.createElement("div");hb.className="hb";hb.setAttribute("aria-hidden","true");
cover.insertBefore(hb,cover.firstChild);
const rm=matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- WebGL (ink + chrome) ---------- */
const cv=document.createElement("canvas");cv.className="hb-in";
const gl=cv.getContext("webgl",{antialias:!1,alpha:!1,premultipliedAlpha:!1,preserveDrawingBuffer:!0});
const VS="attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
const HEAD="precision highp float;uniform vec2 R;uniform float T;uniform vec2 M;uniform vec2 V;";
const NOISE=`float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<5;i++){v+=a*n(p);p=m*p;a*=.5;}return v;}`;
const INK=HEAD+NOISE+`
void main(){
  vec2 uv=gl_FragCoord.xy/R;float as=R.x/R.y;vec2 p=(uv-.5)*vec2(as,1.);
  vec2 m=M*vec2(as,1.);vec2 d=p-m;float k=exp(-dot(d,d)*5.);
  p+=k*(vec2(-d.y,d.x)*1.1+V*1.6);
  float t=T*.06;
  vec2 q=vec2(fbm(p*1.3+t),fbm(p*1.3+vec2(5.2,1.3)-t*.8));
  vec2 r=vec2(fbm(p*1.7+3.2*q+vec2(1.7,9.2)+t*1.6),fbm(p*1.7+3.2*q+vec2(8.3,2.8)-t*1.3));
  float f=fbm(p*1.5+3.6*r);
  float fil=pow(1.-abs(2.*fbm(p*3.2+4.5*r+t)-1.),7.);
  float side=smoothstep(.05,.75,p.x/as*2.+.25*sin(T*.05))+smoothstep(.25,-.65,p.x/as*2.)*smoothstep(.05,-.45,p.y);
  float centre=smoothstep(.0,.55,length(p*vec2(.75,1.25)));
  float mask=clamp(side*.95+.12,0.,1.)*mix(.25,1.,centre)+k*.55;
  float den=(smoothstep(.42,.95,f)*1.15+fil*.75)*mask;
  float hue=smoothstep(-.35,.55,p.x/as*2.+(r.x-.5)*1.4);
  vec3 blue=vec3(.09,.25,1.),org=vec3(1.,.33,.1);
  vec3 col=mix(blue,org,hue);
  vec3 c=col*den*1.35+mix(col,vec3(1.,.93,.85),.6)*pow(max(den-.55,0.),2.)*1.4;
  c+=col*fil*mask*.25;
  c=c/(1.+c*.35);
  gl_FragColor=vec4(pow(c,vec3(.92))+vec3(.027,.027,.04),1.);
}`;
const CHROME=HEAD+`
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float sdf(vec3 p){
  p.yz*=rot(.25+M.y*.9);p.xz*=rot(T*.12+M.x*1.6);
  float t=T*.35;
  float d=length(p*vec3(1.,1.08,1.))-1.;
  d+=.16*sin(2.6*p.x+t*1.3)*sin(2.4*p.y+t)*sin(2.2*p.z+t*.7);
  d+=.045*sin(7.*p.y+t*2.1+p.x*3.);
  return d*.62;
}
vec3 nrm(vec3 p){vec2 e=vec2(.0025,0.);return normalize(vec3(sdf(p+e.xyy)-sdf(p-e.xyy),sdf(p+e.yxy)-sdf(p-e.yxy),sdf(p+e.yyx)-sdf(p-e.yyx)));}
vec3 env(vec3 d){
  float sx=M.x*.7;
  vec3 c=vec3(.01,.01,.015)*(d.y*.5+.6);
  c+=vec3(.12,.32,1.)*3.*smoothstep(.07,.0,abs(d.x-.62+sx))*smoothstep(-.4,.5,d.y);
  c+=vec3(1.,.18,.5)*2.2*smoothstep(.06,.0,abs(d.x+.58+sx))*smoothstep(-.5,.4,d.y);
  c+=vec3(1.,.55,.18)*1.6*smoothstep(.12,.0,abs(d.y-.78+M.y*.4))*smoothstep(.9,.2,abs(d.x));
  c+=vec3(.9)*.5*smoothstep(.02,.0,abs(d.x-.1+sx*1.3))*smoothstep(.0,.6,d.y);
  return c;
}
void main(){
  vec2 uv=(gl_FragCoord.xy-.5*R)/R.y;
  float as=R.x/R.y;float sc=as<.8?1.55/as*.62:1.;
  vec3 ro=vec3(0.,.06,3.4*sc),rd=normalize(vec3(uv,-1.6));
  float t=0.,d;bool hit=false;
  for(int i=0;i<72;i++){d=sdf(ro+rd*t);if(d<.0012){hit=true;break;}t+=d;if(t>9.)break;}
  vec3 bg=vec3(.027,.027,.04)+vec3(.05,.06,.12)*exp(-dot(uv-vec2(.0,-.55),uv-vec2(.0,-.55))*2.5)*.6;
  vec3 c=bg;
  if(hit){vec3 p=ro+rd*t,nn=nrm(p);vec3 rf=reflect(rd,nn);
    float fr=pow(1.-max(dot(nn,-rd),0.),3.);
    vec3 irid=.55+.45*cos(6.2831*(fr*1.2+dot(nn,vec3(.3,.5,.2))+vec3(0.,.33,.67)));
    c=env(rf)*mix(vec3(1.),irid,.55)*(.6+fr*1.6)+vec3(.012);
    c+=irid*fr*.08;}
  c=c/(1.+c*.45);
  gl_FragColor=vec4(pow(c,vec3(.9)),1.);
}`;
function prog(fs){const p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,fs]]){const sh=gl.createShader(t);gl.shaderSource(sh,s);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(sh));gl.attachShader(p,sh)}gl.bindAttribLocation(p,0,"a");gl.linkProgram(p);return{p,R:gl.getUniformLocation(p,"R"),T:gl.getUniformLocation(p,"T"),M:gl.getUniformLocation(p,"M"),V:gl.getUniformLocation(p,"V")}}
let P={};
if(gl){const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,!1,0,0);P.i=prog(INK);P.c=prog(CHROME)}

/* ---------- Glass (DOM) ---------- */
const G=document.createElement("div");G.className="gl hb-in";
const LT=[["#1d46ff",.9],["#ff2e2e",.75],["#ff9418",.7],["#1d46ff",.6]].map(([c,s])=>{const e=document.createElement("i");e.className="gl-l";e.style.setProperty("--c",c);e.style.setProperty("--s",(s*80)+"vmax");G.appendChild(e);return e});
const PN=[[.13,.44,13,40,.7,"#3a62ff"],[.24,.40,14,44,1,"#ff8a2a"],[.73,.38,14,42,.85,"#ff3434"],[.84,.47,13,40,.6,"#3a62ff"],[.92,.43,8,32,.35,"#ff9a3c"],[.5,.2,9,22,.2,"#ffffff"]].map(a=>{const e=document.createElement("b");e.className="gl-p";e.style.setProperty("--t",a[5]);G.appendChild(e);return{e,x:a[0],y:a[1],w:a[2],h:a[3],z:a[4]}});
const veil=document.createElement("div");veil.className="hb-veil";

let mode=(location.hash.slice(1)||"g");if(!["g","i","c"].includes(mode))mode="g";
const sw=document.createElement("div");sw.className="hbsw";sw.innerHTML='<button data-m="g">Стъкло</button><button data-m="i">Мастило</button><button data-m="c">Хром</button>';
document.body.appendChild(sw);sw.addEventListener("click",e=>{const b=e.target.closest("button");if(b)setMode(b.dataset.m)});
function setMode(m){mode=m;hb.replaceChildren(...(m==="g"?[G,veil]:[cv,veil]));hb.classList.remove("hb-on");requestAnimationFrame(()=>requestAnimationFrame(()=>hb.classList.add("hb-on")));
  sw.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.m===m));history.replaceState(null,"","#"+m);size();loop()}

let W=0,H=0,DPR=1,mx=.5,my=.5,sx=.5,sy=.5,vx=0,vy=0,has=!1,raf=0,last=0,t0=performance.now(),inView=!0;
function size(){const r=cover.getBoundingClientRect();W=r.width;H=r.height;
  const mob=W<810;DPR=Math.min(devicePixelRatio||1,mode==="c"?(mob?1.25:.75):(mob?1:.6));
  cv.width=Math.round(W*DPR);cv.height=Math.round(H*DPR);gl&&gl.viewport(0,0,cv.width,cv.height)}
addEventListener("pointermove",e=>{if(e.pointerType!=="mouse")return;const r=cover.getBoundingClientRect();mx=(e.clientX-r.left)/W;my=(e.clientY-r.top)/H;has=!0},{passive:!0});

function draw(t,dt){
  let ax=mx,ay=my;
  if(!has){ax=.5+.28*Math.sin(t*.21);ay=.5+.18*Math.sin(t*.29+1.3)}
  const k=Math.min(1,dt*3.2),px=sx,py=sy;sx+=(ax-sx)*k;sy+=(ay-sy)*k;
  vx+=((sx-px)/Math.max(dt,.001)*.12-vx)*Math.min(1,dt*6);vy+=((sy-py)/Math.max(dt,.001)*.12-vy)*Math.min(1,dt*6);
  const T=rm?t*.3:t;
  if(mode==="g"){
    const L=[[.2+.12*Math.sin(T*.13),.55+.12*Math.sin(T*.17)],[.78+.1*Math.sin(T*.11+2),.45+.14*Math.sin(T*.15+1)],[.62+.15*Math.sin(T*.09+4),.7+.1*Math.sin(T*.19)],[sx,sy]];
    LT.forEach((e,i)=>{e.style.transform=`translate3d(${(L[i][0]*W).toFixed(1)}px,${(L[i][1]*H).toFixed(1)}px,0)`});
    const mob=W<810;
    PN.forEach((p,i)=>{const dx=(sx-.5)*-70*p.z,dy=(sy-.5)*-40*p.z,bob=Math.sin(T*.4+i*1.7)*10*p.z,ry=(sx-.5)*-14*p.z+Math.sin(T*.25+i)*4;
      const x=mob?(p.x<.5?p.x*.6-.06:1.06-(1-p.x)*.6):p.x;
      p.e.style.setProperty("--w",(mob?p.w*2.1:p.w)+"vw");p.e.style.setProperty("--h",(mob?p.h*1.3:p.h)+"vw");
      p.e.style.transform=`perspective(900px) translate3d(${(x*W+dx).toFixed(1)}px,${(p.y*H+dy+bob).toFixed(1)}px,0) rotateY(${ry.toFixed(2)}deg) scale(${(.8+.2*p.z).toFixed(3)})`;p.e.style.zIndex=Math.round(p.z*10)});
  }else if(gl){
    const pr=mode==="i"?P.i:P.c;gl.useProgram(pr.p);gl.uniform2f(pr.R,cv.width,cv.height);gl.uniform1f(pr.T,T);
    gl.uniform2f(pr.M,sx-.5,.5-sy);gl.uniform2f(pr.V,Math.max(-1,Math.min(1,vx)),Math.max(-1,Math.min(1,-vy)));gl.drawArrays(gl.TRIANGLES,0,3)}
}
function tick(now){raf=0;const dt=Math.min(.05,last?(now-last)/1e3:.016);last=now;draw((now-t0)/1e3,dt);loop()}
function loop(){if(root.classList.contains("film"))return;const on=inView&&!document.hidden&&scrollY<H*1.1;if(on&&!raf)raf=requestAnimationFrame(tick);if(!on)last=0}
addEventListener("scroll",loop,{passive:!0});
let rz;addEventListener("resize",()=>{clearTimeout(rz);rz=setTimeout(()=>{size();loop()},120)});
document.addEventListener("visibilitychange",loop);
window.IntersectionObserver&&new IntersectionObserver(e=>{inView=e[0].isIntersecting;loop()}).observe(cover);
window.__hbFilm=m=>{root.classList.add("film");if(m!==mode)setMode(m);hb.classList.add("hb-on");return!0};
window.__hbFrame=(t,x,y,dt)=>{mx=x;my=y;has=!0;draw(t,dt||1/24)};
setMode(mode);
})();
