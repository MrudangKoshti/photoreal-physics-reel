// One-time setup: bundles three.js, downloads the CC0 set, and one person with walks from Microsoft Rocketbox (MIT).
// Safe to run again: files that already exist are skipped. Change the person in cast.json, then run setup, textures, bake.
import fs from "fs"; import path from "path"; import { build } from "esbuild";
const UA = { headers: { "User-Agent": "photoreal-physics-reel-setup" } };
// ---- edit these two lists for your own film (ids from https://polyhaven.com) ----
const MODELS = { exterior_aircon_unit: "1k", metal_trash_can: "1k", modular_street_seating: "1k", old_tyre: "1k", potted_plant_01: "1k", potted_plant_02: "1k", potted_plant_04: "1k", rollershutter_door: "1k" };
const TEXTURES = { asphalt_02: "2k", blue_plaster_wall: "2k", concrete_wall_006: "1k", floor_tiles_06: "1k", painted_plaster_wall: "1k", worn_mossy_plasterwall: "1k", worn_patterned_pavers: "2k" };
const SKY = ["pretville_street", "4k"];

async function get(url) { for (let i = 0; ; i++) { try { const r = await fetch(url, { ...UA, signal: AbortSignal.timeout(120000) }); if (!r.ok) throw new Error(`HTTP ${r.status}`); return Buffer.from(await r.arrayBuffer()); } catch (e) { if (i >= 4) throw new Error(`${url}: ${e.message}`); await new Promise((k) => setTimeout(k, 800 * (i + 1))); } } }
// write to a temp name first, so an interrupted download never leaves a broken file behind
async function save(url, file) { if (fs.existsSync(file)) return; fs.mkdirSync(path.dirname(file), { recursive: true }); const b = await get(url); fs.writeFileSync(file + ".part", b); fs.renameSync(file + ".part", file); }
const info = async (id) => JSON.parse(await get("https://api.polyhaven.com/files/" + id));

const jobs = [];
await Promise.all([
  ...Object.entries(MODELS).map(async ([id, res]) => { const g = (await info(id)).gltf[res].gltf, d = `assets/models/${id}/`; for (const [k, v] of Object.entries(g.include)) { if (path.isAbsolute(k) || k.split(/[\\/]/).includes("..")) throw new Error("unsafe path " + k); jobs.push([v.url, d + k]); } jobs.push([g.url, d + id + ".gltf"]); }),
  ...Object.entries(TEXTURES).map(async ([id, res]) => { const j = await info(id); for (const [k, o] of [["Diffuse", "diff"], ["nor_gl", "nor"], ["arm", "arm"]]) { if (!j[k]) throw new Error(`${id} has no ${k} map, choose another texture`); jobs.push([j[k][res].jpg.url, `assets/tex/${id}_${o}.jpg`]); } }),
  (async () => jobs.push([(await info(SKY[0])).hdri[SKY[1]].hdr.url, "assets/tex/sky.hdr"]))(),
]);
for (const f of ["Mukta-ExtraBold.ttf", "Mukta-Bold.ttf", "Mukta-Regular.ttf", "OFL.txt"]) jobs.push(["https://raw.githubusercontent.com/google/fonts/main/ofl/mukta/" + f, "assets/fonts/" + f]);
// the person: mesh, maps, walks, licence
const CAST = JSON.parse(fs.readFileSync("cast.json")), RB = "https://raw.githubusercontent.com/microsoft/Microsoft-Rocketbox/master/", api = JSON.parse(await get("https://api.github.com/repos/microsoft/Microsoft-Rocketbox/git/trees/master?recursive=1"));
if (!/^\w+$/.test(CAST.avatar) || !/^[\w-]+$/.test(CAST.walk)) throw new Error("bad name in cast.json");
const who = api.tree.map((x) => x.path).filter((p) => p.startsWith(`Assets/Avatars/${CAST.group}/${CAST.avatar}/`) && (p.endsWith(`/${CAST.avatar}.fbx`) || p.endsWith(".tga"))); if (!who.length) throw new Error(`no avatar ${CAST.group}/${CAST.avatar}`);
for (const p of who) jobs.push([RB + p, `src/${CAST.avatar}/${path.posix.basename(p)}`]);
jobs.push([`${RB}Assets/Animations/all_animations_max_motextr_xy/${CAST.walk}.max.fbx`, `src/anim/${CAST.walk}.max.fbx`], [RB + "LICENSE.md", "src/LICENSE-Rocketbox.md"]);
let n = 0; await Promise.all(Array.from({ length: 8 }, async () => { while (n < jobs.length) await save(...jobs[n++]); })); console.log(`${jobs.length} asset files ready`);

// three.js as one local script. Its internal random ids are seeded so every render worker is identical.
const out = await build({ stdin: { contents: `export * from "three"; export { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js"; export { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js"; export { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";`, resolveDir: process.cwd() }, bundle: true, minify: true, format: "iife", globalName: "THREE", write: false, logLevel: "error" });
fs.mkdirSync("assets/lib", { recursive: true });
fs.writeFileSync("assets/lib/three-bundle.js", "var __rs=12345;function __seeded(){__rs=(__rs*16807)%2147483647;return(__rs-1)/2147483646}\n" + out.outputFiles[0].text.replaceAll("Math.random", "__seeded")); console.log("three.js bundled");

fs.mkdirSync("renders", { recursive: true }); console.log("next: npm run textures, npm run bake, npm run sound, npm run render");
