fetch('https://angelonline.altervista.org/api/ai-trends.php')
  .then(r => r.json())
  .then(data => {
    const box = document.getElementById('ai-trends');
    if (!box) return;

    let html = "";

    data.slice(0, 6).forEach((item, index) => {
      // Formattazione data italiana pulita senza +0000
      let displayDate = item.date;
      const ts = Date.parse(item.date);
      if (!isNaN(ts)) {
        const d = new Date(ts);
        displayDate = d.toLocaleDateString("it-IT", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric"
        }) + " " + d.toLocaleTimeString("it-IT", {
          hour: "2-digit",
          minute: "2-digit"
        });
      }

      html += `
        <div class="widget-mini" style="display:flex;align-items:flex-start;gap:15px;margin-bottom:20px;">
          
          <!-- IMMAGINE CON LAZY LOADING -->
          <img src="${item.image}"
               alt="${item.title || 'AI trend'}"
               width="90"
               height="60"
               loading="lazy"
               decoding="async"
               class="tech-thumb"
               style="width:90px;height:60px;aspect-ratio:3/2;object-fit:cover;border-radius:6px;flex-shrink:0;">

          <!-- TESTO A DESTRA -->
          <div class="box-content" style="flex:1;">
            <h3 id="ai-title-${index}" style="margin-top:0;">${item.title}</h3>
            <p id="ai-desc-${index}">${item.description}</p>

            <!-- RIGA INFORMATIVA, LINK E TASTO LINGUA -->
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-top:8px;">
              
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <a href="${item.link}" 
                   target="_blank" 
                   rel="noopener"
                   aria-label="Leggi su Wired: ${item.title}"
                   style="color:#ff7b00;font-weight:bold;text-decoration:none;">
                   Leggi su Wired →
                </a>
                
                <span id="ai-badge-${index}" style="font-size:0.68rem;color:#00eaff;border:1px solid #00eaff;border-radius:4px;padding:1px 6px;background:rgba(0,234,255,0.06);">
                  Tradotto
                </span>

                <small style="color:#888;">${displayDate}</small>
              </div>

              <!-- PULSANTE TOGGLE EN / IT -->
              <button type="button" 
                      class="ai-lang-btn" 
                      data-index="${index}"
                      style="background:#030f1d;color:#00eaff;border:1px solid #00eaff;border-radius:4px;padding:2px 8px;font-size:0.75rem;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:4px;transition:background 0.2s, color 0.2s;">
                🌐 EN
              </button>

            </div>
          </div>

        </div>
      `;
    });

    box.innerHTML = html;

    // Gestione click su 🌐 EN / 🌐 IT
    box.querySelectorAll('.ai-lang-btn').forEach(btn => {
      btn.addEventListener('click', function() {
        const idx = this.getAttribute('data-index');
        const item = data[idx];
        const titleEl = document.getElementById(`ai-title-${idx}`);
        const descEl  = document.getElementById(`ai-desc-${idx}`);
        const badgeEl = document.getElementById(`ai-badge-${idx}`);

        const isItalian = this.textContent.includes('EN');

        if (isItalian) {
          titleEl.textContent = item.title_en || item.title;
          descEl.textContent  = item.description_en || item.description;
          this.innerHTML = '🌐 IT';
          if (badgeEl) {
            badgeEl.textContent = 'Originale';
            badgeEl.style.color = '#94a3b8';
            badgeEl.style.borderColor = '#475569';
            badgeEl.style.background = 'transparent';
          }
        } else {
          titleEl.textContent = item.title;
          descEl.textContent  = item.description;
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
  })
  .catch(err => console.error("Errore AI trends:", err));
