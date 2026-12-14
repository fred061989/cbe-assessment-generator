# Makes the small paper fonts (public/fonts/ElimuSerif-*.ttf) from Liberation Serif.
# Keeps the letters papers use (Latin with accents, Greek, maths signs, arrows, ticks), drops other
# alphabets and the screen hinting. Fonts were about 214 KB each to download; now about 65 KB.
# Liberation Serif is under the SIL Open Font License with "Liberation" as a Reserved Font Name,
# so the changed copy has its own name, Elimu Serif. Run: pip install fonttools && python3 scripts/subset-fonts.py
from fontTools import subset
from fontTools.ttLib import TTFont

RANGES = "U+0000-036F,U+0370-03FF,U+1E00-1EFF,U+2000-206F,U+2070-209F,U+20A0-20CF,U+2100-218F,U+2190-21FF,U+2200-22FF,U+2300-23FF,U+2460-24FF,U+2500-25FF,U+2600-26FF,U+2700-27BF,U+FB00-FB06,U+FFFD"
STYLES = {"Regular": "Regular", "Bold": "Bold", "Italic": "Italic", "BoldItalic": "Bold Italic"}
for f, style in STYLES.items():
    src, out = f"public/fonts/LiberationSerif-{f}.ttf", f"public/fonts/ElimuSerif-{f}.ttf"
    opts = subset.Options()
    opts.layout_features = ["*"]
    opts.hinting = False
    opts.desubroutinize = True
    opts.name_IDs = ["*"]
    font = TTFont(src)
    sub = subset.Subsetter(opts)
    sub.populate(unicodes=subset.parse_unicodes(RANGES))
    sub.subset(font)
    names = {1: "Elimu Serif", 2: style, 3: f"Elimu Serif {style}", 4: f"Elimu Serif {style}", 6: f"ElimuSerif-{f}", 16: "Elimu Serif", 17: style}
    table = font["name"]
    for rec in list(table.names):
        if rec.nameID in (1, 3, 4, 6, 16, 17, 18, 21, 22):
            table.removeNames(nameID=rec.nameID)
    for nid, val in names.items():
        table.setName(val, nid, 3, 1, 0x409)
        table.setName(val, nid, 1, 0, 0)
    table.setName("Elimu Serif is a modified version of Liberation Serif (fewer letters, no hinting), made for Elimu AI.", 10, 3, 1, 0x409)
    font.save(out)
    print(out)
