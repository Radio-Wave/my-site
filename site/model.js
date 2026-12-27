/* One object per work. A small faceted mesh, drawn into its own layer, lit by the
   room's own light field (so the photographs colour it) and by a lamp the visitor
   carries around it in depth. One shadow map from the lamp gives the object its own
   shadows, its shadow on the wall, and the light seen passing through the air. */
(() => {
'use strict';
const D = 4.6, S16 = 14000;                          // camera distance; units are half a stage
// hx/hy: half extents to fit; yaw/pitch: how it is first seen; wall: distance behind; air: dust
const SET = {
  'in-light-poured-skin': {hx: 1.3, hy: 1.02, yaw: -.22, pitch: .02, mode: 0, k: 1.5, anim: 1, y: -.03, name: 'Ivy: a garland of small LED panels, each showing one leaf, with two strands hanging down'},
  'i-live-there-with-you': {hx: 1.1, hy: .92, yaw: -.32, pitch: .3, mode: 1, k: 1.15, anim: 1, y: .05, name: 'Towers of LED panels crowded together on a round steel table'},
  'the-place-where-its-buried': {hx: 1.12, hy: 1.2, yaw: -.4, pitch: .92, lay: 1, mode: 2, k: .8, anim: 1, wall: 1.3, name: 'A steel bed strewn with LED panels, a skeleton lying across them'},
  'memory-6': {hx: 1.0, hy: 1.2, yaw: .42, pitch: .02, mode: 3, k: 1.1, anim: 1, name: 'Two LED panels hung in a grid of steel poles, one with words, one with a photograph'},
  '020524': {hx: 1.24, hy: .86, yaw: -.5, pitch: .5, mode: 4, k: 4.5, lamp: 3.4, anim: 1, y: .1, name: 'An LED panel drawing the Thames, lying on steel bars over a curved steel sheet, propped on blocks'},
  'electric-haibun': {hx: 1.05, hy: 1.02, yaw: -.42, pitch: .04, mode: 5, k: 3.2, react: 1, rest: 184, back: .5, ly: .1, y: .05, name: 'A framed sheet of paper with a few words lit from behind'},
  'cuckoo-calls': {hx: 1.12, hy: 1.14, yaw: .12, pitch: .06, max: .7, beacon: [-.12, .87, .0], mode: 8, k: 1, anim: 1, wall: 1.7, name: 'An old telephone handset on a steel pole, a red light above it, two framed steel sheets behind'},
  'honey-trap': {hx: .95, hy: 1.2, yaw: -.4, pitch: .04, mode: 6, k: .85, name: 'A gold frame holding a screen, on a wooden easel'},
  'only-bots-left': {hx: 1.12, hy: .92, yaw: .36, pitch: .04, mode: 7, k: 1.5, anim: 1, name: 'A framed typed poem with a row of lights over its first line'},
  'scroller': {hx: .8, hy: 1.0, yaw: 0, pitch: 0, max: .62, ly: .25, react: 1, mode: 8, k: 1, relief: 1, air: .5, name: 'A black crumpled skull on steel posts, its eye open right through'},
  'the-gallery-is-closed': {hx: 1.2, hy: 1.08, yaw: .12, pitch: .16, max: 1.15, mode: 9, k: .55, air: 5, wall: 1.95, name: 'A figure on a plinth in a room of five tall arched windows'},
};
const COMMON = `#version 300 es
precision highp float;precision highp int;`;
const SHADOW = `uniform highp sampler2DShadow sh;uniform mat4 SM;uniform vec3 L;uniform vec3 lamc;
float lit1(vec3 P,float b){vec4 s=SM*vec4(P,1);if(s.w<=0.)return 1.;vec3 c=s.xyz/s.w;if(max(abs(c.x),abs(c.y))>.99||c.z>1.)return 1.;return texture(sh,vec3(c.xy*.5+.5,c.z*.5+.5-b));}`;
const MESH_VS = COMMON + `
layout(location=0) in vec3 p;layout(location=1) in float ao;layout(location=2) in float mat;
uniform mat3 Rm;uniform vec3 off;uniform vec2 h;uniform mat4 SM;uniform int pass;uniform float shake,tm;
out vec3 vP;out vec3 vO;out float vA;flat out int vM;
void main(){vO=p/${S16}.;vA=ao;vM=int(mat+.5);vec3 w0=vO;if(shake>0.){if(vM==1)w0.z+=sin(vO.y*8.+tm*61.)*sin(vO.x*5.+tm*37.)*.016*shake;if(vM==7)w0+=vec3(sin(tm*83.),0.,cos(tm*71.))*.006*shake;}vP=Rm*w0+off;
 if(pass==1){gl_Position=SM*vec4(vP,1);return;}
 float w=${D}-vP.z;gl_Position=vec4(vP.xy*${D}/h,(w-${D})*1.4,w);}`;
const HASH = `float h1(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}`;
const MESH_FS = COMMON + SHADOW + HASH + `
in vec3 vP;in vec3 vO;in float vA;flat in int vM;layout(location=0) out vec4 o;
uniform int pass;uniform mat3 Rm;uniform sampler2D c1,relief;uniform vec2 F,margin;uniform vec4 rect;uniform float q,res,expo,lampI,relOn,beat;uniform vec3 L2,C2,sheet;
float vn(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);
 #define H(a,b,c) h1(i+vec3(a,b,c)+9.)
 return mix(mix(mix(H(0,0,0),H(1,0,0),f.x),mix(H(0,1,0),H(1,1,0),f.x),f.y),mix(mix(H(0,0,1),H(1,0,1),f.x),mix(H(0,1,1),H(1,1,1),f.x),f.y),f.z);}
vec3 dirRad(int k,vec2 p){vec2 r=F/2.;vec2 c=vec2(k%4,k/4);return textureLod(c1,(c*r+clamp(p/2.,vec2(.5),r-.5))/(2.*F),0.).rgb;}
void main(){
 if(pass==1){o=vec4(1);return;}
 vec3 em=vM==8?vec3(1.,.035,.02)*beat:vM==1?sheet*(.45+.55*smoothstep(.95,-.7,vO.y)):vec3(0);
 if(pass==2){o=vec4(sqrt(em),1);return;}
 vec3 gN=normalize(cross(dFdx(vP),dFdy(vP)));vec3 V=normalize(vec3(0,0,${D})-vP);if(dot(gN,V)<0.)gN=-gN;vec3 N=gN;
 vec4 r=texture(relief,vec2((vO.x*500.+320.)/640.,(500.-vO.y*500.)/1000.));
 float A=vA;
 if(relOn>.5&&vM==9){vec3 on=vec3((r.rg-.5)*vec2(2.,-2.),0.);on.z=sqrt(max(.02,1.-dot(on.xy,on.xy)));vec3 geo=transpose(Rm)*gN;
  float k=smoothstep(.0,.2,vO.z)*smoothstep(.05,.3,geo.z);N=normalize(mix(gN,Rm*normalize(on),k));if(dot(N,V)<.02)N=normalize(N+V*(.02-dot(N,V)));A=mix(vA,r.b*mix(vA,1.,.6),k);}
 // plastic, steel, tube, wood, gold, red wire, paper, bakelite, beacon, skull, stone, board, rusted steel, cable, figure
 vec3 a=vec3(.05);float sp=.5,ex=14.;float n=vn(vO*9.)*.6+vn(vO*23.)*.4;
 if(vM==0){a=vec3(.030,.032,.037);sp=.32;ex=14.;}
 else if(vM==1){a=vec3(.17,.183,.198)*(.55+.9*n);sp=1.2;ex=22.;}
 else if(vM==2){a=vec3(.055);sp=1.;ex=24.;}
 else if(vM==3){a=vec3(.33,.20,.10)*(.6+.6*vn(vO*vec3(24.,5.,24.)));sp=.12;ex=10.;}
 else if(vM==4){a=vec3(.55,.34,.10)*(.7+.5*n);sp=1.4;ex=30.;}
 else if(vM==5){a=vec3(.42,.02,.02);sp=.4;}
 else if(vM==6){a=vec3(.42,.415,.40);sp=.05;}
 else if(vM==7){a=vec3(.012);sp=2.4;ex=40.;}
 else if(vM==9){a=vec3(.055);sp=1.9;ex=34.;}
 else if(vM==10){a=vec3(.19,.20,.215)*(.6+.7*n);sp=.1;ex=8.;}
 else if(vM==11){a=vec3(.012,.042,.026);sp=.5;}
 else if(vM==12){float k=smoothstep(.56,.68,vn(vO*4.+3.)*.45+vn(vO*13.)*.3+vn(vO*37.)*.25);a=mix(vec3(.12,.125,.13)*(.5+n),vec3(.055,.022,.012),k*.9);sp=mix(1.1,.12,k);ex=22.;}
 else if(vM==14){a=vec3(.10,.105,.11);sp=.8;ex=20.;}
 // the photographs, from every direction they lie in
 vec2 css=rect.xy+vec2(gl_FragCoord.x,res-gl_FragCoord.y)*rect.w/res;vec2 fp=(css+margin)/q;vec3 E=vec3(0),G=vec3(0);
 for(int k=0;k<16;k++){float an=(float(k)+.5)*.39269908;vec3 l=normalize(vec3(cos(an),-sin(an),.34));vec3 rr=dirRad(k,fp);E+=rr*max(0.,dot(N,l));
  vec3 hv=normalize(l+V);float nh=max(0.,dot(N,hv));G+=rr*(pow(nh,ex*1.6)*1.6+pow(nh,10.)*.3);}
 vec3 c=(E*a*.62+G*sp*.115)*A*expo;c=c*(.62*(1.-exp(-max(c.r,max(c.g,c.b))/.62))/(max(c.r,max(c.g,c.b))+1e-5));
 // the lamp
 vec3 lv=L-vP;float d2=dot(lv,lv);vec3 l=lv/sqrt(d2);float nl=dot(N,l),gl=dot(gN,l);float s=0.;
 {vec3 P=vP+gN*.014;vec3 t=normalize(cross(l,vec3(.31,.9,.2)));vec3 b=cross(l,t);float r0=.021,ro=6.283*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  for(int i=0;i<8;i++){float an=float(i)*2.39996+ro;s+=lit1(P+(t*cos(an)+b*sin(an))*r0*sqrt((float(i)+.5)/8.),.0009);}s/=8.;}
 s*=smoothstep(-.02,.12,gl);vec3 hv=normalize(l+V);float nh=max(0.,dot(N,hv));
 float rim=pow(1.-max(0.,dot(N,V)),3.)*smoothstep(-.2,.7,-dot(l,V))*max(0.,nl+.25);
 vec3 lc=lamc*lampI/(d2*1.5+.05);
 c+=lc*s*(a*max(0.,nl)*.95+sp*(pow(nh,ex)*.36+pow(nh,5.)*.022)*max(0.,min(1.,nl*4.))+rim*(sp*1.1+a*2.))*mix(A,1.,.45);
 c+=lc*a*A*.012;                                  // what the walls send back
 {vec3 b2=L2-vP;float q2=dot(b2,b2);c+=C2*(a*max(0.,dot(N,b2/sqrt(q2)))+sp*.05*pow(max(0.,dot(N,normalize(b2/sqrt(q2)+V))),ex))/(q2*5.+.03)*A;}
 c+=vM==8?em*3.:em;
 float m=max(c.r,max(c.g,c.b));c*=.94*(1.-exp(-m/.94))/(m+1e-5);
 c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));
 float di=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));o=vec4(c+(di-.5)/255.,1);}`;
const SCR_VS = COMMON + `
layout(location=0) in vec3 so;layout(location=1) in vec3 su;layout(location=2) in vec3 sv;layout(location=3) in vec4 ruv;layout(location=4) in float seed;
uniform mat3 Rm,Rt;uniform vec3 off;uniform vec2 h;uniform vec4 pst[80];uniform vec4 pb;flat out vec4 ps;out vec2 pu;out vec2 st;flat out vec4 vr;flat out float vs;flat out vec3 vN;out vec3 vP;
void main(){st=vec2(gl_VertexID&1,gl_VertexID>>1);vec3 p=so+su*st.x+sv*st.y;vP=Rm*p+off;vN=Rm*normalize(cross(sv,su));ps=pst[min(gl_InstanceID,79)];vec3 tq=Rt*p;pu=(tq.xy-pb.xy)/pb.zw;vr=ruv;vs=seed;float w=${D}-vP.z;gl_Position=vec4(vP.xy*${D}/h,(w-${D})*1.4-.002,w);}`;
const SCR_FS = COMMON + SHADOW + HASH + `
in vec2 st;flat in vec4 vr;flat in float vs;flat in vec3 vN;in vec3 vP;flat in vec4 ps;in vec2 pu;out vec4 o;
uniform sampler2D atlas,pic;uniform int pass,mode;uniform float k,t,lampI,still;
void main(){vec3 V=normalize(vec3(0,0,${D})-vP);float nv=dot(vN,V);if(nv<0.)discard;
 vec2 g=vec2(64.);vec2 cell=st;vec2 fw=fwidth(st*g);float big=(mode==0||mode==2)?1.-smoothstep(.28,.6,max(fw.x,fw.y)):0.;
 if(mode<5)cell=mix(st,(floor(st*g)+.5)/g,big);
 vec2 dxy=vec2(dFdx(st.x)+dFdy(st.x),dFdx(st.y)+dFdy(st.y));
 vec2 uv=mix(vr.xy,vr.zw,cell);vec3 tint=vec3(1);float on=1.;
 if(mode==0){on=ps.y;cell=clamp((cell-vec2(.5,.08))/max(.05,ps.x)+vec2(.5,.08),0.,1.);uv=mix(vr.xy,vr.zw,clamp(cell,.012,.988));tint=mix(vec3(1),vec3(1.7,.8,.12),ps.z);}
 if(mode==1){float row=floor(cell.y*g.y*max(1.,vr.w*1.6));float mv=step(.12,cell.y)*(h1(vec3(row,vs*99.,3.))-.35)*.10*t*(1.-still);uv.x=mix(vr.x,vr.z,fract(cell.x+mv));}
 if(mode==2){vec2 q0=cell;q0.x+=(h1(vec3(floor(st.y*32.),floor(t*4.),vs*9.))-.5)*1.4*(1.-ps.x)*(1.-still);vec2 d=(q0-.5)*vec2(1,-1)*vr.w;float ca=cos(vr.z),sa=sin(vr.z);d=vec2(ca*d.x-sa*d.y,sa*d.x+ca*d.y);uv=vr.xy+vec2(d.x,-d.y*.5);}
 vec3 e=textureGrad(atlas,uv,vec2(fw.x/g.x,0.)*.5*(vr.z-vr.x),vec2(0.,fw.y/g.y)*.5).rgb;e*=e;
 if(mode==2){e=textureLod(atlas,uv,0.).rgb;e*=e;vec2 id=floor(st*g*.5);
  float nz=step(.70,h1(vec3(id,floor(t*5.*(1.-still))+vs*71.)));nz=mix(.30,nz,big);float r_=smoothstep(0.,1.,ps.x*1.7-h1(vec3(floor(st*8.),vs*31.))*.7);e=mix(vec3(.50,.66,.86)*nz*.6,e*1.25,r_);}
 if(mode==1){float pr=step(h1(vec3(floor(st*vec2(7.,7.*max(1.,vr.w*2.))),vs*57.)),ps.x*1.02-.01);vec3 f=texture(pic,clamp(vec2(pu.x,1.-pu.y),.004,.996)).rgb;e=mix(e,f*f*1.15,pr);e+=vec3(.6,.8,1.)*ps.y*.9;}
 vec3 c=e*tint*on*k;
 if(mode<5&&big>0.){vec2 q=abs(fract(st*g)-.5);float d=1.-smoothstep(.30,.46,length(q));c*=mix(1.,d*1.9,big);}
 vec3 alb=vec3(.03);
 if(mode==5){vec3 q3=L-vP;float dn=dot(q3,vN);float bh=smoothstep(.0,-.12,dn);float r2=dot(q3-vN*dn,q3-vN*dn);float gw=bh*lampI*exp(-r2/.040),gs=bh*lampI*exp(-r2/.13);c=vec3(1.,.93,.80)*e*k*gw+vec3(1.,.72,.42)*gs*.11;alb=vec3(.50,.51,.53);}
 if(mode==6){alb=vec3(.05);}
 if(mode==7){alb=e*.95;float led=smoothstep(.62,.95,max(e.r,max(e.g,e.b)));float gn=smoothstep(.12,.4,e.g-e.r);c=vec3(.92,.96,1.)*led*k+vec3(.1,1.,.3)*gn*k*.8;}
 float al=1.;
 if(mode==9){float y=1.-st.y;c=vec3(.72,.92,.90)*(.35+.65*smoothstep(1.,.1,abs(st.x-.5)*2.))*k*(.7+.5*y)*ps.x;al=.0;}
 if(pass==2){o=vec4(sqrt(min(c*.5,1.)),1);return;}
 vec3 lv=L-vP;float d2=dot(lv,lv);vec3 l=lv/sqrt(d2);float nl=max(0.,dot(vN,l));vec3 lc=lamc*lampI/(d2*1.5+.05);
 if(mode!=9&&nl>0.){float s=0.;vec3 tt=normalize(cross(l,vec3(.3,.9,.2)));vec3 b=cross(l,tt);for(int i=0;i<5;i++){float an=float(i)*1.2566;s+=lit1(vP+vN*.018+(tt*cos(an)+b*sin(an))*.011,.0009);}
  vec3 hv=normalize(l+V);c+=lc*s*.2*(alb*nl*1.15+pow(max(0.,dot(vN,hv)),30.)*.12*nl);}
 if(mode>=5&&mode<9)c+=lc*alb*.04;
 float m=max(c.r,max(c.g,c.b));c*=.97*(1.-exp(-m/.97))/(m+1e-5);
 c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));o=vec4(c,al);}`;
// dust: slices of air, each lit or not by the lamp. And the lamp itself.
const AIR_VS = COMMON + `
uniform int bulb;uniform vec3 L;uniform vec2 h;uniform vec2 zr;uniform float n;out vec3 vP;out vec2 c;
void main(){c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;float z=mix(zr.x,zr.y,(float(gl_InstanceID)+.5)/n);
 if(bulb==1){vP=L+vec3(c*.34,.0);}else{vP=vec3(c*h*(${D}-z)/${D},z);}
 float w=${D}-vP.z;gl_Position=vec4(vP.xy*${D}/h,(w-${D})*1.4,w);}`;
const AIR_FS = COMMON + SHADOW + `
in vec3 vP;in vec2 c;out vec4 o;uniform int bulb;uniform float air,lampI,dz;uniform vec2 h;uniform vec4 hb;uniform vec3 ab,cb;
void main(){float di=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 if(bulb==1){float r=length(c);float v=smoothstep(.12,.05,r)*.9+.34*exp(-r*r*34.)+.12*exp(-r*r*7.);v*=smoothstep(1.,.75,r)*min(1.,lampI);o=vec4(vec3(1.,.93,.78)*v,0);return;}
 vec3 P=vP;P.z+=(di-.5)*dz;vec3 lv=L-P;float d2=dot(lv,lv);float e=smoothstep(0.,.22,1.-max(abs(c.x),abs(c.y)));
 o=vec4(lamc*lit1(P,.0009)*lampI*air*dz*e*.05/pow(d2*1.6+.12,1.5),0);
 if(hb.w>.002){vec3 q=P-hb.xyz;float t=dot(q,ab);if(t>-.05){float w=.05+.20*max(t,0.);float r=length(q-ab*t)/w;o.rgb+=cb*hb.w*exp(-r*r)*dz*e*1.7/(1.+t*2.2)*(.8+.35*sin(r*9.-t*14.));}}}`;
const BOLT_VS = COMMON + `layout(location=0) in vec4 p;uniform vec2 h;out float e;void main(){e=p.w;float w=${D}-p.z;gl_Position=vec4(p.xy*${D}/h,(w-${D})*1.4,w);}`;
const BOLT_FS = COMMON + `in float e;uniform float v;out vec4 o;void main(){float a=abs(e);o=vec4((vec3(.93,.96,1.)*smoothstep(.34,.12,a)+vec3(.35,.5,1.)*.5*exp(-a*a*5.)*(1.-a))*v,0);}`;
// the lamp on the wall behind: spliced into the room's last pass
const WALL = {uni: `uniform highp sampler2DShadow sh;uniform sampler2D mt;uniform mat4 SM;uniform vec3 L,lamc;uniform vec4 mr,ms;uniform float mOn,lampI,zw;
float lit1(vec3 P){vec4 s=SM*vec4(P,1);if(s.w<=0.)return 1.;vec3 c=s.xyz/s.w;if(max(abs(c.x),abs(c.y))>.985||c.z>1.)return 1.;return texture(sh,vec3(c.xy*.5+.5,c.z*.5+.498));}`,
 light: `if(mOn>.5){vec3 P=vec3((css-ms.xy)/ms.z*vec2(1,-1)*(${D}+zw)/${D},-zw);vec3 lv=L-P;float d2=dot(lv,lv);vec3 l=lv/sqrt(d2);
  float s=0.;float a0=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283;float rad=.016+.03*smoothstep(.3,2.,L.z+zw);
  for(int i=0;i<8;i++){float a=a0+float(i)*2.39996;s+=lit1(P+vec3(cos(a),sin(a),0.)*rad*sqrt((float(i)+.5)/8.));}s/=8.;
  vec3 nn=normalize(vec3(n.x,-n.y,n.z));vec3 k=lamc*alb*max(0.,dot(nn,l))/pow(d2*1.5+.10,1.35)*s*lampI*.30;
  vec2 e=min(css-mr.xy,mr.xy+mr.zw-css)/min(mr.z,mr.w);float inside=smoothstep(.03,.22,min(e.x,e.y));
  wl=tone(k,mix(.03+burst*.22,.30+burst*.3,inside));}`,
 over: `if(mOn>.5){vec2 mu=(css-mr.xy)/mr.zw;mu.y=1.-mu.y;if(mu.x>0.&&mu.y>0.&&mu.x<1.&&mu.y<1.){mc=textureLod(mt,mu,0.);vec2 ed=min(mu,1.-mu)*mr.zw/min(mr.z,mr.w);mc*=smoothstep(0.,.07,min(ed.x,ed.y));}}`};

const cache = new Map();
class Model {
  constructor(room, el, s) {
    const c = this.c = SET[el.dataset.model]; this.room = room; this.el = el; this.s = s; this.slug = el.dataset.model;
    this.yaw = this.ty = c.yaw; this.pitch = this.tp = c.pitch; this.L = [0, .4, -.9]; this.T = [-.95, .55, 1.05]; this.I = 0; this.t0 = performance.now(); this.intro = room.still ? 0 : 1; if (room.still) this.L = [...this.T];
    this.wall = c.wall || 1.25; this.lamc = [1, .87, .66]; this.flash = 0; this.shake = 0; this.beat = 0; this.sheet = [0, 0, 0]; this.pst = new Float32Array(320); this.Rt = [1, 0, 0, 0, 1, 0, 0, 0, 1]; this.pb = [0, 0, 1, 1]; this.Ld = this.L; this.load();
  }
  async load() {
    try {
      let b = cache.get(this.slug);
      if (!b) { const r = await fetch(`site/models/${this.slug}.bin`); if (!r.ok) throw Error(r.status); b = {buf: await r.arrayBuffer()};
        if (this.c.mode < 8) { const im = new Image(); im.src = `site/models/${this.slug}.webp`; await im.decode(); b.im = im; } cache.set(this.slug, b); }
      if (this.gone) return; this.make(b); this.play = window.Play?.(this, b); this.ready = true; this.t0 = performance.now(); this.room.wake();
    } catch (e) { if (!this.gone) this.el.classList.add('flat'); }
  }
  make({buf, im}) {
    const g = this.room.g, h = new Uint32Array(buf, 0, 4), [nv, ni, ns] = h; this.ni = ni; this.ns = ns; const o1 = 16 + ns * 56, o2 = o1 + nv * 8;
    this.res = []; this.scr = Array.from({length: ns}, (_, i) => { const f = new Float32Array(buf, 16 + i * 56, 14); return {o: [f[0], f[1], f[2]], u: [f[3], f[4], f[5]], v: [f[6], f[7], f[8]], uv: [...f.slice(9, 13)], seed: f[13], i, c: [0, 1, 2].map(k => f[k] + f[3 + k] / 2 + f[6 + k] / 2)}; }); const B = (t, d) => { const b = g.createBuffer(); g.bindBuffer(t, b); g.bufferData(t, d, g.STATIC_DRAW); this.res.push(() => g.deleteBuffer(b)); };
    const vao = () => { const v = g.createVertexArray(); g.bindVertexArray(v); this.res.push(() => g.deleteVertexArray(v)); return v; };
    this.vm = vao(); B(g.ARRAY_BUFFER, new Uint8Array(buf, o1, nv * 8)); B(g.ELEMENT_ARRAY_BUFFER, new Uint8Array(buf, o2, ni * 2));
    g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 3, g.SHORT, false, 8, 0); g.enableVertexAttribArray(1); g.vertexAttribPointer(1, 1, g.UNSIGNED_BYTE, true, 8, 6); g.enableVertexAttribArray(2); g.vertexAttribPointer(2, 1, g.UNSIGNED_BYTE, false, 8, 7);
    const P = new Int16Array(buf, o1, nv * 4); let R = 0; for (let i = 0; i < nv; i++) R = Math.max(R, P[i * 4] ** 2 + P[i * 4 + 1] ** 2 + P[i * 4 + 2] ** 2); this.R = Math.sqrt(R) / S16;
    if (ns) { this.vs = vao(); B(g.ARRAY_BUFFER, new Uint8Array(buf, 16, ns * 56)); [[3, 0], [3, 12], [3, 24], [4, 36], [1, 52]].forEach(([n, o], i) => { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, n, g.FLOAT, false, 56, o); g.vertexAttribDivisor(i, 1); }); }
    g.bindVertexArray(this.room.vao);
    if (im) { this.atlas = this.room.upload(im); this.res.push(() => g.deleteTexture(this.atlas)); }
  }
  free() { this.gone = true; clearTimeout(this.tick); this.res?.forEach(f => f()); this.drop(); }
  drop() { const g = this.room.g; this.rt?.forEach(f => f()); this.rt = null; }
  targets(w, h) {
    if (this.rt && this.w === w && this.h === h) return; this.drop(); const g = this.room.g; this.w = w; this.h = h; this.rt = [];
    const rb = (s, f, W, H) => { const r = g.createRenderbuffer(); g.bindRenderbuffer(g.RENDERBUFFER, r); s ? g.renderbufferStorageMultisample(g.RENDERBUFFER, s, f, W, H) : g.renderbufferStorage(g.RENDERBUFFER, f, W, H); this.rt.push(() => g.deleteRenderbuffer(r)); return r; };
    const fb = () => { const f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, f); this.rt.push(() => g.deleteFramebuffer(f)); return f; };
    const c = rb(4, g.RGBA8, w, h), d = rb(4, g.DEPTH_COMPONENT24, w, h); this.ms = fb(); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.RENDERBUFFER, c); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.RENDERBUFFER, d);
    const t = this.col = this.room.tex(w, h, g.RGBA8); this.rt.push(() => { g.deleteTexture(t.t); g.deleteFramebuffer(t.fb); });
    const ew = this.ew = 128, eh = this.eh = Math.round(128 * h / w), e = this.em = this.room.tex(ew, eh, g.RGBA8), ed = rb(0, g.DEPTH_COMPONENT16, ew, eh);
    g.bindFramebuffer(g.FRAMEBUFFER, e.fb); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.RENDERBUFFER, ed); this.rt.push(() => { g.deleteTexture(e.t); g.deleteFramebuffer(e.fb); });
    const n = this.sn = this.room.tier ? 768 : 1536, st = this.sh = g.createTexture(); g.bindTexture(g.TEXTURE_2D, st); g.texStorage2D(g.TEXTURE_2D, 1, g.DEPTH_COMPONENT24, n, n);
    for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_COMPARE_MODE, g.COMPARE_REF_TO_TEXTURE], [g.TEXTURE_COMPARE_FUNC, g.LEQUAL]]) g.texParameteri(g.TEXTURE_2D, k, v);
    this.sf = fb(); g.framebufferTexture2D(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.TEXTURE_2D, st, 0); g.drawBuffers([g.NONE]); g.readBuffer(g.NONE); this.rt.push(() => g.deleteTexture(st));
  }
  /* ---- the visitor ---- */
  fit(r, i) { const c = this.c, s = Math.min(i.w / (2 * c.hx), i.h / (2 * c.hy)); this.k = s; this.half = [r.w / 2 / s, r.h / 2 / s]; this.inner = [i.w / 2 / s, i.h / 2 / s]; }
  point(x, y) {                                     // over the object the lamp is in front; past its edge it swings behind
    const r = this.s.at; if (!r || !this.half) return; this.intro = 0; const X = (x - r.x - r.w / 2) / this.k, Y = -(y - r.y - r.h / 2) / this.k, e = Math.hypot(X / this.c.hx, Y / this.c.hy * .8);
    const f = e < .55 ? 1.35 - .5 * e * e : 1.2 - 2.15 * Math.min(1, Math.max(0, (e - .55) / .42)) ** 1.0; const z = this.c.back ? -this.c.back : Math.max(-this.wall + .32, f), p = (D - z) / D; this.T = [X * p, Y * p, z]; this.room.wake(); this.onlamp?.();
  }
  get angle() { return (Math.atan2(this.T[0], this.T[2]) * 180 / Math.PI + 360) % 360; }
  orbit(a) { this.intro = 0; this.T = this.at(a); this.room.wake(); }
  at(a) { a *= Math.PI / 180; const h = this.inner?.[0] ?? 1.2, z = Math.cos(a); return [Math.sin(a) * Math.min(1.45, h * .96), this.c.ly ?? .42, z > 0 ? z * 1.45 : z * (this.wall - .3)]; }
  turn(d, p = 0) { const c = this.c; this.ty += d; if (c.max) this.ty = Math.max(c.yaw - c.max, Math.min(c.yaw + c.max, this.ty)); this.tp = Math.max(c.pitch - .35, Math.min(c.pitch + .35, this.tp + p)); this.room.wake(); }
  step(dt) {
    if (!this.ready || !this.seen) return false; const still = this.room.still; let busy = false;
    if (this.intro) { const t = (performance.now() - this.t0) / 5200; if (t >= 1) { this.intro = 0; this.T = this.at(this.c.rest || 322); if (!this.c.rest) this.T[1] = .55; } else { const e = t * t * (3 - 2 * t); this.T = this.at(172 + ((this.c.rest || 322) - 172) * e); this.onlamp?.(); } busy = true; }
    const now = performance.now(), pd = Math.min(.25, (now - (this.pt || now)) / 1000); this.pt = now; if (this.play && (!still || this.c.react) && this.play.step(pd) && !still) busy = true;
    const go = (v, t, ms) => { const d = t - v; if (Math.abs(d) < .0015) return t; busy = true; return still ? t : v + d * (1 - Math.exp(-dt / ms)); };
    this.L = this.L.map((v, i) => go(v, this.T[i], 85)); this.I = go(this.I, 1, 300); this.yaw = go(this.yaw, this.ty, 110); this.pitch = go(this.pitch, this.tp, 110);
    if (!still && !busy && !this.tick) this.tick = setTimeout(() => { this.tick = 0; this.room.wake(); }, this.room.tier ? 160 : 80);
    return busy;
  }
  /* ---- drawing ---- */
  mats() {
    const y = this.yaw, p = this.pitch, cy = Math.cos(y), sy = Math.sin(y), cp = Math.cos(p), sp = Math.sin(p); let M;
    // objects turn about their own upright, then tip towards us. The bed's upright is its face.
    if (this.c.lay) { const a = p - Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a), cz = Math.cos(y + 0), sz = Math.sin(y + 0); M = [[cz, -sz, 0], [ca * sz, ca * cz, -sa], [sa * sz, sa * cz, ca]]; }
    else M = [[cy, 0, sy], [sp * sy, cp, -sp * cy], [-cp * sy, sp, cp * cy]];
    this.Rm = [M[0][0], M[1][0], M[2][0], M[0][1], M[1][1], M[2][1], M[0][2], M[1][2], M[2][2]];
    const L = this.Ld = this.flash > .02 && this.Lf ? this.Lf : this.L, d = Math.hypot(...L) || 1e-3, f = L.map(v => -v / d), up = Math.abs(f[1]) > .97 ? [1, 0, 0] : [0, 1, 0], cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nm = v => { const l = Math.hypot(...v); return v.map(x => x / l); };
    const x = nm(cr(f, up)), u = cr(x, f), R = this.R + .05, ct = 1 / Math.tan(Math.min(1.31, Math.asin(Math.min(.99, R / Math.max(d, R * 1.01))))), n = Math.max(.05, d - R), F = d + R, A = (F + n) / (F - n), Bz = -2 * F * n / (F - n), dt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const rx = [...x.map(v => v * ct), -dt(x, L) * ct], ry = [...u.map(v => v * ct), -dt(u, L) * ct], rw = [...f, -dt(f, L)], rz = rw.map((v, i) => v * A + (i === 3 ? Bz : 0));
    this.SM = [0, 1, 2, 3].flatMap(i => [rx[i], ry[i], rz[i], rw[i]]);
  }
  use(P, pass) { const g = this.room.g, u = P.u; g.useProgram(P.p); g.uniformMatrix3fv(u.Rm, false, this.Rm); g.uniform3f(u.off, 0, this.c.y || 0, 0); g.uniform2fv(u.h, this.half); g.uniformMatrix4fv(u.SM, false, this.SM); g.uniform3fv(u.L, this.Ld); g.uniform3fv(u.lamc, this.lamc); g.uniform1i(u.pass, pass); g.uniform1f(u.lampI, this.power()); return u; }
  mesh(pass) { const g = this.room.g, u = this.use(Model.pM, pass); g.uniform1f(u.beat, .12 + this.beat); g.uniform1f(u.shake, this.shake); g.uniform1f(u.tm, this.time); g.uniform3fv(u.sheet, this.sheet); g.uniform3fv(u.L2, this.view(this.c.beacon || [0, 0, 0])); g.uniform3f(u.C2, this.beat * .5, this.beat * .02, this.beat * .012); g.uniform1i(u.sh, 5); g.uniform1i(u.c1, 1); g.uniform1i(u.relief, 3); g.uniform1f(u.relOn, this.c.relief && this.room.relief ? 1 : 0); if (pass === 0) this.frameUni(u); g.bindVertexArray(this.vm); g.drawElements(g.TRIANGLES, this.ni, g.UNSIGNED_SHORT, 0); }
  frameUni(u) { const g = this.room.g, r = this.r, R = this.room; g.uniform2f(u.F, R.Fw, R.Fh); g.uniform2f(u.margin, R.mx, R.my); g.uniform4f(u.rect, r.x, r.y, r.w, r.h); g.uniform1f(u.q, R.q); g.uniform1f(u.res, this.h); g.uniform1f(u.expo, R.eye.v); }
  screens(pass) { if (!this.vs) return; const g = this.room.g, u = this.use(Model.pS, pass); g.uniform1i(u.sh, 5); g.uniform1i(u.atlas, 2); g.uniform1i(u.mode, this.c.mode); g.uniform1f(u.k, this.c.k); g.uniform1f(u.t, this.time); g.uniform1f(u.still, this.room.still ? 1 : 0); g.uniform4fv(u['pst[0]'], this.pst); g.uniformMatrix3fv(u.Rt, false, this.Rt); g.uniform4fv(u.pb, this.pb); g.uniform1i(u.pic, 4); g.activeTexture(g.TEXTURE4); g.bindTexture(g.TEXTURE_2D, this.pic || this.room.wall.t); g.activeTexture(g.TEXTURE2); g.bindTexture(g.TEXTURE_2D, this.atlas || this.room.wall.t); g.bindVertexArray(this.vs);
    if (this.c.mode === 9) { g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); g.depthMask(false); } g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, this.ns); if (this.c.mode === 9) { g.disable(g.BLEND); g.depthMask(true); } }
  before(r, i) {                                        // shadows and what the object itself gives off
    const R = this.room, g = R.g; this.r = r; this.fit(r, i); const lim = [this.inner[0] - .06, this.inner[1] - .08];
    this.time = R.still ? 6 : (performance.now() - this.t0) / 1000; this.T[0] = Math.max(-lim[0] * (D - this.T[2]) / D, Math.min(lim[0] * (D - this.T[2]) / D, this.T[0])); this.T[1] = Math.max(-lim[1], Math.min(lim[1], this.T[1]));
    const s = R.dpr * (R.tier ? .85 : 1); this.targets(Math.max(2, Math.round(r.w * s)), Math.max(2, Math.round(r.h * s))); this.mats();
    this.sync(); g.activeTexture(g.TEXTURE5); g.bindTexture(g.TEXTURE_2D, null); g.disable(g.BLEND); g.enable(g.DEPTH_TEST); g.depthFunc(g.LEQUAL); g.depthMask(true); g.clearDepth(1);
    g.bindFramebuffer(g.FRAMEBUFFER, this.sf); g.viewport(0, 0, this.sn, this.sn); g.clear(g.DEPTH_BUFFER_BIT); g.enable(g.POLYGON_OFFSET_FILL); g.polygonOffset(1.5, 2);
    g.activeTexture(g.TEXTURE5); g.bindTexture(g.TEXTURE_2D, R.nosh); this.mesh(1); g.disable(g.POLYGON_OFFSET_FILL); g.activeTexture(g.TEXTURE5); g.bindTexture(g.TEXTURE_2D, this.sh);
    g.bindFramebuffer(g.FRAMEBUFFER, this.em.fb); g.viewport(0, 0, this.ew, this.eh); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); this.mesh(2); this.screens(2);
    g.disable(g.DEPTH_TEST); g.bindVertexArray(R.vao); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, R.wall.t);
  }
  after() {                                          // the object, lit by the finished light field
    const R = this.room, g = R.g; const b = (i, t) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t); };
    b(1, R.casc[1].t); b(3, R.relief || R.wall.t); b(5, this.sh); g.enable(g.DEPTH_TEST);
    g.bindFramebuffer(g.FRAMEBUFFER, this.ms); g.viewport(0, 0, this.w, this.h); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
    this.mesh(0); this.screens(0);
    const u = this.use(Model.pA, 0); g.uniform1i(u.sh, 5); g.bindVertexArray(R.vao); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); g.depthMask(false);
    const n = R.tier ? 8 : 16, zr = [-this.wall, 1.0]; g.uniform1i(u.bulb, 0); g.uniform2fv(u.zr, zr); g.uniform1f(u.n, n); g.uniform1f(u.dz, (zr[1] - zr[0]) / n); const bm = this.beam; g.uniform4f(u.hb, ...(bm ? [...bm.p, bm.v] : [0, 0, 0, 0])); g.uniform3fv(u.ab, bm?.d || [0, 0, 1]); g.uniform3fv(u.cb, bm?.c || [0, 0, 0]); g.uniform1f(u.air, this.c.mode === 9 ? .3 + 5 * Math.min(1, Math.max(0, -this.L[2] - .5)) : this.c.air || .32); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, n);
    g.uniform1i(u.bulb, 1); if (!(this.flash > .02 && this.Lf)) g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, 1); if (this.bolt) this.drawBolt(); g.depthMask(true); g.disable(g.BLEND); g.disable(g.DEPTH_TEST);
    g.bindFramebuffer(g.READ_FRAMEBUFFER, this.ms); g.bindFramebuffer(g.DRAW_FRAMEBUFFER, this.col.fb); g.blitFramebuffer(0, 0, this.w, this.h, 0, 0, this.w, this.h, g.COLOR_BUFFER_BIT, g.NEAREST);
    g.invalidateFramebuffer(g.READ_FRAMEBUFFER, [g.COLOR_ATTACHMENT0, g.DEPTH_ATTACHMENT]); g.activeTexture(g.TEXTURE0);
  }
  /* ---- for the pieces that live on the object ---- */
  power() { return this.I * 1.35 * (this.c.lamp || 1) * (1 + this.flash * 1.6); }
  view(p) { const R = this.Rm; return [0, 1, 2].map(k => R[k] * p[0] + R[3 + k] * p[1] + R[6 + k] * p[2] + (k === 1 ? this.c.y || 0 : 0)); }
  css(v) { const r = this.s.at, z = D / (D - v[2]); return {x: r.x + r.w / 2 + v[0] * z * this.k, y: r.y + r.h / 2 - v[1] * z * this.k}; }
  spots() { return this.play?.spots?.() || []; }
  live(cv) { this.lv = cv; this.lvd = true; this.room.wake(); }
  picture(cv) { this.pcv = cv; this.room.wake(); }
  sync() {                                           // live pictures go up only when they have changed
    const g = this.room.g; if (this.pcv) { if (this.pic) g.deleteTexture(this.pic); else this.res.push(() => g.deleteTexture(this.pic)); this.pic = this.room.upload(this.pcv); this.pcv = null; }
    if (!this.lvd || !this.lv) return; this.lvd = false; const c = this.lv;
    if (this.lw !== c.width || !this.atlas) { if (this.atlas) g.deleteTexture(this.atlas); else this.res.push(() => g.deleteTexture(this.atlas)); this.atlas = this.room.upload(c); this.lw = c.width; return; }
    g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.atlas); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL, g.NONE); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, g.RGBA, g.UNSIGNED_BYTE, c); g.generateMipmap(g.TEXTURE_2D);
  }
  hit(x, y, near = 46) {                             // which panel is under the finger, and where on it
    const r = this.s.at; if (!r || !this.Rm) return null; const X = (x - r.x - r.w / 2) / this.k, Y = -(y - r.y - r.h / 2) / this.k, d = [X, Y, -D], o = [0, 0, D]; let best = null, bz = 1e9, nb = null, nd = near;
    const cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    for (const s of this.scr) { const a = this.view(s.o), b = this.view([0, 1, 2].map(k => s.o[k] + s.u[k])), c = this.view([0, 1, 2].map(k => s.o[k] + s.v[k])), u = b.map((v, k) => v - a[k]), v = c.map((w, k) => w - a[k]), n = cr(v, u), dn = dt(n, d); if (dn >= 0 && this.c.mode !== 9) continue;
      const t = dt(n, a.map((w, k) => w - o[k])) / dn, P = o.map((w, k) => w + d[k] * t - a[k]), U = dt(P, u) / dt(u, u), W = dt(P, v) / dt(v, v); if (t > 0 && t < bz && U >= 0 && U <= 1 && W >= 0 && W <= 1) { bz = t; best = {i: s.i, u: U, v: W}; }
      const q = this.css(this.view(s.c)), e = Math.hypot(q.x - x, q.y - y); if (e < nd) { nd = e; nb = {i: s.i, u: .5, v: .5}; } }
    return best || nb;
  }
  drawBolt() {
    const g = this.room.g, P = Model.pB, a = []; for (const l of this.bolt.lines) for (let i = 0; i < l.length; i++) { const p = l[i], q = l[Math.min(i + 1, l.length - 1)], o = l[Math.max(0, i - 1)], dx = q[0] - o[0], dy = q[1] - o[1], n = Math.hypot(dx, dy) || 1, w = l.w * (1 - .6 * i / l.length); const L = [p[0] - dy / n * w, p[1] + dx / n * w, p[2], -1], R = [p[0] + dy / n * w, p[1] - dx / n * w, p[2], 1]; if (!i && a.length) a.push(...a.slice(-4), ...L); a.push(...L, ...R); }
    g.useProgram(P.p); g.uniform2fv(P.u.h, this.half); g.uniform1f(P.u.v, this.bolt.v); if (!this.bv) { this.bv = g.createVertexArray(); this.bb = g.createBuffer(); this.res.push(() => { g.deleteVertexArray(this.bv); g.deleteBuffer(this.bb); }); }
    g.bindVertexArray(this.bv); g.bindBuffer(g.ARRAY_BUFFER, this.bb); g.bufferData(g.ARRAY_BUFFER, new Float32Array(a), g.DYNAMIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 4, g.FLOAT, false, 0, 0); g.drawArrays(g.TRIANGLE_STRIP, 0, a.length / 4); g.bindVertexArray(this.room.vao);
  }
  static init(room) { const g = room.g; Model.pM = room.prog(MESH_VS, MESH_FS); Model.pS = room.prog(SCR_VS, SCR_FS); Model.pA = room.prog(AIR_VS, AIR_FS); Model.pB = room.prog(BOLT_VS, BOLT_FS); }
}
Model.SET = SET; Model.WALL = WALL; window.Model = Model;
})();
