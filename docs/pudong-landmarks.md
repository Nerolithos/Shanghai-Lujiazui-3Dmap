# 陆家嘴四座单体精修 · Four custom tower exteriors

| 建筑 | OSM 主体 | 地图高度 | 参考图 |
| --- | --- | ---: | --- |
| 浦东发展银行大厦 | `w525709287` | 185 m（含冠部灯塔） | 图 1–2 |
| 上海信息大楼 | `w164972435` | 288 m（含塔尖） | 图 1–3 |
| 中银大厦 | `w164957811` | 226 m | 图 4–6 |
| 交银金融大厦 | `w164971470` | 265 m | 图 7–8 |

### 建筑尺度与资料
- 浦发：塔身 146.6 m，参考资料与实机取景见 [独立建模说明](spdb-tower.md)。
- 上海信息：建筑高度 211 m、41 层；天线按 OSM 模型总高 288 m 还原。[The Skyscraper Center](https://www.skyscrapercenter.com/building/id/1427)
- 中银：226 m、53 层，由方形平面过渡到纺锤形平面，2000 年竣工。[上海建筑设计研究院](https://www.siadr.com/projectdetails/5d9efb43e4d1cc023747fd7d/)
- 交银：建筑高度 230.4 m、50 层；模型保留约 265 m 的含天线轮廓。[The Skyscraper Center](https://www.skyscrapercenter.com/building/id/718)

四组手工定义的外观模型使用原有 GIS 平面位置，不重新投影。运行时只替换相应的 GLB 显示节点，地图坐标、轮廓、步行碰撞、建筑检索与高度标签保留。高亮跟随新模型；自动窗户和旧夜景不会叠到新立面上。用户参考照片只用于比对，不作为工程纹理分发。建筑外观不是测绘成果：未见的背面、局部材料和灯光属于基于可见证据的重建。

Three.js source is the master. The models are generated into batched render meshes at startup, not shipped as a second copy of the city GLB. Standalone snapshots and reference photographs are not part of the web payload.

验证：`npm test`，`npm run build`，以及启动本地预览后运行 `MAP_URL=http://127.0.0.1:4190 node tests/pudong-landmarks-browser.mjs`。
