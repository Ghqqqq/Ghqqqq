"""Draws the pasture of the profile: the herd walks from the terminal to the phone, and Robin supervises.

    python3 .github/pasture/draw.py [checkout of Ghqqqq/herdr-link]     writes pasture-dark.svg and pasture-light.svg

The place and the animals are Herdr Link's (docs/assets/src/pasture.py). Everything moves in whole pixels.
"""
import base64
import os
import sys

sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__))
LINK = sys.argv[1] if len(sys.argv) > 1 else os.path.expanduser("~/Documents/herdr-link")
sys.path.insert(0, os.path.join(LINK, "docs/assets/src"))
from pasture import PIXEL as P, SCENE, Pasture

W, H = 200, 46
OUT, DOOR = 38, 172                         # where they come out of the terminal, and where they are inside the phone
TURN, WALK = 24, 18                         # seconds: one round, and how much of it is walking
RAILS = dict(agy=27, codex=33, claude=39)
ORDER = ("claude", "codex", "agy")
VOICE = dict(dark=dict(claude="o", codex="c", agy="p"), light=dict(claude="o", codex="f", agy="p"))
ROBIN = (
    "......DD....",
    ".......D....",
    "....CCCCC...",
    "..HCCCyCCDD.",
    "..CCCyyyCCD.",
    ".HCCCyCyCCDD",
    ".CCkCCCCCkCD",
    ".CCkCvvvCkCD",
    ".HAAWWvWWAAH",
    ".AIWWWWWWWIA",
)
FEATHERS = dict(D="1579d2", C="1c99e6", H="65d9fc", A="97efff", I="c5f5ff", W="eafbff", y="ffc244", k="0c1731", v="485a84")


def shapes(rows, ink, x=0, y=0):
    """Joined runs, one path for each ink."""
    found = {}
    for j, row in enumerate(rows):
        i = 0
        while i < len(row):
            end = i
            while end < len(row) and row[end] == row[i]:
                end += 1
            if row[i] != ".":
                found[row[i]] = found.get(row[i], "")+f"M{(x+i)*P} {(y+j)*P}h{(end-i)*P}v{P}h-{(end-i)*P}z"
            i = end
    return "".join(f'<path fill="#{ink[k].lstrip("#")}" d="{d}"/>' for k, d in found.items())


def cut(p, x, y, w, h):
    """A piece of the picture, to lie in front of those who walk."""
    part = object.__new__(Pasture)
    part.w, part.h, part.g = w, h, [row[x:x+w] for row in p.g[y:y+h]]
    return f'<image x="{x*P}" y="{y*P}" width="{w*P}" height="{h*P}" href="data:image/png;base64,{base64.b64encode(part.png()).decode()}"/>'


def place(theme):
    p, dark = Pasture(theme, W, H, horizon=24, ground=38, seed=11), theme == "dark"
    for x, tall in ((2, 9), (7, 12), (73, 8), (78, 11), (84, 7), (194, 13), (198, 9)):
        p.pine(x, tall)
    p.hut(122)
    for y in RAILS.values():
        for x in range(OUT, DOOR):
            p.put(x, y, p.of["rail"], .85)
    for x in range(60, DOOR, 22):
        for y in range(24, 42):
            p.put(x, y, p.of["post"][0])
        p.put(x, 24, p.of["post"][1])
    page, edge, bar, line = ("1b1c30", "6a71c0", "2a2c4a", "565cab") if dark else ("fbfaff", "7487a2", "e4e3f0", "b9b6d6")
    p.box(12, 13, 40, 29, page, edge)
    for x in range(13, 51):
        for y in (14, 15):
            p.put(x, y, bar)
    for x, tone in ((14, "f38ba8"), (16, "f9e2af"), (18, "a6e3a1")):
        p.put(x, 14, tone)
    for n, kind in enumerate(ORDER):
        y = 24+n*7
        p.animal(kind, "look", 15, y, small=True)
        for x in range(23, 23+(18, 12, 15)[n]):
            p.put(x, y-4, p.of["words"][1:], .75)
        for x in range(23, 23+(24, 21, 25)[n]):
            p.put(x, y-2, line)
    p.box(166, 11, 21, 33, "0d102a" if dark else "2b2140", "8f94d2" if dark else "5b5480", 2)
    evening = ("33264a", "4d2f5c", "7d416b", "b9546b", "e67b5a", "ffb469") if dark else ("e6dcec", "efd0d9", "f7c0b4", "fbab8c", "fd9c68", "ffb861")
    for n, tone in enumerate(evening):
        for x in range(168, 185):
            for y in (13+n*2, 14+n*2):
                p.put(x, y, tone)
    for y in range(25, 42):
        for x in range(168, 185):
            p.put(x, y, "211a28" if dark else "f5f0f3")
    for n, long in enumerate((12, 9)):
        for x in range(170, 170+long):
            p.put(x, 27+n*3, "f7efe9" if dark else "2b2130", .9)
    for x in range(170, 175):                # no
        for y in range(34, 38):
            p.put(x, y, "43364c" if dark else "e2d8e2")
    for x in range(176, 183):                # yes
        for y in range(34, 38):
            p.put(x, y, "ffbf5f" if dark else "f5a83c")
    return p


STYLE = f"""
.walk{{animation:walk {TURN}s steps(1) infinite}}
.lit{{animation:lit {TURN}s infinite;transform-origin:{OUT*P}px 0}}
.long{{animation:long {TURN}s linear infinite;transform-origin:{OUT*P}px 0}}
.in{{opacity:0;animation:in {TURN}s steps(1) infinite}}
.a{{animation:pace .7s steps(1) infinite}}.b{{opacity:0;animation:pace .7s steps(1) -.35s infinite}}
.hop{{animation:hop {TURN//3}s steps(1) infinite}}
.n1{{animation-delay:-{TURN//3}s}}.n2{{animation-delay:-{TURN*2//3}s}}
@keyframes pace{{0%{{opacity:1}}50%{{opacity:0}}}}
@keyframes lit{{0%,{WALK/TURN*100:g}%{{opacity:1}}{WALK/TURN*100+14:g}%,100%{{opacity:0}}}}
@keyframes in{{0%{{opacity:0}}{WALK/TURN*100:g}%{{opacity:1}}{WALK/TURN*100+24:g}%{{opacity:0}}}}
@keyframes hop{{0%,25%,31%{{transform:none}}28%,34%{{transform:translateY(-{P}px)}}37%{{transform:none}}}}
"""


def steps():
    """Walking and the lit rail go on together, one drawn pixel at a time."""
    far, walk, long = DOOR-OUT, [], []
    for i in range(far+1):
        at = f"{i/far*WALK/TURN*100:.3f}%"
        walk.append(f"{at}{{transform:translateX({i*P}px)}}")
        long.append(f"{at}{{transform:scaleX({max(i, .01)/far:.4f})}}")
    return "@keyframes walk{"+"".join(walk)+"}@keyframes long{"+"".join(long)+"}"


def still():
    """For people who asked for less motion: everybody on the way."""
    rest = "".join(f".s{n}{{transform:translateX({at*P}px)}}.r{n}{{transform:scaleX({at/(DOOR-OUT):.3f})}}" for n, at in enumerate((92, 60, 28)))
    return f"@media (prefers-reduced-motion:reduce){{*{{animation:none!important}}{rest}.i0{{opacity:1}}}}"


def picture(theme):
    p = place(theme)
    ink = {k: v for k, v in SCENE["inks"][p.of["ink"]].items()}
    lit, herd, inside = [], [], []
    for n, kind in enumerate(ORDER):
        rail, sprite, small = RAILS[kind], SCENE["sprites"][kind], SCENE["small"]["sprites"][kind]
        turn = f"n{n}" if n else ""
        lit.append(f'<g class="lit {turn}"><rect class="long {turn} r{n}" x="{OUT*P}" y="{rail*P}" width="{(DOOR-OUT)*P}" height="{P}" fill="{ink[VOICE[theme][kind]]}"/></g>')
        herd.append(f'<g class="walk {turn} s{n}"><g class="a">{shapes(sprite["a"], ink, OUT, rail-10)}</g><g class="b">{shapes(sprite["b"], ink, OUT, rail-10)}</g></g>')
        inside.append(f'<g class="in {turn} i{n}">{shapes(small["look"], ink, 173, 20)}{shapes(("!", "!", ".", "!"), {"!": "fff1c4" if theme == "dark" else "2b2140"}, 181, 15)}</g>')
    robin = f'<g class="hop">{shapes(ROBIN, FEATHERS, 170, 1)}</g>'
    w, h = W*P, H*P
    told = "A dog, a sheep and an owl walk along the rails of a pasture fence, out of a terminal and into a phone. Robin, a round blue bird with a star on his head, sits on the phone and supervises"
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" fill="none" shape-rendering="crispEdges"><title>{told}</title>'
            f'<style>{STYLE}{steps()}{still()}</style><defs><clipPath id="r"><rect width="{w}" height="{h}" rx="20" shape-rendering="auto"/></clipPath></defs>'
            f'<g clip-path="url(#r)">{p.image()}{"".join(lit)}{"".join(herd)}{cut(p, 12, 13, 40, 29)}{cut(p, 166, 11, 21, 33)}{"".join(inside)}{robin}</g></svg>\n')


for theme in ("dark", "light"):
    path = os.path.join(HERE, "..", "..", f"pasture-{theme}.svg")
    with open(path, "w") as f:
        f.write(picture(theme))
    print(os.path.normpath(path), os.path.getsize(path))
