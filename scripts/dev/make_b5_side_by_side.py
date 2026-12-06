"""Build B5 3D, Character Story & Presenter side-by-side evidence PNGs (evidence_2026-12-06/ms_b5_<id>.png).

Usage: .venv-cutout/bin/python -I scripts/dev/make_b5_side_by_side.py <stills_dir> <refs_dir> <evidence_dir>
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

REF_MAP = {
    "clay-diorama": ("sheet9_07-12_illustrated_3d.jpg", 1, 0, "Ref #08 Clay Diorama (3D)"),
    "exploded-view": ("sheet9_07-12_illustrated_3d.jpg", 1, 1, "Ref #11 Exploded View (3D)"),
    "low-poly-atlas": ("sheet9_07-12_illustrated_3d.jpg", 2, 1, "Ref #12 Low-Poly Atlas (3D)"),
    "size-lineup": ("sheet8_13-18_3d.jpg", 0, 0, "Ref #13 Size Lineup (3D)"),
    "data-city": ("sheet8_13-18_3d.jpg", 1, 0, "Ref #14 Data City (3D)"),
    "iso-cutaway": ("sheet8_13-18_3d.jpg", 0, 1, "Ref #16 Iso Cutaway (3D)"),
    "globe-arcs": ("sheet8_13-18_3d.jpg", 1, 1, "Ref #17 Globe Arcs (3D)"),
    "physics-toybox": ("sheet8_13-18_3d.jpg", 2, 1, "Ref #18 Physics Toybox (3D)"),
    "product-turntable": ("sheet7_19-24_3d_handdrawn.jpg", 2, 0, "Ref #21 Product Turntable (3D)"),
    "veos-diorama": ("sheet8_13-18_3d.jpg", 0, 1, "VEOS 3D Iso Diorama"),
    "shadow-puppets": ("sheet1_55-60_edit_overlay_character.jpg", 0, 1, "Ref #58 Shadow Puppets"),
    "visual-novel": ("sheet1_55-60_edit_overlay_character.jpg", 1, 1, "Ref #59 Visual Novel"),
    "rubber-hose": ("sheet1_55-60_edit_overlay_character.jpg", 2, 1, "Ref #60 Rubber Hose Reel"),
    "flat-cartoon": (None, 0, 0, "Notion Part 5: Flat Cartoon"),
    "presenter-host": (None, 0, 0, "RF-F028: Stock Host Presenter"),
    "presenter-mascot": (None, 0, 0, "RF-F029: Mascot Presenter"),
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

    for cid, (sheet_name, col, row, ref_label) in REF_MAP.items():
        pa = stills_dir / f"{cid}_a.png"
        pb = stills_dir / f"{cid}_b.png"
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
            d.text((28, ph // 2 - 20), f"{ref_label}\n(Original Vector + Lip-Sync)", fill=(180, 195, 220), font=font)

        canvas = Image.new("RGB", (pw * 3 + pad * 4, ph + header + pad * 2), (18, 20, 26))
        draw = ImageDraw.Draw(canvas)
        panels = [
            (ref_label, ref_panel),
            (f"Ours ({cid}) — Motion A", fit_box(im_a, pw, ph)),
            (f"Ours ({cid}) — Motion B", fit_box(im_b, pw, ph)),
        ]
        for i, (title, panel) in enumerate(panels):
            x = pad + i * (pw + pad)
            draw.text((x + 4, 16), title[:36], fill=(240, 244, 250), font=font)
            canvas.paste(panel, (x, header))

        out_path = out_dir / f"ms_b5_{cid}.png"
        canvas.save(out_path)
        print(f"wrote {out_path}")


if __name__ == "__main__":
    main()
