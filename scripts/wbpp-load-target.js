/*
 * wbpp-load-target.js —— 把一个目标预填进 WBPP 并打开对话框，**不执行**
 *
 * 为什么不用 automationMode=true,loadOnly：
 *   BPP-parameters.js 的 importParameters() 里是
 *       else if ( !this.automationMode ) { this.setDefaultParameters(); this.loadSettings(); }
 *   而 BPP-main.js 在进入自动化分支前就把 engine.automationMode = true 了，
 *   所以 automation 路径**根本不 loadSettings()** —— 用户存好的 WBPP 设置不会被读进来；
 *   而 BPP-main.js 退出对话框循环时又无条件 engine.saveSettings()，
 *   于是「开一次 loadOnly 再关掉」= 把用户设置覆盖成默认值。
 *
 * 本脚本改走**正常（非自动化）路径**：让 BPPmain 自己 importParameters() 读用户设置，
 * 然后在那之后注入文件。这样设置是用户的，Run 按钮行为也和平时完全一致。
 *
 * 路径全部写在 JS 字符串里 —— 不走命令行，所以空格 / 中文 / ° 都安全。
 */

/* beautify ignore:start */
/* ⛔ 下面两行是 **PI 自带 WBPP 的路径**，装到新机器后要按实际情况改：
 *    · #include 是预处理指令，不能用变量，**只能手改**（跟 pi-do.js 顶部一样）。
 *    · Windows 默认装在 `C:\Program Files\PixInsight`，含空格，所以这里用 8.3 短路径。
 *      ⚠️ 短名的 `~1` 编号由文件系统按创建顺序生成，**你机器上可能不是 PROGRA~1 / PIXINS~1**。
 *      现取：(New-Object -ComObject Scripting.FileSystemObject).GetFolder("C:\Program Files\PixInsight\src\scripts\BatchPreprocessing").ShortPath
 *    · PI 装在无空格路径下的话，直接写长路径更省事。
 */
#include "C:/PROGRA~1/PIXINS~1/src/scripts/BATCHP~1/BPP-defines.jsh"
#include "C:/PROGRA~1/PIXINS~1/src/scripts/BATCHP~1/BPP-main.js"
#include "C:/PIAgent/scripts/config.jsh"
/* beautify ignore:end */

/* ============ 作者的四条工作约定（**不是通用真理，按自己情况判断**）============
 * 之所以写在这里，是因为①和④背后有实测依据，值得你也考虑一下：
 *
 * ① 校准帧目录里**已有叠好的 master XISF 就直接用**，不要重新叠加裸帧。
 *    命名假设：masterBias_*.xisf / masterDark_*_EXPOSURE-<曝光>.xisf
 *              masterFlat_*_FILTER-<通道>_*.xisf
 *    —— 命名不同就改下面 findMasters() 里的匹配式。
 * ② 输出路径 = <PIAGENT_ROOT>/<目标名>，**目标名文件夹不存在要先新建**（脚本会建）。
 *    目标名统一用连字符风格（sh2-54），即使数据目录是空格式（sh2 54）。
 * ③ Output Pedestal **不用 AUTO，用固定值 300 DN**（Literal value，Apply to all light frames）。
 *    ← 这条纯属口味/相机特性，自己定。
 * ④ ⭐ CosmeticCorrection **不要用 WBPP 自带的 Automatic** ——
 *    那个实际只是 IC.cosmeticCorrectionHigh + High sigma，**只杀热像素，没有冷像素入口**。
 *    做法：先用 `pi-do.js op=ccicon` 把 Hot+Cold 都勾上的参数写进一个 CC 图标，
 *    再把图标名写进 JOB.ccIcon，本脚本会逐 LIGHT 分组 setCcTemplate()。
 *    ⬛ 图标必须**先手建**（CC 对话框左下角三角拖到工作区；PJSR 建不了图标），
 *       且必须在本脚本跑之前就存在 —— Template 下拉框只在对话框构造时枚举一次。
 * ============================================================================ */

/* ============================ 本次目标配置 ============================
 *
 * ⛔ **每次换目标都要改这个 JOB 块** —— 下面的值是**示例模板**，不是能直接跑的配置。
 *
 * 为什么配置写在 JS 里而不走命令行：PI 的命令行**在任何空白处截断参数**，
 * 而天文数据目录几乎必然带空格（"UU AUR"）甚至中文。写进 JS 字符串就全都安全。
 *
 * 路径一律用正斜杠 `/`。
 * ==================================================================== */
var JOB = {
   // 只用于日志显示，随便写
   name: "M42  (示例：换成你的目标+器材)",

   // 约定② —— 输出目录（脚本会自动创建）。PIAGENT_ROOT 来自 config.jsh
   outputDir: PIAGENT_ROOT + "/m42",

   // 约定③ —— Output Pedestal 固定值（DN）。设 0 则不动这一项，用 WBPP 里你自己的设置
   pedestalDN: 300,

   // 约定④ —— CosmeticCorrection 模板图标名（Hot+Cold 都勾上的那个）。
   // 置为 "" 则不动这一项（保留你自己在 WBPP 里的选择）。
   // 图标先用 `pi-do.js op=ccicon,name=CC_HotCold` 写好，**必须先建再跑本脚本**。
   ccIcon: "CC_HotCold",

   // 约定① —— 优先用现成的 master XISF，找不到才回退到裸帧
   preferMasters: true,

   // ---- 亮场 ----
   lightsDir: "D:/AstroRaw/M42",
   lightsPick: function (n) { return true; },     // 全收；要剔帧就在这里按文件名过滤
   // 例：排除文件名带质检标记的 → return n.indexOf("BAD_") < 0;

   /*
    * ---- 校准帧：怎么挑（这套判断逻辑比具体路径值钱）----
    *
    * 暗场，按优先级卡三个条件：
    *   1. **温度必须对上**（SET-TEMP）—— 差 10℃ 暗电流能差约 3 倍，
    *      热像素图案也不同，而且 WBPP 的分组本身就匹配不上。这条不能让。
    *   2. 曝光时间**可以不等**，但必须开 `optimizeDarks`（= optimizeMasterDark），
    *      让 ImageCalibration 去缩放暗场。比如 masterDark 是 120s、亮场是 60s，可用。
    *   3. 日期尽量近。
    *   ⚠️ 常见陷阱：某个目录"有 60s 暗场"看着很对，但温度差 10℃ → 反而不能用；
    *      另一个目录温度完全对上但只有 5s 暗场 → 对 60s 亮场根本不算暗场。
    *
    * 平场，条件完全不同 —— **看灰尘状态，不看温度**：
    *   1. **和亮场同期**（同月最好）。光路动过、清过灰、进过灰，平场就失效了。
    *   2. 差 10 个月以上的平场基本不能用，哪怕温度标签一致。
    *   3. 如果拍摄记录里写了"中间有灰""清理完灰了"这类备注，那就是明确的分界线。
    */
   darksDir:  "D:/AstroRaw/_cal/darks_-25C_120s",
   biasPick:  function (n) { return n.indexOf("_0.00s_")   >= 0; }, // 偏置（无 master 时回退用）
   darksPick: function (n) { return n.indexOf("_120.00s_") >= 0; },

   flatsDir:  "D:/AstroRaw/_cal/flats_2024-02",
   flatsPick: function (n) {                       // 只要 B/G/R，排除 H/L/O/S 等窄带
      return n.indexOf("_B_") >= 0 || n.indexOf("_G_") >= 0 || n.indexOf("_R_") >= 0;
   },

   // ---- master XISF 的匹配条件（preferMasters=true 时用）----
   masterFilters: ["B", "G", "R"],   // 只收这几个通道的 masterFlat
   masterDarkExposure: "120.00s",    // 只收这个曝光的 masterDark（要和 darksPick 一致）

   // masterDark 曝光 ≠ 亮场曝光时**必须为 true**，否则暗场减不干净
   optimizeDarks: true
};

// 日志路径：PIAGENT_TMP 来自 config.jsh（该目录必须存在且可写）
var LOG = PIAGENT_TMP + "wbpp-load-result.txt";
// =====================================================================

var CC_RESULT = "";    // 约定④ 的结果（注入发生在 importParameters 里，要带回日志）
var NL = String.fromCharCode(10);
var L = ["STATUS=STARTED"];

function flush() {
   var f = new File;
   f.createForWriting(LOG);
   f.write(ByteArray.stringToUTF8(L.join(NL) + NL));   // ⚠️ outText 会毁中文
   f.close();
}
function log(s) { L.push(s); Console.writeln(s); flush(); }

function baseName(p) {
   var i = Math.max(p.lastIndexOf("/"), p.lastIndexOf("\\"));
   return (i < 0) ? p : p.substring(i + 1);
}

// 只列某扩展名，不递归
function pick(dir, testFn, label, ext) {
   ext = ext || "fits";
   if (!File.directoryExists(dir)) { log("ERROR_DIR_MISSING[" + label + "]=" + dir); return []; }
   var all = searchDirectory(dir + "/*." + ext, false);
   var out = [];
   for (var i = 0; i < all.length; ++i)
      if (testFn(baseName(all[i]))) out.push(all[i]);
   log("PICK[" + label + "]=" + out.length + " / " + all.length + "  <- " + dir);
   return out;
}

/*
 * 约定① —— 找现成的 master XISF。
 * 返回 {bias:[], dark:[], flat:[]}；某类找不到 master 就留空数组，调用方回退到裸帧。
 */
function findMasters(J) {
   var m = { bias: [], dark: [], flat: [] };
   if (!J.preferMasters) return m;

   m.bias = pick(J.darksDir, function (n) {
      return n.indexOf("masterBias") == 0;
   }, "MASTER_BIAS", "xisf");

   m.dark = pick(J.darksDir, function (n) {
      return n.indexOf("masterDark") == 0 && n.indexOf("EXPOSURE-" + J.masterDarkExposure) >= 0;
   }, "MASTER_DARK", "xisf");

   m.flat = pick(J.flatsDir, function (n) {
      if (n.indexOf("masterFlat") != 0) return false;
      for (var i = 0; i < J.masterFilters.length; ++i)
         if (n.indexOf("FILTER-" + J.masterFilters[i] + "_") >= 0) return true;
      return false;
   }, "MASTER_FLAT", "xisf");

   return m;
}

// 约定② —— 输出目录不存在就建
function ensureOutputDir(dir) {
   if (File.directoryExists(dir)) { log("OUTPUT_DIR=" + dir + "  (已存在)"); return true; }
   try {
      File.createDirectory(dir, true /*createIntermediateDirs*/);
      log("OUTPUT_DIR=" + dir + "  (已新建)");
      return true;
   } catch (e) {
      log("OUTPUT_DIR_ERR=" + e.toString());
      return false;
   }
}

function main() {
   flush();
   log("JOB=" + JOB.name);

   ensureOutputDir(JOB.outputDir);                       // 约定②

   var lights = pick(JOB.lightsDir, JOB.lightsPick, "LIGHT");

   // 约定① —— 有 master 用 master，没有才回退裸帧
   var M = findMasters(JOB);

   var bias  = (M.bias.length > 0) ? M.bias
             : pick(JOB.darksDir, JOB.biasPick, "BIAS_RAW");
   var darks = (M.dark.length > 0) ? M.dark
             : pick(JOB.darksDir, JOB.darksPick, "DARK_RAW");
   var flats = (M.flat.length > 0) ? M.flat
             : pick(JOB.flatsDir, JOB.flatsPick, "FLAT_RAW");

   log("USING_BIAS="  + (M.bias.length > 0 ? "masterBias XISF" : "裸偏置 " + bias.length + " 张"));
   log("USING_DARK="  + (M.dark.length > 0 ? "masterDark XISF" : "裸暗场 " + darks.length + " 张"));
   log("USING_FLAT="  + (M.flat.length > 0 ? "masterFlat XISF x" + M.flat.length : "裸平场 " + flats.length + " 张"));

   var files = lights.concat(bias).concat(darks).concat(flats);
   log("TOTAL_FILES=" + files.length);

   if (lights.length < 1) { log("STATUS=FAIL"); log("ERROR=no_lights"); return; }

   // 在 BPPmain 调用 importParameters()（其中会 loadSettings 读用户设置）之后再注入文件
   var injected = false;
   var origImport = StackEngine.prototype.importParameters;
   StackEngine.prototype.importParameters = function (fromJSON, dottedParams) {
      var r = origImport.call(this, fromJSON, dottedParams);
      if (!injected) {
         injected = true;
         try {
            // 清掉 Settings 里残留的旧分组（否则会把上次的目标一起带出来）
            this.groupsManager.clear();
            for (var i = 0; i < files.length; ++i)
               this.addFile(files[i]);

            // 约定② —— 输出目录
            this.outputDirectory = JOB.outputDir;
            Console.writeln("<end><cbr>*** outputDirectory = " + JOB.outputDir);

            /*
             * 约定③ —— Output Pedestal 固定值，不用 AUTO。
             * pedestal 是**按 frameGroup** 存的（lightOutputPedestal* 三个字段），
             * engine.applyOutputPedestalLimit() 就是 GUI 上「Apply to all light frames」按钮做的事：
             * 遍历 PRE 分组里所有 LIGHT 组统一赋值。必须在 addFile 之后调用（要先有分组）。
             */
            if (JOB.pedestalDN > 0) {
               var limit = 0.00010;                   // Literal 模式下这个值是灰的，保持默认
               var g = this.groupsManager.groupsForMode(WBPPGroupingMode.PRE);
               for (var k = 0; k < g.length; ++k)
                  if (g[k].imageType == ImageType.LIGHT && g[k].lightOutputPedestalLimit != undefined) {
                     limit = g[k].lightOutputPedestalLimit;   // 沿用现有值，别擅自改
                     break;
                  }
               this.applyOutputPedestalLimit(WBPPPedestalMode.LITERAL, JOB.pedestalDN, limit);
               Console.writeln("*** Output Pedestal = Literal " + JOB.pedestalDN + " DN (limit " + limit + ")");
            } else {
               // JOB.pedestalDN = 0 → 完全不碰这一项，用户在 WBPP 里的设置保持原样
               Console.writeln("*** Output Pedestal 未改动（JOB.pedestalDN=0，沿用你自己的 WBPP 设置）");
            }

            /*
             * masterDark 曝光 ≠ light 曝光时（例：暗场 120s、亮场 60s）—— WBPP 的 getMasterDarkGroup()
             * 对 LIGHT 是 findExactExposureTime=false，会照样匹配上最近的暗场；
             * 但 group.optimizeMasterDark 默认是 false（BPP-global.js DEFAULT_OPTIMIZE_DARKS），
             * 不打开就会把 120s 的暗电流原样减到 60s 的图上（过减），
             * 且 BPP-diagnostic.js:313 会报 warning。这里逐组打开。
             */
            if (JOB.optimizeDarks) {
               var gg = this.groupsManager.groupsForMode(WBPPGroupingMode.PRE);
               var nOpt = 0;
               for (var q = 0; q < gg.length; ++q)
                  if (gg[q].imageType == ImageType.LIGHT && !gg[q].hasMaster) {
                     gg[q].optimizeMasterDark = true;
                     ++nOpt;
                  }
               Console.writeln("*** optimizeMasterDark = true  (" + nOpt + " 个 LIGHT 分组)");
            }

            /*
             * 约定④ —— 把 CC 模板图标挂到所有 LIGHT 分组。
             * setCcTemplate(name) 会自动把 ccData.enabled 置 false（两者互排，
             * BPP-FrameGroup.js:940）—— 也就是自动把那个只杀热像素的
             * Automatic 关掉，正是我们要的。
             * 图标不存在就不能挂 —— 挂了只会在 Run 时报
             * "No such process icon" 然后**跳过 CC**（BPP-operations.js:329），
             * 那比用 Automatic 还糟。所以找不到就响亮报错、不动设置。
             */
            if (JOB.ccIcon && JOB.ccIcon != "") {
               var have = ProcessInstance.iconsByProcessId("CosmeticCorrection");
               if (have.indexOf(JOB.ccIcon) < 0) {
                  CC_RESULT = "CC_ICON_MISSING=" + JOB.ccIcon
                            + "  现有图标: " + (have.length ? have.join(" | ") : "(无)")
                            + "  —— 先跑 pi-do.js op=ccicon 再开 WBPP！本次未设 Template。";
                  Console.criticalln("*** " + CC_RESULT);
               } else {
                  var gc = this.groupsManager.groupsForMode(WBPPGroupingMode.PRE);
                  var nCC = 0;
                  for (var c = 0; c < gc.length; ++c)
                     if (gc[c].imageType == ImageType.LIGHT) { gc[c].setCcTemplate(JOB.ccIcon); ++nCC; }
                  CC_RESULT = "CC_TEMPLATE=" + JOB.ccIcon + " 已挂到 " + nCC
                            + " 个 LIGHT 分组（Automatic 自动关掉）";
                  Console.writeln("*** " + CC_RESULT);
               }
            }

            Console.writeln("*** 已注入 " + files.length + " 个文件（设置来自用户 loadSettings）");
         } catch (e) {
            Console.criticalln("注入失败: " + e.toString());
         }
      }
      return r;
   };

   log("CC_ICON_PLAN=" + (JOB.ccIcon ? JOB.ccIcon : "(不动)"));
   log("STATUS=OK");     // 对话框是模态的，之后会阻塞，所以先把日志落盘
   log("NOTE=即将打开 WBPP 对话框（模态）。关闭它之前 --execute 会排队。");

   // 走正常路径：读用户设置 → 显示对话框 → 不自动执行
   BPPmain(false /*fastMode*/, WBPP_ID, WBPP_TITLE, WBPP_SETTINGS_KEY_BASE, WBPP_VERSION);

   // 还原 monkey patch（同一实例里后续再开 WBPP 不受影响）
   StackEngine.prototype.importParameters = origImport;
}

main();
