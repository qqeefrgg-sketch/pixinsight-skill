<#
.SYNOPSIS
  截取 PixInsight 的窗口（主窗口或某个对话框）到 PNG，供 AI/用户查看。

.DESCRIPTION
  用于交互式修图：AI 需要"看见"用户 PI 里的真实界面（含对话框、直方图、
  History Explorer 等 PJSR 取不到的东西）时使用。

  只读操作，不改任何图像。

.PARAMETER Match
  窗口标题子串。默认 "PixInsight" = 主窗口。
  例："Weighted Batch" 抓 WBPP 对话框；"Histogram" 抓直方图窗口。

.PARAMETER Out
  输出 PNG 路径。

.EXAMPLE
  .\Capture-PIWindow.ps1
  .\Capture-PIWindow.ps1 -Match "Weighted Batch" -Out "$env:TEMP\wbpp.png"
#>
param(
   [string]$Match = "PixInsight",
   [string]$Out = "$env:TEMP\pi-window.png",
   [switch]$List
)

$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing

Add-Type @'
using System;
using System.Text;
using System.Collections.Generic;
using System.Runtime.InteropServices;
public struct WRECT { public int L, T, R, B; }
public class PICap {
  [DllImport("user32.dll")] static extern bool EnumWindows(EnumProc f, IntPtr p);
  [DllImport("user32.dll")] static extern int GetWindowTextLength(IntPtr h);
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out WRECT r);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern bool PrintWindow(IntPtr h, IntPtr hdc, uint flags);
  delegate bool EnumProc(IntPtr h, IntPtr p);

  public static List<string> Titles(uint pid) {
    var res = new List<string>();
    EnumWindows((h, l) => {
      uint p; GetWindowThreadProcessId(h, out p);
      if (p == pid && IsWindowVisible(h)) {
        int n = GetWindowTextLength(h);
        if (n > 0) { var sb = new StringBuilder(n+1); GetWindowText(h, sb, sb.Capacity); res.Add(sb.ToString()); }
      }
      return true;
    }, IntPtr.Zero);
    return res;
  }

  public static IntPtr Find(uint pid, string needle) {
    IntPtr found = IntPtr.Zero;
    EnumWindows((h, l) => {
      uint p; GetWindowThreadProcessId(h, out p);
      if (p == pid && IsWindowVisible(h)) {
        int n = GetWindowTextLength(h);
        if (n > 0) {
          var sb = new StringBuilder(n+1); GetWindowText(h, sb, sb.Capacity);
          if (sb.ToString().IndexOf(needle, StringComparison.OrdinalIgnoreCase) >= 0) { found = h; return false; }
        }
      }
      return true;
    }, IntPtr.Zero);
    return found;
  }
}
'@

$proc = Get-Process PixInsight -ErrorAction SilentlyContinue | Sort-Object StartTime | Select-Object -First 1
if ($null -eq $proc) { throw "PixInsight is not running." }

if ($List) {
   Write-Host "PixInsight pid $($proc.Id) visible windows:"
   [PICap]::Titles([uint32]$proc.Id) | ForEach-Object { Write-Host "  $_" }
   return
}

$h = [PICap]::Find([uint32]$proc.Id, $Match)
if ($h -eq [IntPtr]::Zero) {
   Write-Host "No window matching '$Match'. Available:"
   [PICap]::Titles([uint32]$proc.Id) | ForEach-Object { Write-Host "  $_" }
   throw "window not found: $Match"
}

$r = New-Object WRECT
[PICap]::GetWindowRect($h, [ref]$r) | Out-Null
$w = $r.R - $r.L
$ht = $r.B - $r.T
if ($w -le 0 -or $ht -le 0) { throw "bad window rect: ${w}x${ht}" }

<#
  用 PrintWindow 而不是 Graphics.CopyFromScreen：
  CopyFromScreen 抓的是**屏幕那块区域上实际显示的东西** —— 只要目标窗口被别的窗口挡住
  （SetForegroundWindow 并不总能成功，调用进程不在前台时会被系统忽略），
  抓到的就是挡在上面那个窗口。实测就踩过：想抓 WBPP，抓到的是资源管理器。
  PrintWindow 让窗口把自己**重绘**到我们的 DC 上，被遮挡也能拿到正确内容。
  flag=2 是 PW_RENDERFULLCONTENT，Qt/DirectComposition 这类窗口需要它才不会全黑。
#>
$bmp = New-Object System.Drawing.Bitmap($w, $ht)
$g = [System.Drawing.Graphics]::FromImage($bmp)
try {
   $hdc = $g.GetHdc()
   try {
      $ok = [PICap]::PrintWindow($h, $hdc, 2)      # PW_RENDERFULLCONTENT
      if (-not $ok) { $ok = [PICap]::PrintWindow($h, $hdc, 0) }
   } finally { $g.ReleaseHdc($hdc) }

   # 全黑说明 PrintWindow 没画上，退回屏幕抓取（此时才需要把窗口提到前面）
   $probe = $bmp.GetPixel([int]($w/2), [int]($ht/2))
   if (-not $ok -or ($probe.R -eq 0 -and $probe.G -eq 0 -and $probe.B -eq 0)) {
      Write-Host "PrintWindow unusable, falling back to screen copy (occlusion-sensitive)"
      [PICap]::SetForegroundWindow($h) | Out-Null
      Start-Sleep -Milliseconds 900
      [PICap]::GetWindowRect($h, [ref]$r) | Out-Null
      $g.CopyFromScreen($r.L, $r.T, 0, 0, (New-Object System.Drawing.Size($w, $ht)))
   }
   $bmp.Save($Out, [System.Drawing.Imaging.ImageFormat]::Png)
} finally {
   $g.Dispose(); $bmp.Dispose()
}

Write-Host "captured '$Match' ${w}x${ht} -> $Out ($((Get-Item $Out).Length) bytes)"
