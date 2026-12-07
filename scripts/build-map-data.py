# Builds lib/mapData.js from Natural Earth (public domain) GeoJSON files.
# Run: python3 scripts/build-map-data.py <folder with the Natural Earth GeoJSON files> lib/mapData.js  (needs shapely)
# Files: ne_50m_admin_0_countries, ne_50m_lakes, ne_10m_lakes, ne_50m_rivers_lake_centerlines, ne_10m_rivers_lake_centerlines
# from github.com/nvkelso/natural-earth-vector (geojson folder).
import json, sys
from shapely.geometry import shape, box, mapping
from shapely.ops import unary_union
NE = sys.argv[1]; OUT = sys.argv[2]
load = lambda f: json.load(open(f"{NE}/{f}.geojson"))
C50 = load("ne_50m_admin_0_countries"); L50 = load("ne_50m_lakes"); L10 = load("ne_10m_lakes")
R50 = load("ne_50m_rivers_lake_centerlines"); R10 = load("ne_10m_rivers_lake_centerlines")

def rings(geom, tol, min_area=0.0, keep_largest=True):
    g = geom.simplify(tol, preserve_topology=True)
    polys = list(g.geoms) if g.geom_type == "MultiPolygon" else [g] if g.geom_type == "Polygon" else []
    big = max(polys, key=lambda p: p.area) if polys else None
    out = []
    for p in polys:
        if p.area < min_area and not (keep_largest and p is big): continue
        out.append(flat(p.exterior.coords))
    return out
def lines(geom, tol):
    g = geom.simplify(tol)
    ls = list(g.geoms) if g.geom_type == "MultiLineString" else [g]
    return [flat(l.coords) for l in ls if len(l.coords) >= 2]
def flat(coords):
    a = []
    for x, y in coords: a += [round(x * 100), round(y * 100)]
    return a

EXTRA = {"Democratic Republic of the Congo": {"drc", "dr congo"}, "Republic of the Congo": {"congo brazzaville"}, "Eswatini": {"swaziland"}, "Ivory Coast": {"cote d'ivoire"}, "Cape Verde": {"cabo verde"}}
def countries(bbox, tol, min_area, only_africa):
    by = {}
    for f in C50["features"]:
        p = f["properties"]; name = p.get("NAME_EN") or p["ADMIN"]
        if p["ADMIN"] == "Somaliland": name = "Somalia"  # shown as one country, as on Kenyan school maps
        alias = {x.lower() for x in (p["ADMIN"], p["NAME"], name) if x} | EXTRA.get(name, set())
        g = shape(f["geometry"])
        if not g.intersects(bbox): continue
        africa = p["CONTINENT"] == "Africa"
        if only_africa and not africa and name not in ("Mauritius", "Seychelles", "Cabo Verde", "Comoros", "São Tomé and Principe"): africa = False
        by.setdefault(name, {"g": [], "a": set(), "africa": africa or p["CONTINENT"] == "Seven seas (open ocean)" and p["ADMIN"] in ("Mauritius", "Seychelles")})["g"].append(g.intersection(bbox.buffer(2)))
        by[name]["a"] |= alias
    out = []
    for name, v in by.items():
        g = unary_union(v["g"])
        r = rings(g, tol, min_area)
        a = sorted(x for x in v["a"] if x != name.lower())
        if r: out.append({"n": name, "af": bool(v["africa"]), **({"a": a} if a else {}), "r": r})
    return out

def pick(feats, names, bbox, tol, kind):
    out = []
    for f in feats["features"]:
        n = f["properties"].get("name")
        if n in names:
            g = shape(f["geometry"]).intersection(bbox)
            if g.is_empty: continue
            out.append({"n": names[n], "r": rings(g, tol, 0, True) if kind == "lake" else lines(g, tol)})
    # merge same names
    m = {}
    for o in out: m.setdefault(o["n"], []).extend(o["r"])
    return [{"n": k, "r": v} for k, v in m.items()]

AF = box(-19, -36, 53, 38.5)
af_lakes = {n: n for n in ["Lake Victoria", "Lake Tanganyika", "Lake Malawi", "Lake Volta", "Lake Turkana", "Lake Albert", "Lake Kariba", "Lake Nasser", "Lake Tana", "Lake Kivu", "Lake Edward", "Lake Kyoga", "Lake Rukwa", "Lake Chad", "Lake Bangweulu"]}
af_lakes["Lac Moeru"] = "Lake Mweru"
nile = ["Nile", "El Bahr el Abyad", "Bahr el Jebel", "Albert Nile", "Victoria Nile", "Damietta Branch", "Rosetta Branch"]
af_rivers = {**{n: "River Nile" for n in nile}, "El Bahr el Azraq": "Blue Nile", "Abay": "Blue Nile", "Congo": "River Congo", "Lualaba": "River Congo",
  "Niger": "River Niger", "Benue": "River Benue", "Bénoué": "River Benue", "Zambezi": "River Zambezi", "Orange": "River Orange", "Limpopo": "River Limpopo",
  "Volta": "River Volta", "Sénégal": "River Senegal", "Ubangi": "River Ubangi", "Atbara": "River Atbara", "Jubba": "River Jubba", "Kasai": "River Kasai", "Okavango": "River Okavango", "Cubango": "River Okavango"}
af_geoms = [shape(f["geometry"]) for f in C50["features"] if f["properties"]["CONTINENT"] == "Africa"]
africa = {
  "box": [-18, -35, 52, 38],
  "outline": rings(unary_union(af_geoms).buffer(0.01).buffer(-0.01), 0.1, 0.25),
  "countries": countries(AF, 0.1, 0.25, True),
  "lakes": pick(L50, af_lakes, AF, 0.05, "lake"),
  "rivers": pick(R50, af_rivers, AF, 0.08, "river") + pick(R10, {"Tana": "River Tana"}, AF, 0.08, "river"),
}
KE = box(32.6, -5.4, 43.2, 6.0)
ke_lakes = {"Lake Victoria": "Lake Victoria", "Lake Turkana": "Lake Turkana", "Masinga Res.": "Masinga Reservoir", "Lake Natron": "Lake Natron", "Chew Bahir": "Chew Bahir", "Lake Kyoga": "Lake Kyoga"}
kenya = {
  "box": [32.9, -5.1, 42.9, 5.7],
  "countries": countries(KE, 0.015, 0.01, False),
  "lakes": pick(L10, ke_lakes, KE, 0.01, "lake"),
  "rivers": pick(R10, {"Tana": "River Tana", "Jubba": "River Jubba", "Omo": "River Omo", "Victoria Nile": "River Nile"}, KE, 0.01, "river"),
}
js = ("// Map outlines for Kenya and Africa, simplified from Natural Earth (public domain, naturalearthdata.com).\n"
      "// Built by a script, do not edit by hand. Points are [longitude, latitude] × 100, flattened.\n"
      "// Kenya includes the Ilemi Triangle and Somalia is shown as one country, as on Kenyan school maps.\n"
      f"export const MAP_DATA = {json.dumps({'africa': africa, 'kenya': kenya}, separators=(',', ':'), ensure_ascii=False)};\n")
open(OUT, "w").write(js)
for k, d in (("africa", africa), ("kenya", kenya)):
    print(k, "countries", len(d["countries"]), "lakes", [l["n"] for l in d["lakes"]], "rivers", sorted({r["n"] for r in d["rivers"]}))
print("bytes", len(js))
