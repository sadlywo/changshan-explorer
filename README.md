# 常山漫游

**[进入常山 · 在线试玩](https://sadlywo.github.io/changshan-explorer/)**　·　[查看钟楼样机](https://sadlywo.github.io/changshan-explorer/?tower)　·　[操作说明](#怎么玩)

在浙江常山的街头吃一顿早饭。步行到阿满包子铺，骑车去白马公园，再开过十字路口，去巷口买一份夹饼。也可以直接散步到江边，看天色慢慢暗下来。

**当前为原创示意街区试玩版。** 推荐使用支持 WebGL 2 的电脑浏览器，手机请横屏。无需登录或地图密钥。

![白马生活街区实机画面](docs/screens/intro.jpg)

## 可游玩的范围

主游戏采用原创示意布局。一个单位对应一米。边界为 X 轴 -137 到 137、Z 轴 -126 到 96 的矩形，建筑、树池、车辆和围栏等会挡路。不能把整个包围框当作已复原面积。

- 主街东西向共 274 米可探索。北侧两个 87 米连续铺面区段各有 8 个单元，沿线从 -99 到 +99 米，含中间 24 米路口。对面还有 7 个单元，支路两侧共 8 个。31 个主街与支路立面使用模块组合，并非 31 栋实地测定建筑。
- 公园有小方砖广场、双头灯、低栏、长椅、红褐色绿篱及南侧树荫小道。东南侧增加窄巷，22 个小型门面单元分布在两侧。北端能走到滨水步道，远景斜拉桥和对岸仅供观景。
- 白马路、白马公园与当地早餐提供了创作参考。游戏中的道路角度、店铺顺序、公园入口、街宽和楼高均为演示设定。这里没有复原整个县城，请勿据此导航。
- 通过开始画面的「钟楼预览」打开独立样机，可切换四个机位。邮政钟楼的真实位置、钟面数、建筑形制和存续情况待核。[样机参数](data/overrides/clock-tower.json)中保留了这些未知项。

## 怎么玩

点击「进入常山」，按住 W 朝包子铺走，出现提示后按 E。选两只辣包子花 4 元。收好后跟左下方的方向箭头找公园一侧的自行车。按 F 上车，向前骑约 16 米，留出倒车空间，空格停稳再按 F。走到汽车附近按 F，上车后沿原方向过路口。停车下车，按 T 进入傍晚，走到对面巷口夹饼摊选不辣的夹饼花 6 元。整条路线可以自由跳过。店名、角色、营业时间和价格均为虚构。

| 操作 | 按键 |
| --- | --- |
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
npm run test:e2e
npm run test:extra
npm run test:walk
npm run shots
npm run test:perf
```

- 浏览器测试会将截图和记录写入 `output/playwright/<RUN>/`。
- `npm run portable` 生成单页离线试玩文件，并在断网环境中测试购买。
- `npm run models:export` 导出六个静态 GLB 到 `output/models/`，可运行 `node tools/check-models.mjs` 重新读入验证。导出和验证分别占用 5191 和 5193 端口。游戏中的人物动作、钟针、蒸汽与水面由运行时代码驱动。

### 网站发布

源码维护在 `main`。GitHub Pages 从独立的 `gh-pages` 分支读取静态文件。向 `main` 推送代码不会更新线上试玩。

发布前在干净的源码副本中运行 `npm ci` 和 `npm test`，将 `SITE_BASE` 设为 `/changshan-explorer/`，再运行 `npm run build`。检查 `output/public-audit.json` 和预览站点后，仅将通过检查的 `dist/` 内容与空的 `.nojekyll` 文件提交到网站分支。

[可选的 Actions 配置示例](.github/pages.yml.example)保留了拉取请求测试与手动发布流程，当前未启用。

## 实机与资料

[步行路口](docs/screens/corner.jpg) · [公园](docs/screens/parkWest.jpg) · [包子](docs/screens/bun-making.jpg) · [自行车](docs/screens/bike.jpg) · [驾驶](docs/screens/car.jpg) · [夹饼](docs/screens/pie-making.jpg) · [窄巷](docs/screens/lane.jpg) · [江边](docs/screens/bank.jpg) · [钟楼样机](docs/screens/tower.jpg) · [傍晚](docs/screens/dusk.jpg)

[资料来源与使用范围](ATTRIBUTION.md) · [第三方声明](THIRD_PARTY_NOTICES.md)

可在 [Issues](https://github.com/sadlywo/changshan-explorer/issues/new/choose) 中提交地点纠错或获授权的街景。照片请注明拍摄年月、站位、朝向和授权范围。优先需要能同时看清钟楼楼顶、底层门厅及相邻街口的画面。请先遮挡人脸、车牌、住址和联系方式，清除定位元数据。仅供私下核对的资料请勿上传。

本项目尚未为原创代码和美术资产指定开源许可证。第三方依赖沿用各自许可。
