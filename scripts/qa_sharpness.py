"""Text sharpness check (doc 29 s7 "Blur"): Laplacian variance and edge-rise width on a text box.

Usage: python scripts/qa_sharpness.py <png> <x0> <y0> <x1> <y1> [--video mp4 --frame N] [--crop out.png]
Edge-rise width = median number of pixels for luminance to go 10%->90% across strong horizontal edges.
Native live-text renders give ~1-2 px; blurred/upscaled text gives >3 px.
Dependencies: numpy + Pillow (already in the cut-out venv via rembg).
"""
import io
import json
import subprocess
import sys

import numpy as np
from PIL import Image


def gray(img: Image.Image) -> np.ndarray:
    return np.asarray(img.convert("L"), dtype=np.float64)


def laplacian_var(g: np.ndarray) -> float:
    lap = -4 * g[1:-1, 1:-1] + g[:-2, 1:-1] + g[2:, 1:-1] + g[1:-1, :-2] + g[1:-1, 2:]
    return float(lap.var())


def edge_rise(g: np.ndarray) -> tuple[float | None, int]:
    widths = []
    for row in g[:: max(1, g.shape[0] // 60)]:
        d = np.diff(row)
        for i in np.where(np.abs(d) > 40)[0]:
            lo, hi = max(0, i - 6), min(len(row) - 1, i + 7)
            seg = row[lo:hi + 1]
            a, b = seg.min(), seg.max()
            if b - a < 80:
                continue
            n = (seg - a) / (b - a)
            if row[hi] < row[lo]:
                n = 1 - n
            t10 = int(np.argmax(n >= 0.1))
            t90 = int(np.argmax(n >= 0.9))
            if t90 >= t10:
                widths.append(t90 - t10 + 1)
    return (float(np.median(widths)) if widths else None), len(widths)


def metrics(g: np.ndarray) -> dict:
    er, n = edge_rise(g)
    return {"laplacian_var": round(laplacian_var(g), 1), "edge_rise_px": er, "edges": n}


def main() -> None:
    a = sys.argv[1:]
    png, x0, y0, x1, y1 = a[0], *map(int, a[1:5])
    img = Image.open(png)
    box = img.crop((x0, y0, x1, y1))
    out = {"png": png, "box": [x0, y0, x1, y1], "size": list(img.size), "still": metrics(gray(box))}
    if "--video" in a:
        mp4 = a[a.index("--video") + 1]
        fr = int(a[a.index("--frame") + 1])
        raw = subprocess.run(
            ["ffmpeg", "-loglevel", "error", "-i", mp4, "-vf", f"select=eq(n\\,{fr})", "-vframes", "1", "-f", "image2pipe", "-vcodec", "png", "-"],
            capture_output=True, check=True,
        ).stdout
        v = Image.open(io.BytesIO(raw))
        out["video_size"] = list(v.size)
        out["video_frame"] = metrics(gray(v.crop((x0, y0, x1, y1))))
    if "--crop" in a:
        box.save(a[a.index("--crop") + 1])
    print(json.dumps(out))


if __name__ == "__main__":
    main()
