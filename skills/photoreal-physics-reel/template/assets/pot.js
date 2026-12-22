// Clay pot shell fractured into Voronoi shards. Shared by the physics bake (node) and the renderer, so both see the same pieces.
// Dimensions follow the scanned planter (Poly Haven "planter_pot_clay"), scaled by S.
(function (g) {
  const S = 0.9, H = 0.207;
  // height, outer radius, atlas v (outer) / height, inner radius, atlas v (inner)
  const PO = [[0, .070, .996], [.023, .078, .954], [.044, .085, .911], [.083, .093, .868], [.14, .106, .781], [.179, .118, .695], [.207, .130, .652]];
  const PI_ = [[.012, .064, .622], [.038, .069, .604], [.062, .078, .565], [.105, .09, .488], [.165, .107, .372], [.207, .119, .292]];
  const ip = (P, y, k) => { let i = 0; while (i < P.length - 2 && y > P[i + 1][0]) i++; const a = P[i], b = P[i + 1], t = Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0]))); return a[k] + (b[k] - a[k]) * t; };
  function rng(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const RM = 0.1, TW = Math.PI * 2 * RM;
  // shared domain warp: neighbours move together, so broken edges are ragged but still fit
  const warp = (x, y) => { const q = x / TW * 2 * Math.PI, e = Math.min(1, Math.min(y, H - y) / 0.012); return [x + 0.0032 * Math.sin(y * 210 + 3 * Math.sin(q * 5)) + 0.0014 * Math.sin(y * 640 + q * 9), y + e * (0.003 * Math.sin(q * 19 + y * 90) + 0.0012 * Math.sin(q * 57))]; };
  function clip(poly, px, py, nx, ny) { const o = []; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], da = (a[0] - px) * nx + (a[1] - py) * ny, db = (b[0] - px) * nx + (b[1] - py) * ny; if (da <= 0) o.push(a); if (da * db < 0) { const t = da / (da - db); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } return o; }
  function resample(poly, d) { const o = []; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / d)); for (let k = 0; k < n; k++) o.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } return o; }
  function shards() {
    const R = rng(77), seeds = [], out = [];
    for (let i = 0; i < 30; i++) { let best, bd = -1; for (let k = 0; k < 5; k++) { const c = [R() * TW, Math.pow(R(), 0.85) * H]; let d = 9; for (const s of seeds) for (const o of [-TW, 0, TW]) d = Math.min(d, Math.hypot(c[0] - s[0] + o, c[1] - s[1])); if (d > bd) { bd = d; best = c; } } seeds.push(best); }
    const build = (outer, inner, edgeN) => { // rings of points (already 3D) -> mesh arrays
      const P = [], N = [], U = [], I = []; const add = (p, n, u) => { P.push(p[0] * S, p[1] * S, p[2] * S); N.push(...n); U.push(...u); return P.length / 3 - 1; };
      const K = outer.length, M = edgeN;
      const surf = (S2, flip) => { const id = S2.map((ring) => ring.map((v) => add(v.p, v.n, v.u))); for (let k = 0; k < K - 1; k++) for (let j = 0; j < M; j++) { const a = id[k][j], b = id[k][(j + 1) % M], c = id[k + 1][j], d = id[k + 1][(j + 1) % M]; if (flip) I.push(a, c, b, b, c, d); else I.push(a, b, c, b, d, c); } };
      surf(outer, false); surf(inner, true);
      const o = outer[K - 1], n = inner[K - 1]; let run = 0;
      for (let j = 0; j < M; j++) { const a = o[j].p, b = o[(j + 1) % M].p, c = n[j].p, d = n[(j + 1) % M].p; const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; let nn = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; const l = Math.hypot(...nn) || 1; nn = nn.map((x) => x / l); const L = Math.hypot(...e), u0 = .57 + (run % .28), u1 = u0 + L; run += L; const A = add(a, nn, [u0, .178]), B = add(b, nn, [u1, .178]), Cc = add(c, nn, [u0, .188]), Dd = add(d, nn, [u1, .188]); I.push(A, Cc, B, B, Cc, Dd); }
      return { P, N, U, I };
    };
    const finish = (m) => { const c = [0, 0, 0], n = m.P.length / 3; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) c[k] += m.P[i * 3 + k] / n; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) m.P[i * 3 + k] -= c[k]; m.c = c; out.push(m); };
    const pt = (x, y, k, which) => { const th = x / RM, Pf = which ? PI_ : PO, yy = which ? Math.max(y, .012) : y, r = ip(Pf, yy, 1), v = ip(Pf, yy, 2), dr = (ip(Pf, Math.min(H, yy + .01), 1) - ip(Pf, Math.max(0, yy - .01), 1)) / .02, s = which ? -1 : 1, l = Math.hypot(1, dr); const ct = Math.cos(th), st = Math.sin(th); const uth = th / (2 * Math.PI); return { p: [ct * r, yy, st * r], n: [s * ct / l, -s * dr / l, s * st / l], u: which ? [.5 + uth, v] : [.5 - uth, v] }; };
    seeds.forEach((s, i) => {
      let poly = [[s[0] - TW / 2, 0], [s[0] + TW / 2, 0], [s[0] + TW / 2, H], [s[0] - TW / 2, H]];
      seeds.forEach((q, j) => { for (const o of [-TW, 0, TW]) { if (i === j && o === 0) continue; const qx = q[0] + o, nx = qx - s[0], ny = q[1] - s[1]; if (poly.length) poly = clip(poly, (qx + s[0]) / 2, (q[1] + s[1]) / 2, nx, ny); } });
      if (poly.length < 3) return; const e = resample(poly, .006), K = 6; let cx = 0, cy = 0; e.forEach((p) => { cx += p[0] / e.length; cy += p[1] / e.length; });
      const ring = (w) => Array.from({ length: K }, (_, k) => e.map((p) => { const f = k / (K - 1), q = warp(cx + (p[0] - cx) * f, cy + (p[1] - cy) * f); return pt(q[0], Math.max(0, Math.min(H, q[1])), k, w); }));
      finish(build(ring(0), ring(1), e.length));
    });
    const cuts = [0, 1.1, 2.5, 3.6, 5.2, Math.PI * 2]; // floor of the pot, five wedges
    for (let i = 0; i < 5; i++) { const a = cuts[i], b = cuts[i + 1], e = [[0, 0]]; for (let k = 0; k <= 10; k++) { const t = a + (b - a) * k / 10; e.push([Math.cos(t) * .066, Math.sin(t) * .066]); } const q = resample(e, .008).reverse(); let cx = 0, cy = 0; q.forEach((p) => { cx += p[0] / q.length; cy += p[1] / q.length; }); const ring = (w) => Array.from({ length: 4 }, (_, k) => q.map((p) => { const f = k / 3, x = cx + (p[0] - cx) * f, z = cy + (p[1] - cy) * f; return { p: [x, w ? .012 : .001, z], n: [0, w ? 1 : -1, 0], u: w ? [.405 + x * 1.6, .13 + z * 1.6] : [.14 + x * 1.8, .135 + z * 1.8] }; })); finish(build(ring(0), ring(1), q.length)); }
    return out;
  }
  g.POT = { S, H, shards, rng, PO, PI_, ip };
})(typeof window !== "undefined" ? window : globalThis);
