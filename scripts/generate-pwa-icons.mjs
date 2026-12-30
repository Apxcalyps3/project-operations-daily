/**
 * generate-pwa-icons.mjs
 * Crops the exact OD monogram from src/assets/logo-main.png and generates
 * brand-accurate browser favicons, Apple Touch icon, and Android PWA icons
 * inside public/ (using Windows System.Drawing — zero extra npm packages).
 */
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const srcLogo = resolve(rootDir, 'src/assets/logo-main.png');
const publicDir = resolve(rootDir, 'public');

if (!existsSync(srcLogo)) {
  console.error(`Source logo not found: ${srcLogo}`);
  process.exit(1);
}

const psScript = `
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$srcPath = '${srcLogo.replace(/'/g, "''")}'
$outDir = '${publicDir.replace(/'/g, "''")}'
$srcImg = [System.Drawing.Image]::FromFile($srcPath)
$srcBmp = New-Object System.Drawing.Bitmap $srcImg

# 1. Detect the first non-empty horizontal run (the OD monogram before the text)
$maxX = 0
$inRun = $false
for ($x = 0; $x -lt $srcBmp.Width; $x++) {
  $hasPixel = $false
  for ($y = 0; $y -lt $srcBmp.Height; $y++) {
    if ($srcBmp.GetPixel($x, $y).A -gt 10) {
      $hasPixel = $true
      break
    }
  }
  if ($hasPixel) {
    $inRun = $true
    $maxX = $x
  } elseif ($inRun) {
    break
  }
}

# 2. Compute tight bounding box for the OD monogram
$minX = $srcBmp.Width
$minY = $srcBmp.Height
$maxY = 0
for ($x = 0; $x -le $maxX; $x++) {
  for ($y = 0; $y -lt $srcBmp.Height; $y++) {
    if ($srcBmp.GetPixel($x, $y).A -gt 10) {
      if ($x -lt $minX) { $minX = $x }
      if ($y -lt $minY) { $minY = $y }
      if ($y -gt $maxY) { $maxY = $y }
    }
  }
}

$cropW = $maxX - $minX + 1
$cropH = $maxY - $minY + 1
$cropRect = New-Object System.Drawing.Rectangle $minX, $minY, $cropW, $cropH
Write-Host "Monogram crop: X=$minX Y=$minY W=$cropW H=$cropH"

$monoBmp = $srcBmp.Clone($cropRect, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)

function Save-Icon {
  param(
    [string]$FileName,
    [int]$Size,
    [double]$PaddingRatio,
    [bool]$OpaqueBg,
    [string]$BgHex = '#050a07'
  )
  $canvas = New-Object System.Drawing.Bitmap $Size, $Size, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($canvas)
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality

  if ($OpaqueBg) {
    $bgColor = [System.Drawing.ColorTranslator]::FromHtml($BgHex)
    $g.Clear($bgColor)
  } else {
    $g.Clear([System.Drawing.Color]::Transparent)
  }

  $avail = $Size * (1.0 - 2.0 * $PaddingRatio)
  $scale = [Math]::Min($avail / $monoBmp.Width, $avail / $monoBmp.Height)
  $drawW = [float]($monoBmp.Width * $scale)
  $drawH = [float]($monoBmp.Height * $scale)
  $offsetX = [float](($Size - $drawW) / 2.0)
  $offsetY = [float](($Size - $drawH) / 2.0)

  $g.DrawImage($monoBmp, $offsetX, $offsetY, $drawW, $drawH)
  $outPath = Join-Path $outDir $FileName
  $canvas.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose()
  $canvas.Dispose()
  Write-Host "Saved $outPath ($($Size)x$($Size))"
}

Save-Icon -FileName 'favicon.png' -Size 64 -PaddingRatio 0.04 -OpaqueBg $false
Save-Icon -FileName 'favicon-32x32.png' -Size 32 -PaddingRatio 0.04 -OpaqueBg $false
Save-Icon -FileName 'apple-touch-icon.png' -Size 180 -PaddingRatio 0.12 -OpaqueBg $true
Save-Icon -FileName 'pwa-192x192.png' -Size 192 -PaddingRatio 0.10 -OpaqueBg $true
Save-Icon -FileName 'pwa-512x512.png' -Size 512 -PaddingRatio 0.10 -OpaqueBg $true
Save-Icon -FileName 'pwa-maskable-512x512.png' -Size 512 -PaddingRatio 0.20 -OpaqueBg $true

$monoBmp.Dispose()
$srcBmp.Dispose()
$srcImg.Dispose()
`;

execFileSync('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', psScript], {
  stdio: 'inherit',
});
