#!/usr/bin/env python3
"""Update ?v= versions on every page and the offline-cache version, so visitors get the new scripts.
Run from anywhere: python3 tests/stamp.py"""
import hashlib, pathlib, re

root = pathlib.Path(__file__).resolve().parent.parent
md5 = lambda b: hashlib.md5(b).hexdigest()
assets = {p.name: md5(p.read_bytes())[:8] for p in (root / "assets").glob("*") if p.suffix in (".js", ".css")}

changed = 0
for page in root.rglob("*.html"):
    if any(part in ("tests", "vendor", "node_modules", ".git") for part in page.parts):
        continue
    s = page.read_text(encoding="utf-8")
    n = re.sub(r"/assets/([\w-]+\.(?:js|css))\?v=[0-9a-f]+", lambda m: "/assets/%s?v=%s" % (m.group(1), assets.get(m.group(1), "0")), s)
    if n != s:
        page.write_text(n, encoding="utf-8"); changed += 1

sw = root / "sw.js"
s = sw.read_text(encoding="utf-8")
version = md5("".join(sorted(assets.values())).encode())[:10]
s2 = re.sub(r"const VERSION = '[0-9a-f]+';", "const VERSION = '%s';" % version, s)
s2 = re.sub(r"/assets/([\w-]+\.(?:js|css))\?v=[0-9a-f]+", lambda m: "/assets/%s?v=%s" % (m.group(1), assets.get(m.group(1), "0")), s2)
if s2 != s:
    sw.write_text(s2, encoding="utf-8")
print("pages updated:", changed, "| offline cache version:", version)
