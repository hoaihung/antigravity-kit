<#
.SYNOPSIS
  Install antigravity-kit (Rules + Active Hooks + 4 Custom Skills) on Windows.
.PARAMETER Lang
  Language for global GEMINI.md rule: 'en' (default, saves ~30-40% tokens) or 'vi'.
.NOTES
  Author: Hoài Hưng (https://github.com/hoaihung)
.EXAMPLE
  .\install.ps1
  .\install.ps1 -Lang vi
#>
param(
  [ValidateSet('en', 'vi')]
  [string]$Lang = 'en'
)

$ErrorActionPreference = 'Stop'
$KitRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$GeminiHome = Join-Path $HOME '.gemini'
$ConfigDir = Join-Path $GeminiHome 'config'
$HooksDst = Join-Path $ConfigDir 'hooks'
$SkillsDst = Join-Path $ConfigDir 'skills'
$Timestamp = Get-Date -Format 'yyyyMMdd-HHmmss'

Write-Host "Installing antigravity-kit by Hoài Hưng (https://github.com/hoaihung)..."
New-Item -ItemType Directory -Force -Path $GeminiHome, $HooksDst, $SkillsDst | Out-Null

# 1. Backup & install global rule
$RuleSrc = if ($Lang -eq 'vi') { Join-Path $KitRoot 'rules\GEMINI.vi.md' } else { Join-Path $KitRoot 'rules\GEMINI.md' }
$RuleDst = Join-Path $GeminiHome 'GEMINI.md'
if (Test-Path $RuleDst) {
  Copy-Item $RuleDst "$RuleDst.$Timestamp.bak" -Force
  Write-Host "Backed up existing GEMINI.md -> GEMINI.md.$Timestamp.bak"
}
Copy-Item $RuleSrc $RuleDst -Force
Write-Host "Installed GEMINI.md ($Lang) -> $RuleDst"

# 2. Backup & install hooks.json + hook scripts
$HooksJsonDst = Join-Path $ConfigDir 'hooks.json'
if (Test-Path $HooksJsonDst) {
  Copy-Item $HooksJsonDst "$HooksJsonDst.$Timestamp.bak" -Force
  Write-Host "Backed up existing hooks.json -> hooks.json.$Timestamp.bak"
}
Copy-Item (Join-Path $KitRoot 'hooks\hooks.json') $HooksJsonDst -Force
Get-ChildItem (Join-Path $KitRoot 'hooks') -Filter '*.mjs' | ForEach-Object {
  Copy-Item $_.FullName (Join-Path $HooksDst $_.Name) -Force
}
Write-Host "Installed 4 Active Hooks -> $HooksDst"

# 3. Install 4 custom skills
Get-ChildItem (Join-Path $KitRoot 'skills') -Directory | ForEach-Object {
  $Target = Join-Path $SkillsDst $_.Name
  if (Test-Path $Target) { Remove-Item -Recurse -Force $Target }
  Copy-Item $_.FullName $Target -Recurse -Force
  Write-Host "Installed skill: $($_.Name)"
}

Write-Host "`nDone! Run 'node tests/hooks.test.mjs --hooks-dir `"$HooksDst`"' to verify."
