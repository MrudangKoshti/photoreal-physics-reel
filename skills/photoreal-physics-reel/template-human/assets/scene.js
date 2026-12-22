// A person walking down a lane: baked human (tools/human.mjs) in a set of scanned CC0 materials. Metres.
window.FILM = function (canvas) {
  const T = window.AM_T;
  const film = window.REEL({
    canvas, end: T.END, seed: 77, sun: [.62, .82, .66], fonts: [["800 60px Mukta"], ["800 60px Mukta", "थूकना"]],
    assets: { sky: "sky.hdr", textures: ["asphalt_02", "blue_plaster_wall", "concrete_wall_006", "floor_tiles_06", "painted_plaster_wall", "worn_mossy_plasterwall", "worn_patterned_pavers"], models: ["exterior_aircon_unit", "metal_trash_can", "modular_street_seating", "old_tyre", "potted_plant_01", "potted_plant_02", "potted_plant_04", "rollershutter_door"] },
    scene: (ctx) => {
  const { root, scene, ANI, R, rng, V, clamp, lerp, sat, sm, M, model, std, canvasTex, wbox, flush, mergeGroup, put, windTime, sprites, pose, SUN } = ctx, FY = 2.8;
  const X = {}, va = V(0, 0, 0), vb = V(0, 0, 0), qa = new THREE.Quaternion(), m4 = new THREE.Matrix4();
  function clothTex(a, b, c2) { const c = document.createElement("canvas"); c.width = 512; c.height = 512; const g = c.getContext("2d"); g.fillStyle = a; g.fillRect(0, 0, 512, 512); g.fillStyle = b; for (let i = 0; i < 512; i += 64) g.fillRect(i, 0, 12, 512); g.fillStyle = c2; g.fillRect(0, 440, 512, 34); g.fillRect(0, 484, 512, 8); for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${R() > .5 ? "255,255,255" : "0,0,0"},.05)`; g.fillRect(R() * 512, R() * 512, 1, 3); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANI; return t; }
  const cloths = [];
  function buildLane() {
    const wallM = M.painted_plaster_wall({ color: 0xf6d38c }), trim = M.painted_plaster_wall({ color: 0xf2ece2 }), stain = M.worn_mossy_plasterwall({ color: 0xe9e2d4 }), conc = M.concrete_wall_006({ color: 0xcfcac2 }), tile = M.floor_tiles_06(), pave = M.worn_patterned_pavers({ color: 0xb9c2d2 }), road = M.asphalt_02({ color: 0xc9c6c2 }), blue = M.blue_plaster_wall({ color: 0xffffff });
    const gnd = wbox(90, .1, 90, 0, -.05, 40, road, 1.5); wbox(40, .024, 1.6, 0, 0, .7, pave, 1.7); const kY = M.painted_plaster_wall({ color: 0xe0a31c }), kK = M.painted_plaster_wall({ color: 0x2a2a2c }); for (let i = -20; i < 20; i++) wbox(.592, .13, .15, i * .6 + .3, .065, 1.56, i % 2 ? kY : kK, 1.3); wbox(60, .004, .1, 0, .001, 6.2, M.painted_plaster_wall({ color: 0xe8e6df }), 1.3).castShadow = false; gnd.castShadow = false; wbox(24, .16, .55, 0, .08, .27, conc, 2);
    const dark = std(0x10151a, .08, 0, { envMapIntensity: 1.4 }), wood = std(0x4d2d1b, .55), steel = std(0x8b8f92, .38, .9), grill = std(0x2b2f33, .5, .6);
    // wall with door openings is one slab plus proud frames; doors are recessed boxes
    for (let bx = -1; bx <= 1; bx++) for (let f = 0; f < 6; f++) { const cx = bx * 5, y = f * FY;
      const dw = 1.0, dh = 2.1, dx = cx + (bx ? -.5 : .55); // door opening
      if (f === 0) { wbox(5, FY, .3, cx, y + FY / 2, -.15, bx === 0 ? blue : wallM, 2.6); continue; }
      wbox(dx - dw / 2 - (cx - 2.5), FY, .3, (dx - dw / 2 + cx - 2.5) / 2, y + FY / 2, -.15, wallM, 2.6); wbox(cx + 2.5 - dx - dw / 2, FY, .3, (dx + dw / 2 + cx + 2.5) / 2, y + FY / 2, -.15, wallM, 2.6); wbox(dw, FY - dh, .3, dx, y + dh + (FY - dh) / 2, -.15, wallM, 2.6);
      wbox(dw, dh, .04, dx, y + dh / 2, -.26, dark, 1); for (const s of [-1, 1]) wbox(.07, dh, .12, dx + s * (dw / 2 - .035), y + dh / 2, -.12, wood, 1); wbox(dw, .07, .12, dx, y + dh - .035, -.12, wood, 1); wbox(.06, dh, .06, dx, y + dh / 2, -.2, wood, 1); for (const h of [.75, 1.45]) wbox(dw, .05, .05, dx, y + h, -.2, wood, 1);
      // balcony
      wbox(4.1, .14, 1.36, cx, y - .07, .66, trim, 2); const fl = wbox(3.8, .012, 1.16, cx, y + .006, .58, tile, 1.2); fl.castShadow = false;
      wbox(4.0, .92, .14, cx, y + .46, 1.24, f === 4 && bx === 0 ? trim : (f + bx) % 2 ? stain : trim, 2.4); wbox(4.0, .08, .26, cx, y + .96, 1.24, conc, 1.6);
      for (const s of [-1, 1]) { wbox(.14, .92, 1.17, cx + s * 1.95, y + .46, .585, trim, 2.4); wbox(.22, .08, 1.1, cx + s * 1.95, y + .96, .56, conc, 1.6); }
      if ((f * 7 + bx * 3 + 9) % 3 === 0) { const a = model.exterior_aircon_unit.children[(f + bx + 9) % 2].clone(true); put(a, cx + 2.36, y + 1.2, .3, 0, .82); }
      if ((f + bx * 2 + 8) % 3 === 1 && !(bx === 0 && f === 4)) { const cols = [["#8f2f3a", "#b9674f", "#d9b45a"], ["#2f5d73", "#4f8a94", "#e3dcc8"], ["#d8d2c4", "#b7b1a2", "#7d2f35"], ["#3f6b4a", "#6d8f58", "#e2c46d"]][(f * 2 + bx + 5) % 4]; const g = new THREE.PlaneGeometry(1.0, 1.15, 36, 24); const c = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: clothTex(...cols), roughness: .9, side: THREE.DoubleSide })); c.castShadow = c.receiveShadow = true; c.position.set(cx - .8, y + .5, 1.42); c.userData = { base: g.attributes.position.array.slice(), s: f * 3 + bx }; root.add(c); cloths.push(c); }
    }
    wbox(15.6, .5, .3, 0, 6 * FY + .25, -.15, wallM, 2.6); wbox(15.8, .1, .5, 0, 6 * FY + .5, -.1, conc, 2);
    for (const s of [-7.6, 2.62, -2.62]) for (let f = 0; f < 6; f++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, FY - .06, 14), std(0xb9b4a8, .6)); p.position.set(s, f * FY + FY / 2, .07); p.castShadow = p.receiveShadow = true; root.add(p); const k = new THREE.Mesh(new THREE.CylinderGeometry(.055, .055, .12, 14), p.material); k.position.set(s, f * FY + .06, .07); root.add(k); }
    // ground floor: shutters, meter boxes, cables
    for (const x of [-4.2, 4.6]) { const s = model.rollershutter_door.children[0].clone(true); put(s, x, .16, 0, 0, 1); s.scale.set(1.5, 1, 1); }
    { const d = wbox(1.05, 2.15, .06, 1.35, 1.24, .02, wood, 1); for (const h of [.55, 1.35]) wbox(.8, .6, .03, 1.35, .3 + h, .06, wood, 1); wbox(1.25, .1, .12, 1.35, 2.36, .04, trim, 2); d.name = "door"; wbox(1.7, .1, .7, 1.35, 2.62, .35, conc, 2); }
    for (const [n, x, z, s, r] of [["potted_plant_01", -1.55, .85, .85, 1], ["potted_plant_02", -2.25, .8, 1, 2.2], ["potted_plant_04", -1.05, .72, 1.5, 0]]) put(model[n].clone(true), x, .0 + (z < .55 ? .16 : 0), z, r, s);
    wbox(40, 2.2, .25, 0, 1.1, 16, stain, 2.4); wbox(40, .1, .35, 0, 2.25, 16, conc, 2);

    // --- the lane: a facing block and one across the end, with rooftop tanks
    { const c1 = M.painted_plaster_wall({ color: 0xe6b7a0 }), c2 = M.painted_plaster_wall({ color: 0xcfdccb }), tank = std(0x17181a, .5);
      const block = (ox, oz, ry, m, nx) => { const G = new THREE.Group(); G.position.set(ox, 0, oz); G.rotation.y = ry; root.add(G); const B = (w, h, d, x, y, z, mm, tl) => { const o = wbox(w, h, d, x, y, z, mm, tl, G); return o; };
        B(nx * 4, 15.4, 6, 0, 7.7, -3, m, 2.6); B(nx * 4 + .3, .2, 6.3, 0, 15.5, -3, conc, 2); for (let i = 0; i < nx; i++) for (let f = 0; f < 5; f++) { const x = (i - (nx - 1) / 2) * 4, y = .5 + f * 3; if (f) { B(3.0, .14, 1.0, x, y - .1, .5, trim, 2); B(3.0, .9, .1, x, y + .4, .98, (i + f) % 3 ? trim : stain, 2.4); } B(1.0, 2.1, .06, x - .5, y + 1.0, .02, dark, 1); B(1.12, .08, .1, x - .5, y + 2.08, .04, wood, 1); B(.9, 1.1, .06, x + .8, y + 1.4, .02, dark, 1); B(1.05, .07, .3, x + .8, y + 2.05, .14, conc, 1); for (let k = 0; k < 5; k++) B(.025, 1.1, .025, x + .42 + k * .19, y + 1.4, .07, grill, 1);
          if ((i * 3 + f * 5) % 4 === 1) { const a = model.exterior_aircon_unit.children[(i + f) % 2].clone(true); a.position.set(x + 1.5, y + .9, .3); a.scale.setScalar(.85); G.add(a); }
          if (f && (i * 5 + f * 3) % 3 === 0) { const g = new THREE.PlaneGeometry(1.1, 1.1, 36, 24), cc = [["#a33b2f", "#d08a45", "#efe0b0"], ["#e0d8c6", "#9fb2bd", "#46606e"], ["#4a7a5a", "#9ab07a", "#e8cf7a"]][(i + f) % 3], c = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: clothTex(...cc), roughness: .9, side: THREE.DoubleSide })); c.position.set(x + .5, y + .35, 1.12); c.userData = { base: g.attributes.position.array.slice(), s: f * 2 + i }; G.add(c); cloths.push(c); } }
        for (const x of [-nx * 1.2, nx * .9]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(.6, .62, 1.3, 40), tank); t.position.set(x, 16.3, -2); t.castShadow = true; G.add(t); const c = new THREE.Mesh(new THREE.CylinderGeometry(.2, .5, .22, 40), tank); c.position.set(x, 17.05, -2); G.add(c); }
        G.updateMatrixWorld(true); mergeGroup(G); };
      block(1, 23, Math.PI, c1, 7); block(-19, 5, Math.PI / 2, c2, 7); block(21, 9, -Math.PI / 2, c1, 5); }
    flush();
  }
  const HM = window.HUMAN, HB = {};
  function skinMat(o, kind) { const m = new THREE.MeshPhysicalMaterial(o); m.onBeforeCompile = (s) => { s.uniforms.uSp = { value: o.userData.sp };
      s.fragmentShader = "uniform sampler2D uSp;\nfloat hh1(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }\nfloat isSkin; float isEye; \n" + s.fragmentShader
        // skin is told apart from cloth and hair by its colour, so one texture can hold all three
        .replace("#include <map_fragment>", `#include <map_fragment>
          { vec3 k = diffuseColor.rgb; float mx = max(k.r, max(k.g, k.b)); float rg = k.r / max(k.g, .001), rb = k.r / max(k.b, .001); isSkin = ${kind === "head" ? "smoothstep(.045,.13,mx) * smoothstep(1.25,1.6,rb)" : "smoothstep(1.35,1.8,rg) * smoothstep(.12,.2,mx) * smoothstep(1.6,2.2,rb)"}; diffuseColor.rgb = mix(k * ${kind === "head" ? "1.0" : "vec3(.92,.94,.86)"}, mix(vec3(dot(k, vec3(.3,.59,.11))), k, .80) * vec3(.88,.86,.88), isSkin); vec2 e = vMapUv; isEye = ${kind === "head" ? `step(${HM.eye[0].toFixed(4)},e.x)*step(e.x,${HM.eye[2].toFixed(4)})*step(${HM.eye[1].toFixed(4)},e.y)*step(e.y,${HM.eye[3].toFixed(4)})` : "0.0"}; diffuseColor.rgb *= mix(1.0, .50, isEye); isSkin *= 1.0 - isEye; diffuseColor.rgb *= 1.0 + (hh1(floor(vMapUv * 1500.0)) - .5) * (isSkin > .5 ? .07 : .16) * (1.0 - isEye); }`)
        .replace("#include <roughnessmap_fragment>", `float sp = texture2D(uSp, vMapUv).r; float roughnessFactor = mix(${kind === "head" ? ".84" : ".90"} - .12 * sp, .62 - .20 * sp, isSkin); roughnessFactor = mix(roughnessFactor, .07, isEye);`)
        .replace("#include <lights_physical_pars_fragment>", THREE.ShaderChunk.lights_physical_pars_fragment.replace("vec3 irradiance = dotNL * directLight.color;", "vec3 irradiance = dotNL * directLight.color; { float rl = dot( geometryNormal, directLight.direction ); vec3 wr = vec3(.42,.16,.09) * isSkin; vec3 sc = clamp((rl + wr) / ((1.0 + wr) * (1.0 + wr)), 0.0, 1.0); reflectedLight.directDiffuse += (sc - dotNL * isSkin) * directLight.color * BRDF_Lambert( material.diffuseColor ) * isSkin; }")); };
    m.customProgramCacheKey = () => "human" + kind; return m; }
  function build() {
    buildLane();
    const L = new THREE.Group(); root.add(L);
    for (const [n, x, z, r, s] of [["potted_plant_01", 5.6, 1.15, 1, 1], ["potted_plant_02", 6.6, 1.1, 2.2, 1.1], ["potted_plant_04", -6.4, 1.1, 0, 1.7]]) put(model[n].clone(true), x, .012, z, r, s);
    { const can = new THREE.Group(); for (const o of model.metal_trash_can.children) if (!/rust|lid/.test(o.name)) { const c = o.clone(true); c.position.x -= .5; can.add(c); } can.position.set(-3.3, .012, .8); L.add(can); }
    { const G = new THREE.Group(); model.modular_street_seating.traverse((o) => { if (o.isMesh && /^(legs|cross|susp|back|arm|seat$|seat_back)/.test(o.name)) G.add(o.clone()); }); G.position.set(-4.4, .012, .72); L.add(G); }
    { const o = model.old_tyre.clone(true); o.position.set(3.2, .012, .9); L.add(o); }
    // human
    const g = new THREE.BufferGeometry(), dv = (T, k, n) => new T(HB.b, HM.off[k], n); HB.org = dv(Float32Array, 0, HM.frames * 3); HB.v = dv(Int16Array, 1, HM.frames * HM.nv * 3); HB.w = dv(Uint16Array, 2, HM.nr); HB.ix = dv(Uint16Array, 4, HM.ni);
    HB.P = new Float32Array(HM.nr * 3); HB.N = new Float32Array(HM.nr * 3); HB.p = new Float32Array(HM.nv * 3); HB.n = new Float32Array(HM.nv * 3); HB.t = new Uint16Array(HM.ni); for (let i = 0; i < HM.ni; i++) HB.t[i] = HB.w[HB.ix[i]];
    g.setAttribute("position", new THREE.BufferAttribute(HB.P, 3)); g.setAttribute("normal", new THREE.BufferAttribute(HB.N, 3)); g.setAttribute("uv", new THREE.BufferAttribute(dv(Float32Array, 3, HM.nr * 2), 2)); g.setIndex(new THREE.BufferAttribute(HB.ix, 1)); HM.grp.forEach((q, i) => g.addGroup(q[0], q[1], i));
    const ht = X.ht, mk = (k) => skinMat({ map: ht[k + "_diff"], normalMap: ht[k + "_nor"], normalScale: new THREE.Vector2(k === "head" ? 1 : 1.25, k === "head" ? 1 : 1.25), side: THREE.DoubleSide, envMapIntensity: 1, specularIntensity: .8, userData: { sp: ht[k + "_spec"] } }, k);
    // some people have separate hair cards with see-through edges
    const hair = () => new THREE.MeshStandardMaterial({ map: ht.opacity, alphaTest: .4, side: THREE.DoubleSide, roughness: .6 });
    X.man = new THREE.Mesh(g, HM.mats.map((n) => /opacity/.test(n) ? hair() : mk(/head/.test(n) ? "head" : "body"))); X.man.frustumCulled = false; X.man.castShadow = X.man.receiveShadow = true; X.holder = new THREE.Group(); X.holder.rotation.y = Math.PI / 2; X.holder.position.set(X0, 0, Z0); X.holder.add(X.man); root.add(X.holder);
  }
  const X0 = -5.2, Z0 = 2.75; let lastF = -1;
  function human(t) { const f = clamp(t * HM.hz, 0, HM.frames - 1.001); if (f === lastF) return; lastF = f; const i = Math.floor(f), k = f - i, n = HM.nv * 3, a = i * n, v = HB.v, p = HB.p, N = HB.n, T = HB.t, o = HB.org;
    for (let j = 0; j < n; j += 3) { p[j] = lerp(v[a + j], v[a + n + j], k) / 20000; p[j + 1] = lerp(v[a + j + 1], v[a + n + j + 1], k) / 15000; p[j + 2] = lerp(v[a + j + 2], v[a + n + j + 2], k) / 20000; } N.fill(0);
    for (let j = 0; j < T.length; j += 3) { const A = T[j] * 3, B = T[j + 1] * 3, C = T[j + 2] * 3, x1 = p[B] - p[A], y1 = p[B + 1] - p[A + 1], z1 = p[B + 2] - p[A + 2], x2 = p[C] - p[A], y2 = p[C + 1] - p[A + 1], z2 = p[C + 2] - p[A + 2], nx = y1 * z2 - z1 * y2, ny = z1 * x2 - x1 * z2, nz = x1 * y2 - y1 * x2; for (const q of [A, B, C]) { N[q] += nx; N[q + 1] += ny; N[q + 2] += nz; } }
    for (let j = 0; j < HM.nr; j++) { const q = HB.w[j] * 3, r = j * 3, l = Math.hypot(N[q], N[q + 1], N[q + 2]) || 1; HB.P[r] = p[q]; HB.P[r + 1] = p[q + 1]; HB.P[r + 2] = p[q + 2]; HB.N[r] = N[q] / l; HB.N[r + 1] = N[q + 1] / l; HB.N[r + 2] = N[q + 2] / l; }
    X.man.geometry.attributes.position.needsUpdate = X.man.geometry.attributes.normal.needsUpdate = true; X.man.position.set(lerp(o[i * 3], o[i * 3 + 3], k), 0, lerp(o[i * 3 + 2], o[i * 3 + 5], k)); X.mx = X0 + X.man.position.z; }
  const wind = (t) => { for (const c of cloths) { const p = c.geometry.attributes.position, b = c.userData.base, s = c.userData.s; for (let i = 0; i < p.count; i++) { const y = (.55 - b[i * 3 + 1]) / 1.1; p.setZ(i, y * (.05 * Math.sin(t * 2.1 + b[i * 3] * 5 + s) + .03 * Math.sin(t * 3.7 + b[i * 3 + 1] * 6 + s) + .03)); } p.needsUpdate = true; c.geometry.computeVertexNormals(); } };
  const mx = (t) => X0 + HM.speed * t; // camera rides at his average speed
  const shots = [
    { t0: 0, cam: (l) => { const x = mx(l); return { p: V(x + 1.35, .17, Z0 + 1.05), l: V(x + .10, .27, Z0), fov: 46, ap: .006, c: V(x, .5, Z0), r: 1.6 }; } },
    { t0: 2.1, cam: (l) => { const x = mx(l + 2.1); return { p: V(x + 3.9 - l * .12, 1.28, Z0 + 1.25), l: V(x, .98, Z0), fov: 40, ap: .012, c: V(x, .9, Z0), r: 2.2 }; } },
    { t0: 5.0, cam: (l) => { const x = mx(l + 5); return { p: V(x + 1.5, 1.60, Z0 + .95), l: V(x, 1.46, Z0), fov: 33, ap: .010, f: 1.62, c: V(x, 1.3, Z0), r: 1.3 }; } },
    { t0: 7.2, cam: (l) => { const x = mx(l + 7.2); return { p: V(x - 2.6, 1.5, Z0 + .75 - l * .1), l: V(x + .6, 1.12, Z0), fov: 42, ap: .010, f: 2.6, c: V(x, .9, Z0), r: 2.2 }; } },
  ];
  return { build, shots, setState: (sh, t) => { human(t); }, perFrame: (sh, t) => wind(t),
    preload: async () => { HB.b = await (await fetch("assets/human.bin")).arrayBuffer(); X.ht = {}; await Promise.all(["body", "head"].flatMap((k) => ["diff", "nor", "spec"].map(async (n) => { const t = await new THREE.TextureLoader().loadAsync(`assets/tex/h_${k}_${n}.jpg`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = ANI; if (n === "diff") t.colorSpace = THREE.SRGBColorSpace; X.ht[k + "_" + n] = t; }))); if (HM.mats.some((n) => /opacity/.test(n))) { const t = await new THREE.TextureLoader().loadAsync("assets/tex/h_opacity.png"); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANI; X.ht.opacity = t; } } };
    } });
  return film;
};
