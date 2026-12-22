# Synthesises the full sound design + score for the example reel (no samples: everything generated here).
# Output: assets/audio/sfx.wav (48 kHz stereo), ducked under the voiceover.
import numpy as np, os, re
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.io import wavfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 48000
src = open(os.path.join(ROOT, "assets", "timing.js"), encoding="utf-8").read()
T = {k: float(v) for k, v in re.findall(r"(\w+):\s*([\d.]+)", src)}
END = T["END"]; N = int(SR * END)
rng = np.random.default_rng(202)
L = np.zeros(N); Rr = np.zeros(N)
t = np.arange(N) / SR

def tt(n): return np.arange(n) / SR
def bp(x, lo, hi, order=2): return sosfilt(butter(order, [lo, hi], btype="band", fs=SR, output="sos"), x)
def lp(x, f, order=2): return sosfilt(butter(order, f, btype="low", fs=SR, output="sos"), x)
def hp(x, f, order=2): return sosfilt(butter(order, f, btype="high", fs=SR, output="sos"), x)
def env(n, a, d): x = tt(n); return np.minimum(1, x / max(a, 1e-4)) * np.exp(-np.maximum(0, x - a) / d)
def noise(n): return rng.standard_normal(n)
def curve(points): ts, vs = zip(*points); return np.interp(t, ts, vs)
def place(sig, t0, gain=1.0, pan=0.0):
    i = int(t0 * SR)
    if i >= N or i < 0: return
    s = sig[: N - i] * gain; l = np.sqrt(0.5 * (1 - pan)); r = np.sqrt(0.5 * (1 + pan))
    L[i:i + len(s)] += s * l * 1.414; Rr[i:i + len(s)] += s * r * 1.414
def bus(sig, gl=1.0, gr=1.0): L[:] += sig * gl; Rr[:] += sig * gr

def whoosh(dur=0.8, lo=150, hi=3500):
    n = int(dur * SR); x = noise(n); out = np.zeros(n); blk = 1024
    for b in range(0, n, blk):
        fc = lo * (hi / lo) ** (b / n); out[b:b + blk] = bp(x[b:b + blk], max(40, fc * 0.6), min(SR / 2 - 100, fc * 1.6), 1)
    return out * np.sin(np.pi * np.clip(tt(n) / dur, 0, 1)) ** 1.6 * 0.9
def lowhit(f=55, dur=1.6):
    n = int(dur * SR); x = tt(n); fr = f * (1 + 1.5 * np.exp(-x * 25)); ph = 2 * np.pi * np.cumsum(fr) / SR
    return np.tanh(np.sin(ph) * env(n, 0.002, 0.45) * 1.6) * 0.8 + lp(noise(n), 900) * env(n, 0.001, 0.03) * 0.4
def tick(f=3200, d=0.006):
    n = int(0.05 * SR); x = tt(n); return (np.sin(2 * np.pi * f * x) * 0.5 + hp(noise(n), 2000) * 0.5) * env(n, 0.0005, d)
def beep(f=1000, dur=0.09):
    n = int(dur * SR); x = tt(n); e = np.clip(np.minimum(x / 0.004, (dur - x) / 0.01), 0, 1)
    return (np.sin(2 * np.pi * f * x) + 0.15 * np.sin(2 * np.pi * 2 * f * x)) * e * 0.5
def thump():
    n = int(0.5 * SR); x = tt(n)
    def one(d):
        e = env(n, 0.004, 0.07); k = int(d * SR); e = np.roll(e, k); e[:k] = 0; return np.sin(2 * np.pi * 52 * x) * e
    return lp(one(0) + 0.7 * one(0.17), 200) * 1.6
def horn(f1=415, f2=520, dur=0.6):
    n = int(dur * SR); x = tt(n); e = np.clip(np.minimum(x / 0.015, (dur - x) / 0.06), 0, 1)
    s = np.tanh(3 * np.sin(2 * np.pi * f1 * x)) + np.tanh(3 * np.sin(2 * np.pi * f2 * x + 1))
    return bp(s, 250, 3500) * e * 0.35
def knock(f=170):
    n = int(0.9 * SR); x = tt(n)
    body = np.sin(2 * np.pi * f * x) * env(n, 0.001, 0.09) + np.sin(2 * np.pi * f * 2.7 * x) * env(n, 0.001, 0.04) * 0.5
    return (body + bp(noise(n), 500, 3000) * env(n, 0.0005, 0.015) * 1.4) * 0.9
def bell(f, dur=5.0):
    n = int(dur * SR); x = tt(n); parts = [(1, 1.0), (2.0, 0.35), (3.01, 0.12), (4.2, 0.06)]
    return sum(a * np.sin(2 * np.pi * f * p * x) * np.exp(-x * (0.9 + p * 0.6)) for p, a in parts) * env(n, 0.004, 3.0) * 0.3
def shimmer(dur=1.2):
    n = int(dur * SR); x = tt(n); k = x / dur
    s = sum(np.sin(2 * np.pi * f * x) for f in (1318.5, 1760, 2637)) / 3
    return s * np.sin(np.pi * k) * 0.25 + hp(noise(n), 6000) * np.sin(np.pi * k) * 0.08

# ---------- ambience: quiet lane in the morning, birds, light air ----------
E = END
bus(lp(noise(N), 300) * 0.16 + bp(noise(N), 300, 1200) * 0.03, 1.0, 0.9)
hr = np.random.default_rng(41)
def chirp():
    n = int(hr.uniform(0.07, 0.14) * SR); x = tt(n); f0 = hr.uniform(2600, 4300); f = f0 * (1 + hr.uniform(-0.25, 0.3) * x / x[-1] + 0.03 * np.sin(2 * np.pi * 38 * x))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * x / x[-1]) ** 2 * 0.3
for tm in np.concatenate([np.arange(7.4, 12.7, 0.8), np.arange(24.0, 25.6, 0.7), np.arange(30.0, 47, 0.95)]):
    pn = hr.uniform(-0.8, 0.8)
    for k in range(hr.integers(2, 5)): place(chirp(), tm + hr.uniform(0, 0.2) + k * 0.13, 0.35, pn)
def crow():
    n = int(0.32 * SR); x = tt(n); return bp(np.tanh(4 * np.sin(2 * np.pi * np.cumsum(520 - 260 * x) / SR)) + noise(n) * 0.5, 700, 2600) * np.sin(np.pi * x / x[-1]) * 0.25
for tm in (10.4, 10.85, 36.2, 36.65): place(crow(), tm, 0.3, 0.6)

# ---------- air around the falling pot ----------
def air(points, lo, hi): return bp(noise(N), lo, hi) * (0.8 + 0.2 * np.sin(2 * np.pi * 9 * t)) * curve(points)
bus(air([(0, 0.55), (2.05, 0.5), (2.1, 0.3), (3.6, 1.2), (3.65, 0.45), (7.2, 1.1), (7.25, 0), (17.5, 0), (17.6, 0.5), (19.9, 1.2), (19.95, 0), (E, 0)], 180, 1400))
bus(air([(0, 0.2), (3.6, 0.5), (7.2, 0.5), (7.25, 0), (17.5, 0), (19.9, 0.6), (19.95, 0), (E, 0)], 1400, 5200), 0.8, 1.0)
place(lowhit(46, 1.8) * 0.9, 0.0); place(whoosh(0.5, 300, 5000), 12.72, 1.3)
for i, tm in enumerate(np.arange(3.8, 7.1, 0.55)): place(tick(2600 if i % 2 else 3200, 0.01), tm, 0.8)
for bt in np.arange(10.2, 12.9, 0.68): place(thump() * 0.75, bt)

# ---------- the smash: crack, clay ring, soil, shards raining in slow motion ----------
def clay(f, d=0.05):
    n = int(0.35 * SR); x = tt(n); return (sum(a * np.sin(2 * np.pi * f * m * x + m) * np.exp(-x / (d / m ** 0.6)) for m, a in ((1, 1), (1.62, 0.6), (2.41, 0.45), (3.7, 0.25))) + hp(noise(n), 2500) * np.exp(-x / 0.006) * 0.9) * 0.4
H = T["hit"]
place(lowhit(60, 1.4), H, 1.9); n = int(0.5 * SR); place(noise(n) * env(n, 0.0005, 0.028), H, 1.5); place(bp(noise(n), 900, 6000) * env(n, 0.001, 0.09), H, 1.0); place(knock(210), H + 0.004, 1.4)
for k in range(9): place(clay(hr.uniform(700, 2100), 0.06), H + k * 0.006 + hr.uniform(0, 0.01), 0.9, hr.uniform(-0.7, 0.7))
for k in range(46): place(clay(hr.uniform(900, 3400), 0.035), H + 0.15 + hr.beta(1.2, 2.2) * 2.6, hr.uniform(0.08, 0.35), hr.uniform(-0.8, 0.8))
n = int(1.8 * SR); place(bp(noise(n), 500, 3000) * (rng.random(n) > 0.985) * 5 * env(n, 0.02, 0.5), H + 0.1, 0.8)
place(lowhit(38, 2.2) * 0.6, T["debris"])

# ---------- four cricket balls ----------
place(whoosh(1.9, 120, 3800), T["bhit"] - 1.8, 1.5)
for d, g in ((0, 1.0), (0.09, 0.8), (0.17, 0.8), (0.27, 0.7)): place(knock(320 + 60 * d * 10), T["bhit"] + d, 1.2 * g, 0.2); place(lowhit(75, 0.5), T["bhit"] + d, 0.7 * g)

# ---------- the gust ----------
g1 = noise(N); gust = (bp(g1, 200, 700) + 0.5 * bp(g1, 700, 1800) * (0.6 + 0.4 * np.sin(2 * np.pi * 1.3 * t))) * curve([(0, 0), (25.4, 0), (26.8, 1.0), (28.2, 0.7), (29.7, 0.2), (29.9, 0), (E, 0)]); bus(gust, 0.8, 1.0)
lv = hp(noise(N), 3500) * (rng.random(N) > 0.6) * (0.5 + 0.5 * np.sin(2 * np.pi * 5.3 * t)) * curve([(0, 0), (25.6, 0), (26.8, 0.16), (28.2, 0.12), (28.8, 0), (E, 0)]); bus(lv)
n = int(0.6 * SR); place(bp(noise(n), 300, 1500) * np.sin(np.pi * tt(n) / 0.6) * (0.6 + 0.4 * np.sin(2 * np.pi * 31 * tt(n))), 27.35, 0.9); place(lowhit(50, 1.2), 28.1, 0.9)

# ---------- pots set down on the floor ----------
for tm in (33.12, 34.12, 35.12): place(knock(150), tm, 0.8); place(clay(620, 0.05), tm, 0.35)

# ---------- picture sync ----------
for i, k in enumerate(["below", "down", "speed", "balls", "still", "hal", "move", "safe", "street", "card"]): place(whoosh(0.7), T[k] - 0.38, gain=0.25, pan=(-0.4 if i % 2 else 0.4))

# ---------- score ----------
def pad(freqs, amp):
    x = np.zeros(N)
    for i, f in enumerate(freqs): x += np.sin(2 * np.pi * f * t + i) + 0.5 * np.sin(2 * np.pi * f * 1.003 * t + 2 * i)
    return x * amp
minor = pad([49, 98, 116.5, 146.8], 0.03) * curve([(0, 1.0), (7.2, 0.9), (7.4, 0.25), (10.2, 0.4), (12.9, 1.0), (13.1, 0.0), (15.2, 0.0), (16, 0.7), (23.9, 0.9), (24.1, 0.3), (28, 0.9), (29.7, 0.2), (30, 0), (E, 0)])
major = pad([49, 98, 123.5, 146.8, 196], 0.03) * curve([(0, 0), (29.8, 0), (31, 0.6), (38.7, 0.6), (40, 0.3), (42.1, 0.8), (48.4, 0.8), (E, 0)])
pulse = pad([98], 0.03) * (0.5 + 0.5 * np.cos(2 * np.pi * 1.8 * t)) ** 3 * curve([(0, 1), (7.2, 1), (7.25, 0), (17.5, 0), (17.6, 1), (21.8, 1), (21.9, 0), (E, 0)])
score = lp(minor + major + pulse, 1800); L += score; Rr += np.roll(score, 240)
for f, d in [(196.0, 0.0), (246.9, 0.2), (293.7, 0.4), (392.0, 0.6)]: place(bell(f, 3) * 0.7, 45.3 + d, pan=(d - 0.3)); place(bell(f, 2.5) * 0.4, 29.85 + d * 0.6, pan=(0.3 - d))

# ---------- reverb + duck under the voice ----------
ir_n = int(1.8 * SR); ir = noise(ir_n) * np.exp(-tt(ir_n) / 0.45); ir = lp(ir, 5000); ir /= np.abs(ir).sum() ** 0.5 * 6
L = L + fftconvolve(L, ir)[:N] * 0.7; Rr = Rr + fftconvolve(Rr, np.roll(ir, 113))[:N] * 0.7
sr_vo, vo = wavfile.read(os.path.join(ROOT, "assets", "audio", "vo.wav"))
vo = vo.astype(np.float64); vo = vo if vo.ndim == 1 else vo.mean(1)
vo = np.pad(vo, (0, max(0, N - len(vo))))[:N]
ev = np.sqrt(lp(vo ** 2, 6, 1).clip(0)); ev /= ev.max() + 1e-9
duck = 1 - 0.8 * np.clip(ev * 3, 0, 1); L *= duck; Rr *= duck
st = np.stack([L, Rr], 1); st /= np.abs(st).max() + 1e-9; st *= 0.55
st[-int(0.6 * SR):] *= np.linspace(1, 0, int(0.6 * SR))[:, None]
wavfile.write(os.path.join(ROOT, "assets", "audio", "sfx.wav"), SR, (st * 32767).astype(np.int16))
print("sfx.wav", st.shape[0] / SR, "s")
