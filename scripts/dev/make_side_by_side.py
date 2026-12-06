"""Build B3 side-by-side evidence PNGs (evidence_2026-12-06/ms_<pack>.png) and a shuffled blind-test HTML page.

Usage: .venv-cutout/bin/python -I scripts/dev/make_side_by_side.py <stills_dir> <refs_dir> <evidence_dir>
"""
import hashlib
import json
import os
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

# Map each B3 pack to (sheet_filename, col 0..2, row 0..1, reference_label) where a reference sheet card exists.
REF_MAP = {
    "blueprint": ("sheet7_19-24_3d_handdrawn.jpg", 2, 1, "Ref #24 Blueprint"),
    "flat-illustrated": ("sheet9_07-12_illustrated_3d.jpg", 0, 0, "Ref #07 Pop Info / Flat"),
    "editorial-swiss": ("sheet5_31-36_illustrated_retro_data.jpg", 0, 1, "Ref #34 Swiss Grid"),
    "paper-collage": ("sheet6_25-30_illustrated_data.jpg", 0, 0, "Ref #25 Zine / Paper Collage"),
    "tech": ("sheet5_31-36_illustrated_retro_data.jpg", 2, 0, "Ref #33 Terminal / Tech"),
    "bouncy": ("sheet7_19-24_3d_handdrawn.jpg", 1, 1, "Ref #23 Marker / Bouncy"),
    "neon-glow": ("sheet7_19-24_3d_handdrawn.jpg", 1, 0, "Ref #20 Synth / Neon Glow"),
    "bold-kinetic": ("sheet6_25-30_illustrated_data.jpg", 1, 0, "Ref #26 Comic / Bold Kinetic"),
    "minimalistic": ("sheet6_25-30_illustrated_data.jpg", 1, 1, "Ref #29 Isotype / Minimalistic"),
    "glossy-3d-ui": ("sheet7_19-24_3d_handdrawn.jpg", 2, 0, "Ref #21 Studio / Glossy 3D UI"),
    "neon-node-graph": ("sheet5_31-36_illustrated_retro_data.jpg", 1, 1, "Ref #35 Dark Data / Node-Graph"),
}


def crop_sheet_card(sheet_path: Path, col: int, row: int) -> Image.Image:
    im = Image.open(sheet_path).convert("RGB")
    w, h = im.size
    # Sheet layout: header ~11% top, 3 columns, 2 rows of cards with margins; card preview is upper ~56% of each card cell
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
    blind_dir = out_dir / "blind_assets"
    blind_dir.mkdir(parents=True, exist_ok=True)

    try:
        font = ImageFont.truetype("/home/areeb/projects/rasovate-motion-studio/public/fonts/Inter-Var.ttf", 21)
    except Exception:
        font = ImageFont.load_default()

    blind_items = []
    for pack, (sheet_name, col, row, ref_label) in REF_MAP.items():
        pa = stills_dir / f"{pack}_a.png"
        pb = stills_dir / f"{pack}_b.png"
        if not pa.exists() or not pb.exists():
            continue
        ref_im = crop_sheet_card(refs_dir / sheet_name, col, row)
        im_a = Image.open(pa).convert("RGB")
        im_b = Image.open(pb).convert("RGB")

        # Assemble 3-panel strip: [Reference crop] | [Ours: Hook beat] | [Ours: Signature beat]
        pw, ph, pad, header = 420, 746, 20, 56
        canvas = Image.new("RGB", (pw * 3 + pad * 4, ph + header + pad * 2), (18, 20, 26))
        draw = ImageDraw.Draw(canvas)
        panels = [
            (ref_label, fit_box(ref_im, pw, ph)),
            (f"Ours ({pack}) — Hook", fit_box(im_a, pw, ph)),
            (f"Ours ({pack}) — Visual", fit_box(im_b, pw, ph)),
        ]
        for i, (title, panel) in enumerate(panels):
            x = pad + i * (pw + pad)
            draw.text((x + 4, 16), title[:36], fill=(240, 244, 250), font=font)
            canvas.paste(panel, (x, header))

        out_path = out_dir / f"ms_{pack}.png"
        canvas.save(out_path)
        print(f"wrote {out_path}")

        # Save blind test pair (deterministic shuffle by sha256)
        ours_file = f"{pack}_ours.png"
        ref_file = f"{pack}_ref.png"
        fit_box(im_b, pw, ph).save(blind_dir / ours_file)
        fit_box(ref_im, pw, ph).save(blind_dir / ref_file)
        flip = int(hashlib.sha256(pack.encode()).hexdigest(), 16) % 2 == 1
        blind_items.append({
            "pack": pack,
            "left": f"blind_assets/{ref_file if flip else ours_file}",
            "right": f"blind_assets/{ours_file if flip else ref_file}",
            "ours_side": "right" if flip else "left",
        })

    # Write self-contained blind-test HTML page (target >= 3/5 viewers rating ours "same or better" per pack)
    html = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<title>Motion Studio B3 — Blind Visual Comparison (5 Viewers)</title>
<style>
  body {{ font-family: system-ui, -apple-system, sans-serif; background: #11131a; color: #f2f4f8; margin: 0; padding: 24px; }}
  h1 {{ margin: 0 0 8px; }} .sub {{ color: #9ca4b8; margin-bottom: 24px; }}
  .card {{ background: #1a1d28; border-radius: 14px; padding: 20px; margin-bottom: 24px; }}
  .row {{ display: flex; gap: 24px; align-items: flex-start; flex-wrap: wrap; }}
  figure {{ margin: 0; text-align: center; }} img {{ width: 320px; border-radius: 10px; border: 2px solid #2b3042; }}
  .btns {{ margin-top: 14px; display: flex; gap: 10px; flex-wrap: wrap; }}
  button {{ padding: 10px 16px; border-radius: 8px; border: 1px solid #3c4257; background: #242938; color: #fff; cursor: pointer; font-weight: 600; }}
  button.active {{ background: #2563eb; border-color: #60a5fa; }}
  #summary {{ background: #162238; padding: 18px; border-radius: 12px; display: none; white-space: pre-wrap; font-family: monospace; }}
</style>
</head>
<body>
<h1>Motion Studio B3 — Blind Test (A vs B, Shuffled)</h1>
<p class="sub">Pick which side looks stronger (or "Same") for each pair. Click "Reveal &amp; Score" when done. Target: &ge; 3/5 viewers rating ours "same or better" per pack.</p>
<div id="app"></div>
<button id="reveal" style="background:#10b981;border:none;font-size:16px;padding:12px 24px;">Reveal &amp; Score</button>
<pre id="summary"></pre>
<script>
const ITEMS = {json.dumps(blind_items, indent=2)};
const votes = {{}};
const app = document.getElementById('app');
ITEMS.forEach((it, idx) => {{
  const d = document.createElement('div');
  d.className = 'card';
  d.innerHTML = `<h3>Pair #${{idx + 1}}</h3>
    <div class="row">
      <figure><img src="${{it.left}}" alt="Option A"/><figcaption>Option A</figcaption></figure>
      <figure><img src="${{it.right}}" alt="Option B"/><figcaption>Option B</figcaption></figure>
    </div>
    <div class="btns" data-pack="${{it.pack}}">
      <button data-v="left">A is better</button>
      <button data-v="same">Same quality</button>
      <button data-v="right">B is better</button>
    </div>`;
  d.querySelectorAll('button').forEach(b => b.onclick = () => {{
    d.querySelectorAll('button').forEach(x => x.classList.remove('active'));
    b.classList.add('active');
    votes[it.pack] = b.dataset.v;
  }});
  app.appendChild(d);
}});
document.getElementById('reveal').onclick = () => {{
  let ok = 0;
  const lines = ITEMS.map(it => {{
    const v = votes[it.pack] || 'unvoted';
    const oursGood = v === 'same' || v === it.ours_side;
    if (oursGood) ok++;
    return `${{it.pack.padEnd(18)}} ours=${{it.ours_side.padEnd(5)}} vote=${{v.padEnd(7)}} -> ${{oursGood ? 'SAME OR BETTER' : 'BEHIND'}}`;
  }});
  const s = document.getElementById('summary');
  s.style.display = 'block';
  s.textContent = `Score: ${{ok}}/${{ITEMS.length}} packs rated same or better\\n\\n` + lines.join('\\n');
}};
</script>
</body>
</html>
"""
    (out_dir / "blind_test.html").write_text(html, encoding="utf-8")
    print(f"wrote {out_dir / 'blind_test.html'} ({len(blind_items)} pairs)")


if __name__ == "__main__":
    main()
