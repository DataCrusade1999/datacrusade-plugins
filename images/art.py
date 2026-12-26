"""Draws the hub's pictures in the Overprint look of riso-tape. Text becomes outlines, because GitHub loads no fonts.

  pip install fonttools brotli uharfbuzz
  npm install --prefix fonts @fontsource-variable/bricolage-grotesque @fontsource-variable/grenze-gotisch
  python images/art.py fonts/node_modules/@fontsource-variable

Colours, dots, shadows and the offset second ink: https://github.com/DataCrusade1999/riso-tape (DESIGN.md, section 2).
Fonts: Bricolage Grotesque and Grenze Gotisch, both under the SIL Open Font License.
"""
import io, pathlib, sys
import uharfbuzz as hb
from fontTools.ttLib import TTFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
FONTS = pathlib.Path(sys.argv[1])
BLUE, PINK, NAVY, DEEP, PAPER, SUNK, BOTH, RED = "#0078BF", "#FF48B0", "#1D2340", "#00558A", "#F1F2EE", "#E6E8E2", "#002284", "#F56A76"
NIGHT, RAISED, WELL, SKY = "#0C2269", "#0A337A", "#142254", "#91C1DB"


def load(name, file):
    font = TTFont(FONTS / name / "files" / file)
    font.flavor = None
    out = io.BytesIO()
    font.save(out)
    return hb.Face(out.getvalue())


BRICOLAGE = load("bricolage-grotesque", "bricolage-grotesque-latin-standard-normal.woff2")
GRENZE = load("grenze-gotisch", "grenze-gotisch-latin-wght-normal.woff2")


def text(words, x, y, size, fill=NAVY, weight=700, width=100, face=BRICOLAGE, anchor="start"):
    font = hb.Font(face)
    font.set_variations({"wght": weight, "wdth": width, "opsz": max(12, min(96, size))})
    buf = hb.Buffer()
    buf.add_str(words)
    buf.guess_segment_properties()
    hb.shape(font, buf)
    k = size / face.upem
    x -= {"start": 0, "middle": 0.5, "end": 1}[anchor] * sum(p.x_advance for p in buf.glyph_positions) * k
    d = []
    n = lambda v: f"{v:.1f}".rstrip("0").rstrip(".")
    pen = hb.DrawFuncs()
    at = lambda *pts: " ".join(f"{n(x + a * k)} {n(y - b * k)}" for a, b in zip(pts[::2], pts[1::2]))
    pen.set_move_to_func(lambda a, b, _: d.append("M" + at(a, b)))
    pen.set_line_to_func(lambda a, b, _: d.append("L" + at(a, b)))
    pen.set_quadratic_to_func(lambda a, b, c, e, _: d.append("Q" + at(a, b, c, e)))
    pen.set_cubic_to_func(lambda a, b, c, e, f, g, _: d.append("C" + at(a, b, c, e, f, g)))
    pen.set_close_path_func(lambda _: d.append("Z"))
    for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
        font.draw_glyph(info.codepoint, pen)
        x += pos.x_advance * k
    return f'<path fill="{fill}" d="{"".join(d)}"/>'


def name(words, x, y, size, ink=NAVY, second=PINK, **kw):
    """A title of 40px or more with its second ink, a hair out of register."""
    kw = {"weight": 800, "width": 75, **kw}
    return text(words, x + size * 0.062, y + size * 0.045, size, second, **kw) + text(words, x, y, size, ink, **kw)


def box(x, y, w, h, fill=PAPER, edge=NAVY, shadow=BLUE, off=6, line=3, r=8):
    under = f'<rect x="{x + off}" y="{y + off}" width="{w}" height="{h}" rx="{r}" fill="{shadow}"/>' if shadow else ""
    return under + f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}" stroke="{edge}" stroke-width="{line}"/>'


def chip(words, right, y, fill=PAPER, ink=NAVY, edge=NAVY, dash=""):
    """Ends at `right`. Returns the drawing and where the next one ends."""
    w = len(words) * 8.6 + 24
    return f'<rect x="{right - w:.0f}" y="{y}" width="{w:.0f}" height="28" rx="6" fill="{fill}" stroke="{edge}" stroke-width="2"{dash}/>' + text(words, right - w / 2, y + 20, 16, ink, anchor="middle"), right - w - 8


DOTS = f'''<defs>
    <pattern id="paper-dots" width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="6" cy="6" r="2.4" fill="{PAPER}"/></pattern>
    <pattern id="blue-dots" width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="6" cy="6" r="2.4" fill="{BLUE}"/></pattern>
    <pattern id="sky-dots" width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="6" cy="6" r="2" fill="{SKY}"/></pattern>
    <linearGradient id="g"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff"/></linearGradient><mask id="fade"><rect width="1280" height="480" fill="url(#g)"/></mask>
  </defs>'''


def ground(w, h, fill=PAPER, dots="blue-dots"):
    return f'<rect width="{w}" height="{h}" rx="12" fill="{fill}"/><rect width="{w}" height="{h}" rx="12" fill="url(#{dots})" opacity=".35" mask="url(#fade)"/>'


def write(path, w, h, title, desc, *parts):
    body = "\n  ".join(parts)
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" role="img" aria-labelledby="t d">
  <title id="t">{title}</title>
  <desc id="d">{desc}</desc>
  {DOTS}
  {body}
</svg>
'''
    (ROOT / path).write_text(svg, encoding="utf-8", newline="\n")


HAT = '<path d="M22 62a38 38 0 0 1 76 0z"/><path d="M49 27q11-6 22 0v35H49z"/><rect x="10" y="60" width="100" height="14" rx="7"/>'
PIECE = '<path d="M22 32h26a13 13 0 1 1 24 0h26v26a13 13 0 1 1 0 24v24H22z"/>'
SERVER = '<rect x="16" y="24" width="88" height="34" rx="6"/><rect x="16" y="66" width="88" height="34" rx="6"/><path d="M32 41h.1M32 83h.1M48 41h.1M48 83h.1" stroke-linecap="round" stroke-width="9"/>'
SHIELD = '<path d="M60 10l44 14v30q0 34-44 54q-44-20-44-54V24z"/>'
CHECK = '<path d="M41 56l14 14 25-29" fill="none" stroke-linecap="round" stroke-width="10"/>'


def icon(shape, x, y, scale=1, fill=PAPER, edge=NAVY, second=None, line=5):
    back = f'<g transform="translate({x + 6 * scale} {y + 4 * scale}) scale({scale})" fill="{second}" stroke="{second}" stroke-width="{line}" stroke-linejoin="round">{shape}</g>' if second else ""
    return back + f'<g transform="translate({x} {y}) scale({scale})" fill="{fill}" stroke="{edge}" stroke-width="{line}" stroke-linejoin="round">{shape}</g>'


# ---------------------------------------------------------------- The hub's banner
def sheet(x, y, w, h, ink):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="6" fill="{ink}"/><rect x="{x}" y="{y}" width="{w}" height="{h}" rx="6" fill="url(#paper-dots)" opacity=".5"/>'


def lap(x, y, w, h):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{BOTH}"/>'


write(
    "images/banner.svg", 1280, 340, "datacrusade-plugins", "The name datacrusade-plugins beside three overlapping prints in blue and pink ink: skills, plugins and MCP servers.",
    ground(1280, 340),
    name("datacrusade-plugins", 56, 164, 86, face=GRENZE),
    text("Tools that teach Claude a new trade.", 60, 224, 30, weight=700),
    text("Skills, plugins and MCP servers for Claude Code", 60, 264, 22, DEEP, weight=700),
    sheet(800, 40, 176, 176, BLUE), sheet(1056, 40, 176, 176, BLUE), sheet(928, 124, 176, 176, PINK),
    lap(928, 124, 48, 92), lap(1056, 124, 48, 92),
    icon(HAT, 822, 58, 0.95), icon(PIECE, 956, 152, 0.95), icon(SERVER, 1096, 56, 0.95),
    box(800, 236, 104, 40, off=4, r=6), text("Skills", 852, 263, 20, anchor="middle"),
    box(958, 278, 116, 40, off=4, r=6), text("Plugins", 1016, 305, 20, anchor="middle"),
    box(1084, 236, 148, 40, off=4, r=6), text("MCP servers", 1158, 263, 20, anchor="middle"),
)

# ---------------------------------------------------------------- Repo Foreman's banner
def card(x, y, words, *chips, done=False):
    out, right = box(x, y, 166, 84 if chips else 52, shadow=NAVY, off=4, r=6, line=2.5) + text(words, x + 14, y + 32, 18), x + 14
    for label, fill in chips:
        w = len(label) * 8 + 18
        out += f'<rect x="{right}" y="{y + 46}" width="{w}" height="26" rx="5" fill="{fill}" stroke="{NAVY}" stroke-width="2"/>' + text(label, right + w / 2, y + 64.5, 14.5, PAPER if fill == NAVY else NAVY, anchor="middle")
        right += w + 6
    return out


write(
    "plugins/repo-foreman/images/banner.svg", 1280, 400, "Repo Foreman", "A hard hat above the name Repo Foreman, and a project board with cards moving from To do to Done.",
    ground(1280, 400),
    icon(HAT, 60, 34, 1.15, BLUE, NAVY, PINK),
    name("Repo Foreman", 58, 236, 98),
    text("Runs your GitHub project,", 62, 292, 30), text("from loose plan to merged pull request.", 62, 330, 30),
    box(664, 44, 560, 300, SUNK, off=8, r=10),
    text("To do", 684, 82, 21), text("In progress", 862, 82, 21), text("Done", 1040, 82, 21),
    card(682, 100, "Overdue list", ("Blocked by #41", "#FF8FCC")), card(682, 204, "Pick a source", ("Needs decision", PAPER)),
    card(860, 100, "Due dates", ("p1", NAVY), ("size: s", PAPER)),
    card(1038, 100, "CSV export", ("Done", NAVY)), card(1038, 204, "Search", ("Done", NAVY)),
)

# ---------------------------------------------------------------- Foreman Guard's banner, on night stock
def verdict(y, title, line, ok):
    mark = ("Pass", PAPER, NAVY) if ok else ("Stopped", RED, NAVY)
    w = 72 if ok else 122
    square = "" if ok else f'<rect x="{1190 - w + 12}" y="{y + 25}" width="12" height="12" fill="{NAVY}"/>'
    return (f'<rect x="690" y="{y}" width="512" height="62" rx="6" fill="{WELL}" stroke="{SKY}" stroke-width="2"/>' + text(title, 708, y + 27, 19, PAPER) + text(line, 708, y + 50, 16, SKY, weight=500)
            + f'<rect x="{1190 - w}" y="{y + 15}" width="{w}" height="32" rx="6" fill="{mark[1]}" stroke="{PAPER}" stroke-width="2"/>' + square + text(mark[0], 1190 - w / 2 + (0 if ok else 9), y + 37, 17, NAVY, anchor="middle"))


write(
    "plugins/foreman-guard/images/banner.svg", 1280, 400, "Foreman Guard", "A shield above the name Foreman Guard, and four pull requests: two pass, one has no issue and is stopped, and one release waits for the owner's yes.",
    ground(1280, 400, NIGHT, "sky-dots"),
    icon(SHIELD, 60, 26, 1.1, BLUE, PAPER, PINK), f'<g transform="translate(60 26) scale(1.1)" stroke="{PAPER}" stroke-linejoin="round">{CHECK}</g>',
    name("Foreman Guard", 58, 252, 98, PAPER),
    text("Working rules that hold by themselves.", 62, 312, 30, SKY),
    box(668, 40, 556, 312, RAISED, PAPER, PINK, off=8, r=10),
    verdict(58, "Add due dates", "Closes #41, into dev", True), verdict(130, "Quick fix", "Closes no issue", False),
    verdict(202, "List overdue loans", "Closes #42, into dev", True), verdict(274, "Release 1.2.0", "Waits for the owner to say so", False),
)

# ---------------------------------------------------------------- One plugin at work
def row(y, title, *chips):
    out, right = box(600, y, 624, 64, shadow=BLUE, off=5, line=2.5) + text(title, 622, y + 40, 23), 1208
    for label, fill, ink in chips:
        drawn, right = chip(label, right, y + 18, fill, ink)
        out += drawn
    return out


S, B, D, P1, P2 = ("size: s", PAPER, NAVY), lambda what: (f"blocked by {what}", "#FF8FCC", NAVY), ("needs decision", "#CDDFE5", NAVY), ("p1", NAVY, PAPER), ("p2", PAPER, NAVY)
plan = ["due dates when lending a book", "a list of overdue loans", "add a book by its ISBN", "CSV export"]
write(
    "images/at-work.svg", 1280, 480, "From a rough plan to a clear backlog", "Left: someone asks Claude to turn a loose plan into GitHub issues. Right: four issues in order, with priority, size, what blocks them, and one that needs a decision.",
    ground(1280, 480),
    text("You say", 48, 66, 30, weight=800, width=75),
    box(48, 88, 440, 216, shadow=PINK, off=8), text("Turn this into GitHub issues:", 74, 130, 23),
    *(f'<rect x="74" y="{159 + 33 * i}" width="9" height="9" fill="{BLUE}"/>' + text(item, 96, 170 + 33 * i, 21, weight=500) for i, item in enumerate(plan)),
    f'<rect x="48" y="336" width="440" height="112" rx="8" fill="{SUNK}" stroke="{NAVY}" stroke-width="2.5" stroke-dasharray="7 5"/>',
    text("Dropped, because it's done already", 74, 370, 20), text("CSV export, in #12", 74, 400, 19, DEEP, weight=500), text("Shall I create these four?", 74, 430, 19, weight=500),
    f'<path d="M526 196h38m-15-15l15 15-15 15" fill="none" stroke="{PINK}" stroke-width="7" transform="translate(4 3)"/><path d="M526 196h38m-15-15l15 15-15 15" fill="none" stroke="{NAVY}" stroke-width="7"/>',
    text("Claude plans, and waits for your yes", 600, 66, 30, weight=800, width=75),
    row(88, "Set a due date", S, P1), row(170, "List overdue loans", B("due date"), S, P1), row(252, "Choose the book source", D), row(334, "Add a book by ISBN", B("the source"), ("size: m", PAPER, NAVY), P2),
    text("Every issue opens with one line that says what it is about.", 600, 442, 20, DEEP),
)

# ---------------------------------------------------------------- The wiki
CARD = '<rect x="18" y="26" width="84" height="70" rx="8"/><path d="M18 46h84" fill="none"/><path d="M32 62h54M32 78h34" fill="none" stroke-linecap="round"/>'
WRENCH = '<path d="M78 14a28 28 0 0 0-26 38L18 86a11 11 0 0 0 16 16l34-34a28 28 0 0 0 36-34L88 50 72 48 70 32 86 16a28 28 0 0 0-8-2z"/>'
ASK = '<path d="M22 18h76a8 8 0 0 1 8 8v50a8 8 0 0 1-8 8H60L38 104V84H22a8 8 0 0 1-8-8V26a8 8 0 0 1 8-8z"/><path d="M48 42q2-11 13-11t12 11q0 7-12 13v5M61 71h.1" fill="none" stroke-linecap="round" stroke-width="8"/>'
BULB = '<path d="M60 10a34 34 0 0 0-20 61q5 4 5 11h30q0-7 5-11A34 34 0 0 0 60 10z"/><path d="M47 94h26M52 106h16" fill="none" stroke-linecap="round" stroke-width="8"/>'
PAGES = [
    ("recipes", "Recipes", "Words that work, ready to copy", CARD, "A card with lines of text, in blue with a pink shadow."),
    ("troubleshooting", "Troubleshooting", "What you see, why, and what to do", WRENCH, "A wrench, in blue with a pink shadow."),
    ("faq", "FAQ", "Quick questions, short answers", ASK, "A speech bubble with a question mark, in blue with a pink shadow."),
    ("plugin-ideas", "Plugin ideas", "What may come, and how to suggest one", BULB, "A light bulb, in blue with a pink shadow."),
]
for file, title, line, shape, shows in PAGES:
    write(f"wiki/images/{file}.svg", 1280, 220, f"{title}: {line[0].lower()}{line[1:]}", shows, ground(1280, 220), icon(shape, 1080, 44, 1.15, BLUE, NAVY, PINK), name(title, 56, 124, 86), text(line, 60, 176, 28, DEEP))
    write(f"wiki/images/tile-{file}.svg", 620, 220, f"{title}: {line[0].lower()}{line[1:]}", shows, ground(620, 220), icon(shape, 28, 34, 0.9, BLUE, NAVY, PINK), name(title, 158, 104, 58), text(line, 32, 184, 25))


def tile(x, y, ink, shape):
    return sheet(x, y, 150, 130, ink) + icon(shape, x + 20, y + 8, 0.92)


write(
    "wiki/images/home.svg", 1280, 340, "The datacrusade-plugins wiki", "The words The wiki beside four prints in blue and pink ink: a recipe card, a wrench, a question and a light bulb.",
    ground(1280, 340),
    name("datacrusade-plugins", 56, 140, 78, face=GRENZE), name("The wiki", 58, 228, 64), text("Recipes, fixes and answers from using the plugins.", 60, 284, 26, DEEP),
    tile(900, 28, BLUE, CARD), tile(1066, 28, PINK, WRENCH), tile(900, 174, PINK, ASK), tile(1066, 174, BLUE, BULB),
)

# ---------------------------------------------------------------- Square marks: the docs site, and the plugins' icons
def mark(path, title, fill, *parts):
    write(path, 128, 128, title, title, f'<rect width="128" height="128" rx="18" fill="{fill}"/>', *parts)


mark("docs/_static/logo.svg", "datacrusade-plugins", PAPER, '<rect width="128" height="128" rx="18" fill="url(#blue-dots)" opacity=".3"/>', icon(PIECE, 8, 4, 0.88, BLUE, NAVY, PINK, 6))
write(
    "docs/_static/menu.svg", 432, 154, "Skills, plugins and MCP servers", "Three overlapping prints in blue and pink ink: a hard hat, a puzzle piece and a server.",
    sheet(0, 0, 160, 130, BLUE), sheet(272, 0, 160, 130, BLUE), sheet(136, 24, 160, 130, PINK), lap(136, 24, 24, 106), lap(272, 24, 24, 106),
    icon(HAT, 16, 16, 0.98), icon(PIECE, 160, 24, 0.94), icon(SERVER, 304, 6, 0.98),
)
if len(sys.argv) > 2:  # a folder for the drawings that icon.png is made from
    out = pathlib.Path(sys.argv[2]).resolve()
    mark(out / "repo-foreman.svg", "Repo Foreman", PAPER, '<rect width="128" height="128" rx="18" fill="url(#blue-dots)" opacity=".3"/>', icon(HAT, 1, 12, 1, BLUE, NAVY, PINK, 6))
    mark(out / "foreman-guard.svg", "Foreman Guard", NIGHT, '<rect width="128" height="128" rx="18" fill="url(#sky-dots)" opacity=".25"/>', icon(SHIELD, 2, 4, 1, BLUE, PAPER, PINK, 6), f'<g transform="translate(2 4)" stroke="{PAPER}" stroke-linejoin="round">{CHECK}</g>')
