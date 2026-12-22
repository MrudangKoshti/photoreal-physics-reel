# Voice, captions and sound

## Voice
- Put any recording or text-to-speech file at `assets/audio/vo.wav` (48 kHz mono). The template ships none: setup writes silence so everything runs.
- Get word timings from the provider or a transcriber. If you speed the voice up, map them: `film = raw / tempo + delay`.
- To open a silent gap for the impact, split the voice there and pad it:
  ```bash
  ffmpeg -i raw.mp3 -filter_complex "[0]asplit[a][b];[a]atrim=0:14.62,atempo=1.12,adelay=150:all=1,apad=pad_dur=1.9[x];[b]atrim=14.62,asetpts=PTS-STARTPTS,atempo=1.12[y];[x][y]concat=n=2:v=0:a=1" -ar 48000 -ac 1 assets/audio/vo.wav
  ```
- Set `data-duration` of the `vo` element in `index.html` to the real length.

## Captions and cards (`tools/build_overlays.py`)
- `CAPS` is a list of `(start, text)`: `[word]` gets a white box, `{word}` a red one. An empty text ends the previous caption, which you want before the impact.
- Break long lines so no single word is left on the second line.
- Keep text inside x 120 to 888 and y 288 to 1248 on 1080x1920; apps cover the rest.
- The closing card needs about 0.25 s per word on screen.
- The bundled font (Mukta) covers Devanagari and Latin. For other scripts, change the font files.

## Sound (`tools/sound.py`)
Everything is synthesised with numpy, so there is nothing to license: falling air, clay cracks, shards, ball hits, a gust, birds, a low pad.
- An impact is layers: low hit, 30 ms noise crack, body knock, then a scatter of small clay rings over 2 to 3 s.
- Drop the music to nothing for the impact.
- `tools/mix_audio.py` puts the voice at -16 LUFS, the bed 16 LU below it and ducked, then normalises to about -14 LUFS.
