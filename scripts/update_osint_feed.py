#!/usr/bin/env python3
"""
AnonLab Autonomous OSINT Telemetry Collector
Aggrega OpenPhish, IPsum (L3) e CISA KEV in /data/osint-live-feed.json
"""
import json
import math
import re
import urllib.request
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlparse

OUT_PATH = Path("data/osint-live-feed.json")
UA = "AnonLab-OSINT-Collector/2.0 (+https://anonlab.it)"

BRANDS = [
    "microsoft", "office", "google", "apple", "paypal", "amazon", "dhl",
    "fedex", "ups", "poste", "intesa", "unicredit", "meta", "facebook",
    "instagram", "netflix", "binance", "coinbase", "steam", "adobe", "docu"
]


def fetch_text(url: str, timeout: int = 20) -> str:
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read().decode("utf-8", errors="replace")


def shannon_entropy(s: str) -> float:
    if not s:
        return 0.0
    freq = Counter(s)
    length = len(s)
    return round(-sum((c / length) * math.log2(c / length) for c in freq.values()), 2)


def defang(val: str) -> str:
    return re.sub(r"http", "hxxp", val, flags=re.IGNORECASE).replace(".", "[.]")


def main() -> None:
    now_utc = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    phish_items = []
    tld_counter = Counter()
    brand_counter = Counter()
    total_phish = 0

    # 1. OpenPhish Community Feed (URL attive, keyless)
    try:
        raw_phish = fetch_text("https://openphish.com/feed.txt")
        urls = [u.strip() for u in raw_phish.splitlines() if u.strip().startswith("http")]
        total_phish = len(urls)

        seen_hosts = set()
        for u in urls:
            parsed = urlparse(u)
            host = (parsed.hostname or "").lower().strip(".")
            if not host or "." not in host:
                continue

            tld = "." + host.rsplit(".", 1)[-1]
            if re.match(r"^\.[a-z]{2,15}$", tld):
                tld_counter[tld] += 1

            lower_u = u.lower()
            matched_brand = next((b for b in BRANDS if b in lower_u), None)
            if matched_brand:
                brand_counter[matched_brand] += 1

            if host in seen_hosts or len(phish_items) >= 24:
                continue
            seen_hosts.add(host)

            sub_part = host.rsplit(".", 2)[0] if host.count(".") >= 2 else host.split(".")[0]
            ent = shannon_entropy(sub_part)
            risk = "CRITICO" if (matched_brand and ent >= 3.4) else ("ELEVATO" if (matched_brand or ent >= 3.6) else "MONITOR")

            phish_items.append({
                "host": defang(host),
                "raw_host": host,
                "tld": tld,
                "brand": matched_brand or "generico",
                "entropy": ent,
                "risk": risk,
                "scheme": parsed.scheme.upper()
            })
    except Exception as exc:
        print(f"[WARN] OpenPhish error: {exc}")

    # 2. IPsum Level 3 (IP malevoli confermati da >=3 honeypot/blocklist)
    ipsum_ips = []
    total_ips = 0
    try:
        raw_ip = fetch_text("https://raw.githubusercontent.com/stamparm/ipsum/master/levels/3.txt")
        for line in raw_ip.splitlines():
            line = line.strip()
            if not line or line.startswith("#"):
                continue
            parts = line.split()
            ip = parts[0]
            score = int(parts[1]) if len(parts) > 1 and parts[1].isdigit() else 3
            total_ips += 1
            if len(ipsum_ips) < 12:
                ipsum_ips.append({"ip": defang(ip), "raw_ip": ip, "sources": score})
    except Exception as exc:
        print(f"[WARN] IPsum error: {exc}")

    # 3. CISA KEV (Ultime vulnerabilità sfruttate attivamente)
    kev_recent = []
    total_kev = 0
    try:
        kev_data = json.loads(fetch_text("https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json"))
        vulns = kev_data.get("vulnerabilities", [])
        total_kev = len(vulns)
        vulns_sorted = sorted(vulns, key=lambda x: x.get("dateAdded", ""), reverse=True)[:5]
        for v in vulns_sorted:
            kev_recent.append({
                "cve": v.get("cveID", ""),
                "vendor": v.get("vendorProject", ""),
                "product": v.get("product", ""),
                "added": v.get("dateAdded", ""),
                "ransomware": v.get("knownRansomwareCampaignUse", "Unknown")
            })
    except Exception as exc:
        print(f"[WARN] CISA KEV error: {exc}")

    payload = {
        "updated_utc": now_utc,
        "engine": "Python 3 + GitHub Actions Autonomous Sync",
        "stats": {
            "total_phish_urls": total_phish,
            "total_bad_ips": total_ips,
            "total_cisa_kev": total_kev,
            "top_tld": tld_counter.most_common(1)[0][0] if tld_counter else ".com",
            "top_brand": brand_counter.most_common(1)[0][0] if brand_counter else "microsoft"
        },
        "top_tlds": [{"tld": k, "count": v} for k, v in tld_counter.most_common(5)],
        "top_brands": [{"brand": k, "count": v} for k, v in brand_counter.most_common(5)],
        "phishing_radar": phish_items,
        "honeypot_ips": ipsum_ips,
        "kev_latest": kev_recent
    }

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"[OK] Scritto {OUT_PATH} ({total_phish} URL, {total_ips} IP, {total_kev} KEV)")


if __name__ == "__main__":
    main()
