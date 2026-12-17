#!/usr/bin/env python3
"""Audit metro eligibility from one or more OSM XML files (read-only; does not download).

Supply OSM files jointly covering the atlas and project geographic bounds. Only operating route=subway relations and stop role members lying
within the exact atlas rectangle count. Group the operator's two directions;
known legacy names are normalized only on the identified OSM node.
"""
import argparse
import json
from pathlib import Path
import re
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
ALIASES = {"7116961652": "浦东南路"}


def tags(element):
    return {t.attrib["k"]: t.attrib["v"] for t in element.findall("tag")}


def audit(*xml_paths):
    east = json.loads((ROOT / "assets/provenance.json").read_text())
    west = json.loads((ROOT / "bund/data/two-banks.json").read_text())
    origin_x, origin_y = east["origin"]
    dx, dy = east["meters_per_degree"]
    xmin, ymin, xmax, ymax = west["bounds"]
    nodes = {}
    relations = {}
    for path in xml_paths:
        data = ET.parse(path).getroot()
        for n in data.findall("node"):
            x, y = (float(n.attrib["lon"]) - origin_x) * dx, (float(n.attrib["lat"]) - origin_y) * dy
            if xmin <= x <= xmax and ymin <= y <= ymax:
                nodes[n.attrib["id"]] = n
        # Relations in OSM map XML can refer to nodes in the adjacent tile.
        for rel in data.findall("relation"):
            if tags(rel).get("route") == "subway":
                relations[rel.attrib["id"]] = rel
    lines = {}
    for rel in relations.values():
        t = tags(rel)
        ref = t.get("ref", "")
        if t.get("type") != "route" or t.get("route") != "subway" or not re.fullmatch(r"\d+", ref):
            continue
        line = lines.setdefault(int(ref), {})
        for m in rel.findall("member"):
            node_id = m.attrib.get("ref", "")
            if m.get("type") != "node" or node_id not in nodes or not m.attrib.get("role", "").startswith("stop"):
                continue
            nt = tags(nodes[node_id])
            name = ALIASES.get(node_id, nt.get("name:zh-Hans", nt.get("name")))
            if name:
                line.setdefault(name, set()).add(node_id)
    return {
        str(ref): {
            "eligible": len(stops) >= 2,
            "stops": {name: sorted(ids, key=int) for name, ids in sorted(stops.items())},
        }
        for ref, stops in sorted(lines.items())
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("osm_xml", type=Path, nargs="+")
    args = parser.parse_args()
    print(json.dumps(audit(*args.osm_xml), ensure_ascii=False, indent=2))
