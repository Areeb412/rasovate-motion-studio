"""Cut-out (background removal) with rembg + BiRefNet-general-lite (MIT), CPU.

Usage: .venv-cutout/bin/python -I scripts/cutout.py <in_image> <out_png>
Prints JSON: {"out": ..., "w": .., "h": .., "alpha_coverage": 0..1, "ms": ..}
"""
import json
import os
import sys
import time

from PIL import Image
from rembg import new_session, remove


def main() -> None:
    src, dst = sys.argv[1], sys.argv[2]
    t0 = time.time()
    session = new_session(os.environ.get("MS_CUTOUT_MODEL", "birefnet-general-lite"))
    im = Image.open(src).convert("RGBA")
    out = remove(im, session=session)
    out.save(dst)
    alpha = out.getchannel("A")
    hist = alpha.histogram()
    covered = sum(hist[16:]) / max(1, out.width * out.height)
    print(json.dumps({"out": dst, "w": out.width, "h": out.height, "alpha_coverage": round(covered, 3), "ms": int((time.time() - t0) * 1000)}))


if __name__ == "__main__":
    main()
