/* ============================================================
   TICKER — VERSIONE ANONLAB "TRENO DI NEWS"
============================================================ */

// Evita crash di sintassi globale se caricato insieme a ticker.js
window.tickerNews = window.tickerNews || [];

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
   CARICAMENTO NEWS
============================================================ */
async function loadTickerNews() {
    try {
        const url = "https://raw.githubusercontent.com/perezangelo/AnonLab/refs/heads/main/data/news.json?cache=" + Date.now();
        const res = await fetch(url);
        const data = await res.json();

        window.tickerNews = Array.isArray(data) && data.length > 0
            ? data
            : [{ title: "Nessuna notizia disponibile", link: "#", image: "" }];

        buildTickerTrain();
    } catch (e) {
        console.warn("Errore ticker:", e);
        window.tickerNews = [{ title: "Errore nel caricamento delle news", link: "#", image: "" }];
        buildTickerTrain();
    }
}

/* ============================================================
   COSTRUZIONE "TRENO" DI NEWS
============================================================ */
function buildTickerTrain() {
    const el = document.getElementById("ticker-text");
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
                    width="20"
                    height="20"
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    decoding="async"
                    onerror="this.style.display='none'"
                    style="width:20px;height:20px;object-fit:cover;border-radius:4px;margin-right:6px;flex-shrink:0;">`
            : "";

        html += `
            <a href="${item.link || "#"}" style="
                color:#ffffff;
                text-decoration:none;
                font-weight:600;
                font-family:inherit;
                display:inline-flex;
                align-items:center;
                white-space:nowrap;
                margin-right:40px;
                text-shadow:0 0 8px ${neon};
            ">
                ${imgTag}
                <span style="margin-right:6px;">${icon}</span>
                <span>${cleanTitle}</span>
            </a>
        `;
    });

    el.innerHTML = html + html;
    el.style.display = "inline-block";
    el.style.whiteSpace = "nowrap";
    el.style.willChange = "transform";

    const totalChars = window.tickerNews.reduce((sum, item) => sum + String(item.title || "").length + 14, 0);
    const durationSec = Math.max(25, Math.round((totalChars * 8.5) / 80));

    el.style.animation = "none";
    requestAnimationFrame(() => {
        el.style.animation = "anonlabTickerScroll " + durationSec + "s linear infinite";
    });
}

// ===============================
// MAIN SCRIPT — ANONLAB
// ===============================

console.log("AnonLab UI loaded");

// ===============================
// SESSION START
// ===============================

if (!sessionStorage.getItem("anonlabStartTime")) {
    sessionStorage.setItem("anonlabStartTime", Date.now().toString());
}

// ===============================
// RADIO — APERTURA PAGINA ON AIR
// ===============================

function initRadio() {
    const selector = document.getElementById("radioSelector");
    if (!selector || selector.dataset.ready === "true") return;
    selector.dataset.ready = "true";

    selector.addEventListener("change", () => {
        const url = selector.value;
        if (url) {
            window.open(url, "_blank");
        }
    });
}

// ===============================
// PLAYER YOUTUBE
// ===============================

function initYouTubePlayer() {
    const selector = document.getElementById("ytSelector");
    const iframe = document.getElementById("ytPlayer");

    if (!selector || !iframe || selector.dataset.ready === "true") return;
    selector.dataset.ready = "true";

    selector.addEventListener("change", () => {
        const id = selector.value;
        if (id) {
            iframe.src = `https://www.youtube.com/embed/${id}?autoplay=1`;
        }
    });
}

// ===============================
// NAVBAR MOBILE — DELEGAZIONE EVENTI ROBUSTA (ZERO FAIL)
// ===============================
document.addEventListener("click", function (e) {
    const toggle = e.target.closest(".nav-toggle");
    const nav = document.getElementById("mainNav") || document.querySelector(".main-nav");

    // Click sull'icona Hamburger
    if (toggle) {
        if (nav) {
            const isOpen = nav.classList.toggle("open");
            toggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
        }
        return;
    }

    // Click fuori dal menu: lo chiude automaticamente su mobile
    if (nav && nav.classList.contains("open") && !e.target.closest(".site-header")) {
        nav.classList.remove("open");
        const toggleBtn = document.getElementById("navToggle") || document.querySelector(".nav-toggle");
        if (toggleBtn) toggleBtn.setAttribute("aria-expanded", "false");
    }
});

function initMobileMenu() {
    // Preservata per compatibilità: gestita in tempo reale dal listener globale sopra
}

// ===============================
// ONLINE SESSION TIMER (PROTETTO CONTRO AVVII DOPPI)
// ===============================

function initSessionTimer() {
    if (window.__anonlabTimerRunning) return;

    function getStartTime() {
        let start = parseInt(sessionStorage.getItem("anonlabStartTime"), 10);
        if (isNaN(start) || !start) {
            start = Date.now();
            sessionStorage.setItem("anonlabStartTime", start.toString());
        }
        return start;
    }

    function updateDisplay(timerEl) {
        const startTime = getStartTime();
        const elapsed = Math.max(0, Math.floor((Date.now() - startTime) / 1000));

        const hours = String(Math.floor(elapsed / 3600)).padStart(2, "0");
        const minutes = String(Math.floor((elapsed % 3600) / 60)).padStart(2, "0");
        const seconds = String(elapsed % 60).padStart(2, "0");

        timerEl.textContent = `● ONLINE SESSION: ${hours}:${minutes}:${seconds}`;
    }

    function checkAndBindTimer() {
        const timer = document.getElementById("session-timer");
        if (!timer) return false;

        window.__anonlabTimerRunning = true;
        timer.dataset.timerStarted = "true";
        updateDisplay(timer);

        if (window.__anonlabTimerInterval) clearInterval(window.__anonlabTimerInterval);

        window.__anonlabTimerInterval = setInterval(() => {
            const currentTimer = document.getElementById("session-timer");
            if (currentTimer) {
                updateDisplay(currentTimer);
            }
        }, 1000);

        return true;
    }

    if (!checkAndBindTimer()) {
        if (!window.__anonlabTimerObserver && document.body) {
            window.__anonlabTimerObserver = new MutationObserver(() => {
                if (checkAndBindTimer() && window.__anonlabTimerObserver) {
                    window.__anonlabTimerObserver.disconnect();
                    window.__anonlabTimerObserver = null;
                }
            });
            window.__anonlabTimerObserver.observe(document.body, { childList: true, subtree: true });
        }
    }
}

// ===============================
// INIZIALIZZAZIONE SICURA
// ===============================

function startAnonLabApp() {
    if (typeof initRadio === "function") initRadio();
    if (typeof initYouTubePlayer === "function") initYouTubePlayer();
    initSessionTimer();
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startAnonLabApp);
} else {
    startAnonLabApp();
}
