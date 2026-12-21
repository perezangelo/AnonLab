/* ============================
   ANONLAB — HOME NEWS
   Versione 1012 (Con Traduzione IT + Tasto Toggle EN)
============================ */

const HOME_NEWS_VERSION = "1012";
const HOME_NEWS_DEFAULT_IMAGE = "https://anonlab.it/img/cloud-hosting.jpg";
const HOME_NEWS_ENDPOINT = `https://angelonline.altervista.org/api/news-proxy.php?source=all&v=${HOME_NEWS_VERSION}`;

const HOME_NEWS_FALLBACK = [
    {
        title: "AnonLab Cyber News",
        title_en: "AnonLab Cyber News",
        description: "Le fonti RSS non sono temporaneamente disponibili.",
        description_en: "RSS feeds are temporarily unavailable.",
        pubDate: new Date().toISOString(),
        categories: ["Cybersecurity"],
        image: HOME_NEWS_DEFAULT_IMAGE,
        link: "https://anonlab.it/cyber.html",
        source: "AnonLab"
    }
];

function escapeHtml(value = "") {
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function safeUrl(value, fallback = "#") {
    try {
        const url = new URL(String(value || ""), window.location.href);
        if (url.protocol === "http:" || url.protocol === "https:") {
            return url.href;
        }
    } catch (error) {
        console.warn("URL non valida:", value);
    }
    return fallback;
}

function optimizeNewsImageUrl(url) {
    if (!url || url === HOME_NEWS_DEFAULT_IMAGE) return HOME_NEWS_DEFAULT_IMAGE;

    if (/blogger\.googleusercontent\.com|bp\.blogspot\.com/i.test(url)) {
        return url
            .replace(/\/s\d+(?:-[^/]+)?\//i, "/s480-rw/")
            .replace(/=s\d+(?:-[^&]+)?$/i, "=s480-rw");
    }

    if (/^https?:\/\/(www\.)?anonlab\.it\//i.test(url)) {
        return url;
    }

    return `https://wsrv.nl/?url=${encodeURIComponent(url)}&w=480&h=308&fit=cover&output=webp`;
}

// ⭐ NORMALIZZAZIONE UNIVERSALE (con supporto a IT ed EN)
function normalizeItem(item = {}) {
    let cat = "News";
    if (Array.isArray(item.categories) && item.categories.length > 0) {
        cat = item.categories[0];
    } else if (typeof item.category === "string" && item.category.trim() !== "") {
        cat = item.category;
    }

    const imageValue =
        item.img ||
        item.image ||
        item.thumbnail ||
        item.image_url ||
        item.imageUrl ||
        item.enclosureUrl ||
        "";

    const descValue =
        item.excerpt ||
        item.description ||
        item.summary ||
        item.content ||
        "";

    const dateValue =
        item.time ||
        item.pubDate ||
        item.published ||
        item.updated ||
        item.date ||
        "";

    const originalImage = safeUrl(imageValue, HOME_NEWS_DEFAULT_IMAGE);

    return {
        title: String(item.title || "Notizia senza titolo").trim(),
        title_en: String(item.title_en || item.title || "Notizia senza titolo").trim(),
        description: String(descValue).trim(),
        description_en: String(item.description_en || descValue || "").trim(),
        link: safeUrl(item.link || item.url || "", "#"),
        image: optimizeNewsImageUrl(originalImage),
        fallbackImage: originalImage,
        pubDate: String(dateValue).trim(),
        category: String(cat).trim(),
        source: String(item.source || "Feed Cyber").trim()
    };
}

function getTimestamp(item) {
    const timestamp = Date.parse(item.pubDate || "");
    return Number.isNaN(timestamp) ? 0 : timestamp;
}

function getExcerpt(value, maxLength = 160) {
    const text = String(value || "")
        .replace(/<script[\s\S]*?<\/script>/gi, "")
        .replace(/<style[\s\S]*?<\/style>/gi, "")
        .replace(/<[^>]+>/g, "")
        .replace(/\s+/g, " ")
        .trim();

    if (!text) return "Nessuna descrizione disponibile.";
    return text.length > maxLength ? `${text.slice(0, maxLength).trim()}...` : text;
}

function removeDuplicates(items) {
    const seen = new Set();
    return items.filter(item => {
        const key = item.link || item.title;
        if (!key || seen.has(key)) return false;
        seen.add(key);
        return true;
    });
}

function renderNews(container, rawItems) {
    const items = removeDuplicates(
        rawItems
            .map(normalizeItem)
            .filter(item => item.title && item.link !== "#")
    ).slice(0, 8);

    if (!items.length) {
        renderError(container, "Nessuna notizia valida disponibile al momento.");
        return;
    }

    container.innerHTML = items.map((item, index) => {
        const title = escapeHtml(item.title);
        const description = escapeHtml(getExcerpt(item.description));
        const category = escapeHtml(item.category);
        const image = escapeHtml(item.image);
        const fallbackImage = escapeHtml(item.fallbackImage);
        const link = escapeHtml(item.link);
        const source = escapeHtml(item.source);

        let displayDate = item.pubDate;
        const ts = getTimestamp(item);
        if (ts > 0) {
            displayDate = new Date(ts).toLocaleDateString("it-IT");
        } else if (!displayDate) {
            displayDate = "Oggi";
        }

        return `
            <article class="news-card" id="news-${index + 1}">
                <img
                    src="${image}"
                    data-fallback="${fallbackImage}"
                    class="news-thumb"
                    width="140"
                    height="90"
                    alt="${title}"
                    loading="lazy"
                    decoding="async"
                    style="aspect-ratio: 140/90; object-fit: cover;"
                    onerror="if(this.dataset.fallback && this.src !== this.dataset.fallback){this.src=this.dataset.fallback;}else{this.onerror=null;this.src='${HOME_NEWS_DEFAULT_IMAGE}';}"
                >

                <div class="news-content">
                    <h3 class="news-title">${title}</h3>

                    <div class="news-meta" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                        <span class="news-category">${category}</span>
                        <span class="news-time">${escapeHtml(displayDate)}</span>
                        
                        <!-- BADGE STATO TRADUZIONE (Stile SOC-TV) -->
                        <span id="news-badge-${index}" style="font-size:0.68rem;color:#00eaff;border:1px solid #00eaff;border-radius:4px;padding:1px 6px;background:rgba(0,234,255,0.06);line-height:1.2;">
                            Tradotto
                        </span>
                    </div>

                    <p class="news-excerpt">${description}</p>

                    <!-- RIGA AZIONI: LINK ARTICOLO + TASTO LINGUA EN/IT -->
                    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-top:6px;">
                        <a
                            href="${link}"
                            class="news-link"
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="Leggi l'articolo: ${title}"
                            style="display:inline-flex;align-items:center;min-height:38px;padding:6px 12px;"
                        >
                            Leggi l'articolo →
                        </a>

                        <!-- PULSANTE TOGGLE EN/IT (Stile SOC-TV) -->
                        <button type="button"
                                class="news-lang-btn"
                                data-index="${index}"
                                style="background:#030f1d;color:#00eaff;border:1px solid #00eaff;border-radius:4px;padding:2px 8px;font-size:0.75rem;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:4px;transition:background 0.2s, color 0.2s;">
                            🌐 EN
                        </button>
                    </div>

                    <small class="news-source" style="margin-top:8px;display:block;">Fonte: ${source}</small>
                </div>
            </article>
        `;
    }).join("");

    // Gestione interattiva click su 🌐 EN / 🌐 IT
    container.querySelectorAll('.news-lang-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const idx = parseInt(this.getAttribute('data-index'), 10);
            const item = items[idx];
            if (!item) return;

            const card = this.closest('.news-card');
            const titleEl = card ? card.querySelector('.news-title') : null;
            const descEl  = card ? card.querySelector('.news-excerpt') : null;
            const badgeEl = card ? card.querySelector(`#news-badge-${idx}`) : null;

            const isItalian = this.textContent.includes('EN');

            if (isItalian) {
                // Passa all'Inglese Originale
                if (titleEl) titleEl.textContent = item.title_en || item.title;
                if (descEl)  descEl.textContent  = getExcerpt(item.description_en || item.description);
                this.innerHTML = '🌐 IT';
                if (badgeEl) {
                    badgeEl.textContent = 'Originale';
                    badgeEl.style.color = '#94a3b8';
                    badgeEl.style.borderColor = '#475569';
                    badgeEl.style.background = 'transparent';
                }
            } else {
                // Torna alla Traduzione Italiana
                if (titleEl) titleEl.textContent = item.title;
                if (descEl)  descEl.textContent  = getExcerpt(item.description);
                this.innerHTML = '🌐 EN';
                if (badgeEl) {
                    badgeEl.textContent = 'Tradotto';
                    badgeEl.style.color = '#00eaff';
                    badgeEl.style.borderColor = '#00eaff';
                    badgeEl.style.background = 'rgba(0,234,255,0.06)';
                }
            }
        });
    });
}

function renderError(container, message) {
    container.innerHTML = `
        <article class="news-card">
            <img src="${HOME_NEWS_DEFAULT_IMAGE}" class="news-thumb" width="140" height="90" alt="News AnonLab" loading="lazy" decoding="async">
            <div class="news-content">
                <h3 class="news-title">News temporaneamente non disponibili</h3>
                <p class="news-excerpt">${escapeHtml(message)}</p>
            </div>
        </article>
    `;
}

async function fetchNewsFromProxy() {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);

    try {
        const response = await fetch(HOME_NEWS_ENDPOINT, {
            method: "GET",
            mode: "cors",
            credentials: "omit",
            cache: "no-store",
            headers: { Accept: "application/json" },
            signal: controller.signal
        });

        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        const data = await response.json();

        if (Array.isArray(data)) return data;
        if (data && Array.isArray(data.items)) return data.items;

        throw new Error("Formato JSON non riconosciuto");
    } finally {
        clearTimeout(timeoutId);
    }
}

async function loadHomeNews() {
    const container = document.getElementById("home-news");
    if (!container) return;

    try {
        const items = await fetchNewsFromProxy();
        renderNews(container, items);
    } catch (error) {
        console.warn("Proxy non disponibile, carico fallback:", error);
        renderNews(container, HOME_NEWS_FALLBACK);
    }
}

document.addEventListener("DOMContentLoaded", () => {
    const container = document.getElementById("home-news");
    if (!container) return;

    if ("IntersectionObserver" in window) {
        const observer = new IntersectionObserver((entries, obs) => {
            if (entries.some(e => e.isIntersecting)) {
                obs.disconnect();
                loadHomeNews();
            }
        }, { rootMargin: "500px" });
        observer.observe(container);
    } else {
        loadHomeNews();
    }
});
