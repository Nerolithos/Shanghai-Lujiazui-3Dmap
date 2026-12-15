# 江西中路弧形街角与两座洋行

按项目 OSM 轮廓（© OpenStreetMap contributors）逐栋重建。只用照片研究，不打包照片。下列尺寸为地图外观复原，非测绘；三座街角楼替换旧的高层通用体块，并非在旧外墙上增加一层窗。

- **都城饭店**：参考[黄浦建筑可阅读](https://www.thepaper.cn/newsDetail_forward_16351193)、[现场照片](https://upload.wikimedia.org/wikipedia/commons/5/59/Hotel_Metropole%2C_Shanghai.jpg)。14 层、49.98 米；以原有内凹折线组织转角，收分阶次、窗台、拱楣和入口挑檐按照片估计。
- **福州大楼**：同一资料中有街角及姊妹楼说明。保留自己朝西北的凹面弧线及不规则后墙，独立收分和门廊。45.5 米沿用本地图近似高度，14 层为姊妹楼比照，不是实测。
- **建设大厦**：参考[华东院 2025 年修缮资料](https://thirdpage.thepaper.cn/h5/jrtt/31155355)及[街口照片](https://www.quanhuaoffice.com/images/hpq/jianshe01.jpg)。18 层，58.5 米沿用层数换算。用较深基座、竖肋、钢窗与窗下金属嵌板区分于两座姊妹楼。
- **安培洋行**：[上海房管局地址核对](https://fgj.sh.gov.cn/yxlsjzjk/20230104/81d99ed3a8b3439389e9b603f588a748.html)及[修复建筑师项目](https://davidchipperfield.com/projects/rockbund-project)的[东向街景](https://davidchipperfield.com/media/Projects/769-Rockbund-Project/769-dca-rockbund-fangfang-tian-01.jpg)。东侧长立面及南端圆角、双山花、中央突出砖塔与门柱，17.91 米为推定最高点。
- **仁记洋行**：[黄浦档案](https://web.chinamshare.com/shhpdst/tzypc/dacl/26944871.shtml)、[市民政局资料](https://mzj.sh.gov.cn/lnb-wsws/20200518/MZ_LNB12_16751.html)、[Virtual Shanghai 图档](https://www.virtualshanghai.net/photos/images?ID=1573)。南侧开间、清水红砖、外廊腰线和街角圆锥尖塔；21.83 米含推定塔尖。未套用相邻粉红色商铺的照片。

两洋行背巷窗位、屋面坡向、檐口、门窗分格与高层退台深度均为外观推定。夜景采用材质着色。执行 `node --test tests/puxi-mid63.test.mjs` 检查位置属性、顶部、材质批次及唯一性。
