# 小陆家嘴五座地标 · 模型说明

本文件说明 4 座塔楼和国际会议中心的建模方法。它们是可辨识的外景重建，不是 BIM 或单体测绘成果。立面分格、玻璃颜色、反射率、遮阳、部分机房、门廊、灯杆、天线段长等为视觉近似，不是原建筑施工参数。所有材质图案和几何由脚本生成；未复制商业模型、照片或原工程图纸。

## 定位与依据

- **地理平面**：[© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，地理数据及衍生地理字段遵循 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)。局部原点 121.5005°E、31.2375°N；X 朝东、Y 朝北、Z 朝上；单位米。塔心由 OSM 的主体或立柱位置估算，并非所有裙楼总范围的几何中心。
- **上海中心**（w165792123）：[业主介绍](https://www.shanghaitower.com/ProjectIntroduction/2671.html)标称 632 m；[外幕墙资料](https://www.shanghaitower.com/news_2/14.html)与 [Gensler / CTBUH 论文](https://global.ctbuh.org/resources/papers/download/1006-the-parametric-design-of-shanghai-towers-form-and-facade.pdf)记录约 120° 旋转和 55% 收分。结合 OSM w376023554、w1573412411–15、w1573423824–26 等截面位置，以贴近圆三角的谐波轮廓逐段放样。顶部螺旋唇口落差和幕墙分隔为艺术拟合。分段不等于楼层数。
- **环球金融中心**（w10691100）：[森大厦](https://www.mori.co.jp/projects/swfc/)记录 492 m、观景空间 474 m；[KPF](https://www.kpf.com/project/shanghai-world-financial-center)介绍方形塔体和顶部开口。根据 w279942892 等构件的对角向定向，建造收曲双面、两侧塔臂及中部真正留空的梯形开口。开口尺寸为估算。
- **金茂大厦**（w376075961、r5602067）：[上海市政府资料](https://korean.shanghai.gov.cn/ko-PlacestoGo/20240724/096cf281cc1247bcbdd2590f1b0ab4ff.html)与 OSM 采用 420.5 m，[SOM 项目页](https://www.som.com/projects/jin-mao-tower/)整数值为 421 m。结合[设计师论文](https://global.ctbuh.org/paper/1012)，以 16、14、12、10、8、7、6、5、4、3、2、1 层的节奏收分，顶部另建八角冠部与细桅。
- **东方明珠**（w40778038）：[文旅部](https://sjfw.mct.gov.cn/site/dataservice/culdetails?curId=10&id=34847)记载总高 468 m、3 根斜撑、3 根立柱；[上海市土木工程学会](https://www.cnssce.org/50/201308/1220.html)提供主要球径和支撑尺寸；[运营方](https://smgpictures.opg.cn/cn/newsCenter/newsInfo/1579741574330097664.html)列出观光层。结合立柱 w520990194–196、中间连廊 w524195879–884 等，按三组支撑和塔轴定位球体，上下球直径分别为 45、50 m。太空舱直径取 15.5 m 近似，不同公开资料口径不一。
- **上海国际会议中心**（w40778072，双球 w164972678、w164972685）：依据[浙江省建筑设计研究院](https://www.ziad.cn/product/13.html)，主楼按 40 m、十一层理解，优先于 OSM 的 6 层标注；东西双球直径分别 50 m、38 m。球顶分别为场景地坪以上 54 m、48 m，系按[临江照片](https://news.sina.com.cn/o/2017-10-13/doc-ifymvece1822783.shtml)视觉估算，不代表设计院发布了这两个高程。[市会展业公共信息服务平台](https://expo.sww.sh.gov.cn/browser/detail.jspx?code=402881e144722a710144762b4a07000c)说明外饰与玻璃拼花。弧形窗、石材拱券和世界图案为原创简化；图案无国界、非地图用途。

## 重建与检查

将 `landmarks.py` 和 `convention.py` 放在同一可导入目录。Blender 5.2.1 自带的 bpy、numpy 和 mathutils 即可，不依赖网络。以下代码应在空场景内调用；函数不会自动删除既有对象。

```python
from landmarks import add_landmark, SPECS
from convention import add_convention
for key, (position, angle, height) in SPECS.items():
    obj = add_landmark(key, position, angle)
add_convention()
```

四塔实际导出按世界相对位置放置；并列比较图为独立相机预览，临时改变水平位置和环球金融中心朝向，仅用于轮廓对比。五个模型的 Blender Mesh.validate() 均未要求修正；独立导出的两份 GLB 在 Khronos glTF Validator 中均为 0 错误、0 警告，信息项是纯色部件携带同一网格的 UV。完整城市请以最终主场景 QA 为准。

