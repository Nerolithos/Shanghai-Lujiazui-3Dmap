# 浦东三处单体外观复原

| 对象 | GIS 主体 | 本轮浏览器资产 |
| --- | --- | --- |
| 上海环球金融中心 | `w10691100` + 裙楼 `w165591946` | 收分塔楼、真正贯通的梯形口、独立商业裙楼、街道入口及屋顶 |
| 正大广场 | `w40779113` | 区分朝环岛的东立面、街角及临江圆厅；按上海照片，不使用用户图组中的合肥正大广场 |
| 中国平安金融大厦 | `w520990201` | 古典石材柱廊、塔身分层腰线和独立穹顶；170 m 塔身，203 m 含冠部 |

主要参考为 [KPF 环球金融中心](https://www.kpf.com/project/shanghai-world-financial-center)、[森大厦](https://www.mori.co.jp/en/projects/swfc/)、[环金商业楼层目录](https://www.swfc-shanghai.com/building_retail.php?l=en)、[JERDE 正大广场项目档案](https://www.jerde.com/projects/8354/super-brand-mall)、[正大广场运营方](https://superbrandmall.com/en/about-us)、[正大集团官网](https://www.cpgroup.cn/cmscontent/%E5%8A%A9%E5%8A%9B%E6%B6%88%E8%B4%B9%E5%8D%87%E7%BA%A7-%E4%B8%8A%E6%B5%B7%E6%AD%A3%E5%A4%A7%E5%B9%BF%E5%9C%BA%E5%9B%BD%E8%B4%A7%E6%AD%A3%E5%BD%93%E2%80%9C%E6%BD%AE%E2%80%9D-2195.html)、[平安金融大厦幕墙施工方](https://mcw.jangho.com/html/gongchengyeji/guoneigongcheng/2013/0111/130.html) 与 [上观建筑资料](https://www.shobserver.com/sgh/detail?id=1756967)。参考照片未打包为素材。

三处都是视觉导览模型，不是 BIM。商铺招牌、室内可见部分、不可见立面的材料与局部几何皆为示意。环金的街层商业依官方目录为 B2–3F；网页主要还原街层外观，不提供可进入的完整楼层。观景模式只隐藏视线附近的环金塔身，不隐藏裙楼。

回归：`npm test`；构建后用 `MAP_URL=http://127.0.0.1:4210 node tests/pudong-retail-browser.mjs` 验证搜索、昼夜和观景切换。
