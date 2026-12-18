Add-Type -AssemblyName System.Drawing
$root = 'C:\Users\Administrator\Desktop\无限N代-反重力\无限N代-反重力'
$out = Join-Path $root 'docs\img'
New-Item -ItemType Directory -Force $out | Out-Null

$src = 'C:\Users\Administrator\.dsh\attachments\v1\objects\c1\c12b4f20aeb1c2fca06f11232e4159a7104e41661706d4e6b281ff07befce90d'
$img = [System.Drawing.Image]::FromFile($src)
$size = 200
$bmp = New-Object System.Drawing.Bitmap($size, $size)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
$g.DrawImage($img, 0, 0, $size, $size)
$dst = Join-Path $out 'avatar.png'
$bmp.Save($dst, [System.Drawing.Imaging.ImageFormat]::Png)
$g.Dispose(); $bmp.Dispose(); $img.Dispose()
'{0}: {1}px  {2:N0} B' -f 'avatar.png', $size, (Get-Item $dst).Length
