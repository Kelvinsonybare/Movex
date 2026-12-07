"""Print SVG path data for text set in Archivo Black: outline.py TEXT X BASELINE SIZE [TRACKING] -> JSON {d, width}."""
import json, sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

font = TTFont("node_modules/@fontsource/archivo-black/files/archivo-black-latin-400-normal.woff")
cmap = font.getBestCmap(); gs = font.getGlyphSet(); upm = font["head"].unitsPerEm
kern = {}
if "GPOS" in font:  # simple pair kerning from GPOS PairPos format 1 (good enough for a wordmark)
    for lookup in font["GPOS"].table.LookupList.Lookup:
        for st in lookup.SubTable:
            st = getattr(st, "ExtSubTable", st)
            if getattr(st, "Format", None) == 1 and hasattr(st, "PairSet"):
                for first, ps in zip(st.Coverage.glyphs, st.PairSet):
                    for pvr in ps.PairValueRecord:
                        v = getattr(pvr.Value1, "XAdvance", 0) if pvr.Value1 else 0
                        if v: kern[(first, pvr.SecondGlyph)] = v

def outline(text, x, base, size):
    s = size / upm; pen_x = x; d = []; prev = None
    for ch in text:
        g = cmap[ord(ch)]
        if prev: pen_x += kern.get((prev, g), 0) * s
        p = SVGPathPen(gs)
        gs[g].draw(TransformPen(p, (s, 0, 0, -s, pen_x, base)))
        d.append(p.getCommands())
        pen_x += gs[g].width * s + TRACK; prev = g
    import re
    joined = re.sub(r"-?\d+\.\d+", lambda m: f"{float(m.group()):.2f}".rstrip("0").rstrip("."), " ".join(d))
    return {"d": joined, "width": pen_x - x}

text, x, base, size = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), float(sys.argv[4]); TRACK = float(sys.argv[5]) if len(sys.argv) > 5 else 0
print(json.dumps(outline(text, x, base, size)))
