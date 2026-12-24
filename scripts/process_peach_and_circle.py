from PIL import Image
import numpy as np
import cv2, os
from rembg import remove, new_session

root = r"D:\my github project\ecommerce-Bucks-sauce"
orig_dir = os.path.join(root, "public", "images", "originals")
proc_dir = os.path.join(root, "public", "images", "processed")
preview_dir = r"C:\Users\aryan\AppData\Local\Temp\opencode"

sess = new_session("u2netp")

def keep_largest_component(alpha, thresh=16, dilate=5):
    mask = (alpha > thresh).astype(np.uint8)
    n, labels, stats, _ = cv2.connectedComponentsWithStats(mask, 8)
    if n <= 1:
        return alpha
    keep = np.zeros_like(mask)
    idx = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    keep[labels == idx] = 1
    if dilate > 0:
        keep = cv2.dilate(keep, np.ones((dilate, dilate), np.uint8), iterations=1)
    return (alpha * keep).astype(np.uint8)

def process_circle(src, max_out=1000):
    im = Image.open(src).convert("RGB")
    rgb = np.array(im).astype(np.float32)
    lum = rgb.max(axis=2)
    mask = (lum > 36).astype(np.uint8)
    n, labels, stats, _ = cv2.connectedComponentsWithStats(mask, 8)
    idx = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    region = (labels == idx).astype(np.uint8)
    # Fill any interior holes, then slightly soften the boundary.
    region = cv2.morphologyEx(region, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    region = cv2.dilate(region, np.ones((5, 5), np.uint8), iterations=1)
    a = np.clip((lum - 8.0) / 80.0, 0.0, 1.0) * 255.0
    a = (a * region).astype(np.uint8)
    a[a > 230] = 255
    an = a.astype(np.float32) / 255.0
    fg = rgb / np.maximum(an[..., None], 0.2)
    fg = np.clip(fg, 0, 255)
    solid = a >= 245
    fg[solid] = rgb[solid]
    out = Image.fromarray(np.dstack([fg.astype(np.uint8), a]).astype(np.uint8), "RGBA")
    bbox = out.getbbox()
    if bbox:
        pad = 10
        bbox = (max(0, bbox[0] - pad), max(0, bbox[1] - pad), min(out.width, bbox[2] + pad), min(out.height, bbox[3] + pad))
        out = out.crop(bbox)
    out.thumbnail((max_out, max_out), Image.LANCZOS)
    return out

def process_peach(src, max_out=1000):
    im = Image.open(src).convert("RGB")
    W, H = im.size
    rgb = np.array(im).astype(np.float32)
    small = im.copy()
    small.thumbnail((1000, 1000), Image.LANCZOS)
    cut_small = remove(small.convert("RGBA"), session=sess)
    alpha_small = np.array(cut_small.getchannel("A"))
    a = np.array(Image.fromarray(alpha_small).resize((W, H), Image.LANCZOS))
    a = keep_largest_component(a, thresh=16, dilate=5)
    a = np.clip((a.astype(np.float32) - 8.0) * (255.0 / 247.0), 0, 255).astype(np.uint8)
    an = a.astype(np.float32) / 255.0
    bg = np.array((2.0, 2.0, 2.0), dtype=np.float32)
    fg = (rgb - bg[None, None, :] * (1.0 - an[..., None])) / np.maximum(an[..., None], 0.16)
    fg = np.clip(fg, 0, 255)
    solid = a >= 248
    fg[solid] = rgb[solid]
    out = Image.fromarray(np.dstack([fg.astype(np.uint8), a]).astype(np.uint8), "RGBA")
    bbox = out.getbbox()
    if bbox:
        pad = 14
        bbox = (max(0, bbox[0] - pad), max(0, bbox[1] - pad), min(out.width, bbox[2] + pad), min(out.height, bbox[3] + pad))
        out = out.crop(bbox)
    out.thumbnail((max_out, max_out), Image.LANCZOS)
    return out

jobs = [
    (os.path.join(orig_dir, "Gemini_Generated_Image_1ba774492525f569.png"), "orange-circle-cutout.png", "circle"),
    (os.path.join(orig_dir, "peach-whole-original.jpg"), "peach-whole-cutout.png", "peach"),
]
outs = []
for src, name, kind in jobs:
    im = Image.open(src)
    print(name, "src", im.size)
    out = process_circle(src) if kind == "circle" else process_peach(src)
    out_path = os.path.join(proc_dir, name)
    out.save(out_path, optimize=True)
    arr = np.array(out.getchannel("A"))
    print("  ->", out.size, "transparent", round(100 * float((arr < 10).mean()), 1), "%", os.path.getsize(out_path) // 1024, "KB")
    outs.append((name, out))

preview = Image.new("RGB", (1300, 620), (16, 11, 6))
x = 40
for name, out in outs:
    im2 = out.copy()
    im2.thumbnail((440, 500), Image.LANCZOS)
    y = 60 + (500 - im2.height) // 2
    preview.paste(im2, (x, y), im2)
    x += 560
preview.save(os.path.join(preview_dir, "circle-peach-preview.png"))
print("preview saved")
