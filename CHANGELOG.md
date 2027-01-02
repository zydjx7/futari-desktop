# FUTARI Desktop 更新日志

[下载安装包](https://github.com/zydjx7/futari-desktop/releases/latest) · [全部发布记录](https://github.com/zydjx7/futari-desktop/releases) · [主分支提交历史](https://github.com/zydjx7/futari-desktop/commits/main/)

## 2027-01-03 · 0.3.1（Mac）

- **桌面陪伴**　优化了穿衣、戴饰品、自由走动和跳跃时的渲染。小兔独自在桌面上时，手账和动态壁纸等窗口按需加载，减少后台占用。
- **保留存档**　按 [Mac 升级说明](README.md#在-mac-上升级) 安装，沿用日用版的本机兔窝和本地书夹。升级不会替你关闭原本开启的场景。使用云端兔窝的用户请保留 0.2.19。
- [下载 0.3.1 通用包](https://github.com/zydjx7/futari-desktop/releases/tag/v0.3.1) 适用于 macOS 12 及以上的 Apple 芯片和 Intel Mac。应用使用本地签名，尚未经过 Apple 公证。Windows 没有变化。

## 2026-12-31 · 0.3.0（Mac）

Windows 仍是 0.2.19。0.3.0 的源码和兔子的骨架不公开，本仓库的源码停在 0.2.19。

- **一条命令更新**　让电脑上的 AI 运行 [README](README.md) 最上面那条命令，旧版原地换成新版，名字、小橡果、衣服、摆设、照片和自己放的壁纸都留着。启动失败时会尝试恢复旧程序，并保留存档备份。
- **风景会动**　新增湖畔书页、风起草原和两张会下雪的雪松林。风吹过草会倒，兔子走过会把草拨开，湖水会动。日光书房可以下雨。
- **坐下来看书**　点地上摊开的书就能翻开，可以举高放低，会记住看到哪一页。书架上先有几篇短文，也能放进自己的 TXT 和 EPUB。书堆里还藏着一个推理小游戏。
- **衣橱**　连冬天的六件一共十四件，都装在程序里，打开就在小篮子里，不用小橡果。
- **转身和睡觉**　转身时背部的明暗过渡更平滑，修复在窝里睡觉时旁边偶尔多出一只兔子的问题。
- **存档更稳**　每次保存多留一份，存档坏了会接着上一份用。从 0.2.19 换过来时，旧存档原样另存为 `nest.before-0.3.json`。
- **更新方式**　画面、动作和内置短文随程序更新，个人书籍仍保存在本机，手账里不再有「检查并更新」。
- **云端兔窝**　Mac 0.3.0 暂时没有。连着云端兔窝的 Mac 请先留在 0.2.19。

## 2026-12-15 · 冬日小衣橱

本次更新通过桌宠资源包提供。正式资源以 [GitHub 发布记录](https://github.com/zydjx7/futari-desktop/releases) 中的签名版本为准。

- 本机自养的「小铺子 → 小衣橱」新增圣诞绒球帽、雪花围巾、冬青金铃、金珠冕冠、麋鹿头套和 POLICE 执勤背心。每件均为 0 颗小橡果，带回家后在小篮子穿戴。云端兔窝的商品由服务器提供。
- 帽子可以搭配围巾或金铃。背心和连帽绒衣沿用整件衣物的穿戴规则，穿上时收起帽子和颈饰，可保留眼镜。
- 手账增加日常端坐、四爪端坐和侧身刨地。正面刨地收爪后回到四爪端坐。两种端坐、穿衣动作和五种睡姿共用更新后的 41 条动作时间线。

## 2026-12-14

**在 Windows 上继续开发时，请先同步 `origin/main`。** 只从旧安装包或旧工作目录接着修改，可能漏掉另一端已经合并的修复。应用版本和资源版本分别显示在「手账 → 设置 → 兔窝存档」。

| 完整版本 | 内置资源 | 另行发布的资源 | 主要变化 |
| --- | --- | --- | --- |
| [0.2.19](https://github.com/zydjx7/futari-desktop/releases/tag/v0.2.19) | 2026.12.14.3 | [2026.12.14.4](https://github.com/zydjx7/futari-desktop/releases/tag/resources-v2-2026.12.14.4) | 恢复手账窗口拖动，增加 Mac 原生抓手，修正动作按钮换行 |
| [0.2.18](https://github.com/zydjx7/futari-desktop/releases/tag/v0.2.18) | 2026.12.14.2 | [2026.12.14.3](https://github.com/zydjx7/futari-desktop/releases/tag/resources-v2-2026.12.14.3) | 两种存档模式共用 GitHub 签名更新 |
| [0.2.17](https://github.com/zydjx7/futari-desktop/releases/tag/v0.2.17) | 2026.12.14.1 | 未单独发布 | 衣橱动作、手账点播、睡窝位置和 Mac 悬浮道具拖动 |

### 0.2.19 · 手账面板

- **Windows 和 Mac** 恢复手账顶部的可拖动区域。按住 FUTARI 字样或旁边空白处可移动窗口。点击名字仍能改名，右上角仍能关闭手账。旧版缺少窗口拖动权限，需要安装一次完整包。
- **Mac** 增加由 AppKit 直接处理的顶部抓手，减少网页异步转发鼠标事件时拖动失效的问题。抓手位于改名区域上方，避开关闭按钮。
- **资源 2026.12.14.4** 给 Windows 增加抓手提示，让「小兔动作」按钮保持单行。0.2.18 收到该资源后仍需升级应用才能拖动手账。

此前的修复只保存在 Mac 的一个本地副本里，后续从主分支构建时漏掉了它。现在请一起检查 [手账标题栏](desktop/ui/card.html)、[窗口权限](desktop/src-tauri/capabilities/card.json) 和 [Mac 原生抓手](desktop/src-tauri/src/platform/appkit.m)。[回归测试](desktop/tests/notebook-drag.test.mjs) 会检查这三处。手账窗口、兔子和道具各有自己的拖动逻辑，发布前要分别试拖。

[共用拖动修复](https://github.com/zydjx7/futari-desktop/commit/1093f9c) · [Mac 原生抓手](https://github.com/zydjx7/futari-desktop/commit/dd03441) · [资源和按钮修复](https://github.com/zydjx7/futari-desktop/commit/783a77b)

### 0.2.18 · GitHub 一键更新

- 本机自养和云端兔窝都从 GitHub 下载资源，账号和存档仍沿用原来的同步方式。用户无需输入密钥或登录 GitHub。
- 更换 Ed25519 验签公钥，使用独立的资源标签和缓存目录。发布者用 [签名脚本](desktop/scripts/sign-ui.mjs) 在本地签名。仓库仅保留公钥。
- 资源更新可以调整动作、贴图、手账等内容。涉及原生窗口权限、系统事件或更换公钥时，需发布完整程序。

[更新渠道与验签](https://github.com/zydjx7/futari-desktop/commit/610e107) · [签名工具和版本显示](https://github.com/zydjx7/futari-desktop/commit/65bc2a9) · [Windows 更新测试](https://github.com/zydjx7/futari-desktop/commit/9f2fcc7)

### 0.2.17 · 小兔动作、衣橱和兔窝

- **Windows 和 Mac** 支持衣橱允许的 32 种搭配（含裸兔），包括拖动挤眼、摸头弯眼和洗脸。手账可以点播 28 个基础动作及已摆出道具的互动。五种睡窝分别记录睡姿位置，主动休息和手动回窝共用同一位置。
- **Mac** 悬浮时只让兔子正在使用的窝、笼子或帐篷跟到应用窗口上方。可拖动区域随图案移动，松手保存位置。改善快速拖动和鼠标悬停响应。
- 旧版程序只认识部分手账动作，兼容逻辑仅转发当前手账中可用的动作。

[动作和悬浮道具](https://github.com/zydjx7/futari-desktop/commit/3e833f4) · [一键更新进度](https://github.com/zydjx7/futari-desktop/commit/a637a2c) · [旧版动作兼容](https://github.com/zydjx7/futari-desktop/commit/2ae3766)

### 验证记录

- 0.2.19 从 GitHub 更新到资源 2026.12.14.4 后，两个平台都通过了在线更新和重启检查。可查看 [Windows 测试](https://github.com/zydjx7/futari-desktop/actions/runs/49256581574) 和 [Mac 测试](https://github.com/zydjx7/futari-desktop/actions/runs/49256587325)。
- 在 Mac 独立测试存档中，更新前后均实测手账抓手能将面板向左移动 150 点。Windows 已验证更新和重启，尚未实测鼠标拖动手账。
