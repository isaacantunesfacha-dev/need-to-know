"""Builds assets/GinaPixel.ttf from the bitmap glyphs below. Standard library only.

The letters extend the lettering in the original "hi, I'm Gina." drawing.
One bitmap pixel is 1/16 em, so 32, 48, 64 and 80px sizes stay on the pixel grid.
Run: python3 tools/build-pixel-font.py
"""
import struct
from pathlib import Path

PX, EM, ASC, DESC = 64, 1024, 12, 4
# "character  first row": rows from there down. Row 10 sits on the baseline. "xN" repeats a row.
GLYPHS = {
 'a 4': '.####.. #....#. .....#. .#####. #....#. #...##. .###.##',
 'b 0': '##..... .#.....x3 .#.###. .##...# .#....#x3 .##...# ##.###.',
 'c 4': '.####. #....# #.....x3 #....# .####.',
 'd 0': '....##. .....#.x3 .###.#. #...##. #....#.x3 #...##. .###.##',
 'e 4': '.####. #....#x2 ###### #..... #....# .####.',
 'f 0': '..###. .#...# .#....x2 ####.. .#....x5 ####..',
 'g 4': '.###.## #...##. #....#.x3 #...##. .###.#. .....#. #....#. .####..',
 'h 0': '##..... .#.....x3 .#.##.. .##..#. .#...#.x4 ###.###',
 'i 1': '.#. ...x2 ##. .#.x5 ###',
 'j 1': '...# ....x2 ..## ...#x7 #..# .##.',
 'k 0': '##..... .#.....x3 .#..### .#..#.. .#.#... .##.... .#.#... .#..#.. ###.###',
 'l 0': '##. .#.x9 ###',
 'm 4': '##.#..#.. .##.##.#. .#..#..#.x4 ###.##.##',
 'n 4': '##.##.. .##..#. .#...#.x4 ###.###',
 'o 4': '.####. #....#x5 .####.',
 'p 4': '##.###. .##...# .#....#x3 .##...# .#.###. .#.....x2 ###....',
 'q 4': '.###.## #...##. #....#.x3 #...##. .###.#. .....#.x2 ....###',
 'r 4': '##.##. .##..# .#....x4 ####..',
 's 4': '.####. #....# #..... .####. .....# #....# .####.',
 't 1': '.#....x3 #####. .#....x4 .#...# ..###.',
 'u 4': '##..##. .#...#.x4 .#..##. ..##.##',
 'v 4': '###.### .#...#.x2 ..#.#..x3 ...#...',
 'w 4': '###...### .#.....#. .#..#..#.x2 ..#.#.#..x2 ...#.#...',
 'x 4': '###.### .#...#. ..#.#.. ...#... ..#.#.. .#...#. ###.###',
 'y 4': '###.### .#...#.x2 ..#.#..x2 ...#...x2 ..#.... .#..... ##.....',
 'z 4': '###### #...#. ...#.. ..#... .#.... #....# ######',
 'A 0': '....#.... ...#.#...x3 ..#...#..x2 ..#####.. .#.....#.x3 ###...###',
 'B 0': '######. .#....#x4 .#####. .#....#x4 ######.',
 'C 0': '..####.# .#....## #......# #.......x5 #......# .#....#. ..####..',
 'D 0': '#####.. .#...#. .#....#x7 .#...#. #####..',
 'E 0': '####### .#....#x2 .#..... .#..#.. .####.. .#..#.. .#..... .#....#x2 #######',
 'F 0': '####### .#....#x2 .#..... .#..#.. .####.. .#..#.. .#.....x3 ###....',
 'G 0': '..####.# .#....## #......# #.......x3 #...#### #.....#.x2 .#....#. ..####..',
 'H 0': '###.### .#...#.x4 .#####. .#...#.x4 ###.###',
 'I 0': '##### ..#..x9 #####',
 'J 0': '..##### ....#..x7 #...#..x2 .###...',
 'K 0': '###.### .#...#. .#..#.. .#.#... .##....x2 .#.#... .#..#..x2 .#...#. ###.###',
 'L 0': '###.... .#.....x7 .#....#x2 #######',
 'M 0': '##.....## .##...##.x2 .#.#.#.#.x2 .#..#..#.x2 .#.....#.x3 ###...###',
 'N 0': '##...### .#....#. .##...#.x2 .#.#..#.x2 .#..#.#.x2 .#...##.x2 ###...#.',
 'O 0': '..###.. .#...#. #.....#x7 .#...#. ..###..',
 'P 0': '######. .#....#x4 .#####. .#.....x4 ###....',
 'Q 0': '..###.. .#...#. #.....#x7 .#...#. ..###.. ...##.. .....##',
 'R 0': '######.. .#....#.x4 .#####.. .#..#...x2 .#...#..x2 ###...##',
 'S 0': '.####.# #....## #.....# #...... .#..... ..###.. .....#. ......# #.....# ##....# #.####.',
 'T 0': '####### #..#..#x2 ...#...x7 .#####.',
 'U 0': '###.### .#...#.x9 ..###..',
 'V 0': '###...### .#.....#.x3 ..#...#..x3 ...#.#...x3 ....#....',
 'W 0': '###...### .#.....#.x3 .#..#..#.x3 .#.#.#.#.x3 ..#...#..',
 'X 0': '###.### .#...#.x2 ..#.#..x2 ...#... ..#.#..x2 .#...#.x2 ###.###',
 'Y 0': '###.### .#...#.x2 ..#.#..x2 ...#...x5 ..###..',
 'Z 0': '####### #.....# #....#. ....#..x2 ...#... ..#....x2 .#....# #.....# #######',
 '0 0': '.####. #....#x9 .####.',
 '1 0': '..#.. .##.. #.#.. ..#..x7 #####',
 '2 0': '.####. #....#x2 .....# ....#. ...#.. ..#... .#.... #..... #....# ######',
 '3 0': '.####. #....# .....#x3 ..###. .....#x3 #....# .####.',
 '4 0': '....##. ...#.#.x2 ..#..#.x2 .#...#. #....#. ####### .....#.x2 ....###',
 '5 0': '###### #.....x3 #.###. ##...# .....#x3 #....# .####.',
 '6 0': '..###. .#...# #.....x2 #.###. ##...# #....#x4 .####.',
 '7 0': '###### #....# .....# ....#.x2 ...#..x3 ..#...x3',
 '8 0': '.####. #....#x4 .####. #....#x4 .####.',
 '9 0': '.####. #....#x4 #...## .###.# .....#x2 #...#. .###..',
 '. 9': '##x2', ', 9': '.#x3 #.', "' 0": '##x2 .# #.', '\u2019 0': '##x2 .# #.',
 '? 0': '.####. #....#x2 .....# ....#. ...#.. ..#...x2 ...... ..##..x2',
 '! 0': '##x8 .. ##x2', '- 7': '#####', ': 5': '##x2 ..x2 ##x2', '/ 0': '....#x2 ...#.x3 ..#..x2 .#...x2 #....x2',
}

def bitmap(spec):
    rows = []
    for part in spec.split():
        row, _, n = part.partition('x')
        rows += [row] * int(n or 1)
    assert len({len(r) for r in rows}) == 1, spec
    return rows

def outline(cells):
    """Trace the filled cells into closed rectilinear contours, so no seams show between pixels."""
    edges = {}
    for x, y in cells:
        for a, b, other in (((x, y), (x, y+1), (x-1, y)), ((x, y+1), (x+1, y+1), (x, y+1)),
                            ((x+1, y+1), (x+1, y), (x+1, y)), ((x+1, y), (x, y), (x, y-1))):
            if other not in cells:
                edges.setdefault(a, []).append(b)
    loops = []
    while edges:
        start = here = next(iter(edges)); loop = []; way = None
        while True:
            options = edges[here]
            # At a corner shared by two diagonal pixels, turn so each pixel closes its own loop.
            pick = 0
            if len(options) > 1 and way:
                turn = (way[1], -way[0])
                pick = next((i for i, p in enumerate(options) if (p[0]-here[0], p[1]-here[1]) == turn), 0)
            there = options.pop(pick)
            if not options: del edges[here]
            step = (there[0]-here[0], there[1]-here[1])
            if step != way: loop.append(here)
            way, here = step, there
            if here == start: break
        loops.append(loop)
    return loops

def pad(b): return b + b'\0' * (-len(b) % 4)

names, advances, glyf, loca, cmap = [], [], b'', [0], {}
bounds = []
def add(code, rows, top, advance):
    global glyf
    cells = {(x, 10 - top - i) for i, r in enumerate(rows) for x, c in enumerate(r) if c == '#'}
    if code is not None: cmap[code] = len(advances)
    advances.append(advance * PX)
    if cells:
        loops = outline(cells)
        pts = [(x*PX, y*PX) for l in loops for x, y in l]
        xs, ys = [p[0] for p in pts], [p[1] for p in pts]
        box = (min(xs), min(ys), max(xs), max(ys)); bounds.append(box)
        ends, n = [], -1
        for l in loops: n += len(l); ends.append(n)
        data = struct.pack('>hhhhh', len(loops), *box) + struct.pack(f'>{len(ends)}HH', *ends, 0)
        data += bytes([1]) * len(pts)
        for axis in (0, 1):
            last = 0
            for p in pts: data += struct.pack('>h', p[axis]-last); last = p[axis]
        glyf += pad(data)
    else: box = (0, 0, 0, 0)
    names.append(box); loca.append(len(glyf))

add(None, ['#####'] + ['#...#']*9 + ['#####'], 0, 6)
glyphs = {ord(' '): (['.'], 10, 5), 0xA0: (['.'], 10, 5)}
for key, spec in GLYPHS.items():
    ch, top = key.rsplit(' ', 1); rows = bitmap(spec)
    glyphs[ord(ch)] = (rows, int(top), len(rows[0]) + 1)
for code in sorted(glyphs): add(code, *glyphs[code])

N = len(advances)
box = (min(b[0] for b in bounds), min(b[1] for b in bounds), max(b[2] for b in bounds), max(b[3] for b in bounds))
codes = sorted(cmap)
segs = [(c, c, (cmap[c]-c) % 65536) for c in codes] + [(65535, 65535, 1)]
sc = len(segs); log = sc.bit_length()-1; sr = 2*2**log
sub = struct.pack('>HHHHHHH', 4, 16+8*sc, 0, sc*2, sr, log, sc*2-sr)
sub += struct.pack(f'>{sc}H', *(s[1] for s in segs)) + b'\0\0' + struct.pack(f'>{sc}H', *(s[0] for s in segs))
sub += struct.pack(f'>{sc}H', *(s[2] for s in segs)) + b'\0\0'*sc
name_rows = {0: 'Drawn for Gina by Isaac Antunes', 1: 'Gina Pixel', 2: 'Regular', 3: 'GinaPixel-1.0', 4: 'Gina Pixel', 5: 'Version 1.0', 6: 'GinaPixel-Regular'}
recs, store = b'', b''
for i, v in name_rows.items():
    raw = v.encode('utf-16-be'); recs += struct.pack('>HHHHHH', 3, 1, 0x409, i, len(raw), len(store)); store += raw
asc, desc = ASC*PX, -DESC*PX
maxpts = 400
tables = {
 b'OS/2': struct.pack('>HhHHHhhhhhhhhhhh10sIIII4sHHHhhhHHIIhhHHH', 4, sum(advances)//N, 400, 5, 0, 512, 512, 0, 128, 512, 512, 0, 384, 64, 320, 0,
    bytes(10), 1, 0, 0, 0, b'GINA', 0x40, codes[0], codes[-1], asc, desc, 0, asc, -desc, 1, 0, 7*PX, 11*PX, 0, 32, 1),
 b'cmap': struct.pack('>HHHHI', 0, 1, 3, 1, 12) + sub,
 b'glyf': glyf,
 b'head': struct.pack('>IIIIHHqqhhhhHHhhh', 0x10000, 0x10000, 0, 0x5F0F3CF5, 0b1011, EM, 0, 0, *box, 0, 16, 2, 1, 0),
 b'hhea': struct.pack('>IhhhHhhhhhhhhhhhH', 0x10000, asc, desc, 0, max(advances), 0, 0, box[2], 1, 0, 0, 0, 0, 0, 0, 0, N),
 b'hmtx': b''.join(struct.pack('>Hh', a, b[0]) for a, b in zip(advances, names)),
 b'loca': struct.pack(f'>{len(loca)}I', *loca),
 b'maxp': struct.pack('>IHHHHHHHHHHHHHH', 0x10000, N, maxpts, 20, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0),
 b'name': struct.pack('>HHH', 0, len(name_rows), 6+12*len(name_rows)) + recs + store,
 b'post': struct.pack('>IIhhIIIII', 0x30000, 0, -128, 64, 0, 0, 0, 0, 0),
}
def total(b): b = pad(b); return sum(struct.unpack(f'>{len(b)//4}I', b)) & 0xFFFFFFFF
n = len(tables); log = n.bit_length()-1; sr = 16*2**log
head = struct.pack('>IHHHH', 0x10000, n, sr, log, n*16-sr); offset = 12+16*n; body = b''; where = 0
for tag in sorted(tables):
    if tag == b'head': where = offset + len(body)
    head += struct.pack('>4sIII', tag, total(tables[tag]), offset+len(body), len(tables[tag])); body += pad(tables[tag])
font = bytearray(head + body)
font[where+8:where+12] = struct.pack('>I', (0xB1B0AFBA - total(bytes(font))) & 0xFFFFFFFF)
out = Path(__file__).resolve().parent.parent / 'assets' / 'GinaPixel.ttf'
out.write_bytes(font); print(out.name, len(font), 'bytes', N, 'glyphs')
