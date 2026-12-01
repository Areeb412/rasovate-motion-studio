#!/usr/bin/env bash
# Strip CR from tracked-source text files (files staged from Windows can arrive with CRLF).
cd "$(dirname "${BASH_SOURCE[0]}")/../.."
find src scripts install tests contracts packs parts skills fonts -type f \( -name '*.sh' -o -name '*.ts' -o -name '*.tsx' -o -name '*.py' -o -name '*.json' -o -name '*.md' -o -name '*.lock' \) 2>/dev/null \
  | xargs -r grep -lI $'\r' 2>/dev/null | xargs -r sed -i 's/\r$//'
for f in *.json *.ts *.md Dockerfile NOTICE .gitignore .gitattributes; do [ -f "$f" ] && grep -qI $'\r' "$f" && sed -i 's/\r$//' "$f"; done
exit 0
