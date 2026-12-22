// Photoreal reel engine for three.js. One output frame = the average of N sub-exposures, each with its own
// sun-disc point, sky direction, lens position, shutter time and pixel offset. That single idea gives soft shadows,
// sky occlusion, depth of field, motion blur and anti-aliasing, deterministically, on a small GPU.
//
// const film = REEL({ canvas, end, seed, sun, assets: { textures, models, sky }, scene: (ctx) => ({ build, shots, setState, perFrame, flash }) });
// await film.init(); film.render(t);
window.REEL = function (cfg) {
  const W = cfg.width || 1080, H = cfg.height || 1920, FPS = cfg.fps || 30, NS = +(new URLSearchParams(location.search).get("ns") || cfg.samples || 32);
  const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k;
  const sat = (t, a, b) => clamp((t - a) / (b - a), 0, 1), sm = (t, a, b) => { const k = sat(t, a, b); return k * k * (3 - 2 * k); };
  const rng = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const handheld = (t, s) => Math.sin(t * 1.3 + s) * .5 + Math.sin(t * 2.9 + s * 2.3) * .3 + Math.sin(t * 6.1 + s * .7) * .2;
  const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
  const R = rng(cfg.seed || 4242);

  // Image light is only a fill. The sky itself is sampled below as shadow-casting lights, which is what grounds objects.
  THREE.ShaderChunk.lights_fragment_maps = THREE.ShaderChunk.lights_fragment_maps.replace("iblIrradiance += getIBLIrradiance( geometryNormal );", `iblIrradiance += ${(cfg.skyFill || .5).toFixed(3)} * getIBLIrradiance( geometryNormal );`);
  const renderer = new THREE.WebGLRenderer({ canvas: cfg.canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const ANI = renderer.capabilities.getMaxAnisotropy(), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(35, W / H, .02, 300), root = new THREE.Group(); scene.add(root);
  const sun = new THREE.DirectionalLight(0xffffff, 1), sky = new THREE.DirectionalLight(0xffffff, 1);
  for (const [l, s] of [[sun, 3072], [sky, 1024]]) { l.castShadow = true; l.shadow.mapSize.set(s, s); l.shadow.camera.near = .5; l.shadow.camera.far = 70; l.shadow.radius = 1; scene.add(l, l.target); }
  scene.add(new THREE.HemisphereLight(0x000000, cfg.bounceColor || 0xffd9b0, cfg.bounce ?? .75)); // light bounced up from sunlit ground
  scene.fog = new THREE.FogExp2(cfg.fogColor || 0xb9c3cc, cfg.fog ?? .009);
  const SUN = V(...(cfg.sun || [.62, .82, .66])).normalize();

  // ---------- assets ----------
  const TL = new THREE.TextureLoader(), GL = new THREE.GLTFLoader(), M = {}, model = {};
  const tex = (f, srgb) => new Promise((ok, no) => TL.load("assets/tex/" + f, (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = ANI; if (srgb) t.colorSpace = THREE.SRGBColorSpace; ok(t); }, undefined, no));
  async function mat(n) { const [d, r, a] = await Promise.all([tex(n + "_diff.jpg", true), tex(n + "_nor.jpg"), tex(n + "_arm.jpg")]); M[n] = (o) => new THREE.MeshStandardMaterial(Object.assign({ map: d, normalMap: r, roughnessMap: a, metalnessMap: a, aoMap: a, roughness: 1, metalness: 0, envMapIntensity: 1 }, o || {})); }
  async function gltf(n) { const g = await GL.loadAsync(`assets/models/${n}/${n}.gltf`); g.scene.updateMatrixWorld(true); g.scene.traverse((o) => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; const m = o.material; if (m.map) m.map.anisotropy = ANI; if (m.normalMap) m.normalMap.anisotropy = ANI; if ((m.alphaTest > 0 || m.transparent) && /leaves/.test(m.name)) { m.transparent = false; m.alphaTest = .45; m.side = THREE.DoubleSide; } }); model[n] = g.scene; }
  const part = (n, name) => { let r = null; model[n].traverse((o) => { if (o.name === name) r = o; }); if (!r) throw new Error(`no part ${name} in ${n}`); const c = r.clone(true); c.position.set(0, 0, 0); return c; };
  const std = (c, r, me, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: r, metalness: me || 0 }, o || {}));
  const canvasTex = (w, h, paint) => { const c = document.createElement("canvas"); c.width = w; c.height = h; paint(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANI; return t; };

  // ---------- set building: boxes whose UVs are in metres, merged per material by flush() ----------
  const bucket = new Map();
  function wbox(w, h, d, x, y, z, m, tile, parent) { const g = new THREE.BoxGeometry(w, h, d), p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const X = p.getX(i) + x, Y = p.getY(i) + y, Z = p.getZ(i) + z; if (Math.abs(n.getY(i)) > .5) u.setXY(i, X / tile, -Z / tile); else if (Math.abs(n.getX(i)) > .5) u.setXY(i, Z / tile, Y / tile); else u.setXY(i, X / tile, Y / tile); } const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; if (parent) parent.add(o); else { if (!bucket.has(m)) bucket.set(m, []); bucket.get(m).push(o); } return o; }
  const mergeList = (L, m) => { const o = new THREE.Mesh(THREE.mergeGeometries(L.map((q) => { q.geometry.translate(q.position.x, q.position.y, q.position.z); return q.geometry; })), m); o.castShadow = L[0].castShadow; o.receiveShadow = true; return o; };
  function flush() { for (const [m, L] of bucket) root.add(mergeList(L, m)); bucket.clear(); }
  function mergeGroup(G) { const by = new Map(); for (const o of G.children.slice()) if (o.isMesh && o.geometry.type === "BoxGeometry") { if (!by.has(o.material)) by.set(o.material, []); by.get(o.material).push(o); G.remove(o); } for (const [m, L] of by) G.add(mergeList(L, m)); }
  const put = (o, x, y, z, ry, s) => { o.position.set(x, y, z); o.rotation.set(0, ry || 0, 0); if (s) o.scale.setScalar(s); root.add(o); return o; };

  // ---------- wind and soft sprites ----------
  const windTime = { value: 0 };
  function windy(src, amp) { const m = src.clone(); m.onBeforeCompile = (s) => { s.uniforms.uT = windTime; s.uniforms.uW = amp; s.vertexShader = "uniform float uT; uniform float uW;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n float hh = clamp(position.y + 0.1, 0.0, 1.0); float ph = position.x * 9.0 + position.z * 7.0;\n transformed += uW * hh * vec3(0.10 * sin(uT * 7.0 + ph) + 0.12, 0.05 * sin(uT * 11.0 + ph * 1.7), 0.10 * cos(uT * 8.3 + ph) + 0.34);"); }; m.customProgramCacheKey = () => "windy"; return m; }
  // aP = xyz + size, aA = alpha + seed; write both every frame from time
  function sprites(n, steam, rgb) {
    const g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(2, 2); g.index = b.index; g.setAttribute("position", b.attributes.position); g.setAttribute("uv", b.attributes.uv); g.setAttribute("aP", new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4)); g.setAttribute("aA", new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2)); g.instanceCount = n;
    const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uC: { value: new THREE.Color().setRGB(...rgb) }, uT: windTime },
      vertexShader: `attribute vec4 aP; attribute vec2 aA; varying vec2 vU; varying float vA; varying float vS; void main(){ vU = uv; vA = aA.x; vS = aA.y; vec4 m = viewMatrix * vec4(aP.xyz,1.0); m.xy += position.xy * aP.w * ${steam ? "vec2(1.0,1.7)" : "vec2(1.0)"}; gl_Position = projectionMatrix * m; }`,
      fragmentShader: `uniform vec3 uC; uniform float uT; varying vec2 vU; varying float vA; varying float vS; float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); } float fb(vec2 p){ return .5*n(p)+.25*n(p*2.1)+.13*n(p*4.3)+.07*n(p*8.7); }
      void main(){ vec2 q = vU*2.0-1.0; float r = dot(q,q); ${steam ? "float w = fb(vec2(vU.x*4.0+vS*9.0+sin(vU.y*5.0+uT*1.1)*.7, vU.y*3.0 - uT*.75 + vS*3.0)); float a = smoothstep(.40,.72,w)*smoothstep(1.0,.1,abs(q.x))*smoothstep(.0,.2,vU.y)*smoothstep(1.0,.35,vU.y);" : "float w = fb(vU*3.0+vS*17.0); float a = smoothstep(1.0,.0,r)*smoothstep(.15,.75,w);"} gl_FragColor = vec4(uC, a*vA); }` }));
    o.frustumCulled = false; o.renderOrder = 5; scene.add(o); return o;
  }

  // ---------- baked physics: { hz, bodies: { name: [firstFrame, frames, floatOffset] } } + Float32 [x y z qx qy qz qw] ----------
  let D = null; const qb = new THREE.Quaternion();
  function pose(name, simT, p, q) { const b = window.SIM.bodies[name], f = simT * window.SIM.hz - b[0], i = clamp(Math.floor(f), 0, b[1] - 1), j = Math.min(i + 1, b[1] - 1), k = clamp(f - i, 0, 1), a = b[2] + i * 7, c = b[2] + j * 7; p.set(lerp(D[a], D[c], k), lerp(D[a + 1], D[c + 1], k), lerp(D[a + 2], D[c + 2], k)); q.set(D[a + 3], D[a + 4], D[a + 5], D[a + 6]); qb.set(D[c + 3], D[c + 4], D[c + 5], D[c + 6]); q.slerp(qb, k); }

  // ---------- light sampling ----------
  let skyRad, skyW, skyH; const skyDirs = [], ZN = 48, sunX = V(0, 0, 0).crossVectors(SUN, V(0, 1, 0)).normalize(), sunY = V(0, 0, 0).crossVectors(sunX, SUN);
  function mkSky() { for (let i = 0; i < ZN; i++) { const y = .04 + .96 * ((i + .5) / ZN), a = i * 2.399963, r = Math.sqrt(1 - y * y), d = V(Math.cos(a) * r, y, Math.sin(a) * r), u = Math.atan2(d.z, d.x) / (2 * Math.PI) + .5, v = Math.asin(d.y) / Math.PI + .5, c = [0, 0, 0]; let n = 0; for (let dy = -40; dy <= 40; dy += 8) for (let dx = -40; dx <= 40; dx += 8) { const px = ((Math.floor(u * skyW) + dx) % skyW + skyW) % skyW, py = clamp(Math.floor(v * skyH) + dy, 0, skyH - 1), o = (py * skyW + px) * 4; for (let k = 0; k < 3; k++) c[k] += skyRad[o + k]; n++; } skyDirs.push({ d, c: new THREE.Color(c[0] / n, c[1] / n, c[2] / n) }); } }
  function aim(l, d, c, r) { l.target.position.copy(c); l.position.copy(c).addScaledVector(d, 34); l.target.updateMatrixWorld(); const k = l.shadow.camera; if (k.right !== r) { k.left = k.bottom = -r; k.right = k.top = r; k.updateProjectionMatrix(); } l.shadow.bias = -.00012 * r / 3; l.shadow.normalBias = r * 2 / l.shadow.mapSize.x * 1.6; }
  // Turn the panorama so its sun sits behind SUN, clamp the disc (the directional light replaces it), normalise brightness.
  function useSky(h) {
    const im = h.image, w = im.width, hh = im.height, d = im.data; let bi = 0, bv = 0; for (let i = 0; i < d.length; i += 4) { const l = d[i] + d[i + 1] + d[i + 2]; if (l > bv) { bv = l; bi = i / 4; } }
    const sx = Math.floor((Math.atan2(SUN.z, SUN.x) / (2 * Math.PI) + .5) * w) - bi % w, flip = Math.floor(bi / w) < hh / 2, o = new Float32Array(d.length);
    for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) { const a = (y * w + x) * 4, yy = flip ? hh - 1 - y : y, b = (yy * w + ((x + sx) % w + w) % w) * 4, l = Math.max(d[a], d[a + 1], d[a + 2]), k = l > 12 ? 12 / l : 1; for (let c = 0; c < 3; c++) o[b + c] = d[a + c] * k; o[b + 3] = 1; }
    let E = 0, n = 0; for (let y = hh / 2; y < hh; y += 4) { const cs = Math.cos((y / hh - .5) * Math.PI), sn = Math.sin((y / hh - .5) * Math.PI); for (let x = 0; x < w; x += 4) { const b = (y * w + x) * 4; E += (.3 * o[b] + .6 * o[b + 1] + .1 * o[b + 2]) * cs * sn; n += cs * sn; } } const g = (cfg.skyLevel || .40) / (E / n); for (let i = 0; i < o.length; i++) if (i % 4 < 3) o[i] *= g;
    skyRad = o; skyW = w; skyH = hh; const tx = new THREE.DataTexture(o, w, hh, THREE.RGBAFormat, THREE.FloatType); tx.mapping = THREE.EquirectangularReflectionMapping; tx.colorSpace = THREE.LinearSRGBColorSpace; tx.minFilter = tx.magFilter = THREE.LinearFilter; tx.wrapS = THREE.RepeatWrapping; tx.flipY = false; tx.needsUpdate = true; scene.environment = new THREE.PMREMGenerator(renderer).fromEquirectangular(tx).texture; scene.background = tx; mkSky();
  }

  // ---------- accumulate + lens (bloom, ACES, vignette, grain) ----------
  const RT = (w, h, ty, dep) => new THREE.WebGLRenderTarget(w, h, { type: ty, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: !!dep });
  const rtS = RT(W, H, THREE.HalfFloatType, true), rtA = RT(W, H, THREE.FloatType), b1 = RT(W / 4, H / 4, THREE.HalfFloatType), b2 = RT(W / 4, H / 4, THREE.HalfFloatType);
  const qs = new THREE.Scene(), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), qm = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); qm.frustumCulled = false; qs.add(qm);
  const pass = (fs, u, o) => new THREE.ShaderMaterial(Object.assign({ vertexShader: "varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy,0.0,1.0); }", fragmentShader: "varying vec2 v; " + fs, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false }, o || {}));
  const mAdd = pass("uniform sampler2D a; uniform float k; void main(){ gl_FragColor = vec4(min(max(texture2D(a,v).rgb,0.0),vec3(14.0))*k,1.0); }", { a: { value: rtS.texture }, k: { value: 1 / NS } }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation });
  const mBr = pass("uniform sampler2D a; uniform vec2 p; void main(){ vec3 s=vec3(0.0); for(int i=-1;i<=2;i++) for(int j=-1;j<=2;j++) s+=texture2D(a,v+(vec2(i,j)-.5)*p).rgb; s/=16.0; float l=max(s.r,max(s.g,s.b)); gl_FragColor=vec4(s*smoothstep(1.1,3.0,l),1.0); }", { a: { value: rtA.texture }, p: { value: new THREE.Vector2(1 / W, 1 / H) } });
  const mBl = pass("uniform sampler2D a; uniform vec2 d; void main(){ vec3 s=vec3(0.0); float w=0.0; for(int i=-12;i<=12;i++){ float g=exp(-float(i*i)/50.0); s+=texture2D(a,v+d*float(i)).rgb*g; w+=g; } gl_FragColor=vec4(s/w,1.0); }", { a: { value: null }, d: { value: new THREE.Vector2() } });
  const mLens = pass(`uniform sampler2D a; uniform sampler2D b; uniform float e; uniform float t; uniform float fl; float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
    vec3 aces(vec3 x){ mat3 A=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777), B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); x=A*x; x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081); return clamp(B*x,0.0,1.0); }
    void main(){ vec2 q=v-.5; vec2 ca=q*dot(q,q)*.0022; vec3 c=vec3(texture2D(a,v+ca).r,texture2D(a,v).g,texture2D(a,v-ca).b); c+=texture2D(b,v).rgb*.14; c*=e*(1.0-.30*dot(q*vec2(.9,1.0),q*vec2(.9,1.0))*2.0); c=aces(c); c=pow(c,vec3(1.0/2.2)); float l=dot(c,vec3(.3,.6,.1)); c=mix(c,c*vec3(.96,1.0,1.05),(1.0-l)*.35); c=mix(c,c*vec3(1.04,1.0,.95),l*.4); c=mix(vec3(l),c,1.04); float g=h(gl_FragCoord.xy+fract(t*7.13)*vec2(611.0,271.0))+h(gl_FragCoord.yx+fract(t*3.7)*vec2(97.0,417.0))-1.0; c+=g*.022*(1.0-.5*l); gl_FragColor=vec4(c+fl,1.0); }`, { a: { value: rtA.texture }, b: { value: b1.texture }, e: { value: 1 }, t: { value: 0 }, fl: { value: 0 } });
  const draw = (m, rt) => { qm.material = m; renderer.setRenderTarget(rt); renderer.render(qs, qc); };

  const ctx = { THREE, scene, root, renderer, ANI, W, H, SUN, R, rng, V, clamp, lerp, sat, sm, handheld, M, model, part, std, canvasTex, wbox, flush, mergeGroup, put, windy, windTime, sprites, pose };
  const S = cfg.scene(ctx), shots = S.shots;
  const shotAt = (t) => { let i = 0; while (i < shots.length - 1 && t >= shots[i + 1].t0 - 1e-4) i++; return i; };
  let ready = false, last = -1; const right = V(0, 0, 0), up = V(0, 0, 0), dir = V(0, 0, 0);

  function render(t) {
    if (!ready) return; t = clamp(t, 0, cfg.end - .001); if (Math.abs(t - last) < 1e-6) return; last = t;
    const si = shotAt(t + 1e-4), sh = shots[si], tMax = (shots[si + 1] ? shots[si + 1].t0 : cfg.end) - .0005; // the shutter never crosses a cut
    renderer.setRenderTarget(rtA); renderer.setClearColor(0, 1); renderer.clear();
    for (let i = 0; i < NS; i++) {
      const h1 = halton(i + 1, 2), h2 = halton(i + 1, 3), h3 = halton(i + 1, 5), h4 = halton(i + 1, 7), h5 = halton(i + 1, 11), h6 = (i * .754877 + .5) % 1, h7 = (i * .569840 + .5) % 1;
      const ts = Math.min(t + h5 / FPS * .5, tMax), lt = Math.max(0, ts - sh.t0), s = sh.sim ? sh.sim(lt) : lt; S.setState(sh, ts, s); const c = sh.cam(lt, s); if (i === 0 && S.perFrame) S.perFrame(sh, t, c);
      c.p.x += .0022 * handheld(ts, 1); c.p.y += .0022 * handheld(ts, 5); c.l.x += .0025 * handheld(ts, 9); c.l.y += .0025 * handheld(ts, 3); if (S.shake) S.shake(sh, t, c);
      cam.up.copy(c.up || V(0, 1, 0)); cam.position.copy(c.p); cam.lookAt(c.l); cam.fov = c.fov; cam.updateProjectionMatrix();
      // lens: move the camera over the aperture, then shear the projection so the focus plane stays put
      const F = c.f || c.p.distanceTo(c.l), la = 6.28318 * h2, lr = Math.sqrt(h1) * (c.ap || 0), ox = Math.cos(la) * lr, oy = Math.sin(la) * lr, E = cam.projectionMatrix.elements;
      cam.updateMatrixWorld(); right.setFromMatrixColumn(cam.matrixWorld, 0); up.setFromMatrixColumn(cam.matrixWorld, 1); cam.position.addScaledVector(right, ox).addScaledVector(up, oy);
      E[8] += -E[0] * ox / F + (h6 - .5) * 2 / W * 1.1; E[9] += -E[5] * oy / F + (h7 - .5) * 2 / H * 1.1; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      const sa = 6.28318 * h4, sr = Math.sqrt(h3) * .0085; dir.copy(SUN).addScaledVector(sunX, Math.cos(sa) * sr).addScaledVector(sunY, Math.sin(sa) * sr).normalize(); aim(sun, dir, c.c, c.r);
      const sk = skyDirs[Math.floor(i * ZN / NS) % ZN]; aim(sky, sk.d, c.c, c.r * 1.15); sky.color.copy(sk.c); sky.intensity = 2 * Math.PI;
      renderer.setRenderTarget(rtS); renderer.render(scene, cam); renderer.autoClear = false; draw(mAdd, rtA); renderer.autoClear = true;
    }
    draw(mBr, b1); for (const k of [1, 2.2]) { mBl.uniforms.a.value = b1.texture; mBl.uniforms.d.value.set(k * 4 / W, 0); draw(mBl, b2); mBl.uniforms.a.value = b2.texture; mBl.uniforms.d.value.set(0, k * 4 / H); draw(mBl, b1); }
    mLens.uniforms.e.value = (cfg.exposure || 1.8) * (sh.ex || 1); mLens.uniforms.t.value = t; mLens.uniforms.fl.value = S.flash ? S.flash(t) : 0; draw(mLens, null);
  }

  async function init() {
    if (cfg.fonts) await Promise.all(cfg.fonts.map((f) => document.fonts.load(...f))).catch(() => 0);
    const A = cfg.assets, sky0 = new Promise((ok, no) => new THREE.RGBELoader().setDataType(THREE.FloatType).load("assets/tex/" + (A.sky || "sky.hdr"), ok, undefined, no));
    const [h, buf] = await Promise.all([sky0, window.SIM ? fetch("assets/sim.bin").then((r) => r.arrayBuffer()) : null, ...A.textures.map(mat), ...A.models.map(gltf)]);
    if (buf) D = new Float32Array(buf); useSky(h); sun.color.setRGB(...(cfg.sunColor || [1, .90, .74])); sun.intensity = cfg.sunLevel || 4.4;
    if (S.preload) await S.preload(); S.build(); flush(); ready = true; render(.01); // first draw compiles shaders; the read-back waits for the GPU
    const gl = renderer.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); last = -1;
  }
  return { init, render };
};
