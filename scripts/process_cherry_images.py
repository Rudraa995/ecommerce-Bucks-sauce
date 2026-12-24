from PIL import Image
import numpy as np
import cv2, os, shutil
from rembg import remove, new_session

root = r"D:\my github project\ecommerce-Bucks-sauce"
orig_dir = os.path.join(root, "public", "images", "originals")
proc_dir = os.path.join(root, "public", "images", "processed")
preview_dir = r"C:\Users\aryan\AppData\Local\Temp\opencode"
downloads = r"C:\Users\aryan\Downloads"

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

def trim_alpha(out, pad=14):
    bbox = out.getbbox()
    if bbox:
        bbox = (max(0, bbox[0] - pad), max(0, bbox[1] - pad), min(out.width, bbox[2] + pad), min(out.height, bbox[3] + pad))
        out = out.crop(bbox)
    return out

def square_alpha(out, pad=12):
    out = trim_alpha(out, pad)
    side = max(out.width, out.height)
    canvas = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    canvas.paste(out, ((side - out.width) // 2, (side - out.height) // 2), out)
    return canvas

def process_transparent_png(src, mode, max_out=1100):
    im = Image.open(src).convert("RGBA")
    arr = np.array(im)
    alpha = keep_largest_component(arr[:, :, 3], thresh=12, dilate=3)
    arr[:, :, 3] = alpha
    out = Image.fromarray(arr, "RGBA")
    if mode == "circle":
        out = square_alpha(out, pad=12)
        out.thumbnail((1000, 1000), Image.LANCZOS)
    else:
        out = trim_alpha(out, pad=14)
        out.thumbnail((max_out, max_out), Image.LANCZOS)
    return out

def rembg_cutout(src, bg_rgb, max_out=1100, pad=16):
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
    bg = np.array(bg_rgb, dtype=np.float32)
    fg = (rgb - bg[None, None, :] * (1.0 - an[..., None])) / np.maximum(an[..., None], 0.16)
    fg = np.clip(fg, 0, 255)
    solid = a >= 248
    fg[solid] = rgb[solid]
    out = Image.fromarray(np.dstack([fg.astype(np.uint8), a]).astype(np.uint8), "RGBA")
    out = trim_alpha(out, pad)
    out.thumbnail((max_out, max_out), Image.LANCZOS)
    return out

sources = [
    ("Gemini_Generated_Image_b6164d42012e7d57.png", "cherry-circle-original.png"),
    ("Gemini_Generated_Image_b6164d42012e7d57(1).png", "cherry-pepper-original.png"),
    ("Gemini_Generated_Image_b6164d42012e7d57(2).png", "cherry-garlic-original.png"),
    ("Gemini_Generated_Image_76cad89702b5dc96.png", "cherry-bottle-original.png"),
]
for src_name, orig_name in sources:
    shutil.copy2(os.path.join(downloads, src_name), os.path.join(orig_dir, orig_name))

jobs = [
    ("cherry-circle-original.png", "cherry-circle-cutout.png", "circle", None),
    ("cherry-pepper-original.png", "cherry-pepper-cutout.png", "alpha", None),
    ("cherry-garlic-original.png", "cherry-garlic-cutout.png", "alpha", None),
    ("cherry-bottle-original.png", "cherry-bottle-cutout.png", "rembg", (255, 255, 255)),
]
outs = []
for orig, name, kind, bg in jobs:
    src = os.path.join(orig_dir, orig)
    print(name)
    if kind == "circle":
        out = process_transparent_png(src, "circle")
    elif kind == "alpha":
        out = process_transparent_png(src, "cutout")
    else:
        out = rembg_cutout(src, bg)
    out_path = os.path.join(proc_dir, name)
    out.save(out_path, optimize=True)
    arr = np.array(out.getchannel("A"))
    print("  ->", out.size, "ratio", round(out.width / out.height, 3), "transparent", round(100 * float((arr < 10).mean()), 1), "%", os.path.getsize(out_path) // 1024, "KB")
    outs.append((name, out))

preview = Image.new("RGB", (1500, 700), (16, 11, 6))
x = 30
for name, out in outs:
    im2 = out.copy()
    im2.thumbnail((330, 580), Image.LANCZOS)
    y = 60 + (580 - im2.height) // 2
    preview.paste(im2, (x, y), im2)
    x += 365
preview.save(os.path.join(preview_dir, "cherry-cutouts-preview.png"))
print("preview saved")
