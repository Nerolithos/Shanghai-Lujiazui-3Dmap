# 陆家嘴的天气预设从哪里来？

网页模拟天气，不拉取实时观测。云底高度按**离地高度（AGL）**计；它和云顶高、大气边界层高度不是同一个量。云的厚度、形状、上层高度和移动方向是渲染预设，不是上海某天的实况。

## 两站 2024 年样本

来源：[Iowa Environmental Mesonet 的机场原始 METAR 观测档案](https://mesonet.agron.iastate.edu/request/download.phtml)。取 2024-01-01 00:00 UTC（含）至 2025-01-01 00:00 UTC（不含），使用 METAR 和 SPECI；浦东 ZSPD 17,867 条，虹桥 ZSSS 17,951 条。按站点时间去重，每条报告等权，英尺乘 0.3048 转米。缺测、不报告具体高度、垂直能见度等不按云底高度处理。

| 样本条件 | 浦东：样本数 / 均值 / 中位数 | 虹桥：样本数 / 均值 / 中位数 |
| --- | --- | --- |
| 最低有明确高度的 FEW/SCT/BKN/OVC 层 | 7,859 / 530 m / 488 m | 7,637 / 600 m / 488 m |
| 无雨/毛毛雨标志，最低 SCT/BKN/OVC 云底 <2,500 m | 4,534 / 582 m / 488 m | 4,109 / 662 m / 610 m |
| 有雨/毛毛雨标志，最低 BKN/OVC 云底 | 1,787 / 335 m / 244 m | 1,886 / 337 m / 274 m |

这是两机场的**条件统计**，不是上海全市、多年或全天候平均；观测频率、SPECI 特殊报告、航空云高报告机制都会影响分布。网页据此选约 **540 m** 的多云低云层、约 **260 m** 的降雨低云层。从地面仰望，穿过云层的视线会随云团移动而逐渐失去能见度；有云并不意味着每个高楼都时刻被遮住。

## 复算

用下方命令取得原始字段。本工具仅用于研究复算，网页运行不需要 Python 或联网请求气象数据。

~~~sh
for station in ZSPD ZSSS; do
  curl -fsSL "https://mesonet.agron.iastate.edu/cgi-bin/request/asos.py?station=$station&data=skyc1&data=skyl1&data=skyc2&data=skyl2&data=skyc3&data=skyl3&data=skyc4&data=skyl4&data=wxcodes&year1=2024&month1=1&day1=1&year2=2025&month2=1&day2=1&tz=Etc%2FUTC&format=comma&latlon=no&direct=no&report_type=3&report_type=4" -o "$station.csv"
done
python3 scripts/cloud-base.py ZSPD.csv ZSSS.csv
~~~
