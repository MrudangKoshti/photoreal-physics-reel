# Physics

`tools/bake.mjs` runs [Rapier](https://rapier.rs) at 480 Hz and records 120 poses a second into `assets/sim.bin`, with an index in `assets/sim.js`: `bodies[name] = [firstFrame, frameCount, floatOffset]`, seven floats per pose. In the scene, `pose(name, simTime, position, quaternion)` interpolates.

## Recipe for a fall and smash
1. **Dry run** without the target, to find where the object lands. Then place the target there. Aim slightly off centre so the target gets shoved.
2. **Let props settle** for two simulated seconds before recording.
3. **Cause the event physically.** The example applies a gust of about 5 N above the pot's centre of mass until it starts to tip, then lets go.
4. **Detect contact before it happens** with `world.castShape` along the velocity. Remove the whole object in that step.
5. **Spawn the pieces** at the same pose, each with the parent's velocity, the spin term `ω × r`, a small outward push (1 to 2 m/s) and some random spin.
6. Print the impact speed and compare it with the script.

## Fracture (`assets/pot.js`)
Pieces are Voronoi cells in the unrolled wall (angle, height), mapped onto an outer and an inner surface, then joined by a broken edge. This gives real thickness and lets the scanned texture carry across the pieces.
- Bend all cell edges with one shared function of position. Neighbours bend together, so edges are ragged but still fit.
- Show the scanned model while it is whole and swap to pieces at contact. The impact hides the swap.
- About 35 pieces, 22 soil clods and 170 grains is plenty.

For another object of revolution, change the `PO` and `PI_` profiles (height, radius, texture v), measured from the model. For other shapes, pre-cut the mesh another way and return the same `{ P, N, U, I, c }` pieces.

## Settings that matter
| Problem | Setting |
| --- | --- |
| Fast bodies pass through things | `setCcdEnabled(true)` |
| Round lumps roll away for ever | `setAngularDamping(5 to 7)` |
| Props sink into a scanned chair | Check the real seat height in the vertices, then build convex hulls from vertex groups |
| Things burst apart at spawn | Pieces overlap; shrink colliders to about 90% |

## Slow motion
The `sim` function of each shot maps film time to physics time. Start at real speed for the last 0.2 s before contact, drop to about 0.08x, then speed up again to leave the shot.
