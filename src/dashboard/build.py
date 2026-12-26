#!/usr/bin/env python3
"""Build the single-file dashboard from the sources in this folder.

  python3 src/dashboard/build.py          write Dashboard/openEDF_Dashboard_v0.8.html
  python3 src/dashboard/build.py --check  fail if the committed file is out of date

Uses only the Python standard library. The sample data comes from Dashboard/.
"""
import base64, hashlib, json, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
TARGET = ROOT / "Dashboard" / "openEDF_Dashboard_v0.8.html"
SAMPLE = ROOT / "Dashboard" / "EDF_Sample_Factory_v0.5.csv"


def read(path):
    return path.read_bytes().decode("utf-8")


def put(text, marker, value):
    if text.count(marker) != 1:
        sys.exit(f"Expected exactly one {marker}, found {text.count(marker)}")
    return text.replace(marker, value)


def compact(path):
    return json.dumps(json.loads(read(path)), ensure_ascii=False, separators=(",", ":"))


def build():
    sample = read(SAMPLE).lstrip("\ufeff").replace("\r\n", "\n")
    app = read(HERE / "app.js")
    app = put(app, "/*@SEED_MODEL@*/", compact(HERE / "seed-model.json"))
    app = put(app, "/*@TYPE_ICONS@*/", compact(HERE / "type-icons.json"))
    app = put(app, "/*@SAMPLE_CSV@*/", json.dumps(sample, ensure_ascii=False))
    if "</script" in app.lower():
        sys.exit("A closing script tag in the sources or data would break the page")
    digest = base64.b64encode(hashlib.sha256(app.encode("utf-8")).digest()).decode()
    page = read(HERE / "index.template.html")
    page = put(page, "@LICENSE@", read(ROOT / "LICENSE.txt"))
    page = put(page, "@STYLE_CSS@", read(HERE / "style.css"))
    page = put(page, "@SCRIPT_HASH@", digest)
    page = put(page, "@APP_JS@", app)
    return page.encode("utf-8")


if __name__ == "__main__":
    data = build()
    if "--check" in sys.argv:
        if TARGET.read_bytes() != data:
            sys.exit("Dashboard is out of date. Run: python3 src/dashboard/build.py")
        print("Dashboard matches its sources.")
    else:
        TARGET.write_bytes(data)
        print(f"Wrote {TARGET.relative_to(ROOT)} ({len(data):,} bytes)")
