# Shanghai sky · sources and limits

For city sightseeing only, not flight tracking or navigation. Sunlight on the map
can be changed independently of all three clocks below.

## 机场航路 · local, default

The four paths in [airport-paths.js](../src/airport-paths.js) are **illustrative
traffic**, not live aircraft, published procedures, or scheduled flights.
Their end coordinates and runway directions are from [OurAirports, public
domain](https://ourairports.com/data/), [runways.csv](https://davidmegginson.github.io/ourairports-data/runways.csv)
(snapshot used 2026-12-14). See the [field definitions](https://ourairports.com/help/data-dictionary.html),
[ZSSS / Hongqiao](https://ourairports.com/airports/ZSSS/runways.html) and
[ZSPD / Pudong](https://ourairports.com/airports/ZSPD/runways.html).

| Airport | Arrival axis | Departure axis | True bearing used |
| --- | --- | --- | --- |
| SHA | 18L | 18R | 176° |
| PVG | 17L | 16R | 162° |

Only the runway geometry is sourced. Curved connectors, gradients, aircraft
size, flow, speed, and timing are artistic estimates. A local clock advances
along each 3D spline by arc length; the nose follows the tangent. This layer
makes no network requests and also appears whenever the opt-in feed has no
usable reports. It never fills holes in an otherwise observed snapshot.

## Optional nearby reports

© [adsb.lol contributors](https://www.adsb.lol/docs/open-data/api),
[Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
[Field conventions](https://github.com/wiedehopf/readsb/blob/dev/README-json.md).

* Only when selected, the browser requests the same-origin `/api/flights`
  about every 30 seconds. Vite and Cloudflare Pages Functions query **one**
  [fixed 45 NM area](https://api.adsb.lol/v2/point/31.2375/121.5005/45)
  and share cached results for 180 s (90 s with server-only
  `ADSB_LOL_API_KEY`). A static-only host needs a matching endpoint to show
  observations. Caching is not global across all deployments or edge locations.
* [The filter](../src/air-filter.js) selects airborne ADS-B reports with an
  airliner-type allowlist, airline-style callsign, size category and valid
  kinematics, rejects flagged military, LADD and PIA records, and discards
  registration, identifiers, callsign and exact type. This heuristic is not
  a complete census. Reception around Shanghai can be empty. Empty data does
  **not** mean the sky is empty.
* Up to 24 reports within 30 km horizontally are rendered. We use geometric
  altitude if present, otherwise explicitly marked pressure altitude. Neither
  is an exact height above the city's ground: there is no local geoid, weather
  or terrain correction. Feet → metres, knots → m/s, ft/min → m/s. True
  ground track clockwise from north is not necessarily the nose heading.
* Motion between observations is a **short extrapolation**, using ground
  velocity and matching vertical rate if available. Age includes both the
  original snapshot timestamp and `seen_pos`; a cache hit never resets it.
  At more than 35 s a report expires, even if the server cache lasts longer.
  In that case only 机场航路 is drawn. A missing feed never starts the archive.
* Beyond the scene's clipping range the rendered distance and model size are
  reduced by the same factor along the camera ray, so bearing and angular size
  are unchanged. The position used for inspection remains in metres. A tiny
  light helps visibility; the silhouette is generic, not a specific livery.

## 回放 · manually selected historical sample

The 55 chronological rows in [air-replay.js](../src/air-replay.js) are
© **adsb.lol contributors** via [ClickHouse adsb.exposed](https://github.com/ClickHouse/adsb.exposed),
[historical data](https://www.adsb.lol/docs/open-data/historical). The
included data extract is provided under the [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/),
not the project's software license. The rows are the reusable extract;
identifiers and callsigns are not bundled.

The single A350-900 track runs from 2026-09-12 21:17:23.160 to 21:19:03.510
UTC (September 13, 05:17–05:19 Shanghai time). Approximate geometric altitude
drops from 4,542 m to 4,031 m. The segment passes southwest of the map, **not**
right over the towers. Time runs at 1×; positions, heights, speed and track
are linearly interpolated between fixes, including gaps up to 12.36 s. The
100.35-second clip ends without extrapolation or looping.

Reproduction query on the public `planes_mercator` dataset (each row:
epoch milliseconds, degrees north/east, feet, knots, true degrees):

```sql
SELECT toUnixTimestamp64Milli(time), lat, lon, geometric_altitude,
       ground_speed, track_degrees
FROM planes_mercator
WHERE mercator_x BETWEEN 3594052493 AND 3600017725
  AND mercator_y BETWEEN 1752011976 AND 1757732720
  AND data_source = 'adsb.lol' AND t = 'A359' AND source = 'adsb_icao'
  AND bitAnd(dbFlags, 13) = 0 AND altitude > 2000
  AND toUnixTimestamp64Milli(time) BETWEEN 1789247843160 AND 1789247943510
  AND geoDistance(121.5005, 31.2375, lon, lat) < 24500
  AND ground_speed > 100 AND track_degrees >= 0 AND track_degrees < 360
ORDER BY time
```

Replacing the selection with `count(), uniqExact(icao), uniqExactIf(aircraft_flight, notEmpty(aircraft_flight))`
and omitting the sort gave 55, 1, 1 at extraction. Test projection, timestamps,
data minimization, chronology, implied speed, and fallback behavior with
`node --test tests/air-traffic.test.mjs tests/flight-endpoint.test.mjs`.

## 观机 · binoculars and visual budget

**图层 → 看向附近航班** selects a nearby subject with an open sightline.
A short look-ahead avoids lining up a flight that is about to vanish behind a
tower. In an obstructed street canyon the fallback is Shanghai Tower's deck.
The lens tracks for up to 20 seconds. Pointer, wheel or keyboard input
immediately releases it, as do entering a station or changing data sources.
Tracking a moving plane changes optical magnification, not the model's size,
altitude or ground speed. This view is for sightseeing; there is no automatic
request for live flight data.

The original generic single-aisle and widebody models in
[airframe.js](../src/airframe.js) use length × span envelopes from Airbus:
[A320neo](https://www.aircraft.airbus.com/en/aircraft/a320-family/a320neo)
37.57 × 35.80 m, and
[A350-900](https://www.airbus.com/sites/default/files/2025-11/Airbus-A350-Family-Facts-and-Figures%20November%202025.pdf)
66.80 × 64.75 m. These are representative silhouettes, not a claim about
the exact aircraft or operator in a report. No manufacturer artwork is included.

* Standard sky: a shared 448-triangle instance, at most 24 aircraft; one
  additional points batch for port/starboard, strobes, belly and tail lights.
* Binoculars: only the target switches to the 6,856-triangle mesh, replacing
  (not overlaying) its far instance. A curved fuselage, cambered wings, swept
  tips, flap fairings, intakes, individual fan blades and a tapered exhaust are
  one mesh. Diffuse and night-cabin maps (2048 × 512 and 1024 × 256) are made
  locally once per requested variant, not downloaded. Fictional liveries.
* The local splines bank according to change of tangent and remain within
  0.38 rad (~22°). Live/replay values are never adjusted to match this motion.

### Height calibration, not a downtown observation

A read-only **September 2026 UTC** aggregate of selected passenger aircraft
from [adsb.lol](https://www.adsb.lol/docs/open-data/historical) via
[adsb.exposed](https://github.com/ClickHouse/adsb.exposed), © adsb.lol
contributors, [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
The means are per reported position, **not per flight**, excluding cruise
levels and the lowest takeoff/landing segment. The selected sample contains
no fixes within 10 km and just three in the 10–15 km band. It does not
establish that airliners actually overfly downtown at any particular altitude.

| Radius from map origin | Positions | Mean geometric altitude | Median |
| --- | ---: | ---: | ---: |
| 15–20 km | 1,242 | 3,578.0 m | 3,512.82 m |
| 20–25 km | 3,853 | 3,609.6 m | 3,528.06 m |

We use this regional scale for the illustrative paths. Sampling those four
paths once a second at t = 0…1199 s, restricted to the 8 km radius around
the map, gave 612 positions, mean 3,580 m, range 2,982–3,978 m. The
specific downtown paths, timings and attitudes are purely illustrative.

```sql
SELECT ceil(geoDistance(121.5005,31.2375,lon,lat)/5000) AS band,
       count(), uniqExact(icao), round(avg(geometric_altitude)*.3048,1),
       quantilesExact(.25,.5,.75)(geometric_altitude*.3048)
FROM planes_mercator
WHERE mercator_x BETWEEN 3593821075 AND 3600261075
  AND mercator_y BETWEEN 1751620569 AND 1758060569
  AND time >= toDateTime('2026-09-01 00:00:00','UTC')
  AND time < toDateTime('2026-10-01 00:00:00','UTC')
  AND data_source='adsb.lol' AND source='adsb_icao'
  AND bitAnd(dbFlags,13)=0
  AND t IN ('A319','A320','A321','A20N','A21N','A332','A333','A339','A359',
            'A35K','B737','B738','B739','B38M','B77W','B788','B789','C919')
  AND ground_speed>100 AND geometric_altitude BETWEEN 2000 AND 20000
  AND geoDistance(121.5005,31.2375,lon,lat)<25000
GROUP BY band ORDER BY band
```

Regression: `node --test tests/air*.test.mjs tests/flight-endpoint.test.mjs`.
