/*
 * pi-do.js —— 固定入口：把已验证的常用操作参数化，**不用临时写脚本**
 *
 * 调用（PI 已在运行）：
 *   PixInsight.exe --execute=<本包scripts目录>/pi-do.js,op=<OP>,k=v,...
 *
 * ⛔ 命令行不能含任何空白（SKILL.md §0）—— op 名与 view id 都不许有空格。
 *    要传带空格的路径，改走 JOB 配置类脚本（如 wbpp-load-target.js）。
 *
 * 支持的 op（全部来自 docs 里已实测的做法）：
 *
 *   op=openmasters  target=<目标名>  [suffix=autocrop]  [chans=R|G|B]
 *       按约定路径打开 <PIAGENT_ROOT>/<目标名>/master/ 下的 masterLight，
 *       view id 取 <目标名各非字母数字换成_>_<通道>，例：sh2-54 -> sh2_54_R
 *       打开后自动屏幕拉伸 + 报判据 + 出代理图
 *
 *   op=status
 *       列出工作区所有图 + 每张的判据（median/MAD/极值/三通道离散/截断）+ 屏幕拉伸 + 代理图
 *
 *   op=preview  view=<id>  [zoom=-6]
 *       只出某张图的代理图
 *
 *   op=bxtcal   views=<id1>|<id2>|...
 *       BXT 校准模式（correct_only=true，不锐化）。SKILL.md §5
 *       ⚠️ 不幂等，跑过的图 max 已是 1.000000，脚本会跳过
 *
 *   op=rgb      r=<id> g=<id> b=<id> out=<id> [cal=spcc|auto|none] [bn=1]
 *       合成 RGB（几何必须对，见 SKILL.md §5）→ 可选 BN → 可选色彩定标
 *       cal=spcc 用 Optolong BGR + IMX571 曲线（SKILL.md §5 ②）
 *
 *   op=undo     view=<id>
 *       撤销该图上一步（脚本执行的 process 进 PI 正常历史）
 *
 *   op=close    views=<id1>|<id2>|...     关掉指定图
 *   op=closeall keep=<id1>|<id2>          关掉除 keep 之外的所有图
 *
 *   op=keys     [views=<id>|<id>]  [all=1]
 *       读 FITS 头（FILTER/OBJECT/曝光…）+ filePath + 有没有解析板。
 *       ⛔ 判通道归属**只认 FILTER**，不要靠窗口顺序猜（实测踩过：手动开进来的
 *          integration_autocrop/1/2 顺序是 B/G/R，按"第 1 张是 R"会把红蓝接反）。
 *
 *   op=ccicon   [name=Process01] [hot=3] [cold=3] [amount=1] [md=<masterDark路径>]
 *       把 Hot+Cold 都勾上的参数写进**已存在**的 CosmeticCorrection 图标，并读回校验。
 *       ⬛ PJSR **建不了**图标，得先手建一次（CC 对话框左下角三角拖到工作区）。
 *       ⬛ 必须在 WBPP 打开**之前**跑 —— WBPP 的 Automatic 只杀热像素，
 *          且对话框开着时改图标不会进下拉框。
 *
 *   op=invert   views=<id>|<id>
 *       反相。⚠️ 这是**检查动作**（看背景平整度/查梯度），看完要再 invert 回来，
 *       别把反相态当成品。查梯度更好的办法是 Toolbox > BGVisualizer 脚本。
 *
 *   【通用】所有走 forViews 的 op（curves/mt/scnr/nxt/usm/lhe/hdrmt/wavelet/…）都支持：
 *       mask=<蒙版图 id>  [maskinv=1]
 *       —— 挂到目标窗口的 w.mask 上执行，跑完**自动摘下来**。
 *       典型用法：op=starmask,views=<图> 生成 star_mask，
 *                 再 op=curves,views=<图>,preset=satlow,mask=star_mask 只提星点颜色。
 */

/* ============================================================
 * ⛔ 装到新机器后，**先改下面这三行 #include 的路径**（改成本包 scripts 目录）。
 *    #include 是预处理指令，不能用变量，只能手改。其余配置在 config.jsh。
 * ============================================================ */
#include "C:/PIAgent/scripts/config.jsh"
#include "C:/PIAgent/scripts/pi-lib.js"
#include "C:/PIAgent/scripts/spcc-optolong-imx571.jsh"

var TMP = PIAGENT_TMP;                  // 来自 config.jsh

// ---------------------------------------------------------------- 参数
function args() {
   var a = {};
   if (typeof jsArguments == "undefined") return a;
   for (var i = 0; i < jsArguments.length; ++i) {
      var p = jsArguments[i].split("=");
      if (p.length >= 2) a[p[0]] = p.slice(1).join("=");
      else if (p.length == 1 && p[0].length) a[p[0]] = true;
   }
   return a;
}
function list(s) {
   if (!s || s === true) return [];
   return String(s).split("|").filter(function (x) { return x.length > 0; });
}

// view id 只能用字母/数字/下划线，目标名里的连字符要换掉
function idPrefix(target) {
   return String(target).replace(/[^A-Za-z0-9_]/g, "_");
}

var ROOT = PIAGENT_ROOT;                // 来自 config.jsh
// 列目标目录时要跳过的子目录名
var PIAGENT_SKIPDIR = (typeof PIAGENT_SKIP != "undefined") ? PIAGENT_SKIP : "__none__";
var DUMP = false;      // 传 dump=1 时才把 process 全部字段打进日志

// op=keys 要显示的 FITS 关键字白名单（加 all=1 可全列）
var KEYS_WANTED = ["FILTER", "OBJECT", "IMAGETYP", "EXPTIME", "EXPOSURE", "LIVETIME",
                   "STACKCNT", "INSTRUME", "TELESCOP", "XBINNING", "DATE-OBS"];
var RAW  = false;      // 传 raw=1：预览不再二次拉伸（非线性图必须用）

// 归一化：小写 + 去掉所有非字母数字。"sh2-54" "sh2 54" "SH2_54" "sh254" 全部 -> "sh254"
function normName(s) {
   return String(s).toLowerCase().replace(/[^a-z0-9]/g, "");
}

// 列 ROOT 下的目标目录。⚠️ searchDirectory 只返回**文件**，列目录必须用 FileFind
function listTargets() {
   var out = [];
   var ff = new FileFind;
   if (ff.begin(ROOT + "/*")) {
      do {
         if (ff.isDirectory && ff.name != "." && ff.name != ".." && ff.name != PIAGENT_SKIPDIR)
            out.push(ff.name);
      } while (ff.next());
      ff.end();
   }
   return out;
}

/*
 * 模糊解析目标名 —— 语音输入常把 "sh2-54" 说成 "sh254"/"sh2 54"，大小写也不一定对。
 * 先试精确，再按归一化匹配；歧义或找不到都把候选列进日志，便于立刻改对。
 */
function resolveTarget(name) {
   if (!name) throw new Error("no_target");
   if (File.directoryExists(ROOT + "/" + name)) return name;

   var want = normName(name);
   var all = listTargets(), hit = [];
   for (var i = 0; i < all.length; ++i)
      if (normName(all[i]) == want) hit.push(all[i]);

   if (hit.length == 1) {
      piLog("TARGET_FUZZY_MATCHED=" + name + " -> " + hit[0]);
      return hit[0];
   }
   if (hit.length > 1) {
      piLog("TARGET_AMBIGUOUS=" + hit.join(" | "));
      throw new Error("target_ambiguous:" + name);
   }
   // 再宽一档：包含匹配，便于漏字时也能命中
   for (var j = 0; j < all.length; ++j) {
      var n = normName(all[j]);
      if (n.indexOf(want) >= 0 || want.indexOf(n) >= 0) hit.push(all[j]);
   }
   if (hit.length == 1) {
      piLog("TARGET_LOOSE_MATCHED=" + name + " -> " + hit[0]);
      return hit[0];
   }
   piLog("AVAILABLE_TARGETS=" + all.join(" | "));
   if (hit.length > 1) { piLog("LOOSE_CANDIDATES=" + hit.join(" | ")); throw new Error("target_ambiguous:" + name); }
   throw new Error("target_not_found:" + name);
}

// ---------------------------------------------------------------- ops
function opOpenMasters(A) {
   var target = resolveTarget(A.target);          // 模糊名也能命中
   var dir = ROOT + "/" + target + "/master";
   if (!File.directoryExists(dir)) throw new Error("master_dir_missing:" + dir);
   var suffix = (A.suffix === undefined) ? "autocrop" : String(A.suffix);
   var chans = list(A.chans);
   if (chans.length < 1) chans = ["R", "G", "B"];
   var pre = idPrefix(target);

   for (var i = 0; i < chans.length; ++i) {
      var c = chans[i];
      var pat = dir + "/masterLight_*FILTER-" + c + "_mono"
              + (suffix.length ? "_" + suffix : "") + ".xisf";
      var hits = searchDirectory(pat, false);
      if (hits.length < 1) { piLog("NOT_FOUND[" + c + "]=" + pat); continue; }
      if (hits.length > 1) piLog("MULTI_MATCH[" + c + "]=" + hits.length + " 取第一个");

      var id = pre + "_" + c;
      piClose(id);                                  // 同名先清，便于重跑
      var w = piOpen(hits[0], id);
      piStats(w.mainView, id);
      piClipping(w.mainView);
      piScreenStretch(w.mainView);
      piPreview(w.mainView, TMP + "pd_" + id + ".jpg", -6);
   }
   piList();
   piLog("ID_PREFIX=" + pre);
}

/*
 * 打开任意文件。op=open path=<无空格路径> [id=<新view id>] [keepExtras=0]
 * ⛔ 路径不能含空白（PI 命令行限制）；含空格的路径请走 JOB 配置类脚本。
 */
function opOpen(A) {
   if (!A.path) throw new Error("no_path");
   var id = A.id || null;
   if (id) piClose(id);
   var w = piOpen(A.path, id, A.keepExtras !== undefined && A.keepExtras != "0");
   piStats(w.mainView, w.mainView.id);
   piList();
}

function opStatus() {
   var w = piList();
   for (var i = 0; i < w.length; ++i) {
      var v = w[i].mainView;
      piStats(v, v.id);
      piClipping(v);
      piScreenStretch(v);
      piPreview(v, TMP + "pd_" + v.id + ".jpg", -6);
   }
   piLog("PREVIEW_PREFIX=" + TMP + "pd_");
}

function opPreview(A) {
   var w = piFind(A.view);
   if (w == null) throw new Error("view_not_found:" + A.view);
   piStats(w.mainView, A.view);
   piClipping(w.mainView);
   piScreenStretch(w.mainView);
   piPreview(w.mainView, TMP + "pd_" + A.view + ".jpg", parseInt(A.zoom || "-6", 10),
             A.raw !== undefined && A.raw != "0");
}

/*
 * 1:1 局部裁切 —— 判断噪声/锐度/星点必须用这个，降采样图看不出来
 *   op=crop view=<id> [size=800] [cx=0.5] [cy=0.5]
 * cx/cy 是相对坐标 0~1。可多点对比：cx=0.25 看边角，cx=0.5 看中心。
 */
function opCrop(A) {
   var ids = list(A.views); if (ids.length < 1 && A.view) ids = [A.view];
   if (ids.length < 1) throw new Error("no_views");
   var size = int_(A.size, 800);
   var cx = num(A.cx, 0.5), cy = num(A.cy, 0.5);
   for (var i = 0; i < ids.length; ++i) {
      var w = piFind(ids[i]);
      if (w == null) { piLog("SKIP_MISSING=" + ids[i]); continue; }
      var tag = ids[i] + "_c" + Math.round(cx * 100) + "_" + Math.round(cy * 100);
      piCrop1to1(w.mainView, TMP + "cr_" + tag + ".jpg", size, cx, cy,
                 A.raw !== undefined && A.raw != "0");
   }
}

function opBxtCal(A) {
   var ids = list(A.views);
   if (ids.length < 1) throw new Error("no_views");
   for (var i = 0; i < ids.length; ++i) {
      var w = piFind(ids[i]);
      if (w == null) { piLog("SKIP_MISSING=" + ids[i]); continue; }
      var v = w.mainView, R = new Rect;
      // 幂等保护：BXT 校准会把 max 推到 1.0，跑过就别再跑
      if (v.image.maximum(R, 0, 0) >= 1.0) {
         piLog("SKIP_ALREADY_BXT=" + ids[i] + " (max=1.000000)");
         continue;
      }
      piStats(v, ids[i] + "_before");
      var P = new BlurXTerminator;
      P.ai_file = "BlurXTerminator.4.pb";
      P.correct_only = true;
      P.correct_first = false;
      P.nonstellar_then_stellar = false;
      P.lum_only = false;
      P.sharpen_stars = 0.00;
      P.adjust_halos = 0.00;
      P.nonstellar_psf_diameter = 0.00;
      P.auto_nonstellar_psf = true;
      P.sharpen_nonstellar = 0.00;
      piLog("STEP_BXT_" + ids[i] + "_BEGIN");
      if (!P.executeOn(v)) throw new Error("bxt_failed:" + ids[i]);
      piLog("STEP_BXT_" + ids[i] + "=OK");
      piStats(v, ids[i] + "_after");
      piClipping(v);
      piScreenStretch(v);
      piPreview(v, TMP + "pd_" + ids[i] + ".jpg", -6);
   }
}

/*
 * BXT 完整模式（校准 + 锐化）。与 op=bxtcal（纯校准）分开，因为这个会真的改星点形态。
 *   op=bxt views=… [ns=0.80] [stars=0.25] [halo=0.00] [psf=0] [lum=0] [order=ns_then_stars]
 * ns=sharpen_nonstellar（用户常用 0.8）  stars=sharpen_stars  halo=adjust_halos
 * psf>0 时用手动 PSF 直径，否则 auto。
 * ⚠️ 只在线性阶段做。不幂等 —— 重复跑会过度锐化。
 */
function opBXT(A) {
   forViews(A, "BXT", function (id, v) {
      var P = new BlurXTerminator;
      P.ai_file = "BlurXTerminator.4.pb";
      P.correct_only = false;
      P.correct_first = (A.correctFirst !== undefined) ? (A.correctFirst != "0") : false;
      P.nonstellar_then_stellar = (A.order == "ns_then_stars");
      P.lum_only = (A.lum !== undefined) ? (A.lum != "0") : false;
      P.sharpen_stars      = num(A.stars, 0.25);
      P.adjust_halos       = num(A.halo, 0.00);
      var psf = num(A.psf, 0);
      P.nonstellar_psf_diameter = psf;
      P.auto_nonstellar_psf     = (psf <= 0);
      P.sharpen_nonstellar = num(A.ns, 0.80);
      piLog("BXT_PARAMS " + id + ": ns=" + P.sharpen_nonstellar + " stars=" + P.sharpen_stars
            + " halo=" + P.adjust_halos + " autoPSF=" + P.auto_nonstellar_psf);
      return P;
   }, { linearOnly: true });
}

function opRGB(A) {
   var rw = piFind(A.r), gw = piFind(A.g), bw = piFind(A.b);
   if (rw == null || gw == null || bw == null)
      throw new Error("missing_channel r=" + A.r + " g=" + A.g + " b=" + A.b);
   var W = rw.mainView.image.width, H = rw.mainView.image.height;

   piClose(A.out);                                  // 同名先清掉，便于重跑

   var C = new ChannelCombination;
   C.colorSpace = ChannelCombination.prototype.RGB;
   C.channels = [[true, A.r], [true, A.g], [true, A.b]];
   C.inheritAstrometricSolution = true;
   // ⚠️ 几何/通道数必须对：ChannelCombination 不会 resize 目标窗口（SKILL.md §5 ①）
   var w = new ImageWindow(W, H, 3, 32, true, true, A.out);
   C.executeOn(w.mainView);
   w.show();
   piLog("COMBINED=" + A.out + " " + W + "x" + H + " hasSolution=" + w.hasAstrometricSolution);

   if (A.bn != "0") {
      (new BackgroundNeutralization).executeOn(w.mainView);
      piLog("STEP_BN=OK");
   }

   var cal = A.cal || "none";
   if (cal == "spcc") {
      var P = new SpectrophotometricColorCalibration;
      spccApplyOptolongIMX571(P);      // ⚠️ 只设 Name 无效，必须塞曲线（SKILL.md §5 ②）
      P.generateGraphs = false;
      P.generateStarMaps = false;
      P.neutralizeBackground = true;
      piLog("STEP_SPCC_BEGIN");
      if (!P.executeOn(w.mainView)) throw new Error("spcc_failed");
      piLog("STEP_SPCC=OK");
   } else if (cal == "auto") {
      var CC = new ColorCalibration;
      CC.structureDetection = true;
      piLog("STEP_AUTOCOLOR_BEGIN");
      if (!CC.executeOn(w.mainView)) throw new Error("autocolor_failed");
      piLog("STEP_AUTOCOLOR=OK");
   }

   piStats(w.mainView, A.out);
   piClipping(w.mainView);
   piScreenStretch(w.mainView);
   piPreview(w.mainView, TMP + "pd_" + A.out + ".jpg", -6);
}

// 批量对多个 view 跑同一个 process 的通用壳子
// mk(id) 返回配好参数的 process 实例；返回 null 表示跳过该 view
function forViews(A, tag, mk, opts) {
   opts = opts || {};
   var ids = list(A.views);
   if (ids.length < 1 && A.view) ids = [A.view];
   if (ids.length < 1) throw new Error("no_views");
   for (var i = 0; i < ids.length; ++i) {
      var w = piFind(ids[i]);
      if (w == null) { piLog("SKIP_MISSING=" + ids[i]); continue; }
      var v = w.mainView;

      // 线性阶段专用操作的软护栏：median 明显偏高说明可能已经拉伸过了
      if (opts.linearOnly) {
         var med = v.image.median(new Rect, 0, 0);
         if (med > 0.1)
            piLog("⚠️ WARN_LOOKS_STRETCHED=" + ids[i] + " median=" + med.toFixed(4)
                  + " —— " + tag + " 只应在线性阶段做");
      }

      var P = mk(ids[i], v);
      if (P == null) continue;

      /*
       * 通用蒙版支持：mask=<蒙版图id> [maskinv=1]
       * PJSR 里"带蒙版执行"就是把蒙版挂到**目标窗口**上（w.mask / maskEnabled），
       * 然后正常 executeOn —— process 自己不带 mask 字段。
       * 跑完必须把蒙版摘下来，否则下一步会莫名其妙地继续受限（踩过类似的坑）。
       */
      var maskW = null, savedMask = null, savedEn = false, savedInv = false;
      if (A.mask) {
         maskW = piFind(A.mask);
         if (maskW == null) throw new Error("mask_not_found:" + A.mask);
         savedMask = w.mask; savedEn = w.maskEnabled; savedInv = w.maskInverted;
         w.mask = maskW;
         w.maskInverted = (A.maskinv !== undefined && A.maskinv != "0");
         w.maskEnabled = true;
         piLog("MASK_ON=" + A.mask + " inverted=" + w.maskInverted + " -> " + ids[i]);
      }

      // 默认不 dump 全部字段（太长）；默认值已在 reference/07-Process参数速查.md，需要时传 dump=1
      if (DUMP) piDump(tag + "_" + ids[i], P);
      piLog("STEP_" + tag + "_" + ids[i] + "_BEGIN");
      var ok = P.executeOn(v);
      if (maskW != null) {                       // 无论成败都要把蒙版摘下来
         w.maskEnabled = savedEn;
         w.maskInverted = savedInv;
         w.mask = savedMask;
         piLog("MASK_OFF=" + ids[i]);
      }
      if (!ok) throw new Error(tag + "_failed:" + ids[i]);
      piLog("STEP_" + tag + "_" + ids[i] + "=OK");

      piStats(v, ids[i] + "_after_" + tag);
      piClipping(v);
      /*
       * STF 只是给**线性数据**用的观看手段（线性图不套 STF 是全黑）。
       * 一旦拉伸烘焙进像素，图自己就可见了，再套 STF 就是**二次拉伸** ——
       * 用户在 PI 里会看到比真实更亮的图。所以：进入非线性立刻复位成 identity。
       * 判据用 median：线性 master 的 median 在 1e-3 量级，拉伸后在 1e-1 量级。
       */
      var medNow = v.image.median(new Rect, 0, 0);
      if (medNow > 0.02) { piScreenReset(v); piLog("STF_IDENTITY=" + ids[i] + " (median=" + medNow.toFixed(4) + " 已非线性)"); }
      else               { piScreenStretch(v); }
      piPreview(v, TMP + "pd_" + ids[i] + ".jpg", -6, RAW);
   }
   piList();
}

function num(x, dflt) { var f = parseFloat(x); return isNaN(f) ? dflt : f; }
function int_(x, dflt) { var f = parseInt(x, 10); return isNaN(f) ? dflt : f; }

// 去梯度（线性阶段）。reference/03-流程模板.md §B2
function opGC(A) {
   forViews(A, "GC", function () {
      var P = new GradientCorrection;
      P.scale      = num(A.scale, 5.00);
      P.smoothness = num(A.smoothness, 0.40);
      if (A.protection !== undefined) P.protection = (A.protection != "0");
      return P;
   }, { linearOnly: true });
}

// 通道间线性拟合到参考通道（线性阶段），常用于合成前对齐亮度尺度
function opLinearFit(A) {
   if (!A.ref) throw new Error("no_ref");
   if (piFind(A.ref) == null) throw new Error("ref_not_found:" + A.ref);
   forViews(A, "LinearFit", function (id) {
      if (id == A.ref) { piLog("SKIP_REF=" + id); return null; }
      var P = new LinearFit;
      P.referenceViewId = A.ref;
      P.rejectLow  = num(A.rejectLow, 0.000000);
      P.rejectHigh = num(A.rejectHigh, 0.920000);
      return P;
   }, { linearOnly: true });
}

// NoiseXTerminator。⚠️ PI 出厂 denoise=0.90 偏猛，这里默认降到 0.50，宁可欠降噪
function opNXT(A) {
   forViews(A, "NXT", function () {
      var P = new NoiseXTerminator;
      P.denoise = num(A.amount, 0.50);
      P.detail  = num(A.detail, 0.15);
      P.iterations = int_(A.iter, 2);
      if (A.colorsep !== undefined) P.enable_color_separation = (A.colorsep != "0");
      if (A.denoise_color !== undefined) P.denoise_color = num(A.denoise_color, 0.90);
      return P;
   });
}

// StarXTerminator：就地变成 starless；stars=1 时另出星点层
function opSXT(A) {
   var wantStars = (A.stars === undefined) ? true : (A.stars != "0");
   forViews(A, "SXT", function () {
      var P = new StarXTerminator;
      P.stars     = wantStars;
      P.unscreen  = (A.unscreen !== undefined) ? (A.unscreen != "0") : false;
      P.overlap   = num(A.overlap, 0.20);
      return P;
   });
   if (wantStars) piLog("NOTE=星点层已另开窗口，见上面 OPEN_COUNT 列表");
}

// 缩星：最小值滤镜（MT 的 Erosion 就是最小值）。3x3，强度 0.6~1.0
// ⚠️ 会改星形，优先用 op=dimstars 或 StarReduction 脚本
function opMT(A) {
   forViews(A, "MT", function () {
      var P = new MorphologicalTransformation;
      P.operator = MorphologicalTransformation.prototype.Erosion;
      P.structureSize = int_(A.size, 3);
      P.amount = num(A.amount, 0.70);
      P.numberOfIterations = int_(A.iter, 1);
      return P;
   });
}

// SCNR 去绿。慎用（会把真绿一起削掉）：默认 amount 降到 0.70 而不是 PI 默认的 1.00
function opSCNR(A) {
   forViews(A, "SCNR", function () {
      var P = new SCNR;
      P.amount = num(A.amount, 0.70);
      P.protectionMethod = SCNR.prototype.AverageNeutral;
      P.colorToRemove = SCNR.prototype.Green;
      P.preserveLightness = (A.preserveLightness !== undefined)
                          ? (A.preserveLightness != "0") : true;
      return P;
   });
}

/*
 * 明度配比改 1:1:1（必须在饱和度/色相/结构强化/LRGB 合成之前做）
 * RGBWorkingSpace.channels 是 [[Y,x,y],...]，Y 就是明度系数；只改 Y，保留色度坐标 x,y。
 * 应用后图像表观不变。
 */
function opRGBWS(A) {
   forViews(A, "RGBWS", function () {
      var P = new RGBWorkingSpace;
      var d = P.channels;                     // 取默认的 x,y 色度坐标
      var y = num(A.y, 1 / 3);
      P.channels = [[y, d[0][1], d[0][2]],
                    [y, d[1][1], d[1][2]],
                    [y, d[2][1], d[2][2]]];
      P.applyGlobalRGBWS = false;
      return P;
   });
}

/*
 * 非线性拉伸：把 autostretch 烘焙进像素（HT）。拉完确认 clipping 仍为 0
 * **彩色图默认逐通道**（perch=1）—— 统一黑场会让暗部偏色，见 piAutostretchPerChannel 注释。
 * 传 perch=0 强制用全图统一参数（单色图或刻意保留通道差异时）。
 */
function opStretch(A) {
   var perch = (A.perch === undefined) ? true : (A.perch != "0");
   forViews(A, "HT", function (id, v) {
      var img = v.image;
      var P = new HistogramTransformation;
      if (perch && img.numberOfChannels >= 3) {
         var S = piAutostretchPerChannel(img);
         piLog("AUTOSTRETCH_PERCH_" + id
               + " R(c0=" + S[0].c0.toFixed(6) + ",m=" + S[0].m.toFixed(6) + ")"
               + " G(c0=" + S[1].c0.toFixed(6) + ",m=" + S[1].m.toFixed(6) + ")"
               + " B(c0=" + S[2].c0.toFixed(6) + ",m=" + S[2].m.toFixed(6) + ")");
         P.H = [[S[0].c0, S[0].m, 1, 0, 1],
                [S[1].c0, S[1].m, 1, 0, 1],
                [S[2].c0, S[2].m, 1, 0, 1],
                [0, 0.5, 1, 0, 1],
                [0, 0.5, 1, 0, 1]];
      } else {
         var S1 = piAutostretch(img);
         piLog("AUTOSTRETCH_" + id + " c0=" + S1.c0.toFixed(6) + " m=" + S1.m.toFixed(6));
         P.H = [[0, 0.5, 1, 0, 1],
                [0, 0.5, 1, 0, 1],
                [0, 0.5, 1, 0, 1],
                [S1.c0, S1.m, 1, 0, 1],
                [0, 0.5, 1, 0, 1]];
      }
      return P;
   });
}

/*
 * ============ 通用调用器：任何 process 都能跑，不用先给它写专用 op ============
 *
 *   op=run       proc=<ProcessName> views=<id|id> [set=k:v|k:v|...]   -> executeOn(view)
 *   op=runglobal proc=<ProcessName>               [set=k:v|k:v|...]   -> executeGlobal()
 *
 * set 的值自动判类型：true/false -> 布尔，纯数字 -> 数值，Cls.Enum -> 枚举，其余当字符串。
 * 枚举写法：set=operator:Cls.Erosion  或  set=operator:Erosion（自动补 prototype）
 * ⛔ 值里不能有空白；`$` 会被 PI 吃掉（用 @ 代替，见 opPixelMath 注释）。
 *
 * 用途：先用 run 把某个 process 跑通、记下命令，高频的再固化成专用 op。
 */
function coerce(procName, key, raw) {
   var s = String(raw).replace(/@/g, "$");
   if (s == "true")  return true;
   if (s == "false") return false;
   if (/^-?\d+$/.test(s))        return parseInt(s, 10);
   if (/^-?\d*\.\d+$/.test(s))   return parseFloat(s);
   // 枚举：Cls.Name 或 裸 Name
   var m = s.match(/^([A-Za-z_]\w*)\.([A-Za-z_]\w*)$/);
   if (m) {
      try { var v = eval(m[1] + ".prototype." + m[2]); if (v !== undefined) return v; } catch (e) {}
   }
   if (/^[A-Z]\w*$/.test(s)) {
      try { var v2 = eval(procName + ".prototype." + s); if (v2 !== undefined) return v2; } catch (e) {}
   }
   return s;
}

function applySet(P, procName, setStr) {
   var applied = [];
   var items = list(setStr);
   for (var i = 0; i < items.length; ++i) {
      var idx = items[i].indexOf(":");
      if (idx < 0) { piLog("BAD_SET_ITEM=" + items[i] + "（要写成 k:v）"); continue; }
      var k = items[i].substring(0, idx), raw = items[i].substring(idx + 1);
      if (P[k] === undefined) { piLog("⚠️ NO_SUCH_FIELD=" + procName + "." + k + "（查 reference/07）"); continue; }
      var v = coerce(procName, k, raw);
      try { P[k] = v; applied.push(k + "=" + v); }
      catch (e) { piLog("SET_FAILED=" + k + " : " + e.toString()); }
   }
   if (applied.length) piLog("SET_APPLIED=" + applied.join(" "));
   return P;
}

function opRun(A) {
   if (!A.proc) throw new Error("no_proc");
   forViews(A, A.proc, function () {
      var P;
      try { P = eval("new " + A.proc); }
      catch (e) { throw new Error("不是本机可用的 Process: " + A.proc); }
      return applySet(P, A.proc, A.set);
   });
}

function opRunGlobal(A) {
   if (!A.proc) throw new Error("no_proc");
   var P;
   try { P = eval("new " + A.proc); }
   catch (e) { throw new Error("不是本机可用的 Process: " + A.proc); }
   applySet(P, A.proc, A.set);
   if (DUMP) piDump(A.proc, P);
   piLog("STEP_" + A.proc + "_GLOBAL_BEGIN");
   var ok = P.executeGlobal();
   piLog("STEP_" + A.proc + "_GLOBAL=" + (ok ? "OK" : "FAIL"));
   if (!ok) throw new Error(A.proc + "_global_failed");
   piList();
}

// ---- 小波 / 锐化 / 动态压缩 / 蒙版 ----

/*
 * 小波变换：**按用途取不同初值**（降噪与锐化要的图层、参数完全不同）
 *
 *   purpose=denoise  只对**第一图层**（最高频）降噪
 *                    Threshold 2~3（默认 3）、Amount 0.5~0.8（默认 0.65）、Iterations 3
 *                    Scaling Function = Linear Interpolation(3)
 *   purpose=sharpen  **第一图层不动**（除非做过反卷积），从第二层起 Bias +0.05~0.2
 *                    默认 L2=+0.15 L3=+0.10 L4=+0.05，Deringing 必开（防亮星黑圈）
 *
 *   target=lum   只作用明度（结构强化只对明度做，避免出色斑）—— sharpen 默认
 *   target=rgb   RGB/K 三通道同参 —— 降噪默认
 *
 *   impl=mlt(默认) | atwt(遗留) | mmt(中值，抗孔洞)
 */
function opWavelet(A) {
   var purpose = (A.purpose || "denoise").toLowerCase();
   var impl = (A.impl || "mlt").toLowerCase();
   var nlayers = int_(A.layers, 4);

   forViews(A, "WV_" + purpose, function () {
      var P;
      if (impl == "atwt")      P = new ATrousWaveletTransform;
      else if (impl == "mmt")  P = new MultiscaleMedianTransform;
      else                     P = new MultiscaleLinearTransform;

      // layers 每行: [enabled, biasEnabled, bias, nrEnabled, nrThreshold, nrAmount, nrIterations]
      var rows = [];
      if (purpose == "sharpen") {
         var b = [0.00, num(A.b2, 0.15), num(A.b3, 0.10), num(A.b4, 0.05), num(A.b5, 0.00)];
         for (var i = 0; i < nlayers; ++i)
            rows.push([true, true, b[i] !== undefined ? b[i] : 0.00, false, 3.000, 1.00, 1]);
         rows.push([true, true, 0.000, false, 3.000, 1.00, 1]);   // R 残差层
         // 强化高频必开 deringing。⚠️ MMT **没有** deringing 字段（实测），要判断
         if (P.deringing !== undefined) {
            P.deringing = true;
            P.deringingDark = num(A.deringingDark, 0.1000);
         } else {
            piLog("NOTE=" + impl + " 无 deringing 字段，已跳过（亮星黑圈风险自行看图确认）");
         }
         P.toLuminance = ((A.target || "lum").toLowerCase() != "rgb");
      } else {
         var th = num(A.threshold, 3.000);
         var am = num(A.amount, 0.65);
         var it = int_(A.iter, 3);
         /*
          * 默认只给**第一图层**（最高频）降噪。
          * nrlayers= 可指定给哪几层降噪（1 起算）：
          *   nrlayers=1      默认，只降最高频噪声
          *   nrlayers=2|3    **中频降噪** —— 治"中频颗粒/斑驳感"，
          *                   常用于 LHE / 结构强化之后中频被放大的情况
          * 注意：把噪声频率压低会显得"油腻"，中频降噪要克制。
          */
         var want = {};
         var nl = list(A.nrlayers);
         if (nl.length < 1) want[1] = true;
         else for (var q = 0; q < nl.length; ++q) want[parseInt(nl[q], 10)] = true;
         piLog("WV_NR_LAYERS=" + Object.keys(want).join(",") + " threshold=" + th + " amount=" + am + " iter=" + it);
         for (var j = 1; j <= nlayers; ++j) {
            if (want[j]) rows.push([true, true, 0.000, true, th, am, it]);
            else         rows.push([true, true, 0.000, false, 3.000, 1.00, 1]);
         }
         rows.push([true, true, 0.000, false, 3.000, 1.00, 1]);   // R 残差层
         P.toLuminance = ((A.target || "rgb").toLowerCase() != "rgb");
      }
      P.layers = rows;
      if (A.ksigma !== undefined && A.ksigma != "0") {            // k-Sigma 强力降噪
         P.noiseThresholding = true;
         P.noiseThreshold = num(A.ksigmaThreshold, 3.00);
         P.noiseThresholdingAmount = num(A.ksigmaAmount, 1.00);
      }
      return P;
   });
}

/*
 * USM 锐化。可用范围：StdDev(=sigma) 0.8~1.5、Amount 0.4~0.6
 * PI 出厂 sigma=2.00/amount=0.80 都偏猛，这里取 1.2 / 0.50
 * useLuminance 保持 true（只对明度做）；deringing 默认开
 */
function opUSM(A) {
   forViews(A, "USM", function () {
      var P = new UnsharpMask;
      P.sigma  = num(A.sigma, 1.20);
      P.amount = num(A.amount, 0.50);
      P.useLuminance = (A.lum !== undefined) ? (A.lum != "0") : true;
      P.deringing = (A.deringing !== undefined) ? (A.deringing != "0") : true;
      P.deringingDark = num(A.deringingDark, 0.1000);
      return P;
   });
}

// 高斯卷积（模糊）。做蒙版柔化用 —— 蒙版要模糊才有柔和过渡
function opConvolution(A) {
   forViews(A, "Conv", function () {
      var P = new Convolution;
      P.mode = Convolution.prototype.Parametric;
      P.sigma = num(A.sigma, 2.00);
      P.shape = num(A.shape, 2.00);
      return P;
   });
}

/*
 * HDR 压缩。图层数 3~7 决定结果，PI 默认 6
 * ⚠️ 压完用 op=preview 确认：核心仍应**明显**比周围亮，别压出亮度反转。
 * 脚本会报压缩前后的 max/median，你自己看图确认。
 */
function opHDRMT(A) {
   forViews(A, "HDRMT", function () {
      var P = new HDRMultiscaleTransform;
      P.numberOfLayers = int_(A.layers, 6);
      P.numberOfIterations = int_(A.iter, 1);
      P.toLightness = (A.toLightness !== undefined) ? (A.toLightness != "0") : true;
      P.preserveHue = (A.preserveHue !== undefined) ? (A.preserveHue != "0") : false;
      P.deringing = (A.deringing !== undefined) ? (A.deringing != "0") : true;
      P.overdrive = num(A.overdrive, 0.000);
      return P;
   });
}

/*
 * 局部直方图均衡。Contrast Limit **1.5~3.0**，多数情况 1.5 合适；
 * Kernel Radius **25~75** 提升小尺度反差（PI 默认 64）
 */
function opLHE(A) {
   forViews(A, "LHE", function () {
      var P = new LocalHistogramEqualization;
      P.radius = int_(A.radius, 64);
      P.slopeLimit = num(A.limit, 1.5);
      P.amount = num(A.amount, 1.000);
      return P;
   });
}

/*
 * 曲线。preset 决定形状（形状有依据，**力度是口味，用参数给**）
 *   preset=contrast3  三点曲线：压暗部 / 提中间调云气 / 维持亮部（K 通道）
 *   preset=sat        饱和度：S 通道，低饱和大力提、高饱和维持
 *   preset=none       只按 x/y 传点
 */
function opCurves(A) {
   var preset = (A.preset || "contrast3").toLowerCase();
   var s = num(A.strength, 0.10);        // 力度：曲线偏离对角线的幅度
   forViews(A, "CT_" + preset, function () {
      var P = new CurvesTransformation;
      if (preset == "sat") {
         // S 通道：低饱和抬起、高饱和基本不动（防过饱和/断层）
         P.S = [[0.00000, 0.00000],
                [0.20000, Math.min(0.95, 0.20 + s * 1.5)],
                [0.55000, Math.min(0.98, 0.55 + s * 0.8)],
                [1.00000, 1.00000]];
         P.St = CurvesTransformation.prototype.AkimaSubsplines;
      } else if (preset == "contrast3") {
         // K 通道三点：左压暗部、中提云气、右维持亮部
         P.K = [[0.00000, 0.00000],
                [0.15000, Math.max(0.0, 0.15 - s * 0.6)],
                [0.45000, Math.min(1.0, 0.45 + s)],
                [0.85000, 0.85000],
                [1.00000, 1.00000]];
         P.Kt = CurvesTransformation.prototype.AkimaSubsplines;
      } else {
         if (!A.x || !A.y) throw new Error("preset=none 需要 x= 和 y=（用|分隔）");
         var xs = list(A.x), ys = list(A.y), pts = [];
         for (var i = 0; i < xs.length; ++i) pts.push([parseFloat(xs[i]), parseFloat(ys[i])]);
         P.K = pts;
         P.Kt = CurvesTransformation.prototype.AkimaSubsplines;
      }
      return P;
   });
}

/*
 * GHS —— 纯透传，力度由你给（你说过：你告诉我方法和力度，我只做自动化）
 *   D=stretchFactor  b=localIntensity  SP=symmetryPoint
 *   LP=shadowProtection  HP=highlightProtection  BP=blackPoint  WP=whitePoint
 *   type=ghs|ht|arcsinh|linear   channel=rgb|lum
 */
function opGHS(A) {
   forViews(A, "GHS", function () {
      var P = new GeneralizedHyperbolicStretch;
      var t = (A.type || "ghs").toLowerCase();
      if (t == "ht")           P.stretchType = GeneralizedHyperbolicStretch.prototype.ST_MidtonesTransfer;
      else if (t == "arcsinh") P.stretchType = GeneralizedHyperbolicStretch.prototype.ST_Arcsinh;
      else if (t == "linear")  P.stretchType = GeneralizedHyperbolicStretch.prototype.ST_Linear;
      else                     P.stretchType = GeneralizedHyperbolicStretch.prototype.ST_GeneralisedHyperbolic;

      var ch = (A.channel || "rgb").toLowerCase();
      if (ch == "lum") P.stretchChannel = GeneralizedHyperbolicStretch.prototype.SC_Lightness;
      else             P.stretchChannel = GeneralizedHyperbolicStretch.prototype.SC_RGB;

      if (A.D  !== undefined) P.stretchFactor       = num(A.D, 0);
      if (A.b  !== undefined) P.localIntensity      = num(A.b, 0);
      if (A.SP !== undefined) P.symmetryPoint       = num(A.SP, 0);
      if (A.LP !== undefined) P.shadowProtection    = num(A.LP, 0);
      if (A.HP !== undefined) P.highlightProtection = num(A.HP, 1);
      if (A.BP !== undefined) P.blackPoint          = num(A.BP, 0);
      if (A.WP !== undefined) P.whitePoint          = num(A.WP, 1);
      if (A.inverse !== undefined) P.inverse = (A.inverse != "0");
      return P;
   });
}

/*
 * 星点蒙版。思路：只保留星点尺度、蒙版星点比实际大 2~3px、边缘要柔和
 * → largeScaleGrowth=2 / smallScaleGrowth=1 / smoothness=16（PI 默认已符合）
 * 输出一张新图 star_mask（PI 自己命名）
 */
function opStarMask(A) {
   forViews(A, "StarMask", function () {
      var P = new StarMask;
      P.waveletLayers   = int_(A.layers, 5);
      P.noiseThreshold  = num(A.noiseThreshold, 0.10000);
      P.smallScaleGrowth = int_(A.smallGrowth, 1);
      P.largeScaleGrowth = int_(A.largeGrowth, 2);
      P.smoothness      = int_(A.smoothness, 16);
      P.binarizeStructures = (A.binarize !== undefined) ? (A.binarize != "0") : false;
      P.invert          = (A.invert !== undefined) ? (A.invert != "0") : false;
      return P;
   });
   piLog("NOTE=StarMask 会另开一张蒙版图，见 OPEN_COUNT 列表");
}

// 二值化（做蒙版用）。星点蒙版流程里的二值化那一步
function opBinarize(A) {
   forViews(A, "Binarize", function () {
      var P = new Binarize;
      var t = num(A.threshold, 0.5);
      P.thresholdRK = t; P.thresholdG = t; P.thresholdB = t;
      P.isGlobal = (A.global !== undefined) ? (A.global != "0") : true;
      return P;
   });
}

// 区间选择（做高光/阴影蒙版）。蒙版要模糊 + 适度反差
function opRangeSel(A) {
   forViews(A, "RangeSel", function () {
      var P = new RangeSelection;
      P.lowRange   = num(A.low, 0.000000);
      P.highRange  = num(A.high, 1.000000);
      P.fuzziness  = num(A.fuzziness, 0.00);
      P.smoothness = num(A.smoothness, 0.00);
      P.toLightness = (A.toLightness !== undefined) ? (A.toLightness != "0") : true;
      P.invert     = (A.invert !== undefined) ? (A.invert != "0") : false;
      return P;
   });
   piLog("NOTE=RangeSelection 会另开一张蒙版图");
}

/*
 * PixelMath。两个命令行限制（都实测踩过）：
 *   ① 不许空白 —— 表达式写成无空格形式
 *   ② ⛔ **PI 会对 `$NAME` 做变量替换**，`$T` 传进来会变成空字符串！
 *      所以**用 `@` 代替 `$`**：`expr=@T*0.9` → 脚本内还原成 `$T*0.9`
 *      （单引号/反引号在 PowerShell 侧转义都没用，是 PI 自己吃掉的）
 * 复杂表达式（要空格/要多行）请让我改脚本，不要走命令行。
 */
function opPixelMath(A) {
   if (!A.expr) throw new Error("no_expr");
   var expr = String(A.expr).replace(/@/g, "$");
   piLog("PM_EXPR=" + expr + (expr.indexOf("$") < 0 ? "   ⚠️ 没有 $ 引用，确认是否漏了 @T" : ""));
   forViews(A, "PM", function () {
      var P = new PixelMath;
      P.expression = expr;
      P.useSingleExpression = true;
      P.createNewImage = (A.newimg !== undefined) ? (A.newimg != "0") : false;
      if (A.out) { P.newImageId = A.out; P.createNewImage = true; }
      P.rescale = (A.rescale !== undefined) ? (A.rescale != "0") : false;
      return P;
   });
}

// ---- 色彩校正 / 合成 ----

function opBN(A) {
   forViews(A, "BN", function () { return new BackgroundNeutralization; }, { linearOnly: true });
}

function opCC(A) {
   forViews(A, "CC", function () {
      var P = new ColorCalibration;
      P.structureDetection = (A.structureDetection !== undefined) ? (A.structureDetection != "0") : true;
      return P;
   }, { linearOnly: true });
}

// 光谱通量定标。滤镜曲线复用 Optolong+IMX571（同 SPCC，只给名字无效）
function opSPFC(A) {
   forViews(A, "SPFC", function () {
      var P = new SpectrophotometricFluxCalibration;
      P.redFilterName    = SPCC_RED_FILTER_NAME;
      P.redFilterTrCurve = SPCC_RED_FILTER_CURVE;
      P.greenFilterName    = SPCC_GREEN_FILTER_NAME;
      P.greenFilterTrCurve = SPCC_GREEN_FILTER_CURVE;
      P.blueFilterName    = SPCC_BLUE_FILTER_NAME;
      P.blueFilterTrCurve = SPCC_BLUE_FILTER_CURVE;
      P.deviceQECurveName = SPCC_QE_NAME;
      P.deviceQECurve     = SPCC_QE_CURVE;
      if (A.narrowband !== undefined) P.narrowbandMode = (A.narrowband != "0");
      return P;
   }, { linearOnly: true });
}

/*
 * 多尺度梯度校正。⚠️ 实测：**不给参考就直接失败**（executeOn 返回 false）——
 * MGC 必须有建模依据，二选一：
 *   ref=<已去梯度的参考图>   或   mars=1 + 本机装好 MARS 数据库
 * 只想常规去梯度请用 op=gc（GradientCorrection），别用 MGC。
 */
function opMGC(A) {
   if (!A.ref && A.mars === undefined)
      throw new Error("MGC 需要 ref=<参考图> 或 mars=1；常规去梯度请用 op=gc");
   forViews(A, "MGC", function () {
      var P = new MultiscaleGradientCorrection;
      if (A.mars !== undefined && A.mars != "0") P.useMARSDatabase = true;
      if (A.ref) P.referenceImageId = A.ref;
      P.gradientScale      = int_(A.gradientScale, 1024);
      P.structureSeparation = int_(A.structureSeparation, 3);
      P.modelSmoothness    = num(A.smoothness, 1.00);
      return P;
   }, { linearOnly: true });
}

/*
 * 通道拆分。mode=rgb 拆 R/G/B；mode=lab 只取 L（做明度线用）
 * 输出 id：<view>_R/_G/_B 或 <view>_L
 */
function opExtract(A) {
   var ids = list(A.views); if (ids.length < 1 && A.view) ids = [A.view];
   if (ids.length < 1) throw new Error("no_views");
   var mode = (A.mode || "rgb").toLowerCase();
   for (var i = 0; i < ids.length; ++i) {
      var w = piFind(ids[i]);
      if (w == null) { piLog("SKIP_MISSING=" + ids[i]); continue; }
      var P = new ChannelExtraction;
      P.inheritAstrometricSolution = true;
      if (mode == "lab") {
         P.colorSpace = ChannelExtraction.prototype.CIELab;
         P.channels = [[true, ids[i] + "_L"], [false, ""], [false, ""]];
      } else {
         P.colorSpace = ChannelExtraction.prototype.RGB;
         P.channels = [[true, ids[i] + "_R"], [true, ids[i] + "_G"], [true, ids[i] + "_B"]];
      }
      piLog("STEP_EXTRACT_" + ids[i] + "_BEGIN mode=" + mode);
      if (!P.executeOn(w.mainView)) throw new Error("extract_failed:" + ids[i]);
      piLog("STEP_EXTRACT_" + ids[i] + "=OK");
   }
   piList();
}

/*
 * LRGB 合成：**两边都必须已非线性拉伸**，且要先比直方图防"冲水"。
 * 目标是 RGB 图，L 从 lum= 指定。
 */
function opLRGB(A) {
   if (!A.rgb) throw new Error("no_rgb");
   if (!A.lum) throw new Error("no_lum");
   var wr = piFind(A.rgb), wl = piFind(A.lum);
   if (wr == null) throw new Error("rgb_not_found:" + A.rgb);
   if (wl == null) throw new Error("lum_not_found:" + A.lum);

   // 冲水风险判据：比 L 与 RGB 的 median（峰位与展宽应当接近）
   var R = new Rect;
   var lm = wl.mainView.image.median(R, 0, 0);
   var rm = wr.mainView.image.median(R, 0, 0);
   piLog("冲水检查: L_median=" + lm.toFixed(6) + " RGB_median=" + rm.toFixed(6)
         + " 比值=" + (rm > 0 ? (lm / rm).toFixed(3) : "n/a"));
   if (rm > 0 && (lm / rm > 1.5 || lm / rm < 0.67))
      piLog("⚠️ WARN_冲水风险: L 与 RGB 亮度差异较大 —— L 明显更亮会把颜色冲淡");

   var P = new LRGBCombination;
   // channels = [L, R, G, B]，只启用 L
   P.channels = [[true, A.lum, 1.00000],
                 [false, "", 1.00000],
                 [false, "", 1.00000],
                 [false, "", 1.00000]];
   P.mL = num(A.mL, 0.500);
   P.mc = num(A.mc, 0.500);
   P.clipHighlights = true;
   P.noiseReduction = false;
   P.inheritAstrometricSolution = true;
   if (DUMP) piDump("LRGB", P);
   piLog("STEP_LRGB_BEGIN");
   if (!P.executeOn(wr.mainView)) throw new Error("lrgb_failed");
   piLog("STEP_LRGB=OK");
   piStats(wr.mainView, A.rgb + "_after_LRGB");
   piClipping(wr.mainView);
   piScreenStretch(wr.mainView);
   piPreview(wr.mainView, TMP + "pd_" + A.rgb + ".jpg", -6);
}

// DeepSNR（AI 降噪）。linear=1 用于线性图
function opDeepSNR(A) {
   forViews(A, "DeepSNR", function () {
      var P = new DeepSNR;
      P.linear = (A.linear !== undefined) ? (A.linear != "0") : true;
      P.amount = num(A.amount, 1);
      return P;
   });
}

/*
 * 存盘。op=save views=<id|id> [dir=<目录>] [fmt=xisf|tif|jpg] [suffix=] [overwrite=0]
 * 默认存到 <PIAGENT_ROOT>/<target>/out/，target 用 dir= 或从 view id 前缀猜。
 * ⛔ 默认**不覆盖**已存在文件（硬约束②：不覆盖原图）；要覆盖须显式 overwrite=1。
 */
function opSave(A) {
   var ids = list(A.views); if (ids.length < 1 && A.view) ids = [A.view];
   if (ids.length < 1) throw new Error("no_views");
   var fmt = (A.fmt || "xisf").toLowerCase();
   var dir = A.dir;
   if (!dir) throw new Error("需要 dir=<输出目录>");
   if (!File.directoryExists(dir)) {
      File.createDirectory(dir, true);
      piLog("CREATED_DIR=" + dir);
   }
   var ow = (A.overwrite !== undefined && A.overwrite != "0");
   for (var i = 0; i < ids.length; ++i) {
      var w = piFind(ids[i]);
      if (w == null) { piLog("SKIP_MISSING=" + ids[i]); continue; }
      var name = ids[i] + (A.suffix ? "_" + A.suffix : "") + "." + fmt;
      var path = dir + "/" + name;
      if (File.exists(path) && !ow) {
         piLog("⛔ SKIP_EXISTS=" + path + "（要覆盖请传 overwrite=1）");
         continue;
      }
      var ok = w.saveAs(path, false, false, false, false);
      piLog("SAVED=" + path + " ok=" + (ok ? "1" : "0"));
   }
}


/*
 * 屏幕拉伸 STF 的开关与读取。STF 只改**显示**不改像素，但它开着会让
 * 用户在 PI 里看到的图比真实更亮（相当于二次拉伸）——非线性成品必须关掉。
 *   op=stf views=<id|id> mode=off|auto|read
 */
function opSTF(A) {
   var ids = list(A.views); if (ids.length < 1 && A.view) ids = [A.view];
   if (ids.length < 1) { var w = ImageWindow.openWindows; ids = []; for (var k=0;k<w.length;++k) ids.push(w[k].mainView.id); }
   var mode = (A.mode || "read").toLowerCase();
   for (var i = 0; i < ids.length; ++i) {
      var w2 = piFind(ids[i]);
      if (w2 == null) { piLog("SKIP_MISSING=" + ids[i]); continue; }
      var v = w2.mainView;
      /*
       * ⚠️ 实测：View.stf 的字段序和 ScreenTransferFunction.STF **不一样**
       *    ScreenTransferFunction.STF 行 = [c0, c1, m,  r0, r1]
       *    View.stf                 行 = [m,  c0, c1, r0, r1]
       * 判据：piScreenReset 写入 [0,1,0.5,0,1] 后读回是 [0.5, 0, 1, ...] —— 首位是 m。
       * identity 的标志是 m=0.5 且 c0=0、c1=1。
       */
      var cur = "n/a", isIdentity = false;
      try {
         var st = v.stf[0];
         cur = "m=" + st[0].toFixed(4) + " c0=" + st[1].toFixed(4) + " c1=" + st[2].toFixed(4);
         isIdentity = (Math.abs(st[0]-0.5) < 1e-6 && Math.abs(st[1]) < 1e-6 && Math.abs(st[2]-1) < 1e-6);
         cur += isIdentity ? "  [identity 未拉伸]" : "  [有屏幕拉伸]";
      } catch (e) { cur = "读不到:" + e.toString().substring(0,40); }
      if (mode == "off")       { piScreenReset(v); piLog("STF_OFF=" + ids[i] + " 原值 " + cur); }
      else if (mode == "auto") { piScreenStretch(v); piLog("STF_AUTO=" + ids[i]); }
      else                     { piLog("STF_STATE=" + ids[i] + " " + cur); }
   }
}


/*
 * 星点压暗（替代缩星）—— 目的是压暗星点亮度、别让它抢戏，不是把星点变小。
 * MT Erosion 会改变星点**形态**：
 * 3x3 结构元把小星啃成带网格的方块，放大看非常明显（实测踩过）。
 * 压暗只改亮度、不动形状，没有形态学残留。
 *
 *   op=dimstars views=<星点层> [mode=log|pow] [k=8] [gamma=1.6] [scale=1.0]
 *
 *   mode=log  x' = scale * ln(1+k*x)/ln(1+k)        对数压缩：亮星降得比暗星多
 *   mode=pow  x' = scale * x^gamma                  幂律：gamma>1 整体压暗，暗星降更多
 *
 * 之后用 op=pm expr=~(~@T*~<星点层>) Screen 加回（~ 是 PixelMath 的取反）。
 */
function opDimStars(A) {
   var mode = (A.mode || "log").toLowerCase();
   var k = num(A.k, 8);
   var g = num(A.gamma, 1.6);
   var sc = num(A.scale, 1.0);
   var expr;
   if (mode == "pow") expr = sc + "*$T^" + g;
   else               expr = sc + "*ln(1+" + k + "*$T)/ln(1+" + k + ")";
   piLog("DIMSTARS_EXPR=" + expr);
   forViews(A, "DimStars", function () {
      var P = new PixelMath;
      P.expression = expr;
      P.useSingleExpression = true;
      P.createNewImage = false;
      P.rescale = false;
      return P;
   });
}

function opKeys(A) {
   var ws = [], ids = list(A.views);
   if (ids.length < 1 && A.view) ids = [A.view];
   if (ids.length) {
      for (var i = 0; i < ids.length; ++i) {
         var w = piFind(ids[i]);
         if (w == null) { piLog("SKIP_MISSING=" + ids[i]); continue; }
         ws.push(w);
      }
   } else ws = ImageWindow.openWindows;

   var wantAll = (A.all !== undefined && A.all != "0");
   for (var k = 0; k < ws.length; ++k) {
      var W = ws[k];
      piLog("KEYS[" + W.mainView.id + "] file=" + (W.filePath.length ? W.filePath : "(未存盘)")
            + " solution=" + W.hasAstrometricSolution);
      var kw = W.keywords, shown = 0;
      for (var j = 0; j < kw.length; ++j) {
         if (!wantAll && KEYS_WANTED.indexOf(kw[j].name.toUpperCase()) < 0) continue;
         piLog("  " + kw[j].name + " = " + kw[j].strippedValue);
         ++shown;
      }
      if (!shown) piLog("  (没有匹配的关键字，共 " + kw.length + " 条；加 all=1 全列)");
   }
}

function opCCIcon(A) {
   var have = ProcessInstance.iconsByProcessId("CosmeticCorrection");
   piLog("CC_ICONS_EXISTING=" + (have.length ? have.join(" | ") : "(无)"));

   // ⬛ PJSR **建不了**新图标（没有 createIcon/newIcon/createProcessIcon，
   //    已实测 2026-08-22）；writeIcon 只能写进**已存在**的图标，
   //    否则报 "no such icon"。图标必须用手建（CC 对话框左下角三角拖到工作区）。
   var name = A.name;
   if (!name) name = (have.length == 1) ? have[0] : "Process01";
   if (have.indexOf(name) < 0)
      throw new Error("icon_not_found:" + name
         + " —— PJSR 无法新建图标，请先在 PI 里手建："
         + "Process > CosmeticCorrection 打开 → 左下角三角拖到工作区空白处");

   var before = ProcessInstance.fromIcon(name);
   if (before != null)
      piLog("BEFORE[" + name + "] useAutoDetect=" + before.useAutoDetect
            + " hot=" + before.hotAutoCheck + "/" + before.hotAutoValue
            + " cold=" + before.coldAutoCheck + "/" + before.coldAutoValue
            + " useMasterDark=" + before.useMasterDark + " amount=" + before.amount);

   var P = new CosmeticCorrection;
   P.useMasterDark = (A.md !== undefined);
   if (A.md !== undefined) P.masterDarkPath = String(A.md);
   P.useAutoDetect = true;
   P.hotAutoCheck  = true;  P.hotAutoValue  = num(A.hot,  3);
   P.coldAutoCheck = true;  P.coldAutoValue = num(A.cold, 3);
   P.useDefectList = false;
   P.amount        = num(A.amount, 1);

   if (DUMP) piDump("CCICON", P);
   if (!P.writeIcon(name)) throw new Error("writeIcon_failed:" + name);

   // 读回来验证，不凭 writeIcon 的返回值信事
   var R = ProcessInstance.fromIcon(name);
   if (R == null) throw new Error("readback_failed:" + name);
   piLog("AFTER[" + name + "] useAutoDetect=" + R.useAutoDetect
         + " hot=" + R.hotAutoCheck + "/" + R.hotAutoValue
         + " cold=" + R.coldAutoCheck + "/" + R.coldAutoValue
         + " useMasterDark=" + R.useMasterDark + " amount=" + R.amount);
   if (!(R.useAutoDetect && R.hotAutoCheck && R.coldAutoCheck))
      throw new Error("verify_failed: Hot/Cold 没都勾上");

   piLog("CC_ICON_READY=" + name);
   piLog("NEXT=现在才能开 WBPP（wbpp-load-target.js，JOB.ccIcon = " + name + "）。"
         + "对话框开着时改图标不会进下拉框。");
}

function opInvert(A) {
   forViews(A, "Invert", function () { return new Invert; });
}

function opUndo(A) {
   if (!piUndo(A.view)) throw new Error("undo_failed:" + A.view);
   var w = piFind(A.view);
   if (w != null) {
      piScreenStretch(w.mainView);
      piPreview(w.mainView, TMP + "pd_" + A.view + ".jpg", -6);
   }
}

function opClose(A) {
   var ids = list(A.views);
   for (var i = 0; i < ids.length; ++i) piClose(ids[i]);
   piList();
}

function opCloseAll(A) {
   var keep = list(A.keep);
   var w = ImageWindow.openWindows;
   for (var i = w.length - 1; i >= 0; --i) {
      var id = w[i].mainView.id;
      if (keep.indexOf(id) < 0) { piLog("CLOSING=" + id); w[i].forceClose(); }
   }
   piList();
}

// ---------------------------------------------------------------- main
function main() {
   var A = args();
   // log= 可覆盖日志路径；默认 <TMP>/pi-do-result.txt
   // ⚠️ 调用方（Run-PIJob 的 -LogPath）必须和这里一致，否则会轮询一个永不出现的文件而"假超时"
   piLogPath(A.log ? A.log : (TMP + "pi-do-result.txt"));
   piBegin();
   try {
      var op = A.op || "status";
      DUMP = (A.dump !== undefined && A.dump != "0");
      RAW  = (A.raw  !== undefined && A.raw  != "0");
      piLog("OP=" + op);
      var keys = [];
      for (var k in A) if (k != "op") keys.push(k + "=" + A[k]);
      piLog("ARGS=" + keys.join(" "));

      if      (op == "openmasters") opOpenMasters(A);
      else if (op == "open")     opOpen(A);
      else if (op == "status")   opStatus();
      else if (op == "keys")     opKeys(A);
      else if (op == "ccicon")   opCCIcon(A);
      else if (op == "invert")   opInvert(A);
      else if (op == "preview")  opPreview(A);
      else if (op == "crop")     opCrop(A);
      else if (op == "bxtcal")   opBxtCal(A);
      else if (op == "rgb")      opRGB(A);
      else if (op == "bxt")      opBXT(A);
      else if (op == "gc")        opGC(A);
      else if (op == "linearfit") opLinearFit(A);
      else if (op == "nxt")      opNXT(A);
      else if (op == "sxt")      opSXT(A);
      else if (op == "mt")       opMT(A);
      else if (op == "scnr")     opSCNR(A);
      else if (op == "rgbws")    opRGBWS(A);
      else if (op == "stretch")  opStretch(A);
      else if (op == "bn")       opBN(A);
      else if (op == "cc")       opCC(A);
      else if (op == "spfc")     opSPFC(A);
      else if (op == "mgc")      opMGC(A);
      else if (op == "extract")  opExtract(A);
      else if (op == "lrgb")     opLRGB(A);
      else if (op == "deepsnr")  opDeepSNR(A);
      else if (op == "wavelet")  opWavelet(A);
      else if (op == "usm")      opUSM(A);
      else if (op == "convolution") opConvolution(A);
      else if (op == "hdrmt")    opHDRMT(A);
      else if (op == "lhe")      opLHE(A);
      else if (op == "curves")   opCurves(A);
      else if (op == "ghs")      opGHS(A);
      else if (op == "starmask") opStarMask(A);
      else if (op == "binarize") opBinarize(A);
      else if (op == "rangesel") opRangeSel(A);
      else if (op == "pm")       opPixelMath(A);
      else if (op == "run")      opRun(A);
      else if (op == "runglobal") opRunGlobal(A);
      else if (op == "save")     opSave(A);
      else if (op == "dimstars") opDimStars(A);
      else if (op == "stf")      opSTF(A);
      else if (op == "undo")     opUndo(A);
      else if (op == "close")    opClose(A);
      else if (op == "closeall") opCloseAll(A);
      else throw new Error("unknown_op:" + op);

      piLog("未存盘，图都留在 GUI 里。");
      piOK();
   } catch (e) { piFail(e.toString()); }
}
main();
