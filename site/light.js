/* The room. Everything on the page that glows is drawn into a small emissive
   field; 2D radiance cascades carry that light across the field, blocked by
   whatever is in the way; a plaster wall and the skull respond to it.
   The canvas sits behind the page, so photographs and type are never touched. */
(() => {
'use strict';
const VS = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}`;

// Emitters and blockers. Coordinates run y-down in field texels throughout.
const QUAD_VS = `#version 300 es
uniform vec4 rect;uniform vec2 F;out vec2 uv;out vec2 px;
void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1);vec2 pad=vec2(1.);
 vec2 p=mix(rect.xy-pad,rect.xy+rect.zw+pad,c);px=p-rect.xy;uv=px/rect.zw;
 gl_Position=vec4(p/F*2.-1.,0,1);}`;
const QUAD_FS = `#version 300 es
precision highp float;uniform sampler2D tex;uniform int kind;uniform vec4 rect;uniform vec3 col;uniform float dens;
in vec2 uv;in vec2 px;out vec4 o;
void main(){vec2 e=clamp(min(px,rect.zw-px)+.5,0.,1.);float cov=e.x*e.y;vec2 u=clamp(uv,0.,1.);
 if(kind==0){vec3 c=texture(tex,u).rgb;c=c*c;float a=dens*cov;o=vec4(c*col*a,a);}
 else if(kind==1){float a=texture(tex,u).a*dens*cov;o=vec4(col*a,a);}
 else if(kind==2){float a=dens*cov;o=vec4(col*a,a);}
 else if(kind==3){float a=texture(tex,u).a*dens*cov;o=vec4(0,0,0,a);}
 else if(kind==5){vec4 c=texture(tex,vec2(u.x,1.-u.y));float a=c.a*dens*cov;o=vec4(c.rgb*c.rgb*col*a,a);}
 else if(kind==6){vec4 t=texture(tex,u);float a=t.a*dens*cov;vec3 c=t.a>.003?t.rgb/t.a:vec3(0.);o=vec4(c*c*col*a,a);}
 else{vec2 d=uv*2.-1.;float a=exp(-dot(d,d)*4.)*dens*cov;o=vec4(col*a,a);}}`;

const RC_FS = `#version 300 es
precision highp float;precision highp int;
uniform sampler2D field;uniform sampler2D upper;uniform vec2 F;uniform int lvl;uniform int top;uniform float fog;out vec4 o;
const float TAU=6.28318530718;const float L=1.6;
void main(){
 int side=2<<lvl;float sp=float(1<<lvl);vec2 res=F/sp;
 vec2 fc=gl_FragCoord.xy;ivec2 tile=ivec2(fc/res);vec2 pr=fc-vec2(tile)*res;
 int d=tile.x+tile.y*side;float n=float(side*side);float an=(float(d)+.5)/n*TAU;vec2 dir=vec2(cos(an),sin(an));
 float p4=float(1<<(2*lvl));float t0=L*(p4-1.)/3.,len=L*p4;
 vec2 org=pr*sp;
 int N=lvl==0?3:lvl==1?6:lvl==2?10:14;float st=len/float(N);float lod=max(0.,log2(st)-.6);
 vec3 rad=vec3(0);float T=1.;
 for(int i=0;i<14;i++){if(i>=N)break;vec2 q=(org+dir*(t0+(float(i)+.5)*st))/F;
  if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)break;
  vec4 s=textureLod(field,q,lod);float a=min(s.a,.98);
  float k=pow(1.-a,st);rad+=T*(1.-k)*s.rgb/max(s.a,1e-4);T*=k*exp(-st*fog);if(T<.01)break;}
 if(lvl<top&&T>.01){
  int us=side*2;vec2 ur=res*.5;vec2 up=clamp(pr*.5,vec2(.5),ur-.5);vec3 m=vec3(0);
  for(int j=0;j<4;j++){int c=d*4+j;vec2 t=vec2(c%us,c/us);m+=textureLod(upper,(t*ur+up)/(2.*F),0.).rgb;}
  rad+=T*m*.25;}
 o=vec4(rad,1);}`;

// Trowelled plaster, tileable: rg = slope, b = tone, a = polish
const WALL_FS = `#version 300 es
precision highp float;out vec4 o;const float S=1024.;
vec2 h2(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float vn(vec2 p,vec2 per){vec2 i=floor(p),f=p-i;f=f*f*f*(f*(f*6.-15.)+10.);
 #define H(a) h2(mod(i+a,per)+7.).x
 return mix(mix(H(vec2(0,0)),H(vec2(1,0)),f.x),mix(H(vec2(0,1)),H(vec2(1,1)),f.x),f.y);}
float fb(vec2 u,vec2 f,int n){float a=.5,s=0.;for(int i=0;i<n;i++){s+=a*vn(u*f+float(i)*17.,f);f*=2.;a*=.5;}return s;}
float height(vec2 u){
 float w=fb(u,vec2(3),3);
 vec2 v=u+vec2(w,-w)*.12;
 float t=fb(v,vec2(4,18),4);                       // long trowel drags
 float t2=fb(v+.37,vec2(14,5),4);
 float m=smoothstep(.38,.62,fb(u+.11,vec2(4),2));
 float g=fb(u,vec2(150),3);                        // sand
 float r=1.-abs(fb(v,vec2(7,9),4)*2.-1.);           // ridges the blade left
 float pit=smoothstep(.80,.93,vn(u*vec2(70),vec2(70)))*smoothstep(.4,.7,fb(u+.5,vec2(6),2));
 return mix(t,t2,m)*.30+pow(r,9.)*.03+g*.085+w*.45-pit*.03;}
void main(){vec2 u=gl_FragCoord.xy/S,e=vec2(1./S,0);
 float a=height(u);vec2 g=vec2(height(u+e)-height(u-e),height(u+e.yx)-height(u-e.yx))*.5*46.;
 float tone=fb(u+.7,vec2(5),5);
 o=vec4(clamp(-g*.5+.5,0.,1.),tone,smoothstep(.35,.7,fb(u+.23,vec2(9,6),4)));}`;

const OUT_FS = `#version 300 es
precision highp float;precision highp int;
uniform sampler2D c0,c1,wall,relief;uniform vec2 F,view,margin;uniform float q,dpr,scroll,cap,capS,expo;uniform vec4 sk;uniform float skOn,burst;
out vec4 o;/*UNI*/
vec3 dirRad(sampler2D t,int k,int side,vec2 p,float sp){vec2 r=F/sp;vec2 c=vec2(k%side,k/side);
 return textureLod(t,(c*r+clamp(p/sp,vec2(.5),r-.5))/(2.*F),0.).rgb;}
float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
vec3 tone(vec3 c,float m){float l=lum(c)+1e-6;vec3 r=c*(m*(1.-exp(-l/m))/l);return r;}
void main(){
 vec2 css=vec2(gl_FragCoord.x,view.y*dpr-gl_FragCoord.y)/dpr;vec2 p=(css+margin)/q;
 vec2 wp=css+vec2(0,scroll);
 vec4 w=texture(wall,wp/940.);vec4 w2=texture(wall,wp.yx/2330.+.31);
 vec2 s=(w.rg-.5)*2.+(w2.rg-.5)*.7;vec3 n=normalize(vec3(s*.30,1.));
 vec3 E=vec3(0),S=vec3(0);
 for(int k=0;k<4;k++){float a=(float(k)+.5)*1.5707963;vec3 l=normalize(vec3(cos(a),sin(a),.42));
  // average neighbouring taps: hides the field's grid without blurring its shadows
  vec3 r=(dirRad(c0,k,2,p,1.)*2.+dirRad(c0,k,2,p+vec2(.8,.35),1.)+dirRad(c0,k,2,p+vec2(-.35,.8),1.)+dirRad(c0,k,2,p-vec2(.8,.35),1.)+dirRad(c0,k,2,p-vec2(-.35,.8),1.))/6.;
  E+=r*max(0.,dot(n,l));vec3 h=normalize(l+vec3(0,0,1));S+=r*pow(max(0.,dot(n,h)),18.);}
 float alb=.30*(.86+.28*w.b)*(.9+.2*w2.b);
 vec3 col=(E*alb*.40+S*(.01+.06*w.a))*expo;{float l=max(col.r,max(col.g,col.b));col*=l/(l+.03)*1.25;}
 vec3 wl=vec3(0);vec4 mc=vec4(0);/*LIGHT*/
 col=tone(col,cap)+wl+vec3(.0016);
 vec2 u=(css-sk.xy)/sk.zw;vec4 r=texture(relief,u);
 if(skOn>0.){if(u.x>0.&&u.y>0.&&u.x<1.&&u.y<1.){
  float m=smoothstep(.25,.75,r.a)*(view.x<700.?1.-smoothstep(.69,.76,u.y):1.);if(m>0.){
   vec3 N=vec3((r.rg-.5)*2.,0.);N.z=sqrt(max(.02,1.-dot(N.xy,N.xy)));N=normalize(N);
   vec3 D=vec3(0),G=vec3(0);
   for(int k=0;k<16;k++){float a=(float(k)+.5)*.39269908;vec3 l=normalize(vec3(cos(a),sin(a),.34));
    vec3 rr=dirRad(c1,k,4,p,2.);D+=rr*max(0.,dot(N,l));
    vec3 h=normalize(l+vec3(0,0,1));float nh=max(0.,dot(N,h));G+=rr*(pow(nh,60.)*2.4+pow(nh,12.)*.35);}
   vec3 b=(D*.062+G*.21)*r.b*expo;
   b=tone(b,capS)+vec3(.0010);col=mix(col,b,m);}}}
 col=max(col,0.);col=mix(col*12.92,1.055*pow(col,vec3(1./2.4))-.055,step(.0031308,col));
 /*OVER*/col=col*(1.-mc.a)+mc.rgb;
 float d=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 o=vec4(col+(d-.5)/255.,1);}`;

const BONE = [.812, .796, .708];                    // #e9e7db, linear
const Q = new URLSearchParams(location.search);

class Room {
  constructor(canvas) {
    this.cv = canvas; this.sources = []; this.ghosts = []; this.lamp = {x: 0, y: 0, v: 0, to: 0}; this.eye = {v: 1, to: 1}; this.glow = 1;
    this.still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.tier = Q.has('low') ? 1 : 0; this.slow = 0; this.ok = false; this.on = {};
    try { if (!Q.has('nogl')) this.init(); } catch (e) { console.warn('Room lighting unavailable:', e.message); }
    document.documentElement.classList.toggle('no-gl', !this.ok);
    if (!this.ok) return;
    addEventListener('scroll', () => this.wake(), {passive: true});
    document.addEventListener('visibilitychange', () => document.hidden || this.wake());
    let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { this.size(); this.measure(); }, 60); this.wake(); });
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.ok = false; document.documentElement.classList.add('no-gl'); });
    this.ro = new ResizeObserver(() => { clearTimeout(this.mt); this.mt = setTimeout(() => this.measure(), 40); });
  }
  prog(vs, fs) {
    const g = this.g, p = g.createProgram();
    for (const [t, s] of [[g.VERTEX_SHADER, vs], [g.FRAGMENT_SHADER, fs]]) {
      const h = g.createShader(t); g.shaderSource(h, s); g.compileShader(h);
      if (!g.getShaderParameter(h, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(h));
      g.attachShader(p, h);
    }
    g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw Error(g.getProgramInfoLog(p));
    const u = {}; for (let i = 0, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i < n; i++) { const a = g.getActiveUniform(p, i); u[a.name] = g.getUniformLocation(p, a.name); }
    return {p, u};
  }
  tex(w, h, f, mip, wrap) {
    const g = this.g, t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t);
    const lv = mip ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1;
    g.texStorage2D(g.TEXTURE_2D, lv, f, w, h);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, mip ? g.LINEAR_MIPMAP_LINEAR : g.LINEAR);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, wrap || g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, wrap || g.CLAMP_TO_EDGE);
    const fb = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, fb); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0);
    return {t, fb, w, h};
  }
  init() {
    const g = this.g = this.cv.getContext('webgl2', {alpha: false, antialias: false, depth: false, powerPreference: 'high-performance'});
    if (!g) throw Error('no WebGL2');
    if (!g.getExtension('EXT_color_buffer_float') & !g.getExtension('EXT_color_buffer_half_float')) throw Error('no float targets');
    g.bindVertexArray(this.vao = g.createVertexArray());
    this.pQ = this.prog(QUAD_VS, QUAD_FS); this.pR = this.prog(VS, RC_FS); const X = Model.WALL; this.pO = this.prog(VS, OUT_FS.replace('/*UNI*/', X.uni).replace('/*LIGHT*/', X.light).replace('/*OVER*/', X.over)); Model.init(this);
    const ns = this.nosh = g.createTexture(); g.bindTexture(g.TEXTURE_2D, ns); g.texStorage2D(g.TEXTURE_2D, 1, g.DEPTH_COMPONENT16, 1, 1); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.NEAREST); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.NEAREST); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_COMPARE_MODE, g.COMPARE_REF_TO_TEXTURE);
    const pw = this.prog(VS, WALL_FS);
    this.wall = this.tex(1024, 1024, g.RGBA8, true, g.REPEAT);
    g.useProgram(pw.p); g.viewport(0, 0, 1024, 1024); g.drawArrays(g.TRIANGLES, 0, 3); g.generateMipmap(g.TEXTURE_2D);
    this.ok = true; this.size();
    if (g.checkFramebufferStatus(g.FRAMEBUFFER) !== g.FRAMEBUFFER_COMPLETE) { this.ok = false; throw Error('float target incomplete'); }
    const im = new Image(); im.onload = () => { this.relief = this.upload(im); this.wake(); }; im.src = 'site/skull-relief.webp';
  }
  upload(src) {
    const g = this.g, t = g.createTexture(); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, t);
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL, g.NONE);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, src); g.generateMipmap(g.TEXTURE_2D);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
    return t;
  }
  size() {
    if (!this.ok) return; const g = this.g;
    const W = this.cv.clientWidth, H = this.cv.clientHeight; this.W = W; this.H = H;
    let d = Math.min(devicePixelRatio || 1, this.tier ? 1 : 1.5); d = Math.min(d, Math.sqrt((this.tier ? 1.2e6 : 3e6) / (W * H)));
    this.dpr = d; this.cv.width = Math.round(W * d); this.cv.height = Math.round(H * d);
    this.mx = W * .06; this.my = H * .22;
    const ew = W + 2 * this.mx, eh = H + 2 * this.my;
    const q = this.q = Math.max(3, Math.sqrt(ew * eh / (this.tier ? 24000 : W < 700 ? 40000 : 60000)));
    const Fw = Math.ceil(ew / q / 32) * 32, Fh = Math.ceil(eh / q / 32) * 32;
    if (this.Fw === Fw && this.Fh === Fh) return this.wake();
    for (const t of [this.field, ...(this.casc || [])]) if (t) { g.deleteTexture(t.t); g.deleteFramebuffer(t.fb); }
    this.Fw = Fw; this.Fh = Fh; this.field = this.tex(Fw, Fh, g.RGBA16F, true);
    this.casc = []; for (let i = 0; i < 5; i++) this.casc.push(this.tex(Fw * 2, Fh * 2, g.RGBA16F));
    this.wake();
  }

  /* ---- what is glowing ---- */
  stage(root, scroller, eye = 1, glow = 1) {                           // swap the lit things; the old ones fade as afterglow
    if (!this.ok) return; this.eye.to = eye; this.glow = glow;
    if (!this.still) for (const s of this.sources) if (s.v > .02 && s.kind !== 'skull' && s.kind !== 'model') {
      const o = s.live ? {x: 0, y: 0} : this.offset(s); s.scroller = null; s.live = false;
      if (s.rects) s.rects = s.rects.map(r => ({...r, x: r.x + o.x, y: r.y + o.y}));
      s.to = 0; this.ghosts.push(s);
    } else this.free(s);
    this.ghosts.splice(0, Math.max(0, this.ghosts.length - 40)).forEach(s => this.free(s));
    this.ro.disconnect(); this.root = root; this.scroller = scroller; this.sources = [];
    let i = 0;
    for (const el of root.querySelectorAll('[data-light],[data-glow],[data-read],[data-skull],[data-model],[data-feed]')) {
      const d = el.dataset, kind = 'light' in d ? 'photo' : 'glow' in d ? 'text' : 'read' in d ? 'lines' : 'model' in d ? 'model' : 'feed' in d ? 'feed' : 'skull';
      const s = {el, kind, v: 0, to: d.lit === '0' ? 0 : 1, scroller: el.closest('[data-fixed]') ? null : scroller, live: !!el.closest('[data-live]'), off: d.lit === '0', wait: this.still ? 0 : Math.min(i++ * 45, 500)};
      if (this.still) s.v = s.to; if (d.flare) { s.v = +d.flare; s.wait = 0; s.slow = 420; } if (d.late) s.wait = this.still ? 0 : +d.late;
      el._src = s; this.sources.push(s);
      if (kind === 'photo') this.photo(s);
      if (kind === 'model') { if (this.model?.el === el) this.model.s = s; else { this.model?.free(); this.model = new Model(this, el, s); } }
    }
    if (this.model && !this.model.el.isConnected) { this.model.free(); this.model = null; }
    this.ro.observe(root); this.measure();
    document.fonts?.ready.then(() => this.root === root && this.measure());
  }
  free(s) { if (s.kind === 'model') return; if (s.tex) this.g.deleteTexture(s.tex); s.tex = null; }
  photo(s) {
    const im = s.el, go = () => {
      if (!this.ok || s.tex) return; const n = 48, c = document.createElement('canvas'); c.width = c.height = n;
      const x = c.getContext('2d', {willReadFrequently: true}); x.imageSmoothingQuality = 'high';
      // step down through 192 so small bright LEDs are averaged, not skipped
      const m = document.createElement('canvas'); m.width = m.height = 192; const y = m.getContext('2d'); y.imageSmoothingQuality = 'high';
      try { y.drawImage(im, 0, 0, 192, 192); x.drawImage(m, 0, 0, n, n);
        const p = x.getImageData(0, 0, n, n), a = p.data; let sum = 0, pk = 0;
        for (let i = 0; i < a.length; i += 4) {     // push the colour a little: LEDs clip to white on camera
          const l = (a[i] + a[i + 1] + a[i + 2]) / 3; for (let k = 0; k < 3; k++) a[i + k] = Math.max(0, Math.min(255, l + (a[i + k] - l) * 1.6));
          const L = ((.2126 * a[i] + .7152 * a[i + 1] + .0722 * a[i + 2]) / 255) ** 2; sum += L; pk = Math.max(pk, L); }
        if (!pk && (s.blank = (s.blank || 0) + 1) < 12) return void setTimeout(go, 120); // WebKit can hand over an undecoded picture
        x.putImageData(p, 0, 0); s.gain = Math.min(22, 1.45 / (sum / (n * n) + .012));
      } catch (e) { return; }
      s.tex = this.upload(c); if (!this.still) s.v = Math.min(s.v, .001); this.wake();
    };
    const ready = () => im.decode().then(go, go);
    if (im.complete && im.naturalWidth) ready(); im.addEventListener('load', ready);
  }
  fed(s) {                                           // a live piece hands over a very small picture of itself
    const f = s.el._feed; if (!f) return s.tex; if (s.n === f.v || !s.el.isConnected) return s.tex; s.n = f.v; const g = this.g, c = f.cv; g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    if (!s.tex || s.tw !== c.width || s.th !== c.height) { this.free(s); s.tex = g.createTexture(); s.tw = c.width; s.th = c.height; g.bindTexture(g.TEXTURE_2D, s.tex); for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, c); }
    else { g.bindTexture(g.TEXTURE_2D, s.tex); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, g.RGBA, g.UNSIGNED_BYTE, c); }
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); return s.tex;
  }
  offset(s) {
    if (!s.scroller) return {x: 0, y: 0};
    return s.scroller === window ? {x: -scrollX, y: -scrollY} : {x: -s.scroller.scrollLeft, y: -s.scroller.scrollTop};
  }
  measure() {
    if (!this.ok || !this.root) return;
    for (const s of this.sources) {
      const o = this.offset(s), b = s.el.getBoundingClientRect(), rel = r => ({x: r.left - o.x, y: r.top - o.y, w: r.width, h: r.height});
      if (s.kind === 'lines') {
        const r = document.createRange(); r.selectNodeContents(s.el); const L = [];
        for (const c of r.getClientRects()) { if (c.width < 2) continue; const l = L.at(-1); const k = rel(c);
          if (l && Math.abs(l.y - k.y) < 4) l.w = Math.max(l.w, k.x + k.w - l.x); else L.push(k); }
        s.rects = L.map(l => ({x: l.x, y: l.y + l.h * .3, w: l.w, h: l.h * .42}));
      } else {
        s.rects = [rel(b)];
        if (s.kind === 'text' && b.width) this.type(s, b);
      }
    }
    this.wake();
  }
  type(s, b) {                                       // the letters themselves, so they glow and cast shadows as letters
    const cs = getComputedStyle(s.el), key = [b.width | 0, b.height | 0, cs.font, document.fonts?.status].join(); if (s.key === key) return; s.key = key;
    const k = Math.min(.5, 900 / b.width), c = document.createElement('canvas'); c.width = Math.max(2, Math.ceil(b.width * k)); c.height = Math.max(2, Math.ceil(b.height * k));
    const x = c.getContext('2d'); x.scale(k, k); x.font = cs.font; x.fillStyle = '#fff'; const m = x.measureText('Hx');
    const tw = document.createTreeWalker(s.el, NodeFilter.SHOW_TEXT), r = document.createRange();
    for (let n; (n = tw.nextNode());) for (const w of n.data.matchAll(/\S+/g)) {
      r.setStart(n, w.index); r.setEnd(n, w.index + w[0].length); const q = r.getBoundingClientRect(); if (!q.width) continue;
      const f = getComputedStyle(n.parentElement).font; if (f !== x.font) x.font = f;
      const mw = x.measureText(w[0]).width || 1; x.save();
      x.translate(q.left - b.left, q.top - b.top + (q.height - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent); x.scale(q.width / mw, 1); x.fillText(w[0], 0, 0); x.restore();
    }
    this.free(s); s.tex = this.upload(c);
  }
  // turn one thing up and the others down; null returns the room to normal
  favour(keep) {
    if (!this.ok) return;
    for (const s of this.sources) if (!('lit' in s.el.dataset)) s.to = !keep || s.kind === 'skull' || s.kind === 'model' || keep.contains(s.el) ? 1 : s.kind === 'photo' ? .10 : .3;
    this.wake();
  }

  set(el, to, ms) { const s = el?._src; if (!s) return; s.to = to; s.slow = ms; s.wait = 0; this.wake(); }
  dark(but) { for (const s of this.sources) if (s.kind !== 'skull' && s.kind !== 'model' && !but?.contains(s.el)) { s.to = 0; s.slow = 90; s.wait = 0; } this.wake(); }

  /* ---- drawing ---- */
  wake() { if (this.ok && !this.raf && !document.hidden) this.raf = requestAnimationFrame(t => this.frame(t)); }
  frame(t) {
    this.raf = 0; if (!this.ok) return;
    const gap = t - (this.last || t), dt = Math.min(50, gap || 16); this.last = t; let busy = false;
    if (gap > 4 && gap < 200) { this.slow = this.slow * .92 + (gap > (this.paced ? 48 : 24) ? 1 : 0) * .08; if (this.slow > .75 && !this.tier && !Q.has('hold')) { this.tier = 1; this.slow = 0; this.size(); } }
    const ease = (s, ms) => { const d = s.to - s.v; if (Math.abs(d) < .004) { s.v = s.to; return; } s.v = this.still ? s.to : s.v + d * (1 - Math.exp(-dt / ms)); busy = true; };
    for (const s of this.sources) { if (s.wait > 0) { s.wait -= dt; busy = true; continue; } if (s.kind === 'photo' && !s.tex) continue; ease(s, s.slow || (s.to < s.v ? 150 : 200)); }
    for (const s of this.ghosts) ease(s, 130); this.ghosts = this.ghosts.filter(s => s.v > .01 || (this.free(s), false));
    ease(this.lamp, this.lamp.to ? 90 : 350); ease(this.eye, 260);
    if (this.live) busy = true; if (this.model?.step(dt)) busy = true; if (this.model?.play) this.model.onsay?.(this.model.play.said || '');
    this.draw(); if (busy) this.wake();
  }
  draw() {
    const g = this.g, {Fw, Fh, q, mx, my} = this, F = [Fw, Fh];
    g.activeTexture(g.TEXTURE0); const M = this.model, ms = M && this.sources.includes(M.s) ? M.s : null; let mr = null;
    if (ms?.rects) { const o = this.offset(ms), b = ms.rects[0], r = ms.at = {x: b.x + o.x, y: b.y + o.y, w: b.w, h: b.h}; M.seen = r.w > 8 && r.y < this.H && r.y + r.h > 0; if (M.seen && M.ready) { const g = .09 * Math.min(r.w, r.h); mr = {x: r.x - g, y: r.y - g, w: r.w + 2 * g, h: r.h + 2 * g}; M.before(mr, r); } } else if (M) M.seen = false;
    g.bindFramebuffer(g.FRAMEBUFFER, this.field.fb); g.viewport(0, 0, Fw, Fh); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT);
    g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
    const {p, u} = this.pQ; g.useProgram(p); g.uniform2fv(u.F, F);
    const lo = -my, hi = this.H + my; let skull = null;
    const quad = (r, kind, tex, col, dens) => {
      g.uniform4f(u.rect, (r.x + mx) / q, (r.y + my) / q, r.w / q, r.h / q); g.uniform1i(u.kind, kind); g.uniform3fv(u.col, col); g.uniform1f(u.dens, dens);
      if (tex) g.bindTexture(g.TEXTURE_2D, tex); g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
    };
    const one = s => {
      if (!s.rects || (s.live && s.v < .01 && s.kind !== 'skull')) return; if (s.live && s.el.isConnected) { const b = s.el.getBoundingClientRect(); s.at = {x: b.x, y: b.y, w: b.width, h: b.height}; } if (s.live && s.at) s.rects = [s.at]; const o = s.live ? {x: 0, y: 0} : this.offset(s);
      for (const r0 of s.rects) {
        const r = {x: r0.x + o.x, y: r0.y + o.y, w: r0.w, h: r0.h}; if (r.y > hi || r.y + r.h < lo || !r.w) continue;
        if (s.kind === 'skull') { skull = r; if (this.relief) quad(r, 3, this.relief, BONE, 1 - Math.exp(-q / (r.w * .2))); }
        else if (s.kind === 'model') { if (s === ms && mr) quad({x: mr.x, y: mr.y, w: mr.w, h: mr.h}, 5, M.em.t, [M.I * 5, M.I * 5, M.I * 5], 1 - Math.exp(-q / (r.w * .16))); }
        else if (s.kind === 'feed') { if (this.fed(s)) { const k = s.el._feed.gain * s.v; quad(r, 6, s.tex, [k, k, k], 1 - Math.exp(-q / 52)); } }
        else if (s.kind === 'photo') { if (s.tex) { const a = 1 - Math.exp(-q / (Math.min(r.w, r.h) * .34)), k = s.gain * s.v; quad(r, 0, s.tex, [k, k, k], a); } }
        else if (s.kind === 'text') { if (s.tex) quad(r, 1, s.tex, BONE.map(c => c * .15 * this.glow * s.v), .62); }
        else quad(r, 2, null, BONE.map(c => c * .05 * this.glow * s.v), Math.min(.12, q * .016));
      }
    };
    this.ghosts.forEach(one); this.sources.forEach(one);
    if (this.live) for (const s of this.live) { const b = s.el.getBoundingClientRect(); s.rects = [{x: b.x, y: b.y, w: b.width, h: b.height}]; one(s); }
    if (mr) for (const p of M.spots()) quad({x: p.x - p.r, y: p.y - p.r, w: 2 * p.r, h: 2 * p.r}, 4, null, p.c, .5);
    const l = this.lamp; if (l.v > .01) { const R = Math.max(13, q * 2.2); quad({x: l.x - R, y: l.y - R, w: 2 * R, h: 2 * R}, 4, null, [17 * l.v, 15 * l.v, 11.8 * l.v], .5); }
    g.disable(g.BLEND); g.bindTexture(g.TEXTURE_2D, this.field.t); g.generateMipmap(g.TEXTURE_2D);
    const R = this.pR; g.useProgram(R.p); g.uniform1i(R.u.field, 0); g.uniform1i(R.u.upper, 1); g.uniform2fv(R.u.F, F); g.uniform1i(R.u.top, 4); g.uniform1f(R.u.fog, q * .0034); g.viewport(0, 0, Fw * 2, Fh * 2);
    for (let i = 4; i >= 0; i--) {
      g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, i < 4 ? this.casc[i + 1].t : this.wall.t);
      g.bindFramebuffer(g.FRAMEBUFFER, this.casc[i].fb); g.uniform1i(R.u.lvl, i); g.drawArrays(g.TRIANGLES, 0, 3);
    }
    if (mr) M.after();
    const O = this.pO; g.useProgram(O.p); g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, this.cv.width, this.cv.height);
    [['c0', this.casc[0].t], ['c1', this.casc[1].t], ['wall', this.wall.t], ['relief', this.relief || this.wall.t], ['mt', mr ? M.col.t : this.wall.t], ['sh', mr ? M.sh : this.nosh]].forEach(([n, t], i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t); g.uniform1i(O.u[n], i); });
    g.uniform1f(O.u.mOn, mr ? 1 : 0); if (mr) { g.uniformMatrix4fv(O.u.SM, false, M.SM); g.uniform3fv(O.u.L, M.Ld); g.uniform4f(O.u.mr, mr.x, mr.y, mr.w, mr.h); g.uniform4f(O.u.ms, mr.x + mr.w / 2, mr.y + mr.h / 2, M.k, 0); g.uniform1f(O.u.lampI, M.power()); g.uniform3fv(O.u.lamc, M.lamc); g.uniform1f(O.u.burst, M.flash); g.uniform1f(O.u.zw, M.wall); }
    g.uniform2fv(O.u.F, F); g.uniform2f(O.u.view, this.W, this.cv.height / this.dpr); g.uniform2f(O.u.margin, mx, my); g.uniform1f(O.u.q, q); g.uniform1f(O.u.dpr, this.dpr);
    const sc = this.scroller && this.scroller !== window ? this.scroller.scrollTop : scrollY;
    g.uniform1f(O.u.scroll, sc % (940 * 2330)); g.uniform1f(O.u.expo, this.eye.v); g.uniform1f(O.u.cap, .08); g.uniform1f(O.u.capS, this.W < 700 ? .16 : .21);
    g.uniform4f(O.u.sk, skull?.x || 0, skull?.y || 0, skull?.w || 1, skull?.h || 1); g.uniform1f(O.u.skOn, skull && this.relief ? 1 : 0);
    g.drawArrays(g.TRIANGLES, 0, 3); g.activeTexture(g.TEXTURE0);
  }
}
window.Room = Room;
})();
