/*
 * pi-lib.js —— 交互式（GUI 常驻）修图助手库
 * 用法：在作业脚本顶部
 *     #include "C:/PIAgent/scripts/pi-lib.js"
 *
 * 设计前提：PI 以正常 GUI 运行，脚本用 --execute 送进去，
 * 图**留在界面里**不存盘，用户随时能看、能 Ctrl+Z、能接手。
 *
 * 全部字段结构均已在本机 PI 1.9.3 build 1644 实测：
 *   ScreenTransferFunction.STF 行 = [c0, c1, m,  r0, r1]
 *   HistogramTransformation.H 行 = [c0, m,  c1, r0, r1]   (5 行: R,G,B,RGB/K,Alpha)
 */

#include <pjsr/UndoFlag.jsh>

// ---------------------------------------------------------------- 日志
var PILIB_LOG = (typeof PIAGENT_TMP != "undefined" ? PIAGENT_TMP : "C:/Temp/piagent/") + "pi-job-result.txt";
var PILIB_LINES = [];

function piLogPath(p) { PILIB_LOG = p; }

/*
 * ⛔ 实测坑：File.outText() **把每个 UTF-16 码元截成低字节**，非 ASCII 全毁。
 *    "⚠"(U+26A0)→0xA0、"有"(U+6709)→0x09、"截"(U+622A)→'*' …… 写出来不是任何合法编码。
 *    正确写法：f.write(ByteArray.stringToUTF8(s))。
 *    (File.writeTextFile 只收 String，同样会毁中文；outTextUTF8 在 1.9.3 不存在。)
 */
function piFlush() {
   var f = new File;
   f.createForWriting(PILIB_LOG);
   f.write(ByteArray.stringToUTF8(PILIB_LINES.join("\n") + "\n"));
   f.close();
}

function piBegin() { PILIB_LINES = ["STATUS=STARTED", "TIME=" + (new Date()).toISOString()]; piFlush(); }
function piLog(s)  { PILIB_LINES.push(s); Console.writeln(s); piFlush(); }
function piOK()    { piLog("STATUS=OK"); }
function piFail(e) { piLog("STATUS=FAIL"); piLog("ERROR=" + e); }

// dump 字段结构，用于对齐第三方 process 的 snake_case 字段名
function piDump(name, P) {
   try { piLog("SOURCE_" + name + "=" + P.toSource()); }
   catch (e) { piLog("SOURCE_" + name + "_ERR=" + e.toString()); }
}

// ---------------------------------------------------------------- 窗口
// 按 view id 找窗口；找不到返回 null
function piFind(id) {
   var w = ImageWindow.openWindows;
   for (var i = 0; i < w.length; ++i)
      if (w[i].mainView.id == id) return w[i];
   return null;
}

// 列出当前工作区所有图（我用来知道"桌面上有什么"）
function piList() {
   var w = ImageWindow.openWindows;
   piLog("OPEN_COUNT=" + w.length);
   for (var i = 0; i < w.length; ++i) {
      var v = w[i].mainView;
      piLog("  WIN[" + i + "]=" + v.id + " " + v.image.width + "x" + v.image.height
            + " ch=" + v.image.numberOfChannels + " visible=" + w[i].visible);
   }
   return w;
}

/*
 * 打开文件并显示在 GUI 里（不存盘）。路径可含空格与 ° —— 这里是 JS 字符串，不走命令行。
 *
 * ⚠️ 一个文件可能开出**多个**窗口：WBPP 的 *_autocrop.xisf 里嵌了 crop_mask，
 *    ImageWindow.open() 会把它一起开出来。默认把除主图以外的都关掉，
 *    否则反复重跑会累积成 crop_mask / crop_mask1 / crop_mask2 …
 *    确实要保留附带图像时传 keepExtras=true。
 */
function piOpen(path, newId, keepExtras) {
   if (!File.exists(path)) throw new Error("not_found:" + path);
   var wins = ImageWindow.open(path);
   if (wins.length < 1) throw new Error("open_empty:" + path);
   var w = wins[0];
   if (!keepExtras && wins.length > 1) {
      var dropped = [];
      for (var i = 1; i < wins.length; ++i) {
         dropped.push(wins[i].mainView.id);
         wins[i].forceClose();
      }
      piLog("DROPPED_EXTRA_IMAGES=" + dropped.join(",") + " (来自同一文件)");
   }
   if (newId) { try { w.mainView.id = newId; } catch (e) {} }
   w.show();
   w.zoomToFit();
   piLog("OPENED=" + w.mainView.id + " " + w.mainView.image.width + "x" + w.mainView.image.height);
   return w;
}

// 关掉某个 id（清理临时图）
function piClose(id) {
   var w = piFind(id);
   if (w != null) { w.forceClose(); piLog("CLOSED=" + id); return true; }
   return false;
}

// ---------------------------------------------------------------- 拉伸
// PI 标准 autostretch 参数：-2.8 sigma 阴影裁剪，目标背景 0.25
function piAutostretch(img) {
   var med = img.median();
   var mad = img.MAD() * 1.4826;
   var c0 = Math.max(0, Math.min(1, med - 2.8 * mad));
   var x = med - c0, t = 0.25, m;
   if (x <= 0) m = 0.5;
   else {
      var den = 2 * t * x - t - x;
      m = (den == 0) ? 0.5 : Math.max(0.0001, Math.min(0.9999, x * (t - 1) / den));
   }
   return { c0: c0, m: m, median: med, madN: mad };
}

/*
 * **逐通道** autostretch —— 彩色图必须用这个，不能用全图统一的 c0/m。
 *
 * 为什么：各通道的分布宽度可能差很多（sh2-54 实测 R 的 MAD 是 G/B 的 3 倍）。
 * 用统一黑场去拉，窄分布的通道在暗部被抬起 → 拉伸后暗部偏色（实测偏青绿）。
 * 各通道按自己的 median/MAD 定黑场，暗部才中性 —— 这就是 PI 的 STF 对彩色图的做法。
 * 返回每个通道的 {c0, m}。
 */
function piAutostretchPerChannel(img) {
   var R = new Rect, out = [];
   for (var c = 0; c < img.numberOfChannels; ++c) {
      var med = img.median(R, c, c);
      var mad = img.MAD(med, R, c, c) * 1.4826;
      var c0 = Math.max(0, Math.min(1, med - 2.8 * mad));
      var x = med - c0, t = 0.25, m;
      if (x <= 0) m = 0.5;
      else {
         var den = 2 * t * x - t - x;
         m = (den == 0) ? 0.5 : Math.max(0.0001, Math.min(0.9999, x * (t - 1) / den));
      }
      out.push({ c0: c0, m: m, median: med, madN: mad });
   }
   return out;
}

// 给屏幕套 autostretch —— 只改显示，**不动像素**（等价于用户点 STF 那个核辐射按钮）
function piScreenStretch(view) {
   var A = piAutostretch(view.image);
   var stf = new ScreenTransferFunction;
   stf.STF = [[A.c0, 1, A.m, 0, 1],
              [A.c0, 1, A.m, 0, 1],
              [A.c0, 1, A.m, 0, 1],
              [0, 1, 0.5, 0, 1]];
   stf.executeOn(view);
   piLog("SCREEN_STRETCH c0=" + A.c0.toFixed(6) + " m=" + A.m.toFixed(6));
   return A;
}

// 清掉屏幕拉伸（恢复线性显示）
function piScreenReset(view) {
   var stf = new ScreenTransferFunction;
   stf.STF = [[0,1,0.5,0,1],[0,1,0.5,0,1],[0,1,0.5,0,1],[0,1,0.5,0,1]];
   stf.executeOn(view);
   piLog("SCREEN_RESET=OK");
}

// ---------------------------------------------------------------- 我的眼睛
/*
 * 导出一张缩小的 JPEG 代理图给 AI 看。
 * 关键：STF 只是显示，直接存盘线性图会是全黑 —— 所以必须把拉伸**烘焙**进副本像素。
 * 原图分毫不动。
 */
/*
 * ⚠️ noStretch 参数很重要：
 *   线性图必须烘焙 autostretch，否则存出来全黑。
 *   但**已经拉伸过的非线性图**再套一次 autostretch = 二次拉伸，
 *   看到的比真实更亮，会导致"拉伸够不够"这类判断全错。
 *   非线性图一律传 noStretch=true。
 */
function piPreview(view, outJpg, zoomOut, noStretch) {
   zoomOut = zoomOut || -6;
   var img = view.image;
   var dup = new ImageWindow(img.width, img.height, img.numberOfChannels,
                             16, false, img.numberOfChannels > 1, "__ai_preview__");
   try {
      dup.mainView.beginProcess(UndoFlag_NoSwapFile);
      dup.mainView.image.assign(img);
      dup.mainView.endProcess();

      if (!noStretch) {
         var A = piAutostretch(img);
         var HT = new HistogramTransformation;
         HT.H = [[0,0.5,1,0,1],
                 [0,0.5,1,0,1],
                 [0,0.5,1,0,1],
                 [A.c0, A.m, 1, 0, 1],
                 [0,0.5,1,0,1]];
         HT.executeOn(dup.mainView);
      }

      var R = new IntegerResample;
      R.zoomFactor = zoomOut;
      R.executeOn(dup.mainView);

      var ok = dup.saveAs(outJpg, false, false, false, false);
      piLog("PREVIEW=" + outJpg + " saved=" + (ok ? "1" : "0")
            + " " + dup.mainView.image.width + "x" + dup.mainView.image.height
            + (noStretch ? " [原样，未二次拉伸]" : " [已烘焙 autostretch]"));
      return ok;
   } finally {
      dup.forceClose();
   }
}

/*
 * 1:1 裁切预览 —— 闭环的关键。
 *
 * ⚠️ 为什么必须有这个：piPreview 是**整幅降采样 6 倍**，噪声和星点细节被完全抹平，
 *    看那张图**无法判断降噪力度、锐化程度、星点是否肥大/有黑圈**。
 *    要做这些判断必须看**原始分辨率的局部**。
 *
 * cx/cy 是中心位置的相对坐标 0~1（默认 0.5,0.5 取正中）。size 是裁切边长像素。
 * 原图分毫不动（在副本上裁）。
 */
function piCrop1to1(view, outJpg, size, cx, cy, noStretch) {
   size = size || 800;
   cx = (cx === undefined) ? 0.5 : cx;
   cy = (cy === undefined) ? 0.5 : cy;
   var img = view.image;
   var W = img.width, H = img.height;
   size = Math.min(size, Math.min(W, H));

   var x0 = Math.max(0, Math.min(W - size, Math.round(W * cx - size / 2)));
   var y0 = Math.max(0, Math.min(H - size, Math.round(H * cy - size / 2)));

   var dup = new ImageWindow(W, H, img.numberOfChannels, 16, false,
                             img.numberOfChannels > 1, "__ai_crop__");
   try {
      dup.mainView.beginProcess(UndoFlag_NoSwapFile);
      dup.mainView.image.assign(img);
      // 烘焙 autostretch，否则线性数据存出来是全黑
      dup.mainView.endProcess();

      if (!noStretch) {
         var A = piAutostretch(img);
         var HT = new HistogramTransformation;
         HT.H = [[0,0.5,1,0,1],[0,0.5,1,0,1],[0,0.5,1,0,1],
                 [A.c0, A.m, 1, 0, 1],[0,0.5,1,0,1]];
         HT.executeOn(dup.mainView);
      }

      dup.mainView.beginProcess(UndoFlag_NoSwapFile);
      dup.mainView.image.cropTo(new Rect(x0, y0, x0 + size, y0 + size));
      dup.mainView.endProcess();

      var ok = dup.saveAs(outJpg, false, false, false, false);
      piLog("CROP1TO1=" + outJpg + " saved=" + (ok ? "1" : "0")
            + " " + size + "x" + size + " @(" + x0 + "," + y0 + ") 原图 " + W + "x" + H);
      return ok;
   } finally {
      dup.forceClose();
   }
}

// ---------------------------------------------------------------- 数值判据
// 量化的"眼睛"：把这张图的底数报出来，供 agent 判断下一步。
function piStats(view, label) {
   var img = view.image;
   var n = img.numberOfChannels;
   piLog("STATS[" + (label || view.id) + "] ch=" + n);
   var out = { channels: [] };
   // 用 median(rect, firstCh, lastCh) 形式逐通道取值 —— 不改动 selectedChannel 状态
   // (实测：img.resetChannelRange() 不存在；正确的复位方法是 resetSelections()/resetChannelSelection())
   var R = new Rect;                     // 空 Rect = 整幅图
   for (var c = 0; c < n; ++c) {
      var med = img.median(R, c, c);
      // ⚠️ MAD 的第一个参数是 center，不是 rect：MAD( center, rect, firstCh, lastCh )
      var s = { median: med, mean: img.mean(R, c, c), mad: img.MAD(med, R, c, c),
                min: img.minimum(R, c, c), max: img.maximum(R, c, c) };
      out.channels.push(s);
      piLog("  ch" + c + " median=" + s.median.toFixed(6) + " mean=" + s.mean.toFixed(6)
            + " mad=" + s.mad.toFixed(6) + " min=" + s.min.toFixed(6) + " max=" + s.max.toFixed(6));
   }
   // 白平衡判据：彩色图三通道 median 的离散程度（背景应当中性）
   if (n >= 3) {
      var m = [out.channels[0].median, out.channels[1].median, out.channels[2].median];
      var spread = Math.max(m[0],m[1],m[2]) - Math.min(m[0],m[1],m[2]);
      out.medianSpread = spread;
      piLog("  RGB_MEDIAN_SPREAD=" + spread.toFixed(6) + "  (越接近 0 越中性灰)");
   }
   return out;
}

/*
 * 截断检查：clipping 必须为 0
 *
 * ⚠️ img.count() **不是**"数某值域内的像素"，它返回选区像素总数（实测 6252x4176 -> 26108352）。
 * 正确做法：临时 Image 副本 + binarize(t) —— 像素 > t 置 1、<= t 置 0，
 * 再取 mean() 就是"> t 的比例"。原图分毫不动。
 */
function piClipping(view) {
   var img = view.image;
   var total = img.width * img.height * img.numberOfChannels;
   var tmp = null;
   try {
      tmp = new Image(img.width, img.height, img.numberOfChannels);
      tmp.assign(img);
      tmp.binarize(0.0);                       // >0 -> 1, ==0 -> 0
      var lo = Math.round((1 - tmp.mean()) * total);

      tmp.assign(img);
      tmp.binarize(1.0 - 1e-7);                // ~=1 -> 1
      var hi = Math.round(tmp.mean() * total);

      piLog("CLIPPING low=" + lo + " (" + (100 * lo / total).toFixed(4) + "%)"
            + "  high=" + hi + " (" + (100 * hi / total).toFixed(4) + "%)"
            + ((lo == 0 && hi == 0) ? "  [OK 无截断]" : "  [⚠️ 有截断]"));
      return { low: lo, high: hi, total: total };
   } catch (e) {
      piLog("CLIPPING_ERR=" + e.toString()
            + "  (退化判据 min=" + img.minimum().toFixed(6) + " max=" + img.maximum().toFixed(6) + ")");
      return null;
   } finally {
      if (tmp != null) try { tmp.free(); } catch (e) {}
   }
}

// ---------------------------------------------------------------- 撤销
// 实测：ImageWindow.undo()/redo() 存在；canUndo 属性在 1.9.3 **不存在**
function piUndo(id) {
   var w = (typeof id == "string") ? piFind(id) : id;
   if (w == null) { piLog("UNDO_SKIP=window_not_found"); return false; }
   var before = w.mainView.image.median();
   w.undo();
   piLog("UNDO median " + before.toFixed(8) + " -> " + w.mainView.image.median().toFixed(8));
   return true;
}
