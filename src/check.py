#!/usr/bin/env python3
"""Checks run on every pull request. Uses only the Python standard library."""
import csv, json, re, subprocess, sys
import xml.etree.ElementTree as ET
from pathlib import Path
from urllib.parse import unquote

ROOT = Path(__file__).resolve().parent.parent
errors = []

run = subprocess.run([sys.executable, str(ROOT / "src/dashboard/build.py"), "--check"], capture_output=True, text=True)
if run.returncode:
    errors.append((run.stdout + run.stderr).strip())

views = ROOT / "Function_Views"
with (views / "Register/EDF_Function_Index_v0.2.csv").open(encoding="utf-8-sig", newline="") as f:
    functions = [row["Prefix"] for row in csv.DictReader(f)]
expected = {f"{p}_{v}_Delivery_Factory_Process_v0.2.svg" for p in functions for v in ("Overview", "L1", "L2", "L3", "L4")}
found = {p.name for p in (views / "SVG").glob("*.svg")}
for name in sorted(expected ^ found):
    errors.append(f"Function_Views/SVG: {'missing' if name in expected else 'unexpected'} {name}")

for path in [*(views / "SVG").glob("*.svg"), *(views / "DrawIO").glob("*.drawio")]:
    try:
        root = ET.parse(path).getroot()
    except ET.ParseError as e:
        errors.append(f"{path.relative_to(ROOT)}: not well-formed ({e})")
        continue
    if path.suffix == ".svg" and any(el.tag.split("}")[-1].lower() in ("script", "foreignobject") for el in root.iter()):
        errors.append(f"{path.relative_to(ROOT)}: scripts are not allowed in worksheets")

with (views / "Register/EDF_Element_Register_v0.2.csv").open(encoding="utf-8-sig", newline="") as f:
    ids = [row["ID"] for row in csv.DictReader(f)]
if len(ids) != len(set(ids)):
    errors.append("Element register: duplicate IDs")
for i in ids:
    if i.split("-")[0] not in functions:
        errors.append(f"Element register: {i} has an unknown function prefix")

for path in ROOT.rglob("*.json"):
    if ".git" not in path.parts:
        try:
            json.loads(path.read_text(encoding="utf-8-sig"))
        except ValueError as e:
            errors.append(f"{path.relative_to(ROOT)}: {e}")

for path in ROOT.rglob("*.md"):
    if ".git" in path.parts:
        continue
    for link in re.findall(r"\]\(([^)\s]+)\)", path.read_text(encoding="utf-8")):
        target = unquote(link.split("#")[0])
        if target and not re.match(r"[a-z]+:", target) and not (path.parent / target).exists():
            errors.append(f"{path.relative_to(ROOT)}: broken link {link}")

if errors:
    print("\n".join(errors))
    sys.exit(f"{len(errors)} problem(s) found")
print(f"All checks passed: {len(found)} worksheets, {len(ids)} elements.")
