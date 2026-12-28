"""Shapes every ayah with the bundled Quran fonts and fails if any mark is missing or falls back to a placeholder.
Needs: pip install fonttools uharfbuzz"""
import glob, json, sys
import uharfbuzz as hb
from fontTools.ttLib import TTFont

def load(path):
    tt = TTFont(path)
    return hb.Font(hb.Face(hb.Blob.from_file_path(path))), tt.getGlyphOrder(), tt.getBestCmap()

main, imala = load("assets/fonts/UthmanicHafs_V22.ttf"), load("assets/fonts/UthmanicHafs_2011.otf")
bad = []
for path in sorted(glob.glob("src/content/quran/surah/*.json")):
    surah = json.load(open(path))
    for i, text in enumerate(surah["arabic"] + [surah["bismillah"] or ""]):
        font, order, cmap = imala if "\u065c" in text else main
        # A mark shown on its own circle was not understood by the font. U+2009 is one thin space, in 2:72.
        placeholder = {".notdef", "uni25CC"} | ({"uni06ED"} if font is imala[0] else {"uni065C"})
        buf = hb.Buffer(); buf.add_str(text.replace("\u2009", " ")); buf.direction, buf.script, buf.language = "rtl", "Arab", "ar"
        hb.shape(font, buf)
        if any(order[g.codepoint] in placeholder for g in buf.glyph_infos):
            bad.append(f"{surah['n']}:{i + 1}")
print("Not drawn correctly:", bad) if bad else print("Every ayah is drawn without a missing or placeholder glyph.")
sys.exit(bool(bad))
