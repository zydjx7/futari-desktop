# FUTARI Desktop · 焦糖兔

焦糖兔是一个可以离线饲养的 Windows 和 macOS 桌宠。轻点兔子可以摸摸它的头，双击它就能翻开手账，喂它吃草、给它摆窝，或挑一张陪工时用的场景壁纸。[FUTARI 网页版源码](https://github.com/zydjx7/futari-web)

[中文更新日志](CHANGELOG.md) · [发布记录](https://github.com/zydjx7/futari-desktop/releases) · [提交历史](https://github.com/zydjx7/futari-desktop/commits/main/)

## 下载与启动

| 系统 | 下载 | 启动方式 |
| --- | --- | --- |
| Windows x64 | [Windows 0.2.19 ZIP](https://github.com/zydjx7/futari-desktop/releases/download/v0.2.19/FUTARI-Desktop-Windows-x64.zip) | 解压整个文件夹，保留其中的 `scenes` 目录，双击 `FUTARI Desktop.exe`。需要 WebView2 运行时。 |
| macOS 12 及以上 | [macOS 0.2.19 通用 ZIP](https://github.com/zydjx7/futari-desktop/releases/download/v0.2.19/FUTARI-Desktop-macOS.zip) | 解压后将 `FUTARI Desktop.app` 拖入「应用程序」。Apple Silicon 和 Intel Mac 使用同一个包。 |

桌宠 0.2.19 内置资源 2026.12.14.3。按住手账顶端的 FUTARI 字样或旁边的空白处即可移动窗口。Mac 上也可以直接拖动顶部两条短横线。点击名字仍可改名。

手账「小篮子 → 小兔动作」可以点播 28 个动作，还可以选择与已摆出的道具互动。衣橱允许的 32 种搭配（含裸兔）都支持拖动挤眼、摸头弯眼和洗脸。Mac 悬浮置顶时，小兔所在的窝或笼子仍显示在应用窗口上方。按住笼框或窝沿拖动，松手即可保存位置。

## 第一次升级和后续更新

手账拖动需要 0.2.19 的窗口权限。从 0.2.18 或更早版本升级时，请先退出旧版，下载上面的完整包并安装一次。存档会保留，无需重新购买道具或输入密钥。

从 0.2.18 起，本机自养和云端兔窝都从 GitHub 获取已签名的资源更新。双击小兔，打开「手账 → 设置 → 兔窝存档」，点「检查并更新」。如果已下载，点「一键更新并刷新兔窝」。更新完成后可在同一处看到「已验签资源」及版本号。无需登录 GitHub 或手动下载资源文件。云端兔窝仍使用原来的账号同步存档。

动作、配饰、手账等内容可通过资源包更新。涉及原生窗口、系统快捷键等程序功能的更新仍需安装完整包。

## 桌面操作

| 操作 | Windows | macOS |
| --- | --- | --- |
| 循环切换小兔状态（隐身 → 仅在桌面 → 悬浮置顶） | `Alt + Q` | `Option + J` |
| 开关场景壁纸 | `Alt + W` | `Option + K` |
| 打开手账 | 双击或右键点击兔子 | 双击或辅助点按兔子 |

兔子隐身后也能用快捷键叫回来，或点击 Windows 系统托盘、macOS 菜单栏里的兔子图标切换状态。喂食、布置兔窝和自定义场景的详细操作见 [Windows 使用说明](desktop/使用说明.txt) 和 [macOS 使用说明](desktop/使用说明-macOS.txt)。

## 从源码构建

本仓库公开，可直接克隆。构建环境使用 Node.js 24 和 Rust stable。Windows 需要 Visual Studio C++ Build Tools 和 WebView2，macOS 需要 Xcode Command Line Tools。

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
