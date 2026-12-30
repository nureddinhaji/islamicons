# /// script
# requires-python = "==3.13.*"
# dependencies = ["fonttools==4.69.1"]
# ///
"""Variable icon font with one weight axis; build.js and check-glyphs.js run it through uv.

font.py build <font.ttf>   reads {units_per_em, masters, icons, names} as JSON on stdin and writes the font
font.py outlines <font.ttf>   reads [weight, ...] on stdin and prints {weight: {codepoint: {width, d}}}
"""

import json
import math
import sys
import xml.etree.ElementTree as ET
from array import array
from dataclasses import dataclass
from itertools import pairwise

from fontTools.fontBuilder import FontBuilder
from fontTools.misc.bezierTools import calcCubicParameters
from fontTools.pens.recordingPen import RecordingPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.svgLib.path import parse_path
from fontTools.svgLib.path.shapes import PathBuilder
from fontTools.ttLib import TTFont, newTable
from fontTools.ttLib.tables import ttProgram
from fontTools.ttLib.tables._g_l_y_f import Glyph, GlyphCoordinates
from fontTools.ttLib.tables.TupleVariation import TupleVariation
from fontTools.varLib.instancer import instantiateVariableFont

GRID = 24
OVERLAP_SIMPLE = 0x40
MAX_TURN = math.radians(32)
# In grid units: 0.01 is a hundredth of a pixel at 24 px.
CURVE_TOLERANCE = 0.01
SMOOTH_JOIN = 0.9995
# fontTools leaves the outline of a circle open; round ends would then fill the hole of a small ring.
CLOSED_SHAPES = {"circle", "ellipse", "rect", "polygon"}
# Seconds since 1904, fixed so the same icons always give the same bytes (2026-12-30).
TIMESTAMP = 3881433600


@dataclass(frozen=True)
class Master:
    stroke: float
    weight: float
    scale: float
    offset: float

    def place(self, point):
        """Font units of an outline point, y up."""
        (x, y), (normal_x, normal_y), _ = point
        distance = self.stroke / 2
        return (
            x * self.scale + self.offset + normal_x * distance,
            GRID - (y * self.scale + self.offset + normal_y * distance),
        )


@dataclass(frozen=True)
class Piece:
    """A line or one quadratic turning one way. Only a curve has a control point."""

    start: tuple
    control: tuple | None
    end: tuple
    start_tangent: tuple
    end_tangent: tuple


def cross(a, b):
    return a[0] * b[1] - a[1] * b[0]


def dot(a, b):
    return a[0] * b[0] + a[1] * b[1]


def minus(a, b):
    return (a[0] - b[0], a[1] - b[1])


def unit(vector):
    length = math.hypot(*vector)
    return (vector[0] / length, vector[1] / length) if length > 1e-9 else (1.0, 0.0)


def normal_of(tangent, side):
    return (-tangent[1] * side, tangent[0] * side)


def lerp(a, b, t):
    return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)


def meeting_point(start, end, start_tangent, end_tangent):
    turn = cross(start_tangent, end_tangent)
    if abs(turn) < 1e-3:
        return lerp(start, end, 0.5)
    along = cross(minus(end, start), end_tangent) / turn
    return (start[0] + start_tangent[0] * along, start[1] + start_tangent[1] * along)


def read_shapes(art):
    """[(is_filled, [(segments, is_closed)])] on the drawing grid; a segment is a line (2 points) or a cubic (4)."""
    shapes = []
    for element in ET.fromstring(f"<svg>{art}</svg>"):
        builder = PathBuilder()
        builder.add_path_from_element(element)
        subpaths = []
        for path in builder.paths:
            pen = RecordingPen()
            parse_path(path, pen)
            subpaths += [(segments, is_closed or element.tag in CLOSED_SHAPES) for segments, is_closed in read_subpaths(pen.value)]
        shapes.append((element.get("fill") == "currentColor", subpaths))
    return shapes


def read_subpaths(commands):
    subpaths = []
    start = position = None
    segments = []
    for command, points in commands:
        if command == "moveTo":
            start = position = points[0]
            segments = []
        elif command == "lineTo":
            if points[0] != position or not segments:
                segments.append((position, points[0]))
            position = points[0]
        elif command == "curveTo":
            segments.append((position, *points))
            position = points[-1]
        elif command == "qCurveTo":
            control, end = points
            segments.append((position, lerp(position, control, 2 / 3), lerp(end, control, 2 / 3), end))
            position = end
        elif command in ("closePath", "endPath"):
            is_closed = command == "closePath"
            if is_closed and math.dist(position, start) > 1e-6:
                segments.append((position, start))
            subpaths.append((segments, is_closed))
            position = start
    return subpaths


def split_line(start, end):
    tangent = unit(minus(end, start))
    return [Piece(start, None, end, tangent, tangent)]


def split_cubic(segment):
    a, b, c, d = calcCubicParameters(*segment)

    def point_at(t):
        return tuple(((a[i] * t + b[i]) * t + c[i]) * t + d[i] for i in (0, 1))

    def derivative_at(t):
        return tuple((3 * a[i] * t + 2 * b[i]) * t + c[i] for i in (0, 1))

    def tangent_at(t):
        derivative = derivative_at(t)
        if math.hypot(*derivative) < 1e-6:
            derivative = derivative_at(t + 1e-3 if t < 0.5 else t - 1e-3)
        return unit(derivative)

    def bend_at(t):
        return cross(derivative_at(t), tuple(6 * a[i] * t + 2 * b[i] for i in (0, 1)))

    def is_close(start_t, end_t):
        start, end = point_at(start_t), point_at(end_t)
        control = meeting_point(start, end, tangent_at(start_t), tangent_at(end_t))
        curve = [lerp(lerp(start, control, k / 40), lerp(control, end, k / 40), k / 40) for k in range(41)]
        return all(
            min(distance_to_line(point_at(start_t + (end_t - start_t) * k / 4), *line) for line in pairwise(curve))
            < CURVE_TOLERANCE
            for k in (1, 2, 3)
        )

    steps = 64
    tangents = [tangent_at(i / steps) for i in range(steps + 1)]
    turn = sum(abs(math.atan2(cross(u, v), dot(u, v))) for u, v in pairwise(tangents))
    count = max(1, math.ceil(turn / MAX_TURN))
    cuts = {i / count for i in range(count + 1)}
    for i in range(steps):
        before, after = bend_at(i / steps), bend_at((i + 1) / steps)
        if before * after < 0:
            cuts.add((i + before / (before - after)) / steps)
    cuts = sorted(cuts)
    i = 0
    while i < len(cuts) - 1:
        if cuts[i + 1] - cuts[i] > 0.02 and not is_close(cuts[i], cuts[i + 1]):
            cuts.insert(i + 1, (cuts[i] + cuts[i + 1]) / 2)
        else:
            i += 1
    pieces = []
    for start_t, end_t in pairwise(cuts):
        if end_t - start_t < 1e-4:
            continue
        start, end = point_at(start_t), point_at(end_t)
        tangents = tangent_at(start_t), tangent_at(end_t)
        pieces.append(Piece(start, meeting_point(start, end, *tangents), end, *tangents))
    return pieces


def distance_to_line(point, start, end):
    along = minus(end, start)
    length = dot(along, along)
    t = max(0, min(1, dot(minus(point, start), along) / length)) if length else 0
    return math.dist(point, lerp(start, end, t))


# An outline point is (centre, normal, is_on_curve), and Master.place pushes it out along the normal by half the stroke.
def side_outline(pieces, side, is_closed):
    """One side of a stroke. On a bend tighter than half the stroke it crosses itself, just as in browsers."""
    outline = []
    for i, piece in enumerate(pieces):
        start_normal, end_normal = normal_of(piece.start_tangent, side), normal_of(piece.end_tangent, side)
        outline.append((piece.start, start_normal, True))
        if piece.control is not None:
            stretch = 1 / (1 + dot(start_normal, end_normal))
            control_normal = tuple((start_normal[k] + end_normal[k]) * stretch for k in (0, 1))
            outline.append((piece.control, control_normal, False))
        end = (piece.end, end_normal, True)
        if i == len(pieces) - 1 and not is_closed:
            outline.append(end)
            break
        following = pieces[(i + 1) % len(pieces)]
        turn = cross(piece.end_tangent, following.start_tangent)
        cosine = dot(piece.end_tangent, following.start_tangent)
        if cosine >= SMOOTH_JOIN:
            continue
        outline.append(end)
        # A line that turns straight back counts as a left turn, so one side takes the round join.
        is_left = turn > 0 or (turn == 0 and cosine < 0)
        if is_left == (side > 0):
            outline.append((piece.end, (0, 0), True))
        else:
            outline += round_join(piece.end, end_normal, math.copysign(math.acos(max(-1, cosine)), side * -1))
    return outline


def round_join(centre, normal, turn):
    """The points strictly between the two ends of an arc around `centre`, which starts at `normal`."""
    count = max(1, math.ceil(abs(turn) / (math.pi / 4) - 1e-9))
    step = turn / count
    angle = math.atan2(normal[1], normal[0])
    stretch = 1 / math.cos(step / 2)
    points = []
    for i in range(count):
        middle = angle + step * (i + 0.5)
        points.append((centre, (math.cos(middle) * stretch, math.sin(middle) * stretch), False))
        if i < count - 1:
            end = angle + step * (i + 1)
            points.append((centre, (math.cos(end), math.sin(end)), True))
    return points


def signed_area(contour):
    return sum(cross(contour[i - 1][0], contour[i][0]) for i in range(len(contour))) / 2


def reverse(contour):
    return contour[:1] + contour[:0:-1]


def outline_icon(art):
    """The contours of one icon, clockwise as TrueType asks, so strokes that overlap add up."""
    contours = []
    for is_filled, subpaths in read_shapes(art):
        fills = []
        for segments, is_closed in subpaths:
            pieces = [piece for s in segments for piece in (split_line(*s) if len(s) == 2 else split_cubic(s))]
            left, right = side_outline(pieces, 1, is_closed), side_outline(pieces, -1, is_closed)
            if is_closed:
                contours += [left, reverse(right)]
            else:
                first, last = pieces[0], pieces[-1]
                end_cap = round_join(last.end, normal_of(last.end_tangent, 1), -math.pi)
                start_cap = round_join(first.start, normal_of(first.start_tangent, -1), -math.pi)
                contours.append([*left, *end_cap, *reversed(right), *start_cap])
            if is_filled:
                fill = []
                for piece in pieces:
                    fill.append((piece.start, (0, 0), True))
                    if piece.control is not None:
                        fill.append((piece.control, (0, 0), False))
                fills.append(fill)
        # Turned together, so a hole inside a filled shape stays a hole.
        contours += fills if sum(map(signed_area, fills)) < 0 else map(reverse, fills)
    return [reverse(contour) for contour in contours]


def coordinates_at(contours, master, unit_size):
    return [
        (round(x * unit_size), round(y * unit_size))
        for contour in contours
        for x, y in (master.place(point) for point in contour)
    ]


def make_glyph(contours, coordinates):
    glyph = Glyph()
    glyph.numberOfContours = len(contours)
    glyph.endPtsOfContours = []
    total = 0
    for contour in contours:
        total += len(contour)
        glyph.endPtsOfContours.append(total - 1)
    glyph.coordinates = GlyphCoordinates(coordinates)
    glyph.flags = array("B", [is_on_curve for contour in contours for _, _, is_on_curve in contour])
    glyph.flags[0] |= OVERLAP_SIMPLE
    glyph.program = ttProgram.Program()
    glyph.program.fromBytecode(b"")
    return glyph


def make_variations(contours, masters, default, unit_size):
    """Centre and half stroke both move linearly with the stroke, so one master at each end is exact."""
    base = coordinates_at(contours, default, unit_size)
    phantom_points = [(0, 0)] * 4
    variations = []
    for master, support in ((masters[0], (-1, -1, 0)), (masters[-1], (0, 1, 1))):
        deltas = [minus(p, q) for p, q in zip(coordinates_at(contours, master, unit_size), base)]
        variations.append(TupleVariation({"wght": support}, deltas + phantom_points))
    return variations


def build(path, source):
    units_per_em = source["units_per_em"]
    unit_size = units_per_em / GRID
    masters = [Master(**master) for master in source["masters"]]
    default = next(master for master in masters if master.weight == source["default_weight"])
    icons = source["icons"]
    order = [".notdef", "space", *(icon["name"] for icon in icons)]

    font = FontBuilder(units_per_em, isTTF=True)
    font.font.recalcTimestamp = False
    font.updateHead(created=TIMESTAMP, modified=TIMESTAMP)
    font.setupGlyphOrder(order)
    font.setupCharacterMap({0x20: "space", **{icon["codepoint"]: icon["name"] for icon in icons}})
    glyphs = {name: TTGlyphPen(None).glyph() for name in order[:2]}
    variations = {name: [] for name in order[:2]}
    for icon in icons:
        contours = outline_icon(icon["art"])
        glyphs[icon["name"]] = make_glyph(contours, coordinates_at(contours, default, unit_size))
        variations[icon["name"]] = make_variations(contours, masters, default, unit_size)
    font.setupGlyf(glyphs)
    glyf = font.font["glyf"]
    font.setupHorizontalMetrics({name: (units_per_em, getattr(glyf[name], "xMin", 0)) for name in order})
    font.setupHorizontalHeader(ascent=units_per_em, descent=0, lineGap=0)
    font.setupOS2(
        sTypoAscender=units_per_em,
        sTypoDescender=0,
        sTypoLineGap=0,
        usWinAscent=units_per_em,
        usWinDescent=0,
        fsSelection=0xC0,
        version=4,
    )
    font.setupNameTable(source["names"])
    font.setupPost(keepGlyphNames=False)
    font.setupFvar([("wght", masters[0].weight, default.weight, masters[-1].weight, "Weight")], [])
    gvar = newTable("gvar")
    gvar.version = 1
    gvar.reserved = 0
    gvar.variations = variations
    font.font["gvar"] = gvar
    font.save(path)


def outlines(path, weights):
    result = {}
    for weight in weights:
        font = instantiateVariableFont(TTFont(path), {"wght": weight})
        glyph_set = font.getGlyphSet()
        result[weight] = {}
        for codepoint, name in font.getBestCmap().items():
            pen = SVGPathPen(glyph_set)
            glyph_set[name].draw(pen)
            result[weight][codepoint] = {"width": glyph_set[name].width, "d": pen.getCommands()}
    return result


if __name__ == "__main__":
    command, font_path = sys.argv[1:]
    if command == "build":
        build(font_path, json.load(sys.stdin))
    elif command == "outlines":
        json.dump(outlines(font_path, json.load(sys.stdin)), sys.stdout)
    else:
        sys.exit(f"unknown command: {command}")
