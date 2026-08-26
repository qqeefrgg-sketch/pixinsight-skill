---
name: pixinsight-agent
description: >-
  Drive a locally installed PixInsight (1.9.x) from an agent to do deep-sky
  post-processing: open masters, gradient correction, BlurXTerminator,
  NoiseXTerminator, StarXTerminator, RGB combination with SPCC, stretching,
  star reduction, masks, PixelMath — plus the ability to SEE the result
  (downsampled proxies and 1:1 crops) before deciding the next step.
  Use when the user mentions PixInsight, PI, PJSR, WBPP,
  BXT/NXT/SXT, SPCC, GHS, deep-sky / 深空后期, or astrophotography
  post-processing automation on Windows.
---

# PixInsight Agent 工具包

**让 agent 真正把 PixInsight 当手用**：一句话 → 一次工具调用 → 图留在 PI 界面里 → agent 能看见结果并判断。

不是"跑批处理吐文件"。图始终活在 PI 工作区，用户随时能看、能 Ctrl+Z、能接手。

---

## 0. 装（三步，五分钟）

1. **拷贝**本目录到一个**不含空格**的路径，例如 `C:\PIAgent\`
   （⛔ 路径含空格会让 PI 的命令行在空白处截断参数——这是本工具踩过最坑的一条）

2. **改 `scripts/config.jsh`**：`PIAGENT_SCRIPTS` / `PIAGENT_ROOT` / `PIAGENT_TMP`

3. **改 `scripts/pi-do.js` 顶部那三行 `#include`** 的路径
   （`#include` 是预处理指令，不能用变量，只能手改）

4. 建好 `PIAGENT_TMP` 目录；如果 `.ps1` 报奇怪的语法错，见 §5 的 BOM 说明

自检：

```powershell
& "<PIAgent>\scripts\Run-PIJob.ps1" -ScriptPath "<PIAgent>\scripts\pi-do.js" `
  -LogPath "<PIAGENT_TMP>\pi-do-result.txt" -ScriptArgs "op=status" -TimeoutMinutes 5 -PollSeconds 2
```

应打印 `STATUS=OK` 和当前工作区的图。

### ⛔ 装的时候最容易踩的两条（实测踩过）

**① `-LogPath` 必须等于 `<PIAGENT_TMP>\pi-do-result.txt`。**
`pi-do.js` 默认往那里写日志；给 `Run-PIJob` 传别的路径，它会去轮询一个永不出现的文件，
**表现是"卡住/超时"，而脚本其实早就跑成功了**。要用别的路径就同时传 `log=<路径>` 给脚本。

**② 编辑 `.jsh`/`.js` 时不要弄出混合行尾，也不要加 BOM。**
本包出厂是 **CRLF 无 BOM**。用 PowerShell `Set-Content -Encoding UTF8` 改文件会**加 BOM**，
或把最后一行变成孤立的 CR（U+000D）—— PI 的预处理器会报
`SyntaxError: illegal character`，箭头指在 `#include` 那行，**离真正原因很远**。
用普通编辑器（记事本/VSCode）改就没问题；脚本化改用
`[System.IO.File]::WriteAllText($p,$t,[System.Text.UTF8Encoding]::new($false))`。

> 注意方向相反：**`.ps1` 含中文必须有 BOM**（PS 5.1 否则按 ANSI 读成乱码），
> **`.js`/`.jsh` 必须没有 BOM**。

### ✅ 装完先跑一次自检

```
PixInsight.exe --execute=<本包scripts目录>/scan-local-scripts.js
```

**为什么必须先跑**：`reference/13-脚本场景索引.md` 推荐的脚本里，
**一大半是第三方的**（Cosmic Photons / Seti Astro / Juergen Terpe Toolbox / John Murphy），
你这台机器上未必装了。不自检就照着文档点菜单，会找不到东西。

它会报告：① 文档推荐的 49 个关键脚本哪些缺、按来源归类、怎么装
② 这台机器全部菜单脚本（按菜单分组，带官方描述）③ 短路径取法。

不需要先配 `config.jsh`，日志默认写系统临时目录。
可选参数：`dir=<PI安装目录>`（自动探测失败时）、`all=1`（连开发类脚本一起列）、`out=<日志路径>`。

---

## 1. 核心调用方式

**一次工具调用完成**：判断 PI 在不在跑 → 传参 → 轮询 → 按 UTF-8 打印日志。

```powershell
& "<PIAgent>\scripts\Run-PIJob.ps1" -ScriptPath "<PIAgent>\scripts\pi-do.js" `
  -LogPath "<TMP>\pi-do-result.txt" -ScriptArgs "op=<OP>,k=v,..." `
  -TimeoutMinutes 5 -PollSeconds 2
```

- `-ScriptArgs` **不许含空白**。带空格的数据路径要写进 `.js` 里，不要走命令行。
- 代理图 `<TMP>\pd_<viewid>.jpg`，1:1 裁切 `<TMP>\cr_*.jpg` —— agent 用读图能力直接看。
- BXT/NXT/SXT 这类耗时的把 `-TimeoutMinutes` 调到 20~25。

## 2. op 一览

| 类别 | op | 关键参数 |
|---|---|---|
| 载入/查看 | `openmasters` | `target=`（**模糊匹配**，`SH254`→`sh2-54`）`[suffix=autocrop]` |
| | `open` | `path=`（无空格）`[id=]` |
| | `status` / `preview` / **`crop`** | `crop`: `[size=800][cx=0.5][cy=0.5]` **判断噪声/星点必用** |
| | **`keys`** | `[views=][all=1]` **读 FITS 头**：哪张是 R、曝光多少、有没有解析板 |
| 预处理 | **`ccicon`** | `[name=][hot=3][cold=3][md=<masterDark路径>]` 写 CosmeticCorrection 图标。⚠️ 图标要**先手建**（PJSR 建不了），且必须在 **WBPP 打开之前**写 |
| 线性 | `gc` | `[scale=5][smoothness=0.4]` 去梯度 |
| | `linearfit` | `ref=` |
| | `bxtcal` / `bxt` | `bxt`: `[ns=0.80][stars=0.25]`（`bxtcal`=纯校准，幂等保护） |
| | `nxt` | `[amount=0.5][colorsep=1][denoise_color=0.92][detail=0.15]` |
| | `sxt` | `[stars=1]` → 另出 `<id>_stars` |
| | `deepsnr` / `spfc` / `mgc` | `mgc` 需 MARS 数据库 |
| 色彩 | `rgb` | `r= g= b= out= [cal=spcc\|auto\|none]` |
| | `bn` / `cc` / `rgbws` | `rgbws` = 明度配比 1:1:1 |
| | `scnr` | `[amount=0.7]` |
| 拉伸 | `stretch` | 逐通道 autostretch（**彩色图默认 perch=1**） |
| | `ghs` | `type=ghs\|ht\|arcsinh\|linear` `D= b= SP= LP= HP= channel=rgb\|lum` |
| 非线性 | `curves` | `preset=sat\|contrast3\|none` `[strength=]` / `none` 时 `x= y=`（`\|` 分隔） |
| | `lhe` / `hdrmt` / `usm` / `convolution` | `lhe`: `[limit=1.5][radius=64]` `hdrmt`: `[layers=6]` |
| | `wavelet` | `purpose=denoise\|sharpen` `impl=mlt\|atwt\|mmt` `target=lum\|rgb` `[nrlayers=2\|3]` 中频降噪 |
| | **`dimstars`** | `mode=pow\|log [gamma=1.6][scale=1.0]` **星点压暗，替代缩星** |
| | `mt` | `[amount=0.7][size=3]` 形态学缩星 —— ⚠️ **会把小星啃成方块，优先用 dimstars** |
| 蒙版 | `starmask` / `rangesel` / `binarize` | |
| 检查 | **`invert`** | 反相看背景/查梯度 —— ⚠️ **这是检查动作，看完要再 `invert` 回来**，别把反相态当成品 |
| 通用 | **`run`** | `proc=<任意ProcessName> [set=k:v\|k:v]` **覆盖全部 process** |
| | `runglobal` | 文件驱动类 |
| | `pm` | `expr=@T*0.9` ⚠️ **`$` 要写成 `@`** |
| 收尾 | `save` / `undo` / `close` / `closeall` / **`stf`** | `save`: `dir= [fmt=xisf\|tif\|jpg] [suffix=]` 默认不覆盖 |

**通用调用器 `run` 是关键**：没固化过的 process 也能立刻用，
`set` 自动判类型（`true/false`→布尔、数字→数值、`Dilation`→枚举），字段名写错只警告不中断。

### 🎭 通用蒙版：`mask=` 对所有 forViews 类 op 都有效

```
mask=<蒙版图id>  [maskinv=1]
```

`curves` / `mt` / `dimstars` / `scnr` / `nxt` / `usm` / `convolution` / `lhe` / `hdrmt` /
`wavelet` / `invert` / `gc` / `bxt` …… **凡是走 `forViews` 的 op 都支持**，不用为每个 op 单独实现。

原理：PJSR 里"带蒙版执行"不是给 process 传参数，而是**把蒙版挂到目标窗口**上
（`w.mask` / `w.maskEnabled` / `w.maskInverted`），然后正常 `executeOn`。
本包**跑完会自动把蒙版摘下来**（无论成败），否则下一步会莫名其妙地继续受限。
日志里能看到 `MASK_ON=` / `MASK_OFF=` 一对。

典型用法 —— **只提星点的颜色，不动云气**：

```
op=starmask,views=<图>                                   → 生成 star_mask
op=curves,views=<图>,preset=satlow,strength=0.1,mask=star_mask
```

⚠️ `starmask` 的默认 `waveletLayers=5` 最大只测到 2⁵=32px 尺度，
**画面里有大亮星时必须加 `layers=8`**，否则大星核会被整颗漏掉（实测踩过：
碳星本体在蒙版里全黑）。生成后先 `op=crop,views=star_mask,size=200,raw=1` 验证再用。

## 3. 视觉闭环：agent 怎么"看图判断"

**三层缺一不可：**

| 手段 | 能判断 | **不能**判断 |
|---|---|---|
| 数值（日志里的 median/MAD/极值/三通道离散/截断） | 白平衡、截断、噪声量级 | 长什么样 |
| `op=preview`（整幅降 6 倍） | 构图、云气、色彩、亮度反转 | ⛔ **噪声、锐度、星点** |
| **`op=crop`（1:1 局部）** | **噪声颗粒、星点胖瘦、Ringing、色噪** | 整体 |

⛔ **两条必须遵守：**
1. **判断力度（降噪/锐化/缩星）前必须 `op=crop`**，降采样图会让你得出错误结论。
2. **已拉伸的非线性图一律传 `raw=1`**，否则预览会二次拉伸，看到的比真实亮。
3. **进入非线性立刻把 STF 复位成 identity**（`forViews` 已按 median>0.02 自动做）。
   STF 只给线性数据看；拉伸烘焙进像素后再套 STF，用户在 PI 里看到的就是二次拉伸。
   ⚠️ **PI 重启恢复会话会重新套 STF** —— 重启后要 `op=stf,mode=read` 复查。

看 PI 真实界面（对话框、控制台）：`Capture-PIWindow.ps1`（用 `PrintWindow`，被遮挡也能抓）。

## 4. 力度：默认值保守，最终由用户定

本包若干 op 的默认值**比 PI 出厂值保守**，避免一上手就过处理：
`nxt` amount **0.5**（PI 默认 0.9）、`scnr` **0.7**（默认 1.0）、
小波降噪**只动第一图层**（Threshold 3 / Amount 0.65 / Iter 3）、`usm` sigma 1.2 / amount 0.5、
`mt` 缩星 3x3 / amount 0.7、`hdrmt` layers 6。

**但力度是口味，不是默认值能定的** —— 曲线幅度、缩星强度、HDR 层数都因图而异。
做法：跑 2~3 个候选存成不同 view id → `op=crop` 出 1:1 对比 → 让用户挑，不要替他定。
（PI 自带的 `VaryParams` 能一次扫一串参数值出整排候选，见 `reference/13`。）

## 5. 必读的坑（都是实测踩过的）

| 坑 | 症状 | 对策 |
|---|---|---|
| **命令行不许空白** | 报 `Win32 error (2) 找不到文件`，方向误导 | 路径写进 `.js`；`Program Files` 里的脚本用 8.3 短名 |
| **PI 吃 `$NAME`** | PixelMath 表达式静默失败 | `$` 写成 `@`，脚本内还原 |
| **`File.outText()` 毁中文** | 控制台正常、日志乱码 | `f.write(ByteArray.stringToUTF8(s))` |
| **`.ps1` 含中文要 BOM** | 莫名的语法错 | 存成 UTF-8 **with BOM** |
| **`ChannelCombination` 不 resize** | 全零图 + 连锁误导报错 | 目标窗口按源几何+3通道先建好 |
| **SPCC 只设滤镜名无效** | 不报错但定标依据是错的 | 必须连曲线数据一起塞 |
| **`Image.MAD()` 首参是 center** | 报 `Rect expected` | `MAD(center, rect, c, c)` |
| **`Image.count()` 不是值域计数** | 截断统计全错 | 临时 `Image`+`binarize`+`mean` |
| **`MultiscaleMedianTransform` 无 `deringing`** | 设了就炸 | 先判 `!== undefined` |
| **WBPP `automationMode,loadOnly` 毁设置** | 用户设置被覆盖成默认 | 走非自动化路径 + monkey-patch 注入文件 |
| **Script 对话框是模态的** | `--execute` 全部挂住 | `SendMessage(WM_CLOSE)` 到该窗口 |
| **PowerShell 变量大小写不敏感** | `$s` 覆盖 `$S` | 循环变量避开单字母 |

## 6. 参考文件

| 文件 | 用途 |
|---|---|
| `reference/03-流程模板.md` | **完整流程分支**（OSC / LRGB / 窄带），含不可换顺序的约束 |
| `reference/07-Process参数速查.md` | 58 个 process 的默认值转储 —— **设参前查这个，不要猜字段名** |
| `reference/08-Process调用矩阵.md` | 每个 process 能不能调用、需要什么前提 |
| `reference/11-读PI历史记录与学用户手法.md` | ⭐ **用户手动改过图之后怎么读出他做了什么** —— PJSR 读不到历史，只能驱动 History Explorer（含 DPI/无标题弹窗两个坑） |
| `reference/10-sh2-54修图流程与决策记录.md` | **一个完整实例**：流程图 + 每步动机 + 三次走错的路 + 三个风格分支 |
| **`reference/12-现代方法.md`** | **2023–2026 的范式差异**：星点分离处理、Ha 掺 RGB 的连续谱减除、窄带动态调色（Foraxx 逐字公式）、拉伸家族与 GHS 五参数、彗星流程、L/RGB 分工 |
| **`reference/13-脚本场景索引.md`** | ⭐ **「我想干 X，有没有现成脚本」反查表** —— 122 个菜单脚本官方描述全提取，按 20 个场景归类；§B 有 ImageBlend 30+ 混合模式表与 StarReduction 四法公式；§D 是来源归属与装法 |

重新生成前两份参数文档：`dump-process-params.js` / `sweep-process-calls.js`
（脚本自己写文档，不占 agent 上下文）。
**查这台机器实际装了什么**：`scan-local-scripts.js`（见 §0 自检）。

### ⭐ 三条范式差异（比调参数重要，详见 `reference/12-现代方法.md`）

1. **星点分离处理是默认，不是选项。** SXT 在**线性阶段**就抽星，星图与无星图
   **两条线分别拉伸分别处理**，最后合回。无星图上才敢放开手脚拉伸/提饱和/上 LHE ——
   「锐化会胖星点、缩星会伤云气」这类两难，病根是**没分离**，不是力度没调好。
2. **BXT 跑两次**：`bxtcal`(correct-only) → ImageSolver → SPCC → **再跑一次 `bxt` 正式锐化**。
   第二次容易漏。依据：SPCC 靠星点测光，像差没修的椭圆星点会污染 R/G、B/G 拟合。
3. **Ha 掺进 RGB 之前必须做连续谱减除。** 宽带 R 本身含 Ha，直接加是**双重计数**
   → 红色发假、星点洋红。用 `ContinuumSubtraction` 脚本（自检报告里看有没有装）。

### 🔁 本包若干 op 有更好的现成替代

| 本包 op | 更好的选择 | 理由 |
|---|---|---|
| `mt` / `dimstars` | **StarReduction**（Cosmic Photons） | Blanshan 四法**不改星形**，带**小星保护**与实时预览 |
| 手写 `~(~x*~y)` 合星 | **ScreenStars** | 反向拉伸回伪线性再 unscreen，**不掉饱和度** |
| `lrgb` | **ImageBlend** 的 `Colour` 模式 | CIELab 里换 a\*b\*，**亮度完全不动**，没有冲水问题 |
| `stretch` | **StatisticalStretch** → `ghs` 微调 | `stretch` 是 autostretch 烘焙，只适合看图不适合出片 |
| `invert` 查梯度 | **BGVisualizer** | 二值化直接显示平整度，不靠肉眼 |
| 纠结力度 | ⭐ **VaryParams**（PI 自带） | 一次扫一串参数值出整排候选，正是"让用户挑"要的 |
| 窄带去绿 | **SelectiveColorCorrection** | `scnr` 一刀切把真绿也削了；这个只动指定色相 |
| 叠加前归一化 | **NormalizeScaleGradient** | 逐帧同时归一化尺度与梯度，比 LocalNormalization 强 |

### ⚠️ 这些**不是**替代关系，别搞混

当成"新的替代旧的"会做错决策 —— 它们解决**不同问题**（详见 `reference/13` §C）：

| A | B | 区别 |
|---|---|---|
| `nxt` / `deepsnr` | **MureDenoise** | AI 效果好但不可解释；MureDenoise 可解释可复现，但要知道叠加帧数与相机噪声参数 |
| `curves` 全局饱和 | **LabColorBoost** / **SelectiveColorCorrection** | 全局快；后两者精准（不动亮度／只动指定色相） |
| `sxt` | **Cosmic Clarity DarkStar** | 两条独立抽星实现，**抽不干净时换另一个试** |
| `hdrmt` | `lhe` | HDRMT 压**动态范围**；LHE 提**局部对比**。经常搭配，不是二选一 |
| **NBStarColorsFromRGB** | **CorrectMagentaStars** | 前者用 RGB 真实星色**替换**；后者只**修正**洋红。有宽带数据用前者 |

### 📐 动手前先确认阶段

**「这一步现在能不能做」比记参数重要。** 完整表见 `reference/12` §1 阶段归属速查。三条最容易犯：

- **线性阶段专属**：去梯度、BXT（两次都是）、SPCC/SPFC、LinearFit、BN/CC、合成 RGB、抽星、连续谱减除
- **非线性阶段专属**：**StarReduction**、**ScreenStars**、**NarrowbandNormalization**、**Foraxx 动态调色**、LHE、HDRMT、曲线/饱和度
- **护栏只警告不阻止** —— `gc`/`linearfit`/`bn`/`cc`/`spfc`/`mgc` 在 median>0.1 时报警，但不拦你

## 7. 工作流建议

```
1. op=status 看工作区
2. op=openmasters target=<目标> 载入 + 自动报判据 + 出代理图
3. 每一步：查参数速查（别猜字段名）→ 执行 → op=crop 看 1:1 → 判断
4. 遇力度分叉：跑 2~3 个候选存成不同 view id，让用户挑，不要替他决定
5. 全程不存盘；用户满意后 op=save 到 <ROOT>/<目标>/out/
6. 摸通新操作 → 加成 pi-do.js 的一个 op → 登记 → 同一件事只慢一次
```
