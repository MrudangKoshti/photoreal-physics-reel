# Story and shots

## Choose a topic objects can tell
Good: falling, breaking, spilling, rolling, colliding, being left behind. Poor: anything that depends on talking faces or busy hands. A person walking or standing works (`humans.md`). You can also suggest people through what they leave: tea still steaming, spectacles on a newspaper, a walking stick.

## Shape that works (45 to 50 s)
| Beat | Time | Job |
| --- | --- | --- |
| Hook | 0 to 3 s | The event is already under way. Frame 0 is also the thumbnail: big subject, no logo, never black |
| Stakes | 3 to 13 s | Show what is underneath, then who was just there |
| Impact | 13 to 15 s | **No voice.** Leave about 2 s of silence for the picture and the sound |
| Shock fact | 15 to 24 s | One number, then something familiar it equals |
| Cause | 24 to 30 s | How ordinary it was |
| Fix | 30 to 39 s | One action, shown |
| Turn to viewer | 39 to 49 s | A question about their own home, then who to send it to |

Cut every 1.5 to 4 s, on a word. Put each cut time in `assets/timing.js` and use it everywhere.

## Check the claims
- Fall time `t = sqrt(2h/g)`, speed `v = sqrt(2gh)`. 12 m gives 1.56 s and 55 km/h.
- Energy `0.5 m v²`. A 4 kg pot at 55 km/h is about 470 J; a 160 g cricket ball at 140 km/h about 121 J, so roughly four balls.
- Check mass against volume too. The example pot was scaled down until 4 kg was honest.

## Writing a shot
```js
{ t0: T.smashin,                                  // cut time
  sim: (t) => t < .2 ? tHit - (.2 - t) : tHit + (t - .2) * .085,   // real time, then 12x slow motion
  cam: (t, s) => ({ p: V(1.0, .42, 4.35),         // camera position
                    l: V(0, .6, 2.35),            // look-at
                    fov: 32, ap: .006, f: 2.25,   // vertical field of view, aperture radius (m), focus distance
                    c: V(0, .5, 2.4), r: 3 }),    // shadow area: centre and radius
  ex: 1.2, amp: .7 }                              // exposure and wind for this shot
```
- Keep `r` tight around the subject: it sets shadow sharpness.
- Vertical framing is narrow: at 9:16 a 24° vertical field is only about 14° wide.
- `ap` of .003 to .006 for general shots, .010 to .014 for portraits of an object. Above that, 32 samples show ghost copies.
- To follow a falling object, read its pose at `s` and offset the camera from it.
- Move slowly (0.05 to 0.2 m/s). The engine already adds small handheld drift.
