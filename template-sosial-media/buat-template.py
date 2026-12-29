#!/usr/bin/env python3
"""StillProblem social-share templates — globe style, IBM Plex Mono throughout.
Generates blank templates + filled examples in 3 formats x 3 calls to action.
Edit PROBLEMS / CTAS below and re-run to make new cards. No posting is done here.
"""
import math, os, textwrap
from PIL import Image, ImageDraw, ImageFont

BASE = os.path.dirname(os.path.abspath(__file__))
# IBM Plex Mono is the single typeface for the site and these cards.
BOLD = "/home/hatch/.fonts/IBMPlexMono-Bold.ttf"
SEMI = "/home/hatch/.fonts/IBMPlexMono-Bold.ttf"
REG  = "/home/hatch/.fonts/IBMPlexMono-Regular.ttf"
MED  = "/home/hatch/.fonts/IBMPlexMono-Regular.ttf"

BLACK=(5,6,8); CARD=(22,24,30); CARD2=(30,33,42); LINE=(58,62,74)
WHITE=(245,246,248); GREY=(168,173,186); YELLOW=(254,213,4); PALE=(255,238,150)
GREEN=(52,199,123); GREEN_BG=(16,52,36); AMBER=(245,176,65); AMBER_BG=(58,42,12)

FORMATS = {
    "persegi-1080x1080": (1080,1080),
    "vertikal-1080x1920": (1080,1920),
    "lebar-1200x675": (1200,675),
}

# One call to action per card. Keep it that way.
CTAS = {
    "vote":   ("I feel this too", "Tap the problem on the board and vote."),
    "submit": ("Submit yours", "It's my problem, then submit yours."),
    "globe":  ("See the globe", "Spin the atlas of everyday problems."),
}

PROBLEMS = [
    dict(country="Indonesia", place="Jakarta", category="Transport",
         title="Traffic jam every day — is there a faster way across town?",
         who="Commuters, motorcycle-taxi riders, delivery drivers",
         badge=("partial", "Partially solved: Transjakarta routes")),
    dict(country="Australia", place="88 councils", category="Waste",
         title="Which bin does this go in?",
         who="Households sorting kerbside bins, every bin night",
         badge=("partial", "Partially solved: BinCheck AU")),
    dict(country="Kenya", place="Dense neighbourhoods", category="Waste",
         title="Rubbish not collected, nobody to tell",
         who="Residents on uncollected streets",
         badge=("gap", "Open gap — nobody mapped yet")),
]

BLANK = dict(country="[COUNTRY]", place="[City / area]", category="[Category]",
             title="[One everyday problem, in one line]",
             who="[Who feels it, in plain words]",
             badge=("gap", "[Partially solved: name  /  Open gap]"))

def font(path, size): return ImageFont.truetype(path, size)

def wrap(draw, text, fnt, max_w):
    words, lines, cur = text.split(), [], ""
    for w in words:
        t = (cur + " " + w).strip()
        if draw.textlength(t, font=fnt) <= max_w or not cur: cur = t
        else: lines.append(cur); cur = w
    if cur: lines.append(cur)
    return lines

def fit(draw, text, path, start, max_w, max_lines):
    size = start
    while size > 24:
        f = font(path, size)
        lines = wrap(draw, text, f, max_w)
        if len(lines) <= max_lines: return f, lines
        size -= 4
    f = font(path, size); return f, wrap(draw, text, f, max_w)[:max_lines]

def mosaic(draw, W, H, cx, cy, R):
    """Faint sphere of small rounded cards, like the globe opening."""
    rows = 9
    for r in range(rows):
        v = (r + 0.5) / rows            # 0 top .. 1 bottom
        y = cy + (v - 0.5) * 2 * R
        half = R * math.sqrt(max(0.0, 1 - (2*v-1)**2))
        if half < R*0.18: continue
        cols = max(4, int(half / (R*0.20)))
        cw = (2*half) / cols
        ch = (2*R/rows) * 0.72
        off = (r % 2) * cw/2
        for c in range(cols+1):
            x = cx - half + c*cw + off - cw/2
            if x < cx-half-cw*0.4 or x+cw > cx+half+cw*0.4: continue
            edge = abs(x+cw/2-cx)/max(half,1)
            shade = int(26 - 14*edge)
            draw.rounded_rectangle([x+3, y-ch/2, x+cw-3, y+ch/2], radius=10,
                                   fill=(shade, shade+2, shade+8), outline=(44,48,60), width=1)
            if (r*7+c*3) % 5 == 0:
                d = 5
                col = GREEN if (r+c) % 3 else AMBER
                draw.ellipse([x+cw-18, y+ch/2-16, x+cw-18+d*2, y+ch/2-16+d*2], fill=col)

def pill(draw, x, y, text, fnt, fg, bg, outline=None, pad_x=26, pad_y=13):
    w = draw.textlength(text, font=fnt) + pad_x*2
    h = fnt.size + pad_y*2
    draw.rounded_rectangle([x, y, x+w, y+h], radius=h/2, fill=bg, outline=outline, width=2 if outline else 1)
    draw.text((x+pad_x, y+pad_y-2), text, font=fnt, fill=fg)
    return w, h

def render(fmt, size, prob, cta_key):
    W, H = size
    img = Image.new("RGB", (W,H), BLACK)
    d = ImageDraw.Draw(img, "RGBA")
    vertical = H > W; wide = W > H
    s = W/1080.0
    # globe mosaic backdrop
    if wide:   mosaic(d, W, H, W*0.86, H*0.42, H*0.62)
    elif vertical: mosaic(d, W, H, W*0.5, H*0.30, W*0.52)
    else:      mosaic(d, W, H, W*0.78, H*0.24, W*0.42)
    # soft dark veil for text legibility
    d.rectangle([0,0,W,H], fill=(0,0,0,70))

    m = int(64*s) if not wide else 56
    # header: logo pill
    lf = font(BOLD, int(34*s) if not wide else 29)
    logo_w = d.textlength("Still Problem", font=lf) + 52
    d.rounded_rectangle([m, m*0.8, m+logo_w, m*0.8+lf.size+30], radius=(lf.size+30)/2,
                        fill=(16,18,24,235), outline=LINE, width=2)
    d.text((m+26, m*0.8+13), "Still ", font=lf, fill=WHITE)
    d.text((m+26+d.textlength("Still ", font=lf), m*0.8+13), "Problem", font=lf, fill=YELLOW)

    # content block anchored lower-left (wide/square) or mid-lower (vertical)
    title_max_w = W - 2*m - (int(W*0.16) if wide else 0)
    tf, tlines = fit(d, prob["title"], BOLD, int(66*s) if not wide else 43, title_max_w, 5 if not wide else 4)
    wf = font(REG, int(29*s) if not wide else 21)
    wlines = wrap(d, prob["who"], wf, title_max_w)[:2]
    bf = font(SEMI, int(26*s) if not wide else 19)
    kind, badge = prob["badge"]
    badge_col, badge_bg = (YELLOW, (52,44,10)) if kind=="partial" else (AMBER, AMBER_BG)
    badge_text = "• " + badge
    cta_title, cta_sub = CTAS[cta_key]
    cf = font(BOLD, int(35*s) if not wide else 26)
    sf = font(REG, int(26*s) if not wide else 19)
    chip_f = font(SEMI, int(24*s) if not wide else 18)

    g = 0.5 if wide else 1.0
    block_h = (chip_f.size+26) + (chip_f.size+38) + 28*g + len(tlines)*(tf.size+8) + 18*g + len(wlines)*(wf.size+6) \
              + 26*g + (bf.size+26) + 30*g + (cf.size+34) + 12*g + (sf.size+6)
    footer_h = int(110*s) if not wide else 84
    y = H - footer_h - block_h
    if vertical: y = max(y, int(H*0.46))
    y = max(y, int(m*0.8) + lf.size + 52)  # never under the logo pill

    # country + category chips
    x = m; chip_rows = 1
    for label, fg, bg in [(prob["country"].upper(), BLACK, YELLOW),
                          (prob["place"], WHITE, (16,18,24,235)),
                          (prob["category"], GREY, (16,18,24,235))]:
        need = d.textlength(label, font=chip_f) + 52
        if x > m and x + need > W - m:
            x = m; y += chip_f.size + 38; chip_rows += 1
        w,_ = pill(d, x, y, label, chip_f, fg, bg, outline=LINE if bg!=YELLOW else None)
        x += w + 14
    y += chip_f.size + 26 + 28*g
    for ln in tlines:
        d.text((m, y), ln, font=tf, fill=WHITE); y += tf.size + 8
    y += 10*g
    for ln in wlines:
        d.text((m, y), ln, font=wf, fill=GREY); y += wf.size + 6
    y += 20*g
    while bf.size > 16 and d.textlength(badge_text, font=bf) + 52 > W - 2*m:
        bf = font(SEMI, bf.size - 2)
    pill(d, m, y, badge_text, bf, badge_col, badge_bg, outline=badge_col)
    y += bf.size + 26 + 30*g
    # CTA: one clear yellow pill
    pill(d, m, y, cta_title + "  →", cf, BLACK, YELLOW, pad_x=36, pad_y=17)
    y += cf.size + 34 + 12*g
    d.text((m, y), cta_sub, font=sf, fill=PALE)

    # footer
    fy = H - footer_h + int(18*s)
    d.line([m, fy-14, W-m, fy-14], fill=LINE, width=2)
    ff = font(BOLD, int(31*s) if not wide else 26)
    d.text((m, fy), "stillproblem.my.id", font=ff, fill=WHITE)
    # Submit cards already carry the tagline under the CTA; avoid printing it twice.
    tag = "" if cta_key == "submit" else "It's my problem, then submit yours."
    tg = font(REG, int(22*s) if not wide else 18)
    if not wide:
        d.text((m, fy+ff.size+8), tag, font=tg, fill=GREY)
    else:
        d.text((W-m-d.textlength(tag, font=tg), fy+4), tag, font=tg, fill=GREY)
    return img

def main():
    for fmt, size in FORMATS.items():
        # blank template (CTA slot shown as the vote variant; swap text in CTAS)
        render(fmt, size, BLANK, "vote").save(f"{BASE}/template-kosong/template-{fmt}.png")
        # filled examples: rotate problems so every format shows all three CTAs
        for i, cta in enumerate(CTAS):
            prob = PROBLEMS[i]
            name = f"contoh-{fmt}-{cta}-{prob['country'].lower()}.png"
            render(fmt, size, prob, cta).save(f"{BASE}/contoh/{name}")
            print(name)
    print("blank templates done")

if __name__ == "__main__":
    main()
