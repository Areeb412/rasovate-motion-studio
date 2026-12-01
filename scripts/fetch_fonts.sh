#!/usr/bin/env bash
# Fetch open-licence (OFL) fonts into public/fonts at a pinned google/fonts commit.
# First run writes fonts/SOURCES.lock (sha256) and fonts/SOURCES.md; later runs verify against the lock.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
GF_COMMIT="3be84ecb1cb6f259e6766badc72d86fcb28f5232"
BASE="https://raw.githubusercontent.com/google/fonts/$GF_COMMIT"
FONTS=(
  "ofl/inter/Inter[opsz,wght].ttf|Inter-Var.ttf"
  "ofl/inter/Inter-Italic[opsz,wght].ttf|Inter-Italic-Var.ttf"
  "ofl/instrumentserif/InstrumentSerif-Regular.ttf|InstrumentSerif-Regular.ttf"
  "ofl/instrumentserif/InstrumentSerif-Italic.ttf|InstrumentSerif-Italic.ttf"
  "ofl/spacegrotesk/SpaceGrotesk[wght].ttf|SpaceGrotesk-Var.ttf"
  "ofl/jetbrainsmono/JetBrainsMono[wght].ttf|JetBrainsMono-Var.ttf"
  "ofl/notosans/NotoSans[wdth,wght].ttf|NotoSans-Var.ttf"
  "ofl/notosansdevanagari/NotoSansDevanagari[wdth,wght].ttf|NotoSansDevanagari-Var.ttf"
  "ofl/caveat/Caveat[wght].ttf|Caveat-Var.ttf"
  "ofl/fredoka/Fredoka[wdth,wght].ttf|Fredoka-Var.ttf"
  "ofl/anton/Anton-Regular.ttf|Anton-Regular.ttf"
)
mkdir -p public/fonts fonts/licences
LOCK=fonts/SOURCES.lock
NEW_LOCK=$( [[ -f $LOCK ]] && echo 0 || echo 1 )
enc() { python3 -c "import sys,urllib.parse;print(urllib.parse.quote(sys.argv[1]))" "$1"; }
for spec in "${FONTS[@]}"; do
  IFS='|' read -r src dst <<<"$spec"
  out="public/fonts/$dst"
  if [[ ! -f "$out" ]]; then curl -fsSL -o "$out" "$BASE/$(enc "$src")"; fi
  fam_dir=$(dirname "$src"); lic="fonts/licences/$(basename "$fam_dir")-OFL.txt"
  [[ -f "$lic" ]] || curl -fsSL -o "$lic" "$BASE/$fam_dir/OFL.txt"
  sum=$(sha256sum "$out" | cut -d' ' -f1)
  if [[ $NEW_LOCK -eq 1 ]]; then echo "$sum  $dst  $BASE/$src" >> "$LOCK"
  else grep -q "^$sum  $dst " "$LOCK" || { echo "font hash mismatch: $dst" >&2; exit 1; }; fi
done
if [[ $NEW_LOCK -eq 1 ]]; then
  { echo "# Font sources"; echo; echo "All fonts: SIL Open Font License 1.1 (licence text in fonts/licences/). Pinned google/fonts commit \`$GF_COMMIT\`."; echo;
    echo "| File | SHA-256 | Source URL | Licence |"; echo "|---|---|---|---|";
    while read -r s f u; do echo "| $f | \`$s\` | $u | OFL-1.1 |"; done < "$LOCK"; } > fonts/SOURCES.md
fi
echo "fonts ok ($(wc -l < "$LOCK") files)"
