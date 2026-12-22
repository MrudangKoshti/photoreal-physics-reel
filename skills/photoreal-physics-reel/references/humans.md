# People: real body shape, real walking, moving clothes

`template-human/` is a complete 9-second film of a man walking down a lane. Start from it when the story needs a person.

```bash
cp -r <this skill>/template-human my-person && cd my-person
npm install && npm run setup          # about 160 MB: CC0 set + one person from Microsoft Rocketbox (MIT)
pip install -r requirements.txt
npm run textures && npm run bake && npm run sound
npm run snapshot -- --at 1,3.4,5.8,8 -o snaps
npm run render
```

## Choosing the person
[Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) has 115 rigged people (adults, children, professions) plus captured walks, runs and idles. All share one skeleton, so any walk fits any adult. Look at each avatar's preview PNG in the repository first, then edit `cast.json`:

```json
{ "avatar": "Male_Adult_08", "group": "Adults", "walk": "m_walk_neutral_01", "seconds": 9.4 }
```

Groups are `Adults`, `Children`, `Professions`. Walk names come from `Assets/Animations/all_animations_max_motextr_xy`, without `.max.fbx`. Run setup, textures and bake again after a change. Tested with `Male_Adult_17` and `Male_Adult_08`; check others frame by frame.

- Choose someone who fits the place in the story.
- Do not give the wrongdoer's role to someone dressed to show a religion or community.
- Open the body texture and look for brand marks. Add them to `MARKS` in `tools/human_textures.py`.

## What makes the person believable
1. **Round the outline.** One level of Phong tessellation keeps every original point and removes the low-poly edges.
2. **Use captured motion with its real travel.** Never slide a looped walk along by hand. The bake prints the walking speed (use it for the camera), the height of the soles and how fast a planted sole moves. Good values: soles within about 1 cm, median slide 10 cm/s or less.
3. **Let the clothes lag.** Each cloth point is pulled to its place on the body, keeps its own inertia, cannot stretch and cannot enter the body. The hem and trouser ends are free; the collar and waist are not. Movement up to about 3 cm is enough.
4. **Fix the eyes.** Models stare. Lower the upper lids about 2.5 mm, halve the brightness of the whites, make the eyeball wet (roughness .07), and blink every two seconds or so.
5. **Skin is not plastic.** Red light wraps a little past the shadow edge, roughness is .4 to .6, saturation comes down 20%. Cloth and caps are matte (.8 to .9).
6. **Turn the head.** One slow glance to the side makes the person look aware.
7. **Time the footsteps from the heels.** Toe contacts give false hits. `tools/steps.py` reads them from the bake.

## Shots that work
- Feet and hem at ground level, full body tracking back, chest-up, and from behind: all good.
- Leave room above the head for captions.
- **Weak or untested:** the face filling the frame, talking, gripping or throwing things, running, sitting. Test one still before writing a story that depends on them.

## Changing the action
`setPose(t)` in `tools/human.mjs` is where the captured pose is applied. Add rotations to named bones there (`Bip01_R_UpperArm`, `Bip01_R_Forearm`, `Bip01_Head`), as the glance and the blink do. Then bake again, so the clothes react to the new movement.
