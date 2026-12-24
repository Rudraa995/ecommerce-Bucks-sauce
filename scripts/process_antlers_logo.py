from PIL import Image
import numpy as np, cv2, os, shutil

root = r"D:\my github project\ecommerce-Bucks-sauce"
orig_dir = os.path.join(root, "public", "images", "originals")
proc_dir = os.path.join(root, "public", "images", "processed")
preview_dir = r"C:\Users\aryan\AppData\Local\Temp\opencode"
src = r"C:\Users\aryan\Downloads\Gemini_Generated_Image_007813b9e99e8d6f.png"

os.makedirs(orig_dir, exist_ok=True)
shutil.copy2(src, os.path.join(orig_dir, "bucks-antlers-logo-original.png"))

im = Image.open(src).convert("RGBA")
arr = np.array(im)
alpha = arr[:, :, 3].astype(np.float32)

# Keep the antler artwork and drop the Gemini sparkle in the bottom-right corner.
mask = (alpha > 12).astype(np.uint8)
n, labels, stats, _ = cv2.connectedComponentsWithStats(mask, 8)
keep = np.zeros_like(mask)
for i in range(1, n):
    x, y, w, h, area = stats[i]
    if area < 100:
        continue
    if x >= 1700 and y >= 1700 and w <= 200 and h <= 200:
        continue
    keep[labels == i] = 1
keep = cv2.dilate(keep, np.ones((3, 3), np.uint8), iterations=1)
alpha = np.clip(alpha * keep, 0, 255).astype(np.uint8)

out = Image.fromarray(np.dstack([arr[:, :, :3], alpha]).astype(np.uint8), "RGBA")
bbox = out.getbbox()
pad = 18
bbox = (max(0, bbox[0] - pad), max(0, bbox[1] - pad), min(out.width, bbox[2] + pad), min(out.height, bbox[3] + pad))
out = out.crop(bbox)
out.thumbnail((1100, 1100), Image.LANCZOS)
out_path = os.path.join(proc_dir, "bucks-antlers-logo-cutout.png")
out.save(out_path, optimize=True)
a = np.array(out.getchannel("A"))
print("saved", out_path, out.size, "transparent", round(100 * float((a < 10).mean()), 1), "%", os.path.getsize(out_path) // 1024, "KB")

# Preview on the site background at roughly display size and large.
preview = Image.new("RGB", (900, 400), (16, 11, 6))
large = out.copy(); large.thumbnail((420, 300), Image.LANCZOS)
preview.paste(large, (40, (400 - large.height) // 2), large)
compact = out.copy(); compact.thumbnail((248, 140), Image.LANCZOS)
preview.paste(compact, (560, 130), compact)
preview.save(os.path.join(preview_dir, "antlers-logo-preview.png"))
