param(
  [string]$Src = 'fase1-projetil.png',
  [int]$X = 250, [int]$Y = 540, [int]$W = 200, [int]$H = 100, [int]$Scale = 3
)
Add-Type -AssemblyName System.Drawing
$img = [System.Drawing.Image]::FromFile((Resolve-Path $Src))
Write-Output ("src " + $img.Width + "x" + $img.Height)
$out = New-Object System.Drawing.Bitmap ($W * $Scale), ($H * $Scale)
$g = [System.Drawing.Graphics]::FromImage($out)
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor
$rectDst = [System.Drawing.Rectangle]::new(0, 0, $W * $Scale, $H * $Scale)
$rectSrc = [System.Drawing.Rectangle]::new($X, $Y, $W, $H)
$g.DrawImage($img, $rectDst, $rectSrc, [System.Drawing.GraphicsUnit]::Pixel)
$out.Save((Join-Path (Get-Location) 'crop.png'))
$g.Dispose(); $img.Dispose(); $out.Dispose()
Write-Output 'OK crop.png'
