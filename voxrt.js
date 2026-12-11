/* Voxel renderer from Asset Studio (Tisustory voxSmooth). Draws the voxel art from the projects in art/. */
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
 desk:o=>{o=o||{};const m=mk(4.2,2.2,.75,16,[o.c2||'#c98d55',o.c1||'#d99a5f',o.c3||o.c1||'#e3a86c',o.c2||'#a8703e',o.leg||'#8a5a2e','#ffd166']);
  m.fill((x,y,z,a,b,c)=>{if(y>.62)return y>.7?(hsh(a,0,c)<.12?0:(c%5===0?0:a%9===0?2:1)):3;
   if((x<.2||x>4.0)&&(z<.2||z>2.0))return 4;if(y>.5&&z>2.05&&x>.25&&x<3.95)return (x>1.8&&x<2.4&&y>.54&&y<.58)?5:3;return null});return m.done({id:'_desk'+(o.c1||'')})},
 wall:o=>{o=typeof o==='object'&&o?o:{night:!!o};const night=!!o.night;const m=mk(5.4,.12,3,16,[o.c1||'#cfe6fb',o.c2||'#c3def8','#a8703e','#c88a52','#ffffff',night?'#1d2350':'#8fd3ff',night?'#2a2f66':'#a9ddff',night?'#3b3f7a':'#cdeeff',night?'#fff3b0':'#ffd166','#e0453a','#ffd166',night?'#fff6c7':'#ffffff']);
  m.lit=night?[8,11]:[];
  m.fill((x,y,z,a,b,c)=>{if(y<.12)return 2;if(y<.16)return 3;
   if(x>.5&&x<2.1&&y>1.5&&y<2.6){if(x<.58||x>2.02||y<1.58||y>2.52||Math.abs(x-1.3)<.04||Math.abs(y-2.05)<.04)return 4;
    if(Math.hypot(x-1.75,y-2.32)<.11)return 8;if(night&&hsh(a,b,7)<.035)return 11;if(!night&&((y>2.12&&y<2.2&&x>.7&&x<1.05)||(y>2.2&&y<2.26&&x>.78&&x<.98)))return 11;
    const t=(y-1.58)/.94;return t<.35?7:t<.7?6:5}
   const dx=Math.abs(x-3.55),dy=Math.abs(y-1.45);if(o.deco!==false&&dx+dy<.42)return dx+dy>.36||(dx<.03&&dy<.2)||(dy<.03&&dx<.2)?10:9;
   return Math.floor(x*4)%2});return m.done({id:'_wall'+(night?'n':'d')+(o.c1||'')+(o.deco===false?'p':'')})},
 ground:g=>{const W=Math.max(1,Math.min(40,+g.w||6)),D=Math.max(1,Math.min(40,+g.d||4)),wl=g.walls||{},WH=(wl.back||wl.left||wl.right)?Math.max(.5,Math.min(5,+wl.h||2.5)):.125;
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
/* ---- nature, as in Tisustory: grass blades over grass ground, and plants painted onto the ground (grass, flowers, reeds, pebbles, fallen leaves). Blades and flowers sway. ---- */
const PLANT_KINDS=['grass','flowers','reeds','pebbles','leaves'];
function natureMesh(g,pl){const P=[],N=[],C=[],W=[];const GW=Math.max(1,Math.min(40,+g.w||6)),GD=Math.max(1,Math.min(40,+g.d||4)),Y=.125,R=4;
 const base=hex(g.col||'#8fcf6a'),mixc=(c,k,t)=>c.map((v,i)=>Math.min(1,v*k+(t?t[i]:0)));
 const v=(p,n,c,w,lit)=>{P.push(p[0],p[1],p[2]);N.push(n[0],n[1],n[2]);C.push(c[0],c[1],c[2],lit?1:0);W.push(w)};
 const blade=(x,z,h,w,lean,a,c0,c1)=>{const ca=Math.cos(a)*w,sa=Math.sin(a)*w,n=[-Math.sin(a)*.5,.6,Math.cos(a)*.6+.2];v([x-ca,Y,z-sa],n,c0,0);v([x+ca,Y,z+sa],n,c0,0);v([x+lean*Math.cos(a+1.57),Y+h,z+lean*Math.sin(a+1.57)],n,c1,h)};
 const quad=(a,b,c,d,n,col,w,lit)=>{for(const q of[a,b,c,a,c,d])v(q,n,col,w,lit)};
 const box=(x,z,y0,sx,sy,sz,col)=>{const x0=x-sx,x1=x+sx,z0=z-sz,z1=z+sz,y1=y0+sy,top=col,side=col.map(c=>c*.8);
  quad([x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1],[0,1,0],top,0);quad([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],[0,0,1],side,0);quad([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],[-1,0,0],side,0);quad([x1,y0,z0],[x1,y0,z1],[x1,y1,z1],[x1,y1,z0],[1,0,0],side,0);quad([x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],[0,0,-1],side,0)};
 const tuft=(i,j,s,n,h0,h1,dark)=>{for(let k=0;k<n;k++){const r=q=>hsh(i*7+k,j*13+q,s);const x=(i+r(1))/R,z=(j+r(2))/R;if(x<0||z<0||x>GW||z>GD)continue;const h=h0+r(3)*(h1-h0);
   blade(x,z,h,.012+r(4)*.012,(r(5)-.5)*h*.5,r(6)*3.14,mixc(base,dark?.55:.68),mixc(base,dark?.85:1.05+r(7)*.15))}};
 const dens=Math.max(0,Math.min(3,+g.blades||0));
 if(dens&&(g.style||'plain')==='grass')for(let j=0;j<GD*R;j++)for(let i=0;i<GW*R;i++)tuft(i,j,11,[0,2,4,7][dens],.05,.13,false);
 const M=(pl&&pl.m)||{},FL=[[1,.55,.7],[1,.85,.3],[1,1,1],[.75,.6,1],[1,.5,.4]];
 for(const key in M){const[i,j]=key.split(',').map(Number),k=M[key],r=q=>hsh(i,j,900+q);if(!(i>=0&&j>=0&&i<GW*R&&j<GD*R))continue;
  if(k==='grass')tuft(i,j,21,9,.14,.3,false);
  else if(k==='reeds'){tuft(i,j,31,5,.3,.55,true);if(r(1)<.6){const x=(i+r(2))/R,z=(j+r(3))/R,h=.45+r(4)*.15;box(x,z,Y,.006,h,.006,[.35,.5,.25]);box(x,z,Y+h,.02,.07,.02,[.45,.28,.15])}}
  else if(k==='flowers'){tuft(i,j,41,3,.05,.1,false);const n=2+Math.floor(r(1)*3);for(let f=0;f<n;f++){const q=t=>hsh(i*3+f,j*5,950+t),x=(i+q(1))/R,z=(j+q(2))/R,h=.07+q(3)*.09,c=FL[Math.floor(q(4)*FL.length)],s=.03+q(5)*.016;
    v([x-.004,Y,z],[0,.5,.8],mixc(base,.7),0);v([x+.004,Y,z],[0,.5,.8],mixc(base,.7),0);v([x,Y+h,z],[0,.5,.8],mixc(base,.8),h);
    quad([x-s,Y+h-s*.3,z],[x+s,Y+h-s*.3,z],[x+s,Y+h+s,z],[x-s,Y+h+s,z],[0,.6,.8],c,h);quad([x,Y+h-s*.3,z-s],[x,Y+h-s*.3,z+s],[x,Y+h+s,z+s],[x,Y+h+s,z-s],[.8,.6,0],c,h);
    box(x,z,Y+h+s*.2,s*.35,s*.4,s*.35,[1,.85,.3])}}
  else if(k==='pebbles'){const n=1+Math.floor(r(1)*3);for(let f=0;f<n;f++){const q=t=>hsh(i*5+f,j*3,970+t),g0=.55+q(5)*.25;box((i+.15+q(1)*.7)/R,(j+.15+q(2)*.7)/R,Y,.02+q(3)*.025,.012+q(4)*.02,.018+q(6)*.02,[g0,g0*.97,g0*.92])}}
  else if(k==='leaves'){const n=4+Math.floor(r(1)*4),LC=[[1,.75,.1],[1,.84,.25],[.98,.62,.1],[.9,.7,.2]];for(let f=0;f<n;f++){const q=t=>hsh(i*9+f,j*11,990+t),x=(i+q(1))/R,z=(j+q(2))/R,a=q(3)*6.28,L=.05+q(4)*.03,Wd=L*.6,c=LC[Math.floor(q(5)*4)],y=Y+.003+f*.0004;
    const pt=(u,w)=>[x+u*Math.cos(a)-w*Math.sin(a),y,z+u*Math.sin(a)+w*Math.cos(a)];quad(pt(-L,0),pt(0,-Wd),pt(L,0),pt(0,Wd),[0,1,0],c,0)}}}
 return{P:new Float32Array(P),N:new Float32Array(N),C:new Float32Array(C),W:new Float32Array(W),n:P.length/3}}
/* ---- trees grown from one drawn leaf, as in Tisustory's "New 3D bush or tree": the leaf is copied into clumps, and hundreds of clumps make the crown ---- */
const TREE_KINDS={bush:{shape:'round',h:.5,r:.62,trunk:'none',d:1.3},shrub:{shape:'wide',h:.32,r:.42,trunk:'none',d:1.2},tree:{shape:'round',h:2.3,r:1.35,trunk:'auto',d:1.15},tall:{shape:'tall',h:3.1,r:1.5,trunk:'auto',d:1.1}};
function treeDims(T){const K={...(TREE_KINDS[T.kind]||TREE_KINDS.tree),...T};const rr=Math.max(.2,+K.r||1),vy=K.shape==='tall'?1.35:K.shape==='wide'?.7:.92,vx=K.shape==='wide'?1.25:1;return{rr,hh:Math.max(.2,+K.h||1),vy,vx,K}}
function treeSize(T){const{rr,hh,vy,vx}=treeDims(T),R=16;return{w:Math.max(1,Math.round(2*rr*vx*R)),d:Math.max(1,Math.round(2*rr*.85*R)),h:Math.max(1,Math.round((hh+rr*vy)*R)),res:R}}
// four leaf clumps (lit, middle, shaded, darkest) made from the drawing, in one small picture
function treeAtlas(T){const L=T.leaf||{},S=+L.s||16,px=L.px||'',pal=(L.pal||[]).map(hex);const lc=document.createElement('canvas');lc.width=lc.height=S;const lg=lc.getContext('2d'),im=lg.createImageData(S,S);
 for(let i=0;i<S*S;i++){const ch=px[i];if(!ch||ch==='.')continue;const c=pal[ch.charCodeAt(0)-48];if(c)im.data.set([c[0]*255,c[1]*255,c[2]*255,255],i*4)}lg.putImageData(im,0,0);
 const Q=S*3,A=document.createElement('canvas');A.width=A.height=Q*2;const g=A.getContext('2d');g.imageSmoothingEnabled=false;const n=Math.round(7+Math.min(24,+T.lcount||14)/2),seed=(+T.lseed||0)*31;
 for(let k=0;k<4;k++){const ox=(k%2)*Q,oy=(k>>1)*Q;g.save();g.beginPath();g.rect(ox,oy,Q,Q);g.clip();
  for(let i=0;i<n;i++){const r=q=>hsh(i,k,seed+q),a=r(1)*6.283,d=r(2)*Q*.24,k2=r(5)<.55?2:1;g.save();g.translate(Math.round(ox+Q/2+Math.cos(a)*d),Math.round(oy+Q/2+Math.sin(a)*d));g.rotate(Math.floor(r(3)*4)*Math.PI/2);g.scale((r(4)<.5?-1:1)*k2,k2);g.drawImage(lc,-S/2,-S/2);g.restore()}
  g.restore();const sh=[1.1,1,.84,.68][k],d0=g.getImageData(ox,oy,Q,Q);for(let i=0;i<d0.data.length;i+=4){const y=Math.floor(i/4/Q),t=sh*(1.06-.14*y/Q);d0.data[i]*=t;d0.data[i+1]*=t;d0.data[i+2]*=t}g.putImageData(d0,ox,oy)}
 return A}
function treeMesh(T){const{rr,hh,vy,vx,K}=treeDims(T),sd=(+T.lseed||0)*977+7;const P=[],N=[],U=[],W=[],TP=[],TN=[],TC=[];
 const Nn=Math.round(Math.min(420,(50+72*rr*rr)*(+K.d||1)*Math.max(.4,(+T.lcount||14)/14)));
 for(let i=0;i<Nn;i++){const r=q=>hsh(sd+i,q,17),a=r(1)*6.2832,u=r(2)*2-1,sq=Math.sqrt(1-u*u),f=.35+.65*Math.pow(r(3),.6),dx=Math.cos(a)*sq,dy=u,dz=Math.sin(a)*sq;
  const px=dx*rr*vx*f,py=hh+dy*rr*vy*f,pz=dz*rr*.85*f,sz=(.62+r(4)*.36)*(+T.lsize||1)*Math.max(.45,Math.min(1.1,rr/1.2));
  const yaw=(r(5)-.5)*1.3,tilt=.25+r(6)*.5+(dy>.4?.5:0),roll=(r(7)-.5)*.9;const Rv=[Math.cos(yaw)*Math.cos(roll),Math.sin(roll),-Math.sin(yaw)*Math.cos(roll)],Uv=[-Math.sin(roll)*Math.cos(yaw)*.6,Math.cos(tilt),Math.sin(tilt)*.8+Math.sin(yaw)*.2];const ul=Math.hypot(...Uv);for(let j=0;j<3;j++)Uv[j]/=ul;
  const n0=[dx*.75,dy*.75+.45,dz*.75+.25],nl=Math.hypot(...n0),nn=n0.map(v=>v/nl),k=dy>.35?0:(dz<-.3||dy<-.45)?3:(r(8)<.5?1:2),u0=(k%2)*.5,v0=(k>>1)*.5;
  const c=(a2,b2)=>[px+Rv[0]*a2*sz+Uv[0]*b2*sz,py+Rv[1]*a2*sz+Uv[1]*b2*sz,pz+Rv[2]*a2*sz+Uv[2]*b2*sz],q=[[c(-.5,-.5),u0,v0+.5],[c(.5,-.5),u0+.5,v0+.5],[c(.5,.5),u0+.5,v0],[c(-.5,.5),u0,v0]];
  for(const j of[0,1,2,0,2,3]){P.push(...q[j][0]);N.push(...nn);U.push(q[j][1],q[j][2]);W.push(.12)}}
 if(K.trunk==='auto'){const tc=hex(T.tcol||'#5a4030'),rb=.07+.05*rr,top=Math.max(.3,hh-rr*vy*.3),ln=(hsh(sd,1,950)-.5)*.1,pt=(a,r0,y,o)=>[Math.cos(a)*r0+o,y,Math.sin(a)*r0*.8];
  const tri=(a,b,c2,n,k)=>{for(const p of[a,b,c2]){TP.push(...p);TN.push(...n);TC.push(tc[0]*k,tc[1]*k,tc[2]*k,0)}};
  for(let k=0;k<6;k++){const a0=k/6*6.2832,a1=(k+1)/6*6.2832,am=(a0+a1)/2,n=[Math.cos(am),.1,Math.sin(am)],sh=.8+.25*hsh(k,3,9);const A0=pt(a0,rb*1.35,0,0),A1=pt(a1,rb*1.35,0,0),B1=pt(a1,rb*.7,top,ln),B0=pt(a0,rb*.7,top,ln);tri(A0,A1,B1,n,sh);tri(A0,B1,B0,n,sh)}
  for(let k=0;k<3;k++){const a=hsh(sd,k,951)*6.2832,by=top*(.55+hsh(sd,k,952)*.3),L2=rr*.55,w=rb*.45,ex=[Math.cos(a)*L2+ln,by+L2*.55,Math.sin(a)*L2*.8],n=[Math.cos(a),.3,Math.sin(a)];tri([-w+ln*.6,by,0],[w+ln*.6,by,0],[ex[0]+w*.4,ex[1],ex[2]],n,.9);tri([-w+ln*.6,by,0],[ex[0]+w*.4,ex[1],ex[2]],[ex[0]-w*.4,ex[1],ex[2]],n,.9)}}
 return{cards:{P:new Float32Array(P),N:new Float32Array(N),U:new Float32Array(U),W:new Float32Array(W),n:P.length/3},trunk:{P:new Float32Array(TP),N:new Float32Array(TN),C:new Float32Array(TC),n:TP.length/3}}}
/* ---- renderer ---- */
const DESK_Y=.75,DESK_W=4.2,DESK_D=2.2;
function Renderer(cv,opt){opt=opt||{};this.cv=cv;const gl=this.gl=cv.getContext('webgl',{antialias:false,alpha:true,premultipliedAlpha:false,preserveDrawingBuffer:!!opt.preserve});if(!gl)throw new Error('WebGL is not available');
 const shd=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o};
 const prg=(v,f)=>{const p=gl.createProgram();gl.attachShader(p,shd(gl.VERTEX_SHADER,v));gl.attachShader(p,shd(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);return p};
 this.PR=prg(`attribute vec3 aP,aN;attribute vec4 aC;attribute float aW;uniform mat4 uM,uVP;uniform float uT;varying vec3 vN,vW;varying vec4 vC;void main(){vec4 w=uM*vec4(aP,1.);w.x+=sin(uT*1.9+w.x*1.7+w.z*1.1)*aW*.18;w.z+=cos(uT*1.4+w.x*.9)*aW*.08;vW=w.xyz;vN=mat3(uM)*aN;vC=aC;gl_Position=uVP*w;}`,
 `precision mediump float;varying vec3 vN,vW;varying vec4 vC;uniform vec3 uSun,uSunC,uAmb,uPickC;uniform vec3 uLP[8],uLC[8];uniform float uLR[8];uniform float uPick,uSel;
 void main(){if(uPick>.5){gl_FragColor=vec4(uPickC,1.);return;}vec3 n=normalize(vN);float sky=.5+.5*n.y;vec3 c=vC.rgb*(uAmb*(.65+.35*sky)+uSunC*max(dot(n,uSun),0.));
 for(int i=0;i<8;i++){vec3 L=uLP[i]-vW;float d=max(length(L),.001);float f=clamp(1.-d/max(uLR[i],.01),0.,1.);c+=vC.rgb*uLC[i]*(max(dot(n,L/d),0.)*.85+.15)*f*f*1.6;}if(vC.a>.5)c=mix(c,vC.rgb*1.1,.85);c+=uSel*vec3(.18,.14,0.);gl_FragColor=vec4(c,1.);}`);
 this.LPR=prg(`attribute vec3 aP,aN;attribute vec2 aU;attribute float aW;uniform mat4 uM,uVP;uniform float uT;varying vec3 vN,vW;varying vec2 vU;void main(){vec4 w=uM*vec4(aP,1.);w.x+=sin(uT*1.9+w.x*1.7+w.z*1.1)*aW*.18;w.z+=cos(uT*1.4+w.x*.9)*aW*.08;vW=w.xyz;vN=mat3(uM)*aN;vU=aU;gl_Position=uVP*w;}`,
 `precision mediump float;varying vec3 vN,vW;varying vec2 vU;uniform sampler2D uTex;uniform vec3 uSun,uSunC,uAmb,uPickC;uniform vec3 uLP[8],uLC[8];uniform float uLR[8];uniform float uPick,uSel;
 void main(){vec4 t=texture2D(uTex,vU);if(t.a<.5)discard;if(uPick>.5){gl_FragColor=vec4(uPickC,1.);return;}vec3 n=normalize(vN);float sky=.5+.5*n.y;vec3 c=t.rgb*(uAmb*(.65+.35*sky)+uSunC*max(dot(n,uSun),0.));
 for(int i=0;i<8;i++){vec3 L=uLP[i]-vW;float d=max(length(L),.001);float f=clamp(1.-d/max(uLR[i],.01),0.,1.);c+=t.rgb*uLC[i]*(max(dot(n,L/d),0.)*.85+.15)*f*f*1.6;}c+=uSel*vec3(.18,.14,0.);gl_FragColor=vec4(c,1.);}`);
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
// a wall or desk model in the site's chosen colours: the first palette slots take them
const RC=new Map();function recol(V,o,map){if(!o)return V;const pal=V.pal.slice();for(const[k,i]of map)if(o[k]&&i<pal.length)pal[i]=o[k];const lit=o.lit||V.lit,key=V.id+'|'+pal.join()+'|'+lit;let r=RC.get(key);if(!r||r.src!==V.v){r={...V,id:V.id+'~'+pal.join('')+lit,pal,lit,src:V.v};if(RC.size>24)RC.clear();RC.set(key,r)}return r}
Renderer.prototype.camera=function(scene,cam){const cv=this.cv,a=cv.width/cv.height;let cen,hh;
 if(scene.preset==='room'){cen=[2.1,1.05,.6];hh=1.62}
 else if(scene.preset==='free'){const g=scene.ground||{},W=+g.w||6,D=+g.d||4,wl=g.walls||{},wh=(wl.back||wl.left||wl.right)?(+wl.h||2.5):.6;cen=[W/2,Math.min(1.2,wh*.35),D/2];hh=Math.max(1.2,Math.hypot(W,D)*.42+.3,wh*.6+.4)}
 else if(scene.preset==='front'){const V=scene.items[0]&&scene.items[0].V;const w=V?V.w/V.res:1,h=V?V.h/V.res:1,d=V?V.d/V.res:0;const tp=Math.sin(Math.abs(cam.pitch||0));cen=[0,h/2+d*tp*.5,0];hh=Math.max(h/2+d*tp*.5,w/2/a)+(scene.pad||0)}
 else if(scene.preset==='sticker'){const V=scene.items[0]&&scene.items[0].V;const w=V?V.w/V.res:1,h=V?V.h/V.res:.1,d=V?V.d/V.res:1;cen=[0,h/2,0];hh=Math.max(d/2,w/2/a)*1.04+.01}
 else{const V=scene.items[0]&&scene.items[0].V,s=(scene.items[0]&&scene.items[0].s)||1;const w=V?V.w/V.res*s:1,h=V?V.h/V.res*s:1,d=V?V.d/V.res*s:1;const pb=scene.noPlinth?0:.14*plk(scene);cen=[0,pb+h/2,0];hh=Math.max(.3,Math.max(h*.62+.25,Math.hypot(w,d)*.5*Math.max(1,1/a)+.2))}
 cen=[cen[0]+(+cam.cx||0),cen[1]+(+cam.cy||0),cen[2]+(+cam.cz||0)];hh/=(cam.zoom||1);if(+cam.ppu>0)hh=cv.height/2/cam.ppu;const view=mul(T(-(+cam.sx||0),-(+cam.sy||0),0),mul(mul(RX(cam.pitch),RY(cam.yaw)),T(-cen[0],-cen[1],-cen[2])));this.VP=mul(ORTHO(-hh*a,hh*a,-hh,hh,-50,50),view);return this.VP};
const plk=scene=>{const it=scene.items[0],V=it&&it.V;return V?Math.max(.35,Math.max(V.w,V.d)/V.res*(it.s||1)*1.2/1.3):1};
Renderer.prototype.itemM=function(scene,it,i,t){const hop=it._hop?Math.sin(Math.min(1,(t-it._hop)/280)*Math.PI)*.12:0,s=it.s||1;
 if(scene.preset==='room')return mul(mul(T(it.x,DESK_Y+(+it.y||0)+hop,it.z),RY(it.r||0)),SC(s));
 if(scene.preset==='free')return mul(mul(T(it.x,.125+(+it.y||0)+hop,it.z),RY(it.r||0)),SC(s));const base=scene.noPlinth||scene.preset==='sticker'||scene.preset==='front'?0:.14*plk(scene);return mul(mul(T(0,base+hop,0),RY(it.r||0)),SC(s))};
Renderer.prototype.draw=function(scene,cam,o){o=o||{};const gl=this.gl,cv=this.cv,t=performance.now();this.camera(scene,cam);gl.viewport(0,0,cv.width,cv.height);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);
 const bg=o.pick?[0,0,0,1]:scene.transparent?[0,0,0,0]:(()=>{const c=hex(scene.bg||'#efe3d0');return[...c,1]})();gl.clearColor(...bg);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 const night=!!scene.night,P=this.PR;gl.useProgram(P);const u=n=>gl.getUniformLocation(P,n);gl.uniformMatrix4fv(u('uVP'),false,this.VP);
 const gold=!night&&scene.light==='golden',sun=night?[.2,.6,.4]:gold?[-.62,.55,.56]:[-.45,.75,.55],sl=Math.hypot(...sun),sunC=night?[.12,.14,.3]:gold?[.74,.6,.44]:[.62,.58,.5],amb=night?[.22,.22,.42]:gold?[.55,.55,.62]:[.6,.62,.68];gl.uniform3fv(u('uSun'),sun.map(v=>v/sl));gl.uniform3fv(u('uSunC'),sunC);gl.uniform3fv(u('uAmb'),amb);
 const LP=[],LC=[],LR=[];scene.items.forEach((it,k)=>{if(LP.length>=24||!it.V)return;const lt=lightOf(it);if(!lt||!lt.on||(!night&&!lt.always))return;const M=this.itemM(scene,it,k,t),c=litCentre(it.V),sc=it.s||1;
  const x=c[0]*sc,y=c[1]*sc,z=c[2]*sc,ca=Math.cos(it.r||0),sa=Math.sin(it.r||0);LP.push(M[12]+x*ca+z*sa,M[13]+y,M[14]-x*sa+z*ca);const col=hex(lt.col||'#ffc873'),st=+lt.str||1;LC.push(col[0]*st,col[1]*st,col[2]*st);LR.push(+lt.range||2.4)});
 while(LP.length<24){LP.push(0,-999,0);LC.push(0,0,0);LR.push(1)}
 gl.uniform3fv(u('uLP'),LP);gl.uniform3fv(u('uLC'),LC);gl.uniform1fv(u('uLR'),LR);this._lu={sun:sun.map(v=>v/sl),sunC,amb,LP,LC,LR,t:o.t!=null?o.t:t/1000};
 gl.uniform1f(u('uT'),o.t!=null?o.t:t/1000);const lW=gl.getAttribLocation(P,'aW');gl.disableVertexAttribArray(lW);gl.vertexAttrib1f(lW,0);
 const draw=(V,mode,M,pick,pc,sel)=>{if(V&&V.tree)return this.drawTree(V,M,pick,pc,sel,u);const m=this.mesh(V,mode);gl.useProgram(P);gl.uniformMatrix4fv(u('uM'),false,M);gl.uniform1f(u('uPick'),pick?1:0);gl.uniform3fv(u('uPickC'),pc||[0,0,0]);gl.uniform1f(u('uSel'),sel||0);
  for(const[n,b,s]of[['aP',m.p,3],['aN',m.nn,3],['aC',m.c,4]]){const l=gl.getAttribLocation(P,n);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,s,gl.FLOAT,false,0,0)}gl.drawArrays(gl.TRIANGLES,0,m.n)};
 const room=scene.preset==='room';
 const free=scene.preset==='free';
 if(room){const wv=scene.wallV,dv=scene.deskV;draw(wv?recol(wv,night&&wv.pal[5]==='#8fd3ff'?Object.assign({n5:'#1d2350',n6:'#2a2f66',n7:'#3b3f7a',n8:'#fff3b0',n11:'#fff6c7',lit:[8,11]},scene.wall):scene.wall,[['c1',0],['c2',1],['n5',5],['n6',6],['n7',7],['n8',8],['n11',11]]):this.builtin('wall',scene.wall?Object.assign({},scene.wall,{night}):night),wv?surfOf({},wv):'',T(DESK_W/2,0,-.06),o.pick);draw(dv?recol(dv,scene.desk,[['c2',0],['c1',1],['c3',2],['c2',3]]):this.builtin('desk',scene.desk||null),dv?surfOf({},dv):'',T(DESK_W/2,0,DESK_D/2),o.pick)}
 else if(free){if(!scene.noGround){const g=scene.ground||{};draw(this.builtin('ground',g),'',T((+g.w||6)/2,0,(+g.d||4)/2),o.pick);if(!o.pick)this.drawNature(g,scene.plants,u)}}
 else if(!scene.noPlinth&&scene.preset!=='sticker'&&scene.preset!=='front')draw(this.builtin('plinth'),'round',SC(plk(scene)),o.pick);
 if(!o.pick&&scene.preset!=='sticker'&&scene.preset!=='front'){gl.useProgram(this.SPR);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);const l=gl.getAttribLocation(this.SPR,'aQ');gl.bindBuffer(gl.ARRAY_BUFFER,this.qb);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,2,gl.FLOAT,false,0,0);
  gl.uniformMatrix4fv(gl.getUniformLocation(this.SPR,'uVP'),false,this.VP);gl.uniform1f(gl.getUniformLocation(this.SPR,'uA'),night?.25:.3);
  scene.items.forEach(it=>{if(!it.V||(room&&+it.y>.02)||(free&&+it.y>.02))return;const s=it.s||1,y=room?DESK_Y:free?.125:(scene.noPlinth?0:.14*plk(scene));gl.uniform3fv(gl.getUniformLocation(this.SPR,'uC'),[room||free?it.x:0,y+.003,room||free?it.z:0]);gl.uniform2fv(gl.getUniformLocation(this.SPR,'uS'),[it.V.w/it.V.res*.62*s,it.V.d/it.V.res*.62*s]);gl.drawArrays(gl.TRIANGLES,0,6)});
  gl.disableVertexAttribArray(l);gl.depthMask(true);gl.disable(gl.BLEND)}
 scene.items.forEach((it,i)=>{if(it.V)draw(it.V,surfOf(it,it.V),this.itemM(scene,it,i,t),o.pick,[(i+1)/255,0,0],o.sel===i?.6+.4*Math.sin(t/180):0)})};
Renderer.prototype.drawTree=function(V,M,pick,pc,sel,u){const gl=this.gl,key=JSON.stringify(V.tree);this.trees=this.trees||new Map();let e=this.trees.get(V.id);
 if(!e||e.key!==key){if(e){for(const b of e.bufs)gl.deleteBuffer(b);gl.deleteTexture(e.tex)}const m=treeMesh(V.tree),buf=a=>{const o=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,o);gl.bufferData(gl.ARRAY_BUFFER,a,gl.STATIC_DRAW);return o};
  const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,treeAtlas(V.tree));
  for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
  e={key,tex,c:{p:buf(m.cards.P),nn:buf(m.cards.N),uv:buf(m.cards.U),w:buf(m.cards.W),n:m.cards.n},t:{p:buf(m.trunk.P),nn:buf(m.trunk.N),c:buf(m.trunk.C),n:m.trunk.n}};e.bufs=[e.c.p,e.c.nn,e.c.uv,e.c.w,e.t.p,e.t.nn,e.t.c];this.trees.set(V.id,e)}
 const P=this.PR;if(e.t.n){gl.useProgram(P);gl.uniformMatrix4fv(u('uM'),false,M);gl.uniform1f(u('uPick'),pick?1:0);gl.uniform3fv(u('uPickC'),pc||[0,0,0]);gl.uniform1f(u('uSel'),sel||0);
  for(const[n,b,s]of[['aP',e.t.p,3],['aN',e.t.nn,3],['aC',e.t.c,4]]){const l=gl.getAttribLocation(P,n);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,s,gl.FLOAT,false,0,0)}gl.drawArrays(gl.TRIANGLES,0,e.t.n)}
 const L=this.LPR,lu=this._lu,v=n=>gl.getUniformLocation(L,n);gl.useProgram(L);gl.uniformMatrix4fv(v('uVP'),false,this.VP);gl.uniformMatrix4fv(v('uM'),false,M);gl.uniform1f(v('uT'),lu.t);gl.uniform3fv(v('uSun'),lu.sun);gl.uniform3fv(v('uSunC'),lu.sunC);gl.uniform3fv(v('uAmb'),lu.amb);
 gl.uniform3fv(v('uLP'),lu.LP);gl.uniform3fv(v('uLC'),lu.LC);gl.uniform1fv(v('uLR'),lu.LR);gl.uniform1f(v('uPick'),pick?1:0);gl.uniform3fv(v('uPickC'),pc||[0,0,0]);gl.uniform1f(v('uSel'),sel||0);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,e.tex);gl.uniform1i(v('uTex'),0);
 for(let i=0;i<8;i++)gl.disableVertexAttribArray(i);const en=[];for(const[n,b,s]of[['aP',e.c.p,3],['aN',e.c.nn,3],['aU',e.c.uv,2],['aW',e.c.w,1]]){const l=gl.getAttribLocation(L,n);if(l<0)continue;gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,s,gl.FLOAT,false,0,0);en.push(l)}
 gl.drawArrays(gl.TRIANGLES,0,e.c.n);for(const l of en)gl.disableVertexAttribArray(l);gl.useProgram(P);const lW=gl.getAttribLocation(P,'aW');if(lW>=0){gl.disableVertexAttribArray(lW);gl.vertexAttrib1f(lW,0)}};
Renderer.prototype.drawNature=function(g,pl,u){const gl=this.gl,P=this.PR,key=JSON.stringify([g.w,g.d,g.col,g.style,g.blades,pl&&pl.m]);let e=this.nat;
 if(!e||e.key!==key){if(e)for(const b of[e.p,e.nn,e.c,e.w])gl.deleteBuffer(b);const m=natureMesh(g,pl);if(!m.n){this.nat={key,n:0};return}const buf=a=>{const o=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,o);gl.bufferData(gl.ARRAY_BUFFER,a,gl.STATIC_DRAW);return o};e=this.nat={key,p:buf(m.P),nn:buf(m.N),c:buf(m.C),w:buf(m.W),n:m.n}}
 if(!e.n)return;gl.uniformMatrix4fv(u('uM'),false,[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);gl.uniform1f(u('uPick'),0);gl.uniform1f(u('uSel'),0);
 for(const[n,b,s]of[['aP',e.p,3],['aN',e.nn,3],['aC',e.c,4],['aW',e.w,1]]){const l=gl.getAttribLocation(P,n);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,s,gl.FLOAT,false,0,0)}
 gl.drawArrays(gl.TRIANGLES,0,e.n);gl.disableVertexAttribArray(gl.getAttribLocation(P,'aW'))};
// does this scene have anything that sways?
const swaying=s=>s&&s.preset==='free'&&s.ground&&s.ground.sway!==false&&((+s.ground.blades&&s.ground.style==='grass')||Object.keys((s.plants&&s.plants.m)||{}).length>0);
Renderer.prototype.pick=function(scene,cam,cx,cy){const r=this.cv.getBoundingClientRect(),px=Math.floor((cx-r.left)/r.width*this.cv.width),py=this.cv.height-1-Math.floor((cy-r.top)/r.height*this.cv.height);
 this.draw(scene,cam,{pick:true});const d=new Uint8Array(4);this.gl.readPixels(px,py,1,1,this.gl.RGBA,this.gl.UNSIGNED_BYTE,d);return d[0]-1};
Renderer.prototype.deskPoint=function(scene,cam,cx,cy){this.camera(scene,cam);const r=this.cv.getBoundingClientRect(),nx=(cx-r.left)/r.width*2-1,ny=1-(cy-r.top)/r.height*2,inv=invert(this.VP);
 const un=z=>{const v=[nx,ny,z,1],o=[0,0,0,0];for(let i=0;i<4;i++)for(let k=0;k<4;k++)o[i]+=inv[k*4+i]*v[k];return o.map(q=>q/o[3])};const PY=scene.preset==='free'?.125:DESK_Y,a=un(-1),b=un(1),t=(PY-a[1])/(b[1]-a[1]);return[a[0]+(b[0]-a[0])*t,a[2]+(b[2]-a[2])*t]};
G.VoxRT={ver:6,TREE_KINDS,treeSize,swaying,PLANT_KINDS,voxSmooth,meshOf,Renderer,mk,hsh,BUILT,DESK_W,DESK_D,DESK_Y};
})(window);
