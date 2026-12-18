"""重新出图：按原始分辨率（不缩放）做透明 + 裁边，用**无损 WebP** 存，
避免放大与有损压缩造成的糊。"""
import os
from PIL import Image

BASE = r"C:\Users\Administrator\Desktop\无限N代-反重力\无限N代-反重力\assets"
src = os.path.join(BASE, "logo-neon.png")
out = os.path.join(BASE, "logo-neon-wm.webp")

img = Image.open(src).convert("RGBA")
px = img.load()
w, h = img.size
for y in range(h):
    for x in range(w):
        r, g, b, a = px[x, y]
        if r > 235 and g > 235 and b > 235:
            px[x, y] = (r, g, b, 0)
        elif r > 200 and g > 200 and b > 200:
            px[x, y] = (r, g, b, 120)

bbox = img.getbbox()
if bbox:
    img = img.crop(bbox)

# 不缩放：保持天然分辨率，屏幕上是 1:1 ~ 1.03x，不会糊
img.save(out, "WEBP", lossless=True, quality=100, method=6)
print("size", img.size, "bytes", os.path.getsize(out))
