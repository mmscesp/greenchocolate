"""Extract the SCM Barcelona clubs spreadsheet to JSON without third-party libs.

Usage: python scripts/extract-barcelona-xlsx.py [xlsx] [out.json]
Reads inline-string sheets ("Club Directory", "Verify These", "SQL Import").
"""
import json
import re
import sys
import zipfile
import xml.etree.ElementTree as ET

NS = {"m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}


def col_index(ref):
    letters = re.match(r"[A-Z]+", ref).group(0)
    n = 0
    for ch in letters:
        n = n * 26 + (ord(ch) - 64)
    return n - 1


def cell_value(c):
    t = c.get("t")
    if t == "inlineStr":
        return "".join(x.text or "" for x in c.iter("{%s}t" % NS["m"]))
    v = c.find("m:v", NS)
    if v is None:
        return None
    if t == "s":
        raise ValueError("shared strings not supported")
    text = v.text
    if t in (None, "n"):
        try:
            f = float(text)
            return int(f) if f.is_integer() else f
        except (TypeError, ValueError):
            return text
    return text


def read_rows(z, name):
    root = ET.fromstring(z.read(name))
    rows = []
    for r in root.iter("{%s}row" % NS["m"]):
        row = {}
        for c in r.findall("m:c", NS):
            row[col_index(c.get("r"))] = cell_value(c)
        if row:
            width = max(row) + 1
            rows.append([row.get(i) for i in range(width)])
        else:
            rows.append([])
    return rows


def main():
    src = sys.argv[1] if len(sys.argv) > 1 else "data/SCM_Barcelona_Clubs_list_v1.xlsx"
    out = sys.argv[2] if len(sys.argv) > 2 else "data/import/xlsx-clubs.json"
    z = zipfile.ZipFile(src)
    result = {"source": src.replace("\\", "/"), "sheets": {}}
    for idx, key in [(1, "directory"), (2, "verify"), (3, "sql"), (4, "stats")]:
        result["sheets"][key] = read_rows(z, "xl/worksheets/sheet%d.xml" % idx)
    with open(out, "w", encoding="utf-8") as fh:
        json.dump(result, fh, ensure_ascii=False, indent=1)
    print("wrote", out)


if __name__ == "__main__":
    main()
