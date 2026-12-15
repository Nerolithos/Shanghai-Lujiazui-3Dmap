# 虎丘路、圆明园路与南京东路的五处近景

轮廓及路向来自仓库 © OpenStreetMap contributors 的 bund-osm 数据；按房号、转角和街道一侧判别。照片用于观察，不随项目打包。表中高度为本版几何的视觉顶点，不是测绘数据。渲染选取同一条街的多组历史和现代外景特征，非对某日现状的原样记录。

|地点与参考照片|模型处理|模型顶高|
|---|---|---:|
|[亚洲文会大楼，虎丘路20号](https://www.historic-shanghai.com/wp-content/uploads/2022/07/Royal-Asiatic-Society-RAS-old.jpg) · [馆方街区口述资料](https://www.xiaoyuzhoufm.com/episode/69c2368dfdc405fbf603ac96)|西面窄立面，中轴弧顶窗、双窄竖窗，入口八边窗，阳台镂空纹样、RAS 女儿墙。未误用搜索结果中圆弧转角街楼。|27.045 m|
|[圆明园公寓，圆明园路115号](https://english.shanghai.gov.cn/cmsres/bc/bc990f1aa2dd47f98333eb0ddc91a72e/c81e728d9d4c2f636f067f89cc14862c.jpg) · [入口细部](https://youimg1.c-ctrip.com/target/10010y000000mfqf82DDC.jpg)|东侧双山墙及短坡屋面，红砖中心拱券和白色两翼，以照片可见的四排洞口为准，不将 OSM 六层均匀铺满外墙。|20 m|
|[真光大楼，圆明园路209号](https://sghexport.shobserver.com/html/baijiahao/2021/06/18/463443.html)|棕砖密肋、横向红砖间板、上部成组尖拱与后退顶楼。背部保留 L 形缺角。|35.28 m|
|[兰心大楼，圆明园路185号](https://w.atwiki.jp/youxiujianzhu/pages/105.html) · [街区资料](https://sh.people.com.cn/BIG5/n2/2022/1110/c350122-40189240.html)|非茂名路剧院。中央突出塔冠有转角砌块与拱券；门额 LYCEUM、两侧商铺深色雨棚。|32.91 m|
|[惠罗公司，南京东路100号](https://www.gzw.sh.gov.cn/shgzw_zxzx_gqdt/20260608/63f56cbd7e4f4db98596c464942434d7.html) · [历史沿革](https://www.thepaper.cn/newsDetail_forward_9138198)|西南切角、扇形顶饰、成束壁柱、黑色挑檐与展窗。依据临街照片取商铺加四层窗，不把 OSM 八层值误当作八排玻璃。|22.86 m|

非临街立面、窗数、退台深度、屋顶设备及缺少现状资料的装饰为推定；不复刻商户广告或逐店照明。原有轮廓负责行走与选取，不包含室内。五栋分 19 批，66,667 个三角形（网页另加 1 批、2 个三角形用于惠罗门额）。运行 `node --test tests/puxi-central63.test.mjs` 核验地址、几何、立面批次与高度；夜间统一接入原有时间参数。
