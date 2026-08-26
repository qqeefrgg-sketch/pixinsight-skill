# 08 · Process 调用矩阵（本机实测）

**本文件由 `scripts/sweep-process-calls.js` 自动生成。**

目的：证明**能调用**，不追求参数最优。要具体参数查 [07-Process参数速查.md](07-Process参数速查.md)。
通用调用方式（不用先写专用 op）：

```
op=run,proc=<ProcessName>,views=<id>[,set=k:v|k:v]        # executeOn
op=runglobal,proc=<ProcessName>[,set=k:v|k:v]             # executeGlobal
```

测试条件：512x512 合成图（单色 + 彩色各一张），默认参数。

⚠️ **「需配置」不等于不能用。** 合成小图给不了彩色/解析板/参考图/采样点/非空表达式，
所以 GC、SPCC、SPFC、CC、LinearFit、LRGB、PixelMath 在这里失败，但它们**已在 sh2-54 的
真实数据上跑通**（备注列写了实测结论）。**只有 MGC 是真的本机不可用**（缺 MARS 数据库）。

统计：可调用 **48** · 需配置 **14** · 文件驱动 **10** · 跳过 **1**

| Process | 结论 | 返回 | 备注 |
|---|---|---|---|
| `ImageCalibration` | GLOBAL | 实例化 OK | 文件驱动，正常由 WBPP 调；脚本用 op=runglobal + 文件列表 |
| `CosmeticCorrection` | GLOBAL | 实例化 OK | 文件驱动，正常由 WBPP 调；脚本用 op=runglobal + 文件列表 |
| `Debayer` | GLOBAL | 实例化 OK | 文件驱动，正常由 WBPP 调；脚本用 op=runglobal + 文件列表 |
| `StarAlignment` | GLOBAL | 实例化 OK | 文件驱动，正常由 WBPP 调；脚本用 op=runglobal + 文件列表 |
| `LocalNormalization` | GLOBAL | 实例化 OK | 文件驱动，正常由 WBPP 调；脚本用 op=runglobal + 文件列表 |
| `ImageIntegration` | GLOBAL | 实例化 OK | 文件驱动，正常由 WBPP 调；脚本用 op=runglobal + 文件列表 |
| `DrizzleIntegration` | GLOBAL | 实例化 OK | 文件驱动，正常由 WBPP 调；脚本用 op=runglobal + 文件列表 |
| `FastIntegration` | GLOBAL | 实例化 OK | 文件驱动，正常由 WBPP 调；脚本用 op=runglobal + 文件列表 |
| `SubframeSelector` | GLOBAL | 实例化 OK | 文件驱动，正常由 WBPP 调；脚本用 op=runglobal + 文件列表 |
| `Blink` | SKIP | — | 会开自己的窗口 |
| `DynamicCrop` | 可调用 | OK(mono) |  |
| `Crop` | 可调用 | OK(mono) |  |
| `Resample` | 可调用 | OK(mono) |  |
| `IntegerResample` | 可调用 | OK(mono) |  |
| `Rotation` | 可调用 | OK(mono) |  |
| `FastRotation` | 可调用 | OK(mono) |  |
| `SampleFormatConversion` | 可调用 | OK(mono) |  |
| `AutomaticBackgroundExtractor` | 需配置 | returned_false | 真实图上可用；合成图无梯度可拟合 |
| `DynamicBackgroundExtraction` | 需配置 | throw | 需手放采样点，强交互，脚本化价值低 —— 用 GradientCorrection |
| `GradientCorrection` | 需配置 | returned_false | sh2-54 三通道 6069x3950 实测 OK（8s） |
| `MultiscaleGradientCorrection` | 需配置 | returned_false | 本机**不可用**：缺 MARS 数据库（只有 doc/docs/MARS/MARS.html） |
| `GradientMergeMosaic` | GLOBAL | 实例化 OK | 文件驱动，正常由 WBPP 调；脚本用 op=runglobal + 文件列表 |
| `BackgroundNeutralization` | 可调用 | OK(rgb) | Error: BackgroundNeutralization: Cannot execute instance on view: __sw_mono__
Reason: Back |
| `ColorCalibration` | 需配置 | throw | sh2-54 RGB 实测 OK |
| `PhotometricColorCalibration` | 需配置 | throw | 已被 SPCC 取代；需解析板+星表 |
| `SpectrophotometricColorCalibration` | 需配置 | throw | sh2-54 RGB 实测 OK（需解析板，ChannelCombination 会继承） |
| `SpectrophotometricFluxCalibration` | 需配置 | returned_false | sh2-54 RGB 实测 OK（21s） |
| `AssistedColorCalibration` | 可调用 | OK(rgb) | Error: AssistedColorCalibration: Cannot execute instance on view: __sw_mono__
Reason: Assi |
| `NarrowbandNormalization` | 可调用 | OK(mono) |  |
| `LinearFit` | 需配置 | throw | 需 referenceViewId，op=linearfit 实测 OK |
| `ChannelExtraction` | 可调用 | OK(rgb) | Error: ChannelExtraction: Cannot execute instance on view: __sw_mono__
Reason: ChannelExtr |
| `ChannelCombination` | 可调用 | OK(rgb) | Error: ChannelCombination: Cannot execute instance on view: __sw_mono__
Reason: ChannelCom |
| `LRGBCombination` | 需配置 | throw | op=lrgb 实测 OK（需 RGB 目标 + 明度图） |
| `RGBWorkingSpace` | 可调用 | OK(mono) |  |
| `StarMask` | 可调用 | OK(mono) |  |
| `RangeSelection` | 可调用 | OK(mono) |  |
| `ColourMask` | 可调用 | OK(rgb) | 单色上不行，彩色可以 |
| `Binarize` | 可调用 | OK(mono) |  |
| `Invert` | 可调用 | OK(mono) |  |
| `DynamicPSF` | 需配置 | throw | 需星点采样，交互式；BXT 自带 PSF 估计，一般不用它 |
| `Deconvolution` | 可调用 | OK(mono) |  |
| `BlurXTerminator` | 可调用 | OK(mono) |  |
| `UnsharpMask` | 可调用 | OK(mono) |  |
| `Convolution` | 可调用 | OK(mono) |  |
| `MultiscaleLinearTransform` | 可调用 | OK(mono) |  |
| `MultiscaleMedianTransform` | 可调用 | OK(mono) |  |
| `ATrousWaveletTransform` | 可调用 | OK(mono) |  |
| `MultiscaleAdaptiveStretch` | 可调用 | OK(mono) |  |
| `HDRMultiscaleTransform` | 可调用 | OK(mono) |  |
| `NoiseXTerminator` | 可调用 | OK(mono) |  |
| `TGVDenoise` | 可调用 | OK(mono) |  |
| `ACDNR` | 可调用 | OK(mono) |  |
| `GREYCstoration` | 可调用 | OK(mono) |  |
| `DeepSNR` | 可调用 | OK(mono) |  |
| `SCNR` | 可调用 | OK(rgb) | Error: SCNR: Cannot execute instance on view: __sw_mono__
Reason: SCNR cannot be executed  |
| `HistogramTransformation` | 可调用 | OK(mono) |  |
| `GeneralizedHyperbolicStretch` | 可调用 | OK(mono) |  |
| `MaskedStretch` | 需配置 | returned_false | 需背景参考，合成图上无意义 |
| `ArcsinhStretch` | 可调用 | OK(mono) |  |
| `AutoHistogram` | 可调用 | OK(mono) |  |
| `ExponentialTransformation` | 可调用 | OK(mono) |  |
| `Rescale` | 可调用 | OK(mono) |  |
| `CurvesTransformation` | 可调用 | OK(mono) |  |
| `ColorSaturation` | 可调用 | OK(rgb) | Error: ColorSaturation: Cannot execute instance on view: __sw_mono__
Reason: ColorSaturati |
| `LocalHistogramEqualization` | 可调用 | OK(mono) |  |
| `MorphologicalTransformation` | 可调用 | OK(mono) |  |
| `StarXTerminator` | 可调用 | OK(mono) |  |
| `StarNet2` | 可调用 | OK(mono) |  |
| `Colourise` | 可调用 | OK(mono) |  |
| `PixelMath` | 需配置 | returned_false | 需非空 expression，op=pm 实测 OK（注意 $ 要写成 @） |
| `CloneStamp` | 可调用 | OK(mono) |  |
| `Statistics` | 需配置 | throw | 不是 executeOn 型 —— 取统计量用 pi-lib 的 piStats() |
| `ScreenTransferFunction` | 可调用 | OK(mono) |  |

