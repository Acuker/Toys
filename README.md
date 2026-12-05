# Toys

一些自制的像素 / 网页小玩具。

- [勇者斗恶龙：星之继承者](dragon-quest/) — 1280×720 的 DQ 风像素 RPG，纯前端、零依赖，地图 / 角色 / 怪物 / 战斗背景全部由 Canvas 程序化绘制，音乐与音效由 WebAudio 实时合成。

## 运行

```powershell
cd dragon-quest
python -m http.server 8899 --bind 127.0.0.1
```

然后打开 <http://127.0.0.1:8899/>，或直接双击 `dragon-quest/index.html`。
