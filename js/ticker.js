/* ============================================================
   TICKER — VERSIONE "TRENO DI NEWS" CON TRADUZIONE ITALIANA
   (ZERO FORCED REFLOW + AUTO-FALLBACK)
============================================================ */

let tickerNews = [];

function optimizeTickerImage(rawImg) {
    if (!rawImg) return "";
    if (/blogger\.googleusercontent\.com|bp\.blogspot\.com/i.test(rawImg)) {
        return rawImg
            .replace(/\/s\d+(?:-[^/]+)?\//i, "/s80-rw/")
            .replace(/=s\d+(?:-[^&]+)?$/i, "=s80-rw");
    }
    if (/^https?:\/\/(www\.)?anonlab\.it\//i.test(rawImg) || rawImg.startsWith("/")) {
        return rawImg;
    }
    return `https://wsrv.nl/?url=${encodeURIComponent(rawImg)}&w=40&h=40&fit=cover&output=webp`;
}

/* ============================================================
   CARICAMENTO NEWS CON AUTO-FALLBACK
============================================================ */
async function loadTickerNews() {
    let data = null;

    // 1. Prova prima a caricare la versione con titoli tradotti da AlterVista
    try {
        const res = await fetch("https://angelonline.altervista.org/api/ticker.php?t=" + Date.now(), { cache: "no-store" });
        if (res.ok) {
            const json = await res.json();
            if (Array.isArray(json) && json.length > 0) {
                data = json;
            }
        }
    } catch (e) {
        // Fallback silenzioso
    }

    // 2. RETE DI SICUREZZA: se AlterVista non è pronto, carica il file originale di GitHub
    if (!data) {
        try {
            const url = "https://raw.githubusercontent.com/perezangelo/AnonLab/refs/heads/main/data/news.json?cache=" + Date.now();
            const resLocal = await fetch(url);
            if (resLocal.ok) {
                data = await resLocal.json();
            }
        } catch (e) {
            console.warn("Errore fallback ticker:", e);
        }
    }

    tickerNews = Array.isArray(data) && data.length > 0
        ? data
        : [{ title: "Nessuna notizia disponibile", link: "#", image: "" }];

    buildTickerTrain();
}

/* ============================================================
   COSTRUZIONE "TRENO" DI NEWS
============================================================ */
function buildTickerTrain() {
    let el = document.getElementById("ticker-text");

    // Se il contenitore interno non esiste ancora dentro #ticker, lo creiamo al volo
    if (!el) {
        const container = document.getElementById("ticker");
        if (container) {
            container.innerHTML = `
                <div class="ticker">
                    <div class="ticker-title">⚡ BREAKING</div>
                    <div class="ticker-content">
                        <span id="ticker-text"></span>
                    </div>
                </div>
            `;
            el = document.getElementById("ticker-text");
        }
    }

    if (!el) return;

    const wrapper = el.parentElement;
    if (wrapper) wrapper.style.overflow = "hidden";

    if (!document.getElementById("anonlab-ticker-keyframes")) {
        const style = document.createElement("style");
        style.id = "anonlab-ticker-keyframes";
        style.textContent = `
            @keyframes anonlabTickerScroll {
                0%   { transform: translate3d(0, 0, 0); }
                100% { transform: translate3d(-50%, 0, 0); }
            }
        `;
        document.head.appendChild(style);
    }

    const colors = ["#00ffff", "#ff00ff", "#ff8800", "#00ff88", "#ff4444"];
    const icons = ["◆", "◉", "✦", "❯"];

    let html = "";

tickerNews.forEach((item, idx) => {
        const neon = colors[idx % colors.length];
        const icon = icons[idx % icons.length];

        const rawImg = item.image && item.image.trim() !== "" ? item.image.trim() : "";
        const img = optimizeTickerImage(rawImg);

        const cleanTitle = String(item.title || "Notizia cyber")
            .replace(/&/g, "&amp;")
            .replace(/"/g, "&quot;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;");

        // Miniatura proporzionata al testo più grande (26x26)
        const imgTag = img
            ? `<img src="${img}"
                    width="26"
                    height="26"
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    decoding="async"
                    onerror="this.style.display='none'"
                    style="width:26px;height:26px;object-fit:cover;border-radius:5px;margin-right:8px;flex-shrink:0;">`
            : "";

        html += `
            <a href="${item.link || "#"}" style="
                color:#ffffff;
                text-decoration:none;
                font-weight:600;
                font-family:inherit;
                font-size:1.12rem;
                display:inline-flex;
                align-items:center;
                white-space:nowrap;
                margin-right:50px;
                text-shadow:0 0 8px ${neon};
            ">
                ${imgTag}
                <span style="margin-right:8px; font-size:1rem;">${icon}</span>
                <span>${cleanTitle}</span>
            </a>
        `;
    });

    el.innerHTML = html + html;
    el.style.display = "inline-block";
    el.style.whiteSpace = "nowrap";
    el.style.willChange = "transform";

    // Calcolo durata fluida proporzionale ai caratteri (zero reflow!)
    const totalChars = tickerNews.reduce((sum, item) => sum + String(item.title || "").length + 14, 0);
    const durationSec = Math.max(25, Math.round((totalChars * 8.5) / 80));

    el.style.animation = "none";
    requestAnimationFrame(() => {
        el.style.animation = "anonlabTickerScroll " + durationSec + "s linear infinite";
    });
}

// Avvio automatico al caricamento del DOM
if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", loadTickerNews);
} else {
    loadTickerNews();
}
