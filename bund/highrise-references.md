# 浦西高层校核 / West-bank skyline

Scope: the **joined** rectangle, not every tower in Shanghai. This is a visual reconstruction. An OSM height inferred from floor count is not a measured height; a source-backed total height is not a surveyed elevation. No reference photography or third-party mesh is embedded.

## Inventory and reproducibility

Run `node --test tests/highrise-detail.test.mjs` to audit boundaries, source IDs, duplicates, materials, finite buffers and roof heights. Set `HIGHRISE_LIST=1` to print every candidate with its source and assigned treatment. The threshold of 32 m catches nominal ten-storey buildings in this particular extraction; it is a rendering budget criterion, not a legal definition.

In this snapshot, 71 west-side rows have model height ≥ 32 m. Six are already represented by the heritage assembly including its wings; two are the separately modelled Bund Center / Westin, and two are fragments continued from the east mesh. This leaves 61 full or boundary-clipped west-bank IDs:

* Seven new envelopes specifiable by OSM ID: four corrected published heights, three continuing the original OSM storey estimate. Replacements suppress the old solid and generic window pass. The movement footprint remains the original street outline.
* Twelve additional building-specific finishes and bay rhythms on the unaltered map mass. These are design studies, not measured reconstructions.
* Forty-two other blocks use their original geometry with contextual residential, mixed-use or office bays. Missing names and storey estimates are not resolved by this pass. Anonymous towers have not been matched to precise photographs.
* A low or absent OSM height can still omit a real high-rise from this selection. The 32 m cutoff is not a claim of complete real-world coverage. Selection and lighting on exported geometry are not identical to the browser: window interiors, blinds and the distance-filtered mortar are browser-only shader details.

## Replacement studies

| OSM ID | Model treatment and evidence | What remains illustrative |
|---|---|---|
| w488961017 上海大厦 | [Hongkou heritage record](https://www.shhk.gov.cn/qyfwy/030002/030002002/030002002002/20211102/11c71fad-5cf6-45a6-8b0f-1e0fe69f6866.html): 76.7 m, 22 floors, stepped after ten, four wings, coffee-coloured brick and moulded parapets. [Older inventory](https://www.shhk.gov.cn/zjhk/001003/001003002/20140902/bc5050de-348e-4d7b-b68d-ef29339c46a9.html) disagrees about plinth colour; the newer dark red granite account is followed. | Recess depth, grouping of the upper setbacks and decorative pattern. |
| w378107140 华东电力大楼 / 上海艾迪逊酒店 | [Shanghai SASAC](https://www.gzw.sh.gov.cn/shgzw_zxzx_gqdt/20240718/34bea90317da4b279dc39b51e8f13f0d.html): 126 m, reddish tiles. [Design and conversion account](https://www.thepaper.cn/newsDetail_forward_19163225): triangular windows, projecting dispatch storey, restaurant roof and microwave tower. [Renovation photographs](https://www.architecture-asia.com/Data/View/596). | Roof pitch, antenna position, small louvres and lower-floor pitch. |
| w232498681 都城饭店 | [Architectural heritage account](https://www.thepaper.cn/newsDetail_forward_16351193): 49.98 m, 14 floors, retreats above eight, restored metal ornament, stone base. | Upper step sizes, corner bay counts and bronze entrance. |
| w446933545 东方饭店 / 东方商旅 | [C.Y. Lee & Partners, project sheet](https://www.cylee.com/project/Les-Suites-Orient-Bund-Shanghai?lang=cn): 76.5 m and 19 levels, tripartite elevation with a rooftop loggia. These are the architect’s design figures, not a survey of later alterations or hotel room numbering. | Pier spacing and the top outline. |
| w380340010 福州大楼 | [Shanghai construction account](https://www.shjsjtdw.cn/node2/n59/u1ai15673.html) and [city photographs of the junction](https://english.shanghai.gov.cn/en-CultureHeritage/20250801/e239e090258a4420a8506557f9c17d9a.html): warm aggregate, vertical fins, recessed corner and a stepped silhouette related to the Metropole. | Original 45.5 m estimate retained; retreat dimensions inferred. |
| w447017703 建设大楼 | [ECADI restoration account](https://thirdpage.thepaper.cn/h5/jrtt/31155355): 18 storeys, granite at street level, steel windows, metal aprons and fluted aggregate above. | 58.5 m estimate and shoulder widths. |
| w380340014 申华金融大厦 | [Issuer’s statement](https://epaper.stcn.com/pic/202407/25/6b70fb5ed272da1e2209fd19d993ede1.pdf#page=3) gives 26 levels rather than the 32 in the extract. [Exterior reference](https://www.quanhuaoffice.com/newhouse/221.html) informs pale bands and dark glass. | 104 m OSM-derived envelope retained; setback sizes and service floors are approximate. |

Other exterior studies include the [Renaissance Yu Garden hotel gallery](https://www.marriott.com.cn/hotels/shasy-renaissance-shanghai-yu-garden-hotel/photos/) and [Xingteng office reference](https://www.taolouwang.cn/building/315/). The remaining named palettes in `highrise-detail.js` are context-sensitive material choices, not claims of exact photo matching. Modelled positions and street boundaries derive from the project’s [OSM extraction](osm/DATA.md), © OpenStreetMap contributors, ODbL.
