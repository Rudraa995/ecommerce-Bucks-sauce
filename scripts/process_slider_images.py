from PIL import Image
import numpy as np
import cv2
import os
from rembg import remove, new_session

root = r"D:\my github project\ecommerce-Bucks-sauce"
orig_dir = os.path.join(root, "public", "images", "originals")
proc_dir = os.path.join(root, "public", "images", "processed")
preview_dir = r"C:\Users\aryan\AppData\Local\Temp\opencode"
os.makedirs(proc_dir, exist_ok=True)

sess = new_session("u2netp")


def keep_largest_component(alpha, thresh=16, dilate=7):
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


def rembg_cutout(src, bg_rgb, max_out=1100, pad=18, extra_erode=0):
    im = Image.open(src).convert("RGB")
    W, H = im.size
    rgb = np.array(im).astype(np.float32)
    small = im.copy()
    small.thumbnail((1000, 1000), Image.LANCZOS)
    cut_small = remove(small.convert("RGBA"), session=sess)
    alpha_small = np.array(cut_small.getchannel("A"))
    if extra_erode:
        alpha_small = cv2.erode(alpha_small, np.ones((extra_erode, extra_erode), np.uint8), iterations=1)
    a = np.array(Image.fromarray(alpha_small).resize((W, H), Image.LANCZOS))
    a = keep_largest_component(a, thresh=16, dilate=5)

    # Slight edge cleanup: drop very faint halos, keep smooth antialias.
    a = np.clip((a.astype(np.float32) - 8.0) * (255.0 / 247.0), 0, 255).astype(np.uint8)

    an = a.astype(np.float32) / 255.0
    bg = np.array(bg_rgb, dtype=np.float32)
    # Unmix foreground color from the known background to avoid halos.
    fg = (rgb - bg[None, None, :] * (1.0 - an[..., None])) / np.maximum(an[..., None], 0.16)
    fg = np.clip(fg, 0, 255)
    solid = a >= 248
    fg[solid] = rgb[solid]
    out = Image.fromarray(np.dstack([fg.astype(np.uint8), a]).astype(np.uint8), "RGBA")

    bbox = out.getbbox()
    if bbox:
        bbox = (max(0, bbox[0] - pad), max(0, bbox[1] - pad), min(out.width, bbox[2] + pad), min(out.height, bbox[3] + pad))
        out = out.crop(bbox)

    out.thumbnail((max_out, max_out), Image.LANCZOS)
    return out


def process_circle(src, max_out=1000):
    im = Image.open(src).convert("RGB")
    rgb = np.array(im).astype(np.float32)
    lum = rgb.max(axis=2)
    # Bright orange circle on near black; keep largest component to drop sparkles.
    mask = (lum > 36).astype(np.uint8)
    n, labels, stats, _ = cv2.connectedComponentsWithStats(mask, 8)
    idx = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    region = (labels == idx).astype(np.uint8)
    region = cv2.dilate(region, np.ones((5, 5), np.uint8), iterations=1)
    a = np.clip((lum - 8.0) / 80.0, 0.0, 1.0) * 255.0
    a = (a * region).astype(np.uint8)
    # sharpen solid interior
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


# Sample backgrounds / dimensions first
jobs = [
    ("Gemini_Generated_Image_1bc285ba11308580.png", "jar-peach-chipotle-cutout.png", "rembg", (250, 250, 250)),
    ("Gemini_Generated_Image_4d3723a686fb7507.png", "peach-slice-cutout.png", "rembg", None),
    ("Gemini_Generated_Image_8f9172d8696dbf5c.png", "apple-mascot-cutout.png", "rembg", (2, 2, 2)),
    ("Gemini_Generated_Image_1ba774492525f569.png", "orange-circle-cutout.png", "circle", (0, 0, 0)),
]

outs = []
for orig, out_name, kind, bg in jobs:
    src = os.path.join(orig_dir, orig)
    im = Image.open(src).convert("RGB")
    sample = np.array(im)
    corners = [sample[5, 5], sample[5, -6], sample[-6, 5], sample[-6, -6]]
    print(orig, "size", im.size, "corners", [c.tolist() for c in corners])
    if kind == "rembg":
        if bg is None:
            bg = tuple(int(x) for x in np.mean(corners[:2], axis=0))
            print("  estimated bg", bg)
        out = rembg_cutout(src, bg)
    else:
        out = process_circle(src)
    out_path = os.path.join(proc_dir, out_name)
    out.save(out_path, optimize=True)
    arr = np.array(out.getchannel("A"))
    print(f"  -> {out_name}: {out.size}, transparent={100*(arr<10).mean():.1f}%, size={os.path.getsize(out_path)//1024}KB")
    outs.append((out_name, out))

# Preview on page background
preview = Image.new("RGB", (1600, 900), (16, 11, 6))
x = 40
for name, out in outs:
    im2 = out.copy()
    im2.thumbnail((360, 760), Image.LANCZOS)
    y = 60 + (760 - im2.height) // 2
    preview.paste(im2, (x, y), im2)
    x += 390
preview_path = os.path.join(preview_dir, "slider-cutouts-preview.png")
preview.save(preview_path)
print("preview:", preview_path)
