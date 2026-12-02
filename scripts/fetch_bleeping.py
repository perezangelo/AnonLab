import html
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime

FEED_URL = "https://www.bleepingcomputer.com/feed/"
OUT_PATH = os.path.join("data", "bleepingcomputer.json")
FALLBACK_IMG = "https://raw.githubusercontent.com/perezangelo/AnonLab/main/img/Image_Bleeping-Computer.png"
DC_NS = "{http://purl.org/dc/elements/1.1/}"

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.9",
}


def fetch_text(url: str, timeout: int = 10) -> str:
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read().decode("utf-8", errors="replace")


def extract_og_image(article_url: str) -> str:
    try:
        page = fetch_text(article_url, timeout=8)
    except urllib.error.HTTPError as e:
        print(f"  [WARN] HTTP {e.code} su articolo: {article_url}")
        return ""
    except Exception as e:
        print(f"  [WARN] Errore su articolo {article_url}: {e}")
        return ""

    patterns = [
        r'<meta[^>]+(?:property|name)=["\'](?:og:image|twitter:image)["\'][^>]+content=["\']([^"\']+)["\']',
        r'<meta[^>]+content=["\']([^"\']+)["\'][^>]+(?:property|name)=["\'](?:og:image|twitter:image)["\']',
    ]
    for pat in patterns:
        m = re.search(pat, page, re.IGNORECASE)
        if m:
            img = html.unescape(m.group(1)).strip()
            if img.startswith(("http://", "https://")):
                return img
    return ""


def is_sponsored(item: ET.Element, title: str) -> bool:
    creator = (item.findtext(f"{DC_NS}creator") or "").strip()
    author = (item.findtext("author") or "").strip()
    cats = " ".join((c.text or "").strip() for c in item.findall("category"))

    if "sponsored" in creator.lower() or "sponsored" in author.lower():
        return True
    if re.search(r"^\s*(?:\[?Sponsored\]?\s*:|\bSponsored\s+by\b)", title, re.IGNORECASE):
        return True
    if re.search(r"\b(?:Sponsored(?:\s+Content)?|Partner\s+Content)\b", cats, re.IGNORECASE):
        return True
    return False


def main() -> int:
    try:
        xml_text = fetch_text(FEED_URL, timeout=12)
    except urllib.error.HTTPError as e:
        print(f"[ERRORE] Feed BleepingComputer ha risposto HTTP {e.code}")
        return 1
    except Exception as e:
        print(f"[ERRORE] Impossibile scaricare il feed: {e}")
        return 1

    try:
        root = ET.fromstring(xml_text)
    except ET.ParseError as e:
        print(f"[ERRORE] Risposta non XML (possibile blocco WAF/Cloudflare): {e}")
        return 1

    channel = root.find("channel")
    if channel is None:
        print("[ERRORE] Tag <channel> non trovato")
        return 1

    items = []
    for item in channel.findall("item"):
        title = re.sub(r"<[^>]+>", "", (item.findtext("title") or "")).strip()
        link = (item.findtext("link") or "").strip()
        if not title or not link.startswith(("http://", "https://")):
            continue

        if is_sponsored(item, title):
            print(f"[SKIP] Sponsorizzato: {title}")
            continue

        pub_raw = (item.findtext("pubDate") or "").strip()
        try:
            ts = int(parsedate_to_datetime(pub_raw).timestamp()) if pub_raw else int(time.time())
        except Exception:
            ts = int(time.time())

        og_img = extract_og_image(link)
        img = og_img if og_img else FALLBACK_IMG
        print(f"[OK] {title} -> {img}")

        items.append({
            "title": title,
            "link": link,
            "image": img,
            "source": "BleepingComputer",
            "ts": ts,
        })

        if len(items) >= 3:
            break

    if not items:
        print("[WARN] Nessun item valido estratto, file esistente non sovrascritto.")
        return 1

    os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)
    with open(OUT_PATH, "w", encoding="utf-8") as f:
        json.dump(items, f, ensure_ascii=False, indent=2)

    print(f"Salvati {len(items)} articoli in {OUT_PATH}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
