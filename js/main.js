/* ============================================================
   ANONLAB — MAIN CORE LOGIC
============================================================ */

// 1. Session Storage Start
if (!sessionStorage.getItem("anonlabStartTime")) {
    sessionStorage.setItem("anonlabStartTime", Date.now().toString());
}

// 2. Radio On-Air Selector
function initRadio() {
    const selector = document.getElementById("radioSelector");
    if (!selector || selector.dataset.ready === "true") return;
    selector.dataset.ready = "true";

    selector.addEventListener("change", () => {
        const url = selector.value;
        if (url) window.open(url, "_blank", "noopener,noreferrer");
    });
}

// 3. YouTube Player Widget
function initYouTubePlayer() {
    const selector = document.getElementById("ytSelector");
    const iframe   = document.getElementById("ytPlayer");

    if (!selector || !iframe || selector.dataset.ready === "true") return;
    selector.dataset.ready = "true";

    selector.addEventListener("change", () => {
        const id = selector.value;
        if (id) {
            iframe.src = `https://www.youtube.com/embed/${encodeURIComponent(id)}?autoplay=1`;
        }
    });
}

// 4. Navbar Mobile — Delegazione Eventi Globale (Nessun listener duplicato)
document.addEventListener("click", function (e) {
    const toggle = e.target.closest(".nav-toggle");
    const nav = document.getElementById("mainNav") || document.querySelector(".main-nav");

    if (toggle) {
        if (nav) {
            const isOpen = nav.classList.toggle("open");
            toggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
        }
        return;
    }

    // Chiude il menu se si tocca fuori
    if (nav && nav.classList.contains("open") && !e.target.closest(".site-header")) {
        nav.classList.remove("open");
        const toggleBtn = document.getElementById("navToggle") || document.querySelector(".nav-toggle");
        if (toggleBtn) toggleBtn.setAttribute("aria-expanded", "false");
    }
});

// 5. Timer di Sessione Utente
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

        const hours   = String(Math.floor(elapsed / 3600)).padStart(2, "0");
        const minutes = String(Math.floor((elapsed % 3600) / 60)).padStart(2, "0");
        const seconds = String(elapsed % 60).padStart(2, "0");

        timerEl.textContent = `● ONLINE SESSION: ${hours}:${minutes}:${seconds}`;
    }

    const timer = document.getElementById("session-timer");
    if (!timer) return;

    window.__anonlabTimerRunning = true;
    updateDisplay(timer);

    if (window.__anonlabTimerInterval) clearInterval(window.__anonlabTimerInterval);
    window.__anonlabTimerInterval = setInterval(() => {
        const currentTimer = document.getElementById("session-timer");
        if (currentTimer) updateDisplay(currentTimer);
    }, 1000);
}

// 6. Bootstrap Iniziale
function startAnonLabApp() {
    if (typeof initRadio === "function") initRadio();
    if (typeof initYouTubePlayer === "function") initYouTubePlayer();
    initSessionTimer();
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startAnonLabApp, { once: true });
} else {
    startAnonLabApp();
}
