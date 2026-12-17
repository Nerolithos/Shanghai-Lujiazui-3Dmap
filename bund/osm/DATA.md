# Bund background: source and confidence

OpenStreetMap 0.6 map API, bounding box 121.4789,31.2275,121.4925,31.2475, captured 2026-12-14. © OpenStreetMap contributors ([ODbL](https://www.openstreetmap.org/copyright)).
Coordinate system: x east, z south, metres; origin 121.4905° E, 31.2375° N; 95,266.74548 and 110,873.55522 metres per degree local tangent approximation, not a survey grid.

The western sheet and the original Lujiazui sheet now share north/south limits (31.228° N to 31.247° N). The western extension runs from 121.48058048° E to the original west edge at 121.489° E. Their combined ground is a 2,993 × 2,107 m rectangle. Water uses its actual, irregular shoreline. Clipping uses polygon/line intersections, including when no vertex lies inside the sheet. Multi-ring relations use stitched closed loops where possible.

Western source: 807 building pieces (82 clipped), 555 road fragments before filtering underground segments, 14 water polygons. Six pieces have explicit OSM heights, 400 use mapped storeys × 3.25 m, 385 have neither (illustrative fallback: 13 m or 4 m for auxiliary types), and 16 use the matching eastern building's height at the seam. Never interpret estimates as measured elevations. Landmark models replace 31 source pieces with 25 grouped historic properties. The combined index unifies 16 cross-border continuations, keeping both halves for navigation and selection. Coverage still depends on OSM completeness; decorative roof details and windows are interpretations, not surveyed features.

Peninsula hotel venue way w177929887 has tourism/address tags, not building geometry; its eastern front part is w177929888 with a companion w177929849. No. 28 building w177930858's OSM entrance address is 2 Beijing East Road. No. 33 former British Consulate is w160152535.

Reproduce (Python 3, Shapely 2): download https://api.openstreetmap.org/api/0.6/map?bbox=121.4789,31.2275,121.4925,31.2475 to source.osm, create ../data, and run python3 build.py --west 121.48058048 followed by python3 clip.py in this directory. Run `python3 scripts/merge-waterfront.py` from the project root afterwards. The API serves live data; later downloads can differ from this snapshot.

## Nanjing East Road westward extension (2026-12-17)

This updates the western longitude to 121.4678° E. Other geographic bounds are unchanged; the figures above describe the earlier Bund release. New tiles are fetched from the same upstream API so source attributes and IDs can be checked. The original 2026-12-14 snapshot wins for duplicate entities at the overlap. Missing heights remain marked as estimates. Public green polygons are clipped to the same bounds.

To regenerate from a saved base `source.osm` and three tiles, run in `bund/osm` (Python with Shapely 2):

~~~sh
base=https://api.openstreetmap.org/api/0.6/map?bbox=
curl -fSL "${base}121.46715,31.2275,121.4812,31.238" -o /tmp/puxi-south.osm
curl -fSL "${base}121.46715,31.237,121.4812,31.2425" -o /tmp/puxi-mid.osm
curl -fSL "${base}121.46715,31.2418,121.4812,31.2475" -o /tmp/puxi-top.osm
python3 build.py \
  --source-url "${base}121.4789,31.2275,121.4925,31.2475" \
  --source-url "${base}121.46715,31.2275,121.4812,31.238" \
  --source-url "${base}121.46715,31.237,121.4812,31.2425" \
  --source-url "${base}121.46715,31.2418,121.4812,31.2475" \
  source.osm /tmp/puxi-south.osm /tmp/puxi-mid.osm /tmp/puxi-top.osm
python3 clip.py
cd ../..
python3 scripts/merge-waterfront.py
~~~

The live API may return different revisions for later runs. For the old Bund-only output, use `python3 build.py --west 121.48058048 source.osm` before clipping.
