# Troubleshooting

| What you see | Cause and fix |
| --- | --- |
| `no header found` for the sky | A cut-off download. Delete `assets/tex/sky.hdr` and run setup again |
| Whole frame too dark | Raise `exposure`, then `bounce`; shaded shots need `ex` |
| Objects seem to float | `skyFill` too high, or the shadow radius `r` too large |
| Smash hidden in white | Dust opacity adds up across sprites; go down to about .05 |
| Ghost copies in the blur | Aperture too large for 32 samples: lower `ap` or raise `samples` |
| Subject out of frame | Aim at the body's own pose, not a fixed point |
| Leaves smear in slow motion | Drive wind time from simulation time |
| Things in the first frame differ between runs | Unseeded randomness, or a rate that depends on wall time |
| Out of GPU memory | Use 1k textures, a 2k sky and `-w 1` |
| Quick previews needed | Lower `samples` in `REEL({ ... })`, and restore 32 for the final |

`hyperframes check` reports one lint error, `requestanimationframe_in_composition`. It comes from code inside the three.js bundle that this template never calls, and the render continues. Any other error is yours to fix. Warnings about canvas edges and dense tracks are expected for a full-screen canvas.
