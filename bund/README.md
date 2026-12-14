# 上海外滩 · 本地立面预览

外滩 1 号至外滩源与苏州河口，选定中山东一路 25 处沿江正街建筑逐栋建模；不代表整个历史风貌区的完整名录。独立本地入口，不改变陆家嘴网页或其生产构建。默认只监听本机。

从上海地图仓库根目录：
```sh
npm ci
npm exec -- vite --config bund/vite.config.mjs
# http://127.0.0.1:5174
```

从江面、沿街、鸟瞰切换机位；拖动旋转，滚动缩放，点击建筑或输入楼名/门牌。点建筑名单会飞至单栋。傍晚光线是展示用途，并非日照测绘。取消「显示缺高建筑」可隐藏 OSM 无高度、无楼层记录的背景模型。

```sh
npm exec -- vite build --config bund/vite.config.mjs
node bund/export.mjs
# 导出 bund/assets/Bund.glb，按栋保存背景网格
```

开发版在浏览器端批次合并背景建筑，GLB 保留按栋可编辑场景。GLB 为正米制米单位、Y 向上、X 向东、Z 向南，多边形和本地坐标不是测绘坐标。Web 水面为实时材质，导出 GLB 使用普通材质。可用 Blender、Godot 或兼容查看器导入。当前本地版本另提供已回导校验的 `bund/assets/Bund.blend`。

## 立面精修版

这不是扫描或可用于测量的数字孪生。照片核对和推定边界详见 [逐栋参考](references/README.md)。模型拥有带真实回口的窗洞、分层檐口、带槽石柱及可导出的原生 PBR 材料；既有 OSM 底图和陆家嘴主页保持不变。

在预览启动后，运行 `node bund/inspection.mjs .test-output/bund-refined/inspection` 可生成正面、斜侧和俯瞰核对图。使用 `BUND_ADDRESSES=12,13` 可抽查指定门牌。

## 精度范围

- 沿江重点建筑逐栋放样，依据现有 OSM 地面轮廓和历史建筑资料恢复开间、柱式、转角、窗饰和屋顶轮廓；做不到工程测绘级细节，后部、材色与未公开的尺寸有推定。未混入无明确授权的商业模型。
- 其他建筑使用 [OpenStreetMap](https://www.openstreetmap.org/copyright) 轮廓。优先读取明确高度；其次按楼层换算；两者都缺失则使用明确标识的占位高度。地面与陆家嘴拼成矩形地块。建筑、道路和水面按地块裁切，跨接缝的同一栋楼共用高度和检索条目。
- 码头边缘、步道铺装、排布示意与桥梁细节不是 OSM 等同精度或历史测绘。外白渡桥以 OSM 线位为基准表现钢桁架。

地理来源、楼高统计与重建步骤见 [数据说明](osm/DATA.md)。第一立面参考：[上海市文化和旅游局](https://whlyj.sh.gov.cn/gqfc/20250221/db645ed1893344389e44078b95440bdd.html)、[上海通志](https://www.shanghai.gov.cn/shanghai/newshanghai/%E4%B8%8A%E6%B5%B7%E9%80%9A%E5%BF%97.pdf#page=149)。OSM 数据 © OpenStreetMap 贡献者，采用 [ODbL](https://www.openstreetmap.org/copyright)。文献或照片未作为贴图复制到模型中。
