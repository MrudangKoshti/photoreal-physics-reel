---
name: photoreal-physics-reel
description: Make short vertical videos (Reels, Shorts, TikTok) that look photographed, built in code with three.js and rendered locally. Uses CC0 scanned 3D models and PBR textures, HDRI sky light, real rigid-body physics with fracture and slow motion, soft shadows, depth of field, motion blur, dust, steam and wind, plus a hook-first script, captions and synthesised sound. Also puts realistic walking people in the scene, with captured motion and cloth physics. Use when someone asks for a realistic 3D reel, real physics, something falling, breaking or smashing, a "what happens if" safety or awareness video, a realistic explainer without filming, a realistic 3D human or person walking, or wants a flat or low-poly 3D video to look real. No Blender and no rented GPU needed.
license: MIT
---

# Photoreal physics reel

Builds a 9:16 film from scanned assets and a baked physics simulation, rendered frame by frame in headless Chrome through [HyperFrames](https://hyperframes.heygen.com). There are two complete working films. Copy the closer one, prove it runs, then replace the scene:

- `template/`: a flower pot falls from a balcony (rigid bodies, fracture, slow motion)
- `template-human/`: a man walks down a lane (real body, captured walk, cloth physics)

## The three ideas that make it look real

1. **Average many sub-exposures per frame.** Each of 32 passes moves the sun point, sky direction, lens position, shutter time and pixel. Soft shadows, sky occlusion, depth of field, motion blur and anti-aliasing all come from this one loop (`assets/engine.js`). Do not fake them separately.
2. **Use scans at real size.** Models and textures from Poly Haven (CC0), in metres, with texture repeats set in metres.
3. **Simulate once, then play it back.** Rapier runs offline and writes keyframes. The film looks positions up by time, so slow motion is just a time mapping and every render is identical.

## Workflow

1. **Pick a story, then decide who or what tells it.** Objects still give the strongest close-ups: an empty chair with hot tea says a lot. People work from full body to chest-up, walking or standing. Read `references/story-and-shots.md`, and `references/humans.md` if anyone appears.
2. **Write the script** with the action already happening in second one. Check every number in it against physics.
3. **Copy and run the template before changing it:**
   ```bash
   cp -r <this skill>/template my-reel && cd my-reel
   npm install && npm run setup     # about 110 MB of CC0 assets
   pip install -r requirements.txt
   npm run bake && npm run overlays && npm run sound
   npm run snapshot -- --at 1,8,13.45 -o snaps
   ```
4. **Choose assets.** Look at thumbnails first (`https://cdn.polyhaven.com/asset_img/thumbs/<id>.png?width=300`), then edit the lists in `tools/setup.mjs`. Read `references/look.md`.
5. **Bake the physics** in `tools/bake.mjs`. Read `references/physics.md`.
6. **Build the scene** in `assets/scene.js`: `build()`, `shots`, `setState()`. Leave `engine.js` alone unless the look itself must change.
7. **Prove one frame before building everything.** One convincing still first; then every shot.
8. **Snapshot every shot, look, fix, repeat.** `python tools/sheet.py snaps snaps/s 7` makes readable contact sheets. Expect three rounds.
9. **Voice, captions, sound.** Read `references/voice-and-sound.md`.
10. **Check, render, mix, inspect the real file:**
    ```bash
    npm run check
    npm run render
    python tools/mix_audio.py renders/raw.mp4 renders/mix.mp4
    ffmpeg -i renders/mix.mp4 -c:v libx264 -crf 19 -maxrate 14M -bufsize 28M -pix_fmt yuv420p -c:a copy -movflags +faststart final.mp4
    ffmpeg -i final.mp4 -vf "fps=1/2,scale=200:-1,tile=12x3" -frames:v 1 strip.jpg
    ```
    Look at the strip, and say plainly what was not checked (for example, that nobody has listened to it).

## Rules

- Everything visible is a function of time. No `Math.random()`, `Date.now()` or running loops. Snapshot the same second twice: the files must be byte-identical.
- One scene unit is one metre, and gravity is 9.81.
- Voice from a provider costs money per call: finish the script first, then generate once.
- Only use assets whose licence allows it, and keep a list of what you used.
- Do not publish a film or post it anywhere unless the person asked for that.

## References

| Read | When |
| --- | --- |
| `references/story-and-shots.md` | Choosing a topic, the hook, timing, camera moves |
| `references/look.md` | Light, exposure, materials, atmosphere, set building |
| `references/physics.md` | Rapier bake, fracture, slow motion, matching numbers |
| `references/humans.md` | Any person in the film: choosing, walking, clothes, skin, eyes |
| `references/voice-and-sound.md` | Voice timing, captions, synthesised effects, the mix |
| `references/troubleshooting.md` | A frame looks wrong, or something fails |

## Requirements

Node 22+, Python 3.10+, FFmpeg and a GPU that runs WebGL2. Built on an RTX 3050 Laptop (4 GB): the 49 s example rendered in about 4 minutes with two workers.
