# 勇者斗恶龙 · 星之继承者

一个纯前端、零依赖的 1280×720 像素风角色扮演游戏。所有地图、角色、怪物、建筑、战斗背景均由 Canvas 程序化绘制，音乐与音效由 WebAudio 实时合成，不加载任何外部图片或音频。

![标题画面](screenshots/01_title.png)

## 运行

直接双击 `index.html` 即可（推荐 Edge / Chrome）。

如果浏览器限制本地文件，或想用固定地址：

```powershell
cd dragon-quest
python -m http.server 8899 --bind 127.0.0.1
```

然后打开 <http://127.0.0.1:8899/>。

存档保存在浏览器的 localStorage 中；如果想从头开始，清除该页面的站点数据即可。

## 操作

| 按键 | 功能 |
| --- | --- |
| ↑ ↓ ← → / WASD | 移动、菜单选择 |
| Enter / Z / 空格 | 对话、调查、确认 |
| Esc / X / Backspace | 打开菜单、取消 |
| Shift | 奔跑 |
| M | 静音 / 恢复（含音乐与音效） |

标题画面可用 ↑↓ + Enter，也可以直接用鼠标点击。背景音乐默认关闭，标题画面的“音乐：关/开”按钮可单独开启；开关会记在浏览器里。切到其他标签页时音频会自动暂停。

## 冒险流程

1. **风车村**：与长老、村民交谈，熟悉操作；母亲会为你恢复。
2. **微风草原**：向南走到王都，沿途史莱姆、德拉克会主动送经验。
3. **王都**：进王城见国王，获得 300 金币；在铁匠铺换装备，教堂可以存档，旅店可以休息。
4. **幽影森林**：从草原西口进入，穿过森林北部的洞窟入口。
5. **幽影洞窟**：深处盘踞着暗龙帝。备好药草与咒文，触发最终战。
6. **结局**：击倒暗龙帝后进入终章。

## 系统

- **回合制战斗**：攻击 / 咒文 / 道具 / 防御 / 逃跑；暴击、MISS、防御减伤、属性成长。
- **咒文**：美拉（火球）、荷伊米（治疗）、斯库尔托（防御强化）；Lv3、Lv5 依次学会。
- **道具**：药草、魔法水、世界树之叶（战斗内复活）、翅膀（回村）。
- **装备**：4 把剑、4 件防具，购买/装备后实时重算攻防。
- **商店**：买 / 卖（半价），道具店与武器防具店。
- **存档**：教堂神官记录，或菜单「存档」页；标题「继续冒险」读取。
- **结局统计**：等级、金币、游戏时间、战斗次数。

## 画面

| 村庄 | 王都 |
| --- | --- |
| ![风车村](screenshots/02_village.png) | ![王都](screenshots/03_castle_town.png) |

| 森林 | 洞窟 |
| --- | --- |
| ![幽影森林](screenshots/04_forest.png) | ![幽影洞窟](screenshots/05_cave.png) |

![战斗](screenshots/06_battle.png)

所有场景以 32px 图块为基准，画布内部分辨率 1280×720，按窗口等比缩放并保持像素锐利；道路边缘用 mask + 不规则侵蚀做出自然草缘，洞窟用径向光罩与火光营造明暗。

## 目录结构

```
dragon-quest/
├─ index.html            入口
├─ css/style.css         DQ 风双线窗口、标题、战斗/菜单/商店 UI
├─ js/
│  ├─ util.js            工具、随机数、输入、存档封装
│  ├─ audio.js           WebAudio 芯片音乐与音效
│  ├─ art.js             地形、建筑、物件、室内
│  ├─ art-chars.js       角色、怪物、战斗背景、标题背景
│  ├─ world.js           地图数据、NPC、碰撞、传送、遭遇
│  ├─ battle.js          回合制战斗、咒文、道具、敌人 AI
│  └─ game.js            主循环、场景状态机、对话、菜单、商店、存档、结局
├─ tools/                开发期 headless Edge CDP 测试脚本
└─ screenshots/          成品截图
```

## 开发测试

项目开发时使用 Edge headless + Chrome DevTools Protocol 做自动化验收（无需 Playwright）：

```powershell
# 先启动静态服务
python -m http.server 8899 --bind 127.0.0.1

# 另开一个 headless Edge
& "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" `
  --headless=new --disable-gpu --no-first-run `
  --remote-debugging-port=9222 --user-data-dir="$env:TEMP\dqedge" `
  --window-size=1280,720 about:blank

node tools\gallery.js      # 生成 screenshots/ 下的成品截图
node tools\route.js        # 全地图连通性
node tools\doors.js        # 门、宝箱、NPC
node tools\flow.js         # 升级与战败救援
```

测试覆盖：启动/标题、新游戏、六张地图、全部传送点、商店买卖、旅店、教堂存档读档、国王奖励、宝箱、NPC 对话、战斗（攻击/咒文/道具/胜利/升级）、Boss 与结局、战败救援。

---

美术、音乐、代码均为本项目原创，可自由游玩与修改。
