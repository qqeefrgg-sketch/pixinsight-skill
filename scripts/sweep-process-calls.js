/* 装到新机器后改这行 #include 的路径 */
#include "C:/PIAgent/scripts/config.jsh"

/*
 * 调用矩阵扫描：对本机每个 Process 真跑一遍，记录"能不能调用"。
 * 结果写 docs/08-Process调用矩阵.md（脚本自己写，不经过 AI context）。
 *
 * 设计要点：
 *  - 用 512x512 的小合成图，快
 *  - 每个 process 前把测试图从原始副本还原，失败不会级联
 *  - 分类：VIEW(executeOn) / GLOBAL(executeGlobal，多为文件驱动) / SKIP(交互式，会弹窗)
 *  - 逐条 flush 日志：万一某个 process 卡住弹窗，前面的结果不丢
 */
#include <pjsr/UndoFlag.jsh>

var OUTDOC = PIAGENT_OUTDOC_DIR + "08-Process调用矩阵.md";
var LOG    = PIAGENT_TMP + "sweep-result.txt";
var NL = String.fromCharCode(10);

var L = ["STATUS=STARTED"];
function flush(){var f=new File;f.createForWriting(LOG);f.write(ByteArray.stringToUTF8(L.join(NL)+NL));f.close();}
function log(s){L.push(s);Console.writeln(s);flush();}

/*
 * 已在**真实数据**上跑通过的（本会话实证）。合成小图上失败不代表不能用 ——
 * 这些 process 需要彩色图 / 解析板 / 参考图 / 采样点 / 非空表达式，512x512 合成图给不了。
 */
var REALPROVEN = {
   "GradientCorrection": "sh2-54 三通道 6069x3950 实测 OK（8s）",
   "SpectrophotometricColorCalibration": "sh2-54 RGB 实测 OK（需解析板，ChannelCombination 会继承）",
   "SpectrophotometricFluxCalibration": "sh2-54 RGB 实测 OK（21s）",
   "ColorCalibration": "sh2-54 RGB 实测 OK",
   "LinearFit": "需 referenceViewId，op=linearfit 实测 OK",
   "LRGBCombination": "op=lrgb 实测 OK（需 RGB 目标 + 明度图）",
   "PixelMath": "需非空 expression，op=pm 实测 OK（注意 $ 要写成 @）",
   "MaskedStretch": "需背景参考，合成图上无意义",
   "AutomaticBackgroundExtractor": "真实图上可用；合成图无梯度可拟合",
   "MultiscaleGradientCorrection": "本机**不可用**：缺 MARS 数据库（只有 doc/docs/MARS/MARS.html）",
   "DynamicBackgroundExtraction": "需手放采样点，强交互，脚本化价值低 —— 用 GradientCorrection",
   "DynamicPSF": "需星点采样，交互式；BXT 自带 PSF 估计，一般不用它",
   "Statistics": "不是 executeOn 型 —— 取统计量用 pi-lib 的 piStats()",
   "PhotometricColorCalibration": "已被 SPCC 取代；需解析板+星表"
};

// 交互式/会弹窗的，跳过不测（避免卡住 PI）
var SKIP = {
   "Blink": "会开自己的窗口",
   "Annotation": "需要解析板且写图层"
};

// 文件驱动，正常由 WBPP 调；这里只验证实例化
var GLOBALS = {
   "ImageCalibration":1, "CosmeticCorrection":1, "Debayer":1, "StarAlignment":1,
   "LocalNormalization":1, "ImageIntegration":1, "DrizzleIntegration":1,
   "FastIntegration":1, "SubframeSelector":1, "GradientMergeMosaic":1,
   "CometAlignment":1, "MergeCFA":1
};

var NAMES = [
 "ImageCalibration","CosmeticCorrection","Debayer","StarAlignment","LocalNormalization",
 "ImageIntegration","DrizzleIntegration","FastIntegration","SubframeSelector","Blink",
 "DynamicCrop","Crop","Resample","IntegerResample","Rotation","FastRotation",
 "SampleFormatConversion","AutomaticBackgroundExtractor","DynamicBackgroundExtraction",
 "GradientCorrection","MultiscaleGradientCorrection","GradientMergeMosaic",
 "BackgroundNeutralization","ColorCalibration","PhotometricColorCalibration",
 "SpectrophotometricColorCalibration","SpectrophotometricFluxCalibration",
 "AssistedColorCalibration","NarrowbandNormalization","LinearFit",
 "ChannelExtraction","ChannelCombination","LRGBCombination","RGBWorkingSpace",
 "StarMask","RangeSelection","ColourMask","Binarize","Invert",
 "DynamicPSF","Deconvolution","BlurXTerminator","UnsharpMask","Convolution",
 "MultiscaleLinearTransform","MultiscaleMedianTransform","ATrousWaveletTransform",
 "MultiscaleAdaptiveStretch","HDRMultiscaleTransform",
 "NoiseXTerminator","TGVDenoise","ACDNR","GREYCstoration","DeepSNR","SCNR",
 "HistogramTransformation","GeneralizedHyperbolicStretch","MaskedStretch",
 "ArcsinhStretch","AutoHistogram","ExponentialTransformation","Rescale",
 "CurvesTransformation","ColorSaturation","LocalHistogramEqualization",
 "MorphologicalTransformation","StarXTerminator","StarNet2","Colourise",
 "PixelMath","CloneStamp","Statistics","ScreenTransferFunction"
];

function mkTest(id, color) {
   var w = new ImageWindow(512, 512, color ? 3 : 1, 32, true, color, id);
   // 填一点内容：渐变 + 几个亮点，免得全零图让某些 process 直接罢工
   var P = new PixelMath;
   P.expression = "0.02+0.3*X()*Y()+0.6*(X()>0.5&&Y()>0.5?0.2:0)";
   P.useSingleExpression = true;
   try { P.executeOn(w.mainView); } catch (e) {}
   w.show();
   return w;
}

function main() {
   flush();
   var rows = [];
   var nOK = 0, nFail = 0, nSkip = 0, nGlobal = 0;

   var wm = mkTest("__sw_mono__", false);
   var wc = mkTest("__sw_rgb__", true);
   // 原始副本，用来每次还原
   var om = new Image(512, 512, 1); om.assign(wm.mainView.image);
   var oc = new Image(512, 512, 3); oc.assign(wc.mainView.image);

   function restore() {
      wm.mainView.beginProcess(UndoFlag_NoSwapFile); wm.mainView.image.assign(om); wm.mainView.endProcess();
      wc.mainView.beginProcess(UndoFlag_NoSwapFile); wc.mainView.image.assign(oc); wc.mainView.endProcess();
   }

   for (var i = 0; i < NAMES.length; ++i) {
      var n = NAMES[i];

      if (SKIP[n]) { rows.push([n, "SKIP", "—", SKIP[n]]); ++nSkip; log(n + " SKIP"); continue; }

      var P = null;
      try { P = eval("new " + n); }
      catch (e) { rows.push([n, "不可用", "—", "本机无此 Process"]); ++nFail; log(n + " NOT_AVAILABLE"); continue; }

      if (GLOBALS[n]) {
         rows.push([n, "GLOBAL", "实例化 OK", "文件驱动，正常由 WBPP 调；脚本用 op=runglobal + 文件列表"]);
         ++nGlobal; log(n + " GLOBAL(instantiate only)");
         continue;
      }

      // 先在单色上试，失败再在彩色上试
      var res = "", note = "";
      restore();
      try {
         var ok = P.executeOn(wm.mainView);
         if (ok) { res = "OK(mono)"; }
         else    { res = "returned_false"; }
      } catch (e) { res = "throw"; note = String(e.toString()).substring(0, 90); }

      if (res != "OK(mono)") {
         restore();
         var P2 = null;
         try { P2 = eval("new " + n); } catch (e) {}
         if (P2 != null) {
            try {
               var ok2 = P2.executeOn(wc.mainView);
               if (ok2) { res = "OK(rgb)"; note = note || "单色上不行，彩色可以"; }
            } catch (e2) {
               if (!note) note = String(e2.toString()).substring(0, 90);
            }
         }
      }

      if (res.indexOf("OK") == 0) ++nOK; else ++nFail;
      if (REALPROVEN[n]) note = REALPROVEN[n];       // 真实数据上的结论优先
      rows.push([n, res.indexOf("OK") == 0 ? "可调用" : "需配置", res, note]);
      log(n + " -> " + res + (note ? "  // " + note : ""));
   }

   // 清理
   try { wm.forceClose(); } catch (e) {}
   try { wc.forceClose(); } catch (e) {}
   try { om.free(); oc.free(); } catch (e) {}
   // 有些 process 会另开图（StarMask/RangeSelection/ChannelExtraction…），一并清掉
   var ws = ImageWindow.openWindows;
   for (var k = ws.length - 1; k >= 0; --k) {
      var id = ws[k].mainView.id;
      if (id.indexOf("__sw_") == 0 || id.indexOf("star_mask") == 0 || id.indexOf("range_mask") == 0
          || id.indexOf("colour_mask") == 0 || id.indexOf("_mask") >= 0)
         try { ws[k].forceClose(); } catch (e) {}
   }

   var doc = [];
   doc.push("# 08 · Process 调用矩阵（本机实测）");
   doc.push("");
   doc.push("**本文件由 `scripts/sweep-process-calls.js` 自动生成。**");
   doc.push("");
   doc.push("目的：证明**能调用**，不追求参数最优。要具体参数查 [07-Process参数速查.md](07-Process参数速查.md)。");
   doc.push("通用调用方式（不用先写专用 op）：");
   doc.push("");
   doc.push("```");
   doc.push("op=run,proc=<ProcessName>,views=<id>[,set=k:v|k:v]        # executeOn");
   doc.push("op=runglobal,proc=<ProcessName>[,set=k:v|k:v]             # executeGlobal");
   doc.push("```");
   doc.push("");
   doc.push("测试条件：512x512 合成图（单色 + 彩色各一张），默认参数。");
   doc.push("");
   doc.push("⚠️ **「需配置」不等于不能用。** 合成小图给不了彩色/解析板/参考图/采样点/非空表达式，");
   doc.push("所以 GC、SPCC、SPFC、CC、LinearFit、LRGB、PixelMath 在这里失败，但它们**已在 sh2-54 的");
   doc.push("真实数据上跑通**（备注列写了实测结论）。**只有 MGC 是真的本机不可用**（缺 MARS 数据库）。");
   doc.push("");
   doc.push("统计：可调用 **" + nOK + "** · 需配置 **" + nFail + "** · 文件驱动 **" + nGlobal + "** · 跳过 **" + nSkip + "**");
   doc.push("");
   doc.push("| Process | 结论 | 返回 | 备注 |");
   doc.push("|---|---|---|---|");
   for (var r = 0; r < rows.length; ++r)
      doc.push("| `" + rows[r][0] + "` | " + rows[r][1] + " | " + rows[r][2] + " | " + rows[r][3] + " |");
   doc.push("");

   var f = new File;
   f.createForWriting(OUTDOC);
   f.write(ByteArray.stringToUTF8(doc.join(NL) + NL));
   f.close();

   log("SUMMARY ok=" + nOK + " needcfg=" + nFail + " global=" + nGlobal + " skip=" + nSkip);
   log("OUTDOC=" + OUTDOC);
   log("STATUS=OK");
}
main();
