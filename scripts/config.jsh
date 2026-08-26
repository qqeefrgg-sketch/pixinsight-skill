/*
 * config.jsh —— 装到新机器上**只需要改这个文件**
 *
 * 路径全部用正斜杠 /，不要用反斜杠。
 * ⛔ 目录名里不要有空格：PI 的命令行会在空白处截断参数（见 reference 里的说明）。
 *    数据目录含空格也没关系（那是写在脚本里的字符串），但**脚本自己的安装目录不要带空格**。
 */

// 本包 scripts 目录的绝对路径（pi-do.js 的 #include 也要同步改，见该文件顶部）
#define PIAGENT_SCRIPTS  "C:/PIAgent/scripts"

// 成品目标的根目录：脚本按 <ROOT>/<目标名>/master/ 找 masterLight，输出到 <ROOT>/<目标名>/out/
var PIAGENT_ROOT = "C:/AstroData";

// 临时目录：日志、代理图、1:1 裁切都写这里（必须存在且可写）
var PIAGENT_TMP  = "C:/Temp/piagent/";

// ---- 相机/滤镜：SPCC 与 SPFC 用 ----
// 本包自带 Optolong BGR + Sony IMX571(QHY268M) 的曲线。
// 换器材时改用 spcc-optolong-imx571.jsh 里注释写的办法，从
// <PI安装目录>/library/filters.xspd 提取对应品牌的曲线替换。

// 列目标目录时要跳过的子目录名（若本工具就装在 ROOT 下面，填它的目录名）
var PIAGENT_SKIP = "__none__";

// 两个文档生成器（dump-process-params / sweep-process-calls）的输出目录
#define PIAGENT_OUTDOC_DIR  "C:/PIAgent/reference/"
