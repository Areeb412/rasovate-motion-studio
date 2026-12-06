"""Build B4 Shorts Format side-by-side evidence PNGs (evidence_2026-12-06/ms_shorts_<format>.png).

Usage: .venv-cutout/bin/python -I scripts/dev/make_b4_side_by_side.py <stills_dir> <refs_dir> <evidence_dir>
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

# Map each B4 Shorts format to (sheet_filename | None, col, row, ref_label)
REF_MAP = {
    "timeline-rail": ("sheet6_25-30_illustrated_data.jpg", 0, 1, "Ref #28 Timeline Rail"),
    "isotype": ("sheet6_25-30_illustrated_data.jpg", 1, 1, "Ref #29 Isotype"),
    "market-tape": ("sheet4_37-42_data_shorts.jpg", 0, 0, "Ref #37 Market Tape"),
    "quiz-countdown": ("sheet4_37-42_data_shorts.jpg", 1, 0, "Ref #38 Quiz Countdown"),
    "top5-countdown": ("sheet4_37-42_data_shorts.jpg", 2, 0, "Ref #39 Top 5 Countdown"),
    "tier-list": ("sheet4_37-42_data_shorts.jpg", 0, 1, "Ref #40 Tier List"),
    "chat-story": ("sheet4_37-42_data_shorts.jpg", 1, 1, "Ref #41 Chat Story"),
    "versus-split": ("sheet4_37-42_data_shorts.jpg", 2, 1, "Ref #42 Versus Split"),
    "myth-or-fact": ("sheet3_43-48_shorts_formats.jpg", 0, 0, "Ref #43 Myth or Fact"),
    "recipe-steps": ("sheet3_43-48_shorts_formats.jpg", 1, 0, "Ref #44 Recipe Steps"),
    "live-leaderboard": (None, 0, 0, "Notion Part 7 Live Leaderboard"),
}


def crop_sheet_card(sheet_path: Path, col: int, row: int) -> Image.Image:
    im = Image.open(sheet_path).convert("RGB")
    w, h = im.size
    top_margin = int(h * 0.105)
    grid_h = h - top_margin - int(h * 0.03)
    cell_w = w // 3
    cell_h = grid_h // 2
    x0 = col * cell_w + int(cell_w * 0.08)
    y0 = top_margin + row * cell_h + int(cell_h * 0.025)
    x1 = (col + 1) * cell_w - int(cell_w * 0.08)
    y1 = top_margin + row * cell_h + int(cell_h * 0.44)
    return im.crop((x0, y0, x1, y1))


def fit_box(im: Image.Image, target_w: int, target_h: int) -> Image.Image:
    im = im.convert("RGB")
    im.thumbnail((target_w, target_h), Image.Resampling.LANCZOS)
    canvas = Image.new("RGB", (target_w, target_h), (24, 26, 32))
    canvas.paste(im, ((target_w - im.width) // 2, (target_h - im.height) // 2))
    return canvas


def main() -> None:
    stills_dir = Path(sys.argv[1])
    refs_dir = Path(sys.argv[2])
    out_dir = Path(sys.argv[3])
    out_dir.mkdir(parents=True, exist_ok=True)

    try:
        font = ImageFont.truetype("/home/areeb/projects/rasovate-motion-studio/public/fonts/Inter-Var.ttf", 21)
    except Exception:
        font = ImageFont.load_default()

    for fmt, (sheet_name, col, row, ref_label) in REF_MAP.items():
        pa = stills_dir / f"{fmt}_a.png"
        pb = stills_dir / f"{fmt}_b.png"
        if not pa.exists() or not pb.exists():
            continue
        im_a = Image.open(pa).convert("RGB")
        im_b = Image.open(pb).convert("RGB")
        pw, ph, pad, header = 420, 746, 20, 56
        if sheet_name:
            ref_panel = fit_box(crop_sheet_card(refs_dir / sheet_name, col, row), pw, ph)
        else:
            ref_panel = Image.new("RGB", (pw, ph), (20, 24, 34))
            d = ImageDraw.Draw(ref_panel)
            d.text((32, ph // 2 - 20), "Notion Part 7 Spec:\nLive Leaderboard\n(Animated Ranked Bars)", fill=(180, 195, 220), font=font)

        canvas = Image.new("RGB", (pw * 3 + pad * 4, ph + header + pad * 2), (18, 20, 26))
        draw = ImageDraw.Draw(canvas)
        panels = [
            (ref_label, ref_panel),
            (f"Ours ({fmt}) — Build", fit_box(im_a, pw, ph)),
            (f"Ours ({fmt}) — Reveal", fit_box(im_b, pw, ph)),
        ]
        for i, (title, panel) in enumerate(panels):
            x = pad + i * (pw + pad)
            draw.text((x + 4, 16), title[:36], fill=(240, 244, 250), font=font)
            canvas.paste(panel, (x, header))

        out_path = out_dir / f"ms_shorts_{fmt}.png"
        canvas.save(out_path)
        print(f"wrote {out_path}")


if __name__ == "__main__":
    main()
