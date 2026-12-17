import { astor,signal,mosque,sansui,yangshan,wanhua,stage } from './heritage.js'
import { fosun,aquarium,ifc,apple,shipyard,pier,chen } from './places.js'
import { insurance,cfic,jasper,taiping,seng,times,icbc,life,chartered,regent,world } from './towers.js'

// OSM id, public name, corrected/estimated top (null retains the map),
// camera-facing normal in world X/Z, search aliases, references, batch tile.
const documented=new Set(['w965004738','w499430063','w166127743'])
export const entries=[
  [astor,"w293504494","浦江饭店",28.3,[0.55,0.84],["中国证券博物馆","礼查饭店","Astor House Hotel"],["https://csm.sse.com.cn/","https://wenhui.whb.cn/zhuzhan/ms/20180524/198834.html"],"Suzhou Creek"],
  [signal,"w440730276","外滩信号台",49.8,[0.81,-0.59],["外滩气象信号台","Gutzlaff Signal Tower"],["https://www.shobserver.cn/sgh/detail?id=4090133","https://www.trip.com/moments/detail/shanghai-2-122152024"],"Bund"],
  [mosque,"w1343630535","福佑路清真寺",14,[-0.11,-0.99],["Fuyou Road Mosque","北寺"],["https://www.meet-in-shanghai.net/cn/district-level-cultural-relics-protection-unit/fuyou-road-mosque-084266/","https://www.tripadvisor.com/Attraction_Review-g308272-d8134433-Reviews-Fuyou_Road_Mosque-Shanghai.html"],"Yuyuan"],
  [sansui,"w428179901","三穗堂",9,[0.26,0.97],["豫园三穗堂","Sansui Hall"],["https://www.shwm.gov.cn/TrueCMS/shwmw/wmyw/content/00f4b481-2ab5-48fb-a61f-30595576c96b.html","https://www.meet-in-shanghai.net/en/news/hai-streets-the-ancient-and-little-known-history-of-yuyuan-garden-575580/"],"Yuyuan"],
  [yangshan,"w428179902","仰山堂",10.85,[-0.26,-0.97],["卷雨楼","豫园仰山堂","Yangshan Hall"],["https://gs.ctrip.com/html5/you/sight/shanghai2/2037557.html","https://www.xiangshanbang.org.cn/uploads/file/20240304/yuanyetushuo.pdf#page=71"],"Yuyuan"],
  [wanhua,"w428179912","万花楼",10.6,[0.08,0.997],["豫园万花楼","Wanhua Chamber"],["https://4travel.jp/os_shisetsu/10507994","https://www.shwm.gov.cn/TrueCMS/shwmw/wmyw/content/00f4b481-2ab5-48fb-a61f-30595576c96b.html"],"Yuyuan"],
  [stage,"w428196078","豫园古戏台",9.92,[-0.18,-0.98],["古戏台","Yu Garden Stage"],["https://www.yugarden.com.cn/Page/WxyGarden/introduce-detail6.html","https://english.shanghai.gov.cn/en-FestivalsCelebrations/20240607/e00012dff7194bf3a84a785f53e60701.html"],"Yuyuan"],
  [fosun,"w520214798","复星艺术中心",26,[0.5,0.86],["上海复星艺术中心","Fosun Foundation Shanghai"],["https://www.fosunfoundation.com/en/","https://www.fosun.com/Upload/202102/20210209222253_9066.pdf#page=17"],"Bund"],
  [insurance,"w135840678","中国保险大厦",null,[-0.988,-0.13],["China Insurance Building","陆家嘴东路166号"],["https://www.smartshanghai.com/venue/18817/china_insurance_building_lujiazui_dong_lu","https://www.colliers.com.cn/zh-cn/news/bc24-20240507insurancebuilding"],"Century Avenue"],
  [aquarium,"w404676268","上海海洋水族馆",22.5,[0.63,0.77],["Shanghai Ocean Aquarium","水族馆"],["https://www.sh-aquarium.com/About/index.aspx","https://intotravelchina.com/attractions/shanghai_attraction/Shanghai-Ocean-Aquarium.html"],"Riverside"],
  [ifc,"w526005642","上海国金中心商场",null,[-0.45,-0.89],["IFC Mall","国金商场"],["https://www.benoy.com/projects/shanghai-ifc/","https://www.smartshanghai.com/venue/5584/IFC"],"Riverside"],
  [apple,"w255624910","Apple 浦东",13.4,[-0.44,-0.9],["浦东苹果店","苹果浦东","Apple Pudong"],["https://www.songjiang.gov.cn/xwzx/001001/20240807/24c52b60-1fa9-4fcf-b3d2-24797d2a7d5e.html","https://digicool.org/wp/?attachment_id=13762"],"Riverside"],
  [shipyard,"w166110060","1862船厂",19,[0.12,0.99],["船厂1862","1862时尚艺术中心","MIFA 1862","Shipyard 1862"],["https://kkaa.co.jp/project/mifa-1862-shipyard/","https://m.thepaper.cn/newsDetail_forward_14199694"],"Shipyard"],
  [pier,"w10639412","东昌路渡口",12,[0.72,-0.69],["东昌路码头","东昌路轮渡","Dongchang Road Ferry"],["https://jp.trip.com/travel-guide/attraction/shanghai/dongchang-road-pier-94502/","https://k.sina.cn/article_3314572264_pc5905be802700oozw.html"],"Riverside"],
  [chen,"w165168180","陈桂春住宅",8.25,[0.26,0.97],["颖川小筑","陈桂春故居","Yingchuan Xiaozhu"],["https://finance.sina.com.cn/roll/2025-06-10/doc-inezraiy3274130.shtml?froms=ggmp","https://www.meet-in-shanghai.net/en/news/shipping-magnates-centuryold-mansion-not-a-relic-but-a-bridge-between-past-and-future-802346/"],"Century Avenue"],
  [cfic,"w965004738","中国金融信息中心",99.4,[-0.81,-0.58],["中金中心","东方蓝宝石","CFIC"],["https://www.ljzfin.com/about","https://news.dichan.sina.com.cn/news/dff95c64-ff94-4cac-80ea-13c48e1c1004","https://www.biwuke.com/xhlgjzx/chanpininfo/103.html"],"Riverside"],
  [jasper,"r12981309","中融碧玉蓝天大厦",null,[-0.52,0.85],["中融碧玉蓝天","Zhongrong Jasper Tower"],["https://www.ljzfin.com/news/info/6658.html","https://www.workplace.sh.cn/product-detail/ZhongRongJasperTower","https://www.skyscrapercenter.com/building/zhongrong-jasper-tower/1259"],"North Finance"],
  [taiping,"w135635393","太平金融大厦",null,[0.13,0.99],["Taiping Financial Tower"],["https://www.skyscrapercenter.com/building/taiping-financial-tower/1527","https://www.smartshanghai.com/venue/18798/taiping_finance_tower_yincheng_zhong_lu_"],"Century Avenue"],
  [seng,"w965047400","恒生银行大厦",null,[-0.84,0.54],["森茂国际大厦","Hang Seng Bank Tower"],["https://www.senmao-china.com/about.html","https://www.sh-kuaizu.com/zlp/593.html"],"North Finance"],
  [times,"r12981053","时代金融中心",null,[-0.56,0.83],["One Lujiazui","时代金融大厦"],["https://sdjrzx.51cbd.com/185.html","https://m.baike.com/wikiid/6826461632034692820"],"North Finance"],
  [icbc,"w499430063","工银大厦",249.99,[0.24,0.97],["上海工银大厦","中国工商银行大厦","ICBC Tower"],["https://www.thepaper.cn/newsDetail_forward_19241809","https://www.siadr.com/projectdetails/5c3c2a99e4d1cc065ffba499/"],"Shipyard"],
  [life,"w499430061","中国人寿金融中心",null,[0.23,0.97],["国寿中心大厦","国寿中心","China Life Financial Center"],["https://www.iachina.cn/art/2017/1/3/art_23_7112.html","https://www.biwuke.com/095/chanpininfo/106.html"],"Shipyard"],
  [chartered,"w166127743","渣打银行大厦",120,[-0.84,0.54],["渣打大厦","Standard Chartered Tower"],["https://www.dichandadang.com/en/office-leasing/shanghai/pudong/standard-chartered-tower","https://pdf.dfcfw.com/pdf/H3_AS201202220003117004_1.pdf#page=10"],"Century Avenue"],
  [regent,"w113520430","21世纪大厦",null,[-0.33,0.94],["二十一世纪大厦","21st Century Tower","浦东丽晶酒店塔楼","Regent Shanghai Pudong Tower"],["https://www.jiemian.com/article/10984035.html","https://www.travoh.com/stays/regent-shanghai-pudong-hotel-shanghai-china/"],"Century Avenue"],
  [world,"r12981303","世界金融大厦",null,[-0.84,0.53],["World Finance Tower","陆家嘴环路900号"],["https://en.wikipedia.org/wiki/World_Finance_Tower","https://m.21jingji.com/article/20250507/fd901e016696ae5e91ef14833de8750a.html"],"North Finance"],
].map(([build,id,name,height,facadeNormal,aliases,sources,tile])=>({
  build,id,name,height,facadeNormal,aliases,sources,tile,
  heightSource:documented.has(id)?'documented':undefined,
}))
