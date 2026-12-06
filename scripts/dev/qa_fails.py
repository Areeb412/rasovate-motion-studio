"""Print a job's failing QA checks and per-stage times (dev helper).
Usage: python3 scripts/dev/qa_fails.py jobs/<client>/<job>/qa.json   (state.json next to it is read too)"""
import json
import os
import sys

qa_path = sys.argv[1]
q = json.load(open(qa_path))
print("pass:", q["pass"], "checks:", len(q["checks"]))
for c in q["checks"]:
    if not c["pass"]:
        print(f"FAIL {c['name']} beat={c.get('beat')} value={c.get('value')} :: {c.get('detail')}")
state = os.path.join(os.path.dirname(qa_path), "state.json")
if os.path.exists(state):
    s = json.load(open(state))
    print("stage seconds:", {k: round(v.get("ms", 0) / 1000, 1) for k, v in s["stages"].items()})
