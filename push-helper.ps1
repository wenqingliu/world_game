# 一键推送脚本 —— 在任意能直连 github.com 的机器上运行
# Usage: powershell -ExecutionPolicy Bypass -File push-helper.ps1
param(
  [Parameter(Mandatory=$true)][string]$Token
)
$ErrorActionPreference = 'Stop'
$bundle = Join-Path $PSScriptRoot 'world-game.bundle'
if (-not (Test-Path $bundle)) { throw "missing $bundle" }
git clone --bare $bundle world-game.git
Set-Location world-game.git
git push https://$Token@github.com/wenqingliu/world_game.git 'refs/heads/*:refs/heads/*'
Set-Location ..
Remove-Item -Recurse -Force world-game.git
Write-Host "Done: https://github.com/wenqingliu/world_game"
