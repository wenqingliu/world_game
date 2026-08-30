$ErrorActionPreference = 'Stop'
$dir = 'D:\work\world_game\src\games'
$scenes = Get-ChildItem -Path $dir -Recurse -Filter '*Scene.ts'

# Map: pattern -> replacement
$replacements = @{
  # fontFamily replacements
  "fontFamily: 'system-ui, sans-serif'" = "fontFamily: '" + '"Inter", "Noto Sans SC", system-ui' + "', sans-serif'"
  "fontFamily: 'system-ui, -apple-system, `"Noto Sans SC`", sans-serif'" = "fontFamily: '" + '"Inter", "Noto Sans SC", system-ui' + "', sans-serif'"
  # main ink color
  "color: '#0f172a'" = "color: '#1a1410'"
  # muted ink
  "color: '#64748b'" = "color: '#8a7a6a'"
  "color: '#94a3b8'" = "color: '#8a7a6a'"
  # status: lighter
  "color: '#475569'" = "color: '#4a3a2a'"
}

# Phaser fontSize '15px' or '14px' on title-like text -> keep, but if a game has a status with bigger font, we'll handle per game.
# We won't change fontSize here (it requires understanding context), only colors and fonts.

$totalChanged = 0
$filesChanged = 0
foreach ($file in $scenes) {
  $orig = Get-Content -Raw -Path $file.FullName
  $new = $orig
  $localChanges = 0
  foreach ($key in $replacements.Keys) {
    $val = $replacements[$key]
    $count = ([regex]::Matches($new, [regex]::Escape($key))).Count
    if ($count -gt 0) {
      $new = $new.Replace($key, $val)
      $localChanges += $count
    }
  }
  if ($new -ne $orig) {
    Set-Content -Path $file.FullName -Value $new -NoNewline
    $totalChanged += $localChanges
    $filesChanged++
    Write-Host ("{0,-50} {1} replacements" -f $file.Name, $localChanges)
  }
}
Write-Host ""
Write-Host "Total: $totalChanged replacements across $filesChanged files"
