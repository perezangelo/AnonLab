import os
import json
import urllib.request
import feedparser
from openai import OpenAI

# 1. Recupero Secrets di GitHub
GROQ_API_KEY = os.getenv("GROQ_API_KEY")
NEWSLETTER_TOKEN = os.getenv("NEWSLETTER_TOKEN", "ANONLAB2026")

UPDATE_ENDPOINT = f"https://angelonline.altervista.org/backend/update-weekly-newsletter.php?token={NEWSLETTER_TOKEN}"

# 2. Fonti autorevoli primarie di Threat Intelligence
FEEDS = [
    "https://www.cisa.gov/cybersecurity-advisories/all.xml",
    "https://thehackernews.com/feeds/posts/default",
    "https://www.bleepingcomputer.com/feed/"
]

def fetch_feed_articles():
    """Recupera le notizie reali e più recenti dai feed RSS."""
    articles = []
    for feed_url in FEEDS:
        try:
            feed = feedparser.parse(feed_url)
            for entry in feed.entries[:4]:
                summary = entry.get('summary', '')[:400]
                articles.append(f"Fonte: {entry.title}\nDettaglio: {summary}\n")
        except Exception as e:
            print(f"[!] Errore lettura feed {feed_url}: {e}")
    return "\n---\n".join(articles)

def analyze_with_groq(raw_news):
    """Elabora le notizie usando Llama 3.3 70B su Groq con il tono analitico di AnonLab."""
    client = OpenAI(
        base_url="https://api.groq.com/openai/v1",
        api_key=GROQ_API_KEY
    )
    
    prompt = f"""
    Sei il Lead Threat Intelligence & SOC Analyst di AnonLab (anonlab.it).
    Analizza i seguenti fatti cyber accaduti recentemente:

    {raw_news}

    Elabora un bollettino di Threat Intelligence ad altissima caratura tecnica. 
    NON fare una rassegna stampa generica: analizza vettori di attacco, protocolli, TTPs MITRE e azioni di difesa/mitigazione raccomandate.
    
    Restituisci ESCLUSIVAMENTE un JSON valido con questa esatta struttura compatibile:
    {{
      "cve": [
        {{
          "id": "CVE-XXXX-XXXXX",
          "description": "Componente target: Vettore d'attacco ed exploit analysis. Azione di mitigazione o patch richiesta da AnonLab."
        }},
        {{
          "id": "CVE-XXXX-XXXXX",
          "description": "Componente target: Vettore d'attacco e impatto analizzato."
        }},
        {{
          "id": "CVE-XXXX-XXXXX",
          "description": "Componente target: Vettore d'attacco e impatto analizzato."
        }}
      ],
      "threats": [
        "Analisi AnonLab su campagna malware o gruppo ransomware attivo nella settimana con relative TTPs",
        "Seconda minaccia o vettore d'attacco emergente monitorato dal laboratorio"
      ],
      "ioc": [
        {{
          "type": "IP / Domain / Hash",
          "value": "stringa ioc reale citata o estratta",
          "source": "AnonLab Radar",
          "risk": "HIGH"
        }},
        {{
          "type": "IP / C2",
          "value": "stringa ioc reale citata",
          "source": "AnonLab Radar",
          "risk": "CRITICAL"
        }}
      ],
      "osint": [
        {{
          "name": "Nome tool OSINT o script di difesa/hunting",
          "url": "https://link-reale-a-github-o-sito"
        }}
      ],
      "resources": [
        {{
          "title": "MITRE ATT&CK Framework",
          "url": "https://attack.mitre.org"
        }},
        {{
          "title": "CISA Known Exploited Vulnerabilities",
          "url": "https://www.cisa.gov/known-exploited-vulnerabilities-catalog"
        }}
      ]
    }}
    """

    response = client.chat.completions.create(
            model="openai/gpt-oss-20b",
            messages=[{"role": "user", "content": prompt}],
            response_format={"type": "json_object"}
        )
    
    return json.loads(response.choices[0].message.content)

if __name__ == "__main__":
    print("[1/3] Recupero notizie reali da fonti Tier-1...")
    raw_content = fetch_feed_articles()
    
    print("[2/3] Elaborazione report intelligence AnonLab con Groq...")
    data = analyze_with_groq(raw_content)
    
    # Aggiunge timestamp e settimana di riferimento
    import datetime
    now = datetime.datetime.now()
    data["week"] = now.strftime("%Y-W%W")
    data["date"] = now.strftime("%d/%m/%Y")

    print("[3/3] Trasferimento dati a cyber-news.json su Altervista...")
    payload = json.dumps(data, ensure_ascii=False).encode("utf-8")
    
    # Header da browser reale per superare il WAF di Altervista
    headers = {
        "Content-Type": "application/json; charset=utf-8",
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
        "Accept": "application/json, text/plain, */*"
    }
    
    req = urllib.request.Request(UPDATE_ENDPOINT, data=payload, headers=headers)
    
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            print("[+] Esito server:", resp.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        corpo_errore = e.read().decode("utf-8", errors="ignore")
        print(f"[-] Errore HTTP {e.code}: {corpo_errore}")
        exit(1)
    except Exception as e:
        print("[-] Errore invio ad Altervista:", e)
        exit(1)
