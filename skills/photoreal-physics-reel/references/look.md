# Look: light, materials, atmosphere

## Light
- `sun` is the direction to the sun. Around 40 to 50° up and off to one side gives shape and long enough shadows. The HDRI is turned automatically so its own sun lines up, and its disc is clamped because the directional light replaces it.
- The sky is sampled as shadow-casting lights. The image light is only a fill (`skyFill` .5). If you raise it to 1, objects start to float again.
- `bounce` is warm light from the ground. Without it, the undersides of balconies go black.
- Set exposure once (`exposure` 1.8), then adjust single shots with `ex`: about 1.5 for shaded interiors.

## Materials
- Textures come as `diff` (colour), `nor` (OpenGL normal), `arm` (occlusion, roughness, metalness).
- Tint by multiplying: `M.painted_plaster_wall({ color: 0xf6d38c })`. A pale plaster tinted cream beats a saturated yellow scan.
- `wbox(w, h, d, x, y, z, material, tile)` maps the texture in metres, so `tile` is how wide one repeat is in the real world (pavers 1.7, plaster 2.4 to 2.6, floor tiles 1.2).
- For your own small props use physical values: gold wire roughness .28 metal 1; painted wood .42 to .55; paper .93; rubber .8.
- A canvas texture is enough for newspapers, cloth and ball seams.

## Set building
- Real sizes: floor to floor 2.8 m, door 2.1 m, parapet 0.92 m plus coping, slab 0.14 m.
- Break up repetition: pipes, AC units, washing, meter boxes, stained panels, fallen leaves.
- **Look at what the sky photo shows.** A foreign street or a vintage car behind an Indian balcony ruins it. Build plain facing blocks to hide it; blur and haze do the rest.
- `flush()` merges static boxes by material. It matters: the set is drawn about 100 times per frame.

## Atmosphere
- Fog density around .009. Dust motes: a few, faint. Too many read as snow.
- Impact dust: 64 soft sprites at about 5% opacity each. They add up; 20% became a white wall.
- Steam: three tall noise sprites. Wind: `windy(material, { value })`, with the value set per shot.
- In slow motion, drive leaf movement from simulation time, or the leaves flap at full speed.
