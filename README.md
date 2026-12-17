# 陆家嘴 · Shanghai Lujiazui 3D Map

从上海中心南侧广场出发，沿街走到黄浦江边，或从东方明珠回望三座高楼。一张约 8.87 km² 的可交互街区模型，从西藏中路的南京路步行街一直到陆家嘴。默认漫游不需要地图服务、外部图床或 API 密钥。

**[打开网页漫游](https://shanghai.nero-lithos.com/)**

![陆家嘴实机漫游：从上海中心南广场登高，回望黄浦江与夜幕下的天际线](docs/preview.gif)

## 本地运行

使用 Node.js 20.19+ 或 22.12+ 及支持 WebGL 2、DecompressionStream 的现代浏览器。Mac 已有仓库时，在终端执行：

~~~sh
cd ~/Documents/GitHub/Shanghai-Lujiazui-3Dmap && npm ci && npm run build && npm run preview -- --port 4317 --strictPort
~~~

打开 [127.0.0.1:4317](http://127.0.0.1:4317/)。已启动本地预览时无需重复运行。开发模式使用 `npm run dev`，地址为 [127.0.0.1:5173](http://127.0.0.1:5173/)。不要双击 HTML：浏览器需要通过 HTTP 读取模型。

## 试一圈

| 位置 | 操作 |
| --- | --- |
| 街道漫步 | 拖动环顾，WASD 或方向键移动，Shift 加速；触屏用左下摇杆。点击左上角图标回出生点。 |
| 地铁 | 右侧「地铁」可按线路定位街面入口。沿实体台阶下楼、进站乘车，再沿另一站的台阶走回地面。14 号线可从豫园过江。 |
| 四座塔楼 | 选择地标，拖动环顾或向下看，滚轮或双指调整视场角。上海中心有三档高度。 |
| 全景鸟瞰 | 左键旋转，右键、Shift + 左键或双指拖动平移，双击地面或点小地图到附近街面。 |
| 时间 | 拖到 17:12 看暮色，点日月图标切换昼夜，播放键连续演示 24 小时。 |
| 天气 | 右上角「天气」切换晴、多云和雨；「远景柔化」可关闭，或按距离柔化远处建筑，不改变云层遮挡。 |
| 检索 | 按 `/` 搜中文、少量错字、拼音或英文别名。试试 `世纪大到` 和 `shanghaizhongxin`。点选后绿色高亮；Esc 清除。 |
| 图层 | 切换名称、高度、年代，开关车流、方位图和投影。有可核实年份的楼宇才会显示建成、竣工或开放时间。 |

![黄浦江与陆家嘴半岛，17:12](docs/Atlas.png)

### 云层、雨与能见度

多云有两层随风移动的云。低云会从街面遮住一部分高楼；白天有云隙时，能看到透过云层的光束（丁达尔式散射近似）。雨天有更低的云层、斜雨丝、较暗的路面和积水涟漪。从高层看，云在建筑前后而不是贴在天空背景上。

![同机位街景：晴、多云和雨，上海中心塔尖在不同高度的云层中逐步隐去](docs/weather-street.webp)

低云高度参考 [浦东、虹桥 2024 年 METAR 复算](docs/weather-reference.md)。多云低层约 540 m AGL、雨天约 260 m AGL，都是预设，不是实时天气。远景滑块只影响离焦效果，不改天气和近处的清晰度。

### 浦东夜景

拖动时间滑块到 **21:00** 或 **00:30**，可分别查看建筑轮廓亮化、深夜室内透光。可以从「外滩漫步」转身朝东隔江对照。现有路灯在两种夜间模式均点亮，日出后渐隐。灯光由模型时间控制，不代表现实亮灯时刻。

### 地面车流

道路上使用 11 套近远景车辆模板：上海风格公交、四色出租车及五类家用车轮廓，可近看透明车窗、座椅、扶手和车门。公交只分配到满足宽度和转弯约束的道路。车型、配色、运行与导出说明见 [上海街景车队](docs/street-fleet.md)。

### 民航航迹和黄浦船流

机场航路以开放跑道资料为基础推算；「图层 → 实时航迹」默认关闭。开启后从同源 `/api/flights` 读取 [adsb.lol（ODbL 1.0）](https://www.adsb.lol/docs/open-data/api) 已观测到的民航数据。位置和高度来自飞机回报，地面航迹角不等于机头真航向；优先采用几何高度，气压高度仅作为标明的近似。范围内没有足够新的观测时回到机场航路，不显示为实测航班。场景昼夜滑块不改变观测时钟。「图层 → 看向附近航班」可短暂跟拍飞机，手动移动或转动视角即可退出。可手动选择独立的 ODbL 历史回放，它不参与实时数据刷新。黄浦江船流为按河道运动的演示，不接 AIS。详见 [航空数据与回放来源](docs/air-traffic.md)。图层另有 FlightAware 虹桥、浦东的机场页快捷链接，只跳转，不抓取。

Cloudflare Pages 使用现有的 `npm run build` / `dist`，仅 `/api/flights` 会调用 Pages Function；Vite 本地预览也提供该路径。默认无钥匙，按 IP 的上游配额限制刷新；如有合适额度，可在 Pages 的服务器密钥设置中提供 `ADSB_LOL_API_KEY`，切勿写进前端。上海的接收站覆盖不保证。

### 南京路步行街

全长约 1.54 公里，西至西藏中路、东至外滩。搜索「南京路步行街」可高亮全线，从总览点击沿街地面即可开始步行。本次在新增浦西图幅逐栋细化 70 座建筑，优先沿街店面和招牌，涵盖老字号、酒店、剧院及人民广场一带的地标；四大历史百货、七重天和世纪广场的早期模型不重复计数。选取与来源见 [独立建筑精修](docs/nanjing70.md)，地图边界与地面拼接见 [浦西西拓](docs/puxi-west.md)。

### 地铁 2 / 8 / 10 / 14 号线

- **2 号线**：人民广场 ⇄ 南京东路 ⇄ 陆家嘴 ⇄ 浦东南路
- **8 号线**：人民广场 ⇄ 大世界
- **10 号线**：天潼路 ⇄ 南京东路 ⇄ 豫园
- **14 号线**：大世界 ⇄ 豫园 ⇄ 陆家嘴 ⇄ 浦东南路

纳入的线路在地图范围内至少有两站。共有七个车站，换乘站按线路拆为不同站口与站台，共十三组。站口从总览可见，可从街边沿实体阶梯步行进入；地下站厅与车厢按需加载。换乘经街面完成；未复建付费区内换乘通道。站内尺度与乘车时长有压缩，不作现实导引。详见 [地铁资料、玩法与验证](docs/metro.md)。

### 观景高度

这些是地标外景的虚拟视线。切换时隐藏所在塔楼外壳，防止镜头被不透明幕墙挡住；没有虚构室内布局，亦不等同于现场门票、实际开放时段或完整实景。

- 上海中心：[121 层天空魔盒，561 m](https://www.meet-in-shanghai.net/cn/news/561-meters-set-a-new-record-679809/)。另可切换 [118 层上海之巅，546 m](https://www.shanghaitower.com/shagnhai.html) 与 [126 层艺术空间，583.4 m](https://www.shanghaitower.com/news_2/34.html)，后者不是常规观景厅。
- 上海环球金融中心：[原百层观光空间，474 m](https://www.mori.co.jp/en/projects/swfc/)。
- 金茂大厦：[88 层观光厅，340.1 m](https://www.meet-in-shanghai.net/cn/news/shanghai-jin-mao-tower-celebrates-the-age-of-25-the-original-tallest-building-in-china-resembling-a-pagoda-370753/)。
- 东方明珠：[太空舱，351 m](https://www.opg.cn/cn/newsCenter/newsInfo/1861309550878580736.html)。

## 两岸 25 处独立建模

本轮另选两岸 25 个有辨识度的建筑对象，逐个核对照片与底图，单建体量、檐冠、首层和材质。详见 [逐栋来源、建模细项与不确定项](docs/city25.md)。 浏览器对照见 [本轮网页性能预算](docs/scene-budget.md)。

## 街景细节

在上海中心南广场转身朝南，或沿世纪大道漫步。近处住宅能看到窗框、阳台和空调外机的立体差异；商务楼使用不同的幕墙与首层入口语言。树木保留原来的种植位置，但近看能读到树皮、分杈与有间隙的枝叶轮廓。

![同一机位旧版和新版对比：树皮、枝叶、窗框和底层立面](docs/street-detail.webp)

[查看实机立面特写：阳台、窗框和空调外机](docs/residential-facade.webp)。网页有 12 种窗型、10 种阳台、10 种空调外机及 6 种办公幕墙，通过固定种子组合。细节按建筑和楼层稳定生成，**不是逐栋实测或照片复刻**。靠近时在原窗纹理和立体细节之间加入轻量的过渡立面，沿楼高和视距逐步切换，不再整层弹出。从观景台或全景看下去，网页会退回轻量级显示。原始 Blender / GLB、道路、楼高和定位数据不变，新细节只存在于网页运行时。[查看办公楼过渡实机对照](docs/facade-transition.webp)。

首轮街景改进同机对照（M1 Pro、Chrome WebGL 2、1440 × 900）：住宅视点 93 → 95 次绘制，约 141 万 → 154 万三角面；全景 188 → 100 次绘制。固定视点取样维持约 60 fps，也通过了 393 px 触屏模拟。浏览器不额外下载贴图或模型，gzip 后的 JS 约增加 11 kB。

## 模型、精度与许可

- [可编辑 Blender 源场景](assets/Lujiazui.blend) · [含贴图的 glTF 二进制模型](assets/Lujiazui.glb) · [单栋来源清单](assets/building-provenance.csv) · [衍生数据库](assets/provenance.json) · [地标建模依据](assets/landmarks.md)。网页只依赖现成 GLB 与 JSON，不需要 Blender 或原建模脚本。
- 范围 121.4678°–121.512°E，31.228°–31.247°N。WGS84 局部线性近似，原点 121.5005°E、31.2375°N。米制坐标：地理数据向东、向北；Three.js 用东向、高度、负北向。地面与水位为相对标高。
- 654 个建筑记录中，59 个采用公开高度或设计资料，65 个以楼层换算，198 个用遥感栅格粗估，332 个按类型、面积或相邻组团推断。可检索 150 条具名建筑与 60 组同名道路。地标主体、幕墙、屋顶和街景为参数化重建或示意，**不用于导航、工程或精密测量**。
- 道路、轮廓、岸线及其衍生地理字段（含检索别名表）来自 [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，遵循 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)。网页的「数据说明」可下载衍生地图数据。保留署名与许可证链接。
- Jian Zhang、Di Chen、Run-Jie Huang（2026），[Buildings 16(1), 93，表 2](https://doi.org/10.3390/buildings16010093)，CC BY 4.0，部分高度按名称与轮廓匹配。低层遥感估算：[Evolving Cityscape / Building Volume Panel](https://doi.org/10.7910/DVN/3LTFEW)，Harvard Dataverse，CC0。楼宇年代来源逐项见 [landmarkInfo](src/search-index.js)。
- 车流、路口停车、日照和窗光是演示，不接实时交通、信号灯或气象。步行避开建筑轮廓与水面。除地铁站之外未建室内，不模拟真实过街规则或所有微小障碍物。

## 代码与验证

[Vite](https://github.com/vitejs/vite) + [Three.js](https://github.com/mrdoob/three.js) + WebGL 2。视图与要素选择参考 [CesiumJS](https://github.com/CesiumGS/cesium) 的地图交互思路。使用本地坐标与静态数据，不依赖在线瓦片。

- [city.js](src/city.js) 合并同材质几何，保留原始楼宇节点用于准确高亮。[trees.js](src/trees.js) 和 [facades.js](src/facades.js) 分别生成分级树木和街面立面细节，无需再下载模型。构建时 gzip 压缩两份数据，由浏览器解压，`dist/` 使用相对路径且不含 Blender 源文件。
- [light.js](src/light.js) 以春秋分路径近似上海太阳方位，配合缓存阴影、随时间变化的天空、稳定窗格光与依岸边建筑分布估算的水面反光，并给近景石板加上固定在世界坐标的微磨损。不是实时光线追踪。
- [traffic.js](src/traffic.js) 取代原始场景静止车辆，使用 15 类车辆模板、120 条车道轨迹与 696 辆动态车。检索和楼顶遮挡检测分别见 [search.js](src/search.js) 与 [geography.js](src/geography.js)。
- [navigation.js](src/navigation.js) 维护三维镜头及街面碰撞；[浏览器回归](tests/browser.mjs) 在独立端口启动构建产物，验证鼠标键盘、楼层、调时、车流、检索与移动端触控模拟。需要本机有 Chrome；截图写入 `.test-output/final/`。

~~~sh
shasum -a 256 -c assets-sha256.txt
npm test
npm run build
npm run test:browser
node tests/street-browser.mjs
node tests/weather-browser.mjs
~~~


## 本机预览 · 浦江两岸 / Local two-bank preview

`npm run dev -- --port 5175` 打开 <http://127.0.0.1:5175/>。默认仍在上海中心南广场；选择「外滩漫步」进入浦西，或选择「全景鸟瞰」查看两岸。搜索「浦发银行」「江海关」「中山东一路」可定位并高亮对应几何，楼顶标注沿用原有名称、高度和年代图层。

两岸共用 WGS84 近似投影、黄浦江水面着色、天气、日夜、车流和导航。保留首排 25 栋按照片逐栋建模的建筑，以及 OSM 街区轮廓；江海关五个重合的附属体块归到同一建筑。背景窗户按建筑用途与轮廓排布，是视觉补全；缺失的高度与不可见面不是实测。两岸共用约 8.87 km² 的矩形地块，含 2,704 个建筑与地标条目（纪念塔三柱合并为一处）；浦西补入有开源轮廓的街区，不推算未记录的轮廓。不能沿街步行跨越黄浦江。

The local preview uses one coordinate system, river, weather, traffic, and searchable index for both banks. The 25 modeled historic façades retain their individual geometry and material maps. Background windows are illustrative; untagged heights and unseen architectural details are not surveyed data.

- 前端：`npm run build`、`npm test`；联调：`node tests/waterfront-browser.mjs`。
- 模型：依次运行 `node scripts/export-waterfront.mjs`、`node scripts/export-skywalk.mjs`、`node scripts/export-pearl.mjs`，再运行 `blender -b --python scripts/join-waterfront.blender.py`；在 `local-export/` 输出 `Shanghai-Waterfront.blend` 与 `Shanghai-Waterfront.glb`。原始模型不覆盖，两个地区保持独立集合。
- 更新岸线后，可用安装了 Shapely 2 的 Python 运行 `scripts/merge-waterfront.py` 重建接缝，并查看 `bund/references/` 了解建筑照片与来源。

鸟瞰时单击街面即可在该处开始漫步；拖动仍用于旋转/平移。底部或左侧的「天桥入口」通往浦东环桥的桥下楼梯，可走上桥，与桥下道路分层。日落后，外滩沿江立面与河面加入暖橙泛光和倒影；平日夜间亮灯为视觉模拟，并非实时灯光状态。东方明珠球体以交错三角玻璃面和金属构件表达，保留观光带。

天气新增「丁达尔」：白天云层间的光束使用场景深度与太阳阴影，近处建筑能够截断光束；「朝向云隙光」可快速找到观察角度。夜间不渲染日光束。


### 浦西建筑细化

外白渡桥按双跨实桥资料重建桁架、主墩及木步道；两侧步道可连续走上并走下。外滩中心按业主平面图与多角度照片重建主塔、威斯汀两翼和冠顶。人民英雄纪念塔保留三塔和纪念广场整体，依资料定高 60 m；浮雕采用原创示意，不复制历史画面。

优先校正现有资料能确认的楼高与退台，再按地段、建设时期和楼型处理幕墙、转角、底层店面与窗格。普通楼以 OSM 轮廓及可得高度/层数为准；缺资料的细部为视觉推定。外白渡桥可从检索定位，其他地标可直接搜中文名。
