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
    """Elabora le notizie con Groq ed estrae il JSON in modo robusto."""
    client = OpenAI(
        base_url="https://api.groq.com/openai/v1",
        api_key=GROQ_API_KEY
    )
    
    system_instruction = (
        "Sei il Lead Threat Intelligence & SOC Analyst di AnonLab (anonlab.it). "
        "Rispondi ESCLUSIVAMENTE con un oggetto JSON valido. Non aggiungere introduzioni, saluti o spiegazioni."
    )
    
    prompt = f"""
    Analizza i seguenti fatti cyber accaduti recentemente:

    {raw_news}

    Elabora un bollettino di Threat Intelligence ad altissima caratura tecnica.
    Restituisci RIGOROSAMENTE un JSON conforme a questo schema:
    {{
      "cve": [
        {{
          "id": "CVE-XXXX-XXXXX",
          "description": "Componente target: Vettore d'attacco ed exploit analysis. Azione di mitigazione o patch richiesta da AnonLab."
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
          "value": "194.26.29.112",
          "source": "AnonLab Radar",
          "risk": "HIGH"
        }}
      ],
      "osint": [
        {{
          "name": "Nome tool OSINT o script di difesa/hunting",
          "url": "https://github.com"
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
        messages=[
            {"role": "system", "content": system_instruction},
            {"role": "user", "content": prompt}
        ],
        temperature=0.2,
        max_tokens=3000
    )
    
    content = response.choices[0].message.content.strip()

    # Estrazione sicura: isola il blocco JSON tra la prima { e l'ultima }
    start = content.find("{")
    end = content.rfind("}")
    if start != -1 and end != -1:
        json_clean = content[start:end+1]
        return json.loads(json_clean)
        
    return json.loads(content)
    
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
