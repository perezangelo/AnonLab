function serverSVG() {
    return `
        <svg width="24" height="24" fill="#00eaff" viewBox="0 0 24 24">
            <path d="M3 3h18v6H3V3zm0 12h18v6H3v-6zm2-9h2v2H5V6zm0 12h2v2H5v-2z"/>
        </svg>
    `;
}

function apiSVG() {
    return `
        <svg width="24" height="24" fill="#00eaff" viewBox="0 0 24 24">
            <path d="M12 2l4 4-4 4-4-4 4-4zm0 12l4 4-4 4-4-4 4-4zm10-6l-4 4-4-4 4-4 4 4zm-20 0l4 4 4-4-4-4-4 4z"/>
        </svg>
    `;
}

function newsSVG() {
    return `
        <svg width="24" height="24" fill="#00eaff" viewBox="0 0 24 24">
            <path d="M4 4h16v14H4V4zm2 2v10h12V6H6zm2 2h8v2H8V8zm0 4h5v2H8v-2z"/>
        </svg>
    `;
}

function dnsSVG() {
    return `
        <svg width="24" height="24" fill="#00eaff" viewBox="0 0 24 24">
            <path d="M12 2l9 4v6c0 5-4 9-9 10-5-1-9-5-9-10V6l9-4zm0 2.2L5 7v5c0 4.1 3 7.6 7 8.3 4-0.7 7-4.2 7-8.3V7l-7-2.8z"/>
        </svg>
    `;
}

function sslSVG() {
    return `
        <svg width="24" height="24" fill="#00eaff" viewBox="0 0 24 24">
            <path d="M12 1a5 5 0 00-5 5v4H5v12h14V10h-2V6a5 5 0 00-5-5zm-3 5a3 3 0 016 0v4H9V6z"/>
        </svg>
    `;
}

function dbSVG() {
    return `
        <svg width="24" height="24" fill="#00eaff" viewBox="0 0 24 24">
            <path d="M12 2C7 2 3 3.8 3 6v12c0 2.2 4 4 9 4s9-1.8 9-4V6c0-2.2-4-4-9-4zm0 2c4 0 7 1.3 7 2s-3 2-7 2-7-1.3-7-2 3-2 7-2zm0 14c-4 0-7-1.3-7-2V9c1.5 1 4.5 1.5 7 1.5s5.5-.5 7-1.5v7c0 .7-3 2-7 2z"/>
        </svg>
    `;
}

function getStatusColor(status) {
    if (!status || typeof status !== "string") return "#ff4444";
    status = status.toLowerCase();
    if (status === "online" || status === "valid") return "#00ff7f";
    if (status === "warning") return "#ffcc00";
    return "#ff4444";
}

async function initSystemStatus() {
    const box = document.getElementById("system-status-grid");
    if (!box) return;

    async function loadStatus() {
        try {
            const res = await fetch("https://angelonline.altervista.org/backend/system-status.php?ts=" + Date.now(), {
                method: "GET",
                credentials: "omit",
                headers: {
                    "Accept": "application/json"
                }
            });

            if (!res.ok) throw new Error("Risposta non valida dal server");
            const status = await res.json();

            // ⭐ Rileva se è mobile
            const isMobile = window.innerWidth <= 768;

            const grid = document.createElement("div");
            grid.id = "system-status-inner-grid";
            grid.style.display = "grid";
            // ⭐ SU MOBILE FORZA 2 COLONNE AFFIANCATE (repeat(2, 1fr))
            grid.style.gridTemplateColumns = isMobile ? "repeat(2, 1fr)" : "repeat(auto-fit, minmax(240px, 1fr))";
            grid.style.gap = isMobile ? "8px" : "18px";
            grid.style.marginTop = "10px";
            grid.style.width = "100%";
            grid.style.boxSizing = "border-box";

            const items = [
                { name: "Server", data: status.server, icon: serverSVG() },
                { name: "API", data: status.api, icon: apiSVG() },
                { name: "DNS", data: status.dns, icon: dnsSVG() },
                { name: "SSL", data: status.ssl, icon: sslSVG() },
                { name: "Database", data: status.database, icon: dbSVG() },
                { name: "News Feed", data: status.newsFeed, icon: newsSVG() }
            ];

            items.forEach(item => {
                const card = document.createElement("div");

                card.style.background = "#111";
                card.style.border = "1px solid #222";
                card.style.borderRadius = "10px";
                card.style.padding = isMobile ? "10px 8px" : "18px";
                card.style.boxShadow = "0 0 12px rgba(0,255,255,0.08)";
                card.style.minWidth = "0";             // ⭐ Impedisce l'allargamento anomalo
                card.style.boxSizing = "border-box";
                card.style.wordBreak = "break-word";

                const statusText = item.data?.status || "offline";
                const color = getStatusColor(statusText);

                let extra = "";

                if (item.data?.latency)
                    extra += `<div style="color:#ccc;font-size:${isMobile ? '0.74rem' : '0.85rem'};margin-bottom:8px;">Latency: ${item.data.latency}</div>`;

                if (item.data?.uptime)
                    extra += `<div style="color:#ccc;font-size:${isMobile ? '0.74rem' : '0.85rem'};margin-bottom:8px;">Uptime: ${item.data.uptime}</div>`;

                if (item.data?.days_left !== undefined)
                    extra += `<div style="color:#ccc;font-size:${isMobile ? '0.74rem' : '0.85rem'};margin-bottom:8px;">Scade tra: ${item.data.days_left} gg</div>`;

                if (item.data?.items)
                    extra += `<div style="color:#ccc;font-size:${isMobile ? '0.74rem' : '0.85rem'};margin-bottom:8px;">Items: ${item.data.items}</div>`;

                if (item.data?.details)
                    extra += `<div style="color:#ccc;font-size:${isMobile ? '0.74rem' : '0.85rem'};margin-bottom:8px;">${item.data.details}</div>`;

                card.innerHTML = `
                    <div style="display:flex;align-items:center;gap:${isMobile ? '6px' : '12px'};margin-bottom:${isMobile ? '8px' : '12px'};">
                        ${item.icon}
                        <h3 style="margin:0;color:#00eaff;font-size:${isMobile ? '14px' : '18px'};font-weight:700;">${item.name}</h3>
                    </div>

                    <div style="color:#fff;font-size:${isMobile ? '0.78rem' : '0.95rem'};margin-bottom:8px;">
                        Stato: ${statusText}
                    </div>

                    ${extra}

                    <span style="
                        display:inline-block;
                        padding:${isMobile ? '2px 7px' : '4px 10px'};
                        border-radius:5px;
                        font-size:${isMobile ? '10px' : '12px'};
                        color:#000;
                        font-weight:bold;
                        background:${color};
                    ">
                        ${statusText.toUpperCase()}
                    </span>
                `;

                grid.appendChild(card);
            });

            box.innerHTML = "";
            box.appendChild(grid);

        } catch (err) {
            box.innerHTML = "<p style='color:#ff7b00;'>Errore caricamento System Status</p>";
            console.error("System Status error:", err);
        }
    }

    loadStatus();
    setInterval(loadStatus, 20000);
}

document.addEventListener("DOMContentLoaded", initSystemStatus);
