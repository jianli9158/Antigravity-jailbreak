Add-Type -AssemblyName System.Drawing
$img = [System.Drawing.Image]::FromFile("docs\ui-full.png")
$bmp = New-Object System.Drawing.Bitmap $img
$green = 0; $minR = 255
for ($y = 200; $y -lt 700; $y += 10) {
  for ($x = 300; $x -lt 1400; $x += 5) {
    $c = $bmp.GetPixel($x, $y)
    if (($c.G - $c.R) -gt 12) { $green++ }
    if ($c.R -lt $minR) { $minR = $c.R }
  }
}
"size=$($img.Width)x$($img.Height) greenishSamples=$green minRed=$minR"
$bmp.Dispose(); $img.Dispose()
