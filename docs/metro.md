# 上海地铁 · 南京路、外滩与陆家嘴

南京路[西拓](puxi-west.md)后，按**运营线路在图幅内至少有两个不同站名**筛选。现在有 **4 条线、7 座车站、13 个线路站台与 13 个实体站口**。表内的出入口是模型中进入相应线路的步行路线，不表示现实中只能从该入口乘坐，或同名换乘站在现实中必须出站换乘。

| 线路 | 可双向连续乘坐的站序（括号内为模型入口） |
| --- | --- |
| **2 号线 · 亮绿** | 人民广场（7）⇄ 南京东路（2）⇄ 陆家嘴（2）⇄ 浦东南路（4） |
| **8 号线 · 蓝** | 人民广场（3）⇄ 大世界（3） |
| **10 号线 · 浅紫** | 天潼路（2）⇄ 南京东路（6）⇄ 豫园（1） |
| **14 号线 · 橄榄绿** | 大世界（6）⇄ 豫园（7）⇄ 陆家嘴（7）⇄ 浦东南路（2） |

用 [申通地铁线网图](https://www.shanghai.gov.cn/shanghai/newshanghai/shgl2025.pdf#page=29)、[8 号线站序](https://www.shanghai.gov.cn/cmsres/0e/0e715dde26ed457ca1ef9b57c91649f2/1a46ee743be770f6405a5b299439523a.pdf#page=35)和 [10 号线站序](https://www.shanghai.gov.cn/cmsres/0e/0e715dde26ed457ca1ef9b57c91649f2/1a46ee743be770f6405a5b299439523a.pdf#page=42)核对运营站名及相邻关系。范围以 121.4678–121.512°E、31.228–31.247°N 内的 OSM `route=subway` 关系与 `stop` 成员为准，按站名合并上下行。1 号线仅人民广场，9 号线仅商城路，12 号线仅天潼路，均未建站；在建线路也不计入。只穿过图幅或只有出入口伸入图幅不算一站。

## 怎么走

1. 在街上找到实体站口，或用右侧「地铁」选线路和站口。快捷定位只到街面，不会把人直接送到地下。总览保留站亭外壳，近景显示台阶及标识。
2. 通过 WASD、方向键或触控摇杆走下两段楼梯，沿绿灯闸机到站台。选择同线目的站，等屏蔽门和车门完全打开，向前走、按 E 或点「上车」。
3. 中间站开门时可下车，留在车内则继续。抵达后出车、沿原路径上楼出站。同名站可步行到另一站口，或按出站提示打开「地铁」定位，线路面板会切至对应换乘线。没有复建付费区内的换乘通道。
4. 站口和小地图按真实地理位置定位，站内尺度、楼梯、车速和停站时长为方便漫游作了压缩。非实时交通、无障碍或导航服务。造型和场景参考见[原站口](metro-entrances.md)、[西拓后的八处新增站口、站内与车辆](metro-expansion-art.md)。

## 地理数据与取舍

入口和线路取自 [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，地理数据按 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 使用。加载时不请求在线地图服务。与主地图一致，以 (121.5005, 31.2375) 为原点，WGS84 经、纬度差乘项目每度米数，得到向东 x、向北 y；三维坐标为 (x, 高, −y)。

| 对象 | OSM 数据及处理 |
| --- | --- |
| 陆家嘴站 7 号口 | [n13463724558](https://www.openstreetmap.org/node/13463724558)，121.4988593, 31.2383774；按[国金中心商场](https://www.openstreetmap.org/way/526005642)东立面的朝向估计门向。仅把 [w328910842](https://www.openstreetmap.org/way/328910842) 起点的**合成**接地梯放到站口以北，不改原始天桥线。 |
| 豫园站 7 号口 | [w1467954222](https://www.openstreetmap.org/way/1467954222) 东端两节点 [n13463779712](https://www.openstreetmap.org/node/13463779712) 和 [n13463779716](https://www.openstreetmap.org/node/13463779716) 连线的中点，121.4857897, 31.2318101；亭体长约 16.4 米，宽约 8.4 米，朝向据地块推断。[市绿化市容局的记录](https://lhsr.sh.gov.cn/ywdt/20240524/4e91ea67-0ce2-4400-b530-825d63407728.html)核实其位于人民路、四川南路一带。 |
| 陆家嘴 2 号口 | [n1779952830](https://www.openstreetmap.org/node/1779952830)，开放式出入口参考 [2025 年入口实拍](https://commons.wikimedia.org/wiki/File:Exit_2_of_Lujiazui_Station_in_Shanghai_2025.jpg)。 |
| 浦东南路 4 号口 · 2 号线 | [n3080494433](https://www.openstreetmap.org/node/3080494433)，OSM 上为更名前的原东昌路站 1 号口编号，按[浦东南路 2 号线导览](https://ditietong.cn/en/cities/shanghai/stations/south-pudong-road-line-2/guide)核对现行 4 号口。 |
| 浦东南路 2 号口 · 14 号线 | [2025 年站口地理标记照片](https://commons.wikimedia.org/wiki/File:Exit_2_of_South_Pudong_Road_Station_in_Shanghai_2025.jpg)，根据照片位置、视向和道路对齐，位置为复原估计。 |
| 人民广场 · 2 号线 7 号口 | [n477665906](https://www.openstreetmap.org/node/477665906)；根据[站点导览](https://www.metroman.cn/cities/shanghai/stations/people-s-square/guide)与[实拍](https://commons.wikimedia.org/wiki/File:Exit_7_of_People%27s_Square_Station_in_Shanghai_2025.jpg)校核，取南京西路一侧出入口。 |
| 南京东路 · 2 号线 2 号口 | [n638736464](https://www.openstreetmap.org/node/638736464) 在[恒基名人购物中心](https://www.openstreetmap.org/way/160821059)轮廓内。保留原始坐标，按[出入口实拍](https://commons.wikimedia.org/wiki/File:Exit_2_of_East_Nanjing_Road_Station_in_Shanghai_2026.jpg)及临街商场边界将模型入口向外平移约 7.4 米，远近两档立面均留门洞。 |
| 人民广场 · 8 号线 3 号口 | [n477666889](https://www.openstreetmap.org/node/477666889)；参考[出入口实拍](https://commons.wikimedia.org/wiki/File:Exit_3_of_People%27s_Square_Station_in_Shanghai.jpg)及其拍摄航向。 |
| 大世界 · 8 号线 3 号口 | [n3114664748](https://www.openstreetmap.org/node/3114664748)；参考[站点导览](https://www.metroman.cn/cities/shanghai/stations/dashijie/guide)。 |
| 天潼路 · 10 号线 2 号口 | [n3114859835](https://www.openstreetmap.org/node/3114859835)；河南北路一侧，造型以同站站口为参考。 |
| 南京东路 · 10 号线 6 号口 | [n3047865033](https://www.openstreetmap.org/node/3047865033)；参考[2026 年实拍](https://commons.wikimedia.org/wiki/File:Exit_6_of_East_Nanjing_Road_Station_in_Shanghai_2026.jpg)。 |
| 豫园 · 10 号线 1 号口 | [n773662890](https://www.openstreetmap.org/node/773662890)，河南南路侧；与 14 号线 7 号口分开。 |
| 大世界 · 14 号线 6 号口 | 当前 OSM 快照没有独立编号点。根据[2025 年照片](https://commons.wikimedia.org/wiki/File:Exit_6_of_Dashijie_Station_in_Shanghai_2025.jpg)的拍摄点 (121.475564, 31.228281)、视向 6.85° 及周边道路，沿视线前推约 11.5 米估算门位，非测绘点。 |
| 陆家嘴 ⇄ 浦东南路 · 2 号线 | [w376634457](https://www.openstreetmap.org/way/376634457)、[w376634458](https://www.openstreetmap.org/way/376634458)，停靠点分别为 n3800385651/n3800385615 与 n3800385616/n3800385652。 |
| 陆家嘴 ⇄ 浦东南路 · 14 号线 | [w584100104](https://www.openstreetmap.org/way/584100104)、[w761728395](https://www.openstreetmap.org/way/761728395)，停靠点分别为 n6898405748/n7116961652 与 n7116961168/n7116961192。OSM 一侧停靠点仍沿用旧文本，显示使用核实过的现名。 |
| 陆家嘴 → 豫园 | [w761728395](https://www.openstreetmap.org/way/761728395)，n7116961192 → n9381941589，选段投影折线约 1,460 米。 |
| 豫园 → 陆家嘴 | [w584100104](https://www.openstreetmap.org/way/584100104)，n9381941588 → n6898405748，选段投影折线约 1,468 米。 |

地理来源：仓库 [bund/osm/source.osm](../bund/osm/source.osm) 中的站亭与轨道，另查 [浦东 7 号口所在范围 OSM XML](https://api.openstreetmap.org/api/0.6/map?bbox=121.495,31.234,121.508,31.244) 的站口节点。18 个有向相邻区间按各自轨道折线累计距离插值，非直线平移。站内的小地图在入口与停靠点之间插值，**不代表实际地下通道走向**。

[14 号线站序](https://zjw.sh.gov.cn/cmsres/c5/c5aaf6dcad604ff99288c1197f6fba79/86aa78055b12d01752bd8ff538cd0c54.pdf#page=70)、[陆家嘴站示意](https://ditietong.cn/cities/shanghai/stations/lujiazui/guide)、[豫园站示意](https://ditietong.cn/cities/shanghai/stations/yuyuan-garden/guide)和[上海市经信委对豫园站的介绍](https://www.sheitc.sh.gov.cn/gydt/20200927/0331bd1fd69141ab85b0bc011742f37c.html)用于核对站点、层级与标识。14 号线的陆家嘴站台标为 B3，豫园站台标为 B4。模型将站厅与站台之间的竖向距离和路径压缩至相同的可玩尺度，不建设备层、换乘线、完整站台及所有出口。车厢、门位及发车为本地动画，不对应真实运行速度或班次。场景压缩后在同一站台侧办理折返，不等同于真实调度。

## 西拓轨道数据复核

每行两个关系分别给出两方向。新增的 12 个有向区间从真实停靠点截取，跨多个 way 时检查连接，横穿黄浦江的上、下行隧道不共用一条中心线。西拓脚本生成的投影折线保留到 0.1 米；这是压缩精度，不是实地定位精度。

|线路|两方向 OSM relation|截取的轨道 way（顺序同 relation）|
|---|---|---|
|2|[5611326](https://www.openstreetmap.org/relation/5611326) / [5611325](https://www.openstreetmap.org/relation/5611325)|376634457 / 376634458|
|8|[7451832](https://www.openstreetmap.org/relation/7451832) / [196737](https://www.openstreetmap.org/relation/196737)|1389669277 + 1125197444 / 1125197445 + 1389669278|
|10|[7452118](https://www.openstreetmap.org/relation/7452118) / [7452117](https://www.openstreetmap.org/relation/7452117)|513577066 / 513622481|
|14|[10557251](https://www.openstreetmap.org/relation/10557251) / [10557250](https://www.openstreetmap.org/relation/10557250)|584100104 / 761728395|

取同一时间的 OSM XML 切片：[东部](https://api.openstreetmap.org/api/0.6/map?bbox=121.48058,31.228,121.512,31.247)、[西南](https://api.openstreetmap.org/api/0.6/map?bbox=121.46715,31.2275,121.4812,31.238)、[西中](https://api.openstreetmap.org/api/0.6/map?bbox=121.46715,31.237,121.4812,31.2425)、[西北](https://api.openstreetmap.org/api/0.6/map?bbox=121.46715,31.2418,121.4812,31.2475)，依次保存为下列文件。脚本本身不联网；若将来上游站位、分段或成员次序改变，需重新审查，不应直接覆盖。

```sh
python3 scripts/audit-metro-coverage.py east.osm south.osm mid.osm top.osm
python3 scripts/prepare-metro-tracks.py east.osm south.osm mid.osm top.osm | diff -u src/metro-extension-tracks.js -
```

## 图像参考

按实景特征重新绘制材质、站牌、装饰画和几何，不把参考照片打包为运行素材，也不从第三方网站加载贴图。

- [陆家嘴 7 号口实景](https://commons.wikimedia.org/wiki/File:Exit_7_of_Lujiazui_Station_in_Shanghai.jpg)：嵌入商场的入口、三角玻璃拼面、金属百叶、退进式门楣；未复现照片中的施工围挡。
- [豫园 7 号口实景](https://commons.wikimedia.org/wiki/File:Exit_7_of_Yuyuan_Garden_Station_in_Shanghai_2023.jpg)：白色挑檐、玻璃站亭、线路牌、扶梯和栏杆。
- [陆家嘴 14 号线站厅](https://commons.wikimedia.org/wiki/File:Line_14_concourse,_Lujiazui_Station_20231209170119.jpg)和[站内报道](https://www.jfdaily.com/sgh/detail?id=620073)：暖色弧形边顶、木格栅、屏幕、闸机和石地面。
- [豫园站设计团队 XING DESIGN 的项目资料](https://www.archdaily.com/982611/shanghai-subway-line-14-yuyuan-station-xing-design)、[豫园站 14 号线站台](https://commons.wikimedia.org/wiki/File:豫园站14号线站台20230318.jpg)：曲面白色顶片、喇叭柱、深色墙面及屏蔽门。
- [14 号线列车内部](https://www.jfdaily.com/sgh/detail?id=620065)、[列车外形](https://ishare.ifeng.com/c/s/7pt2sqfz9QL)：象牙白车壳、橄榄色腰带、浅青座椅、三角拉环及深色颗粒地板。为控制体积，仅绘制可步行车厢和相邻两节外观，不含完整 8 节编组。

- [陆家嘴 2 号线站台实拍](https://commons.wikimedia.org/wiki/File:The_Line_2_Platform_of_Lujiazui_Station_in_Shanghai_202512.jpg)：灰色窄吊顶、旧式方柱及绿腰线、半高玻璃门。参考站内图保留 B2 站台标识。
- [浦东南路 2 号线站台实拍](https://commons.wikimedia.org/wiki/File:The_Line_2_Platform_of_South_Pudong_Road_Station_in_Shanghai_2025.jpg)：横向金属顶格、通风口、浅色石纹方柱、半高玻璃门。
- [浦东南路 14 号线站台实拍](https://commons.wikimedia.org/wiki/File:The_Line_14_Platform_of_South_Pudong_Road_Station_in_Shanghai_2025.jpg)：整段连续灯带、灰墙嵌陶色站名牌、全高屏蔽门。陶牌为自行绘制的标识，不使用照片贴图。

## 实现与复验

- 实体站口外壳常驻，楼梯细部按距离显示；地下大厅、站台、列车与轨道近景按需创建。首段楼梯和街面使用同一投影；进入地下遮蔽范围后才切走室外渲染，脚步与视角不重置。
- `node --test tests/metro*.test.mjs`：覆盖路线筛选、投影、几何、车门、18 个有向相邻区间、32 对有向同线起讫站、中间站停站、折返与六组地面换乘的通行性。
- `node tests/metro-browser.mjs`：本机 Chrome 测试；也可通过 `LJZ_URL` 指定已构建的预览。截图默认存到 `.test-output/metro-network/`。
- 浏览器默认桌面遍历 13 个入口，触屏模拟通过 14 号线，出站后检查对应换乘站口及连续步入。可用 `LJZ_METRO_ROUTE=9:11 LJZ_MOBILE_ONLY=1 LJZ_METRO_NIGHT=1 node tests/metro-browser.mjs` 测试夜间天潼路到豫园，或改作 `5:3`（2 号线）、`7:8`（8 号线）、`12:4`（14 号线）。参数为 `src/metro-network.js` 中各线路的站台索引，不是出口编号。

### 本轮浏览器实跑记录

在本机独立构建目录下用 Chrome 打开完整地图，点击公开的「地铁」面板选站，用键盘或模拟摇杆下楼，等候进站、开门、上车，逐站停靠后下车并走回街面。测试读取场景状态做断言，不用测试 API 跳过上下楼或加速行程。以下是本轮迭代期间实际跑过的用例，并非每条线路均在每次改版后重新全程乘坐。

| 测试视口 | 实际用例 | 结果 |
| --- | --- | --- |
| 桌面 1320 × 816 | 总览 13 个站口外壳；逐个从街面进入第一段楼梯；陆家嘴 → 浦东南路（2） | 13 个入口均可连续步入；沿程检查相邻帧位置、楼梯落差和上车后的地理位置 |
| 桌面 1320 × 816 | 夜间人民广场 → 南京东路 → 陆家嘴 → 浦东南路（2）；另测南京东路 → 人民广场（2） | 两个中途站停靠、反向区间和出站通过；恒基名人 2 号口在远、近两档都留有门洞 |
| 桌面及触控模拟 | 人民广场 → 大世界（8）；反方向大世界 → 人民广场（8），出站再选择 7 号口进入 2 号线 | 两方向通过；重新定位在另一入口外的街面，须步行进入 |
| 触控模拟 393 × 852 | 夜间天潼路 → 南京东路 → 豫园（10）；大世界 → 豫园 → 陆家嘴 → 浦东南路（14） | 中途开门、续乘、最终下车及返回街面通过，站台操作栏未覆盖视角栏 |
| 触控模拟 320 × 568、568 × 320 | 竖屏和横屏依次点选四条线路 | 分别显示 4 / 2 / 3 / 4 个站口，线路选择不被小地图或搜索框挡住 |

以上乘车截图检查点 WebGL 错误码均为 0。六组同名站之间另用 [街面碰撞测试](../tests/metro-transfer.test.mjs) 每不超过 20 厘米采样一组可通行路线，验证的是**场景内连通性**；不等于人工走遍每条路线，也不提供现实交通指引。模拟触控视口不代表真机功耗或帧率表现。
