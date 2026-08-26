# PixInsight Agent 工具包

**让 AI agent 用命令行驱动 PixInsight 做深空天文后期处理。**

它不是给人看的教程，是给 agent（Claude Code / Cursor 等）用的一套"手"：一句话 → 一次工具调用 →
PixInsight 里真的执行了一个 process 或 script → agent 能读回统计数据、看到代理图和 1:1 裁切、
据此判断下一步该怎么做。开梯度校正、BXT/NXT/StarX、SPCC 合成 RGB、GHS 拉伸、缩星、加蒙版……
45 个操作已经固化成一句 `op=`，没固化过的 process 也能用通用调用器直接跑。

图**始终留在 PI 工作区里**，不静默存盘、不是黑箱批处理——你随时能看、能 Ctrl+Z、能接手。

**这个包只讲"怎么调用"**：process/script 的参数字段、调用方式、实测踩过的坑、agent 怎么用数值+
降采样预览+1:1 裁切三层手段"看懂"一张图。不含审美判据或后期教程，那部分请自备。

## 需要什么

- Windows + **PixInsight 1.9.x**（本包在 1.9.3 build 1644 上开发和实测）
- 支持读取本地文件、能跑 PowerShell 的 AI agent（Claude Code / Cursor 等）
- 可选但推荐：BlurXTerminator / NoiseXTerminator / StarXTerminator
  （没装也能用，相关 op 会失败但不影响其他）

## 装

1. 把本目录整个拷到**不含空格**的路径，例：`C:\PIAgent\`
2. 改 `scripts\config.jsh`（三个路径）
3. 改 `scripts\pi-do.js` 顶部三行 `#include` 的路径
4. 建好 `config.jsh` 里写的临时目录

⚠️ 两个坑（SKILL.md §0 有详细说明）：
- `Run-PIJob` 的 `-LogPath` 必须等于 `<PIAGENT_TMP>\pi-do-result.txt`，否则会假超时
- 改 `.js`/`.jsh` 别加 BOM、别弄出混合行尾（出厂是 CRLF 无 BOM）；`.ps1` 反过来**必须**有 BOM

然后告诉你的 agent：

> 涉及 PixInsight / 深空后期时，先读 `C:\PIAgent\SKILL.md`，按里面的方式操作。

Claude Code 用户可以把整个目录放到 `.claude/skills/pixinsight-agent/`，会被自动发现。

## 里面有什么

```
SKILL.md                     agent 的主指令（装完让 agent 先读这个）
scripts/
  config.jsh                 ← 只改这个文件
  pi-do.js                   45 个固化操作 + 通用调用器
  pi-lib.js                  助手库（开图/统计/截断检查/代理图/1:1裁切）
  Run-PIJob.ps1              启动器：自动判断 PI 在不在跑、传参、轮询、UTF-8 日志
  Capture-PIWindow.ps1       抓 PI 真实界面（PrintWindow，被遮挡也能抓）
  spcc-optolong-imx571.jsh   SPCC 滤镜曲线（Optolong BGR + Sony IMX571）
  dump-process-params.js     重新生成参数速查文档
  sweep-process-calls.js     重新生成调用矩阵文档
  scan-local-scripts.js      ⭐ 自检：这台机器装了哪些 PI 脚本、缺什么、怎么装
  wbpp-load-target.js        把一个目标预填进 WBPP 并开对话框（不执行，等你按 Run）
reference/
  03-流程模板.md              完整流程分支（OSC / LRGB / 窄带）
  07-Process参数速查.md        58 个 process 的默认值
  08-Process调用矩阵.md        哪些能调用、需要什么前提
  10-sh2-54修图流程与决策记录.md 一个完整实例（含走错的路）
  11-读PI历史记录与学用户手法.md 用户手动改过图之后，怎么读出他到底做了什么
  12-现代方法.md              2023-2026 范式差异（星点分离/连续谱减除/动态调色/GHS）
  13-脚本场景索引.md          ⭐ 「我想干 X」反查表：122 个菜单脚本官方描述
```

## 先自检（装完第一件事）

PI 开着，跑：

```
PixInsight.exe --execute=<本包scripts目录>/scan-local-scripts.js
```

`reference/13-脚本场景索引.md` 推荐的脚本**一大半是第三方的**
（Cosmic Photons / Seti Astro / Juergen Terpe Toolbox / John Murphy），
你这台机器上未必装了。自检会告诉你缺哪些、按来源归类、怎么装。

## 试一下

PI 开着，然后让 agent 说：**「打开 sh2-54 的三通道」**
（前提：`<ROOT>\sh2-54\master\` 下有 WBPP 出的 masterLight）

它应该在 10 秒内把三个通道开进 PI、报出各通道的 median/MAD/截断，并生成能看的代理图。

## 换器材要改什么

- **滤镜/相机**：`spcc-optolong-imx571.jsh` 里注释写了怎么从
  `<PI安装目录>/library/filters.xspd` 提取别的品牌曲线（库里有
  Antlia / Astrodon / Astronomik / Baader / Chroma / Optolong / ZWO 全套单色 BGR）
- **目录约定**：`op=openmasters` 默认找 `<ROOT>/<目标名>/master/masterLight_*FILTER-<C>_mono_autocrop.xisf`，
  命名不同就改 `pi-do.js` 里 `opOpenMasters` 的匹配式，或直接用 `op=open path=...`

## 已知限制

- **Script（不是 Process）只能开对话框**，而且是**模态**的——开着时命令会排队。
  Script 的定位是"agent 帮你开好、你来点"。
- **MultiscaleGradientCorrection 需要 MARS 数据库**，没下就用不了（常规去梯度用 `op=gc`）。
- **DBE / DynamicPSF 强交互**，脚本化价值低（分别用 `gc` 和 BXT 自带的 PSF 估计替代）。
- 路径含空白是硬限制，来自 PI 的命令行解析，绕不过去，只能规避。
- **`reference/12` 和 `13` 里推荐的第三方脚本本包不含**，也不能替你装 ——
  先跑 `scan-local-scripts.js` 看缺什么。GraXpert 与 Cosmic Clarity 还需要**外部独立程序本体**。
- **`reference/12`§9 那张 8.3 短路径表不能照抄**：短名的 `~1`/`~2` 编号由文件系统按
  创建顺序生成，**你机器上可能不同**，要用 FSO 命令现取（表格上方有说明）。

## 授权与来源

- 脚本部分自由使用。
- **本包只讲"怎么驱动 PixInsight"** —— process 与 script 的调用方式、参数字段、
  实测踩过的坑、以及 agent 怎么看图判断。**不含任何教程/书籍的内容**，
  审美判据与后期原理请自行参考你手上的教程或书籍。
- `reference/07` 的参数默认值由 `dump-process-params.js` 从**你本机的 PI** 转储；
  `reference/13` 的脚本描述取自各脚本自带的官方 `#feature-info`，版权归各脚本作者。
- 滤镜曲线数据来自 PixInsight 自带的 `library/filters.xspd`，版权归 Pleiades Astrophoto。

## 许可证

[MIT](LICENSE) —— 本包原创的脚本与文档部分。第三方脚本描述、滤镜曲线数据的版权归属见上一节。
