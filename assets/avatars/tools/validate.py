#!/usr/bin/env python3
"""Check the avatar set: python3 assets/avatars/tools/validate.py

- manifest.json parses and every entry has id, name, slot, file, order and a valid unlock rule;
- every file named in the manifest exists and every SVG in the folder is named in the manifest;
- every SVG parses, uses the 240 x 240 canvas, and has no raster, text, script or external reference;
- element ids are unique across all files, so SVGs can be inlined in one page;
- sample outfits name existing items, one per slot.
"""
import json
import os
import re
import sys
import xml.etree.ElementTree as ET

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
RULES = {"free": [], "lessons": ["count"], "checkpoint": ["lesson"], "streak": ["days"],
         "chatgpt_note": [], "topic": ["topic", "lessons"], "milestone": ["milestone"]}
MAX_BYTES = 6000
errors = []


def err(msg):
    errors.append(msg)


with open(os.path.join(ROOT, "manifest.json"), encoding="utf-8") as f:
    m = json.load(f)

slots = {s["id"]: s for s in m["slots"]}
entries = m["bases"] + m["items"]
ids, files = set(), set()
for e in entries:
    for key in ("id", "name", "slot", "file", "order", "unlock"):
        if key not in e:
            err(f"{e.get('id', '?')}: missing {key}")
    if e["id"] in ids:
        err(f"duplicate id {e['id']}")
    ids.add(e["id"])
    if e["slot"] not in slots:
        err(f"{e['id']}: unknown slot {e['slot']}")
    elif e["order"] != slots[e["slot"]]["order"]:
        err(f"{e['id']}: order {e['order']} differs from its slot")
    if not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", e["id"]):
        err(f"{e['id']}: ids are lowercase words joined by hyphens")
    u = e["unlock"]
    if u.get("type") not in RULES:
        err(f"{e['id']}: unknown unlock type {u.get('type')}")
    else:
        if sorted(k for k in u if k != "type") != sorted(RULES[u["type"]]):
            err(f"{e['id']}: unlock rule {u} does not match the vocabulary")
        if u["type"] == "topic" and u.get("topic") not in m["topics"]:
            err(f"{e['id']}: unknown topic {u.get('topic')}")
        if u["type"] == "milestone" and u.get("milestone") not in m["milestones"]:
            err(f"{e['id']}: unknown milestone {u.get('milestone')}")
        if any(not isinstance(u[k], int) or u[k] < 1 for k in u if k not in ("type", "topic", "milestone")):
            err(f"{e['id']}: unlock numbers must be positive integers")
    for key in ("file", "paw_file"):
        if key in e:
            files.add(e[key])
            if not os.path.isfile(os.path.join(ROOT, e[key])):
                err(f"{e['id']}: {e[key]} does not exist")
    if e["slot"] == "base" and "paw_file" not in e:
        err(f"{e['id']}: a base needs paw_file")

for key in ("base", "background"):
    if m["defaults"].get(key) not in ids:
        err(f"defaults.{key} is not a known id")

for o in m["outfits"]:
    seen = set()
    for i in o["items"]:
        item = next((x for x in m["items"] if x["id"] == i), None)
        if item is None:
            err(f"outfit {o['id']}: unknown item {i}")
        elif item["slot"] in seen:
            err(f"outfit {o['id']}: two items in slot {item['slot']}")
        else:
            seen.add(item["slot"])

svg_ids = {}
count = 0
for folder, _, names in os.walk(ROOT):
    for name in sorted(names):
        if not name.endswith(".svg"):
            continue
        count += 1
        path = os.path.join(folder, name)
        rel = os.path.relpath(path, ROOT).replace(os.sep, "/")
        if rel not in files:
            err(f"{rel}: not named in the manifest")
        text = open(path, encoding="utf-8").read()
        try:
            root = ET.fromstring(text)
        except ET.ParseError as ex:
            err(f"{rel}: does not parse ({ex})")
            continue
        if root.tag != "{http://www.w3.org/2000/svg}svg" or root.get("viewBox") != "0 0 240 240":
            err(f"{rel}: root must be an svg with viewBox 0 0 240 240")
        if len(text.encode()) > MAX_BYTES:
            err(f"{rel}: larger than {MAX_BYTES} bytes")
        for el in root.iter():
            tag = el.tag.split("}")[-1]
            if tag in ("image", "text", "script", "style", "foreignObject", "use", "a"):
                err(f"{rel}: <{tag}> is not allowed")
            for attr, value in el.attrib.items():
                if attr.split("}")[-1] == "href" or "http" in value and attr != "xmlns":
                    err(f"{rel}: external reference in {attr}")
                if attr.startswith("on"):
                    err(f"{rel}: event attribute {attr}")
            if el.get("id"):
                if el.get("id") in svg_ids:
                    err(f"{rel}: id {el.get('id')} is also used in {svg_ids[el.get('id')]}")
                svg_ids[el.get("id")] = rel
                if not el.get("id").startswith(name.split(".")[0]):
                    err(f"{rel}: id {el.get('id')} must start with the file name")
        for ref in re.findall(r"url\(#([^)]+)\)", text):
            if svg_ids.get(ref) != rel:
                err(f"{rel}: url(#{ref}) points outside the file")

if errors:
    print("\n".join(errors))
    sys.exit(1)
per_slot = {s: sum(1 for i in m["items"] if i["slot"] == s) for s in slots if s != "base"}
print(f"ok: {len(m['bases'])} bases, {len(m['items'])} items {per_slot}, {count} SVG files, {len(m['outfits'])} outfits")
