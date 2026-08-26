/*
 * scan-local-scripts.js —— 本机脚本自检：这台机器上到底装了哪些 PI 脚本？
 *
 * 为什么需要它：本包的 reference/13-脚本场景索引.md 里推荐的脚本，**很多是第三方的**，
 * 需要单独安装。别人拿到这个包，照着文档去点菜单可能根本找不到东西。
 * 先跑这个脚本，就知道这台机器缺什么、该去哪装。
 *
 * 用法（PI 已在运行，不需要先配 config.jsh）：
 *   PixInsight.exe --execute=<本包scripts目录>/scan-local-scripts.js
 *
 * 可选参数（不许含空白）：
 *   dir=<PI安装目录>   自动探测失败时手动指定，例 dir=C:/Program~1/PixInsight
 *   all=1              连"与修图无关"的开发类脚本一起列出
 *   out=<日志路径>     默认写系统临时目录下的 pi-scan-scripts.txt
 *
 * 输出：① 缺件报告（重点）② 本机全部菜单脚本按菜单分组 ③ 8.3 短路径提示
 */

// ---------------------------------------------------------------- 日志

var LOGLINES = [];
function L(s) { LOGLINES.push(String(s)); Console.writeln(String(s)); }

/*
 * ⛔ 实测坑（本包 pi-lib.js §piFlush 记录）：File.outText() 把每个 UTF-16 码元
 *    截成低字节，非 ASCII 全毁；File.writeTextFile 同样毁中文；
 *    outTextUTF8 在 1.9.3 不存在。唯一正确写法是 f.write(ByteArray.stringToUTF8(s))。
 */
function writeLog(path) {
   try {
      var f = new File;
      f.createForWriting(path);
      f.write(ByteArray.stringToUTF8(LOGLINES.join("\n") + "\n"));
      f.close();
      Console.writeln("LOG=" + path);
   } catch (x) {
      Console.criticalln("写日志失败: " + x);
   }
}

// ---------------------------------------------------------------- 参数

var A = {};
if (typeof jsArguments != "undefined")
for (var i = 0; i < jsArguments.length; ++i) {
   var kv = jsArguments[i].split("=");
   if (kv.length >= 2) A[kv[0]] = kv.slice(1).join("=");
   else A[kv[0]] = "1";
}
var WANT_ALL = (A.all !== undefined && A.all != "0");
// 注意：var 的赋值不会提升，所以日志路径必须在第一次 writeLog 之前就定义好
var OUTPATH  = A.out ? String(A.out) : (File.systemTempDirectory + "/pi-scan-scripts.txt");

// ---------------------------------------------------------------- 找 PI 安装目录

function detectInstallDir() {
   if (A.dir) return String(A.dir).replace(/\\/g, "/");

   // 1) 核心应用对象（字段名各版本略有差异，逐个试）
   var tries = [];
   try { if (typeof CoreApplication != "undefined") {
      if (CoreApplication.baseDirPath)  tries.push(CoreApplication.baseDirPath);
      if (CoreApplication.baseDirectory) tries.push(CoreApplication.baseDirectory);
   }} catch (x) {}

   // 2) 环境变量
   try {
      var e = getEnvironmentVariable("PXI_HOME");
      if (e && e.length) tries.push(e);
   } catch (x) {}

   // 3) 常见安装路径兜底
   tries.push("C:/Program Files/PixInsight");
   tries.push("C:/Program Files (x86)/PixInsight");
   tries.push("/Applications/PixInsight");
   tries.push("/opt/PixInsight");

   for (var i = 0; i < tries.length; ++i) {
      var d = String(tries[i]).replace(/\\/g, "/").replace(/\/+$/, "");
      if (File.directoryExists(d + "/src/scripts")) return d;
   }
   return null;
}

// ---------------------------------------------------------------- 递归扫 .js

var FOUND = [];   // { id, menu, info, rel }

function scanDir(root, dir) {
   var ff = new FileFind;
   if (!ff.begin(dir + "/*")) return;
   do {
      if (ff.name == "." || ff.name == "..") continue;
      var p = dir + "/" + ff.name;
      if (ff.isDirectory) { scanDir(root, p); continue; }
      if (!/\.js$/i.test(ff.name)) continue;
      parseScript(root, p);
   } while (ff.next());
}

function parseScript(root, path) {
   // 读法依据：PI 自带脚本用的就是这两个（AdP/AnnotateImage.js、BatchPreprocessing/BPP-*.js）
   var txt;
   try {
      txt = File.readTextFile(path);
   } catch (x1) {
      try { txt = File.readFile(path).toString(); }
      catch (x2) { return; }
   }
   if (!txt || !txt.length) return;

   if (txt.indexOf("#feature-info") < 0) return;   // 不是菜单脚本

   var id = "", menu = "", info = "";

   var mId = txt.match(/^#feature-id[ \t]+(.+)$/m);
   if (mId) {
      var line = mId[1].replace(/\s+$/, "");
      var c = line.indexOf(":");
      if (c > 0) { id = line.substring(0, c).replace(/\s+$/, ""); menu = line.substring(c + 1).replace(/^\s+/, ""); }
      else id = line;
   }

   // #feature-info 可用反斜杠续行，且常含 HTML 标签
   var mIn = txt.match(/^#feature-info[ \t]+((?:[^\n]*\\\r?\n)*[^\n]*)/m);
   if (mIn) {
      // HTML 实体要分类处理：一律换成空格会把作者名毁掉
      // （"Andr&eacute;s del Pozo" → "Andr s del Pozo"，实测踩过）
      info = mIn[1]
         .replace(/\\\r?\n/g, " ")
         .replace(/<[^>]*>/g, " ")
         .replace(/&nbsp;/g, " ")
         .replace(/&copy;/g, "(c)")
         .replace(/&amp;/g, "&")
         .replace(/&lt;/g, "<")
         .replace(/&gt;/g, ">")
         .replace(/&quot;/g, '"')
         // 重音字母实体退化成本字母：&eacute;→e、&uuml;→u、&ntilde;→n …
         .replace(/&([a-zA-Z])(acute|grave|circ|uml|tilde|cedil|ring|slash|lig);/g, "$1")
         // 其余不认识的实体直接删掉，**不要**留空格
         .replace(/&[#a-zA-Z0-9]+;/g, "")
         .replace(/\s+/g, " ")
         .replace(/^\s+|\s+$/g, "");
      if (info.length > 300) info = info.substring(0, 300) + "…";
   }

   if (!id.length) return;
   var rel = path.substring(root.length + 1);
   FOUND.push({ id: id, menu: menu, info: info, rel: rel });
}

function haveId(id) {
   for (var i = 0; i < FOUND.length; ++i)
      if (FOUND[i].id.toLowerCase() == id.toLowerCase()) return FOUND[i];
   return null;
}
// 有些脚本的 feature-id 与文件名/菜单名不一致，按文件名再兜一次
function haveFile(frag) {
   var f = frag.toLowerCase();
   for (var i = 0; i < FOUND.length; ++i)
      if (FOUND[i].rel.toLowerCase().indexOf(f) >= 0) return FOUND[i];
   return null;
}

// ---------------------------------------------------------------- 本包文档依赖的关键脚本

// src: 0=PI 自带  1=Cosmic Photons  2=Seti Astro  3=Juergen Terpe Toolbox  4=John Murphy
var SRC = ["PI 自带",
           "Cosmic Photons — cosmicphotons.com/scripts",
           "Seti Astro — setiastro.com",
           "Juergen Terpe Toolbox — PI 官方 Toolbox 仓库",
           "John Murphy — PI 官方 update 仓库"];

var EXPECTED = [
   // id,                              文件名兜底,          来源, 用途（文档里推荐它干什么）
   ["StarReduction",                   "StarReduction",     1, "缩星（Blanshan 四法，不改星形，带小星保护）"],
   ["ScreenStars",                     "ScreenStars",       1, "抽星/加回星点（反向拉伸到伪线性再 unscreen，不掉饱和度）"],
   ["ImageBlend",                      "ImageBlend",        1, "万能混合器 30+ 模式；Colour 模式 = LRGB 更优解"],
   ["GeneralisedHyperbolicStretch",    "GeneralisedHyper",  1, "GHS 脚本版（定义/评估/应用变换）"],
   ["NBColourMapper",                  "NBColourMapper",    1, "给多张单色图上色再混合"],
   ["CopyAstrometricSolution",         "CopyAstrometric",   1, "抽星后解析板丢了，从原图拷回来"],

   ["StatisticalStretch",              "statisticalstretch",2, "一键拉伸打底（target median 0.10~0.18）"],
   ["StarStretch",                     "star_stretch",      2, "星图专用拉伸（顺带提色去绿）"],
   ["PerfectPalettePicker",            "PerfectPalette",    2, "窄带调色：17 种映射含 Foraxx，并排预览挑"],
   ["NBtoRGBStars_v1.6",               "NBtoRGBStars",      2, "窄带纯星图合成真实 RGB 星色"],
   ["FAME",                            "FAME",              2, "手绘蒙版（自由笔/椭圆/矩形）"],
   ["MaskMerge",                       "MaskMerge",         2, "蒙版并/交/差运算"],
   ["ContinuumSubtractionUtility",     "ContinuumSubtract", 2, "⚠️ 全自动连续谱减除（Ha 掺 RGB 之前必做）"],
   ["FrequencySeparation",             "FrequencySeper",    2, "频率分离：低频给颜色、高频给细节"],
   ["BlemishBlaster",                  "BlemishBlaster",    2, "点掉坏点/残留斑"],
   ["AutoDBE",                         "AutoDBE",           2, "自动放采样点去梯度"],
   ["FindBackground",                  "FindBackground",    2, "自动找最佳背景 ROI"],
   ["ObjectSNR",                       "CelestialSNR",      2, "算指定区域 SNR"],
   ["WhatsInMyImagee",                 "WhatsInMyImage",    2, "Simbad 查图里有哪些天体"],
   ["Halo-B-Gon",                      "Halo-B-Gon",        2, "去星点光环"],

   ["ContinuumSubtraction",            "Toolbox/Continuum", 3, "⚠️ 连续谱减除（Terpe 版）"],
   ["CombineHaWithRGB",                "CombineHaToRGB",    3, "把 Ha 掺进 RGB"],
   ["CombineRGBAndNarrowband",         "CombineRGBAndNarr", 3, "通用 RGB+窄带合成"],
   ["SelectiveColorCorrection",        "SelectiveColorCorr",3, "精细改单个色相（比 SCNR 强）"],
   ["BGVisualizer",                    "BGVisualizer",      3, "二值化看背景平整度（查残余梯度）"],
   ["CometColorCorrection",            "CometColorCorr",    3, "彗核/彗尾颜色校正"],
   ["CreateHDRImage",                  "CreateHDRImage",    3, "多曝光 HDR 合成（保核心）"],
   ["CreateHubblePaletteFromOSC",      "CreateHubblePal",   3, "OSC 双窄带直接出 SHO"],
   ["NBStarColorsFromRGB",             "NBStarColorsFrom",  3, "Lab a/b 交换换星点颜色"],
   ["NarrowbandHueCombination",        "NarrowbandHue",     3, "HSV 空间做窄带合成"],
   ["RepairStarCores",                 "RepairStarCores",   3, "修爆核（白芯）星点"],
   ["LabColorBoost",                   "LabColorBoost",     3, "Lab 提色，不动亮度"],
   ["ImproveBrilliance",               "ImproveBrilliance", 3, "提通透/鲜亮"],
   ["EnhanceNebula",                   "EnhanceNebula",     3, "提亮星云"],
   ["AutoLinearFit",                   "AutoLinearFit",     3, "自动全通道 LinearFit"],
   ["GraXpert",                        "Graxpert",          3, "GraXpert AI 去梯度（另需外部本体）"],
   ["GraXpertDenoise",                 "GraXpertDenoise",   3, "GraXpert AI 降噪（另需外部本体）"],

   ["NormalizeScaleGradient",          "NormalizeScaleGrad",4, "逐帧梯度+尺度归一化（比 LocalNormalization 强）"],
   ["PhotometricMosaic",               "PhotometricMosaic", 4, "光度法拼接马赛克"],

   ["ImageSolver",                     "ImageSolver",       0, "解析板（SPCC/SPFC 前提）"],
   ["VaryParams",                      "VaryParams",        0, "⭐ 扫一串参数值出整排候选（力度选择用）"],
   ["ColorMask",                       "ColorMask/ColorMask",0,"按颜色范围做蒙版"],
   ["CorrectMagentaStars",             "CorrectMagentaStar",0, "修洋红星点"],
   ["MureDenoise",                     "MureDenoise",       0, "线性阶段数学降噪（可解释）"],
   ["AberrationSpotter",               "AberrationSpotter", 0, "四角+中心拼一张看像差"],
   ["DarkStructureEnhance",            "DarkStructureEnh",  0, "增强暗云气/暗星云"],
   ["RepairedHSVSeparation",           "RepairedHSVSep",    0, "HSV 分离但修好爆核"],
   ["NBRGBCombination",                "NBRGBCombination",  0, "老式窄带掺 RGB"],
   ["WeightedBatchPreprocessing",      "WBPP",              0, "预处理主力"]
];

// ---------------------------------------------------------------- 主流程

Console.show();
Console.writeln("");

var root = detectInstallDir();
if (root == null) {
   Console.criticalln("STATUS=FAIL 找不到 PixInsight 安装目录。请手动指定：");
   Console.criticalln("  --execute=<本脚本>,dir=C:/Program~1/PixInsight");
   Console.criticalln("（注意命令行不许含空白，含空格的路径要用 8.3 短名）");
} else {
   L("STATUS=STARTED");
   L("PI_INSTALL_DIR=" + root);
   // 先落一次盘：这样"脚本崩了"和"还在扫"能区分开（扫几百个文件要点时间）
   writeLog(OUTPATH);

   scanDir(root + "/src/scripts", root + "/src/scripts");
   L("菜单脚本总数（带 #feature-info 的 .js）= " + FOUND.length);
   L("");

   // ---- ① 缺件报告 ----
   L("==================================================================");
   L("① 本包文档推荐的脚本：这台机器有没有");
   L("==================================================================");

   var missBySrc = [[], [], [], [], []];
   var okCount = 0;
   for (var i = 0; i < EXPECTED.length; ++i) {
      var e = EXPECTED[i];
      var hit = haveId(e[0]) || haveFile(e[1]);
      if (hit) {
         ++okCount;
         L("  [有] " + pad(e[0], 30) + " " + e[3]);
      } else {
         missBySrc[e[2]].push(e);
         L("  [缺] " + pad(e[0], 30) + " " + e[3]);
      }
   }
   L("");
   L("小计：" + okCount + " / " + EXPECTED.length + " 个可用");
   L("");

   var anyMiss = false;
   for (var s = 0; s < missBySrc.length; ++s) if (missBySrc[s].length) anyMiss = true;

   if (!anyMiss) {
      L("✅ 文档推荐的脚本本机全部具备，按 reference/13-脚本场景索引.md 直接用。");
   } else {
      L("------------------------------------------------------------------");
      L("缺的东西按来源归类 —— 装完再回来跑一次这个脚本：");
      L("------------------------------------------------------------------");
      for (var s = 0; s < missBySrc.length; ++s) {
         if (!missBySrc[s].length) continue;
         L("");
         L("【" + SRC[s] + "】缺 " + missBySrc[s].length + " 个：");
         for (var k = 0; k < missBySrc[s].length; ++k)
            L("    - " + pad(missBySrc[s][k][0], 30) + " " + missBySrc[s][k][3]);
         if (s == 0)
            L("    → PI 自带却缺失，说明安装不完整或版本较老，检查 PI 版本（本包按 1.9.x 写）");
         else
            L("    → 装法：PI 菜单 Resources > Updates > Manage Repositories 加仓库后 Check for Updates；"
              + "或从上面网址下载 .js 放进 <PI>/src/scripts/ 再 Scripts > Feature Scripts 重新扫描");
      }
      L("");
      L("另外这两个是**外部独立程序**，不是 PI 脚本，得单独装本体：");
      L("    - GraXpert       github.com/Steffenhir/GraXpert");
      L("    - Cosmic Clarity setiastro.com（Seti Astro Suite / Cosmic Clarity）");
      L("  包装脚本在也没用，本体没装会直接报错。");
   }

   // ---- ② 全量清单 ----
   L("");
   L("==================================================================");
   L("② 本机全部菜单脚本（按菜单分组）");
   L("==================================================================");

   FOUND.sort(function (a, b) {
      var ma = a.menu || "zzz", mb = b.menu || "zzz";
      if (ma < mb) return -1; if (ma > mb) return 1;
      return a.id < b.id ? -1 : (a.id > b.id ? 1 : 0);
   });

   var DEVNOISE = ["CodeSign", "SigningKeys", "SubmitCPD", "MakefileGenerator",
                   "DocumentationCompiler", "CoreIconsBrowser", "PixInsightBenchmark"];
   var lastMenu = "\u0000", skipped = 0;
   for (var i = 0; i < FOUND.length; ++i) {
      var it = FOUND[i];
      if (!WANT_ALL && DEVNOISE.indexOf(it.id) >= 0) { ++skipped; continue; }
      var mroot = (it.menu || "(无菜单)").split(">")[0].replace(/\s+$/, "");
      if (mroot != lastMenu) { L(""); L("--- " + mroot + " ---"); lastMenu = mroot; }
      L("  " + pad(it.id, 32) + " " + (it.info.length ? it.info : "(脚本未提供描述)"));
      L("      菜单: " + (it.menu || "(未声明)") + "   文件: " + it.rel);
   }
   if (skipped) L("");
   if (skipped) L("(略去 " + skipped + " 个开发/基准类脚本，加 all=1 可全列)");

   // ---- ③ 短路径提示 ----
   L("");
   L("==================================================================");
   L("③ 怎么用 --execute 调起这些脚本");
   L("==================================================================");
   L("这些都是**对话框脚本**（不是 Process，不能 new），只能开界面：");
   L("    PixInsight.exe --execute=<脚本绝对路径>");
   L("⛔ 若 PI 装在含空格的路径（Windows 默认 C:/Program Files/…），");
   L("   必须用 8.3 短路径，否则 PI 的命令行会在空白处截断，");
   L("   报的还是误导性的\"找不到文件\"。取短路径（PowerShell）：");
   L("    (New-Object -ComObject Scripting.FileSystemObject).GetFile(\"<完整路径>\").ShortPath");
   L("⚠️ 对话框是模态的：开着时后续 --execute 会排队。");

   L("");
   L("STATUS=OK");
}

function pad(s, n) {
   s = String(s);
   while (s.length < n) s += " ";
   return s;
}

writeLog(OUTPATH);
