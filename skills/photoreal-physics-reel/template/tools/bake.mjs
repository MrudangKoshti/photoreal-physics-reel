// Rigid-body bake (Rapier). One continuous run: gust -> pot tips -> 12 m free fall -> shatters on the chair. Second run: four cricket balls.
import R from "@dimforge/rapier3d-compat"; import fs from "fs"; import "../assets/pot.js";
await R.init(); const P = globalThis.POT, S = P.S, DT = 1 / 480, REC = 4 /* 120 Hz */;
const LEDGE = 12.2, FLOOR = 0; const rnd = P.rng(9);
const J = JSON.parse(fs.readFileSync("assets/models/plastic_monobloc_chair_01/plastic_monobloc_chair_01.gltf")); const bin = fs.readFileSync("assets/models/plastic_monobloc_chair_01/plastic_monobloc_chair_01.bin");
const ac = J.accessors[J.meshes[0].primitives[0].attributes.POSITION], bv = J.bufferViews[ac.bufferView]; const cv = new Float32Array(bin.buffer.slice(bin.byteOffset + (bv.byteOffset || 0) + (ac.byteOffset || 0), bin.byteOffset + (bv.byteOffset || 0) + (ac.byteOffset || 0) + ac.count * 12));
const pick = (f) => { const o = []; for (let i = 0; i < cv.length; i += 3) if (f(cv[i], cv[i + 1], cv[i + 2])) o.push(cv[i], cv[i + 1], cv[i + 2]); return new Float32Array(o); };
const seatY = (() => { const h = {}; for (let i = 0; i < cv.length; i += 3) if (Math.abs(cv[i]) < .15 && Math.abs(cv[i + 2]) < .12) { const k = cv[i + 1].toFixed(2); h[k] = (h[k] || 0) + 1; } return h; })(); console.log("seat heights", seatY);
let bz = 0, bn = 0; for (let i = 0; i < cv.length; i += 3) if (cv[i + 1] > .8) { bz += cv[i + 2]; bn++; } console.log("back z", bz / bn);
const backSign = Math.sign(bz);
function chair(w, x, z, ry) {
  const b = w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x, 0.002, z).setRotation({ x: 0, y: Math.sin(ry / 2), z: 0, w: Math.cos(ry / 2) }).setCcdEnabled(true));
  const hull = (pts, m) => { if (pts.length < 12) return; const c = R.ColliderDesc.convexHull(pts); if (c) w.createCollider(c.setMass(m).setFriction(.5).setRestitution(.25), b); };
  hull(pick((X, Y, Z) => Y > .34 && Y < .463 && Math.abs(X) < .24 && Math.abs(Z) < .24), 1.0);
  for (const s of [-1, 0, 1]) hull(pick((X, Y, Z) => Y > .47 && Z * backSign > .12 && X > s * .16 - .1 && X < s * .16 + .1 && Math.abs(X) < .27), .3);
  for (const s of [-1, 1]) hull(pick((X, Y, Z) => X * s > .22 && Y > .55 && Y < .7 && Z * backSign < .15), .15);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) hull(pick((X, Y, Z) => X * sx > .16 && Z * sz > .12 && Y < .36), .18);
  return b;
}
const Q = { x: 0, y: 0, z: 0, w: 1 }; const rec = {}; const names = [];
function track(n, b) { rec[n] = { b, f0: null, d: [] }; names.push(n); }
function snap(fr) { for (const n of names) { const r = rec[n]; if (!r.b) continue; if (r.f0 === null) r.f0 = fr; const p = r.b.translation(), q = r.b.rotation(); r.d.push(p.x, p.y, p.z, q.x, q.y, q.z, q.w); } }
const mk = () => { const w = new R.World({ x: 0, y: -9.81, z: 0 }); w.timestep = DT; w.integrationParameters.numSolverIterations = 8; const g = w.createRigidBody(R.RigidBodyDesc.fixed()); w.createCollider(R.ColliderDesc.cuboid(20, .5, 20).setTranslation(0, -.5, 0).setFriction(.8).setRestitution(.12), g); w.createCollider(R.ColliderDesc.cuboid(20, 10, .1).setTranslation(0, 10, -.1), g); w.createCollider(R.ColliderDesc.cuboid(2, .04, .13).setTranslation(0, LEDGE - .04, 1.24).setFriction(.7), g); return w; };
const potDesc = () => { const pts = []; for (const [y, r] of P.PO) for (let k = 0; k < 20; k++) pts.push(Math.cos(k * Math.PI / 10) * r * S, y * S, Math.sin(k * Math.PI / 10) * r * S); return R.ColliderDesc.convexHull(new Float32Array(pts)).setMass(4).setFriction(.7).setRestitution(.1); };
function gust(t) { return t < .5 ? 0 : 5.4 * Math.min(1, (t - .5) / .5) * (1 + .15 * Math.sin(t * 17)); }
function fall(w, onStep) { // returns pot body, runs until it reaches y<yEnd or onStep says stop
  const pot = w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(0, LEDGE + .0005, 1.335).setRotation({ x: 0, y: Math.sin(.6), z: 0, w: Math.cos(.6) }).setCcdEnabled(true)); const col = w.createCollider(potDesc(), pot);
  let t = 0, i = 0; for (;;) { const p = pot.translation(), q = pot.rotation(); const uy = 1 - 2 * (q.x * q.x + q.z * q.z); if (uy > .975 && p.y > LEDGE - .15) { const up = { x: 2 * (q.x * q.y - q.w * q.z), y: 1 - 2 * (q.x * q.x + q.z * q.z), z: 2 * (q.y * q.z + q.w * q.x) }; pot.resetForces(true); pot.resetTorques(true); pot.addForceAtPoint({ x: .25 * gust(t), y: 0, z: gust(t) }, { x: p.x + up.x * .28, y: p.y + up.y * .28, z: p.z + up.z * .28 }, true); } else { pot.resetForces(true); }
    if (onStep(t, i, pot, col)) return { pot, col, t }; w.step(); t += DT; i++; if (t > 8) throw new Error("never fell " + JSON.stringify(p)); }
}
// pass 1: where does it land?
let land, tLand, tOff; { const w = mk(); const r = fall(w, (t, i, b) => { if (!tOff && b.translation().y < LEDGE - .05) tOff = t; return b.translation().y < .62; }); const p = r.pot.translation(), v = r.pot.linvel(); land = p; tLand = r.t; console.log("lands x %s z %s t %s, off ledge %s, speed km/h %s", p.x.toFixed(3), p.z.toFixed(3), r.t.toFixed(3), tOff.toFixed(3), (Math.hypot(v.x, v.y, v.z) * 3.6).toFixed(1)); }
// pass 2: the real thing
const w = mk(), cr = backSign > 0 ? Math.PI + .35 : .35, cx = land.x - .15 * Math.sin(.35) - .07, cz = land.z - .15 * Math.cos(.35);
const ch = chair(w, cx, cz, cr); const stoolX = cx + .62, stoolZ = cz + .12;
const stool = w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(stoolX, .001, stoolZ)); w.createCollider(R.ColliderDesc.cuboid(.17, .29, .17).setTranslation(0, .29, 0).setMass(4).setFriction(.7), stool);
const cup = w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(stoolX - .03, .605, stoolZ + .03)); w.createCollider(R.ColliderDesc.cylinder(.033, .042).setTranslation(0, .035, 0).setMass(.3).setFriction(.7), cup);
const paper = w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(cx, .485, cz).setRotation({ x: 0, y: Math.sin((cr + .3) / 2), z: 0, w: Math.cos((cr + .3) / 2) })); w.createCollider(R.ColliderDesc.cuboid(.13, .006, .17).setMass(.12).setFriction(.6), paper);
const glass = w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(cx + .02, .53, cz + .02).setRotation({ x: 0, y: Math.sin((cr + .7) / 2), z: 0, w: Math.cos((cr + .7) / 2) })); w.createCollider(R.ColliderDesc.cuboid(.065, .016, .03).setMass(.03).setFriction(.7), glass);
for (let i = 0; i < 960; i++) w.step(); console.log("settled chair", ch.translation(), "paper y", paper.translation().y.toFixed(3), "glass", glass.translation(), "cup", cup.translation());
track("chair", ch); track("stool", stool); track("cup", cup); track("paper", paper); track("glass", glass); track("pot", null);
const shards = P.shards(); let fr = 0; const potShape = potDesc().shape;
const res = fall(w, (t, i, b, col) => { rec.pot.b = b; if (i % REC === 0) { snap(fr); fr++; } if (b.translation().y > 1.2) return false; const h = w.castShape(b.translation(), b.rotation(), b.linvel(), potShape, 0, DT * 1.01, true, undefined, undefined, col); return !!h; });
const tHit = res.t, pp = res.pot.translation(), pq = res.pot.rotation(), pv = res.pot.linvel(), pw = res.pot.angvel(); console.log("hit t", tHit.toFixed(3), pp, "v", pv.y.toFixed(1));
w.removeRigidBody(res.pot); rec.pot.b = null;
const rot = (v) => { const { x, y, z, w: W } = pq, [a, b, c] = v; const tx = 2 * (y * c - z * b), ty = 2 * (z * a - x * c), tz = 2 * (x * b - y * a); return [a + W * tx + y * tz - z * ty, b + W * ty + z * tx - x * tz, c + W * tz + x * ty - y * tx]; };
function piece(name, local, desc, mass, burst) { const r = rot(local), axis = rot([0, .09, 0]); const rad = [r[0] - axis[0], r[1] - axis[1], r[2] - axis[2]], l = Math.hypot(...rad) || 1; const vv = [0, 1, 2].map((k) => rad[k] / l * burst * (.5 + rnd())); const cr2 = [pw.y * r[2] - pw.z * r[1], pw.z * r[0] - pw.x * r[2], pw.x * r[1] - pw.y * r[0]];
  const b = w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(pp.x + r[0], pp.y + r[1], pp.z + r[2]).setRotation(pq).setLinvel(pv.x + vv[0] + cr2[0], pv.y * .8 + vv[1] + cr2[1], pv.z + vv[2] + cr2[2]).setAngvel({ x: pw.x + (rnd() - .5) * 14, y: pw.y + (rnd() - .5) * 14, z: pw.z + (rnd() - .5) * 14 }).setCcdEnabled(true).setAngularDamping(.6)); w.createCollider(desc.setMass(mass).setFriction(.75).setRestitution(.18), b); track(name, b); return b; }
shards.forEach((s, i) => { const pts = new Float32Array(s.P); const d = R.ColliderDesc.convexHull(pts); piece("s" + i, s.c, d, Math.max(.008, .9 / shards.length), 1.6); });
const clods = [], grains = [];
for (let i = 0; i < 22; i++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * .05, y = (.03 + rnd() * .13), s = .013 + rnd() * .016; clods.push(+s.toFixed(4)); piece("c" + i, [Math.cos(a) * r, y, Math.sin(a) * r], R.ColliderDesc.ball(s * .9), .1, .9).setAngularDamping(6); }
for (let i = 0; i < 170; i++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * .06, y = (.03 + rnd() * .14), s = .0025 + rnd() * rnd() * .007; grains.push(+s.toFixed(4)); piece("g" + i, [Math.cos(a) * r, y, Math.sin(a) * r], R.ColliderDesc.ball(s), .004, 2.0); }
piece("plant", [0, .16, 0], R.ColliderDesc.capsule(.07, .045).setTranslation(0, .06, 0), .35, .2).setAngularDamping(7);
const hitFrame = tHit * 120; let steps = 0; const f1 = fr; fr = Math.ceil(hitFrame); // align to 120 Hz grid
while (steps / 480 < 3.4) { if (steps % REC === 0) { snap(fr); fr++; } w.step(); steps++; }
const c2 = ch.translation(); console.log("chair ends", c2, ch.rotation(), "shards", shards.length);
// balls
const w2 = mk(), ch2 = chair(w2, cx, cz, cr); for (let i = 0; i < 480; i++) w2.step(); track("b_chair", ch2);
const bl = [[-.1, .72], [.09, .78], [-.02, .62], [.12, .6]].map(([dx, y], i) => { const back = 2.2 + i * .13, b = w2.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(cx + dx + .25 * back, y + .1, cz + .97 * back).setLinvel(-.25 * 39, .6 - y * .4, -.97 * 39).setAngvel({ x: -60 - i * 9, y: 12, z: 8 }).setCcdEnabled(true)); w2.createCollider(R.ColliderDesc.ball(.036).setMass(.16).setFriction(.4).setRestitution(.45), b); track("ball" + i, b); return b; });
const saveNames = names.slice(); for (const n of saveNames) if (!/^b/.test(n)) rec[n].b = null; for (let s = 0; s < 480 * 1.6; s++) { if (s % REC === 0) snap(s / REC); w2.step(); }
let off = 0; const head = { hz: 120, tOff, tHit, hitFrame: Math.ceil(hitFrame), chair: [cx, cz, cr], land: [land.x, land.z], stool: [stoolX, stoolZ], ledge: LEDGE, clods, grains, bodies: {} }, chunks = [];
for (const n of names) { const f = new Float32Array(rec[n].d); head.bodies[n] = [rec[n].f0, f.length / 7, off]; off += f.length; chunks.push(Buffer.from(f.buffer)); }
fs.writeFileSync("assets/sim.bin", Buffer.concat(chunks)); fs.writeFileSync("assets/sim.js", "window.SIM=" + JSON.stringify(head) + ";"); console.log("bodies", names.length, "MB", (off * 4 / 1e6).toFixed(1));
