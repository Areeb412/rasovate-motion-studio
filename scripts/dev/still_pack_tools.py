#!/usr/bin/env python3
"""B6 (S9) Still Mode helper: builds LinkedIn multi-page PDF and a labeled contact sheet PNG using Pillow."""
import argparse
import math
import os
from PIL import Image, ImageDraw


def build_pdf(pngs: list[str], out_pdf: str) -> None:
    imgs = [Image.open(p).convert("RGB") for p in pngs]
    if not imgs:
        raise SystemExit("no PNG files provided for PDF")
    os.makedirs(os.path.dirname(os.path.abspath(out_pdf)), exist_ok=True)
    imgs[0].save(out_pdf, "PDF", resolution=150.0, save_all=True, append_images=imgs[1:])
    print(f"PDF wrote {out_pdf} ({len(imgs)} pages)")


def build_contact_sheet(pngs: list[str], out_png: str, cols: int = 4, thumb_w: int = 360) -> None:
    imgs = [Image.open(p).convert("RGB") for p in pngs]
    if not imgs:
        raise SystemExit("no PNG files provided for contact sheet")
    cols = max(1, min(cols, len(imgs)))
    rows = math.ceil(len(imgs) / cols)
    pad = 24
    label_h = 34
    aspect = imgs[0].height / max(1, imgs[0].width)
    thumb_h = int(round(thumb_w * aspect))

    sheet_w = pad + cols * (thumb_w + pad)
    sheet_h = pad + rows * (thumb_h + label_h + pad)
    canvas = Image.new("RGB", (sheet_w, sheet_h), (15, 23, 42))
    draw = ImageDraw.Draw(canvas)

    for idx, (im, src_path) in enumerate(zip(imgs, pngs)):
        r = idx // cols
        c = idx % cols
        x = pad + c * (thumb_w + pad)
        y = pad + r * (thumb_h + label_h + pad)
        resized = im.resize((thumb_w, thumb_h), Image.Resampling.LANCZOS)
        canvas.paste(resized, (x, y))
        draw.rectangle([x - 1, y - 1, x + thumb_w, y + thumb_h], outline=(100, 116, 139), width=2)
        caption = f"#{idx + 1:02d}  {os.path.basename(src_path)}"
        draw.text((x + 6, y + thumb_h + 8), caption, fill=(241, 245, 249))

    os.makedirs(os.path.dirname(os.path.abspath(out_png)), exist_ok=True)
    canvas.save(out_png, "PNG")
    print(f"CONTACT SHEET wrote {out_png} ({sheet_w}x{sheet_h}, {len(imgs)} tiles)")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--pdf", help="Output LinkedIn multi-page PDF path")
    ap.add_argument("--contact", help="Output contact sheet PNG path")
    ap.add_argument("--cols", type=int, default=4)
    ap.add_argument("--thumb-w", type=int, default=360)
    ap.add_argument("pngs", nargs="+")
    args = ap.parse_args()
    if args.pdf:
        build_pdf(args.pngs, args.pdf)
    if args.contact:
        build_contact_sheet(args.pngs, args.contact, cols=args.cols, thumb_w=args.thumb_w)


if __name__ == "__main__":
    main()
