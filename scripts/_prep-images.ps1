Add-Type -AssemblyName System.Drawing
$root = 'C:\Users\Administrator\Desktop\无限N代-反重力\无限N代-反重力'
$out = Join-Path $root 'docs\img'
New-Item -ItemType Directory -Force $out | Out-Null

$jobs = @(
  @{ src = 'C:\Users\Administrator\.dsh\attachments\v1\objects\fb\fb7ef57e59abe0fc07b1dce053cd46de28a76bb2ee7377b82a9bcefdefa442b9'; name = 'demo-chat.png'; width = 1200 },
  @{ src = 'C:\Users\Administrator\.dsh\attachments\v1\objects\41\41a39ea991c6e512e4c26a831a46434899ded8b0f9e3752dbd61a3e61b36820f'; name = 'demo-reverse.png'; width = 1000 }
)

foreach ($j in $jobs) {
  $img = [System.Drawing.Image]::FromFile($j.src)
  $w = [Math]::Min($j.width, $img.Width)
  $h = [int]($img.Height * $w / $img.Width)
  $bmp = New-Object System.Drawing.Bitmap($w, $h)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.DrawImage($img, 0, 0, $w, $h)
  $dst = Join-Path $out $j.name
  $bmp.Save($dst, [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose(); $bmp.Dispose(); $img.Dispose()
  $before = (Get-Item $j.src).Length
  $after = (Get-Item $dst).Length
  '{0}: {1}x{2}  {3:N0} B -> {4:N0} B' -f $j.name, $w, $h, $before, $after
}
