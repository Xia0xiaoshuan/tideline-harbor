# 潮线渔港 · Tideline Harbor

一款短航程的浏览器海钓经营游戏。出港找水域，跟竿搏鱼，决定回港现售还是租柜等行情，再把收入投入船和钓竿。

下载仓库后，双击根目录的 **潮线渔港-V5.html** 开始。V5 的 HTML 包含可编辑的 JavaScript、样式和内嵌美术，离线游玩无需安装依赖。W/S 控速，A/D 转舵或跟竿，C 换视角，M 查看海图。首次游玩按教学完成抛竿、扬竿、收放线、抄鱼和首售。

![船舷钓鱼调试画面](docs/debug-rail-page.jpg)

## 项目内容

- **潮线渔港-V5.html** 是当前离线版本，也是后续修改 V5 的源文件。
- **潮线渔港-本地调试版.html** 和 **harbor-online/** 内的 Python、JS、HTML 支持早期实验的重现。调试构建器以 V4 为底稿；V5 后续手工迭代独立保存。
- **assets/tideline/** 包含游戏美术源资产。根目录保留早期原型和 V3、V4 试玩版本。
- **harbor-online/** 同时包含 V4 Java 联网原型，提供账号、存档和履约排行。Windows 安装 JDK 11+ 后，在该目录运行一次 `./fetch-libs.ps1`，再运行 `./start.ps1`，打开 http://localhost:8876 。详见[联网开发记录](harbor-online/开发进度.md)。
- **[frontend-game-loop 技能](skills/frontend-game-loop/SKILL.md)** 包含从访谈确认、原型美术、开发调试到独立试玩与发布的流程。[开发复盘](skills/frontend-game-loop/references/tideline.md)记录了演变过程。

## 使用技能

将整个 `skills/frontend-game-loop` 目录复制到自己的 `~/.codex/skills/`，开启新会话后可输入“用 $frontend-game-loop 帮我制作一款三分钟的送货经营游戏，先确认设计”。技能会先访谈并请你确认玩法约定，再进入开发。

## 授权

本项目作者可授权的原创代码、文档、美术与技能采用 MIT 许可证。联网原型使用的 Gson 2.13.2 和 H2 2.3.232 单独下载，沿用各自的许可证。游戏数据保存在本地浏览器或联网服务的数据目录。
