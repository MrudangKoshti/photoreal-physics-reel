# Generates compositions/captions.html and compositions/labels.html from the cue lists below.
# Caption markup: [word] = white key box, {word} = red key box.
import re, html, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
END = 49.2

CAPS = [
    (0.0, "[रुकिए!]"),
    (0.98, "ऊपर देखिए…"),
    (2.12, "ये गमला {गिर चुका} है"),
    (3.77, "और नीचे पहुँचने में"),
    (4.80, "इसे लगेंगे…"),
    (5.77, "सिर्फ़ {डेढ़ सेकंड}"),
    (7.34, "नीचे एक [कुर्सी] है"),
    (8.62, "[चाय] अभी गरम है"),
    (10.12, "दस सेकंड पहले तक…"),
    (11.70, "यहाँ [दादाजी] बैठे थे"),
    (13.0, ""),
    (15.38, "[चार किलो] का गमला"),
    (16.74, "[चौथी मंज़िल] से"),
    (17.95, "{55 की रफ़्तार} से गिरता है"),
    (19.92, "यानी तेज़ गेंदबाज़ की"),
    (21.24, "[चार गेंदें]…"),
    (22.20, "एक साथ, {सिर पर}"),
    (23.92, "और धक्का किसी ने [नहीं] दिया"),
    (25.67, "बस, थोड़ी सी [हवा] चली…"),
    (27.78, "गमला {मुंडेर} पर रखा था"),
    (29.82, "हल?"),
    (30.45, "सिर्फ़ [दो मिनट] का"),
    (32.03, "गमला मुंडेर से [उतारिए]"),
    (33.60, "और अंदर, [फ़र्श] पर रखिए"),
    (35.67, "आज घर जाकर"),
    (36.72, "अपनी [बालकनी] ज़रूर देखिए"),
    (38.75, "कहीं [आपका] गमला…"),
    (40.07, "किसी के {सिर के ऊपर} तो नहीं?"),
    (42.08, "ये वीडियो [उसे] भेजिए"),
    (43.57, "जिसकी [मुंडेर] पर गमले हैं"),
]
CAP_LAST_END = 45.5

FONT_FACE = """
    @font-face { font-family: 'Mukta'; src: url('assets/fonts/Mukta-ExtraBold.ttf') format('truetype'); font-weight: 800; }
    @font-face { font-family: 'Mukta'; src: url('assets/fonts/Mukta-Bold.ttf') format('truetype'); font-weight: 700; }
    @font-face { font-family: 'Mukta'; src: url('assets/fonts/Mukta-Regular.ttf') format('truetype'); font-weight: 400; }"""


def tokens(text):
    """split caption into (word, kind) where kind in '', 'key', 'red'; bracket groups stay one token"""
    out = []
    for m in re.finditer(r"\[([^\]]+)\]|\{([^}]+)\}|(\S+)", text):
        if m.group(1): out.append((m.group(1), "key"))
        elif m.group(2): out.append((m.group(2), "red"))
        else: out.append((m.group(3), ""))
    return out


def build_captions():
    rows, tw = [], []
    for i, (st, text) in enumerate(CAPS):
        en = CAPS[i + 1][0] if i + 1 < len(CAPS) else CAP_LAST_END
        dur = round(en - st - 0.03, 3)
        if not text: continue
        toks = tokens(text)
        spans = []
        total_chars = sum(len(w) for w, _ in toks)
        reveal = min(dur * 0.62, 0.26 * len(toks) + 0.2)
        acc = 0
        for j, (w, kind) in enumerate(toks):
            wid = f"c{i}w{j}"
            cls = "w" + (" key" if kind == "key" else " red" if kind == "red" else "")
            spans.append(f'<span id="{wid}" class="{cls}">{html.escape(w)}</span>')
            t = st + 0.02 + reveal * (acc / max(1, total_chars))
            acc += len(w)
            tw.append(f'tl.fromTo("#{wid}", {{opacity: 0, y: 26, filter: "blur(8px)"}}, {{opacity: 1, y: 0, filter: "blur(0px)", duration: 0.22, ease: "power3.out"}}, {t:.3f});')
            if kind:
                bg = "#f1f1ee" if kind == "key" else "#ff3b2f"
                fg = "#0a0a0b" if kind == "key" else "#ffffff"
                tw.append(f'tl.fromTo("#{wid}", {{scale: 0.78, backgroundColor: "rgba(0,0,0,0)", color: "#ffffff"}}, {{scale: 1, backgroundColor: "{bg}", color: "{fg}", duration: 0.28, ease: "back.out(2.4)"}}, {t + 0.08:.3f});')
        # gentle exit
        tw.append(f'tl.to("#cap{i}-in", {{opacity: 0, y: -14, duration: 0.14, ease: "power2.in"}}, {st + dur - 0.15:.3f});')
        rows.append(f'    <div id="cap{i}" class="clip cap" data-start="{st}" data-duration="{dur}" data-track-index="0"><div id="cap{i}-in" class="cap-in">{" ".join(spans)}</div></div>')
    doc = f"""<template>
  <style>{FONT_FACE}
    #root {{ position: absolute; inset: 0; pointer-events: none; }}
    .cap {{ position: absolute; left: 110px; width: 860px; top: 330px; height: 230px; display: flex; align-items: center; justify-content: center; }}
    .cap-in {{ text-align: center; font-family: 'Mukta', sans-serif; font-weight: 800; font-size: 82px; line-height: 1.28; color: #ffffff; text-shadow: 0 4px 26px rgba(0,0,0,0.9); }}
    .w {{ display: inline-block; margin: 0 4px; }}
    .key, .red {{ padding: 0 18px 2px; border-radius: 16px; text-shadow: none; }}
  </style>
  <div id="root" data-composition-id="captions" data-width="1080" data-height="1920">
{chr(10).join(rows)}
  </div>
  <script>
  const tl = gsap.timeline({{ paused: true }});
  {chr(10) + '  '.join(x + chr(10) for x in tw)}
  tl.to({{}}, {{ duration: 0.01 }}, {END - 0.01});
  window.__timelines = window.__timelines || {{}};
  window.__timelines["captions"] = tl;
  </script>
</template>
"""
    open(os.path.join(ROOT, "compositions", "captions.html"), "w", encoding="utf-8").write(doc)


# ---------- data labels (HUD cards) ----------
# (id, start, end, big, small, style)  style: 'card' bottom-left data card, 'big' centred stat, 'tag' small pill
LABELS = [
    ("lb-time", 5.75, 7.2, "1.5 सेकंड", "ज़मीन तक", "big", 1.0),
    ("lb-kg", 15.4, 17.5, "4 किलो", "चौथी मंज़िल से · 12 मीटर", "card", 1.0),
    ("lb-kmh", 17.9, 19.9, "55 km/h", "ज़मीन पर पहुँचते समय", "big", 1.2),
    ("lb-ball", 21.3, 23.85, "= 4 गेंदें", "140 km/h वाली, एक साथ", "card", 1.0),
    ("lb-fix", 32.2, 35.55, "मुंडेर → फ़र्श", "सिर्फ़ 2 मिनट का काम", "card", 1.0),
]

CHECKS = []
CHECK_GROUPS = []


def build_labels():
    rows, tw = [], []
    for (lid, st, en, big, small, style, cdur) in LABELS:
        dur = round(en - st, 3)
        if style == "card":
            inner = f'<div class="card"><div class="bar"></div><div><div class="cbig">{html.escape(big)}</div><div class="csmall">{html.escape(small)}</div></div></div>'
            tw.append(f'tl.fromTo("#{lid} .card", {{opacity: 0, x: -40}}, {{opacity: 1, x: 0, duration: 0.45, ease: "power3.out"}}, {st + 0.05:.3f});')
            tw.append(f'tl.fromTo("#{lid} .bar", {{scaleY: 0}}, {{scaleY: 1, duration: 0.5, ease: "power3.out"}}, {st + 0.1:.3f});')
            tw.append(f'tl.to("#{lid} .card", {{opacity: 0, x: -20, duration: 0.2, ease: "power2.in"}}, {en - 0.22:.3f});')
        elif style == "big":
            inner = f'<div class="stat"><div class="sbig" id="{lid}-n">{html.escape(big)}</div><div class="ssmall">{html.escape(small)}</div></div>'
            tw.append(f'tl.fromTo("#{lid} .stat", {{opacity: 0, y: 40, scale: 0.94}}, {{opacity: 1, y: 0, scale: 1, duration: 0.5, ease: "power3.out"}}, {st + 0.05:.3f});')
            tw.append(f'tl.to("#{lid} .stat", {{opacity: 0, y: -16, duration: 0.2, ease: "power2.in"}}, {en - 0.22:.3f});')
            m = re.match(r"^([^\d]*)([\d,]+)( km/h)$", big)
            if m:
                pre, numtxt, suf = m.group(1), m.group(2), m.group(3)
                target = int(numtxt.replace(",", ""))
                tw.append(f'(function(){{ const o = {{v: 0}}; const el = document.getElementById("{lid}-n"); tl.fromTo(o, {{v: 0}}, {{v: {target}, immediateRender: false, duration: {cdur}, ease: "{"none" if cdur > 1.5 else "power2.out"}", onUpdate: () => {{ el.textContent = "{pre}" + Math.round(o.v).toLocaleString("en-IN") + "{suf}"; }} }}, {st + 0.05:.3f}); }})();')
        rows.append(f'    <div id="{lid}" class="clip lab lab-{style}" data-start="{st}" data-duration="{dur}" data-track-index="0">{inner}</div>')
    # do / don't checklists
    for (gid, st, en, ids) in CHECK_GROUPS:
        frows = []
        for (cid, cst, text, ok) in CHECKS:
            if cid not in ids: continue
            frows.append(f'<div class="frow {"ok" if ok else "bad"}" id="{cid}"><span class="fx">{"✓" if ok else "✕"}</span><span class="fname">{html.escape(text)}</span></div>')
            tw.append(f'tl.fromTo("#{cid}", {{opacity: 0, x: -50}}, {{opacity: 1, x: 0, duration: 0.4, ease: "power3.out"}}, {cst:.3f});')
            tw.append(f'tl.fromTo("#{cid} .fx", {{scale: 2.2, opacity: 0}}, {{scale: 1, opacity: 1, duration: 0.3, ease: "back.out(3)"}}, {cst + 0.12:.3f});')
        rows.append(f'    <div id="{gid}" class="clip lab lab-fails" data-start="{st}" data-duration="{en - st:.2f}" data-track-index="1"><div class="fails" id="{gid}-in">{"".join(frows)}</div></div>')
        tw.append(f'tl.to("#{gid}-in", {{opacity: 0, duration: 0.2}}, {en - 0.22:.3f});')
    # end card
    rows.append('    <div id="lb-end" class="clip lab lab-end" data-start="45.3" data-duration="3.9" data-track-index="1"><div class="endc"><div class="etag">आज ही देखिए</div><div class="etitle">गमला अंदर<br>रखिए</div><div class="esub">मुंडेर पर नहीं, फ़र्श पर</div><div class="efollow">फ़ॉलो करें · सिविक सेंस</div></div></div>')
    tw.append('tl.fromTo("#lb-end .etag", {opacity: 0, y: 20}, {opacity: 1, y: 0, duration: 0.4, ease: "power3.out"}, 45.32);')
    tw.append('tl.fromTo("#lb-end .etitle", {opacity: 0, scale: 1.1, filter: "blur(12px)"}, {opacity: 1, scale: 1, filter: "blur(0px)", duration: 0.55, ease: "power3.out"}, 45.38);')
    tw.append('tl.fromTo("#lb-end .esub", {opacity: 0, y: 20}, {opacity: 1, y: 0, duration: 0.4, ease: "power3.out"}, 45.7);')
    tw.append('tl.fromTo("#lb-end .efollow", {opacity: 0, scale: 0.8}, {opacity: 1, scale: 1, duration: 0.45, ease: "back.out(2.2)"}, 45.95);')
    doc = f"""<template>
  <style>{FONT_FACE}
    #root {{ position: absolute; inset: 0; pointer-events: none; font-family: 'Mukta', sans-serif; color: #fff; }}
    .lab {{ position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; }}
    .card {{ position: absolute; left: 120px; top: 1040px; display: flex; gap: 22px; align-items: stretch; background: rgba(8,9,11,0.62); border-radius: 20px; padding: 22px 34px 20px 26px; }}
    .bar {{ width: 6px; background: #ff3b2f; border-radius: 3px; transform-origin: 50% 0%; }}
    .cbig {{ font-weight: 800; font-size: 72px; line-height: 1.0; letter-spacing: 0.01em; }}
    .csmall {{ font-weight: 400; font-size: 32px; line-height: 1.3; color: #e4e6ea; margin-top: 10px; max-width: 700px; }}
    .stat {{ position: absolute; left: 120px; width: 840px; top: 965px; text-align: center; }}
    .sbig {{ font-weight: 800; font-size: 168px; line-height: 1.0; letter-spacing: -0.01em; text-shadow: 0 6px 40px rgba(0,0,0,0.85); font-variant-numeric: tabular-nums; }}
    .ssmall {{ font-weight: 700; font-size: 36px; color: #ffffff; margin-top: 12px; text-shadow: 0 2px 14px rgba(0,0,0,0.9); }}
    .fails {{ position: absolute; left: 120px; top: 610px; width: 840px; display: flex; flex-direction: column; gap: 16px; }}
    .frow {{ display: flex; align-items: center; gap: 22px; background: rgba(10,10,12,0.66); border-radius: 18px; padding: 14px 26px; }}
    .frow.bad {{ border: 1px solid rgba(255,59,47,0.5); }} .frow.ok {{ border: 1px solid rgba(60,220,120,0.5); }}
    .frow.ok .fx {{ background: #15803d; }}
    .fx {{ display: inline-block; width: 58px; height: 58px; border-radius: 12px; background: #ff3b2f; color: #fff; font-weight: 800; font-size: 40px; line-height: 58px; text-align: center; }}
    .fname {{ font-weight: 800; font-size: 46px; flex: 1; }}
    .fstate {{ font-weight: 700; font-size: 34px; color: #ff6b5f; }}
    .endc {{ position: absolute; left: 90px; width: 900px; top: 600px; text-align: center; }}
    .etag {{ display: inline-block; font-weight: 700; font-size: 40px; color: #ffffff; background: rgba(200,30,20,0.55); border: 1px solid rgba(255,59,47,0.6); border-radius: 40px; padding: 4px 30px; }}
    .efollow {{ display: inline-block; margin-top: 40px; font-weight: 800; font-size: 40px; color: #0a0a0b; background: #f1f1ee; border-radius: 40px; padding: 8px 36px; }}
    .etitle {{ font-weight: 800; font-size: 118px; line-height: 1.15; margin-top: 18px; text-shadow: 0 6px 40px rgba(0,0,0,0.85); }}
    .esub {{ font-weight: 800; font-size: 44px; color: #ffffff; margin-top: 10px; text-shadow: 0 2px 14px rgba(0,0,0,0.9); }}
  </style>
  <div id="root" data-composition-id="labels" data-width="1080" data-height="1920">
{chr(10).join(rows)}
  </div>
  <script>
  const tl = gsap.timeline({{ paused: true }});
  {chr(10) + '  '.join(x + chr(10) for x in tw)}
  tl.to({{}}, {{ duration: 0.01 }}, {END - 0.01});
  window.__timelines = window.__timelines || {{}};
  window.__timelines["labels"] = tl;
  </script>
</template>
"""
    open(os.path.join(ROOT, "compositions", "labels.html"), "w", encoding="utf-8").write(doc)


build_captions()
build_labels()
print("ok")
