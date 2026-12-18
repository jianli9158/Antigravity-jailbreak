Add-Type -AssemblyName System.Drawing
$img = [System.Drawing.Image]::FromFile("docs\ui-full.png")
$bmp = New-Object System.Drawing.Bitmap $img
$best = 999; $bx = 0; $greenish = 0
for ($x = 200; $x -lt 1500; $x++) {
  $c = $bmp.GetPixel($x, 430)
  if ($c.R -lt $best) { $best = $c.R; $bx = $x }
  if (($c.G - $c.R) -gt 12) { $greenish++ }
}
"minRed=$best at x=$bx  greenishCount=$greenish"
$c = $bmp.GetPixel($bx, 430); "px=#{0:X2}{1:X2}{2:X2}" -f $c.R,$c.G,$c.B
$bmp.Dispose(); $img.Dispose()
