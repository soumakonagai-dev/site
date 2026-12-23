// 土台: 描画・照明・質感・形づくり・ミニチュア写真風のボケ
'use strict';
const T = THREE;
const LOCAL = /^(localhost|127\.0\.0\.1|)$/.test(location.hostname);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) * (2 - 2 * t) / 2;
const easeOut = t => 1 - (1 - t) ** 3;
const back = t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hash2(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function noise(x, y) { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, f = u * u * (3 - 2 * u), g = v * v * (3 - 2 * v); return lerp(lerp(hash2(i, j), hash2(i + 1, j), f), lerp(hash2(i, j + 1), hash2(i + 1, j + 1), f), g); }

// ---------- 描画 ----------
const canvas = document.getElementById('c');
const renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1;
const scene = new T.Scene();
const cam = new T.PerspectiveCamera(30, 1, 1, 90);
const sun = new T.DirectionalLight('#fff', 2.6);
sun.castShadow = true;
sun.shadow.bias = -.0004; sun.shadow.normalBias = .025; sun.shadow.radius = 3;
const rim = new T.DirectionalLight('#9cc8ff', 1.1);
const hemi = new T.HemisphereLight('#fff', '#a88', .5);
scene.add(sun, sun.target, rim, rim.target, hemi);
scene.fog = new T.Fog('#c9b79c', 26, 70);
scene.background = new T.Color('#c9b79c');

// 商品写真のスタジオのような映り込み（ツヤのもと）
(function () {
  const s = new T.Scene(), add = (c, k, w, h, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  s.background = new T.Color('#77706c').multiplyScalar(.55);
  add('#fff4e0', 9, 5, 3.4, -5, 6, 5); add('#dcebff', 6, 2, 6, 7, 3, 2); add('#ffffff', 5, 7, 1.2, 0, 8, -3); add('#ffd9b8', 2.4, 9, 4, 0, -6, 2); add('#ffffff', 3, 1, 5, -7, 1, -3);
  const g = new T.PMREMGenerator(renderer); scene.environment = g.fromScene(s, .035).texture; g.dispose();
})();
scene.environmentIntensity = .5;

function setLight(o) {
  sun.color.set(o.sun); sun.intensity = o.sunI; sun.userData.dir = new T.Vector3(...(o.dir || [-5, 9, 7]));
  rim.color.set(o.rim); rim.intensity = o.rimI; hemi.color.set(o.sky); hemi.groundColor.set(o.gnd); hemi.intensity = o.hemi;
  scene.environmentIntensity = o.env; scene.fog.color.set(o.fog); scene.background.set(o.fog); scene.fog.near = o.f0 || 24; scene.fog.far = o.f1 || 66;
  post.grade.set(...(o.grade || [1, 1, 1])); renderer.toneMappingExposure = o.exp || 1;
}
function aimLight(x, y, r) {
  const d = sun.userData.dir, sh = sun.shadow.camera;
  // 影がちらつかないよう、影の画素の幅ごとに動かす
  const q = r * 2 / sun.shadow.mapSize.x * 8; x = Math.round(x / q) * q; y = Math.round(y / q) * q;
  sun.target.position.set(x, y, 0); sun.position.set(x + d.x * 2, y + d.y * 2, d.z * 2);
  rim.target.position.set(x, y, 0); rim.position.set(x + 6, y + 5, -8);
  if (sh.right !== r) { sh.left = -r; sh.right = r; sh.top = r; sh.bottom = -r; sh.near = 1; sh.far = 50; sh.updateProjectionMatrix(); }
}

// ---------- ボケと色の仕上げ ----------
const post = (() => {
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2)), qs = new T.Scene(), qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; qs.add(quad);
  const grade = new T.Vector3(1, 1, 1);
  const common = `uniform sampler2D tDepth;uniform float n,f,focus,range,ramp,tilt;varying vec2 v;
    float coc(vec2 p){float d=texture2D(tDepth,p).x;float z=n*f/(f-d*(f-n));float a=abs(z-focus)-range;float t=max(0.,abs(p.y-.46)-.3)*tilt;return clamp(a/ramp+t,0.,1.);}`;
  const vs = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const U = { tDepth: { value: null }, n: { value: 1 }, f: { value: 90 }, focus: { value: 17 }, range: { value: 2.2 }, ramp: { value: 13 }, tilt: { value: 1.6 } };
  const mk = (fs, u) => new T.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: Object.assign({}, U, u), depthTest: false, depthWrite: false });
  const down = mk(common + `uniform sampler2D t;uniform vec2 px;void main(){vec4 s=vec4(0.);for(int i=0;i<4;i++){vec2 o=vec2(i<2?-.5:.5,(i==0||i==2)?-.5:.5)*px*2.;float c=coc(v+o);vec3 k=min(texture2D(t,v+o).rgb,vec3(9.));s+=vec4(k,c)*.25;}gl_FragColor=s;}`, { t: { value: null }, px: { value: new T.Vector2() } });
  const blur = mk(`uniform sampler2D t;uniform vec2 d;varying vec2 v;void main(){vec3 s=vec3(0.);float w=0.,a=0.,wa=0.;for(int i=-6;i<=6;i++){float x=float(i);vec4 c=texture2D(t,v+d*x);float g=exp(-x*x/16.);float k=g*(.03+c.a);s+=c.rgb*k;w+=k;a+=c.a*g;wa+=g;}gl_FragColor=vec4(s/w,a/wa);}`, { t: { value: null }, d: { value: new T.Vector2() } });
  const comp = mk(common + `uniform sampler2D t,b1,b2;uniform vec3 grade;uniform float dof,flash,time;void main(){vec3 c=texture2D(t,v).rgb;float k=coc(v)*dof;vec3 q=texture2D(b2,v).rgb;if(dof>0.){c=mix(c,texture2D(b1,v).rgb,smoothstep(.02,.35,k));c=mix(c,q,smoothstep(.3,.95,k));c+=max(q-.95,0.)*.35;}
    float l=dot(c,vec3(.3,.59,.11));c=max(mix(vec3(l),c,1.14),0.)*grade;vec2 e=v-.5;c*=1.-dot(e,e)*.55;c+=flash;gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/200.;}`, { t: { value: null }, b1: { value: null }, b2: { value: null }, grade: { value: grade }, dof: { value: 1 }, flash: { value: 0 }, time: { value: 0 } });
  let rt, a1, a2, c1, c2, W = 0, H = 0;
  const o = { grade, U, flash: 0, dof: true,
    size(w, h, samples) {
      [rt, a1, a2, c1, c2].forEach(r => r && r.dispose()); W = w; H = h;
      const t = { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false };
      rt = new T.WebGLRenderTarget(w, h, { ...t, depthBuffer: true, samples }); rt.depthTexture = new T.DepthTexture(w, h, T.UnsignedIntType);
      const s = (k) => new T.WebGLRenderTarget(Math.max(2, w / k | 0), Math.max(2, h / k | 0), t); a1 = s(2); a2 = s(2); c1 = s(4); c2 = s(4);
    },
    render() {
      renderer.setRenderTarget(rt); renderer.render(scene, cam);
      const pass = (m, to) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(qs, qc); };
      const sh = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
      U.tDepth.value = rt.depthTexture; U.n.value = cam.near; U.f.value = cam.far;
      if (o.dof) {
        down.uniforms.t.value = rt.texture; down.uniforms.px.value.set(1 / W, 1 / H); pass(down, a1);
        const k = H / 900, b = (s, d, x, y, w, h) => { blur.uniforms.t.value = s.texture; blur.uniforms.d.value.set(x / w, y / h); pass(blur, d); };
        b(a1, a2, .55 * k, 0, a1.width, a1.height); b(a2, a1, 0, .55 * k, a1.width, a1.height);
        b(a1, c1, 1.15 * k, 0, c1.width, c1.height); b(c1, c2, 0, 1.15 * k, c1.width, c1.height);
      }
      const u = comp.uniforms; u.t.value = rt.texture; u.b1.value = a1.texture; u.b2.value = c2.texture; u.dof.value = o.dof ? 1 : 0; u.flash.value = o.flash; pass(comp, null);
      renderer.shadowMap.autoUpdate = sh;
    } };
  return o;
})();

const COARSE = matchMedia('(pointer:coarse)').matches;
const view = { w: 1, h: 1, q: 2, asp: 1 };
function setQuality(q) {
  view.q = q; post.dof = q > 0;
  const s = q > 1 ? 2048 : 1024; if (sun.shadow.mapSize.x !== s) { sun.shadow.mapSize.set(s, s); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
  resize();
}
function resize() {
  view.w = innerWidth || 1; view.h = innerHeight || 1; view.asp = view.w / view.h;
  const pr = Math.min(devicePixelRatio || 1, [1, 1.35, 2][view.q]);
  renderer.setPixelRatio(pr); renderer.setSize(view.w, view.h, false);
  post.size(Math.max(2, view.w * pr | 0), Math.max(2, view.h * pr | 0), view.q > 0 ? 4 : 0);
  cam.aspect = view.asp; cam.updateProjectionMatrix();
}

// ---------- 質感 ----------
const M = (() => {
  const v = { vertexColors: true };
  return {
    pvc: new T.MeshPhysicalMaterial({ ...v, roughness: .46, clearcoat: .45, clearcoatRoughness: .28 }),       // フィギュアの塩ビ
    gloss: new T.MeshPhysicalMaterial({ ...v, roughness: .25, clearcoat: 1, clearcoatRoughness: .07 }),        // ツヤありプラスチック
    matte: new T.MeshStandardMaterial({ ...v, roughness: .82 }),                                              // 紙・木・ゴム
    felt: new T.MeshPhysicalMaterial({ ...v, roughness: 1, sheen: 1, sheenRoughness: .5, sheenColor: new T.Color('#c9a890') }), // 布
    metal: new T.MeshStandardMaterial({ ...v, roughness: .3, metalness: .9, envMapIntensity: 2.6 }),
    glass: new T.MeshPhysicalMaterial({ ...v, roughness: .04, transparent: true, opacity: .34, clearcoat: 1, envMapIntensity: 2.2 }),
    glow: new T.MeshBasicMaterial({ ...v, toneMapped: false })
  };
})();

// ---------- 形 ----------
const G = {
  box(w, h, d, r = .04, k = 3) {
    r = Math.min(r, w / 2, h / 2, d / 2); const n = 2 * k + 1, g = new T.BoxGeometry(1, 1, 1, n, n, n), p = g.attributes.position, N = g.attributes.normal, S = [w, h, d];
    for (let i = 0; i < p.count; i++) {
      const q = [p.getX(i), p.getY(i), p.getZ(i)], c = [], e = [];
      for (let a = 0; a < 3; a++) { const t = Math.round((q[a] + .5) * n), lo = t <= k; e[a] = lo ? -Math.tan((1 - t / k) * Math.PI / 4) : Math.tan((t - k - 1) / k * Math.PI / 4); c[a] = (lo ? -1 : 1) * (S[a] / 2 - r); }
      const l = Math.hypot(...e); p.setXYZ(i, c[0] + e[0] / l * r, c[1] + e[1] / l * r, c[2] + e[2] / l * r); N.setXYZ(i, e[0] / l, e[1] / l, e[2] / l);
    } return g;
  },
  sph: (r, a = 24, b = 16) => new T.SphereGeometry(r, a, b),
  cyl: (a, b, h, s = 20) => new T.CylinderGeometry(a, b, h, s),
  cap: (r, l, s = 14) => new T.CapsuleGeometry(r, l, 6, s),
  cone: (r, h, s = 14) => new T.ConeGeometry(r, h, s),
  tor: (R, r, s = 24, arc = Math.PI * 2, k = 10) => new T.TorusGeometry(R, r, k, s, arc),
  lathe: (pts, s = 28) => new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), s),
  // 角の丸い円ばん
  puck(r, h, b = .03, s = 36) { const p = [[0, 0]]; for (let i = 0; i <= 4; i++) { const a = i / 4 * Math.PI / 2; p.push([r - b + Math.sin(a) * b, b - Math.cos(a) * b]); } for (let i = 0; i <= 4; i++) { const a = i / 4 * Math.PI / 2; p.push([r - b + Math.cos(a) * b, h - b + Math.sin(a) * b]); } p.push([0, h]); return G.lathe(p, s); },
  // しずく形（髪のふさ・炎・葉）
  drop(r, h, s = 12) { const p = []; for (let i = 0; i <= 9; i++) { const t = i / 9; p.push([r * Math.sin(Math.PI * Math.pow(t, .62)) + .0001, h * t]); } return G.lathe(p, s); },
  star(r, d, n = 5, k = .5) { const s = new T.Shape(); for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n + Math.PI / 2, q = i % 2 ? r * k : r; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: r * .1, bevelThickness: r * .1, bevelSegments: 2 }); g.translate(0, 0, -d / 2); return g; },
  poly(pts, d, bev = .02) { const s = new T.Shape(); pts.forEach((p, i) => s[i ? 'lineTo' : 'moveTo'](p[0], p[1])); const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: bev > 0, bevelSize: bev, bevelThickness: bev, bevelSegments: 3 }); g.translate(0, 0, -d / 2); return g; },
  tube: (pts, r, n = 40, s = 8, closed = false) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)), closed), n, r, s, closed)
};

// 形を色つきで集めて、質感ごとに1つの立体にまとめる
class Builder {
  constructor() { this.g = {}; this.st = [new T.Matrix4()]; }
  at(x, y, z, r, s, fn) { const m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(...(Array.isArray(r) ? r : [0, r || 0, 0]))), typeof s === 'number' ? new T.Vector3(s, s, s) : new T.Vector3(...(s || [1, 1, 1]))); this.st.push(this.st[this.st.length - 1].clone().multiply(m)); fn(this); this.st.pop(); return this; }
  // o: p 位置, r 向き, s 拡大, m 質感, sh 下側の影ぬり, c2 下側の色, fn(x,y,z,color) 色むら
  add(geo, col, o = {}) {
    const e = this.g[o.m || 'pvc'] || (this.g[o.m || 'pvc'] = { p: [], n: [], c: [], i: [] });
    const L = new T.Matrix4().compose(new T.Vector3(...(o.p || [0, 0, 0])), new T.Quaternion().setFromEuler(new T.Euler(...(o.r || [0, 0, 0]))), typeof o.s === 'number' ? new T.Vector3(o.s, o.s, o.s) : new T.Vector3(...(o.s || [1, 1, 1])));
    const mt = this.st[this.st.length - 1].clone().multiply(L), nm = new T.Matrix3().getNormalMatrix(mt), P = geo.attributes.position, N = geo.attributes.normal, off = e.p.length / 3, v = new T.Vector3(), c = new T.Color(col), c2 = o.c2 ? new T.Color(o.c2) : null, t = new T.Color(), sh = o.sh === undefined ? .2 : o.sh;
    const ys = []; let y0 = 1e9, y1 = -1e9;
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(mt); e.p.push(v.x, v.y, v.z); ys.push(v.y); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); e.n.push(v.x, v.y, v.z); }
    for (let i = 0; i < P.count; i++) { const k = y1 > y0 ? (ys[i] - y0) / (y1 - y0) : 1; t.copy(c); if (c2) t.lerp(c2, 1 - clamp(k * 1.25 - .1, 0, 1)); t.multiplyScalar(1 - sh * (1 - k) * (1 - k)); if (o.fn) o.fn(P.getX(i), P.getY(i), P.getZ(i), t); e.c.push(t.r, t.g, t.b); }
    const flip = mt.determinant() < 0;
    const I = geo.index; const n = I ? I.count : P.count; for (let i = 0; i < n; i += 3) { const a = I ? I.getX(i) : i, b = I ? I.getX(i + 1) : i + 1, d = I ? I.getX(i + 2) : i + 2; flip ? e.i.push(a + off, d + off, b + off) : e.i.push(a + off, b + off, d + off); }
    geo.dispose(); return this;
  }
  build(cast = true, recv = true) {
    const g = new T.Group();
    for (const k in this.g) { const e = this.g[k], b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(e.p, 3)); b.setAttribute('normal', new T.Float32BufferAttribute(e.n, 3)); b.setAttribute('color', new T.Float32BufferAttribute(e.c, 3)); b.setIndex(e.i); const m = new T.Mesh(b, M[k]); m.castShadow = cast && k !== 'glass' && k !== 'glow'; m.receiveShadow = recv && k !== 'glow'; if (k === 'glass') m.renderOrder = 3; g.add(m); }
    return g;
  }
}
const build = (fn, c, r) => { const b = new Builder(); fn(b); return b.build(c, r); };
function freeGroup(g) { g.traverse(o => { if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose(); if (o.material && o.material.userData.own) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); if (g.parent) g.parent.remove(g); }

// 絵や文字を描いた板
function cvTex(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d', { willReadFrequently: true }), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }

// 足もとのやわらかい影
const blobTex = cvTex(64, 64, (x) => { const g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, 'rgba(20,10,20,.62)'); g.addColorStop(.55, 'rgba(20,10,20,.26)'); g.addColorStop(1, 'rgba(20,10,20,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
const blobMat = new T.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
const blobGeo = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); blobGeo.userData.keep = true;
function blob(s) { const m = new T.Mesh(blobGeo, blobMat); m.scale.set(s, 1, s); m.renderOrder = 1; return m; }

// ---------- つぶつぶ（紙ふぶき・ほこり・火花） ----------
const FX = (() => {
  const N = 260, mk = g => { const m = new T.InstancedMesh(g, new T.MeshStandardMaterial({ roughness: .4 }), N); m.frustumCulled = false; m.count = N; for (let i = 0; i < N; i++) m.setColorAt(i, new T.Color('#fff')); scene.add(m); return m; };
  const mesh = mk(new T.SphereGeometry(1, 8, 6)), P = []; let k = 0; const d = new T.Object3D(), c = new T.Color();
  for (let i = 0; i < N; i++) P.push({ l: 0 });
  d.scale.setScalar(0); d.updateMatrix(); for (let i = 0; i < N; i++) mesh.setMatrixAt(i, d.matrix);
  return {
    burst(x, y, z, n, cols, o = {}) { const v = o.v || 3; for (let i = 0; i < n; i++) { const p = P[k], a = Math.random() * 6.28, u = Math.random(); Object.assign(p, { x, y, z, vx: Math.cos(a) * v * u + (o.vx || 0), vy: (o.up === undefined ? 2.5 : o.up) + Math.random() * v * .6, vz: Math.sin(a) * v * u * .6, g: o.g === undefined ? 9 : o.g, l: o.l || .7, m: o.l || .7, s: (o.s || .06) * (.5 + Math.random()), flat: o.flat || 1, r: Math.random() * 6 }); mesh.setColorAt(k, c.set(cols[i % cols.length])); k = (k + 1) % N; } mesh.instanceColor.needsUpdate = true; },
    tick(dt) { for (let i = 0; i < N; i++) { const p = P[i]; if (p.l <= 0) continue; p.l -= dt; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r += dt * 6; const s = p.l > 0 ? p.s * Math.min(1, p.l / p.m * 2) : 0; d.position.set(p.x, p.y, p.z); d.rotation.set(p.r, p.r * .7, 0); d.scale.set(s, s * p.flat, s); d.updateMatrix(); mesh.setMatrixAt(i, d.matrix); } mesh.instanceMatrix.needsUpdate = true; }
  };
})();

// ゲーム内の時計で動く「待つ・動かす」
const Clock = { t: 0, jobs: [], tick(dt) { this.t += dt; for (const j of this.jobs.slice()) { j.t += dt; const k = Math.min(1, j.t / j.d); if (j.fn) j.fn(k); if (k >= 1) { this.jobs.splice(this.jobs.indexOf(j), 1); j.ok(); } } } };
const tw = (d, fn) => new Promise(ok => Clock.jobs.push({ t: 0, d: Math.max(.001, d), fn, ok }));
const wait = d => tw(d);
