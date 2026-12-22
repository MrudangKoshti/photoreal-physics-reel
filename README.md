# Photoreal physics reel

A skill for Claude Code and other coding agents that makes short vertical videos look photographed, entirely in code: scanned 3D models, real textures, real sky light and a real physics simulation. It runs on an ordinary laptop GPU, with no Blender and no rented server.

| Falling | Smash | Gust of wind |
| --- | --- | --- |
| ![A clay pot falling past balconies](docs/hook.gif) | ![The pot shattering on a chair in slow motion](docs/smash.gif) | ![Wind tipping a pot off a ledge](docs/wind.gif) |

![Stills from the example film](docs/stills.jpg)

Everything above is rendered by the example in this repository, a 49-second Hindi safety film about flower pots on balcony ledges.

## Realistic people

| Captured walk | Skin, eyes and cloth |
| --- | --- |
| ![A man in a hoodie walking down a lane](docs/human-walk.gif) | ![Chest-up view of the same man walking](docs/human-close.gif) |

![Two different people in the same lane](docs/humans.jpg)

Real body proportions, captured walking, planted feet, and clothes that lag and swing with a cloth simulation. Change the person and the walk in one small file, `cast.json`.

## What is inside

- **`SKILL.md`**: the workflow an agent follows, from script to finished MP4
- **`references/`**: guides to story and shots, light and materials, physics, people, sound, and troubleshooting
- **`template/`**: a complete working film
  - `engine.js`: soft shadows, sky occlusion, depth of field, motion blur, wind, dust and steam
  - `scene.js`: the example set, shots and camera moves
  - `bake.mjs` and `pot.js`: rigid-body simulation and fracture
  - `sound.py`: all sound effects synthesised in code
- **`template-human/`**: a second working film, a person walking down a lane
  - `human.mjs`: smooths the body, applies the walk, checks foot contact and simulates the clothes
  - `scene.js`: the lane, the shots, and the skin, eye and cloth shading
  - `steps.py`: footsteps timed from the heels

## Install

```bash
npx skills add MrudangKoshti/photoreal-physics-reel
```

Or copy `skills/photoreal-physics-reel` into `~/.claude/skills/`. Then ask, for example:

> Make a realistic reel about a glass bottle left on a staircase, with real physics.

## Run the example yourself

Needs Node 22+, Python 3.10+, FFmpeg and a GPU with WebGL2.

```bash
cd skills/photoreal-physics-reel/template
npm install && npm run setup        # downloads about 110 MB of CC0 assets
pip install -r requirements.txt
npm run bake && npm run overlays && npm run sound
npm run render                      # about 4 minutes on an RTX 3050 laptop
python tools/mix_audio.py renders/raw.mp4 renders/final.mp4
```

The template has no voiceover. Add your own as `assets/audio/vo.wav`.

For the walking person:

```bash
cd skills/photoreal-physics-reel/template-human
npm install && npm run setup        # downloads about 160 MB
pip install -r requirements.txt
npm run textures && npm run bake && npm run sound
npm run render
```

## Limits

- People look good from full body to chest-up. A face filling the frame, talking and hand actions are untested. Two of the 115 available people have been tried.
- `hyperframes check` reports one lint error from unused code inside three.js. It does not affect the render.
- Built and tested on Windows with an NVIDIA GPU. Other systems should work but have not been tested.

## Credits

- Models, textures and sky: [Poly Haven](https://polyhaven.com) (CC0), downloaded at setup
- Rendering: [three.js](https://threejs.org) (MIT) and [HyperFrames](https://hyperframes.heygen.com)
- People and walks: [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) (MIT), downloaded at setup
- Physics: [Rapier](https://rapier.rs) (Apache 2.0)
- Font: [Mukta](https://github.com/google/fonts/tree/main/ofl/mukta) (SIL Open Font License), downloaded at setup

Code is released under the [MIT License](LICENSE).
