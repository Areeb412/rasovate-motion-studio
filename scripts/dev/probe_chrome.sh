#!/usr/bin/env bash
# Does Chrome load pages over a local HTTP server? (how Remotion serves the bundle)
env | grep -iE 'proxy' || echo "no proxy env"
B=node_modules/.remotion/chrome-for-testing/158.0.8127.2/linux64/chrome-linux64/chrome
mkdir -p /tmp/www && echo '<html><body style="background:#0f0"><p>http ok</p></body></html>' > /tmp/www/index.html
python3 -m http.server 9555 --bind 127.0.0.1 --directory /tmp/www >/dev/null 2>&1 &
srv=$!; sleep 1
curl -s -m 3 http://127.0.0.1:9555/ | head -c 60; echo
for u in http://127.0.0.1:9555/ http://localhost:9555/; do
  rm -f /tmp/shot.png; s=$(date +%s.%N)
  timeout 40 "$B" --headless=new --no-sandbox --use-angle=swiftshader --enable-unsafe-swiftshader --screenshot=/tmp/shot.png --window-size=200,200 "$u" >/dev/null 2>&1
  printf '[%s] rc=%s %.1fs png=%s\n' "$u" "$?" "$(echo "$(date +%s.%N) - $s" | bc)" "$([ -s /tmp/shot.png ] && echo yes || echo no)"
done
kill $srv
