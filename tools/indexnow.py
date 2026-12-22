#!/usr/bin/env python3
"""Submit every sitemap URL to IndexNow (Bing, Yandex, Seznam, Naver).

Free, no account. The key file <key>.txt at the site root proves ownership.
Run after a deploy:  python3 tools/indexnow.py
Google does not use IndexNow; Google discovery stays sitemap + links.
"""
import json
import re
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
HOST = "stillproblem.my.id"


def main():
    keys = [p for p in ROOT.glob("*.txt")
            if re.fullmatch(r"[0-9a-f]{32}\.txt", p.name)]
    assert len(keys) == 1, f"expected one IndexNow key file, found {keys}"
    key = keys[0].stem
    ns = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9"}
    urls = [e.text for e in ET.parse(ROOT / "sitemap.xml")
            .findall(".//s:loc", ns)]
    payload = json.dumps({
        "host": HOST, "key": key,
        "keyLocation": f"https://{HOST}/{key}.txt",
        "urlList": urls,
    }).encode()
    req = urllib.request.Request(
        "https://api.indexnow.org/indexnow", data=payload,
        headers={"Content-Type": "application/json; charset=utf-8"})
    with urllib.request.urlopen(req, timeout=60) as r:
        print(f"IndexNow: HTTP {r.status}, {len(urls)} URLs submitted")


if __name__ == "__main__":
    main()
