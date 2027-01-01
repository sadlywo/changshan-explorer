# 常山漫游 · 资料来源与使用范围

## 公开试玩版

游戏使用原创示意布局，模型在浏览器中由程序生成。公开仓库包含源码、模型生成参数、测试、工具与游戏截图，未附带原始地理数据、卫星影像、实景照片或字体文件。项目所有者尚未指定原创部分的开源许可证。

| 输出 | 生成器 | 素材和加工 | 外部依赖 |
| --- | --- | --- | --- |
| 城区街道、楼房、桥梁、地表、山体与导航 | tools/demo_city.py、src/city/illustration.json、src/city | 由自定街道、函数曲线和固定随机种子生成。仓库提供完整的生成逻辑，未载入第三方地图数据 | Three.js，构建游戏布局时使用 Shapely |
| 北门、塔山、广场、体育馆、商业街、车站与列车 | src/city/landmark*.ts、world.ts、rail.ts 等 | 以程序绘制几何、材质和文字，位置与比例为游戏设定 | Three.js，系统字体 |
| 塔山三处、德川行、里择祠、傥溪桥、老图书馆、胡柚交易中心与文化博览中心 | [九处地标与实景来源](docs/城区地标补遗.md) | 对照资料手工编写几何和程序材质。参考照片仅作目视比对，游戏展示的是不同时期的场景 | Three.js，系统字体 |
| 站房、体育馆、广场、寺院、民居和牌坊 | [六处建筑与分项资料](README.md#六处建筑与街上的人) | 以街景、规划及航拍为视觉参考，立面、街巷、题匾和材料由代码重新绘制，含推估 | Three.js，系统字体 |
| [玩家与居民](docs/人物模型与动作.md) | src/vehicles、src/shops/vendor.ts | 虚构角色，顶点、配色、关节和动作由程序生成 | Three.js |
| 旧版白马生活街区、后巷与河岸 | src/world/district.ts、facades.ts、lane.ts、everyday.ts、river.ts | 米制示意布局，规则网格、材质、字牌及天空由代码生成。未从地图描线，未使用实拍贴图 | Three.js，系统字体 |
| 邮政钟楼样机 | src/world/tower.ts、data/overrides/clock-tower.json | 原创办公楼与单面表盘，假设值在 preview 下，真实位置为空 | Three.js |
| 两处早餐摊、店主与物件 | src/shops | 几何体、顶点色、蒸汽粒子、关节和手工关键帧 | Three.js，系统字体 |
| 车辆、行人和交通信号 | src/vehicles、src/npc | 原创网格、动态骨架、车辆部件、信号时序 | Three.js |
| 环境声音、UI 与截图 | src/ui、index.html、tests | Web Audio 合成短音效，手绘 SVG，系统字体回退。截图来自实时浏览器 | 浏览器、自带字体，未打包字体文件 |
| GLB 快照 | tools/export.ts、tools/models.mjs | 按上述模型导出静态快照，带有实例化扩展的文件需相应阅读器。水面着色器、蒸汽、逻辑和实时动画不随静态模型导出 | Three.js GLTFExporter |

程序所用第三方许可见 [THIRD_PARTY_NOTICES](THIRD_PARTY_NOTICES.md)，生产页中也包含其原文。物理运行时为 Rapier 3D Compat，WASM 打进脚本。TypeScript、Prettier、Playwright 和 Vite 是开发工具。未下载或嵌入第三方音乐、录音和人物肖像。GLB 中的字牌为本机 Canvas 光栅化结果，单独再分发前需确认字形适用授权。

## 街景和饮食参考

- [浙江在线的白马公园报道](https://cs.zjol.com.cn/gfkxc/202301/t20230118_25321115.shtml)是公园低栏、草坪和对街底商的参考。[公园周边小道报道](https://www.apdnews.com/post/2eae505)提供了树荫和围墙的线索。
- [常山味道](https://m.thepaper.cn/newsDetail_forward_32304662)和[小城微旅行](https://m.thepaper.cn/newsDetail_forward_32961067)提供地方饮食参考。摊位名称、人物、位置和价格均为游戏设定。
- [2015 年公共自行车服务点资料](https://m.csw0570.com/e/action/ShowInfo.php?classid=3&id=1742)中出现过邮政钟楼的称呼，仅作历史线索。样机尺寸、立面与钟面布置为创作假设。

- [北门街报道](https://tidenews.com.cn/news.html?id=3196896)、[文峰广场俯瞰图](https://commons.wikimedia.org/wiki/File:俯瞰常山文峰广场_-_panoramio.jpg)、[常山站站房](https://commons.wikimedia.org/wiki/File:201712_Changshan_Station.jpg)、[体育馆报道](https://tidenews.com.cn/news.html?id=3554260)和[常山大桥资料](https://www.china-qiao.com/ql15/qzql/qzql020.htm)作为外观线索。游戏内的门楼、广场、站房、体育馆与桥梁均由代码建模，未附带上述照片或以其作贴图。

这些资料用于了解地方日常生活。正文、原图、地图瓦片和可还原真实位置的图层均未随游戏分发。
