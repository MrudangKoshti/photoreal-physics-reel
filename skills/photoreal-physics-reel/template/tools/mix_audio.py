# Voice-first final mix. Usage: python tools/mix_audio.py <video_in.mp4> <out.mp4>
# Reads assets/audio/vo.wav and assets/audio/sfx.wav, sets the voice to -16 LUFS and the
# sound bed GAP LU below it, ducks the bed hard under speech (sidechain), then muxes with the
# render's picture and normalises the result to -14 LUFS for Instagram.
import os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GAP = 16.0           # sound effects/music sit this many LU under the voice
VO = os.path.join(ROOT, "assets", "audio", "vo.wav"); SFX = os.path.join(ROOT, "assets", "audio", "sfx.wav")

def lufs(path):
    r = subprocess.run(["ffmpeg", "-v", "info", "-i", path, "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True, errors="replace")
    return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", r.stderr)[-1])

vin, out = sys.argv[1], sys.argv[2]
lv = lufs(VO); silent = lv < -60           # the setup placeholder: mix the sound bed on its own
gv = 0.0 if silent else -16.0 - lv; gs = (-16.0 - (0 if silent else GAP)) - lufs(SFX)
flt = (f"[1:a]aresample=48000,aformat=channel_layouts=stereo,volume={gv:.2f}dB,apad,asplit=2[vo][key];"
       f"[2:a]aresample=48000,volume={gs:.2f}dB[bed];"
       f"[bed][key]sidechaincompress=threshold=0.02:ratio=6:attack=15:release=350:makeup=1[duck];"
       f"[vo][duck]amix=inputs=2:normalize=0:duration=shortest,loudnorm=I=-14:TP=-1.5:LRA=11[a]")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", vin, "-i", VO, "-i", SFX, "-filter_complex", flt, "-map", "0:v", "-map", "[a]",
                "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-shortest", "-movflags", "+faststart", out], check=True)
print(f"mixed: voice {gv:+.1f} dB, bed {gs:+.1f} dB (bed {GAP} LU under voice) -> {out}")
