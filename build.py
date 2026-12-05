#!/usr/bin/env python3
"""Build entry.png for make.fun bounty news-image-20261204.

Broadsheet front page: THE WORLD IN ONE DAY — Friday, 4 December 2026.
23 verified dated stories (3 leads + 10 cards + 10 briefs), a filled-polygon
world map, a Friday-in-numbers strip and a date-check band.

Render path: Python 3 + Pillow. Headlines: DejaVu Serif Bold. Sans text:
Liberation Sans (DejaVu Sans is too wide to hold the verified card copy in
4 lines at 13.5px across 5 columns; Liberation keeps every glyph needed,
incl. ₱/€/−/→; the ★ legend mark is drawn geometrically).
Facts: verification-revision.md (verified selection only; numbers unchanged;
a few card sentences are word-trimmed, no fact or figure altered).
Output: entry.png next to this script, 1024x1024, <= 1 MiB.
Deterministic: same inputs -> same PNG bytes.
"""

import math
import os

from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "entry.png")

W = H = 1024
MARGIN = 28
CW = W - 2 * MARGIN  # 968

PAPER = (248, 243, 232)
INK = (25, 25, 25)
SOFT = (48, 48, 48)
GRAY = (110, 104, 92)
RULE = (196, 186, 164)
RED = (168, 35, 26)
NAVY = (28, 58, 94)
TEAL = (15, 107, 92)
ORANGE = (178, 88, 16)
GOLD = (201, 147, 16)
AMBER = (232, 179, 61)
WHITE = (255, 255, 255)
CARD_BG = (255, 253, 248)
MAP_BG = (231, 238, 239)
LAND = (94, 112, 88)
LAND_EDGE = (54, 70, 54)
GRAT = (206, 215, 213)
CONT_LABEL = (38, 52, 40)
DARK = (29, 29, 29)

SERIF_B = "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf"
SANS = "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf"
SANS_B = "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"


def font(path, size):
    return ImageFont.truetype(path, size)


img = Image.new("RGB", (W, H), PAPER)
d = ImageDraw.Draw(img)


def tw(text, f):
    return d.textlength(text, font=f)


def wrap(text, f, maxw):
    words = text.split()
    lines, cur = [], ""
    for w_ in words:
        trial = (cur + " " + w_) if cur else w_
        if tw(trial, f) <= maxw or not cur:
            cur = trial
        else:
            lines.append(cur)
            cur = w_
    if cur:
        lines.append(cur)
    return lines


def draw_lines(x, y, lines, f, fill, lh, align="left", width=None):
    for i, ln in enumerate(lines):
        if align == "center" and width:
            d.text((x + (width - tw(ln, f)) / 2, y + i * lh), ln, font=f, fill=fill)
        elif align == "right" and width:
            d.text((x + width - tw(ln, f), y + i * lh), ln, font=f, fill=fill)
        else:
            d.text((x, y + i * lh), ln, font=f, fill=fill)
    return y + len(lines) * lh


# ------------------------------------------------------------------- content

LEADS = [
    ("EUROPE · WAR", RED, "Kyiv mourns 13",
     "Flags at half-mast, entertainment cancelled for a day of mourning "
     "after 2–3 Dec strikes. Official toll 13; prosecutors said 14."),
    ("ASIA · DIPLOMACY", NAVY, "Kim returns at dawn",
     "North Korea’s leader crossed home by private train at dawn after his "
     "first state visit to China. Xi ties raised to a ‘new higher stage’."),
    ("NORTH AMERICA · ECONOMY", TEAL, "US jobs: −6,000",
     "Payrolls fell against a +90,000 forecast; unemployment 4.0%. "
     "October revised down, +165,000 → +144,000."),
]

CARDS = [
    (1, "OCEANIA · UNREST", ORANGE, "Papua: 62 dead",
     "Police say 62 killed, 69 hurt, 11,111 displaced in unrest around "
     "Jayapura; ~1,900 personnel sent in."),
    (2, "ASIA · ECONOMY", NAVY, "India hikes to 6.00%",
     "RBI raises 50bp, double the expected rise; inflation 6.1% above "
     "tolerance; growth outlook raised to 7.5%."),
    (3, "ASIA · MARKETS", NAVY, "KOSPI −5.01%",
     "Seoul closes at 5,241.55 in an AI sell-off; WSJ: OpenAI revenue ~20% "
     "below target. Nvidia & AMD ~−8%."),
    (4, "ASIA · ENERGY", NAVY, "Iran says: 3 tankers mined",
     "IRGC claim in Hormuz strait; Reuters could not verify. ~A quarter of "
     "seaborne oil trade passes here."),
    (5, "SOUTH AMERICA · DIPLOMACY", TEAL, "Milei–Lula ‘red line’",
     "First Mercosur summit together in Montevideo; Argentina takes "
     "rotating presidency, pushes EU deal."),
    (6, "OCEANIA · WEATHER", ORANGE, "Sydney 41.7°C",
     "Airport and Richmond both hit 41.7°C; total fire bans across "
     "Greater Sydney."),
    (7, "OCEANIA · COURTS/CYBER", ORANGE, "Woolworths double blow",
     "Intruders accessed ~14m records; court finds ‘Prices Dropped’ "
     "discounts misled on samples."),
    (8, "ASIA · COURTS", NAVY, "Duterte testifies",
     "Denies unexplained wealth (₱817.87m alleged); calls impeachment "
     "trial ‘politicised’."),
    (9, "EUROPE · CLIMATE", RED, "No shipping carbon price",
     "IMO talks in London end with no deal; carbon price delayed to 2029 "
     "at earliest. Shipping: ~3% of emissions."),
    (10, "EUROPE · LABOUR", RED, "Italy strikes 24h",
     "General strike hits flights and trains; unions demand +€300 pay and "
     "a €12/hr minimum wage."),
]

BRIEFS = [
    ("Saudi Arabia", "intercepts a Houthi cruise missile aimed at the Riyadh region; no casualties."),
    ("South Korea", "Yoon’s drone-case sentence cut from 30 to 23 years."),
    ("Hong Kong", "three life sentences in the Abby Choi murder case."),
    ("United States", "John Bolton sentenced to 6 months, fined $2.25m."),
    ("Uganda", "Kampala farewells Chameleone; tribute concert at Lugogo."),
    ("World", "first Hanukkah candle lit at sunset."),
    ("Chess", "Sindarov leads Gukesh 5.5–3.5 after a Game 9 draw."),
    ("Golf", "Woods shoots 75, last at 8-over in his Bahamas comeback."),
    ("Gambia", "votes Saturday; Barrow seeks a third term."),
    ("Mozambique", "COSAFA U-17 opens in Maputo, 10 nations."),
]

STRIP = ("FRIDAY IN NUMBERS — 13 Kyiv toll · 62 Papua (police say) · "
         "−6,000 US payrolls · 6.00% RBI · −5.01% KOSPI · 41.7°C Sydney")

DATE_CHECK = ("DATE CHECK — in Friday’s papers, but not Friday’s news (excluded): "
              "Buffett died Tue 1 Dec · Bitcoin −13.66% Thu 3 Dec · Trump 63 pardons Thu · "
              "Sarov blast Thu evening · India 850-seat vote Thu · Gaza 500-force plan Thu · "
              "Gaia DR4 Wed 2 Dec · Senegal boat Tue 1 Dec")

FOOTER = ("All 23 stories happened or were first reported on Friday 4 December 2026 (some time zone). "
          "‘Iran says’ = a claim Reuters could not verify. "
          "Sources: RBI · BLS · KCNA · Kyiv City Administration · Yonhap · Reuters · AP · BoM · IMO · COSAFA.")

# ------------------------------------------------------------------ map data

CONTINENTS = [
    # North America (incl. Central America)
    [(-168, 66), (-161, 70), (-156, 71), (-145, 70), (-135, 69), (-125, 70), (-117, 69),
     (-110, 68), (-100, 69), (-94, 66), (-94, 60), (-92, 54), (-88, 52), (-82, 52),
     (-78, 54), (-77, 59), (-70, 59), (-64, 60), (-60, 53), (-56, 50), (-60, 46), (-66, 44),
     (-70, 42), (-74, 40), (-76, 37), (-79, 33), (-80, 31), (-79, 27), (-80, 25), (-82, 26),
     (-82, 29), (-84, 30), (-87, 30), (-89, 29), (-92, 29), (-95, 29),
     (-97, 26), (-97, 22), (-95, 19), (-91, 19), (-90, 21), (-87, 21), (-88, 16), (-83, 15),
     (-83, 10), (-79, 9), (-84, 9), (-87, 12), (-90, 14), (-92, 15), (-95, 16), (-97, 16),
     (-100, 17), (-102, 18), (-105, 20), (-107, 23), (-110, 24), (-112, 29), (-114, 31),
     (-117, 33), (-120, 34), (-122, 37), (-124, 41), (-124, 46), (-127, 50), (-131, 54),
     (-135, 57), (-140, 60), (-147, 60), (-153, 58), (-158, 56), (-162, 58), (-165, 60),
     (-168, 63)],
    # Greenland
    [(-58, 64), (-45, 60), (-32, 68), (-22, 70), (-20, 76), (-28, 82), (-45, 82), (-58, 78), (-55, 70)],
    # South America
    [(-79, 9), (-75, 10), (-72, 12), (-68, 11), (-64, 10), (-60, 8), (-55, 6), (-52, 5),
     (-50, 0), (-44, -3), (-38, -5), (-35, -8), (-37, -11), (-39, -13), (-40, -18), (-40, -21),
     (-42, -23), (-46, -24), (-48, -27), (-50, -30), (-52, -33), (-54, -35), (-57, -38),
     (-58, -39), (-62, -39), (-62, -41), (-64, -43), (-65, -45), (-67, -47), (-67, -50),
     (-69, -52), (-68, -55), (-70, -54), (-72, -50), (-73, -46), (-73, -42), (-73, -37),
     (-72, -33), (-70, -29), (-70, -24), (-70, -19), (-70, -18), (-72, -17), (-75, -15),
     (-77, -12), (-79, -8), (-80, -5), (-81, -4), (-80, -1), (-80, 2), (-78, 3), (-77, 5)],
    # Europe
    [(-9, 44), (-9, 37), (-7, 37), (-2, 37), (-1, 38), (0, 39), (3, 42), (6, 43), (8, 44),
     (10, 44), (12, 44), (13, 42), (15, 40), (16, 39), (16, 38), (18, 40), (18, 41), (19, 42),
     (20, 40), (22, 37), (23, 36), (24, 37), (26, 38), (27, 37), (28, 41), (28, 43), (30, 46),
     (33, 46), (36, 47), (38, 47), (39, 48), (40, 50), (45, 51), (50, 52), (54, 52), (58, 54),
     (60, 55), (62, 58), (66, 60), (68, 66), (68, 69), (60, 69), (50, 68), (42, 67), (35, 65),
     (33, 70), (28, 71), (24, 71), (20, 70), (18, 69), (14, 67), (12, 65), (10, 62), (7, 62),
     (5, 60), (5, 58), (8, 57), (8, 55), (10, 57), (12, 56), (14, 54), (10, 54), (6, 53),
     (2, 51), (0, 50), (-2, 50), (-2, 49), (-5, 48), (-2, 47), (-1, 46), (-2, 44)],
    # Britain, Ireland, Iceland
    [(-5, 50), (-2, 51), (-1, 52), (-2, 54), (-2, 56), (-4, 58), (-6, 58), (-7, 57), (-6, 55), (-5, 54), (-5, 52)],
    [(-10, 52), (-8, 51), (-6, 52), (-6, 54), (-8, 55), (-10, 54)],
    [(-22, 64), (-15, 64), (-14, 66), (-18, 66), (-22, 65)],
    # Africa
    [(-6, 35), (-9, 32), (-13, 28), (-16, 24), (-17, 20), (-17, 16), (-16, 13), (-13, 9),
     (-10, 7), (-7, 5), (-4, 5), (-1, 5), (2, 6), (4, 6), (6, 4), (8, 4), (9, 4), (9, 0),
     (9, -1), (12, -6), (13, -11), (12, -16), (13, -20), (14, -24), (16, -29), (17, -32),
     (19, -34), (21, -35), (26, -34), (28, -33), (31, -29), (33, -27), (35, -24), (36, -21),
     (36, -19), (38, -17), (40, -15), (40, -11), (40, -8), (40, -5), (41, -2), (42, 0),
     (46, 4), (48, 5), (51, 10), (50, 12), (48, 11), (44, 11), (43, 12), (40, 15), (39, 18),
     (38, 21), (36, 24), (35, 26), (33, 28), (32, 31), (30, 31), (25, 32), (20, 32), (15, 32),
     (11, 34), (10, 37), (6, 37), (3, 37), (0, 36), (-3, 35)],
    # Madagascar
    [(44, -16), (47, -13), (49, -14), (50, -17), (49, -20), (47, -23), (45, -25), (44, -23), (43, -20), (44, -17)],
    # Asia: Siberia / northern mainland
    [(28, 41), (36, 36), (42, 37), (44, 38), (47, 38), (48, 40), (50, 44), (47, 47), (50, 50),
     (54, 51), (60, 51), (66, 50), (72, 50), (78, 50), (84, 50), (90, 50), (96, 50), (102, 51),
     (108, 51), (114, 51), (120, 52), (126, 50), (130, 48), (133, 46), (136, 45), (138, 46),
     (140, 48), (141, 51), (142, 54), (145, 59), (150, 60), (155, 60), (158, 52), (160, 55),
     (162, 60), (166, 63), (170, 66), (176, 65), (178, 66), (178, 69), (170, 70), (160, 70),
     (150, 71), (140, 72), (130, 72), (120, 73), (110, 74), (100, 77), (90, 75), (80, 73),
     (70, 72), (60, 70), (50, 69), (45, 68), (42, 66), (40, 64), (38, 58), (38, 52), (40, 48),
     (38, 44), (33, 42)],
    # Asia: Arabia
    [(35, 29), (39, 21), (41, 16), (43, 12), (45, 12), (48, 14), (52, 15), (55, 17), (59, 22),
     (58, 23), (56, 26), (54, 26), (51, 27), (50, 29), (48, 30), (47, 30), (42, 32), (38, 33), (36, 34)],
    # Asia: Persia, India, SE Asia, China coast (returns inland)
    [(48, 30), (50, 29), (52, 28), (54, 27), (57, 27), (61, 25), (66, 25), (68, 23), (70, 22),
     (72, 20), (72, 19), (73, 16), (75, 13), (76, 10), (77, 8), (79, 9), (80, 11), (80, 14),
     (82, 17), (85, 19), (87, 21), (88, 22), (91, 22), (92, 21), (93, 19), (94, 17), (95, 16),
     (97, 15), (98, 12), (99, 9), (100, 6), (101, 3), (103, 1), (104, 2), (104, 8), (105, 9),
     (106, 9), (108, 11), (109, 13), (109, 15), (108, 17), (106, 19), (107, 20), (108, 21),
     (110, 20), (112, 22), (114, 22), (116, 23), (118, 25), (120, 26), (121, 28), (122, 30),
     (122, 32), (120, 34), (121, 36), (119, 38), (119, 40), (122, 40), (124, 40), (126, 41),
     (128, 42), (130, 43), (132, 44), (133, 46), (130, 48), (126, 50), (120, 52), (114, 51),
     (108, 51), (102, 51), (96, 50), (90, 50), (84, 50), (78, 50), (72, 50), (66, 50), (60, 51),
     (54, 51), (50, 50), (48, 47), (50, 44), (48, 40), (47, 38), (44, 38), (42, 37), (40, 38),
     (38, 36), (36, 36), (42, 33), (47, 30)],
    # Korea, Japan, Taiwan, Sri Lanka
    [(126, 38), (127, 39), (128, 38), (129, 36), (129, 35), (127, 34), (126, 35), (126, 37)],
    [(129, 32), (131, 33), (133, 34), (135, 34), (137, 35), (139, 35), (140, 36), (141, 38),
     (141, 40), (141, 42), (143, 42), (142, 44), (140, 42), (139, 39), (138, 37), (136, 35),
     (134, 34), (132, 33), (130, 32)],
    [(120, 22), (121, 23), (122, 25), (121, 25), (120, 23)],
    [(80, 9), (81, 9), (81, 7), (80, 6)],
    # Philippines
    [(120, 18), (121, 18), (122, 16), (122, 14), (121, 13), (120, 14), (120, 16)],
    [(122, 8), (124, 9), (126, 9), (126, 7), (124, 6), (122, 7)],
    [(122, 11), (124, 11), (124, 10), (122, 10)],
    # Indonesia
    [(95, 5), (98, 3), (101, 0), (103, -2), (105, -4), (104, -5), (101, -2), (98, 1), (96, 4)],
    [(109, 1), (111, 3), (114, 4), (117, 6), (119, 3), (119, 0), (117, -2), (114, -3), (111, -3), (109, -1)],
    [(105, -6), (109, -7), (113, -7), (114, -8), (114, -9), (110, -8), (106, -7)],
    [(119, -1), (121, -1), (123, -1), (121, -3), (120, -5), (119, -3)],
    [(131, -1), (134, -2), (137, -2), (140, -3), (143, -4), (146, -6), (147, -8), (146, -9),
     (143, -8), (140, -7), (137, -7), (134, -5), (132, -3)],
    # Australia
    [(114, -22), (113, -24), (113, -26), (114, -29), (115, -32), (115, -34), (117, -35),
     (120, -34), (124, -33), (128, -32), (131, -32), (133, -32), (135, -35), (137, -35),
     (138, -35), (139, -37), (140, -38), (144, -38), (146, -39), (148, -38), (150, -37),
     (151, -34), (153, -31), (153, -28), (153, -26), (151, -24), (150, -22), (148, -20),
     (146, -19), (144, -16), (143, -13), (142, -11), (141, -12), (142, -14), (142, -16),
     (141, -17), (139, -18), (137, -16), (136, -15), (136, -12), (134, -12), (132, -11),
     (130, -12), (128, -13), (126, -14), (124, -15), (122, -17), (119, -19), (117, -20), (115, -21)],
    # New Zealand
    [(173, -35), (175, -36), (177, -37), (178, -38), (176, -40), (174, -41), (173, -39), (172, -37)],
    [(167, -46), (169, -44), (171, -42), (173, -42), (174, -41), (172, -43), (169, -46)],
]


def in_poly(lon, lat, poly):
    inside = False
    n = len(poly)
    j = n - 1
    for i in range(n):
        xi, yi = poly[i]
        xj, yj = poly[j]
        if ((yi > lat) != (yj > lat)) and (lon < (xj - xi) * (lat - yi) / (yj - yi) + xi):
            inside = not inside
        j = i
    return inside


def on_land(lon, lat):
    return any(in_poly(lon, lat, p) for p in CONTINENTS)


def star_pts(cx, cy, r_out, r_in):
    pts = []
    for i in range(10):
        r = r_out if i % 2 == 0 else r_in
        a = -math.pi / 2 + i * math.pi / 5
        pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


# ------------------------------------------------------------------ fonts

f_title = font(SERIF_B, 46)
f_date = font(SERIF_B, 26)
f_mast_side = font(SANS_B, 13)
f_strip = font(SANS_B, 15)
f_cont = font(SANS_B, 9.5)
f_tag = font(SANS_B, 12.5)
f_lead_h = font(SERIF_B, 25)
f_lead_b = font(SANS, 15)
f_map_h = font(SANS_B, 13)
f_map_legend = font(SANS, 12)
f_star_label = font(SANS_B, 10)
f_pin = font(SANS_B, 11)
f_card_h = font(SANS_B, 17)
f_card_b = font(SANS, 13.5)
f_card_tag = font(SANS_B, 10.5)
f_chip = font(SANS_B, 12)
f_brief_h = font(SANS_B, 13)
f_brief = font(SANS, 13.5)
f_brief_b = font(SANS_B, 13.5)
f_dc = font(SANS, 12.8)
f_dc_b = font(SANS_B, 12.8)
f_foot = font(SANS, 11.8)

# ------------------------------------------------------------- measure layout

lead_w = (CW - 2 * 16) / 3
lead_inner = lead_w - 4
lead_h_lines = [wrap(h, f_lead_h, lead_inner) for _, _, h, _ in LEADS]
lead_b_lines = [wrap(b, f_lead_b, lead_inner) for _, _, _, b in LEADS]
lead_block_h = 22 + max(len(x) for x in lead_h_lines) * 28 + 2 + \
    max(len(x) for x in lead_b_lines) * 17 + 5

card_w = (CW - 4 * 6) / 5
card_inner = card_w - 12
card_h_lines = [wrap(c[3], f_card_h, card_inner) for c in CARDS]
card_b_lines = [wrap(c[4], f_card_b, card_inner) for c in CARDS]
card_h = 24 + max(len(x) for x in card_h_lines) * 19 + 2 + \
    max(len(x) for x in card_b_lines) * 15 + 4

brief_col_w = (CW - 24) / 2


def brief_lines(place, text):
    prefix = place + " — "
    pw = tw(prefix, f_brief_b)
    first = wrap(text, f_brief, brief_col_w - pw)
    if len(first) <= 1:
        return [(prefix, first[0] if first else "")]
    rest = wrap(" ".join(text.split()[len(first[0].split()):]), f_brief, brief_col_w - 12)
    return [(prefix, first[0])] + [("", ln) for ln in rest]


brief_rows = []
for i in range(5):
    left = brief_lines(*BRIEFS[i])
    right = brief_lines(*BRIEFS[i + 5])
    brief_rows.append((left, right, max(len(left), len(right))))
brief_block_h = 19 + sum(r[2] * 15.5 + 3 for r in brief_rows)

dc_lines = wrap(DATE_CHECK, f_dc, CW - 24)
dc_h = 8 + len(dc_lines) * 15 + 7
foot_lines = wrap(FOOTER, f_foot, CW)
foot_h = len(foot_lines) * 15 + 2

mast_h = 53 + 32 + 9
strip_lines = wrap(STRIP, f_strip, CW - 28)
assert len(strip_lines) == 1, f"strip must fit one line, got {len(strip_lines)}"
strip_h = 8 + len(strip_lines) * 17 + 8

fixed = mast_h + strip_h + lead_block_h + (card_h * 2 + 6) + brief_block_h + dc_h + foot_h
gaps = 6 * 7
map_panel_h = (H - 2 * MARGIN) - fixed - gaps - 18  # 18 = map header row
print(f"lead lines h={[len(x) for x in lead_h_lines]} b={[len(x) for x in lead_b_lines]} block={lead_block_h:.0f}")
print(f"card lines h={[len(x) for x in card_h_lines]} b={[len(x) for x in card_b_lines]} card_h={card_h:.0f}")
print(f"brief rows={[r[2] for r in brief_rows]} block={brief_block_h:.0f}; dc lines={len(dc_lines)}; strip lines={len(strip_lines)}")
print(f"fixed={fixed:.0f} map_panel_h={map_panel_h:.0f}")
assert 180 <= map_panel_h <= 215, "map panel outside 180-215 target"

# ------------------------------------------------------------------- masthead

y = MARGIN
d.text((MARGIN, y), "THE WORLD IN ONE DAY", font=f_title, fill=INK)
y += 53
d.text((MARGIN, y), "Friday, 4 December 2026", font=f_date, fill=RED)
side1 = "23 dated stories · six continents"
side2 = "actual results · a map · a date check"
d.text((MARGIN + CW - tw(side1, f_mast_side), y + 1), side1, font=f_mast_side, fill=NAVY)
d.text((MARGIN + CW - tw(side2, f_mast_side), y + 17), side2, font=f_mast_side, fill=TEAL)
y += 32
d.rectangle([MARGIN, y, MARGIN + CW, y + 3], fill=INK)
d.rectangle([MARGIN, y + 5, MARGIN + CW, y + 6.5], fill=INK)
y += 9

# ---------------------------------------------------------------------- strip

y += 6
d.rectangle([MARGIN, y, MARGIN + CW, y + strip_h], fill=NAVY)
draw_lines(MARGIN + 14, y + 8, strip_lines, f_strip, WHITE, 17, align="center", width=CW - 28)
y += strip_h

# ---------------------------------------------------------------------- leads

y += 6
lead_top = y
for i, (tag, color, head, _body) in enumerate(LEADS):
    x = MARGIN + i * (lead_w + 16)
    d.rectangle([x, y, x + lead_w, y + 3], fill=color)
    # gold star chip
    d.polygon(star_pts(x + 9, y + 12, 8, 3.4), fill=GOLD, outline=INK, width=1)
    d.text((x + 21, y + 5), tag, font=f_tag, fill=color)
    yy = draw_lines(x, y + 22, lead_h_lines[i], f_lead_h, INK, 28)
    draw_lines(x, yy + 2, lead_b_lines[i], f_lead_b, SOFT, 17)
    if i < 2:
        vx = x + lead_w + 8
        d.line([vx, lead_top + 2, vx, lead_top + lead_block_h - 4], fill=RULE, width=1)
y += lead_block_h

# ------------------------------------------------------------------------ map

y += 6
d.text((MARGIN, y), "WHERE FRIDAY HAPPENED", font=f_map_h, fill=INK)
leg = "lead story · 1–10 cards below"
leg_x = MARGIN + CW - tw(leg, f_map_legend)
d.polygon(star_pts(leg_x - 12, y + 8, 7, 3), fill=GOLD, outline=INK, width=1)
d.text((leg_x, y + 1), leg, font=f_map_legend, fill=GRAY)
y += 18
map_x, map_y, map_w, map_h = MARGIN, y, CW, map_panel_h
d.rectangle([map_x, map_y, map_x + map_w, map_y + map_h], fill=MAP_BG, outline=INK, width=1)

LAT_TOP, LAT_BOT = 80.0, -56.0


def proj(lon, lat):
    return (map_x + (lon + 180) / 360 * map_w,
            map_y + (LAT_TOP - lat) / (LAT_TOP - LAT_BOT) * map_h)


def proj_local(lon, lat):
    return ((lon + 180) / 360 * map_w,
            (LAT_TOP - lat) / (LAT_TOP - LAT_BOT) * map_h)


# graticule under the land
for glon in range(-150, 180, 30):
    gx, _ = proj(glon, 0)
    d.line([gx, map_y + 1, gx, map_y + map_h - 1], fill=GRAT, width=1)
for glat in range(-30, 61, 30):
    _, gy = proj(0, glat)
    d.line([map_x + 1, gy, map_x + map_w - 1, gy], fill=GRAT, width=1)

# filled continent polygons: rasterise the union on a mask so overlapping
# Eurasia polygons merge with one clean coastline and no internal edges.
from PIL import ImageChops, ImageFilter

mask = Image.new("L", (int(map_w), int(map_h)), 0)
md = ImageDraw.Draw(mask)
for poly in CONTINENTS:
    md.polygon([proj_local(lo, la) for lo, la in poly], fill=255)
land_img = Image.new("RGB", (int(map_w), int(map_h)), LAND)
img.paste(land_img, (int(map_x), int(map_y)), mask)
eroded = mask.filter(ImageFilter.MinFilter(3))
edge = ImageChops.subtract(mask, eroded)
edge_img = Image.new("RGB", (int(map_w), int(map_h)), LAND_EDGE)
img.paste(edge_img, (int(map_x), int(map_y)), edge)
d.rectangle([map_x, map_y, map_x + map_w, map_y + map_h], outline=INK, width=1)


def halo_text(x, y, text, f, fill, halo):
    for ox in (-2, -1, 0, 1, 2):
        for oy in (-2, -1, 0, 1, 2):
            if ox or oy:
                d.text((x + ox, y + oy), text, font=f, fill=halo)
    d.text((x, y), text, font=f, fill=fill)


# continent labels in open land/sea, clear of every marker
CONT_LABELS = [("N O R T H   A M E R I C A", -104, 52),
               ("S O U T H   A M E R I C A", -56, -18),
               ("A F R I C A", 19, 3),
               ("A S I A", 68, 50),
               ("A U S T R A L I A", 133, -25)]
for text, lo, la in CONT_LABELS:
    px, py = proj(lo, la)
    halo_text(px - tw(text, f_cont) / 2, py - 5, text, f_cont, CONT_LABEL, MAP_BG)

STARS = [("KYIV", 30.5, 50.4, 0, 0), ("KIM RETURNS", 124, 40, -22, -18),
         ("WASHINGTON", -77, 38.9, 0, 0)]
PINS = [(1, 140.7, -2.5, 0, 0), (2, 72.8, 19.1, 0, 0), (3, 127, 37.5, 17, 13),
        (4, 56.5, 26.5, 0, 0), (5, -56.2, -34.9, 0, 0), (6, 151.2, -33.9, -11, 1),
        (7, 151.2, -33.9, 12, 11), (8, 121, 14.6, 0, 0), (9, -0.1, 51.5, 0, 0),
        (10, 12.5, 41.9, 0, 0)]

for label, lo, la, dx, dy in STARS:
    px, py = proj(lo, la)
    mx, my = px + dx, py + dy
    if (dx, dy) != (0, 0):
        d.line([px, py, mx, my], fill=INK, width=1)
        d.ellipse([px - 2, py - 2, px + 2, py + 2], fill=INK)
    d.polygon(star_pts(mx, my, 11, 4.6), fill=GOLD, outline=INK, width=1)
    if label == "KYIV":
        lx, ly = mx + 14, my - 16
    elif label == "WASHINGTON":
        lx, ly = mx + 14, my - 6
    else:  # KIM RETURNS: label west of the offset star, over open land
        lx, ly = mx - tw(label, f_star_label) - 14, my - 5
    halo_text(lx, ly, label, f_star_label, INK, MAP_BG)

for n, lo, la, dx, dy in PINS:
    px, py = proj(lo, la)
    mx, my = px + dx, py + dy
    if (dx, dy) != (0, 0):
        d.line([px, py, mx, my], fill=RED, width=1)
        d.ellipse([px - 1.8, py - 1.8, px + 1.8, py + 1.8], fill=RED)
    r = 9.5
    d.ellipse([mx - r, my - r, mx + r, my + r], fill=RED, outline=WHITE, width=2)
    s = str(n)
    d.text((mx - tw(s, f_pin) / 2, my - 7.5), s, font=f_pin, fill=WHITE)
y += map_panel_h

# ---------------------------------------------------------------------- cards

y += 6
for idx, (n, tag, color, _h, _b) in enumerate(CARDS):
    col, row = idx % 5, idx // 5
    x = MARGIN + col * (card_w + 6)
    cy = y + row * (card_h + 6)
    d.rectangle([x, cy, x + card_w, cy + card_h], fill=CARD_BG, outline=RULE, width=1)
    d.rectangle([x, cy, x + card_w, cy + 3], fill=color)
    # number chip
    d.rounded_rectangle([x + 6, cy + 5, x + 26, cy + 21], radius=4, fill=RED)
    s = str(n)
    d.text((x + 16 - tw(s, f_chip) / 2, cy + 6.5), s, font=f_chip, fill=WHITE)
    d.text((x + 30, cy + 7.5), tag, font=f_card_tag, fill=color)
    yy = draw_lines(x + 6, cy + 24, card_h_lines[idx], f_card_h, INK, 19)
    draw_lines(x + 6, yy + 2, card_b_lines[idx], f_card_b, SOFT, 15)
y += card_h * 2 + 6

# ---------------------------------------------------------------------- brief

y += 6
d.text((MARGIN, y), "AROUND THE WORLD IN BRIEF", font=f_brief_h, fill=INK)
hx = MARGIN + tw("AROUND THE WORLD IN BRIEF", f_brief_h) + 10
d.line([hx, y + 8, MARGIN + CW, y + 8], fill=RULE, width=1)
y += 19
for left, right, nlines in brief_rows:
    for col, lines in enumerate((left, right)):
        x = MARGIN + col * (brief_col_w + 24)
        for li, (prefix, text) in enumerate(lines):
            ly = y + li * 15.5
            if prefix:
                d.text((x, ly), prefix, font=f_brief_b, fill=NAVY)
                d.text((x + tw(prefix, f_brief_b), ly), text, font=f_brief, fill=SOFT)
            else:
                d.text((x + 12, ly), text, font=f_brief, fill=SOFT)
    y += nlines * 15.5 + 3

# ----------------------------------------------------------------- date check

y += 6
d.rectangle([MARGIN, y, MARGIN + CW, y + dc_h], fill=DARK)
# first line: amber label + white remainder
label = "DATE CHECK"
rest0 = dc_lines[0][len(label):]
d.text((MARGIN + 12, y + 8), label, font=f_dc_b, fill=AMBER)
d.text((MARGIN + 12 + tw(label, f_dc_b), y + 8), rest0, font=f_dc, fill=WHITE)
for i, ln in enumerate(dc_lines[1:], start=1):
    d.text((MARGIN + 12, y + 8 + i * 15), ln, font=f_dc, fill=WHITE)
y += dc_h

# --------------------------------------------------------------------- footer

y += 6
draw_lines(MARGIN, y, foot_lines, f_foot, GRAY, 15, align="center", width=CW)
y += foot_h

print(f"final y={y:.0f} (limit {H - MARGIN})")
assert y <= H - MARGIN + 2, "page overflow"

img.save(OUT, optimize=True)
size = os.path.getsize(OUT)
print(f"saved {OUT}: {img.size[0]}x{img.size[1]}, {size} bytes")
if size > 1048576:
    q = img.quantize(colors=256, method=Image.MEDIANCUT)
    q.save(OUT, optimize=True)
    print(f"quantized -> {os.path.getsize(OUT)} bytes")
