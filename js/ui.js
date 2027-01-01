/* ============================================================
   ANONLAB — UI & PARTIALS LOADER (Performance Edition 99+)
============================================================ */

// Compatibilità retroattiva sicura
async function loadPartial(id, file) {
    const el = document.getElementById(id);
    if (!el) return Promise.resolve();
    try {
        const res = await fetch(file);
        if (!res.ok) throw new Error(`Errore ${file}`);
        el.innerHTML = await res.text();
    } catch (_) {}
    return Promise.resolve();
}

function waitForSidebar() {
    return new Promise(resolve => {
        const check = () => {
            const sidebar = document.getElementById("sidebar");
            if (sidebar && sidebar.innerHTML.trim() !== "") resolve();
            else setTimeout(check, 100);
        };
        check();
    });
}

// 1. PRE-FETCH PARALLELO IMMEDIATO
const partialsCache = {
    header:  fetch("/partials/header.html").then(r => r.ok ? r.text() : "").catch(() => ""),
    ticker:  fetch("/partials/ticker.html").then(r => r.ok ? r.text() : "").catch(() => ""),
    sidebar: fetch("/partials/sidebar.html").then(r => r.ok ? r.text() : "").catch(() => ""),
    footer:  fetch("/partials/footer.html").then(r => r.ok ? r.text() : "").catch(() => "")
};

/* ============================================================
   METEO — Open-Meteo Varese
============================================================ */
async function loadMeteo() {
    const cityEl = document.getElementById("meteo-city");
    const tempEl = document.getElementById("meteo-temp");
    const descEl = document.getElementById("meteo-desc");
    const iconEl = document.getElementById("meteo-icon");

    if (!cityEl || !tempEl || !descEl || !iconEl) return;

    try {
        const url = `https://api.open-meteo.com/v1/forecast?latitude=45.8206&longitude=8.8251&current=temperature_2m,weather_code`;
        const res = await fetch(url);
        if (!res.ok) throw new Error();
        const data = await res.json();

        const temp = data.current.temperature_2m;
        const code = data.current.weather_code;

        const meteoDesc = {
            0: "Sereno", 1: "Prevalentemente sereno", 2: "Parzialmente nuvoloso", 3: "Nuvoloso",
            45: "Nebbia", 48: "Nebbia ghiacciata", 51: "Pioviggine leggera", 53: "Pioviggine",
            55: "Pioviggine intensa", 61: "Pioggia leggera", 63: "Pioggia", 65: "Pioggia intensa",
            71: "Neve leggera", 73: "Neve", 75: "Neve intensa", 80: "Rovesci leggeri",
            81: "Rovesci", 82: "Rovesci intensi", 95: "Temporale", 96: "Temporale con grandine",
            99: "Temporale forte con grandine"
        };

        const meteoIcon = {
            0: "clear.svg", 1: "cloud.svg", 2: "cloud.svg", 3: "cloud.svg",
            45: "fog.svg", 48: "fog.svg", 51: "rain.svg", 53: "rain.svg",
            55: "rain.svg", 61: "rain.svg", 63: "rain.svg", 65: "rain.svg",
            80: "rain.svg", 81: "rain.svg", 82: "rain.svg", 95: "storm.svg",
            96: "storm.svg", 99: "storm.svg"
        };

        cityEl.textContent = "Varese";
        tempEl.textContent = `${temp}°C`;
        descEl.textContent = meteoDesc[code] || "Condizioni sconosciute";
        descEl.style.color = "";

        iconEl.src = `/img/img/meteo/${meteoIcon[code] || "default.svg"}`;
        iconEl.style.width = "auto";
        iconEl.style.maxWidth = "100px";
        iconEl.style.height = "auto";
    } catch (_) {
        descEl.textContent = "Meteo non disponibile";
        descEl.style.color = "#ff4b6e";
        iconEl.src = "/img/img/meteo/default.svg";
    }
}

/* ============================================================
   SIDEBAR TELEMETRIA VARESE PRO
============================================================ */
(() => {
    const VARESE_LAT = 45.8206;
    const VARESE_LON = 8.8251;
    const CACHE_KEY  = "anonlab_varese_telemetry_v3";
    const CACHE_TTL  = 10 * 60 * 1000;

    let telemetryBooted = false;
    let lastBoundBtn = null;
    let lastBoundSel = null;

    function windCompass(deg) {
        const dirs = ["N", "NE", "E", "SE", "S", "SO", "O", "NO"];
        return dirs[Math.round((Number(deg) || 0) / 45) % 8];
    }

    function setGaugeNeedle(id, value, min, max) {
        const el = document.getElementById(id);
        if (!el || !Number.isFinite(value)) return;
        const ratio = Math.max(0, Math.min(1, (value - min) / (max - min)));
        const angle = -90 + ratio * 180;
        el.setAttribute("transform", `rotate(${angle.toFixed(1)} 60 62)`);
    }

    function updateMoonPhase() {
        const iconEl  = document.getElementById("anon-moon-icon");
        const nameEl  = document.getElementById("anon-moon-name");
        const illumEl = document.getElementById("anon-moon-illum");
        if (!iconEl && !nameEl && !illumEl) return;

        const synodicMonth = 29.53058867;
        const refNewMoon = Date.UTC(2000, 0, 6, 18, 14, 0);
        const age = (((Date.now() - refNewMoon) / 86400000 % synodicMonth) + synodicMonth) % synodicMonth;
        const phase = age / synodicMonth;
        const illum = Math.round(((1 - Math.cos(phase * 2 * Math.PI)) / 2) * 100);

        let icon = "🌑", name = "Luna Nuova";
        if (phase < 0.03 || phase > 0.97) { icon = "🌑"; name = "Luna Nuova"; }
        else if (phase < 0.22) { icon = "🌒"; name = "Luna Crescente"; }
        else if (phase < 0.28) { icon = "🌓"; name = "Primo Quarto"; }
        else if (phase < 0.47) { icon = "🌔"; name = "Gibbosa Crescente"; }
        else if (phase < 0.53) { icon = "🌕"; name = "Luna Piena"; }
        else if (phase < 0.72) { icon = "🌖"; name = "Gibbosa Calante"; }
        else if (phase < 0.78) { icon = "🌗"; name = "Ultimo Quarto"; }
        else { icon = "🌘"; name = "Luna Calante"; }

        if (iconEl)  iconEl.textContent  = `${icon} Fase Lunare`;
        if (nameEl)  nameEl.textContent  = `${name} (${age.toFixed(1)} gg)`;
        if (illumEl) illumEl.textContent = `${illum}% illum.`;
    }

    function updateClockAndNet() {
        const timeEl = document.getElementById("anon-clock-time");
        if (!timeEl) return;

        const now = new Date();
        timeEl.textContent = now.toLocaleTimeString("it-IT", {
            timeZone: "Europe/Rome",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit"
        });

        const dateEl = document.getElementById("anon-clock-date");
        if (dateEl) {
            dateEl.textContent = now.toLocaleDateString("it-IT", {
                timeZone: "Europe/Rome",
                weekday: "long",
                day: "2-digit",
                month: "long",
                year: "numeric"
            });
        }

        const utcEl = document.getElementById("anon-clock-utc");
        if (utcEl) {
            const hh = String(now.getUTCHours()).padStart(2, "0");
            const mm = String(now.getUTCMinutes()).padStart(2, "0");
            const ss = String(now.getUTCSeconds()).padStart(2, "0");
            utcEl.textContent = `${hh}:${mm}:${ss} UTC`;
        }

        const netEl = document.getElementById("anon-net-speed");
        if (netEl) {
            const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
            netEl.textContent = (conn && Number.isFinite(conn.downlink)) ? `${conn.downlink} Mbps` : (navigator.onLine ? "Online" : "Offline");
        }

        const btn = document.getElementById("anon-refresh-btn");
        if (btn && btn !== lastBoundBtn) {
            lastBoundBtn = btn;
            btn.addEventListener("click", () => fetchVareseAll(true));
        }

        const sel = document.getElementById("anon-model-sel");
        if (sel && sel !== lastBoundSel) {
            lastBoundSel = sel;
            sel.addEventListener("change", () => fetchVareseAll(true));
        }

        updateMoonPhase();

        if (!telemetryBooted) {
            telemetryBooted = true;
            fetchVareseAll(false);
            setInterval(() => fetchVareseAll(true), CACHE_TTL);
        }
    }

    function renderData(wx, daily, aq) {
        const setTxt = (id, val) => {
            const el = document.getElementById(id);
            if (el) el.textContent = val;
        };

        if (wx) {
            const hum      = Number(wx.relative_humidity_2m);
            const rain     = Number(wx.precipitation);
            const pressure = Number(wx.pressure_msl);
            const wind     = Number(wx.wind_speed_10m);
            const gusts    = Number(wx.wind_gusts_10m);
            const windDir  = Number(wx.wind_direction_10m);

            setTxt("anon-hum", Number.isFinite(hum) ? `${Math.round(hum)}%` : "--%");
            setTxt("anon-rain", Number.isFinite(rain) ? `${rain.toFixed(1)} mm` : "-- mm");

            if (Number.isFinite(pressure)) {
                setTxt("anon-baro-val", `${Math.round(pressure)} hPa`);
                setGaugeNeedle("anon-baro-needle", pressure, 960, 1050);

                let trend = "Stabile", col = "#00eaff";
                if (pressure >= 1020) { trend = "Alta Pressione"; col = "#00ff99"; }
                else if (pressure <= 1005) { trend = "Bassa Pressione"; col = "#ff4a4a"; }
                const tEl = document.getElementById("anon-baro-trend");
                if (tEl) { tEl.textContent = trend; tEl.style.color = col; }
            }

            if (Number.isFinite(wind)) {
                setTxt("anon-wind-val", `${Math.round(wind)} km/h`);
                setGaugeNeedle("anon-wind-needle", wind, 0, 100);
                setTxt("anon-wind-dir", `Dir: ${windCompass(windDir)} (${Math.round(windDir)}°)`);
            }

            setTxt("anon-wind-gusts", Number.isFinite(gusts) ? `${Math.round(gusts)} km/h` : "-- km/h");
        }

        if (daily) {
            const fmtTime = iso => (iso && iso.length >= 16) ? iso.slice(11, 16) : "--:--";
            setTxt("anon-sunrise", fmtTime(daily.sunrise?.[0]));
            setTxt("anon-sunset",  fmtTime(daily.sunset?.[0]));

            const sec = Number(daily.daylight_duration?.[0]);
            if (Number.isFinite(sec) && sec > 0) {
                const hrs  = Math.floor(sec / 3600);
                const mins = Math.floor((sec % 3600) / 60);
                setTxt("anon-daylight", `${hrs}h ${String(mins).padStart(2, "0")}m`);
            }

            const mr = fmtTime(daily.moonrise?.[0]);
            const ms = fmtTime(daily.moonset?.[0]);
            setTxt("anon-moon-times", `Sorge: ${mr} • Tramonta: ${ms}`);
        }

        if (aq) {
            const aqi    = Number(aq.european_aqi);
            const pm25   = Number(aq.pm2_5);
            const pm10   = Number(aq.pm10);
            const uv     = Number(aq.uv_index);
            const dust   = Number(aq.dust);
            const pollen = (Number(aq.alder_pollen) || 0) + (Number(aq.birch_pollen) || 0) +
                           (Number(aq.grass_pollen) || 0) + (Number(aq.olive_pollen) || 0);

            if (Number.isFinite(aqi)) {
                let lbl = "Ottima", col = "#00ff99";
                if (aqi > 80)      { lbl = "Molto scarsa"; col = "#ff4a4a"; }
                else if (aqi > 60) { lbl = "Scarsa";       col = "#ff7b00"; }
                else if (aqi > 40) { lbl = "Discreta";     col = "#ffcc00"; }
                else if (aqi > 20) { lbl = "Buona";        col = "#00eaff"; }

                const valEl = document.getElementById("anon-aqi-val");
                const lblEl = document.getElementById("anon-aqi-label");
                if (valEl) { valEl.textContent = Math.round(aqi); valEl.style.color = col; }
                if (lblEl) { lblEl.textContent = lbl; lblEl.style.color = col; }
            }

            setTxt("anon-pm25",   Number.isFinite(pm25) ? `${pm25.toFixed(1)} µg/m³` : "--");
            setTxt("anon-pm10",   Number.isFinite(pm10) ? `${pm10.toFixed(1)} µg/m³` : "--");
            setTxt("anon-dust",   Number.isFinite(dust) ? `${dust.toFixed(1)} µg/m³` : "--");
            setTxt("anon-pollen", pollen > 0 ? `${Math.round(pollen)} gr/m³` : "Assenti");
            setTxt("anon-uv",     Number.isFinite(uv) ? uv.toFixed(1) : "--");
        }

        updateMoonPhase();
    }

    async function fetchVareseAll(force = false) {
        const btn   = document.getElementById("anon-refresh-btn");
        const sel   = document.getElementById("anon-model-sel");
        const model = sel ? sel.value : "italia_meteo_arpae_icon_2i";

        try {
            if (!force) {
                try {
                    const raw = sessionStorage.getItem(CACHE_KEY);
                    if (raw) {
                        const c = JSON.parse(raw);
                        if (c && c.model === model && (Date.now() - c.ts) < CACHE_TTL) {
                            renderData(c.wx, c.daily, c.aq);
                            return;
                        }
                    }
                } catch (_) {}
            }

            if (btn) btn.textContent = "⏳ Sync";

            const wxUrl = `https://api.open-meteo.com/v1/forecast?latitude=${VARESE_LAT}&longitude=${VARESE_LON}&models=${encodeURIComponent(model)}&current=relative_humidity_2m,precipitation,pressure_msl,wind_speed_10m,wind_direction_10m,wind_gusts_10m&daily=sunrise,sunset,daylight_duration,moonrise,moonset&timezone=Europe%2FRome&forecast_days=1`;
            const aqUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${VARESE_LAT}&longitude=${VARESE_LON}&domains=cams_europe&current=european_aqi,pm2_5,pm10,dust,uv_index,alder_pollen,birch_pollen,grass_pollen,olive_pollen&timezone=Europe%2FRome`;

const [wxRes, aqRes] = await Promise.allSettled([
                fetch(wxUrl, { cache: "no-store" }).then(r => r.ok ? r.json() : null),
                fetch(aqUrl, { cache: "no-store" }).then(r => r.ok ? r.json() : null)
            ]);

            const wxVal = wxRes.status === "fulfilled" ? wxRes.value : null;
            const wx    = wxVal?.current || null;
            const daily = wxVal?.daily   || null;
            const aq    = aqRes.status === "fulfilled" ? aqRes.value?.current : null;

            renderData(wx, daily, aq);

            if (force) {
                const satImg = document.getElementById("anon-eumetsat-img");
                if (satImg) {
                    satImg.src = `https://view.eumetsat.int/geoserver/wms?service=WMS&version=1.3.0&request=GetMap&layers=mtg_fd:rgb_geocolour&bbox=-6500000,-6500000,6500000,6500000&width=600&height=600&srs=AUTO:97004,9001,0,0&styles=&format=image/png&bgcolor=0x000000&_t=${Date.now()}`;
                }
            }

            try {
                if (wx || aq) {
                    sessionStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), model, wx, daily, aq }));
                }
            } catch (_) {}

            if (btn) btn.textContent = "🔄 Live";
        } catch (_) {
            if (btn) btn.textContent = "🔄 Riprova";
        }
    }

    window.initVareseTelemetry = function () {
        updateClockAndNet();
        if (!window.__vareseClockStarted) {
            window.__vareseClockStarted = true;
            setInterval(updateClockAndNet, 1000);
        }
    };
})();

/* ============================================================
   OROSCOPO — SKY TG24
============================================================ */
async function initOroscopo() {
    const select = document.getElementById("oroscopo-select");
    const img    = document.getElementById("oroscopo-img");
    const text   = document.getElementById("oroscopo-text");
    const link   = document.getElementById("oroscopo-link");

    if (!select || !img || !text || !link || select.dataset.ready === "true") return;
    select.dataset.ready = "true";

    try {
        const res = await fetch("https://anonlab.it/data/oroscopo.json");
        const data = await res.json();
        const baseImg = "https://anonlab.it/img/oroscopo/";

        function updateOroscopo() {
            const sign = select.value;
            const signLabel = select.options[select.selectedIndex]?.text || sign;

            img.src = `${baseImg}${sign}.svg`;
            text.textContent = data[sign] || "Oroscopo non disponibile";
            link.href = `https://tg24.sky.it/lifestyle/oroscopo/${sign}/oggi`;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            link.textContent = `Leggi l'oroscopo di ${signLabel} →`;
        }

        updateOroscopo();
        select.addEventListener("change", updateOroscopo);
    } catch (_) {
        text.textContent = "Oroscopo non disponibile";
    }
}

function iscriviOroscopo() {
    const email = document.getElementById("oroscopo-email")?.value.trim();
    const segno = document.getElementById("oroscopo-select")?.value;
    const optin = document.getElementById("oroscopo-optin")?.checked;

    if (!email || !email.includes("@")) { alert("Inserisci una email valida."); return; }
    if (!segno) { alert("Seleziona il tuo segno zodiacale."); return; }
    if (!optin) { alert("Seleziona la checkbox per confermare."); return; }

    fetch("https://angelonline.altervista.org/backend/save-oroscopo.php", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, segno })
    })
    .then(r => r.text())
    .then(t => alert(t || "Iscrizione registrata correttamente."))
    .catch(() => alert("Si è verificato un errore. Riprova più tardi."));
}

/* ============================================================
   DOM READY — CHUNKING GRAFICO (ZERO TBT)
============================================================ */
document.addEventListener("DOMContentLoaded", async () => {

    // Frame 1: Solo Header e Ticker (Priorità Assoluta FCP / LCP)
    const [hHtml, tHtml] = await Promise.all([partialsCache.header, partialsCache.ticker]);

    const headerEl = document.getElementById("header");
    if (headerEl) {
        headerEl.innerHTML = hHtml;
        if (typeof initSessionTimer === "function") initSessionTimer();
    }

    const tickerEl = document.getElementById("ticker");
    if (tickerEl) {
        tickerEl.innerHTML = tHtml;
        if (typeof loadTickerNews === "function") loadTickerNews();
    }

    // Frame 2: Rilascia il thread principale per azzerare il TBT prima di iniettare Sidebar e Footer
    requestAnimationFrame(async () => {
        const [sbHtml, fHtml] = await Promise.all([partialsCache.sidebar, partialsCache.footer]);

        // Iniezione Sidebar e inizializzazione widget
        const sidebarEl = document.getElementById("sidebar");
        if (sidebarEl) {
            sidebarEl.innerHTML = sbHtml;

            // 3B Meteo (solo su tocco/mouse — con taglio sotto la Sicilia)
            const bmeteoBox = document.getElementById("bmeteo-container");
            if (bmeteoBox) {
                let bmeteoLoaded = false;
                const syncBmeteoHeight = () => {
                    const w = bmeteoBox.clientWidth || 284;
                    bmeteoBox.style.setProperty("overflow", "hidden", "important");
                    bmeteoBox.style.setProperty("height", Math.round(w * 0.98 + 70) + "px", "important");
                };
                const load3BMeteo = () => {
                    if (bmeteoLoaded) return;
                    bmeteoLoaded = true;
                    syncBmeteoHeight();
                    bmeteoBox.innerHTML = '<iframe src="https://www.3bmeteo.com/moduli_esterni/italia_7_giorni/ffffff/1461a1/5e5e5e" sandbox="allow-scripts allow-same-origin allow-popups" width="100%" height="700" frameborder="0" scrolling="no" style="display:block;border:0;" title="Previsioni meteo 7 giorni" loading="lazy"></iframe>';
                    window.addEventListener("resize", syncBmeteoHeight, { passive: true });
                };
                ["wheel", "touchstart", "mousemove", "keydown"].forEach(ev => {
                    window.addEventListener(ev, load3BMeteo, { once: true, passive: true });
                });
            }

            const initSidebarWidgets = () => {
                loadMeteo();
                initOroscopo();
                if (typeof window.initVareseTelemetry === "function") window.initVareseTelemetry();
                if (typeof initRadio === "function") initRadio();
                initCalculator();   // Calcolatrice HUD
                initCyberPlayer();  // Super Player YouTube
                initSpeedtestWidget();
            };

            // rootMargin 0px: Su mobile Lighthouse non carica i widget pesanti a vuoto!
            if ("IntersectionObserver" in window) {
                const sbObs = new IntersectionObserver((entries, obs) => {
                    if (entries.some(e => e.isIntersecting)) {
                        obs.disconnect();
                        initSidebarWidgets();
                    }
                }, { rootMargin: "0px" });
                sbObs.observe(sidebarEl);
            } else {
                initSidebarWidgets();
            }
        }

        // Iniezione Footer e aggiornamento ANNO AUTOMATICO
        const footerEl = document.getElementById("footer");
        if (footerEl) {
            footerEl.innerHTML = fHtml;
            
            // ⭐ Cerca direttamente .footer-copy e aggiorna l'anno dopo il simbolo ©
            const copyEl = footerEl.querySelector(".footer-copy");
            if (copyEl) {
                copyEl.innerHTML = copyEl.innerHTML.replace(/©\s*\d{4}/, `© ${new Date().getFullYear()}`);
            }
        }
       });

    // Operazioni di background posticipate (non rubano banda a Lighthouse)
    const runIdleTasks = () => {
        if (typeof initVisitCounter === "function") initVisitCounter();
        if (typeof checkSiteUpdates === "function") checkSiteUpdates();
    };

    if ("requestIdleCallback" in window) {
        requestIdleCallback(runIdleTasks, { timeout: 4000 });
    } else {
        setTimeout(runIdleTasks, 4000);
    }
});

/* ============================================================
   EVENTI SCROLL, MENU & CALCOLATRICE
============================================================ */
let lastScrollUi = 0;
window.addEventListener("scroll", () => {
    const header = document.querySelector(".site-header");
    if (!header) return;
    const current = window.scrollY;
    if (current > 20 && lastScrollUi <= 20) {
        header.classList.add("scrolled-header");
    } else if (current <= 20 && lastScrollUi > 20) {
        header.classList.remove("scrolled-header");
    }
    lastScrollUi = current;
}, { passive: true });

/* ============================================================
   LOGICA JS AUTO-INIZIALIZZANTE (ZERO CONFLITTI)
============================================================ */
(function() {
  function initCyberCalc() {
    const root = document.querySelector('.cyber-calc-card');
    if (!root || root.dataset.ready === "true") return;
    root.dataset.ready = "true";

    const display = document.getElementById('calc-display');
    const hist = document.getElementById('c-history');
    const hexEl = document.getElementById('c-hex-val');
    const binEl = document.getElementById('c-bin-val');
    const sciDrawer = document.getElementById('c-sci-drawer');
    const sciBtn = document.getElementById('calc-sci-toggle');

    let current = '0';
    let stored = '';
    let op = null;
    let fresh = false;

    // Toggle Scientific Drawer
    if (sciBtn && sciDrawer) {
      sciBtn.addEventListener('click', () => {
        const isOpen = sciDrawer.classList.toggle('open');
        sciBtn.classList.toggle('active', isOpen);
      });
    }

    // Aggiornamento visualizzazioni e Radix
    function render() {
      display.textContent = current;
      if (op && stored !== '') {
        const symbol = op === '*' ? '×' : (op === '/' ? '÷' : op);
        hist.textContent = `${stored} ${symbol}`;
      } else {
        hist.textContent = '\u00A0';
      }

      // Convertitore HEX & BIN
      const num = parseFloat(current);
      if (!isNaN(num) && isFinite(num)) {
        const intVal = Math.floor(Math.abs(num));
        if (intVal <= 0xFFFFFFFF) {
          hexEl.textContent = (num < 0 ? '-' : '') + '0x' + intVal.toString(16).toUpperCase();
          const bStr = intVal.toString(2);
          binEl.textContent = (num < 0 ? '-' : '') + (bStr.length > 12 ? '...' + bStr.slice(-12) : bStr);
        } else {
          hexEl.textContent = 'OVRFLOW';
          binEl.textContent = 'OVRFLOW';
        }
      } else {
        hexEl.textContent = '0x0';
        binEl.textContent = '0000';
      }
    }

    function inputDigit(d) {
      if (current === '0' || fresh || current === 'ERROR') {
        current = (d === '.') ? '0.' : d;
        fresh = false;
      } else {
        if (d === '.' && current.includes('.')) return;
        if (current.length >= 13) return;
        current += d;
      }
      render();
    }

    function handleOp(nextOp) {
      if (op && !fresh) calculate();
      stored = current;
      op = nextOp;
      fresh = true;
      render();
    }

    function calculate() {
      if (!op || stored === '') return;
      const prev = parseFloat(stored);
      const curr = parseFloat(current);
      let res = 0;

      switch(op) {
        case '+': res = prev + curr; break;
        case '-': res = prev - curr; break;
        case '*': res = prev * curr; break;
        case '/': 
          if (curr === 0) {
            current = 'ERR_DIV_0';
            op = null; stored = ''; fresh = true;
            render();
            return;
          }
          res = prev / curr; 
          break;
        default: return;
      }

      // Arrotondamento floating point pulito
      res = Math.round(res * 10000000) / 10000000;
      hist.textContent = `${stored} ${op === '*' ? '×' : op} ${current} =`;
      current = String(res);
      op = null;
      stored = '';
      fresh = true;
      render();
    }

    function handleSpecial(action) {
      const num = parseFloat(current);
      if (isNaN(num)) return;

      switch(action) {
        case 'sq': current = String(Math.round(Math.pow(num, 2) * 100000) / 100000); break;
        case 'sqrt': 
          if (num < 0) { current = 'ERR_SQRT'; break; }
          current = String(Math.round(Math.sqrt(num) * 100000) / 100000); 
          break;
        case 'mod': current = String(num / 100); break;
        case 'pi': current = String(Math.PI.toFixed(6)); break;
        case 'sign': current = String(num * -1); break;
      }
      fresh = true;
      render();
    }

    // Delegazione click
    root.addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (!btn) return;
      e.preventDefault();

      if (btn.dataset.num) inputDigit(btn.dataset.num);
      if (btn.dataset.op) handleOp(btn.dataset.op);
      if (btn.dataset.action === 'eval') calculate();
      if (btn.dataset.action === 'ac') {
        current = '0'; stored = ''; op = null; fresh = false;
        render();
      }
      if (btn.dataset.action === 'del') {
        if (fresh || current.length <= 1 || current.startsWith('ERR')) current = '0';
        else current = current.slice(0, -1);
        render();
      }
      // Tasti scientifici
      if (btn.classList.contains('c-fn')) {
        handleSpecial(btn.dataset.op);
      }
    });

    // Tastiera fisica
    window.addEventListener('keydown', (e) => {
      if (['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
      if (e.key >= '0' && e.key <= '9') inputDigit(e.key);
      else if (e.key === '.' || e.key === ',') inputDigit('.');
      else if (['+', '-', '*', '/'].includes(e.key)) handleOp(e.key);
      else if (e.key === 'Enter' || e.key === '=') { e.preventDefault(); calculate(); }
      else if (e.key === 'Backspace') {
        if (fresh || current.length <= 1) current = '0';
        else current = current.slice(0, -1);
        render();
      }
      else if (e.key === 'Escape') {
        current = '0'; stored = ''; op = null; fresh = false;
        render();
      }
    });

    render();
  }

  // Si auto-avvia sia se il DOM è già pronto, sia quando viene iniettata asincronamente
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCyberCalc);
  } else {
    initCyberCalc();
  }
  // Espone globalmente per il loader della sidebar
  window.initCalculator = initCyberCalc;
})();

/* ============================================================
   CYBER HUD AUDIO ENGINE v3.1 (FIX ERRORE 153 & SEARCH)
============================================================ */
function initCyberPlayer() {
    const root = document.querySelector('.cyber-player-card');
    if (!root || root.dataset.ready === "true") return;
    root.dataset.ready = "true";

    // Dataset Locale Verificato per Slane Castle
    const CATALOG = {
        u2: [
            { id: 'yZEBjBbNZpw', title: '01. Elevation (Live Slane Castle)', sub: '04:55' },
            { id: 'F3e2f4bzumY', title: '02. Streets / All I Want Is You (Slane)', sub: '10:30' },
            { id: '1mdDFyrGkCE', title: '03. Beautiful Day (Live BBC Orchestral)', sub: '05:12' },
            { id: 'Ke8VccK9zRM', title: '04. Until The End Of The World (Live)', sub: '05:10' },
            { id: 'bCP9rkTsbKQ', title: '05. Sunday Bloody Sunday (Live Slane)', sub: '06:20' },
            { id: 'mYMyd2DX34o', title: '06. With Or Without You (Elevation Tour)', sub: '05:30' },
            { id: 'jkwIQCoawxs', title: '07. Bad (Live Elevation Tour)', sub: '06:15' },
            { id: 'I2bdZ2xUsp0', title: '08. Walk On (Live Elevation Tour)', sub: '05:40' },
            { id: 'sIyGPVQR8mk', title: '09. The Fly (Live Elevation Tour)', sub: '04:45' },
            { id: 'iYVEik7Lvc4', title: '10. Every Breaking Wave (Live Acoustic)', sub: '04:45' }
        ],
        cyber: [
            { id: 'jfKfPfyJRdk', title: 'Synthwave Radio 24/7 // Chill & Hack', sub: 'LIVE' },
            { id: '4xDzrJKXOOY', title: 'Cyberpunk Dark Synth Beats', sub: 'LIVE' },
            { id: '5qap5aO4i9A', title: 'Lofi Cyber Cafe Live', sub: 'LIVE' }
        ],
        search: []
    };

    let activeChannel = 'u2';
    let activeTrackId = CATALOG.u2[0].id;
    let isEngaged = false;

    const facade = document.getElementById('c-yt-facade');
    const iframeWrap = document.getElementById('c-yt-iframe-wrap');
    const startBtn = document.getElementById('c-yt-start-btn');
    const nowTitle = document.getElementById('c-yt-now-title');
    const statusBadge = document.getElementById('p-status-badge');
    const searchForm = document.getElementById('c-yt-search-form');
    const searchInput = document.getElementById('c-yt-search-input');
    const playlistBox = document.getElementById('c-yt-playlist');
    const channelBtns = root.querySelectorAll('.p-tab-btn');

    function extractYouTubeId(urlOrId) {
        if (!urlOrId) return '';
        const trimmed = urlOrId.trim();
        if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
        const regExp = /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/;
        const match = trimmed.match(regExp);
        return match ? match[1] : '';
    }

    // ⭐ FIX ERRORE 153: include referrerpolicy corretto e origin esatta
    function loadVideo(id, title) {
        activeTrackId = id;
        nowTitle.innerHTML = `${title} <a href="https://www.youtube.com/watch?v=${encodeURIComponent(id)}" target="_blank" rel="noopener noreferrer" style="color:#00eaff;margin-left:6px;text-decoration:none;font-weight:bold;font-size:9px;background:rgba(0,234,255,0.1);padding:1px 4px;border-radius:3px;border:1px solid rgba(0,234,255,0.3);">[ ↗ YT ]</a>`;
        statusBadge.textContent = 'STREAMING';
        statusBadge.classList.add('live');

        const origin = window.location.origin ? `&origin=${encodeURIComponent(window.location.origin)}` : '';
        const embedUrl = `https://www.youtube.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0&enablejsapi=1${origin}`;

        if (!isEngaged) {
            isEngaged = true;
            facade.style.display = 'none';
            iframeWrap.style.display = 'block';
            iframeWrap.innerHTML = `
                <iframe src="${embedUrl}"
                        referrerpolicy="strict-origin-when-cross-origin"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        allowfullscreen
                        title="AnonLab Cyber Audio Stream"></iframe>
            `;
        } else {
            const iframe = iframeWrap.querySelector('iframe');
            if (iframe) {
                iframe.src = embedUrl;
            }
        }
        highlightActiveTrack();
    }

    function highlightActiveTrack() {
        playlistBox.querySelectorAll('.p-track-item').forEach(item => {
            item.classList.toggle('playing', item.dataset.id === activeTrackId);
        });
    }

    function renderPlaylist(items) {
        const list = items || CATALOG[activeChannel] || [];

        if (list.length === 0) {
            playlistBox.innerHTML = '<div style="font-size:10px; color:#64748b; padding:12px; text-align:center;">Nessun brano in questa lista. Esegui una ricerca sopra.</div>';
            return;
        }

        playlistBox.innerHTML = list.map(t => `
            <div class="p-track-item ${t.id === activeTrackId ? 'playing' : ''}" data-id="${t.id}" data-title="${t.title}" role="button" tabindex="0">
                <span class="p-track-title">${t.title}</span>
                ${t.sub ? `<span class="p-track-sub">${t.sub}</span>` : ''}
                <span class="p-track-btn">▶</span>
            </div>
        `).join('');

        playlistBox.querySelectorAll('.p-track-item').forEach(item => {
            item.onclick = () => loadVideo(item.dataset.id, item.dataset.title);
        });
    }

    // Ricerca Globale tramite Backend Altervista
    async function executeGlobalSearch(query) {
        if (!query || query.trim().length < 2) return;

        // Se è già un link o un ID YouTube diretto
        const directId = extractYouTubeId(query);
        if (directId) {
            loadVideo(directId, `Custom Track [${directId}]`);
            return;
        }

        switchTab('search');
        playlistBox.innerHTML = '<div style="font-size:11px; color:#00eaff; padding:12px; text-align:center;">🛰️ Scansione satellitare YouTube in corso...</div>';

        try {
            const endpoint = `https://angelonline.altervista.org/api/yt-search.php?q=${encodeURIComponent(query.trim())}`;
            const res = await fetch(endpoint);
            if (!res.ok) throw new Error("Backend offline");

            const data = await res.json();

            if (data && data.results && data.results.length > 0) {
                CATALOG.search = data.results.map(r => ({
                    id: r.id,
                    title: r.title,
                    sub: r.duration || r.channel || ''
                }));
                renderPlaylist(CATALOG.search);
            } else {
                playlistBox.innerHTML = '<div style="font-size:10px; color:#ff7b00; padding:12px; text-align:center;">Nessun video trovato per questo termine.</div>';
            }
        } catch (_) {
            playlistBox.innerHTML = '<div style="font-size:10px; color:#ff4d79; padding:12px; text-align:center;">Assicurati che <b>yt-search.php</b> sia caricato su Altervista in /api/!</div>';
        }
    }

    function switchTab(targetChannel) {
        activeChannel = targetChannel;
        channelBtns.forEach(b => b.classList.toggle('active', b.dataset.channel === targetChannel));
        renderPlaylist();
    }

    // Eventi
    startBtn.onclick = () => loadVideo(activeTrackId, nowTitle.textContent);

    channelBtns.forEach(btn => {
        btn.onclick = () => switchTab(btn.dataset.channel);
    });

    searchForm.onsubmit = (e) => {
        e.preventDefault();
        executeGlobalSearch(searchInput.value);
    };

    renderPlaylist();
}

/* ============================================================
   ANONLAB · DEFINITIVE CYBER SPEEDTEST ENGINE (HYPER-SCALE 25G+)
   Metadata Edge, Bufferbloat Grade, P90 Throughput & ASCII Report
============================================================ */
function initSpeedtestWidget() {
    const root = document.getElementById("anon-speedtest-widget");
    if (!root || root.dataset.ready === "true") return;
    root.dataset.ready = "true";

    const needle       = document.getElementById("st-needle");
    const liveSpeed    = document.getElementById("st-live-speed");
    const liveUnit     = document.getElementById("st-live-unit");
    const badge        = document.getElementById("st-badge");
    const statusDot    = document.getElementById("st-status-dot");
    const progFill     = document.getElementById("st-progress-fill");
    const startBtn     = document.getElementById("st-start-btn");
    const copyBtn      = document.getElementById("st-copy-btn");

    const pingEl       = document.getElementById("st-ping");
    const jitterEl     = document.getElementById("st-jitter");
    const downEl       = document.getElementById("st-down");
    const upEl         = document.getElementById("st-up");
    const bloatGradeEl = document.getElementById("st-bloat-grade");
    const bloatMsEl    = document.getElementById("st-bloat-ms");
    const lossEl       = document.getElementById("st-loss-val");
    const metaIspEl    = document.getElementById("st-meta-isp");
    const metaNodeEl   = document.getElementById("st-meta-node");

    if (!startBtn || !needle) return;

    let isTesting = false;
    let lastTelemetryReport = null;
    let netMetadata = {
        isp: "In attesa...",
        asn: "--",
        ip: "--",
        colo: "--",
        city: "--",
        proto: "HTTP/2"
    };

    // Auto-Ranging ceiling: da 100M fino a 25.000 Mbps
    function getDynamicCeiling(currentMbps) {
        if (currentMbps < 80)    return 100;
        if (currentMbps < 850)   return 1000;
        if (currentMbps < 2300)  return 2500;
        if (currentMbps < 9200)  return 10000;
        return 25000;
    }

    function updateNeedle(mbps) {
        const val = Math.max(0, Number(mbps) || 0);
        const ceiling = getDynamicCeiling(val);
        const normalized = Math.min(1, Math.log10(val + 1) / Math.log10(ceiling + 1));
        const deg = -90 + (normalized * 180);
        needle.setAttribute("transform", `rotate(${deg.toFixed(1)} 80 85)`);
    }

    function formatSpeed(mbps) {
        if (mbps >= 1000) {
            return { val: (mbps / 1000).toFixed(2), unit: "Gbps" };
        }
        return { val: (mbps >= 100) ? Math.round(mbps) : mbps.toFixed(1), unit: "Mbps" };
    }

    function setHUD(mbps, stageLabel, progressPercent) {
        const fmt = formatSpeed(mbps);
        if (liveSpeed) liveSpeed.textContent = fmt.val;
        if (liveUnit)  liveUnit.textContent = `${fmt.unit} ${stageLabel ? `(${stageLabel})` : ""}`;
        if (progressPercent !== undefined && progFill) {
            progFill.style.width = `${Math.min(100, Math.max(0, progressPercent))}%`;
        }
    }

    // Calcolo 90° Percentile scientifico (scarta i micro-drop di sistema)
    function calculateP90(samples) {
        if (!samples || samples.length === 0) return 0;
        const valid = samples.filter(s => s > 0).sort((a, b) => a - b);
        if (valid.length === 0) return 0;
        const idx = Math.floor(valid.length * 0.90);
        return valid[Math.min(idx, valid.length - 1)];
    }

    // 0. TELEMETRIA EDGE AUTOMATICA (ISP / POP / Protocollo)
    async function fetchNetworkMetadata() {
        try {
            const res = await fetch("https://speed.cloudflare.com/meta", { cache: "no-store", mode: "cors" });
            if (res.ok) {
                const data = await res.json();
                netMetadata = {
                    isp: data.asOrganization || `AS${data.asn}`,
                    asn: `AS${data.asn || "--"}`,
                    ip: data.clientIp || "--",
                    colo: data.colo || "--",
                    city: data.city || "--",
                    proto: data.httpProtocol || "HTTP/2"
                };
            }
        } catch (_) {
            netMetadata.isp = "Rete Esterna";
            netMetadata.colo = "MXP";
        }
        if (metaIspEl)  metaIspEl.textContent = netMetadata.isp;
        if (metaNodeEl) metaNodeEl.textContent = `${netMetadata.colo} (${netMetadata.proto})`;
    }

    // Rileva metadata fin dal primo rendering
    fetchNetworkMetadata();

    // 1. LATENZA IDLE, JITTER & PACKET LOSS
    async function testPingAndLoss() {
        const samples = [];
        let lostCount = 0;
        const totalPings = 10;
        const pingUrl = "https://speed.cloudflare.com/__down?bytes=0";

        for (let i = 0; i < totalPings; i++) {
            const start = performance.now();
            try {
                const r = await fetch(`${pingUrl}&_t=${Math.random()}`, { cache: "no-store", mode: "cors" });
                if (r.ok) {
                    const rtt = performance.now() - start;
                    if (i > 0) samples.push(rtt);
                } else {
                    lostCount++;
                }
            } catch (_) {
                lostCount++;
            }
            await new Promise(r => setTimeout(r, 35));
        }

        const lossPct = ((lostCount / totalPings) * 100).toFixed(1);
        if (lossEl) {
            lossEl.textContent = `${lossPct}%`;
            lossEl.style.color = (Number(lossPct) > 0) ? "#ff4a4a" : "#00ff99";
        }

        if (samples.length === 0) return { idlePing: 20, jitter: 1, lossPct };

        samples.sort((a, b) => a - b);
        if (samples.length > 4) { samples.pop(); samples.shift(); }

        const avgPing = samples.reduce((a, b) => a + b, 0) / samples.length;
        let diffs = 0;
        for (let i = 1; i < samples.length; i++) {
            diffs += Math.abs(samples[i] - samples[i - 1]);
        }
        const jitter = diffs / (samples.length - 1);

        return {
            idlePing: Math.max(1, Math.round(avgPing)),
            jitter: Math.max(1, Math.round(jitter)),
            lossPct
        };
    }

    // 2. DOWNLOAD ADATTIVO MULTI-STREAM CON MONITOR BUFFERBLOAT
    async function testDownloadWithBloat(idlePing) {
        const TOTAL_DURATION = 6500;
        const WARMUP_TIME    = 1500;
        let concurrency = 3;
        let chunkSize   = 15000000;

        // Micro-probe per tarare il numero di stream
        try {
            const t0 = performance.now();
            const pRes = await fetch(`https://speed.cloudflare.com/__down?bytes=2500000&_t=${Math.random()}`, { cache: "no-store", mode: "cors" });
            const pBuf = await pRes.arrayBuffer();
            const pSpeed = ((pBuf.byteLength * 8) / ((performance.now() - t0) / 1000)) / 1e6;

            if (pSpeed > 1800) { concurrency = 8; chunkSize = 60000000; }
            else if (pSpeed > 600) { concurrency = 6; chunkSize = 35000000; }
            else if (pSpeed > 150) { concurrency = 4; chunkSize = 20000000; }
            else { concurrency = 2; chunkSize = 5000000; }
        } catch (_) {}

        const controller = new AbortController();
        const startTime = performance.now();

        let totalLoaded = 0;
        let warmupPassed = false;
        let lastSampleTime = startTime;
        let lastSampleBytes = 0;
        const throughputSamples = [];
        const loadedPings = [];

        const stopTimeout = setTimeout(() => controller.abort(), TOTAL_DURATION);

        // Monitor Latenza sotto carico (Loaded Ping) ogni 400ms
        const bloatInterval = setInterval(async () => {
            if (controller.signal.aborted) return;
            const pStart = performance.now();
            try {
                await fetch(`https://speed.cloudflare.com/__down?bytes=0&_t=${Math.random()}`, { signal: controller.signal, cache: "no-store", mode: "cors" });
                loadedPings.push(performance.now() - pStart);
            } catch (_) {}
        }, 400);

        async function streamWorker() {
            while (!controller.signal.aborted) {
                try {
                    const url = `https://speed.cloudflare.com/__down?bytes=${chunkSize}&_t=${Math.random()}`;
                    const res = await fetch(url, { signal: controller.signal, cache: "no-store", mode: "cors" });
                    const reader = res.body.getReader();

                    while (!controller.signal.aborted) {
                        const { done, value } = await reader.read();
                        if (done) break;

                        totalLoaded += value.byteLength;
                        const now = performance.now();

                        if (!warmupPassed && (now - startTime) >= WARMUP_TIME) {
                            warmupPassed = true;
                        }

                        if (now - lastSampleTime >= 90) {
                            const deltaSec = (now - lastSampleTime) / 1000;
                            const deltaBits = (totalLoaded - lastSampleBytes) * 8;
                            const instantMbps = (deltaBits / deltaSec) / 1e6;

                            if (warmupPassed && instantMbps > 0) {
                                throughputSamples.push(instantMbps);
                            }

                            const elapsed = now - startTime;
                            updateNeedle(instantMbps);
                            setHUD(instantMbps, "Down", 20 + ((elapsed / TOTAL_DURATION) * 40));

                            lastSampleTime = now;
                            lastSampleBytes = totalLoaded;
                        }
                    }
                } catch (e) {
                    if (e.name === "AbortError") break;
                }
            }
        }

        const workers = Array.from({ length: concurrency }, () => streamWorker());
        await Promise.allSettled(workers);
        clearTimeout(stopTimeout);
        clearInterval(bloatInterval);

        // Calcolo P90
        const p90Down = calculateP90(throughputSamples);
        const avgLoadedPing = loadedPings.length ? (loadedPings.reduce((a, b) => a + b, 0) / loadedPings.length) : idlePing;

        return {
            downMbps: p90Down || ((totalLoaded * 8) / (TOTAL_DURATION / 1000) / 1e6),
            loadedPingDown: Math.round(avgLoadedPing)
        };
    }

    // 3. UPLOAD ADATTIVO MULTI-SOCKET
    function testUploadAdaptive(idlePing) {
        return new Promise((resolve) => {
            const TOTAL_DURATION = 5500;
            const WARMUP_TIME    = 1200;
            const CONCURRENCY    = 4;
            const CHUNK_SIZE     = 8 * 1024 * 1024; // 8MB

            const payload = new Uint8Array(CHUNK_SIZE);
            const startTime = performance.now();

            let activeXHRs = [];
            let totalSent = 0;
            let warmupPassed = false;
            let lastSampleTime = startTime;
            let lastSampleBytes = 0;
            const upSamples = [];
            const loadedPingsUp = [];

            const stopAll = () => {
                activeXHRs.forEach(x => { try { x.abort(); } catch(_) {} });
                clearInterval(bloatUpInt);
            };

            const endTimer = setTimeout(() => {
                stopAll();
                const p90Up = calculateP90(upSamples);
                const avgLoadedUp = loadedPingsUp.length ? (loadedPingsUp.reduce((a, b) => a + b, 0) / loadedPingsUp.length) : idlePing;
                resolve({
                    upMbps: p90Up || ((totalSent * 8) / (TOTAL_DURATION / 1000) / 1e6),
                    loadedPingUp: Math.round(avgLoadedUp)
                });
            }, TOTAL_DURATION);

            const bloatUpInt = setInterval(async () => {
                const p0 = performance.now();
                try {
                    await fetch(`https://speed.cloudflare.com/__down?bytes=0&_t=${Math.random()}`, { cache: "no-store", mode: "cors" });
                    loadedPingsUp.push(performance.now() - p0);
                } catch (_) {}
            }, 450);

            function spawnWorker() {
                if (performance.now() - startTime >= TOTAL_DURATION) return;
                const xhr = new XMLHttpRequest();
                activeXHRs.push(xhr);
                xhr.open("POST", `https://speed.cloudflare.com/__up?_t=${Math.random()}`, true);

                let prev = 0;
                xhr.upload.onprogress = (e) => {
                    const now = performance.now();
                    totalSent += (e.loaded - prev);
                    prev = e.loaded;

                    if (!warmupPassed && (now - startTime) >= WARMUP_TIME) {
                        warmupPassed = true;
                    }

                    if (now - lastSampleTime >= 90) {
                        const deltaSec = (now - lastSampleTime) / 1000;
                        const deltaBits = (totalSent - lastSampleBytes) * 8;
                        const instantUp = (deltaBits / deltaSec) / 1e6;

                        if (warmupPassed && instantUp > 0) upSamples.push(instantUp);

                        const elapsed = now - startTime;
                        updateNeedle(instantUp);
                        setHUD(instantUp, "Up", 60 + ((elapsed / TOTAL_DURATION) * 40));

                        lastSampleTime = now;
                        lastSampleBytes = totalSent;
                    }
                };

                xhr.onload = xhr.onerror = () => {
                    if (performance.now() - startTime < TOTAL_DURATION) spawnWorker();
                };
                xhr.send(payload);
            }

            for (let i = 0; i < CONCURRENCY; i++) spawnWorker();
        });
    }

    // Valutazione Bufferbloat Grading (Waveform Standard)
    function evaluateBufferbloat(deltaMs) {
        if (deltaMs <= 5)   return { grade: "A+", col: "#00ff99" };
        if (deltaMs <= 25)  return { grade: "A",  col: "#00ff99" };
        if (deltaMs <= 60)  return { grade: "B",  col: "#7fdfff" };
        if (deltaMs <= 150) return { grade: "C",  col: "#ffaa00" };
        if (deltaMs <= 300) return { grade: "D",  col: "#ff7b00" };
        return { grade: "F", col: "#ff4a4a" };
    }

    // ESECUZIONE COMPLETA
    async function runSpeedTest() {
        if (isTesting) return;
        isTesting = true;
        startBtn.disabled = true;
        copyBtn.disabled = true;
        startBtn.textContent = "DIAGNOSTICA AVANZATA...";
        if (statusDot) statusDot.classList.add("active");

        updateNeedle(0);
        setHUD(0, "", 5);
        if (pingEl) pingEl.textContent = "--";
        if (jitterEl) jitterEl.textContent = "--";
        if (downEl) downEl.textContent = "--";
        if (upEl) upEl.textContent = "--";
        if (bloatGradeEl) { bloatGradeEl.textContent = "--"; bloatGradeEl.style.color = "#00ff99"; }
        if (bloatMsEl) bloatMsEl.textContent = "(--)";

        // Refresh metadata ISP
        await fetchNetworkMetadata();

        // 1. Ping, Jitter & Loss
        if (badge) { badge.textContent = "PING & LOSS"; badge.classList.add("working"); }
        const { idlePing, jitter, lossPct } = await testPingAndLoss();
        if (pingEl) pingEl.textContent = idlePing;
        if (jitterEl) jitterEl.textContent = jitter;
        setHUD(0, "", 20);

        // 2. Download P90 + Loaded Ping
        if (badge) badge.textContent = "DOWNLOAD (P90)";
        const { downMbps, loadedPingDown } = await testDownloadWithBloat(idlePing);
        const fmtDown = formatSpeed(downMbps);
        if (downEl) {
            downEl.innerHTML = `${fmtDown.val} <small style="font-size:8px;color:#7fdfff;">${fmtDown.unit}</small>`;
        }

        updateNeedle(0);
        setHUD(0, "", 60);
        await new Promise(r => setTimeout(r, 200));

        // 3. Upload P90 + Loaded Ping Up
        if (badge) badge.textContent = "UPLOAD (MULTI-XHR)";
        const { upMbps, loadedPingUp } = await testUploadAdaptive(idlePing);
        const fmtUp = formatSpeed(upMbps);
        if (upEl) {
            upEl.innerHTML = `${fmtUp.val} <small style="font-size:8px;color:#7fdfff;">${fmtUp.unit}</small>`;
        }

        // Calcolo Bufferbloat finale
        const maxBloatDelta = Math.max(0, Math.max(loadedPingDown, loadedPingUp) - idlePing);
        const bloatRating = evaluateBufferbloat(maxBloatDelta);
        if (bloatGradeEl) {
            bloatGradeEl.textContent = bloatRating.grade;
            bloatGradeEl.style.color = bloatRating.col;
        }
        if (bloatMsEl) {
            bloatMsEl.textContent = `(+${Math.round(maxBloatDelta)}ms)`;
        }

        // Ripristino Finale
        setHUD(downMbps, "Down", 100);
        updateNeedle(downMbps);
        if (badge) { badge.textContent = "DIAGNOSTICA COMPLETATA"; badge.classList.remove("working"); }
        if (statusDot) statusDot.classList.remove("active");

        startBtn.disabled = false;
        copyBtn.disabled = false;
        startBtn.textContent = "🔄 RIPETI DIAGNOSTICA";
        isTesting = false;

        // Salva stringa report formattata ASCII
        const adesso = new Date();
        lastTelemetryReport = 
`===========================================
⚡ ANONLAB // NET.SPEED TELEMETRY REPORT
===========================================
TIMESTAMP:    ${adesso.toLocaleDateString("it-IT")} - ${adesso.toLocaleTimeString("it-IT")}
ISP / ASN:    ${netMetadata.isp} (${netMetadata.asn})
EDGE NODE:    ${netMetadata.city} [${netMetadata.colo}] // ${netMetadata.proto}
CLIENT IP:    ${netMetadata.ip}
-------------------------------------------
PING IDLE:    ${idlePing} ms  |  JITTER: ${jitter} ms
PACKET LOSS:  ${lossPct}%
BUFFERBLOAT:  +${Math.round(maxBloatDelta)} ms  [Grade: ${bloatRating.grade}]
DOWNLOAD P90: ${fmtDown.val} ${fmtDown.unit}
UPLOAD P90:   ${fmtUp.val} ${fmtUp.unit}
ENGINE:       Hyper-Scale Adaptive Pipelining
===========================================`;
    }

    // COPIA REPORT SOC
    copyBtn.addEventListener("click", () => {
        if (!lastTelemetryReport) return;
        navigator.clipboard.writeText(lastTelemetryReport).then(() => {
            const oldTxt = copyBtn.textContent;
            copyBtn.textContent = "✓ COPIATO!";
            copyBtn.style.color = "#00ff99";
            setTimeout(() => {
                copyBtn.textContent = oldTxt;
                copyBtn.style.color = "#38bdf8";
            }, 2000);
        });
    });

    startBtn.addEventListener("click", runSpeedTest);
}

window.initSpeedtestWidget = initSpeedtestWidget;

/* ============================================================
   ANONLAB — CONTATORE VISITE
============================================================ */
var ANONLAB = ANONLAB || {};
ANONLAB.api = "https://angelonline.altervista.org/counter/";

function anonlabVisitId() {
    try {
        var id = localStorage.getItem("anonlab_vid");
        if (!id) {
            id = Math.random().toString(36).slice(2) + Date.now().toString(36);
            localStorage.setItem("anonlab_vid", id);
        }
        return id;
    } catch (_) { return ""; }
}

function anonlabPage() {
    var path = (window.location.pathname || "").toLowerCase();
    if (path === "" || path === "/" || path === "/index.html" || path.endsWith("/")) return "index.html";
    var parts = path.split("/").filter(Boolean);
    var last = parts.length ? parts[parts.length - 1] : "index.html";
    return last.replace(/[^a-z0-9._-]/g, "").slice(0, 60) || "index.html";
}

function anonlabDevice() {
    var touch = (window.matchMedia && window.matchMedia("(pointer: coarse)").matches) || navigator.maxTouchPoints > 1;
    var w = (window.screen && window.screen.width) ? window.screen.width : 1024;
    return touch ? (w < 768 ? "mobile" : "tablet") : "desktop";
}

function anonlabNum(value) {
    return new Intl.NumberFormat("it-IT").format(Number(value) || 0);
}

function anonlabSet(id, value) {
    var el = document.getElementById(id);
    if (el) el.textContent = value;
}

function loadCounterData() {
    fetch(ANONLAB.api + "update.php?ping=1&vid=" + encodeURIComponent(ANONLAB.vid) + "&t=" + Date.now(), { cache: "no-store" })
        .then(r => r.json())
        .then(updateCounterUI)
        .catch(() => {});
}

function initVisitCounter() {
    ANONLAB.vid = anonlabVisitId();
    fetch(ANONLAB.api + "update.php?page=" + encodeURIComponent(anonlabPage()) +
          "&vid=" + encodeURIComponent(ANONLAB.vid) +
          "&device=" + anonlabDevice() + "&t=" + Date.now(), { cache: "no-store" })
        .then(r => r.json())
        .then(updateCounterUI)
        .catch(() => {});

    if (!window.__anonlabTimersStarted) {
        window.__anonlabTimersStarted = true;
        setInterval(loadCounterData, 30000);
        anonlabPulse();
    }
}

function updateCounterUI(data) {
    if (!data || data.error) return;

    anonlabSet("visit-unique",   anonlabNum(data.unique));
    anonlabSet("visit-counter",  anonlabNum(data.total));
    anonlabSet("visit-today",    anonlabNum(data.today ? data.today.visits : 0));
    anonlabSet("online-users",   anonlabNum(data.online_count));
    anonlabSet("page-counter",   anonlabNum(data.total_pages));

    var currentPageKey = anonlabPage();
    var pagesObj = data.pages || {};
    anonlabSet("current-page-count", anonlabNum(pagesObj[currentPageKey] || 0));

    var today   = data.today || {};
    var mobile  = Number(today.mobile) || 0;
    var desktop = Number(today.desktop) || 0;
    var tablet  = Number(today.tablet) || 0;
    var totale  = mobile + desktop + tablet;

    anonlabSet("dev-mobile",  anonlabNum(mobile));
    anonlabSet("dev-desktop", anonlabNum(desktop));
    anonlabSet("dev-tablet",  anonlabNum(tablet));

    if (totale > 0) {
        var barM = document.getElementById("bar-mobile");
        var barD = document.getElementById("bar-desktop");
        var barT = document.getElementById("bar-tablet");
        if (barM) barM.style.width = Math.round(mobile * 100 / totale) + "%";
        if (barD) barD.style.width = Math.round(desktop * 100 / totale) + "%";
        if (barT) barT.style.width = Math.round(tablet * 100 / totale) + "%";
    }

    var list = document.getElementById("pages-list");
    if (list && data.pages) {
        var nomi = Object.keys(data.pages).sort((a, b) => data.pages[b] - data.pages[a]);
        var frag = document.createDocumentFragment();
        nomi.forEach(function (nome) {
            var li = document.createElement("li");
            li.style.cssText = "display:flex;justify-content:space-between;gap:10px;padding:3px 0;border-bottom:1px dashed rgba(255,255,255,.06);";
            li.innerHTML = `<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${nome}</span><span style="color:#00ffcc;font-weight:700;">${anonlabNum(data.pages[nome])}</span>`;
            frag.appendChild(li);
        });
        list.innerHTML = "";
        list.appendChild(frag);
    }

    var ora = new Date().getHours();
    anonlabSet("visit-greeting", (ora < 12) ? "Buongiorno!" : (ora < 18) ? "Buon pomeriggio!" : "Buona serata!");
    var adesso = new Date();
    anonlabSet("visit-date", adesso.toLocaleDateString("it-IT"));
    anonlabSet("visit-time", adesso.toLocaleTimeString("it-IT"));
}

function anonlabPulse() {
    var dot = document.getElementById("online-dot");
    if (!dot) { setTimeout(anonlabPulse, 500); return; }
    dot.style.transition = "opacity 0.6s ease-in-out";
    var acceso = true;
    setInterval(() => {
        acceso = !acceso;
        dot.style.opacity = acceso ? "1" : "0.2";
    }, 800);
}

/* ============================================================
   NOTIFICHE AGGIORNAMENTI (GitHub Commit Tracker)
============================================================ */
async function checkSiteUpdates() {
    try {
        const res = await fetch("https://angelonline.altervista.org/backend/update-check.php?t=" + Date.now(), { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (!data || !data.update_id || document.getElementById("anonlab-update-toast")) return;

        if (!document.getElementById("anonlab-toast-keyframes")) {
            const style = document.createElement("style");
            style.id = "anonlab-toast-keyframes";
            style.textContent = `@keyframes anonlabFadeInUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }`;
            document.head.appendChild(style);
        }

        const toast = document.createElement("div");
        toast.id = "anonlab-update-toast";
        toast.innerHTML = `
            <div style="position:fixed;bottom:20px;left:20px;z-index:99999;max-width:320px;width:calc(100vw - 40px);background:#030712;border:1px solid #00eaff;border-radius:8px;padding:14px 16px;box-shadow:0 0 25px rgba(0,234,255,0.25);font-family:sans-serif;animation:anonlabFadeInUp 0.4s ease forwards;">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                    <span style="font-family:monospace;font-size:0.7rem;color:#34d399;background:#0a0f14;padding:2px 6px;border-radius:4px;border:1px solid #1e293b;">● REVISIONE [${data.updated_at}]</span>
                    <button id="close-toast-btn" style="background:none;border:none;color:#64748b;cursor:pointer;font-size:1rem;line-height:1;padding:2px 6px;">✕</button>
                </div>
                <p style="margin:0 0 6px 0;color:#fff;font-size:0.85rem;font-weight:600;">Sezione "${data.page_name}" aggiornata</p>
                <p style="margin:0 0 12px 0;color:#94a3b8;font-size:0.78rem;line-height:1.45;">${data.description}</p>
                <div style="display:flex;justify-content:flex-end;">
                    <a href="${data.url}" style="color:#030712;background:#00eaff;text-decoration:none;font-size:0.75rem;font-weight:700;padding:6px 14px;border-radius:4px;">Scopri le novità →</a>
                </div>
            </div>
        `;
        document.body.appendChild(toast);
        document.getElementById("close-toast-btn")?.addEventListener("click", () => toast.remove());
        setTimeout(() => toast.remove(), 14000);
    } catch (_) {}
}
