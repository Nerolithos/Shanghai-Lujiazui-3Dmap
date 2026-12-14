# Bund background: source and confidence

OpenStreetMap 0.6 map API, bounding box 121.4796,31.2300,121.4977,31.2462, captured 2026-12-14. © OpenStreetMap contributors ([ODbL](https://www.openstreetmap.org/copyright)).
Coordinate system: x east, z south, metres; origin 121.4905° E, 31.2375° N; 95,266.74548 and 110,873.55522 metres per degree local tangent approximation, not a survey grid.

Irregular outline covers the historic waterfront from Asia Building to Suzhou Creek and adjoining western blocks. Whole buildings intersecting the selection by at least one vertex are kept, rather than physically cutting a building; footprints can therefore extend slightly beyond the display boundary. Roads and water are actually intersected with it. Multi-ring relation members are stitched when closed loops can be obtained. Roofs, floors and isolated venues can be missing in OSM.

381 building outlines, 228 road line segments, 4 water polygons. 4 buildings have explicit OSM height. 233 have mapped floor counts and an approximate conversion of 3.25 metres per floor. 144 have neither: shown with fallback 13 m (small auxiliary types 4 m), not accurate heights. Never use these fallback heights as actual elevations. Landmark roof/cupola/tower height is distinct from storeys. No external inferred heights were imported without source and spatial correspondence.

Peninsula hotel venue way w177929887 has tourism/address tags, not building geometry; its eastern front part is w177929888 with a companion w177929849. No. 28 building w177930858's OSM entrance address is 2 Beijing East Road. No. 33 former British Consulate is w160152535.

Reproduce (Python 3, Shapely 2): download https://api.openstreetmap.org/api/0.6/map?bbox=121.4796,31.2300,121.4977,31.2462 to source.osm, create ../data, and run python3 build.py followed by python3 clip.py in this directory.
