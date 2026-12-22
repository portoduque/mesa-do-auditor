/* ==========================================================================
   Vade Mecum de Bolso — Searchable Reference Drawer + Material Validation Notes
   ========================================================================== */
(function (global) {
  let activeCategory = "all";
  let onOpenCallback = null;

  const CATEGORIES = [
    { id: "all", label: "Tudo" },
    { id: "conceito", label: "Conceito & Normas" },
    { id: "especies", label: "Espécies & Regras" },
    { id: "sumulas", label: "Súmulas & STF" },
    { id: "classificacao", label: "Classificações" },
    { id: "validacao", label: "⚠ Notas do Material" },
  ];

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function init(options) {
    onOpenCallback = options && options.onOpen ? options.onOpen : null;
    const btnOpen = document.getElementById("btn-vade");
    const btnClose = document.getElementById("btn-close-vade");
    const backdrop = document.getElementById("drawer-backdrop");
    const search = document.getElementById("vade-search");

    btnOpen.addEventListener("click", () => open());
    btnClose.addEventListener("click", () => close());
    backdrop.addEventListener("click", () => close());
    search.addEventListener("input", () => renderBody());

    renderTabs();
    renderBody();
  }

  function open(categoryId, queryText) {
    if (categoryId) activeCategory = categoryId;
    const search = document.getElementById("vade-search");
    if (typeof queryText === "string") {
      search.value = queryText;
    }
    const drawer = document.getElementById("vade-drawer");
    const backdrop = document.getElementById("drawer-backdrop");
    drawer.classList.add("open");
    drawer.setAttribute("aria-hidden", "false");
    backdrop.hidden = false;
    renderTabs();
    renderBody();
    global.MesaAuditorAudio.playPaper();
    if (onOpenCallback) onOpenCallback();
    setTimeout(() => search.focus(), 120);
  }

  function close() {
    const drawer = document.getElementById("vade-drawer");
    const backdrop = document.getElementById("drawer-backdrop");
    drawer.classList.remove("open");
    drawer.setAttribute("aria-hidden", "true");
    backdrop.hidden = true;
  }

  function isOpen() {
    return document.getElementById("vade-drawer").classList.contains("open");
  }

  function renderTabs() {
    const container = document.getElementById("vade-tabs");
    container.innerHTML = CATEGORIES.map(
      (cat) => `
      <button type="button" role="tab" aria-selected="${activeCategory === cat.id}"
        class="drawer-tab ${activeCategory === cat.id ? "active" : ""}"
        data-vade-cat="${cat.id}">${escapeHtml(cat.label)}</button>`
    ).join("");

    container.querySelectorAll("[data-vade-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeCategory = btn.getAttribute("data-vade-cat");
        renderTabs();
        renderBody();
      });
    });
  }

  function renderBody() {
    const body = document.getElementById("vade-body");
    const q = (document.getElementById("vade-search").value || "").trim().toLowerCase();

    if (activeCategory === "validacao") {
      const notes = global.MesaAuditorRegistry.getAllValidationNotes().filter((n) => {
        if (!q) return true;
        return (n.title + " " + n.summary + " " + n.sourceRef).toLowerCase().includes(q);
      });
      if (!notes.length) {
        body.innerHTML = `<p style="color:#50606e;font-size:0.88rem;">Nenhuma nota de validação encontrada para esta busca.</p>`;
        return;
      }
      body.innerHTML = notes
        .map(
          (n) => `
          <article class="vade-entry warn">
            <h4>⚠ ${escapeHtml(n.title)}</h4>
            <p>${escapeHtml(n.summary)}</p>
            <p><strong>Como o jogo trata:</strong> ${escapeHtml(n.howHandled)}</p>
            <span class="source-chip">📄 ${escapeHtml(n.sourceRef)}</span>
          </article>`
        )
        .join("");
      return;
    }

    const entries = global.MesaAuditorRegistry.getAllVadeEntries().filter((e) => {
      if (activeCategory !== "all" && e.category !== activeCategory) return false;
      if (!q) return true;
      return (e.title + " " + e.plain + " " + e.official + " " + e.sourceRef + " " + (e.tags || []).join(" "))
        .toLowerCase()
        .includes(q);
    });

    if (!entries.length) {
      body.innerHTML = `<p style="color:#50606e;font-size:0.88rem;">Nenhum verbete encontrado nos PDFs para "${escapeHtml(q)}".</p>`;
      return;
    }

    body.innerHTML = entries
      .map(
        (e) => `
        <article class="vade-entry">
          <h4>${escapeHtml(e.title)}</h4>
          <div class="vade-simple"><strong>Em linguagem simples:</strong> ${escapeHtml(e.plain)}</div>
          <p><strong>Texto/Regra do Material:</strong> ${escapeHtml(e.official)}</p>
          <span class="source-chip">📄 ${escapeHtml(e.sourceRef)}</span>
        </article>`
      )
      .join("");
  }

  global.MesaAuditorVadeMecum = {
    init,
    open,
    close,
    isOpen,
  };
})(window);
