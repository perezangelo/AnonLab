/* ============================================================
   ANONLAB — MAIN CORE LOGIC
============================================================ */

if (!sessionStorage.getItem("anonlabStartTime")) {
    sessionStorage.setItem("anonlabStartTime", Date.now().toString());
}

function initRadio() {
    const selector = document.getElementById("radioSelector");
    if (!selector || selector.dataset.ready === "true") return;
    selector.dataset.ready = "true";

    selector.addEventListener("change", () => {
        const url = selector.value;
        if (url) window.open(url, "_blank", "noopener,noreferrer");
    });
}

function initYouTubePlayer() {
    const selector = document.getElementById("ytSelector");
    const iframe   = document.getElementById("ytPlayer");

    if (!selector || !iframe || selector.dataset.ready === "true") return;
    selector.dataset.ready = "true";

    selector.addEventListener("change", () => {
        const id = selector.value;
        if (id) iframe.src = `https://www.youtube.com/embed/${encodeURIComponent(id)}?autoplay=1`;
    });
}

// Delegazione eventi unica per la navbar mobile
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

    if (nav && nav.classList.contains("open") && !e.target.closest(".site-header")) {
        nav.classList.remove("open");
        const toggleBtn = document.getElementById("navToggle") || document.querySelector(".nav-toggle");
        if (toggleBtn) toggleBtn.setAttribute("aria-expanded", "false");
    }
});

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
        const elapsed = Math.max(0, Math.floor((Date.now() - getStartTime()) / 1000));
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
