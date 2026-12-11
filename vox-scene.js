(function(G){
'use strict';
/* ---- Tisustory's voxel smoothing, unchanged ---- */
function voxSmooth(V,mode){const W=+V.w||16,H=+V.h||16,D=+V.d||16,str=V.v||'',PD=2,X=W+PD*2,Y=H+PD*2,Z=D+PD*2,N=X*Y*Z,id=(x,y,z)=>((y+PD)*Z+(z+PD))*X+(x+PD);
 const raw=(x,y,z)=>{if(x<0||y<0||z<0||x>=W||y>=H||z>=D)return'.';return str[(y*D+z)*W+x]||'.'};
 let f=new Float32Array(N);for(let y=0;y<H;y++)for(let z=0;z<D;z++)for(let x=0;x<W;x++)if(raw(x,y,z)!='.')f[id(x,y,z)]=1;
 const passes=mode=='smooth'?2:1;for(let ps=0;ps<passes;ps++)for(const st of[1,X,X*Z]){const g=new Float32Array(N);for(let i=st;i<N-st;i++)g[i]=f[i]*.5+(f[i-st]+f[i+st])*.25;f=g}
 const iso=.4,F=(x,y,z)=>(x<-PD||y<-PD||z<-PD||x>=W+PD||y>=H+PD||z>=D+PD)?0:f[id(x,y,z)];
 const col=(x,y,z)=>{for(let r=0;r<=2;r++)for(let dy=-r;dy<=r;dy++)for(let dz=-r;dz<=r;dz++)for(let dx=-r;dx<=r;dx++){if(Math.max(Math.abs(dx),Math.abs(dy),Math.abs(dz))!=r)continue;const k=raw(x+dx,y+dy,z+dz);if(k!='.')return k.charCodeAt(0)-48}return 0};
 const VX=new Map(),key=(x,y,z)=>((y+PD)*Z+(z+PD))*X+(x+PD);const E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
 for(let y=-PD;y<H+PD-1;y++)for(let z=-PD;z<D+PD-1;z++)for(let x=-PD;x<W+PD-1;x++){const c=[];let msk=0;for(let i=0;i<8;i++){const v=F(x+(i&1),y+(i>>2&1),z+(i>>1&1));c.push(v);if(v>=iso)msk|=1<<i}if(msk==0||msk==255)continue;
  let px=0,py=0,pz=0,n=0;for(const[a,b]of E){if((c[a]>=iso)==(c[b]>=iso))continue;const t=(iso-c[a])/(c[b]-c[a]);px+=(a&1)+((b&1)-(a&1))*t;py+=(a>>2&1)+((b>>2&1)-(a>>2&1))*t;pz+=(a>>1&1)+((b>>1&1)-(a>>1&1))*t;n++}
  const gx=(c[1]+c[3]+c[5]+c[7])-(c[0]+c[2]+c[4]+c[6]),gy=(c[4]+c[5]+c[6]+c[7])-(c[0]+c[1]+c[2]+c[3]),gz=(c[2]+c[3]+c[6]+c[7])-(c[0]+c[1]+c[4]+c[5]),gl=Math.hypot(gx,gy,gz)||1;
  VX.set(key(x,y,z),[[x+.5+px/n,y+.5+py/n,z+.5+pz/n],[-gx/gl,-gy/gl,-gz/gl]])}
 const out=[],AX=[[1,0,0],[0,1,0],[0,0,1]];
 for(let y=-PD;y<H+PD;y++)for(let z=-PD;z<D+PD;z++)for(let x=-PD;x<W+PD;x++){const a0=F(x,y,z)>=iso;for(let d=0;d<3;d++){const e=AX[d],qx=x+e[0],qy=y+e[1],qz=z+e[2];if(qx>=W+PD||qy>=H+PD||qz>=D+PD)continue;const a1=F(qx,qy,qz)>=iso;if(a0==a1)continue;
  const u=AX[(d+1)%3],v=AX[(d+2)%3];const cs=[[0,0],[1,0],[1,1],[0,1]].map(([i,j])=>VX.get(key(x-u[0]*i-v[0]*j,y-u[1]*i-v[1]*j,z-u[2]*i-v[2]*j)));if(cs.some(c=>!c))continue;
  const nd=[0,0,0];nd[d]=a0?1:-1;let P=cs.map(c=>c[0]),Nn=cs.map(c=>c[1]);const e1=[P[1][0]-P[0][0],P[1][1]-P[0][1],P[1][2]-P[0][2]],e2=[P[2][0]-P[0][0],P[2][1]-P[0][1],P[2][2]-P[0][2]];
  const cr=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]];if(cr[0]*nd[0]+cr[1]*nd[1]+cr[2]*nd[2]<0){P=[P[0],P[3],P[2],P[1]];Nn=[Nn[0],Nn[3],Nn[2],Nn[1]]}
  const sv=a0?[x,y,z]:[qx,qy,qz];out.push([P,Nn,col(...sv)])}}
 return out}

/* the same smoothing with a strength from 0 to 100: 50 matches Tisustory's Rounded (one blur pass) and 100 its Smooth (two passes) */
const voxSmoothAmt=new Function('V','amt',voxSmooth.toString().replace(/^function voxSmooth\(V,mode\)\{/,'').replace(/\}\s*$/,'').replace(
 "const passes=mode=='smooth'?2:1;for(let ps=0;ps<passes;ps++)for(const st of[1,X,X*Z]){const g=new Float32Array(N);for(let i=st;i<N-st;i++)g[i]=f[i]*.5+(f[i-st]+f[i+st])*.25;f=g}",
 "const tot=Math.max(0,Math.min(2,amt/50));let ps=0;while(ps<tot-1e-6){const a=Math.min(1,tot-ps);for(const st of[1,X,X*Z]){const g=new Float32Array(N);for(let i=st;i<N-st;i++)g[i]=f[i]*(1-.5*a)+(f[i-st]+f[i+st])*.25*a;f=g}ps+=a}"));
const smAmt=x=>typeof x==='number'?Math.max(0,Math.min(100,x)):x==='smooth'?100:x==='round'?50:0;
/* ---- helpers ---- */
const hex=c=>{const n=parseInt(String(c).slice(1),16);return[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255]};
const hsh=(a,b,c)=>{let n=a*374761393+b*668265263+c*1274126177;n=(n^(n>>>13))*1274126177;return((n^(n>>>16))>>>0)/4294967295};
function mk(W,D,H,res,pal){const w=Math.round(W*res),d=Math.round(D*res),h=Math.round(H*res),v=Array(w*d*h).fill('.');
 return{w,d,h,res,pal,v,lit:[],fill(fn){for(let b=0;b<h;b++)for(let c=0;c<d;c++)for(let a=0;a<w;a++){const k=fn((a+.5)/res,(b+.5)/res,(c+.5)/res,a,b,c);if(k!=null)v[(b*d+c)*w+a]=String.fromCharCode(48+k)}},done(x){return{w,d,h,res,pal,v:v.join(''),lit:this.lit,...(x||{})}}}}
/* ---- built-in scene pieces ---- */
const BUILT={
 desk:()=>{const m=mk(4.2,2.2,.75,16,['#c98d55','#d99a5f','#e3a86c','#a8703e','#8a5a2e','#ffd166']);
  m.fill((x,y,z,a,b,c)=>{if(y>.62)return y>.7?(hsh(a,0,c)<.12?0:(c%5===0?0:a%9===0?2:1)):3;
   if((x<.2||x>4.0)&&(z<.2||z>2.0))return 4;if(y>.5&&z>2.05&&x>.25&&x<3.95)return (x>1.8&&x<2.4&&y>.54&&y<.58)?5:3;return null});return m.done({id:'_desk'})},
 wall:night=>{const m=mk(5.4,.12,3,16,['#cfe6fb','#c3def8','#a8703e','#c88a52','#ffffff',night?'#1d2350':'#8fd3ff',night?'#2a2f66':'#a9ddff',night?'#3b3f7a':'#cdeeff',night?'#fff3b0':'#ffd166','#e0453a','#ffd166',night?'#fff6c7':'#ffffff']);
  m.lit=night?[8,11]:[];
  m.fill((x,y,z,a,b,c)=>{if(y<.12)return 2;if(y<.16)return 3;
   if(x>.5&&x<2.1&&y>1.5&&y<2.6){if(x<.58||x>2.02||y<1.58||y>2.52||Math.abs(x-1.3)<.04||Math.abs(y-2.05)<.04)return 4;
    if(Math.hypot(x-1.75,y-2.32)<.11)return 8;if(night&&hsh(a,b,7)<.035)return 11;if(!night&&((y>2.12&&y<2.2&&x>.7&&x<1.05)||(y>2.2&&y<2.26&&x>.78&&x<.98)))return 11;
    const t=(y-1.58)/.94;return t<.35?7:t<.7?6:5}
   const dx=Math.abs(x-3.55),dy=Math.abs(y-1.45);if(dx+dy<.42)return dx+dy>.36||(dx<.03&&dy<.2)||(dy<.03&&dx<.2)?10:9;
   return Math.floor(x*4)%2});return m.done({id:'_wall'+(night?'n':'d')})},
 ground:g=>{const W=Math.max(1,Math.min(16,+g.w||6)),D=Math.max(1,Math.min(16,+g.d||4)),wl=g.walls||{},WH=(wl.back||wl.left||wl.right)?Math.max(.5,Math.min(5,+wl.h||2.5)):.125;
  const sh=(c,k)=>{const n=parseInt(String(c||'#888888').slice(1),16);const f=v=>Math.max(0,Math.min(255,Math.round(v*k))).toString(16).padStart(2,'0');return'#'+f(n>>16)+f(n>>8&255)+f(n&255)};
  const pal=[g.col||'#8fcf6a',g.col2||sh(g.col,.88),sh(g.col,.72),wl.col||'#cfe6fb',sh(wl.col||'#cfe6fb',.9),sh(wl.col||'#cfe6fb',.62)];const m=mk(W,D,WH,8,pal);const t=.125,st=g.style||'plain';
  m.fill((x,y,z,a,b,c)=>{const wall=(wl.back&&z<t)||(wl.left&&x<t)||(wl.right&&x>W-t);if(wall)return y<.25?5:(Math.floor((wl.back&&z<t?x:z)*4)%2?3:4);if(y>t)return null;
   if(st==='checker')return (Math.floor(x)+Math.floor(z))%2?0:1;if(st==='wood'){if((z*2)%1<.13)return 2;return (Math.floor(z*2)+Math.floor(x*.7+z*3))%3?0:1}if(st==='grass'){const n=hsh(a,0,c);return n<.18?1:n>.93?2:0}return 0});return m.done({id:'_ground'+JSON.stringify(g)})},
 plinth:()=>{const m=mk(1.3,1.3,.14,32,['#efe3d0','#e2d2b8','#d4c09f']);
  m.fill((x,y,z)=>{const r=Math.hypot(x-.65,z-.65);return r<.63?(y>.1?0:r>.58?2:1):null});return m.done({id:'_plinth',smooth:'round'})}
};
/* ---- meshing ---- */
function meshOf(V,mode){const W=V.w,H=V.h,D=V.d,R=V.res||16,str=V.v,pal=(V.pal||[]).map(hex),lit=new Set(V.lit||[]),P=[],N=[],C=[];
 const ox=W/2,oz=D/2,tw=p=>[(p[0]-ox)/R,p[1]/R,(p[2]-oz)/R];
 const push=(ps,ns,k)=>{const col=pal[k]||[1,0,1],e=lit.has(k)?1:0;for(const i of[0,1,2,0,2,3]){P.push(...tw(ps[i]));N.push(...ns[i]);C.push(...col,e)}};
 const amt=smAmt(mode);if(amt>0){for(const[ps,ns,k]of voxSmoothAmt(V,amt))push(ps,ns,k)}
 else{const at=(x,y,z)=>x<0||y<0||z<0||x>=W||y>=H||z>=D?'.':str[(y*D+z)*W+x];
  const F=[[[1,0,0],[[1,0,0],[1,1,0],[1,1,1],[1,0,1]]],[[-1,0,0],[[0,0,1],[0,1,1],[0,1,0],[0,0,0]]],[[0,1,0],[[0,1,0],[0,1,1],[1,1,1],[1,1,0]]],[[0,-1,0],[[0,0,0],[1,0,0],[1,0,1],[0,0,1]]],[[0,0,1],[[1,0,1],[1,1,1],[0,1,1],[0,0,1]]],[[0,0,-1],[[0,0,0],[0,1,0],[1,1,0],[1,0,0]]]];
  for(let y=0;y<H;y++)for(let z=0;z<D;z++)for(let x=0;x<W;x++){const ch=str[(y*D+z)*W+x];if(!ch||ch==='.')continue;const k=ch.charCodeAt(0)-48;
   for(const[n,q]of F){if(at(x+n[0],y+n[1],z+n[2])!=='.')continue;push(q.map(o=>[x+o[0],y+o[1],z+o[2]]),[n,n,n,n],k)}}}
 return{P:new Float32Array(P),N:new Float32Array(N),C:new Float32Array(C),n:P.length/3}}
/* ---- math ---- */
const mul=(a,b)=>{const o=new Float32Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+j]*b[i*4+k];o[i*4+j]=s}return o};
const T=(x,y,z)=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1]);
const SC=k=>new Float32Array([k,0,0,0,0,k,0,0,0,0,k,0,0,0,0,1]);
const RY=a=>{const c=Math.cos(a),s=Math.sin(a);return new Float32Array([c,0,-s,0,0,1,0,0,s,0,c,0,0,0,0,1])};
const RX=a=>{const c=Math.cos(a),s=Math.sin(a);return new Float32Array([1,0,0,0,0,c,s,0,0,-s,c,0,0,0,0,1])};
const ORTHO=(l,r,b,t,n,f)=>new Float32Array([2/(r-l),0,0,0,0,2/(t-b),0,0,0,0,-2/(f-n),0,-(r+l)/(r-l),-(t+b)/(t-b),-(f+n)/(f-n),1]);
function invert(a){const o=new Float32Array(16);const b00=a[0]*a[5]-a[1]*a[4],b01=a[0]*a[6]-a[2]*a[4],b02=a[0]*a[7]-a[3]*a[4],b03=a[1]*a[6]-a[2]*a[5],b04=a[1]*a[7]-a[3]*a[5],b05=a[2]*a[7]-a[3]*a[6],b06=a[8]*a[13]-a[9]*a[12],b07=a[8]*a[14]-a[10]*a[12],b08=a[8]*a[15]-a[11]*a[12],b09=a[9]*a[14]-a[10]*a[13],b10=a[9]*a[15]-a[11]*a[13],b11=a[10]*a[15]-a[11]*a[14];
 const det=1/(b00*b11-b01*b10+b02*b09+b03*b08-b04*b07+b05*b06);
 o[0]=(a[5]*b11-a[6]*b10+a[7]*b09)*det;o[1]=(a[2]*b10-a[1]*b11-a[3]*b09)*det;o[2]=(a[13]*b05-a[14]*b04+a[15]*b03)*det;o[3]=(a[10]*b04-a[9]*b05-a[11]*b03)*det;
 o[4]=(a[6]*b08-a[4]*b11-a[7]*b07)*det;o[5]=(a[0]*b11-a[2]*b08+a[3]*b07)*det;o[6]=(a[14]*b02-a[12]*b05-a[15]*b01)*det;o[7]=(a[8]*b05-a[10]*b02+a[11]*b01)*det;
 o[8]=(a[4]*b10-a[5]*b08+a[7]*b06)*det;o[9]=(a[1]*b08-a[0]*b10-a[3]*b06)*det;o[10]=(a[12]*b04-a[13]*b02+a[15]*b00)*det;o[11]=(a[9]*b02-a[8]*b04-a[11]*b00)*det;
 o[12]=(a[5]*b07-a[4]*b09-a[6]*b06)*det;o[13]=(a[0]*b09-a[1]*b07+a[2]*b06)*det;o[14]=(a[13]*b01-a[12]*b03-a[14]*b00)*det;o[15]=(a[8]*b03-a[9]*b01+a[10]*b00)*det;return o}
/* ---- renderer ---- */
const DESK_Y=.75,DESK_W=4.2,DESK_D=2.2;
function Renderer(cv,opt){opt=opt||{};this.cv=cv;const gl=this.gl=cv.getContext('webgl',{antialias:false,alpha:true,premultipliedAlpha:false,preserveDrawingBuffer:!!opt.preserve});if(!gl)throw new Error('WebGL is not available');
 const shd=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o};
 const prg=(v,f)=>{const p=gl.createProgram();gl.attachShader(p,shd(gl.VERTEX_SHADER,v));gl.attachShader(p,shd(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);return p};
 this.PR=prg(`attribute vec3 aP,aN;attribute vec4 aC;uniform mat4 uM,uVP;varying vec3 vN,vW;varying vec4 vC;void main(){vec4 w=uM*vec4(aP,1.);vW=w.xyz;vN=mat3(uM)*aN;vC=aC;gl_Position=uVP*w;}`,
 `precision mediump float;varying vec3 vN,vW;varying vec4 vC;uniform vec3 uSun,uSunC,uAmb,uPickC;uniform vec3 uLP[8],uLC[8];uniform float uLR[8];uniform float uPick,uSel;
 void main(){if(uPick>.5){gl_FragColor=vec4(uPickC,1.);return;}vec3 n=normalize(vN);float sky=.5+.5*n.y;vec3 c=vC.rgb*(uAmb*(.65+.35*sky)+uSunC*max(dot(n,uSun),0.));
 for(int i=0;i<8;i++){vec3 L=uLP[i]-vW;float d=max(length(L),.001);float f=clamp(1.-d/max(uLR[i],.01),0.,1.);c+=vC.rgb*uLC[i]*(max(dot(n,L/d),0.)*.85+.15)*f*f*1.6;}if(vC.a>.5)c=mix(c,vC.rgb*1.1,.85);c+=uSel*vec3(.18,.14,0.);gl_FragColor=vec4(c,1.);}`);
 this.SPR=prg(`attribute vec2 aQ;uniform mat4 uVP;uniform vec3 uC;uniform vec2 uS;varying vec2 vQ;void main(){vQ=aQ;gl_Position=uVP*vec4(uC.x+aQ.x*uS.x,uC.y,uC.z+aQ.y*uS.y,1.);}`,
 `precision mediump float;varying vec2 vQ;uniform float uA;void main(){float r=length(vQ);if(r>1.)discard;gl_FragColor=vec4(.2,.1,.05,uA*(1.-r*r));}`);
 this.qb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.qb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,1,1,-1,-1,1,1,-1,1]),gl.STATIC_DRAW);
 this.cache=new Map();this.built={}}
Renderer.prototype.mesh=function(V,mode){const gl=this.gl,key=(V.id||'?')+'|'+(mode||''),ver=(V.ver||0)+':'+V.v.length+':'+V.w+'x'+V.h+'x'+V.d+':'+(V.pal||[]).join()+':'+(V.lit||[]).join();let e=this.cache.get(key);
 if(e&&e.ver===ver){this.cache.delete(key);this.cache.set(key,e);return e}if(e)for(const b of[e.p,e.nn,e.c])gl.deleteBuffer(b);
 const m=meshOf(V,mode),buf=a=>{const o=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,o);gl.bufferData(gl.ARRAY_BUFFER,a,gl.STATIC_DRAW);return o};
 e={ver,p:buf(m.P),nn:buf(m.N),c:buf(m.C),n:m.n};this.cache.delete(key);this.cache.set(key,e);while(this.cache.size>48){const[k0,e0]=this.cache.entries().next().value;for(const b of[e0.p,e0.nn,e0.c])gl.deleteBuffer(b);this.cache.delete(k0)}return e};
Renderer.prototype.builtin=function(k,arg){const id=k+(typeof arg==='object'?JSON.stringify(arg):(arg?1:0));return this.built[id]||(this.built[id]=BUILT[k](arg))};
// an item's light: its own settings, or by default any model with glowing colours lights the scene at night
const lightOf=it=>it.light?it.light:((it.V&&(it.V.lit||[]).length)?{on:true,col:'#ffc873',str:1,range:2.4,always:false}:null);
// where the light comes from: the middle of the model's glowing blocks (the bulb), in model units
const LCC=new WeakMap();function litCentre(V){let c=LCC.get(V);if(c&&c.k===V.v.length+':'+(V.lit||[]).join())return c.p;const lit=new Set((V.lit||[]).map(i=>String.fromCharCode(48+i)));let sx=0,sy=0,sz=0,n=0;
 if(lit.size)for(let y=0;y<V.h;y++)for(let z=0;z<V.d;z++)for(let x=0;x<V.w;x++)if(lit.has(V.v[(y*V.d+z)*V.w+x])){sx+=x+.5;sy+=y+.5;sz+=z+.5;n++}
 const R=V.res||16,p=n?[(sx/n-V.w/2)/R,sy/n/R,(sz/n-V.d/2)/R]:[0,V.h/R*.85,0];LCC.set(V,{k:V.v.length+':'+(V.lit||[]).join(),p});return p}
const surfOf=(it,V)=>smAmt(it.surf!=null&&it.surf!==''?it.surf:(V.sm!=null?V.sm:V.smooth));
Renderer.prototype.camera=function(scene,cam){const cv=this.cv,a=cv.width/cv.height;let cen,hh;
 if(scene.preset==='room'){cen=[2.1,1.05,.6];hh=1.62}
 else if(scene.preset==='free'){const g=scene.ground||{},W=+g.w||6,D=+g.d||4,wl=g.walls||{},wh=(wl.back||wl.left||wl.right)?(+wl.h||2.5):.6;cen=[W/2,Math.min(1.2,wh*.35),D/2];hh=Math.max(1.2,Math.hypot(W,D)*.42+.3,wh*.6+.4)}
 else if(scene.preset==='sticker'){const V=scene.items[0]&&scene.items[0].V;const w=V?V.w/V.res:1,h=V?V.h/V.res:.1,d=V?V.d/V.res:1;cen=[0,h/2,0];hh=Math.max(d/2,w/2/a)*1.04+.01}
 else{const V=scene.items[0]&&scene.items[0].V,s=(scene.items[0]&&scene.items[0].s)||1;const w=V?V.w/V.res*s:1,h=V?V.h/V.res*s:1,d=V?V.d/V.res*s:1;const pb=scene.noPlinth?0:.14*plk(scene);cen=[0,pb+h/2,0];hh=Math.max(.3,Math.max(h*.62+.25,Math.hypot(w,d)*.5*Math.max(1,1/a)+.2))}
 hh/=(cam.zoom||1);const view=mul(mul(RX(cam.pitch),RY(cam.yaw)),T(-cen[0],-cen[1],-cen[2]));this.VP=mul(ORTHO(-hh*a,hh*a,-hh,hh,-50,50),view);return this.VP};
const plk=scene=>{const it=scene.items[0],V=it&&it.V;return V?Math.max(.35,Math.max(V.w,V.d)/V.res*(it.s||1)*1.2/1.3):1};
Renderer.prototype.itemM=function(scene,it,i,t){const hop=it._hop?Math.sin(Math.min(1,(t-it._hop)/280)*Math.PI)*.12:0,s=it.s||1;
 if(scene.preset==='room')return mul(mul(T(it.x,DESK_Y+hop,it.z),RY(it.r||0)),SC(s));
 if(scene.preset==='free')return mul(mul(T(it.x,.125+(+it.y||0)+hop,it.z),RY(it.r||0)),SC(s));const base=scene.noPlinth||scene.preset==='sticker'?0:.14*plk(scene);return mul(mul(T(0,base+hop,0),RY(it.r||0)),SC(s))};
Renderer.prototype.draw=function(scene,cam,o){o=o||{};const gl=this.gl,cv=this.cv,t=performance.now();this.camera(scene,cam);gl.viewport(0,0,cv.width,cv.height);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);
 const bg=o.pick?[0,0,0,1]:scene.transparent?[0,0,0,0]:(()=>{const c=hex(scene.bg||'#efe3d0');return[...c,1]})();gl.clearColor(...bg);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 const night=!!scene.night,P=this.PR;gl.useProgram(P);const u=n=>gl.getUniformLocation(P,n);gl.uniformMatrix4fv(u('uVP'),false,this.VP);
 const sun=night?[.2,.6,.4]:[-.45,.75,.55],sl=Math.hypot(...sun);gl.uniform3fv(u('uSun'),sun.map(v=>v/sl));gl.uniform3fv(u('uSunC'),night?[.12,.14,.3]:[.62,.58,.5]);gl.uniform3fv(u('uAmb'),night?[.22,.22,.42]:[.6,.62,.68]);
 const LP=[],LC=[],LR=[];scene.items.forEach((it,k)=>{if(LP.length>=24||!it.V)return;const lt=lightOf(it);if(!lt||!lt.on||(!night&&!lt.always))return;const M=this.itemM(scene,it,k,t),c=litCentre(it.V),sc=it.s||1;
  const x=c[0]*sc,y=c[1]*sc,z=c[2]*sc,ca=Math.cos(it.r||0),sa=Math.sin(it.r||0);LP.push(M[12]+x*ca+z*sa,M[13]+y,M[14]-x*sa+z*ca);const col=hex(lt.col||'#ffc873'),st=+lt.str||1;LC.push(col[0]*st,col[1]*st,col[2]*st);LR.push(+lt.range||2.4)});
 while(LP.length<24){LP.push(0,-999,0);LC.push(0,0,0);LR.push(1)}
 gl.uniform3fv(u('uLP'),LP);gl.uniform3fv(u('uLC'),LC);gl.uniform1fv(u('uLR'),LR);
 const draw=(V,mode,M,pick,pc,sel)=>{const m=this.mesh(V,mode);gl.useProgram(P);gl.uniformMatrix4fv(u('uM'),false,M);gl.uniform1f(u('uPick'),pick?1:0);gl.uniform3fv(u('uPickC'),pc||[0,0,0]);gl.uniform1f(u('uSel'),sel||0);
  for(const[n,b,s]of[['aP',m.p,3],['aN',m.nn,3],['aC',m.c,4]]){const l=gl.getAttribLocation(P,n);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,s,gl.FLOAT,false,0,0)}gl.drawArrays(gl.TRIANGLES,0,m.n)};
 const room=scene.preset==='room';
 const free=scene.preset==='free';
 if(room){draw(this.builtin('wall',night),'',T(DESK_W/2,0,-.06),o.pick);draw(this.builtin('desk'),'',T(DESK_W/2,0,DESK_D/2),o.pick)}
 else if(free){const g=scene.ground||{};draw(this.builtin('ground',g),'',T((+g.w||6)/2,0,(+g.d||4)/2),o.pick)}
 else if(!scene.noPlinth&&scene.preset!=='sticker')draw(this.builtin('plinth'),'round',SC(plk(scene)),o.pick);
 if(!o.pick&&scene.preset!=='sticker'){gl.useProgram(this.SPR);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);const l=gl.getAttribLocation(this.SPR,'aQ');gl.bindBuffer(gl.ARRAY_BUFFER,this.qb);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,2,gl.FLOAT,false,0,0);
  gl.uniformMatrix4fv(gl.getUniformLocation(this.SPR,'uVP'),false,this.VP);gl.uniform1f(gl.getUniformLocation(this.SPR,'uA'),night?.25:.3);
  scene.items.forEach(it=>{if(!it.V)return;const s=it.s||1,y=room?DESK_Y:free?.125:(scene.noPlinth?0:.14*plk(scene));gl.uniform3fv(gl.getUniformLocation(this.SPR,'uC'),[room||free?it.x:0,y+.003,room||free?it.z:0]);gl.uniform2fv(gl.getUniformLocation(this.SPR,'uS'),[it.V.w/it.V.res*.62*s,it.V.d/it.V.res*.62*s]);gl.drawArrays(gl.TRIANGLES,0,6)});
  gl.disableVertexAttribArray(l);gl.depthMask(true);gl.disable(gl.BLEND)}
 scene.items.forEach((it,i)=>{if(it.V)draw(it.V,surfOf(it,it.V),this.itemM(scene,it,i,t),o.pick,[(i+1)/255,0,0],o.sel===i?.6+.4*Math.sin(t/180):0)})};
Renderer.prototype.pick=function(scene,cam,cx,cy){const r=this.cv.getBoundingClientRect(),px=Math.floor((cx-r.left)/r.width*this.cv.width),py=this.cv.height-1-Math.floor((cy-r.top)/r.height*this.cv.height);
 this.draw(scene,cam,{pick:true});const d=new Uint8Array(4);this.gl.readPixels(px,py,1,1,this.gl.RGBA,this.gl.UNSIGNED_BYTE,d);return d[0]-1};
Renderer.prototype.deskPoint=function(scene,cam,cx,cy){this.camera(scene,cam);const r=this.cv.getBoundingClientRect(),nx=(cx-r.left)/r.width*2-1,ny=1-(cy-r.top)/r.height*2,inv=invert(this.VP);
 const un=z=>{const v=[nx,ny,z,1],o=[0,0,0,0];for(let i=0;i<4;i++)for(let k=0;k<4;k++)o[i]+=inv[k*4+i]*v[k];return o.map(q=>q/o[3])};const PY=scene.preset==='free'?.125:DESK_Y,a=un(-1),b=un(1),t=(PY-a[1])/(b[1]-a[1]);return[a[0]+(b[0]-a[0])*t,a[2]+(b[2]-a[2])*t]};
G.VoxRT={voxSmooth,meshOf,Renderer,mk,hsh,DESK_W,DESK_D,DESK_Y};
})(window);

(function(){
'use strict';
const DATA={"scene":{"preset":"room","night":false,"bg":"#fff7ec","transparent":true,"noPlinth":false,"items":[{"m":0,"x":0.45,"z":0.45,"r":0,"s":1,"light":{"on":true,"col":"#ffd98a","str":1,"range":3,"always":false},"hot":{"link":"","text":"学习灯 Study lamp. Keep studying!"}},{"m":1,"x":1.45,"z":0.55,"r":0.15,"s":1,"hot":{"link":"#library","text":"","newTab":false}},{"m":2,"x":2.25,"z":1.35,"r":-0.2,"s":1,"hot":{"link":"#notebook","text":"","newTab":false}},{"m":3,"x":3.05,"z":0.55,"r":0,"s":1,"hot":{"link":"#practice","text":"","newTab":false}},{"m":4,"x":3.35,"z":1.55,"r":0.4,"s":1,"hot":{"link":"","text":"喝杯茶 Tea break!"}},{"m":5,"x":3.85,"z":0.5,"r":0,"s":1,"hot":{"link":"","text":"植物 A little plant"}},{"m":6,"x":1,"z":1.6,"r":2.6,"s":1,"hot":{"link":"#shop","text":"","newTab":false}}]},"models":[{"id":"0pi1thf","w":19,"h":32,"d":16,"res":32,"pal":["#3f9be0","#2f7fc0","#2b2340","#f2604a","#c94a36","#fff6c0"],"lit":[5],"v":".{1o}1{6}.{c}1{8}.{a}1{a}.{9}1{a}.{8}1{b}.{8}1{b}.{9}1{a}.{9}1{a}.{a}1{8}.{c}1{6}.{3j}0{6}.{c}0{8}.{a}0{a}.{9}0{a}.{8}0{b}.{8}0{b}.{9}0{a}.{9}0{a}.{a}0{8}.{c}0{6}.{3j}0{6}.{c}0{8}.{a}0{a}.{9}0{a}.{8}0{b}.{8}0{b}.{9}0{a}.{9}0{a}.{a}0{8}.{c}0{6}.{56}2.{h}222.{g}222.{h}2.{6u}2.{h}222.{g}222.{h}2.{6u}2.{h}222.{g}222.{h}2.{6u}2.{h}222.{g}222.{h}2.{6u}2.{h}222.{g}222.{h}2.{6u}2.{h}222.{g}222.{h}2.{6u}2.{h}222.{g}222.{h}2.{6u}2.{h}222.{g}222.{h}2.{6u}2.{h}222.{g}222.{h}2.{6u}2.{h}222.{g}222.{h}2.{6u}2.{h}222.{g}222.{h}2.{6u}2.{h}222.{g}222.{h}2.{6u}2.{h}222.{g}222.{h}2.{6u}2.{h}222.{g}222.{h}2.{6u}2.{h}222.{g}222.{h}2.{6u}2.{h}222.{g}222.{h}2.{6v}2.{i}22.{h}22.{h}2.{6v}2.{h}2{4}.{f}2{4}.{g}2.{6v}22.{g}2{4}.{f}2{4}.{g}22.{6v}2.{g}2{5}.{e}2{5}.{g}2.{6v}22.{g}2{4}.{f}2{4}.{g}22.{4s}33.{f}3{6}.{c}33.{4}33.{b}3.{6}3.{d}255.{e}2{4}55.{d}2{4}55.{f}255.{e}3.{6}3.{b}33.{4}33.{c}3{6}.{f}33.{33}3{4}.{d}3{8}.{b}33.{4}33.{b}3..25..3.{b}3.2255.3.{b}3.2255.3.{b}3..25..3.{b}33.{4}33.{b}3{8}.{d}3{4}.{43}3{6}.{c}333..333.{b}33.55.33.{b}3.5255.3.{b}3.5255.3.{b}33.55.33.{b}333..333.{c}3{6}.{4m}3{4}.{e}3{6}.{c}33.{4}33.{b}33.{4}33.{b}33.{4}33.{b}33.{4}33.{c}3{6}.{e}3{4}.{56}3{4}.{e}33..33.{d}3.{4}3.{d}3.{4}3.{d}33..33.{e}3{4}.{5q}44.{g}4{4}.{e}44..44.{d}44..44.{e}4{4}.{g}44.{6a}44.{g}4{4}.{f}4{4}.{g}44.{bp}","rle":1,"smooth":"round","sm":50},{"id":"78c3zo3","w":21,"h":8,"d":14,"res":32,"pal":["#3f9be0","#2f7fc0","#ffd166","#e0b040","#e0679a","#c4527f","#fffdf2"],"lit":[],"v":"10{i}6.10{i}6.10{i}6.10{i}6.10{i}6.10{i}6.10{i}6.10{i}6.10{i}6.10{i}6.10{i}6.10{i}6.10{i}6.{m}10{i}6.10{i}6.10{i}6.10{i}6.10{i}6.10{i}6.10{i}6.10{i}6.10{i}6.10{i}6.10{i}6.10{i}6.10{i}6.{m}10{i}6.10{i}6.10{i}6.10{i}6.10{i}6.10{i}6.10{i}6.10{i}6.10{i}6.10{i}6.10{i}6.10{i}6.10{i}6.{18}32{i}..32{i}..32{i}..32{i}..32{i}..32{i}..32{i}..32{i}..32{i}..32{i}..32{i}..32{i}.{18}32{i}..32{i}..32{i}..32{i}..32{i}..32{i}..32{i}..32{i}..32{i}..32{i}..32{i}..32{i}.{17}54{h}6..54{h}6..54{h}6..54{h}6..54{h}6..54{h}6..54{h}6..54{h}6..54{h}6..54{h}6..54{h}6..54{h}6.{18}54{h}6..54{h}6..54{h}6..54{h}6..54{h}6..54{h}6..54{h}6..54{h}6..54{h}6..54{h}6..54{h}6..54{h}6.{18}54{h}6..54{h}6..54{h}6..54{h}6..54{h}6..54{h}6..54{h}6..54{h}6..54{h}6..54{h}6..54{h}6..54{h}6.{n}","rle":1,"smooth":"","sm":0},{"id":"xpt2mqz","w":26,"h":2,"d":19,"res":32,"pal":["#7cc3f2","#4f9fd6","#ffffff","#f2604a","#a86c3e","#f1c48a","#ffd166","#8d5a34","#fdf8ec"],"lit":[],"v":"8{dq}110{o}110{o}110{5}2{f}0{4}110{5}2223{9}2220{4}110{5}2{f}0{4}110{5}2{f}0{4}110{o}110{a}2{5}0{9}110{9}27{4}220{8}110{8}27{7}20{7}110{8}2776667720{7}110{7}2445{4}4420{7}110{7}24445554420{7}110{8}2445544420{7}110{8}24{6}220{7}110{9}22444220{8}110{b}2220{a}110{o}110{o}","rle":1,"smooth":"","sm":0},{"id":"hefy42z","w":8,"h":15,"d":8,"res":32,"pal":["#8f6bf0","#7458d6","#ffd166","#f2604a","#3cc08f","#2b2340"],"lit":[],"v":".{a}0{4}...0{6}..0{6}..0{6}..0{6}...0{4}.{k}0{4}...0.{4}0..0.{4}0..0.{4}0..0...00...0{4}.{k}0{4}...0.{4}0..0.{4}0..0.{4}0..0...00...0{4}.{k}0{4}...0.{4}0..0.{4}0..0.{4}0..0...00...0{4}.{k}0{4}...0.{4}0..0.{4}0..0.{4}0..0...00...0{4}.{k}0{4}...0.{4}0..0.{4}0..0.{4}0..0...00...0{4}.{k}1{4}...1.{4}1..1.{4}1..1.{4}1..1...11...1{4}.{k}1{4}...1.{4}1..1.{4}1..1.{4}1..1...11...1{4}.{l}44.{5}24.{6}2.{9}33.{6}3.{u}44.{5}24.{6}2.{9}33.{6}3.{u}44.{5}24.{6}2.{9}33.{6}3.{u}44.{5}24.{6}2.{9}55.{6}5.{u}44.{5}54.{6}5.{1c}55.{6}5.{30}","rle":1,"smooth":"round","sm":50},{"id":"o4nlwkv","w":12,"h":8,"d":8,"res":32,"pal":["#ffffff","#22a77e","#8d5a34"],"lit":[],"v":".{e}0{4}.{7}0{6}.{6}0{7}.{5}0{7}.{5}0{6}.{7}0{5}.{8}00.{l}0{4}.{7}0.{4}0.{6}0.{5}0.{5}0.{5}0.{5}0.{4}0.{7}0..00.{8}00.{l}0{4}.{7}0.{4}0.{6}0.{5}0.{5}0.{5}00.{4}0.{4}0.{7}0..00.{8}00.{l}1{4}.{7}1.{4}1.{6}1.{5}1.{5}1.{5}10.{4}1.{4}1.{7}1..11.{8}11.{l}0{4}.{7}0.{4}0.{6}0.{5}0.{5}0.{5}00.{4}0.{4}0.{7}0..00.{8}00.{l}0{4}.{7}0.{4}0.{6}0.{5}0.{5}0.{5}00.{4}0.{4}0.{7}0..00.{8}00.{l}0{4}.{7}02{4}0.{6}02{5}0.{5}02{5}0.{5}02{4}0.{7}02200.{8}00.{2v}","rle":1,"smooth":"round","sm":50},{"id":"a6un7fc","w":16,"h":26,"d":16,"res":32,"pal":["#e0533e","#c8452f","#22a77e","#3cc08f","#2c8a5f","#6a4a2c"],"lit":[],"v":".{1y}0{4}.{b}0{6}.{9}0{8}.{8}0{8}.{8}0{8}.{8}0{8}.{9}0{6}.{b}0{4}.{3v}0{6}.{9}0{8}.{8}0{8}.{8}0{8}.{8}0{8}.{8}0{8}.{8}0{8}.{9}0{6}.{3u}0{6}.{9}0{8}.{8}0{8}.{8}0{8}.{8}0{8}.{8}0{8}.{8}0{8}.{9}0{6}.{3g}00.{c}0{6}.{9}0{8}.{8}0{8}.{7}0{a}.{6}0{a}.{7}0{8}.{8}0{8}.{9}0{6}.{c}00.{32}00.{c}0{6}.{9}0{8}.{8}0{8}.{7}0{a}.{6}0{a}.{7}0{8}.{8}0{8}.{9}0{6}.{c}00.{31}0{4}.{b}0{6}.{9}0{8}.{7}0{a}.{6}0{a}.{6}0{a}.{6}0{a}.{7}0{8}.{9}0{6}.{b}0{4}.{30}0{4}.{b}0{6}.{9}0{8}.{7}0{a}.{6}0{a}.{6}0{a}.{6}0{a}.{7}0{8}.{9}0{6}.{b}0{4}.{30}0{4}.{a}0{8}.{8}0{8}.{7}0{a}.{6}0{a}.{6}0{a}.{6}0{a}.{7}0{8}.{8}0{8}.{a}0{4}.{2z}1{6}.{9}1{8}.{7}1{a}.{6}1{a}.{6}1{a}.{6}1{a}.{6}1{a}.{6}1{a}.{7}1{8}.{9}1{6}.{3e}5{6}.{9}5{8}.{8}5{8}.{8}5{8}.{8}5{8}.{8}5{8}.{8}5{8}.{9}5{6}.{49}4.{e}422.{e}2.{5q}222.{c}42422.{b}2242424.{9}2{4}4442.{9}4244242422.{a}22.222.{d}222.{3r}2.{d}2{5}.{b}242{4}42.{7}442{5}424.{7}24422422422.{5}2{4}44424222.{7}222442422.{8}22444222.{b}42{4}.{39}224.{c}44222444.{7}2{5}42242.{6}2422242{5}.{5}24242{4}42242.{4}2{9}422.{6}4{4}242{5}.{6}2{6}4422.{7}42422422.{c}222.{2v}4..42.{9}22242{4}4.{7}242442{5}.{5}24442{4}442.{6}224224242224.{4}4442242{6}.{6}22244242{4}.{5}22442242422.{6}242242{4}.{9}22.244.{2x}2242.{9}42{4}444.{7}242442{5}.{6}22444244242.{5}22444244224.{6}44222422422.{5}2{6}42{4}.{6}2{5}44424.{7}224242244.{8}2442.{30}4442.{b}224442.{9}22424222.{7}4242242442.{6}2242{4}422.{6}442{4}4244.{6}2{4}42{6}.{6}242242242.{8}2242224.{a}2424.{31}2{5}.{9}2{4}424.{8}442{6}4.{7}24242{4}.{7}2{6}4222.{6}2{5}42442.{7}22422422.{8}42{5}42.{9}242{4}.{c}44.{2o}34.{d}34333.{9}3343{4}.{8}33433434.{7}333433433.{7}3{4}4433.{8}34334443.{8}4443{5}.{8}4333443.{9}43{4}4.{b}3343.{2o}33.{d}34433.{a}434443.{9}3334333.{8}3{5}433.{8}4434443.{8}343{5}.{9}3434433.{9}344433.{a}334333.{b}3{4}.{33}3434.{c}3{5}.{b}34433.{a}43433.{a}34433.{9}443343.{a}344344.{a}334334.{a}3{6}.{b}3{4}.{35}3.{e}334.{d}344.{d}43.{q}3434.{b}344333.{a}433443.{b}3{4}.{c}4344.{5o}3444.{c}4333.{d}33.{nc}","rle":1,"smooth":"smooth","sm":100},{"id":"dscqxg9","w":20,"h":13,"d":13,"res":32,"pal":["#ff9f43","#e88a2e","#ffffff","#2b2340","#f48fb1"],"lit":[],"v":".{2e}2{5}.{e}2{7}.{d}2{7}.{d}2{6}.{f}2{4}.{v}00.{i}00.00..0.{f}00.00.{1m}222.{f}2{7}.{c}2{9}.{a}2{b}.{9}2{b}.{9}2{b}.{a}2{9}.{8}00..2{7}.{9}000.0.{f}0{8}.{f}00.000.{1j}0{7}.{b}0{a}.{a}0{b}.{8}0{c}.{8}0{d}.{7}0{c}.{9}0{b}.{a}0{9}.{8}000.0{6}.{a}00.00.{j}0..0.{1k}0{7}.{b}0{a}.{9}0{f}.{5}0{g}.{4}0{g}.{4}0{g}.{5}0{e}.{6}0{a}.{c}0{7}.{2m}0{5}.{d}0{9}.000.{6}0{f}.{5}0{g}...0{h}.{4}0{g}.{4}0{f}.{6}0{8}..000.{9}0{4}.{38}01001..0{5}.{7}0010010{8}.{5}10010010{8}.{5}10010010{8}.{5}10010010{8}.{6}0010010{7}.{9}100...0{4}.{3s}0{5}.{e}0{6}3.{d}0{6}3.{d}0{7}.{d}0{6}3.{d}0{6}3.{e}0{5}.{3r}0{5}.{e}0{6}3.{d}0{6}3.{d}0{7}.{d}0{6}3.{d}0{6}.{f}0{4}.{3t}000.{g}0{5}.{e}0{6}.{e}0{7}.{d}0{6}.{f}0{5}.{h}0.{3u}000.{h}000.{g}0{4}.{g}0{5}.{f}0{4}.{h}000.{h}000.{3t}11.{i}11.{26}11.{i}11.{4f}1.{27}1.{9k}","rle":1,"smooth":"smooth","sm":100}],"cam":{"yaw":-0.18,"pitch":0.5,"zoom":1},"px":2,"aspect":"4/3","spin":false};
// models are stored run-length packed: a block letter, or a letter followed by {count in base 36}
const unpack=s=>{let o='',i=0;while(i<s.length){const c=s[i++];if(s[i]==='{'){const j=s.indexOf('}',i);o+=c.repeat(parseInt(s.slice(i+1,j),36));i=j+1}else o+=c}return o};
// a link may go to another site (https://…) or somewhere on this site (#library, /shop, page.html); nothing else is followed
const okLink=l=>/^https?:\/\//i.test(l)||/^(#|\/(?!\/)|\.\.?\/)/.test(l)||/^[\w-]+(\.[\w-]+)*([/?#][^\s]*)?$/.test(l)&&!/^[\w-]+:/.test(l);
class VoxScene extends HTMLElement{
 connectedCallback(){if(this._on)return;this._on=1;const d=this._data||DATA;if(!d)return;
  this.style.display='block';this.style.position='relative';
  const cv=document.createElement('canvas');cv.style.cssText='display:block;width:100%;height:auto;image-rendering:pixelated;image-rendering:crisp-edges;touch-action:none;cursor:grab;border-radius:inherit;aspect-ratio:'+(d.aspect||'4/3');
  const bub=document.createElement('div');bub.style.cssText='position:absolute;display:none;max-width:70%;padding:8px 12px;border-radius:10px;background:#2b2340;color:#fff;font:600 13px/1.35 system-ui,sans-serif;pointer-events:none;transform:translate(-50%,-110%);white-space:pre-wrap;z-index:2';
  this.append(cv,bub);let R;try{R=this._R=new VoxRT.Renderer(cv)}catch(e){this.textContent='This picture needs WebGL.';return}
  d.models.forEach(m=>{if(m.rle){m.v=unpack(m.v);delete m.rle}});
  const scene=Object.assign({},d.scene,{items:d.scene.items.map(it=>Object.assign({},it,{V:d.models[it.m]}))});
  const base=Object.assign({yaw:0,pitch:.5,zoom:1},d.cam),cam=Object.assign({},base),room=scene.preset==='room',px=Math.max(1,d.px||2);cv.style.touchAction=(scene.preset==='room'||scene.preset==='free')?'pan-y':'none';
  let raf=0,spin=!!d.spin&&!room,drag=null,hideT=0;
  const req=()=>{if(!raf)raf=requestAnimationFrame(frame)};
  function frame(){raf=0;if(spin&&!drag)cam.yaw+=.012;R.draw(scene,cam);if(spin||scene.items.some(i=>i._hop))req()}
  const size=()=>{const w=Math.max(80,Math.round(cv.clientWidth/px));const ar=String(d.aspect||'4/3').split('/').map(Number);cv.width=w;cv.height=Math.max(60,Math.round(w*ar[1]/ar[0]));req()};
  new ResizeObserver(size).observe(cv);size();
  cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,yaw:cam.yaw,pitch:cam.pitch,moved:false}});
  cv.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>5)drag.moved=true;if(!drag.moved)return;
   cam.yaw=room?Math.max(base.yaw-.6,Math.min(base.yaw+.6,drag.yaw+dx*.008)):drag.yaw+dx*.01;cam.pitch=Math.max(.15,Math.min(1.1,drag.pitch+dy*.005));req()});
  cv.addEventListener('pointerup',e=>{const dd=drag;drag=null;if(!dd||dd.moved)return;const i=R.pick(scene,cam,e.clientX,e.clientY);req();if(i<0)return;const it=scene.items[i];
   it._hop=performance.now();setTimeout(()=>{it._hop=0;req()},300);req();const h=it.hot||{};
   if(h.link&&okLink(h.link)){const ext=/^https?:\/\//i.test(h.link),nt=h.newTab!=null?h.newTab:ext;if(nt)window.open(h.link,'_blank','noopener');else if(h.link[0]==='#')location.hash=h.link;else location.href=h.link;return}
   if(h.text){const r=this.getBoundingClientRect();bub.textContent=h.text;bub.style.left=(e.clientX-r.left)+'px';bub.style.top=(e.clientY-r.top)+'px';bub.style.display='block';clearTimeout(hideT);hideT=setTimeout(()=>bub.style.display='none',2600)}});
  cv.addEventListener('pointercancel',()=>drag=null)}}
if(!customElements.get('vox-scene'))customElements.define('vox-scene',VoxScene);
})();
