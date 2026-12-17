# 公共街面地铁入口

地铁口是城市场景里的实体：总览可见的入口壳体、牌匾、台阶、栏杆和人行廊道，不是把相机传送进站的交互点。选择右侧「地铁」是把游客带到街上的入口前；之后用 WASD、方向键或触控摇杆步行下台阶，站内再选择目的站。出站时沿相同路径走回街面，无需传送按钮。

地下段仍处在统一的世界坐标。地面上的第一段楼梯与第二段楼梯连接。在从街口能相互看见的范围，同一个场景同时渲染街区与站内。下方被顶板遮住后，才略去远离视线的城市渲染；相机位置、朝向和移动输入不改变。东岸模型的湖/河底底板原在干地地下同样存在，已在窄小的站口隧段裁除。陆家嘴 2 号口的架空廊道、陆家嘴 7 号口的狭窄门洞只在原模型交叉的局部开切，不移除整个楼层。轨道模拟和站内距离为可游玩尺度，不是测绘级施工资料。

下表记录原五个站口。南京路西拓后的另八处站口、站厅和列车参考见[西拓地铁美术说明](metro-expansion-art.md)。

| 位置 | 地面样式 | 参考 |
| --- | --- | --- |
| 陆家嘴 · 14 号线 7 号口 | 国金中心东侧三角分缝、浅石门框与暗色凹槽，连站厅的双侧栏杆 | [入口实拍，Kmchang28](https://commons.wikimedia.org/wiki/File:Exit_7_of_Lujiazui_Station_in_Shanghai_2025.jpg) |
| 豫园 · 14 号线 7 号口 | 狭长白挑檐、青灰侧面落地玻璃，与底座对齐的三通行带 | [入口实拍，Kmchang28](https://commons.wikimedia.org/wiki/File:Exit_7_of_Yuyuan_Garden_Station_in_Shanghai_2023.jpg) |
| 陆家嘴 · 2 号线 2 号口 | 商廊柱、玻璃隔板、半高升起的金属格栅和牌匾 | [2025 入口实拍，Kmchang28](https://commons.wikimedia.org/wiki/File:Exit_2_of_Lujiazui_Station_in_Shanghai_2025.jpg) |
| 浦东南路 · 2 号线 4 号口 | 原东昌路 1 号口；外部石阶、金属挑檐、斜撑与扶手 | [现况入口，Kmchang28](https://commons.wikimedia.org/wiki/File:Exit_4_of_South_Pudong_Road_Station_in_Shanghai_2025.jpg)、[更名前入口，Kmchang28](https://commons.wikimedia.org/wiki/File:Exit_1_of_Dongchang_Road_Station_in_Shanghai.jpg) |
| 浦东南路 · 14 号线 2 号口 | 灰色拼板平顶亭、侧面围栏、红色地铁标志 | [入口实拍及拍摄方位，Kmchang28](https://commons.wikimedia.org/wiki/File:Exit_2_of_South_Pudong_Road_Station_in_Shanghai_2025.jpg) |

照片仅作体量、朝向及材质参考，应用不下载或分发原图。本地绘制图标与标识贴图。入口基准坐标、照片航向推断与线路来源见 [线路说明](metro.md)；并非任意图上点都被重写为站口。地面贴近时能看到门牌文字、石板切缝、灯槽、钢扶手和玻璃隔片；无额外贴图资源包。站内模型仍按需加载。

验证：`node --test tests/metro-access.test.mjs` 测试真实世界坐标变换、步行高度连贯性、裁口的保面积属性和可射线验证的实体开孔。
