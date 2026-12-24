from PIL import Image
import numpy as np
import cv2
import os

root = r"D:\my github project\ecommerce-Bucks-sauce"
orig_dir = os.path.join(root, "public", "images", "originals")
proc_dir = os.path.join(root, "public", "images", "processed")
preview_dir = r"C:\Users\aryan\AppData\Local\Temp\opencode"
src = os.path.join(orig_dir, "Gemini_Generated_Image_22e4247257b1dab8.png")

im = Image.open(src).convert("RGB")
rgb = np.array(im).astype(np.float32)
W, H = im.size
lum = rgb.max(axis=2)

# Cream line art on a pure black background -> alpha straight from luminance.
alpha = np.clip((lum - 10.0) / (235.0 - 10.0), 0.0, 1.0)

# Keep only the cream artwork: drop the neutral grey watermark star in the
# bottom-right corner and any stray specks.
mask = (lum > 48).astype(np.uint8)
n, labels, stats, _ = cv2.connectedComponentsWithStats(mask, 8)
keep = np.zeros_like(mask)
for i in range(1, n):
    area = stats[i, cv2.CC_STAT_AREA]
    if area < 24:
        continue
    comp_mean = float(rgb[labels == i].mean())
    if comp_mean > 170.0:
        keep[labels == i] = 1
keep = cv2.dilate(keep, np.ones((3, 3), np.uint8), iterations=1)
alpha = np.clip(alpha * keep, 0.0, 1.0)

out = np.dstack([rgb.astype(np.uint8), (alpha * 255).astype(np.uint8)])
img = Image.fromarray(out, "RGBA")

bbox = img.getbbox()
print("bbox before pad", bbox)
pad = 14
bbox = (
    max(0, bbox[0] - pad),
    max(0, bbox[1] - pad),
    min(W, bbox[2] + pad),
    min(H, bbox[3] + pad),
)
img = img.crop(bbox)
img.thumbnail((760, 760), Image.LANCZOS)
out_path = os.path.join(proc_dir, "bucks-antlers-cutout.png")
img.save(out_path, optimize=True)
arr = np.array(img.getchannel("A"))
print("saved", out_path, img.size, "transparent", round(100 * float((arr < 10).mean()), 1), "%", os.path.getsize(out_path) // 1024, "KB")

# Preview on the site background
preview = Image.new("RGB", (900, 520), (16, 11, 6))
p = img.copy()
p.thumbnail((420, 440), Image.LANCZOS)
preview.paste(p, (40 + (420 - p.width) // 2, 40 + (440 - p.height) // 2), p)
# smaller sizes as they will appear in the compact header
small = img.copy()
small.thumbnail((120, 120), Image.LANCZOS)
preview.paste(small, (560, 120), small)
small2 = img.copy()
small2.thumbnail((56, 56), Image.LANCZOS)
preview.paste(small2, (720, 152), small2)
preview_path = os.path.join(preview_dir, "antlers-preview.png")
preview.save(preview_path)
print("preview", preview_path)
