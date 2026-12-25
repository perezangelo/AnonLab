/* ============================================================
   ANONLAB — TICKER NOTIZIE CYBER (TRADOTTO IN ITALIANO)
   Architettura: Backend AlterVista -> Fallback GitHub
============================================================ */

window.tickerNews = window.tickerNews || [];
window.__tickerLoading = false;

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

/* CARICAMENTO NOTIZIE (ESPOSTA GLOBALMENTE SU WINDOW) */
window.loadTickerNews = async function() {
    if (window.__tickerLoading) return;
    window.__tickerLoading = true;

    let data = null;

    try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 4500);

        const res = await fetch("https://angelonline.altervista.org/api/ticker.php?t=" + Date.now(), {
            cache: "no-store",
            signal: controller.signal
        });
        clearTimeout(timeout);

        if (res.ok) {
            const json = await res.json();
            if (Array.isArray(json) && json.length > 0) {
                data = json;
            }
        }
    } catch (e) {
        // Fallback silenzioso
    }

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

    window.tickerNews = Array.isArray(data) && data.length > 0
        ? data
        : [{ title: "Nessun aggiornamento di sicurezza disponibile", link: "#", image: "" }];

    window.__tickerLoading = false;
    buildTickerTrain();
};

/* RENDER DEL TRENO NOTIZIE */
function buildTickerTrain() {
    let el = document.getElementById("ticker-text");

    // Se ui.js non ha ancora finito di iniettare il partial, riprova tra 60ms
    if (!el) {
        setTimeout(buildTickerTrain, 60);
        return;
    }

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
            .ticker:hover #ticker-text {
                animation-play-state: paused !important;
            }
        `;
        document.head.appendChild(style);
    }

    const colors = ["#00ffff", "#ff00ff", "#ff8800", "#00ff88", "#ff4444"];
    const icons = ["◆", "◉", "✦", "❯"];

    let html = "";

    window.tickerNews.forEach((item, idx) => {
        const neon = colors[idx % colors.length];
        const icon = icons[idx % icons.length];
        const rawImg = item.image && item.image.trim() !== "" ? item.image.trim() : "";
        const img = optimizeTickerImage(rawImg);

        const cleanTitle = String(item.title || "Notizia cyber")
            .replace(/&/g, "&amp;")
            .replace(/"/g, "&quot;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;");

        const imgTag = img
            ? `<img src="${img}"
                    width="26"
                    height="26"
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    decoding="async"
                    onerror="this.style.display='none'"
                    style="width:26px;height:26px;object-fit:cover;border-radius:4px;margin-right:8px;flex-shrink:0;">`
            : "";

        html += `
            <a href="${item.link || "#"}" target="_blank" rel="noopener noreferrer" style="
                color:#ffffff;
                text-decoration:none;
                font-weight:600;
                font-family:inherit;
                font-size:1rem;
                display:inline-flex;
                align-items:center;
                white-space:nowrap;
                margin-right:45px;
                text-shadow:0 0 8px ${neon};
            ">
                ${imgTag}
                <span style="margin-right:8px; font-size:0.90rem;">${icon}</span>
                <span>${cleanTitle}</span>
            </a>
        `;
    });

    el.innerHTML = html + html;
    el.style.display = "inline-block";
    el.style.whiteSpace = "nowrap";
    el.style.willChange = "transform";

    const totalChars = window.tickerNews.reduce((sum, item) => sum + String(item.title || "").length + 14, 0);
    const durationSec = Math.max(30, Math.round((totalChars * 8.5) / 80));

    el.style.animation = "none";
    requestAnimationFrame(() => {
        el.style.animation = `anonlabTickerScroll ${durationSec}s linear infinite`;
    });
}

// Avvio automatico se pronto
if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
        if (!window.tickerNews.length) window.loadTickerNews();
    });
} else {
    if (!window.tickerNews.length) window.loadTickerNews();
}
