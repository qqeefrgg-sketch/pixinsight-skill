/* 装到新机器后改这行 #include 的路径 */
#include "C:/PIAgent/scripts/config.jsh"

/*
 * 一次性把常用 process 的默认 toSource() 落盘成 docs/07-Process参数速查.md
 * 目的：以后设参直接查字段名，不再靠猜（本项目踩过的坑几乎都是字段名猜错）。
 *
 * 由脚本自己写文件，不经过 AI 的 context。
 * 过长的字符串值（SPCC 的滤镜曲线等）截断，保持文档可读。
 */
var OUTDOC = PIAGENT_OUTDOC_DIR + "07-Process参数速查.md";
var LOG    = PIAGENT_TMP + "dump-params-result.txt";
var NL = String.fromCharCode(10);

var L = ["STATUS=STARTED"];
function flushLog(){var f=new File;f.createForWriting(LOG);f.write(ByteArray.stringToUTF8(L.join(NL)+NL));f.close();}
function log(s){L.push(s);Console.writeln(s);flushLog();}

// 用户图标栏里的常用 process（左=图标名/简称，右=真实 process id）
var LIST = [
   ["SubframeSelector",      "SubframeSelector"],
   ["CosmeticCorrection",    "CosmeticCorrection"],
   ["STF",                   "ScreenTransferFunction"],
   ["BN",                    "BackgroundNeutralization"],
   ["CC",                    "ColorCalibration"],
   ["SPCC",                  "SpectrophotometricColorCalibration"],
   ["SPFC",                  "SpectrophotometricFluxCalibration"],
   ["LinearFit",             "LinearFit"],
   ["ChannelExtraction",     "ChannelExtraction"],
   ["ChannelCombination",    "ChannelCombination"],
   ["LRGBCombination",       "LRGBCombination"],
   ["GC",                    "GradientCorrection"],
   ["MGC",                   "MultiscaleGradientCorrection"],
   ["DBE",                   "DynamicBackgroundExtraction"],
   ["ABE",                   "AutomaticBackgroundExtractor"],
   ["BXT",                   "BlurXTerminator"],
   ["NXT",                   "NoiseXTerminator"],
   ["SXT",                   "StarXTerminator"],
   ["DeepSNR",               "DeepSNR"],
   ["HT",                    "HistogramTransformation"],
   ["GHS",                   "GeneralizedHyperbolicStretch"],
   ["MaskedStretch",         "MaskedStretch"],
   ["ArcsinhStretch",        "ArcsinhStretch"],
   ["CT",                    "CurvesTransformation"],
   ["ColorSaturation",       "ColorSaturation"],
   ["SCNR",                  "SCNR"],
   ["HDRMT",                 "HDRMultiscaleTransform"],
   ["LHE",                   "LocalHistogramEqualization"],
   ["USM",                   "UnsharpMask"],
   ["Convolution",           "Convolution"],
   ["ATWT",                  "ATrousWaveletTransform"],
   ["MLT",                   "MultiscaleLinearTransform"],
   ["MMT",                   "MultiscaleMedianTransform"],
   ["MT",                    "MorphologicalTransformation"],
   ["Binarize",              "Binarize"],
   ["RangeSelection",        "RangeSelection"],
   ["StarMask",              "StarMask"],
   ["PixelMath",             "PixelMath"],
   ["Invert",                "Invert"],
   ["Rescale",               "Rescale"],
   ["Statistics",            "Statistics"],
   ["DynamicCrop",           "DynamicCrop"],
   ["IntegerResample",       "IntegerResample"],
   ["Resample",              "Resample"],
   ["RGBWorkingSpace",       "RGBWorkingSpace"],
   ["ImageIntegration",      "ImageIntegration"],
   ["StarAlignment",         "StarAlignment"],
   ["LocalNormalization",    "LocalNormalization"],
   ["Debayer",               "Debayer"],
   ["ImageCalibration",      "ImageCalibration"],
   ["DrizzleIntegration",    "DrizzleIntegration"],
   ["FastIntegration",       "FastIntegration"],
   ["NarrowbandNormalization","NarrowbandNormalization"],
   ["MultiscaleAdaptiveStretch","MultiscaleAdaptiveStretch"],
   ["TGVDenoise",            "TGVDenoise"],
   ["ACDNR",                 "ACDNR"],
   ["StarNet2",              "StarNet2"],
   ["ColourMask",            "ColourMask"],
   ["Convolution2",          "Convolution"]
];

// 把超长的引号字符串截断（SPCC 曲线动辄上万字符）
function shorten(src) {
   return src.replace(/"([^"]{160,})"/g, function (m, inner) {
      return '"' + inner.substring(0, 120) + ' …<共' + inner.length + '字符,已截断>"';
   });
}

function main() {
   flushLog();
   var doc = [];
   doc.push("# 07 · Process 参数速查（默认值 toSource 转储）");
   doc.push("");
   doc.push("**本文件由 `scripts/dump-process-params.js` 自动生成，不要手改。**");
   doc.push("重新生成：把该脚本送进 PI（`--execute`），它会覆盖本文件。");
   doc.push("");
   doc.push("用途：**设参前查字段名，不要猜。** 本项目踩过的坑几乎都是字段名/签名猜错：");
   doc.push("BXT 是 snake_case、SPCC 只设 Name 无效、`Image.MAD()` 首参是 center、");
   doc.push("`Image.count()` 不是值域计数、`ChannelCombination` 不会 resize 目标窗口。");
   doc.push("");
   doc.push("超长字符串（SPCC 滤镜曲线等）已截断，完整曲线见 `scripts/spcc-optolong-imx571.jsh`。");
   doc.push("");
   doc.push("---");
   doc.push("");

   var ok = [], missing = [];
   var seen = {};
   for (var i = 0; i < LIST.length; ++i) {
      var label = LIST[i][0], pid = LIST[i][1];
      if (seen[pid]) continue;
      seen[pid] = true;

      var P = null;
      try { P = eval("new " + pid); } catch (e) { P = null; }
      if (P == null) { missing.push(pid); continue; }

      var src = "";
      try { src = shorten(P.toSource()); }
      catch (e) { src = "// toSource() 失败: " + e.toString(); }

      // 数一下有多少个可设字段
      var nf = 0;
      try { nf = (P.toSource().match(/^P\.[A-Za-z_]/gm) || []).length; } catch (e) {}

      ok.push(pid);
      doc.push("## " + pid + (label != pid ? "  （图标名 " + label + "）" : ""));
      doc.push("");
      doc.push("字段数约 " + nf);
      doc.push("");
      doc.push("```javascript");
      doc.push(src);
      doc.push("```");
      doc.push("");
   }

   doc.push("---");
   doc.push("");
   doc.push("## 本机不可用（不是 Process）");
   doc.push("");
   doc.push(missing.length ? ("`" + missing.join("` / `") + "`") : "（无）");
   doc.push("");
   doc.push("注：WBPP / ImageSolver / LinearDefectDetection 是 **Script** 不是 Process，`new` 不了，见 docs/02 §4。");
   doc.push("");

   var f = new File;
   f.createForWriting(OUTDOC);
   f.write(ByteArray.stringToUTF8(doc.join(NL) + NL));
   f.close();

   log("DUMPED_OK=" + ok.length);
   log("MISSING=" + (missing.length ? missing.join(",") : "(none)"));
   log("OUTDOC=" + OUTDOC);
   log("STATUS=OK");
}
main();
