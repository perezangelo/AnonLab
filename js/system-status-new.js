function serverSVG() {
    return `
        <svg width="26" height="26" fill="#00eaff" viewBox="0 0 24 24">
            <path d="M3 3h18v6H3V3zm0 12h18v6H3v-6zm2-9h2v2H5V6zm0 12h2v2H5v-2z"/>
        </svg>
    `;
}

function apiSVG() {
    return `
        <svg width="26" height="26" fill="#00eaff" viewBox="0 0 24 24">
            <path d="M12 2l4 4-4 4-4-4 4-4zm0 12l4 4-4 4-4-4 4-4zm10-6l-4 4-4-4 4-4 4 4zm-20 0l4 4 4-4-4-4-4 4z"/>
        </svg>
    `;
}

function newsSVG() {
    return `
        <svg width="26" height="26" fill="#00eaff" viewBox="0 0 24 24">
            <path d="M4 4h16v14H4V4zm2 2v10h12V6H6zm2 2h8v2H8V8zm0 4h5v2H8v-2z"/>
        </svg>
    `;
}

function dnsSVG() {
    return `
        <svg width="26" height="26" fill="#00eaff" viewBox="0 0 24 24">
            <path d="M12 2l9 4v6c0 5-4 9-9 10-5-1-9-5-9-10V6l9-4zm0 2.2L5 7v5c0 4.1 3 7.6 7 8.3 4-0.7 7-4.2 7-8.3V7l-7-2.8z"/>
        </svg>
    `;
}

function sslSVG() {
    return `
        <svg width="26" height="26" fill="#00eaff" viewBox="0 0 24 24">
            <path d="M12 1a5 5 0 00-5 5v4H5v12h14V10h-2V6a5 5 0 00-5-5zm-3 5a3 3 0 016 0v4H9V6z"/>
        </svg>
    `;
}

function dbSVG() {
    return `
        <svg width="26" height="26" fill="#00eaff" viewBox="0 0 24 24">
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
            const res = await fetch("https://angelonline.altervista.org/backend/system-status.php?ts=" + Date.now());
            const status = await res.json();

            const grid = document.createElement("div");
            grid.style.display = "grid";
            grid.style.gridTemplateColumns = "repeat(auto-fit, minmax(260px, 1fr))";
            grid.style.gap = "20px";
            grid.style.marginTop = "15px";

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
                card.style.padding = "18px";
                card.style.boxShadow = "0 0 12px rgba(0,255,255,0.08)";
                card.style.transition = "transform .2s ease, boxShadow .2s ease";

                card.onmouseenter = () => {
                    card.style.transform = "translateY(-4px)";
                    card.style.boxShadow = "0 0 18px rgba(0,255,255,0.15)";
                };
                card.onmouseleave = () => {
                    card.style.transform = "translateY(0)";
                    card.style.boxShadow = "0 0 12px rgba(0,255,255,0.08)";
                };

                const statusText = item.data?.status || "offline";
                const color = getStatusColor(statusText);

                let extra = "";

                if (item.data?.latency)
                    extra += `<div style="color:#ccc;font-size:0.85rem;margin-bottom:10px;">Latency: ${item.data.latency}</div>`;

                if (item.data?.uptime)
                    extra += `<div style="color:#ccc;font-size:0.85rem;margin-bottom:10px;">Uptime: ${item.data.uptime}</div>`;

                if (item.data?.days_left !== undefined)
                    extra += `<div style="color:#ccc;font-size:0.85rem;margin-bottom:10px;">SSL scade tra: ${item.data.days_left} giorni</div>`;

                if (item.data?.items)
                    extra += `<div style="color:#ccc;font-size:0.85rem;margin-bottom:10px;">Items: ${item.data.items}</div>`;

                if (item.data?.details)
                    extra += `<div style="color:#ccc;font-size:0.85rem;margin-bottom:10px;">${item.data.details}</div>`;

                card.innerHTML = `
                    <div style="display:flex;align-items:center;gap:12px;margin-bottom:12px;">
                        ${item.icon}
                        <h3 style="margin:0;color:#00eaff;font-size:18px;">${item.name}</h3>
                    </div>

                    <div style="color:#fff;font-size:0.95rem;margin-bottom:10px;">
                        Stato: ${statusText}
                    </div>

                    ${extra}

                    <span style="
                        display:inline-block;
                        padding:4px 10px;
                        border-radius:6px;
                        font-size:12px;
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
    setInterval(loadStatus, 10000);
}
