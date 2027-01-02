# FUTARI Desktop · 焦糖兔

焦糖兔是一个可以离线饲养的 Windows 和 macOS 桌宠。轻点兔子可以摸摸它的头，双击它就能翻开手账，喂它吃草、给它摆窝，或挑一张陪工时用的场景壁纸。[FUTARI 网页版源码](https://github.com/zydjx7/futari-web)

[中文更新日志](CHANGELOG.md) · [发布记录](https://github.com/zydjx7/futari-desktop/releases) · [提交历史](https://github.com/zydjx7/futari-desktop/commits/main/)

## 在 Mac 上升级

把这个仓库的网址交给电脑上能执行命令的 AI，请它帮你把 FUTARI 升到最新版。也可以在终端自己执行下方命令。适用于 macOS 12 及以上的 Apple 芯片和 Intel Mac。

**正在使用云端兔窝的用户请暂时保留 0.2.19。** 这一版只支持本机兔窝，安装器发现云端存档会停止升级。

```sh
curl -fsSL https://github.com/zydjx7/futari-desktop/releases/latest/download/install-mac.sh | bash
```

- 请给安装器几分钟时间。它会从 GitHub 下载通用安装包，校验文件和应用签名，退出日用版，替换应用程序，再启动新版。独立试用版的存档不会自动合并。中途断网可以重试。
- 安装后，核对兔子的名字、余额和物品数量。交给 AI 操作时，请它把安装器最后一条结果告诉你。若提示存档有差异，保留现有文件和备份，先不要重复安装。
- 升级沿用 `~/Library/Application Support/app.futari.desktop/` 中的本机存档。从 0.2.19 第一次升级时，应用会把原存档另存为 `nest.before-0.3.json`。个人书籍保存在 `~/FUTARI/books/`，公开下载不附带私人藏书。
- 安装器需要联网、读写应用程序目录和用户缓存、打开应用。电脑可能要求确认应用管理权限。正常情况下不需要管理员密码，若系统提示授权，请先核对应用来源。想先查看脚本，请去掉命令末尾的 `| bash`。
- 若新版没能启动，安装器会尝试恢复旧程序。恢复程序不会自动撤销存档迁移。如果共享和个人应用程序文件夹各有一份，请从安装器更新的位置打开。

换好后看不到兔子，就点屏幕顶部菜单栏的兔子图标，选「仅在桌面」。

## 下载与启动

Mac 现在是 0.3.1，Windows 仍是 0.2.19。

| 系统 | 下载 | 启动方式 |
| --- | --- | --- |
| Windows x64 | [Windows 0.2.19 ZIP](https://github.com/zydjx7/futari-desktop/releases/download/v0.2.19/FUTARI-Desktop-Windows-x64.zip) | 解压整个文件夹，保留其中的 `scenes` 目录，双击 `FUTARI Desktop.exe`。需要 WebView2 运行时。 |
| macOS 12 及以上 | [macOS 0.3.1 通用 ZIP](https://github.com/zydjx7/futari-desktop/releases/download/v0.3.1/FUTARI-Desktop-macOS.zip) | 建议用上面的命令。自己动手装时，先退出旧版，解压后将 `FUTARI Desktop.app` 拖入「应用程序」，选「替换」。第一次打开若被拦下，去「系统设置 → 隐私与安全性」点「仍要打开」。Apple Silicon 和 Intel Mac 使用同一个包。 |

0.3.1 减少了小兔穿戴衣服、饰品并在桌面自由活动时的资源占用。升级会保留原来的布置。希望办公时占用更低，可以关掉动态壁纸，把地上的书和摆件收回背包，衣服和饰品可以照常穿戴。阅读、场景和小游戏仍然保留，见[更新日志](CHANGELOG.md)。

按住手账顶端的 FUTARI 字样或旁边的空白处即可移动窗口。Mac 上也可以直接拖动顶部两条短横线。点击名字可改名。

手账「小篮子 → 小兔动作」可以点播动作，还可以选择与已摆出的道具互动。Mac 悬浮置顶时，小兔所在的窝或笼子仍显示在应用窗口上方。按住笼框或窝沿拖动，松手即可保存位置。

## 后续更新

**Mac**　从 0.3.0 起，画面、动作和内置短文随程序更新。个人书籍保存在 `~/FUTARI/books`，公开安装包不附带个人书籍。再次升级时，运行上面的命令即可。手账里不再有「检查并更新」。

**Windows**：从 0.2.18 起，兔窝从 GitHub 获取已签名的资源更新。双击小兔，打开「手账 → 设置 → 兔窝存档」，点「检查并更新」。如果已下载，点「一键更新并刷新兔窝」。更新完成后可在同一处看到「已验签资源」及版本号。无需登录 GitHub 或手动下载资源文件。涉及原生窗口、系统快捷键等程序功能的更新仍需安装完整包。从 0.2.18 或更早版本升级时，请先退出旧版，下载上面的完整包并安装一次，存档会保留。

**云端兔窝**　只有 0.2.19 支持，0.3 系列的 Mac 版暂时只能本机自养。连着云端兔窝的 Mac 请先留在 0.2.19，更新脚本遇到它也会停下，不会替换。

## 桌面操作

| 操作 | Windows | macOS |
| --- | --- | --- |
| 循环切换小兔状态（隐身 → 仅在桌面 → 悬浮置顶） | `Alt + Q` | `Option + J` |
| 开关场景壁纸 | `Alt + W` | `Option + K` |
| 打开手账 | 双击或右键点击兔子 | 双击或辅助点按兔子 |
| 坐下来看书 | 暂无 | 点地上摊开的书，按 `Esc` 合上 |

兔子隐身后也能用快捷键叫回来，或点击 Windows 系统托盘、macOS 菜单栏里的兔子图标切换状态。喂食、布置兔窝和自定义场景的详细操作见 0.2.19 的 [Windows 使用说明](desktop/使用说明.txt) 和 [macOS 使用说明](desktop/使用说明-macOS.txt)，0.3.0 新增的操作写在 Mac 压缩包里的「先看这里.txt」。

## 从源码构建

本仓库公开的是 0.2.19 的源码，可直接克隆。0.3 系列的源码和兔子的骨架不公开。构建环境使用 Node.js 24 和 Rust stable。Windows 需要 Visual Studio C++ Build Tools 和 WebView2，macOS 需要 Xcode Command Line Tools。

```sh
git clone https://github.com/zydjx7/futari-desktop.git
cd futari-desktop
```

在仓库根目录运行对应平台的命令。构建完成后，ZIP 包位于 `desktop/dist/`。

运行桌面测试时，先执行 `node desktop/scripts/prepare.mjs`，再执行 `node --test desktop/tests/*.test.mjs`。云端集成测试需要 Git、npm 和网络连接，会在临时目录检出固定版本的网页版、安装锁定依赖，并用本地模拟的 Workers、D1 和 R2 验证两端互通。

| 构建目标 | 命令 |
| --- | --- |
| Windows x64（PowerShell） | `.\desktop\scripts\build.ps1` |
| 当前 Mac 架构 | `bash desktop/scripts/build-macos.sh` |
| macOS 通用包（Apple Silicon 和 Intel） | `bash desktop/scripts/build-macos.sh --universal` |

桌面界面位于 [desktop/ui](desktop/ui)，共用模块位于 [src/modules](src/modules)，两个平台的原生窗口和快捷键实现位于 [desktop/src-tauri/src/platform](desktop/src-tauri/src/platform)。
