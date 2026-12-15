# 丰和路至滨江北段 · 三种不同的幕墙

坐标、轮廓来自项目 assets/provenance.json（© OpenStreetMap contributors）。建筑照片只用于观察，未作贴图或随仓库分发。均为城市导览的视觉重建；看不见的背面、层高拆分、设备、灯光不是施工数据。

* **港务大厦 w40778736**：采用[丰和路 1 号旧楼照片](https://www.lezubangong.com/loupan/l1081)，比对[整楼](https://lezu850.oss-cn-shanghai.aliyuncs.com/uploads/images/building/fbb98733909e7ed3d3cded4a18ca2392.jpg)、[入口与水池](https://lezu850.oss-cn-shanghai.aliyuncs.com/uploads/images/building/78631a50e11694811e1946b7c808f745.jpg)、[门前玻璃桁架](https://lezu850.oss-cn-shanghai.aliyuncs.com/uploads/images/building/38b399dfa053edd035210bb218854377.jpg)。非[迁建规划](https://ghzyj.sh.gov.cn/nw2268/20251009/cc20660bbe0744e4bb0673e4fe693546.html)。保留底座折翼与原项目约 130 米高值，按 [28 层资料](https://www.workplace.sh.cn/product-detail/PortBuilding)和照片推测玻璃塔退台、检修窗、通风格栅、桅架。主楼高度如何划分至天线属估计，北楼不合并。
* **万向大厦 w165166856**：根据 [gmp 设计方的描述与实景](https://www.gmp.de/en/projects/524/wanxiang-plaza-office-building)，正方形主楼约 80 米；取代按 OSM 局部 35 层推得的 143.5 米。十跨白石框架、两层一组的深色窗、立式通风条、退入式玻璃大堂。附体 w520990203、w520990204 不再显示默认壳体；根据旧轮廓单独搭建东北部裙房，其高度、采光顶和核心筒的屋顶可见范围为推测。
* **富士康大厦 w165985305**：据[《建筑师》作品档案与姚仁喜·大元建筑工场项目图集](https://www.twarchitect.org.tw/works/富士康上海總部/)，四层公共空间之上为方形平面，外循环双层玻璃、一对镜向斜折面、中央竖槽、入口挑篷与屋面光伏。用逐层裁切的斜向玻璃与回折边表现立面，不模拟百叶机械运动。21 层，延续原项目 86.1 米层数估计。折深、朝向细分与进深有推测。

验证：node --test tests/pudong-east12.test.mjs。实机测试见 tests/pudong-east12-browser.mjs。
