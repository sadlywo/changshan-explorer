# 常山漫游

**[进入城区 · 在线试玩](https://sadlywo.github.io/changshan-explorer/)**　·　[地图](docs/screens/city-atlas.jpg)　·　[白马街区旧版](https://sadlywo.github.io/changshan-explorer/?classic)　·　[钟楼预览](https://sadlywo.github.io/changshan-explorer/?tower)

清晨从白马路出发，买一笼辣包子，穿过北门的灯笼巷，骑车过江。天色晚了，可以坐在滨江的长椅上看桥灯亮起来。

![城区版实机画面，常山大桥与江岸](docs/screens/city-intro.jpg)

**公开版采用原创虚构布局。** 地名、地标外观与早餐取材于浙江衢州常山。道路、河流、楼房和山体由程序生成，店名、价格与居民活动为游戏设计。请勿用作现实导航。支持 WebGL 2 的桌面浏览器可直接游玩，无需登录和地图密钥。触屏建议横屏。

## 从哪里出发

在首页点「选择出发地」，选地点与出行方式，点「直接前往」。想沿街走到下一站，在地图上选目的地，点「沿路导航」。切换交通方式时路线会更新。

| 推荐行程 | 沿途看点 |
| --- | --- |
| 白马路 → 白马公园 → 巷口夹饼 | 在两家早餐摊挑口味、等出餐、查看背包，或坐一会儿 |
| 北门老街 → 塔山公园 → 文峰广场 | 穿门楼走小巷，逛文峰塔和广场花坛 |
| 滨江路 → 常山大桥 → 紫港体育馆 → 金川大桥 → 南滨江路 | 骑行过江，傍晚沿江返回 |
| 赵家坪 → 新都大道 → 城南 → 富足山大桥 → 东方广场 → 常山站 | 驾车穿过住宅区、厂房和商业街，停车看站房与列车 |

[![北门老街](docs/screens/city-gate.jpg)](docs/screens/city-gate.jpg)

城区版设有 17 个出行点，街道与三个跨江通道连续相连。活动范围以街道、巷子、广场和可进入的滨水区域为主。建筑只做外景，背景山地不可攀爬。邮政钟楼的原址、钟面数和存续情况待核，保留[独立样机](data/overrides/clock-tower.json)。旧版与新版的存档相互独立。

## 怎么玩

点「进入常山」，按住 W 朝包子铺走，出现提示后按 E。两只辣包子花 4 元。按 G 找到自行车，靠近后按 F 骑行。停稳再按 F 下车，走到汽车附近换乘。按 M 选择想去的街区，随时可用 V 鸟瞰。

![桥上驾驶](docs/screens/city-ride.jpg)

| 操作 | 按键 |
| --- | --- |
| 打开全城地图、切换鸟瞰 | M，V |
| 步行、横移，骑车或开车时加速、倒车和转向 | WASD 或方向键 |
| 观察、锁定鼠标、退出锁定 | 鼠标拖动、双击、Esc |
| 快走或加力骑行，停车 | Shift，空格 |
| 点单、找街坊聊聊、坐长椅切换时段 | E |
| 换乘，骑车停稳后推行或恢复骑行 | F，P |
| 视角、背包和食用、导览目标、早晚 | C，B，G，T |
| 隐藏界面、安全复位、暂停与设置 | H，R，Esc |

触屏建议横屏，左侧摇杆移动，右侧拖动观察，点按换乘、互动与刹车。暂停面板可找回两辆车、调整音量和画质、减少晃动、改键或清档。默认初始 36 游戏币。售罄可等到次日，余额不足时可保留当前进度继续漫游。出餐期间移动即取消，交付时才结算。存档只写本机浏览器。不同端口和离线文件通常有各自的进度，浏览器拒绝存储时仅保留当次进度。

## 本地运行

项目使用 TypeScript、Three.js、Rapier 3D 和 Vite。以 Node.js 22.14.0 和 npm 验证。首次运行请执行以下命令，再打开终端显示的本地地址。

```sh
git clone https://github.com/sadlywo/changshan-explorer.git
cd changshan-explorer
npm ci
npm run dev
```

更新本地副本时，先保存改动，再执行 `git pull --ff-only` 和 `npm ci`。生产构建包含类型检查、静态文件检查和第三方声明，输出到 `dist/`。

```sh
npm test
npm run build
npm run preview
```

### 浏览器测试与模型导出

在另一个终端中将 `BASE_URL` 设为上一步打印的预览地址，保留末尾的斜杠。浏览器测试默认使用已安装的 Microsoft Edge，也可将 `PW_BROWSER` 设置为已安装的 Playwright 浏览器通道。以下为 PowerShell 示例。

```powershell
$env:BASE_URL = 'http://127.0.0.1:4173/'
$env:RUN = 'check'
npm run test:pages
node tests/city-paths.mjs
node tests/city-crossing.mjs
node tests/city-route.mjs
node tests/city-views.mjs
# 下列脚本回归旧版白马街区
npm run test:e2e
npm run test:extra
npm run test:walk
npm run shots
npm run test:perf
```

- 城区版的路径检查验证两套路网、三种碰撞范围和 51 种出发组合。长途测试用游戏物理模拟 7 段驾车和 6 段骑行。实时按键测试另行验证购物、换乘和刷新读档。
- 浏览器测试会将截图和记录写入 `output/playwright/<RUN>/`。
- `npm run portable` 生成单页离线试玩文件，并在断网环境中测试购买。
- `npm run models:export` 导出六个静态 GLB 到 `output/models/`，可运行 `node tools/check-models.mjs` 重新读入验证。导出和验证分别占用 5191 和 5193 端口。游戏中的人物动作、钟针、蒸汽与水面由运行时代码驱动。

### 布局与网站发布

公开布局由 [生成器](tools/demo_city.py) 独立生成，已将 [结果](src/city/illustration.json) 一并提交。日常运行无需安装 Python。需要改造街道时可用 Python 3.13、Shapely 2.2 运行 <code>python tools/demo_city.py</code>。变更后请检查路口、模型、出发点、实机画面和数据来源，经复核后在 [构建白名单](tools/validate/illustration.mjs) 更新散列值。

源码维护在 `main`。GitHub Pages 从独立的 `gh-pages` 分支读取静态文件。向 `main` 推送代码不会更新线上试玩。

发布前在干净的源码副本中运行 `npm ci` 和 `npm test`，将 `SITE_BASE` 设为 `/changshan-explorer/`，再运行 `npm run build`。检查 `output/public-audit.json` 和预览站点后，仅将通过检查的 `dist/` 内容与空的 `.nojekyll` 文件提交到网站分支。

[可选的 Actions 配置示例](.github/pages.yml.example)保留了拉取请求测试与手动发布流程，当前未启用。

## 实机与资料

[城区导览](docs/screens/city-atlas.jpg) · [常山大桥](docs/screens/city-ride.jpg) · [北门老街](docs/screens/city-gate.jpg)

旧版街区和独立预览的实机画面

[步行路口](docs/screens/corner.jpg) · [公园](docs/screens/parkWest.jpg) · [包子](docs/screens/bun-making.jpg) · [自行车](docs/screens/bike.jpg) · [驾驶](docs/screens/car.jpg) · [夹饼](docs/screens/pie-making.jpg) · [窄巷](docs/screens/lane.jpg) · [江边](docs/screens/bank.jpg) · [钟楼样机](docs/screens/tower.jpg) · [傍晚](docs/screens/dusk.jpg)

[资料来源与使用范围](ATTRIBUTION.md) · [第三方声明](THIRD_PARTY_NOTICES.md)

可在 [Issues](https://github.com/sadlywo/changshan-explorer/issues/new/choose) 中提交地点纠错或获授权的街景。照片请注明拍摄年月、站位、朝向和授权范围。优先需要能同时看清钟楼楼顶、底层门厅及相邻街口的画面。请先遮挡人脸、车牌、住址和联系方式，清除定位元数据。仅供私下核对的资料请勿上传。

本项目尚未为原创代码和美术资产指定开源许可证。第三方依赖沿用各自许可。
