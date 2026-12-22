# Rocketbox TGA maps -> assets/tex/h_*.jpg. Also paints out printed brand marks and calms loud cloth colours.
import glob, json, sys
from PIL import Image, ImageFilter
import numpy as np
name = sys.argv[1] if len(sys.argv) > 1 else json.load(open("cast.json"))["avatar"]
# avatar: (y0, y1, x0, x1, cloth colour under the mark) in the 2048 px body map. Look at the map of each new avatar and add its marks.
MARKS = {"Male_Adult_17": [(1015, 1062, 1068, 1150, (17, 18, 20))]}
MUTE_BLUE = {"Male_Adult_17"}
one = lambda k: glob.glob(f"src/{name}/*_{k}.tga")[0]
for p in ("body", "head"):
    a = np.asarray(Image.open(one(p + "_color")).convert("RGB")).astype(float).copy()
    if p == "body":
        for y0, y1, x0, x1, col in MARKS.get(name, []):
            r = a[y0:y1, x0:x1]; hi = r.max(-1); m = (hi > 38) & (hi - r.min(-1) < 45)
            M = np.asarray(Image.fromarray((m * 255).astype("uint8")).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(1)))[..., None] / 255.0
            a[y0:y1, x0:x1] = r * (1 - M) + (np.array(col, float) + np.random.default_rng(1).normal(0, 2.2, r.shape[:2])[..., None]) * M
        if name in MUTE_BLUE:
            w = np.clip((a[..., 2] - 1.5 * a[..., :2].max(-1) - 15) / 40, 0, 1)[..., None]; L = (a @ [.3, .59, .11])[..., None]
            a = a * (1 - w) + w * ((a * .62 + L * .38) * .82)
    Image.fromarray(np.clip(a, 0, 255).astype("uint8")).save(f"assets/tex/h_{p}_diff.jpg", quality=95)
    Image.open(one(p + "_normal")).convert("RGB").save(f"assets/tex/h_{p}_nor.jpg", quality=95)
    s = np.asarray(Image.open(one(p + "_specular")).convert("L")).astype(float)
    Image.fromarray(np.clip(s * 5, 0, 255).astype("uint8")).save(f"assets/tex/h_{p}_spec.jpg", quality=92)
for f in glob.glob(f"src/{name}/*_opacity_color.tga"):
    Image.open(f).convert("RGBA").save("assets/tex/h_opacity.png")
print("textures ready:", name)
