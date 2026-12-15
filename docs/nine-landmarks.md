# 地标精修与两岸步行体验

本轮优先处理已建模范围内的天际线标志、游客常见地点和陆家嘴金融地标。未把前两轮独立制作的七栋楼重复计入九栋。

| 地标 | OSM 记录 | 复原方法 |
| --- | --- | --- |
| 上海中心大厦 | w165792123 | 保留原塔体旋转与观景层，增加独立的外幕墙与入口细节 |
| 金茂大厦 | w376075961 | 保留真实收分，逐部细化外立面和基座 |
| 浦东美术馆 | w803292747 | 还原临江镜厅、浅色石材和入口 |
| 国金中心南塔 | w164968674 | 独立幕墙、冠部和入口；不是外滩汇丰旧址 |
| 国金中心北塔 | w423304682 | 独立刻画另一座塔的几何、冠部和立面 |
| 上海银行大厦 | r12980923 | 原地块内独立重建，不使用住宅窗户 |
| 震旦国际大楼 | w164970992 | 金色幕墙与临江取景 |
| 花旗集团大厦 | w520990202 | 按塔楼分部确定真实塔体位置，与裙楼分开 |
| 上海证券大厦 | w1274074066 | 浦东南路旧址，双塔与上部连接体；不指新交易所园区 |

参考：[上海中心设计方 Gensler](https://www.gensler.com/projects/shanghai-tower)、[金茂设计方 SOM](https://www.som.com/projects/jin-mao-tower/)、[浦东美术馆设计方 Jean Nouvel](https://www.jeannouvel.com/en/projects/shanghai-pudong-art-museum/)、[国金中心设计方 Pelli Clarke & Partners](https://pcparch.com/work/shanghai-ifc)、[上海银行项目合作方](https://www.fujitec.com/project/448)。其余资料和视觉推断见各模块说明。外观为地图导览重建，不是实测材质或施工建模。

`npm test` 跑几何及步行回归；`MAP_URL=http://127.0.0.1:4210 node tests/pudong-nine-browser.mjs` 生成建筑与夜间浦西的实际网页截图。模型照片不作为项目素材分发。
