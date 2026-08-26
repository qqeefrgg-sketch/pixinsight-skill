<#
.SYNOPSIS
  启动 PixInsight 跑一个 PJSR 作业脚本，并轮询其日志直到 STATUS=OK|FAIL。

.DESCRIPTION
  自动判断 PI 是否已在运行：
    - 已运行 -> 用 --execute（首选）
    - 未运行 -> 用 --new ... --run ... --force-exit
  ⛔ 绝不在已有实例时裸用 --run（会 yield，脚本不执行、无日志）。

  成败以脚本自己写的日志文件为准，不看启动器退出码。

.EXAMPLE
  .\Run-PIJob.ps1 -ScriptPath "C:/Temp/piagent/pi-job.js" `
                  -LogPath    "C:/Temp/piagent/pi-job-result.txt" `
                  -TimeoutMinutes 20
#>
param(
   [Parameter(Mandatory=$true)][string]$ScriptPath,
   [Parameter(Mandatory=$true)][string]$LogPath,
   [int]$TimeoutMinutes = 20,
   [int]$PollSeconds = 10,
   [string]$PiExe = "C:\Program Files\PixInsight\bin\PixInsight.exe",
   # 传给脚本的参数，逗号分隔的 k=v，例 "op=openmasters,target=sh2-54"
   # ⛔ 不能含任何空白字符（PI 命令行会按空白切断，见 docs/06 §4）
   [string]$ScriptArgs = ""
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path $PiExe))      { throw "PixInsight not found: $PiExe" }
if (-not (Test-Path $ScriptPath)) { throw "Job script not found: $ScriptPath" }

# PI 要正斜杠
$scriptFwd = ($ScriptPath -replace '\\','/')

if ($ScriptArgs -ne "") {
   if ($ScriptArgs -match '\s') { throw "ScriptArgs 不能含空白字符：'$ScriptArgs'（PI 命令行会在空白处截断）" }
   $scriptFwd = "$scriptFwd,$ScriptArgs"
}

# 清掉旧日志，避免读到上一次的结果
if (Test-Path $LogPath) { Remove-Item $LogPath -Force }

$running = $null -ne (Get-Process PixInsight -ErrorAction SilentlyContinue)

if ($running) {
   Write-Host "PI already running -> --execute"
   $argList = @("--execute=$scriptFwd")
} else {
   Write-Host "PI not running -> --new --run"
   $argList = @(
      "--new",
      "--no-splash",
      "--no-startup-scripts",
      "--no-startup-check-updates",
      "--no-startup-gui-messages",
      "--automation-mode",
      "--run=$scriptFwd",
      "--force-exit"
   )
}

$proc = Start-Process -FilePath $PiExe -ArgumentList $argList -PassThru
Write-Host "launched pid $($proc.Id)"

$deadline = (Get-Date).AddMinutes($TimeoutMinutes)
$status   = $null
$lastSize = -1

while ((Get-Date) -lt $deadline) {
   if (Test-Path $LogPath) {
      # PI 的 File.outText 写 UTF-8；不指定编码时 PS 5.1 按 ANSI 读，中文会变乱码
      $text = Get-Content $LogPath -Raw -Encoding UTF8 -ErrorAction SilentlyContinue
      if ($null -ne $text) {
         # 进度反馈：日志长了就把新的 STEP_ 行打出来
         if ($text.Length -ne $lastSize) {
            $lastSize = $text.Length
            # @() 强制成数组：只有一行匹配时 Where-Object 返回标量字符串，
            # $steps[-1] 会取到最后一个「字符」([char] 没有 .Trim()) 而报错。
            $steps = @(($text -split "`n") | Where-Object { $_ -match '^(STEP_|GEOM=|PI=|SRC=)' })
            if ($steps.Count -gt 0) { Write-Host ("  " + $steps[-1].Trim()) }
         }
         if ($text -match '(?m)^STATUS=OK\s*$')   { $status = "OK";   break }
         if ($text -match '(?m)^STATUS=FAIL\s*$') { $status = "FAIL"; break }
      }
   }
   Start-Sleep -Seconds $PollSeconds
}

Write-Host ""
Write-Host "==================== LOG ===================="
if (Test-Path $LogPath) { Get-Content $LogPath -Encoding UTF8 } else { Write-Host "(no log file produced)" }
Write-Host "============================================="

if ($null -eq $status) {
   Write-Warning "TIMEOUT after $TimeoutMinutes min - no terminal STATUS in log."
   Write-Warning "若日志停在 STEP_..._BEGIN：仍在计算（BXT 6k 图约 5 分钟），或 UI 在等确认未签名脚本。"
   exit 2
}

Write-Host "RESULT: $status"
if ($status -eq "OK") { exit 0 } else { exit 1 }
