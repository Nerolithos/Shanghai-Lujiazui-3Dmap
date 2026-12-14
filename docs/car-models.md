# Shanghai traffic: passenger vehicles

These are original, approximate silhouettes for street-scale viewing, not
licensed vehicle models or exact specifications. No textures, scans, CAD,
trademarks or meshes were taken from manufacturers. Styles and paint choices
are illustrative; they do not indicate Shanghai market share.

| Key | Design reference | Shape cues |
|---|---|---|
| car-sport | [BMW 3 Series](https://www.press.bmwgroup.com/global/article/detail/T0122586EN/the-new-bmw-3-series-sedan?language=en) | Blue three-box profile, split vertical grille, paired daytime strips |
| car-city | [Volkswagen ID.3](https://www.volkswagen-newsroom.com/en/the-new-id3-neo-world-premiere-20312/the-exterior-design-20314) | Short overhangs, high rear header, steep hatch, transverse light |
| car-arc | [Tesla Model 3](https://www.tesla.com/model3/design) | Low red nose, uninterrupted upper fascia, dark sweeping roof |
| car-executive | [Mercedes-Benz E-Class](https://dam.oneweb.mercedes-benz.com/api/public/content/c22282e6-791c-445d-8250-38209a2a214a-india-passengercars-models-mb-e-class-digital-brochure-2026.pdf#page=7) | Long wheelbase, horizontal grille, tan seats, brightwork |
| car-wave | [BYD Seal](https://www.byd.com/material/__CN/byd-site/jp/lineup/seal/catalog/SEAL_catalog_1104.pdf#page=7) | Blue-green fastback, stacked light fins and continuous rear lamp |

Both LODs use the same dimensions and window stations. Close geometry adds
arched fenders, lined wheel wells, dark dashboard and cabin shelf, seats,
headrests, mirrors, plate blanks and body trim. Real transparency is limited
to the nearby panes; distant glass is shaded as a solid. Geometry is generated
once per template and shared by instances. Run `node --test tests/car-models.test.mjs`.
