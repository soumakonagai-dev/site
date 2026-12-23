'use strict';
/* 土台: 数学・セーブ・ノイズ・水の光学・描画パイプライン */
const LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname);
const QS = new URLSearchParams(LOCAL ? location.search : '');
const $ = s => document.querySelector(s);
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const TAU = Math.PI * 2;
const yen = n => '¥' + Math.round(n).toLocaleString('ja-JP');
const lin = hex => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
const mixc = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const R = Math.random, rr = (a, b) => a + (b - a) * R();

/* ---- ノイズ(JS側) ---- */
const _perm = (() => { const r = rng(77), a = new Float32Array(65536); for (let i = 0; i < 65536; i++) a[i] = r(); return a; })();
const _h2 = (x, y) => _perm[((x & 255) << 8) | (y & 255)];
function vnoise(x, y) { const xi = Math.floor(x), yi = Math.floor(y); let u = x - xi, v = y - yi; u = u * u * u * (u * (u * 6 - 15) + 10); v = v * v * v * (v * (v * 6 - 15) + 10); return lerp(lerp(_h2(xi, yi), _h2(xi + 1, yi), u), lerp(_h2(xi, yi + 1), _h2(xi + 1, yi + 1), u), v) * 2 - 1; }
function fbm(x, y, o = 4) { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * vnoise(x, y); x = x * 2.03 + 17.1; y = y * 2.03 + 5.3; a *= .5; } return s; }
function ridge(x, y, o = 4) { let s = 0, a = .5; for (let i = 0; i < o; i++) { const n = 1 - Math.abs(vnoise(x, y)); s += a * n * n; x = x * 2.07 + 9.2; y = y * 2.07 + 31.7; a *= .5; } return s; }
function n3(x, y, z) { return (vnoise(x + z * 1.7, y - z * .9) + vnoise(y + 31 + x * .6, z + 11) + vnoise(z + 57 - y * .5, x + 91)) / 1.8; }

/* ---- セーブ ---- */
const SAVE_KEY = 'deep-sea-drone-v1';
const newSave = () => ({ money: 0, up: { hull: 0, bat: 0, thr: 0, lamp: 0, hold: 0, press: 0 }, wp: { harpoon: 1, shock: 0, torpedo: 0, laser: 0 }, tank: 0, decor: 0, fish: [], dex: {}, boss: {}, dives: 0, earned: 0, last: Date.now(), till: 0, uid: 1, tut: 0, coach: 0, set: { vol: .7, sens: 1, q: 'auto', inv: 0 } });
let S = (() => { const n = newSave(); if (QS.has('new')) return n; try { const o = JSON.parse(localStorage.getItem(SAVE_KEY)); if (o) return { ...n, ...o, up: { ...n.up, ...o.up }, wp: { ...n.wp, ...o.wp }, set: { ...n.set, ...o.set } }; } catch (e) { } return n; })();
const save = () => { S.last = Date.now(); if (!QS.has('new')) try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { } };

/* ---- 水の光学: 赤い光から先に消える ---- */
THREE.ShaderChunk.fog_fragment = `
#ifdef USE_FOG
  vec3 wT = exp(-vFogDepth*fogDensity*vec3(1.6,.92,.78));
  gl_FragColor.rgb = gl_FragColor.rgb*wT + fogColor*(1.-exp(-vFogDepth*fogDensity*1.5))*gl_FragColor.a;
#endif`;

/* ---- くり返しノイズ(式で焼く): R=雲 G=別の雲 B=細かい粒 A=うろこ/ひび ---- */
const noiseTex = (() => {
  const N = 256, d = new Uint8Array(N * N * 4), r = rng(5);
  const lat = (n, sd) => { const q = rng(sd), a = new Float32Array(n * n); for (let i = 0; i < n * n; i++) a[i] = q(); return (x, y) => { x *= n; y *= n; const xi = Math.floor(x), yi = Math.floor(y); let u = x - xi, v = y - yi; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const g = (i, j) => a[((j % n + n) % n) * n + ((i % n + n) % n)]; return lerp(lerp(g(xi, yi), g(xi + 1, yi), u), lerp(g(xi, yi + 1), g(xi + 1, yi + 1), u), v); }; };
  const A = [4, 8, 16, 32, 64].map((n, i) => lat(n, 11 + i)), B = [5, 10, 20, 40, 80].map((n, i) => lat(n, 41 + i));
  const C = 18, px = [], q = rng(9); for (let i = 0; i < C * C; i++) px.push([q() * .8 + .1, q() * .8 + .1]);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N; let a = 0, b = 0, w = .5; for (let k = 0; k < 5; k++) { a += A[k](u, v) * w; b += B[k](u, v) * w; w *= .5; }
    const cx = Math.floor(u * C), cy = Math.floor(v * C); let f1 = 9, f2 = 9;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const p = px[((cy + j + C) % C) * C + (cx + i + C) % C]; const dx = cx + i + p[0] - u * C, dy = cy + j + p[1] - v * C, D = Math.sqrt(dx * dx + dy * dy); if (D < f1) { f2 = f1; f1 = D; } else if (D < f2) f2 = D; }
    const o = (y * N + x) * 4; d[o] = clamp((a - .22) / .56) * 255; d[o + 1] = clamp((b - .22) / .56) * 255; d[o + 2] = (.6 * r() + .4 * B[4](u, v)) * 255; d[o + 3] = clamp((f2 - f1) * 1.5) * 255;
  }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
})();
const UT = { value: 0 }, UN = { value: noiseTex };

/* ---- 描画 ---- */
const canvas = $('#c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, depth: false });
renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.info.autoReset = false;

const FS = {
  scene: new THREE.Scene(), cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), mesh: null,
  mat(frag, uniforms, extra) { return new THREE.ShaderMaterial({ uniforms, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 vUv;\n' + frag, ...extra }); },
  draw(mat, rt) { this.mesh.material = mat; renderer.setRenderTarget(rt); renderer.render(this.scene, this.cam); }
};
FS.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); FS.mesh.frustumCulled = false; FS.scene.add(FS.mesh);

const RT = (w, h, depth) => { const t = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: !!depth }); if (depth) { t.depthTexture = new THREE.DepthTexture(w, h); t.depthTexture.type = THREE.UnsignedIntType; } return t; };

const GLOWS = 6;
const post = {
  scale: 1, w: 0, h: 0, exposure: 1.15, auto: true, _ft: 16, _tk: 0,
  // 光の筋に使うスポットライトと、にじむ点の光
  spot: { pos: V3(), dir: V3(0, 0, 1), color: V3(), cosO: .8, cosI: .95, range: 40 },
  glows: Array.from({ length: GLOWS }, () => ({ pos: V3(), col: V3() })), fogK: .05, sun: 0, sunCol: V3(.1, .3, .5), sunClip: 1e9,
  sonar: { o: V3(), r: -1 }, hurt: 0, glitch: 0, ink: 0, fade: 1, grain: 1, vig: 1,
  init() {
    const cm = { tDepth: { value: null }, iP: { value: new THREE.Matrix4() }, cW: { value: new THREE.Matrix4() }, cP: { value: V3() } };
    const REC = 'uniform sampler2D tDepth;uniform mat4 iP,cW;uniform vec3 cP;vec3 wpos(vec2 u){float z=texture2D(tDepth,u).r;vec4 v=iP*vec4(u*2.-1.,z*2.-1.,1.);v/=v.w;return (cW*vec4(v.xyz,1.)).xyz;}\n';
    this.cm = cm;
    this.mVol = FS.mat(REC + `uniform vec3 sP,sD,sC;uniform vec4 sA;uniform vec3 gP[${GLOWS}],gC[${GLOWS}];uniform float T,K,sun,clipZ;uniform vec3 sunC;uniform sampler2D N;uniform vec2 px;
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){
  vec3 w=wpos(vUv),rd=w-cP;float L=length(rd);rd/=L;float far=min(L,sA.z*1.25);vec3 ext=K*vec3(2.5,1.,.78);
  vec3 sum=vec3(0.);float j=ign(gl_FragCoord.xy);
  const int S=16;float pt=0.;
  for(int i=0;i<S;i++){float f=(float(i)+j)/float(S);float t=far*f*f;float dt=t-pt;pt=t;vec3 p=cP+rd*t;
    vec3 l=p-sP;float d=length(l)+1e-3;float c=dot(l/d,sD);
    float dens=.35+1.3*texture2D(N,p.xz*.045+vec2(T*.006,p.y*.05)).r*texture2D(N,p.yx*.07-vec2(T*.008,p.z*.04)).g*1.6;
    float cone=smoothstep(sA.x,sA.y,c);cone*=cone;
    float a=cone/(.6+d*d*.1)*smoothstep(sA.z,sA.z*.3,d);
    if(p.z<clipZ) sum+=sC*a*dens*exp(-(t+d)*ext)*dt;
    if(sun>0.&&p.z<clipZ){vec2 q=p.xz+vec2(.35,.2)*p.y;float s=texture2D(N,q*.021+T*.0016).r*texture2D(N,q*.034-T*.0023).g;s=smoothstep(.2,.5,s);sum+=sunC*sun*s*exp(-t*ext*1.4)*dt*.06;}
  }
  for(int i=0;i<${GLOWS};i++){vec3 g=gP[i]-cP;float b=dot(g,rd);float h=sqrt(max(dot(g,g)-b*b,.0016));float I=(atan((L-b)/h)-atan(-b/h))/h;sum+=gC[i]*I*exp(-length(g)*ext*1.2);}
  gl_FragColor=vec4(min(sum,vec3(40.)),1.);
}`, { ...cm, sP: { value: this.spot.pos }, sD: { value: this.spot.dir }, sC: { value: this.spot.color }, sA: { value: new THREE.Vector4() }, gP: { value: this.glows.map(g => g.pos) }, gC: { value: this.glows.map(g => g.col) }, T: UT, K: { value: .05 }, sun: { value: 0 }, sunC: { value: this.sunCol }, clipZ: { value: 1e9 }, N: UN, px: { value: new THREE.Vector2() } });
    this.mDown = FS.mat(`uniform sampler2D t;uniform vec2 px;uniform float first;void main(){vec3 c=texture2D(t,vUv).rgb*4.;c+=texture2D(t,vUv+px).rgb+texture2D(t,vUv-px).rgb+texture2D(t,vUv+vec2(px.x,-px.y)).rgb+texture2D(t,vUv+vec2(-px.x,px.y)).rgb;c/=8.;
      if(first>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(.55,2.2,l);c=min(c,vec3(12.));}gl_FragColor=vec4(c,1.);}`, { t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 } });
    this.mUp = FS.mat(`uniform sampler2D t,b;uniform vec2 px;void main(){vec3 c=vec3(0.);c+=texture2D(t,vUv+vec2(-2.*px.x,0.)).rgb+texture2D(t,vUv+vec2(2.*px.x,0.)).rgb+texture2D(t,vUv+vec2(0.,2.*px.y)).rgb+texture2D(t,vUv-vec2(0.,2.*px.y)).rgb;
      c+=2.*(texture2D(t,vUv+px).rgb+texture2D(t,vUv-px).rgb+texture2D(t,vUv+vec2(px.x,-px.y)).rgb+texture2D(t,vUv+vec2(-px.x,px.y)).rgb);gl_FragColor=vec4(texture2D(b,vUv).rgb+c/12.*.95,1.);}`, { t: { value: null }, b: { value: null }, px: { value: new THREE.Vector2() } });
    this.mFin = FS.mat(REC + `uniform sampler2D tS,tV,tB,N;uniform vec2 px,vx;uniform float T,ex,hurt,gl,ink,fade,grain,vig,sR;uniform vec3 sO;
vec3 aces(vec3 v){v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v;vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.4329510)+.238081;v=a/b;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*v,0.,1.);}
float lu(vec3 c){return dot(c,vec3(.3,.59,.11))/(1.+dot(c,vec3(.3,.59,.11)));}
vec3 fx(vec2 u){vec3 m=texture2D(tS,u).rgb;float M=lu(m),n=lu(texture2D(tS,u+vec2(0.,px.y)).rgb),s=lu(texture2D(tS,u-vec2(0.,px.y)).rgb),e=lu(texture2D(tS,u+vec2(px.x,0.)).rgb),w=lu(texture2D(tS,u-vec2(px.x,0.)).rgb);
  float hi=max(M,max(max(n,s),max(e,w))),lo=min(M,min(min(n,s),min(e,w)));if(hi-lo<max(.02,hi*.1))return m;vec2 d=vec2((n-s),(w-e));d=vec2(n-s,-(e-w));d/=max(length(d),1e-4);d=vec2(d.x,d.y);
  return .5*m+.25*(texture2D(tS,u+d*px*.9).rgb+texture2D(tS,u-d*px*.9).rgb);}
void main(){
  vec2 u=vUv;vec2 c=u-.5;float r2=dot(c,c);
  if(gl>0.){float b=step(.93,texture2D(N,vec2(floor(u.y*46.)*.021,floor(T*24.)*.137)).r+gl*.35);u.x+=b*gl*.05*(texture2D(N,vec2(T*3.1,floor(u.y*46.)*.07)).g-.5);}
  vec3 col=fx(u);float ca=r2*(.0035+gl*.02);col.r=mix(col.r,texture2D(tS,u+c*ca).r,.8);col.b=mix(col.b,texture2D(tS,u-c*ca).b,.8);
  vec3 v=texture2D(tV,u).rgb*.28;for(int i=0;i<6;i++){float a=float(i)*1.0472+.4;v+=texture2D(tV,u+vec2(cos(a),sin(a))*vx*1.35).rgb*.12;}
  col+=v;
  if(sR>=0.){vec3 w=wpos(u);float d=distance(w,sO);float k=sR-d;float band=exp(-abs(k)*2.2)*1.3+(k>0.?exp(-k*.22)*.22:0.);float ln=smoothstep(.75,1.,sin(w.y*9.)*.5+.5)*.6+.4;float e=fract(w.x*.25)<.02||fract(w.z*.25)<.02?1.8:1.;col+=vec3(.05,.55,.5)*band*ln*e*smoothstep(85.,20.,d)*step(d,84.);}
  col+=texture2D(tB,u).rgb*.16;
  col=mix(col,vec3(.004,.003,.006),ink*(.75+.25*texture2D(N,u*.7+T*.03).r));
  col*=ex;col*=1.-vig*smoothstep(.12,.62,r2)*.72;
  col=mix(col,vec3(.5,.02,.01)*(.25+lu(col)),hurt*smoothstep(.05,.45,r2)*.8);
  col=aces(col);col=mix(12.92*col,1.055*pow(max(col,1e-5),vec3(1./2.4))-.055,step(.0031308,col));
  float g=texture2D(N,gl_FragCoord.xy/256.+fract(vec2(T*7.13,T*3.71))).b-.5;col+=g*.032*grain*(1.-lu(col));
  gl_FragColor=vec4(col*fade,1.);
}`, { ...cm, tS: { value: null }, tV: { value: null }, tB: { value: null }, N: UN, px: { value: new THREE.Vector2() }, vx: { value: new THREE.Vector2() }, T: UT, ex: { value: 1 }, hurt: { value: 0 }, gl: { value: 0 }, ink: { value: 0 }, fade: { value: 1 }, grain: { value: 1 }, vig: { value: 1 }, sR: { value: -1 }, sO: { value: this.sonar.o } });
  },
  resize(force) {
    const W = innerWidth, H = innerHeight, dpr = Math.min(devicePixelRatio || 1, 1.5);
    const cap = Math.sqrt(1.5e6 / (W * H * dpr * dpr)); this.base = Math.min(1, cap) * dpr;
    const cw = Math.round(W * this.base), ch = Math.round(H * this.base);
    if (canvas.width !== cw || canvas.height !== ch) { renderer.setPixelRatio(1); renderer.setSize(cw, ch, false); force = true; }
    const w = Math.max(320, Math.round(cw * this.scale)), h = Math.max(180, Math.round(ch * this.scale)); if (!force && w === this.w && h === this.h) return; this.w = w; this.h = h;
    [this.rt, this.vol, ...(this.dn || []), ...(this.up || [])].forEach(t => { if (t) { if (t.depthTexture) t.depthTexture.dispose(); t.dispose(); } });
    this.rt = RT(w, h, true); this.vol = RT(w >> 1, h >> 1); this.dn = []; this.up = []; for (let i = 1; i <= 5; i++) { this.dn.push(RT(Math.max(2, w >> i), Math.max(2, h >> i))); if (i < 5) this.up.push(RT(Math.max(2, w >> i), Math.max(2, h >> i))); }
  },
  render(scene, cam) {
    const u = this.cm; u.tDepth.value = this.rt.depthTexture; u.iP.value.copy(cam.projectionMatrixInverse); u.cW.value.copy(cam.matrixWorld); u.cP.value.setFromMatrixPosition(cam.matrixWorld);
    renderer.info.reset(); renderer.setRenderTarget(this.rt); renderer.clear(); renderer.render(scene, cam);
    const m = this.mVol.uniforms, s = this.spot; m.sA.value.set(s.cosO, s.cosI, s.range, 0); m.K.value = this.fogK; m.sun.value = this.sun; m.clipZ.value = this.sunClip; FS.draw(this.mVol, this.vol);
    let src = this.rt; for (let i = 0; i < 5; i++) { const d = this.mDown.uniforms; d.t.value = src.texture; d.px.value.set(1 / src.width, 1 / src.height); d.first.value = i ? 0 : 1; FS.draw(this.mDown, this.dn[i]); src = this.dn[i]; }
    for (let i = 3; i >= 0; i--) { const d = this.mUp.uniforms; d.t.value = src.texture; d.b.value = this.dn[i].texture; d.px.value.set(.5 / src.width, .5 / src.height); FS.draw(this.mUp, this.up[i]); src = this.up[i]; }
    const f = this.mFin.uniforms; f.tS.value = this.rt.texture; f.tV.value = this.vol.texture; f.tB.value = src.texture; f.px.value.set(1 / this.w, 1 / this.h); f.vx.value.set(1 / this.vol.width, 1 / this.vol.height);
    f.ex.value = this.exposure; f.hurt.value = this.hurt; f.gl.value = this.glitch; f.ink.value = this.ink; f.fade.value = this.fade; f.grain.value = this.grain; f.vig.value = this.vig; f.sR.value = this.sonar.r;
    FS.draw(this.mFin, null);
  },
  // 重いときは自動で解像度を下げ、余裕があれば戻す
  adapt(ms) {
    if (S.set.q !== 'auto') { const k = { high: 1, mid: .75, low: .55 }[S.set.q]; if (this.scale !== k) { this.scale = k; this.resize(); } return; }
    if (ms > 200 || !document.hasFocus()) return; this._ft = lerp(this._ft, ms, .04); if (++this._tk < 90) return;
    if (this._ft > 23 && this.scale > .5) { this.scale = Math.max(.5, this.scale - .12); this._tk = 0; this.resize(); }
    else if (this._ft < 17.2 && this.scale < 1 && this._tk > 900) { this.scale = Math.min(1, this.scale + .08); this._tk = 0; this.resize(); }
  }
};
post.init();

/* ---- 映り込み用の環境(暗い海+作業灯) ---- */
function makeEnv(cfg) {
  const s = new THREE.Scene(); const g = new THREE.SphereGeometry(10, 32, 16);
  s.add(new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { a: { value: new THREE.Color(cfg.top) }, b: { value: new THREE.Color(cfg.bot) } }, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;uniform vec3 a,b;void main(){float y=normalize(p).y*.5+.5;gl_FragColor=vec4(mix(b,a,pow(y,1.6)),1.);}' })));
  for (const [x, y, z, w, h, c, k] of cfg.lights) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); }
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, .03).texture; p.dispose(); return t;
}
const ENV_SEA = makeEnv({ top: 0x0d4a6e, bot: 0x010305, lights: [[0, 6, 6, 5, .7, 0xcfeaff, 7], [-6, 3, 1, .5, 5, 0x7fc4ff, 3], [6, 2, -3, .5, 5, 0x5aa0d8, 2]] });
const ENV_DOCK = makeEnv({ top: 0x2b3238, bot: 0x07090b, lights: [[0, 7, 2, 7, 1.1, 0xfff1dc, 12], [0, 6, -5, 6, .7, 0xdfeeff, 7], [-7, 2, 3, 1, 5, 0xffd9a8, 5], [7, 3, 0, .8, 6, 0xbcdcff, 5]] });

/* ---- 岩・泥・金属の質感(画像なし、ノイズの式だけ) ---- */
const BUMP = `
vec3 bmp(vec3 N0,float h,float k){vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec3 r1=cross(sy,N0),r2=cross(N0,sx);float det=dot(sx,r1);float hx=dFdx(h),hy=dFdy(h);vec3 g=sign(det)*(hx*r1+hy*r2)*k;return normalize(abs(det)*N0-g);}
vec4 tri(sampler2D t,vec3 p,vec3 n){vec3 w=pow(abs(n),vec3(4.));w/=(w.x+w.y+w.z);return texture2D(t,p.zy)*w.x+texture2D(t,p.xz)*w.y+texture2D(t,p.xy)*w.z;}`;
function rockMat(o = {}) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .92, metalness: 0, vertexColors: !!o.vc });
  const u = { uN: UN, uA: { value: new THREE.Color(o.rock ?? 0x3f4448) }, uB: { value: new THREE.Color(o.rock2 ?? 0x1d2023) }, uSilt: { value: new THREE.Color(o.silt ?? 0x8d8878) }, uP: { value: new THREE.Vector4(o.freq ?? .16, o.bump ?? .5, o.siltK ?? 1, o.wet ?? 0) }, uG: { value: new THREE.Color(o.glow ?? 0) }, uT: UT, uC: { value: o.caus ?? 0 } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP,vWN;').replace('#include <project_vertex>', '#include <project_vertex>\nvec4 wq=vec4(transformed,1.);vec3 wn=objectNormal;\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;wn=mat3(instanceMatrix)*wn;\n#endif\nvWP=(modelMatrix*wq).xyz;vWN=normalize(mat3(modelMatrix)*wn);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP,vWN;uniform sampler2D uN;uniform vec3 uA,uB,uSilt,uG;uniform vec4 uP;uniform float uT,uC;float rH,rS,rC;' + BUMP)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 wN=normalize(vWN);vec4 a=tri(uN,vWP*uP.x*.35,wN),b=tri(uN,vWP*uP.x*1.7,wN),c=tri(uN,vWP*uP.x*7.,wN);
        rC=smoothstep(.0,.22,b.a);rS=smoothstep(.45,.85,wN.y+(a.r-.5)*.55+(b.g-.5)*.25)*uP.z;
        rH=a.r*1.2+b.r*.55+c.g*.16+rC*.12*(1.-rS);
        vec3 rk=mix(uB,uA,smoothstep(.25,.8,a.g*.6+b.r*.5))*(.55+.45*rC)*(.75+.5*c.g);
        vec3 sl=uSilt*(.62+.5*b.g)*(.86+.28*c.b);
        diffuseColor.rgb*=mix(rk,sl,rS);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(.95,.45,uP.w)-.15*b.r*uP.w,.97,rS);')
      .replace('#include <normal_fragment_maps>', 'normal=bmp(normal,rH*(1.-rS*.6)+rS*c.r*.05,uP.y);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=uG*pow(1.-rC,3.)*(1.-rS)*smoothstep(.5,.8,a.g)*(.7+.3*sin(uT*.8+vWP.x));if(uC>0.){float ca=min(texture2D(uN,vWP.xz*.05+uT*.011).a,texture2D(uN,vWP.zx*.057-uT*.013).a);totalEmissiveRadiance+=diffuseColor.rgb*vec3(.45,.9,1.)*uC*pow(1.-ca,7.)*smoothstep(.1,.8,wN.y);}');
  }; m.customProgramCacheKey = () => 'rock'; m.u = u; return m;
}
function metalMat(o = {}) {
  const m = new THREE.MeshStandardMaterial({ color: o.color ?? 0xffffff, roughness: o.rough ?? .4, metalness: o.metal ?? .9, vertexColors: !!o.vc, envMap: o.env ?? null, envMapIntensity: o.ei ?? 1, side: o.side ?? THREE.FrontSide });
  const u = { uN: UN, uW: { value: new THREE.Vector4(o.wear ?? .5, o.rust ?? 0, o.freq ?? 1.3, o.bump ?? .02) }, uR: { value: new THREE.Color(o.rustCol ?? 0x5a2a12) } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP,vON;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP=position;vON=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP,vON;uniform sampler2D uN;uniform vec4 uW;uniform vec3 uR;float mH;' + BUMP)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 oN=normalize(vON);vec4 a=tri(uN,vOP*uW.z*.5,oN),b=tri(uN,vOP*uW.z*2.3,oN),c=tri(uN,vOP*uW.z*vec3(9.,2.,9.),oN);
        float ru=smoothstep(1.34-uW.y,1.78-uW.y,a.r+b.g*.6);float dt=smoothstep(.45,.95,a.g+b.r*.35)*uW.x;
        mH=b.r*.5+ru*(b.a*.6+c.g*.5);
        diffuseColor.rgb*=1.-dt*.55;diffuseColor.rgb=mix(diffuseColor.rgb,uR*(.4+1.1*b.g)*(.6+.7*c.r),ru);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(roughness+dt*.35+(c.r-.5)*.16*uW.x+ru*.6,.04,1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=metalness*(1.-ru)*(1.-dt*.4);')
      .replace('#include <normal_fragment_maps>', 'normal=bmp(normal,mH,uW.w);');
  }; m.customProgramCacheKey = () => 'metal'; m.u = u; return m;
}
