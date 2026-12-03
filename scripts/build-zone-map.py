"""Generate the lightweight equirectangular SVG paths for the interactive map."""
import json
import sys
import zipfile
from pathlib import Path
from shapely.geometry import shape, Polygon

if len(sys.argv) != 2:
    raise SystemExit("Usage: python scripts/build-zone-map.py timezones.geojson.zip")

with zipfile.ZipFile(sys.argv[1]) as archive:
    features = json.load(archive.open("combined.json"))["features"]

def point(lon, lat):
    return round((lon + 180) * 4), round((90 - lat) * 4)

def ring(coords):
    points = []
    for lon, lat in coords:
        xy = point(lon, lat)
        if not points or xy != points[-1]:
            points.append(xy)
    if points and points[0] == points[-1]:
        points.pop()
    if len(set(points)) < 3:
        return ""
    return "M" + " ".join(f"{x},{y}" for x, y in points) + "Z"

def path_for(geom):
    # This map is for selecting a zone, not for checking a border address.
    parts = [geom] if isinstance(geom, Polygon) else list(geom.geoms)
    text = ""
    for poly in parts:
        if poly.area < .03 and len(parts) > 1:
            continue
        out = poly.simplify(.28, preserve_topology=True)
        for seg in [out.exterior, *out.interiors]:
            text += ring(seg.coords)
    if not text:
        p = geom.representative_point()
        x, y = point(p.x, p.y)
        text = f"M{x-1},{y-1}h2v2h-2Z"
    return text

rows = sorted((f["properties"]["tzid"], path_for(shape(f["geometry"]))) for f in features)
out = Path(__file__).resolve().parents[1] / "world-time-zones.json"
out.write_text('{"release":"2026f","zones":[\n' + ",\n".join(json.dumps(r,separators=(",",":")) for r in rows) + "\n]}\n")
print(len(rows), out.stat().st_size)
