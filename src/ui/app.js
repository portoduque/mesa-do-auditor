/* ==========================================================================
   Main Application Orchestrator — Navigation, Dashboard, Career & Shortcuts
   ========================================================================== */
(function (global) {
  let currentView = "home";

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function announce(msg) {
    const el = document.getElementById("sr-announcer");
    if (el) el.textContent = msg;
  }

  function updateHeader() {
    const rank = global.MesaAuditorSRS.getCareerRank();
    document.getElementById("career-rank-title").textContent = rank.current.title;
    document.getElementById("career-meter-fill").style.width = rank.overall + "%";
    document.getElementById("career-pct").textContent = rank.overall + "%";

    const due = global.MesaAuditorSRS.getDueCount();
    const pill = document.getElementById("due-count-badge");
    pill.textContent = String(due);
    pill.classList.toggle("zero", due === 0);

    const prefs = global.MesaAuditorStorage.getState().preferences;
    const audioBtn = document.getElementById("btn-audio");
    audioBtn.textContent = prefs.soundEnabled ? "🔊" : "🔇";
    audioBtn.setAttribute("aria-pressed", String(prefs.soundEnabled));
    global.MesaAuditorAudio.setEnabled(prefs.soundEnabled);

    const motionBtn = document.getElementById("btn-motion");
    motionBtn.setAttribute("aria-pressed", String(prefs.reducedMotion));
    document.body.classList.toggle("reduced-motion", Boolean(prefs.reducedMotion));
  }

  function renderHome() {
    currentView = "home";
    const stage = document.getElementById("main-stage");
    stage._handleKey = null;
    stage._onVadeUsed = null;

    const state = global.MesaAuditorStorage.getState();
    const rank = global.MesaAuditorSRS.getCareerRank();
    const dueCount = global.MesaAuditorSRS.getDueCount();
    const allTopics = global.MesaAuditorRegistry.getAllTopics();
    const modules = global.MesaAuditorRegistry.getModules();
    const validationNotes = global.MesaAuditorRegistry.getAllValidationNotes();
    const sortMode = state.preferences.topicSort || "beginner";

    const sortedTopics = allTopics.slice().sort((a, b) => {
      if (sortMode === "fgv") return (b.fgvWeight || 0) - (a.fgvWeight || 0);
      return (a.beginnerOrder || 0) - (b.beginnerOrder || 0);
    });

    // Pick next recommended topic for beginner (respecting Passo 0 -> 1 -> ...)
    const nextRecommended =
      allTopics
        .slice()
        .sort((a, b) => (a.beginnerOrder || 0) - (b.beginnerOrder || 0))
        .find((t) => global.MesaAuditorSRS.getTopicMastery(t.id).pct < 85) || allTopics[0];
    const nextPracticeTopic =
      allTopics
        .slice()
        .sort((a, b) => (a.beginnerOrder || 0) - (b.beginnerOrder || 0))
        .find((t) => !t.isFoundation && global.MesaAuditorSRS.getTopicMastery(t.id).pct < 85) ||
      allTopics.find((t) => !t.isFoundation) ||
      allTopics[0];

    const lessonsCompletedCount = Object.keys(state.guidedLessons || {}).length;
    const totalLessonsCount = allTopics.reduce((acc, t) => acc + (t.lessons || []).length, 0);
    const totalAudits = state.stats.totalAudits || 0;
    const accuracyPct = totalAudits ? Math.round((state.stats.totalCorrect / totalAudits) * 100) : 0;

    const storageWarn = global.MesaAuditorStorage.getWarning();

    stage.innerHTML = `
      ${
        storageWarn
          ? `<div class="notice-banner" style="margin-bottom:14px;"><p>⚠ ${escapeHtml(storageWarn)}</p></div>`
          : ""
      }

      <section class="hero-panel">
        <div>
          <div class="hero-kicker">⚖ Modo Guided · Trilha Iniciante → Analista-Tributário RFB (FGV)</div>
          <h1>Bem-vindo à Mesa do Auditor</h1>
          <p>
            Você nunca viu Direito Tributário? Comece pela <strong>Aprendizagem Guiada</strong>: cada lição explica com
            exemplos do cotidiano, traduz para a lei oficial (com PDF e página) e deixa você praticar sem penalidade antes de carimbar dossiês reais.
          </p>
          <div class="hero-cta-row">
            <button type="button" class="btn btn-primary" id="hero-start-next">
              🌱 ${
                lessonsCompletedCount === 0
                  ? "Começar do Zero: " + escapeHtml(nextRecommended.shortTitle)
                  : "Continuar Trilha: " + escapeHtml(nextRecommended.shortTitle)
              }
            </button>
            <button type="button" class="btn btn-secondary" id="hero-open-fgv">
              🔥 Plantão FGV
            </button>
          </div>
        </div>

        <div class="hero-stats-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
            <strong style="font-size:0.86rem;color:var(--brass-soft);">Carreira: ${escapeHtml(rank.current.title)}</strong>
            <span style="font-size:0.75rem;color:var(--text-light-muted);">${
              rank.next ? "Próximo: " + escapeHtml(rank.next.title) + " (" + rank.next.minMastery + "%)" : "Nível Máximo!"
            }</span>
          </div>
          <div class="stat-grid">
            <div class="stat-box">
              <span class="stat-val">${lessonsCompletedCount}/${totalLessonsCount}</span>
              <span class="stat-lbl">Lições Guiadas</span>
            </div>
            <div class="stat-box">
              <span class="stat-val">${totalAudits}</span>
              <span class="stat-lbl">Dossiês Auditados (${accuracyPct}%)</span>
            </div>
            <div class="stat-box">
              <span class="stat-val">${dueCount}</span>
              <span class="stat-lbl">Pendências de Revisão</span>
            </div>
            <div class="stat-box">
              <span class="stat-val">${modules.length}</span>
              <span class="stat-lbl">Módulo(s) de PDF Ativo(s)</span>
            </div>
          </div>
        </div>
      </section>

      <section class="mode-grid" aria-label="Modos de estudo e jogo">
        <button type="button" class="mode-card" id="mode-guided">
          <div class="mode-card-head"><span class="mode-icon">🌱</span><span class="mode-tag">Zero Penalidade</span></div>
          <h3>Aprendizagem Guiada</h3>
          <p>Ensina antes de cobrar, com analogias cotidianas, terminologia gradual e mini-laboratórios seguros.</p>
        </button>

        <button type="button" class="mode-card" id="mode-practice">
          <div class="mode-card-head"><span class="mode-icon">🔨</span><span class="mode-tag">Mesa Real</span></div>
          <h3>Modo Prática</h3>
          <p>Grife cláusulas viciadas, simule limites de Contribuição de Melhoria, classifique tributos e carimbe pareceres.</p>
        </button>

        <button type="button" class="mode-card" id="mode-review">
          <div class="mode-card-head"><span class="mode-icon">♻</span><span class="mode-tag">${dueCount} pendente(s)</span></div>
          <h3>Revisão Adaptativa</h3>
          <p>Evocação ativa e repetição espaçada priorizando seus erros e os assuntos de maior peso na FGV.</p>
        </button>

        <button type="button" class="mode-card" id="mode-fgv">
          <div class="mode-card-head"><span class="mode-icon">🎯</span><span class="mode-tag">Nível RFB</span></div>
          <h3>Plantão FGV</h3>
          <p>Dossiês de alta complexidade com caça-inversões, súmulas e atualizações exclusivas dos PDFs estudados.</p>
        </button>
      </section>

      <div class="section-head">
        <h2>Trilha de Assuntos &amp; Domínio (${escapeHtml(modules[0] ? modules[0].title : "")})</h2>
        <div class="filter-pills" role="group" aria-label="Ordenação de assuntos">
          <button type="button" class="filter-pill ${sortMode === "beginner" ? "active" : ""}" data-sort="beginner">
            Ordem para Iniciantes
          </button>
          <button type="button" class="filter-pill ${sortMode === "fgv" ? "active" : ""}" data-sort="fgv">
            Prioridade FGV (% de cobrança)
          </button>
        </div>
      </div>

      <section class="topics-grid" aria-label="Assuntos do módulo">
        ${sortedTopics
          .map((t) => {
            const m = global.MesaAuditorSRS.getTopicMastery(t.id);
            const prioCls = t.isFoundation
              ? "foundation-card"
              : t.fgvWeight >= 15
              ? "priority-top"
              : t.fgvWeight >= 8.5
              ? "priority-high"
              : "";
            const reqNames = (t.requires || [])
              .map((rid) => global.MesaAuditorRegistry.getTopic(rid))
              .filter(Boolean)
              .map((rt) => rt.shortTitle);
            const reqMissing = (t.requires || []).some(
              (rid) => global.MesaAuditorSRS.getTopicMastery(rid).lessonsDone === 0
            );
            return `
              <article class="topic-card ${prioCls}">
                <div class="topic-card-top">
                  <div>
                    <div class="topic-order">Passo ${t.beginnerOrder} · ${escapeHtml(m.status)}</div>
                    <h3>${escapeHtml(t.title)}</h3>
                  </div>
                  <span class="fgv-badge ${t.fgvWeight >= 15 ? "hot" : ""}">${escapeHtml(t.fgvLabel)}</span>
                </div>
                <p class="topic-summary">${escapeHtml(t.summary)}</p>
                ${
                  reqNames.length
                    ? `<div class="prereq-line">${
                        reqMissing ? "🔗 Recomendado aprender antes: " : "✔ Base concluída: "
                      }${escapeHtml(reqNames.join(" + "))}</div>`
                    : `<div class="prereq-line">🌱 Nenhum conhecimento prévio necessário</div>`
                }
                <div class="topic-mastery-row">
                  <span>Domínio</span>
                  <div class="topic-bar"><div class="topic-bar-fill" style="width:${m.pct}%"></div></div>
                  <strong style="font-family:var(--font-mono);color:var(--ink-primary);">${m.pct}%</strong>
                </div>
                <div style="font-size:0.77rem;color:var(--ink-muted);">
                  Lições guiadas: ${m.lessonsDone}/${m.lessonsTotal}${
                    t.isFoundation ? " · Preparação para o Tópico 1" : ` · Dossiês consolidados: ${m.casesMastered}/${m.casesTotal}`
                  }
                </div>
                <div class="topic-actions">
                  <button type="button" class="btn btn-primary" data-start-guided="${t.id}">🌱 Aprender</button>
                  ${
                    t.isFoundation
                      ? ""
                      : `<button type="button" class="btn btn-paper" data-start-practice="${t.id}">🔨 Auditar (${m.casesTotal})</button>`
                  }
                </div>
              </article>`;
          })
          .join("")}
      </section>

      ${
        validationNotes.length
          ? `<div class="notice-banner">
              <p><strong>⚠ ${validationNotes.length} pontos de atenção/possíveis divergências nos PDFs</strong> foram sinalizados com transparência para sua validação (sem correção silenciosa).</p>
              <button type="button" class="btn btn-secondary" id="btn-open-validation">Ver Notas de Validação</button>
            </div>`
          : ""
      }
    `;

    // Bindings
    document.getElementById("hero-start-next").addEventListener("click", () => startGuided(nextRecommended.id));
    document.getElementById("hero-open-fgv").addEventListener("click", () => startFgvChallenge());
    document.getElementById("mode-guided").addEventListener("click", () => startGuided(nextRecommended.id));
    document.getElementById("mode-practice").addEventListener("click", () => startPracticeTopic(nextPracticeTopic.id));
    document.getElementById("mode-review").addEventListener("click", () => startAdaptiveReview());
    document.getElementById("mode-fgv").addEventListener("click", () => startFgvChallenge());

    const valBtn = document.getElementById("btn-open-validation");
    if (valBtn) {
      valBtn.addEventListener("click", () => global.MesaAuditorVadeMecum.open("validacao", ""));
    }

    stage.querySelectorAll("[data-sort]").forEach((btn) => {
      btn.addEventListener("click", () => {
        global.MesaAuditorStorage.setPreference("topicSort", btn.getAttribute("data-sort"));
        global.MesaAuditorAudio.playPaper();
        renderHome();
      });
    });

    stage.querySelectorAll("[data-start-guided]").forEach((btn) => {
      btn.addEventListener("click", () => startGuided(btn.getAttribute("data-start-guided")));
    });

    stage.querySelectorAll("[data-start-practice]").forEach((btn) => {
      btn.addEventListener("click", () => startPracticeTopic(btn.getAttribute("data-start-practice")));
    });

    updateHeader();
    announce("Central da Mesa do Auditor carregada.");
  }

  function startGuided(topicId) {
    const topic = global.MesaAuditorRegistry.getTopic(topicId);
    if (!topic) return;
    currentView = "guided";
    const stage = document.getElementById("main-stage");
    stage._handleKey = null;
    global.MesaAuditorAudio.playPaper();

    global.MesaAuditorGuided.render(stage, topic, 0, {
      onExit: () => renderHome(),
      onProgressChanged: () => updateHeader(),
      onCompleteTopic: (t) => {
        if (t.isFoundation) {
          startGuided("t1_conceito");
        } else {
          startPracticeTopic(t.id);
        }
      },
    });
    stage.focus();
  }

  function startPracticeTopic(topicId) {
    const topic = global.MesaAuditorRegistry.getTopic(topicId);
    if (!topic) return;
    const cases = global.MesaAuditorRegistry.getCasesByTopic(topicId, "practice");
    if (!cases.length) {
      renderHome();
      return;
    }
    currentView = "practice";
    const stage = document.getElementById("main-stage");
    global.MesaAuditorAudio.playPaper();

    global.MesaAuditorDesk.renderSession(stage, {
      mode: "practice",
      title: "Prática — " + topic.shortTitle,
      badgeText: "🔨 Modo Prática · " + topic.fgvLabel,
      queue: cases.map((c) => ({ item: c, reason: topic.fgvLabel })),
      onExit: () => renderHome(),
      onOpenReview: () => startAdaptiveReview(),
      onProgressChanged: () => updateHeader(),
    });
    stage.focus();
  }

  function startAdaptiveReview() {
    const queue = global.MesaAuditorSRS.getAdaptiveQueue(7);
    currentView = "review";
    const stage = document.getElementById("main-stage");
    global.MesaAuditorAudio.playPaper();

    global.MesaAuditorDesk.renderSession(stage, {
      mode: "review",
      title: "Revisão Adaptativa (SRS + Evocação Ativa)",
      badgeText: "♻ Revisão Adaptativa · Prioridade FGV",
      queue,
      onExit: () => renderHome(),
      onOpenReview: () => startAdaptiveReview(),
      onProgressChanged: () => updateHeader(),
    });
    stage.focus();
  }

  function startFgvChallenge() {
    const fgvCases = global.MesaAuditorRegistry.getAllCases("fgv");
    currentView = "fgv";
    const stage = document.getElementById("main-stage");
    global.MesaAuditorAudio.playPaper();

    global.MesaAuditorDesk.renderSession(stage, {
      mode: "fgv",
      title: "Plantão FGV — Padrão Receita Federal",
      badgeText: "🎯 Plantão FGV · Alta Complexidade",
      badgeClass: "fgv-mode",
      queue: fgvCases.map((c) => ({ item: c, reason: "Desafio Estilo FGV (100% nos PDFs)" })),
      onExit: () => renderHome(),
      onOpenReview: () => startAdaptiveReview(),
      onProgressChanged: () => updateHeader(),
    });
    stage.focus();
  }

  function setupGlobalControls() {
    document.getElementById("btn-home").addEventListener("click", () => {
      global.MesaAuditorAudio.playPaper();
      renderHome();
    });

    document.getElementById("btn-review-shortcut").addEventListener("click", () => startAdaptiveReview());

    document.getElementById("btn-audio").addEventListener("click", () => {
      const cur = global.MesaAuditorStorage.getState().preferences.soundEnabled;
      global.MesaAuditorStorage.setPreference("soundEnabled", !cur);
      updateHeader();
      if (!cur) global.MesaAuditorAudio.playHighlight();
    });

    document.getElementById("btn-motion").addEventListener("click", () => {
      const cur = global.MesaAuditorStorage.getState().preferences.reducedMotion;
      global.MesaAuditorStorage.setPreference("reducedMotion", !cur);
      updateHeader();
    });

    // Backup Modal
    const modal = document.getElementById("backup-modal");
    const status = document.getElementById("backup-status");

    document.getElementById("btn-backup").addEventListener("click", () => {
      status.textContent = "";
      modal.hidden = false;
    });
    document.getElementById("btn-close-backup").addEventListener("click", () => {
      modal.hidden = true;
    });

    document.getElementById("btn-export-save").addEventListener("click", () => {
      const blob = new Blob([global.MesaAuditorStorage.exportJson()], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "mesa-do-auditor-backup.json";
      a.click();
      URL.revokeObjectURL(url);
      status.textContent = "✔ Backup baixado com sucesso.";
    });

    document.getElementById("input-import-save").addEventListener("change", (ev) => {
      const file = ev.target.files && ev.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          global.MesaAuditorStorage.importJson(String(reader.result));
          updateHeader();
          renderHome();
          status.textContent = "✔ Progresso restaurado com sucesso!";
        } catch (err) {
          status.textContent = "✖ Erro ao importar: " + err.message;
        }
      };
      reader.readAsText(file);
    });

    document.getElementById("btn-reset-save").addEventListener("click", () => {
      if (global.confirm("Deseja realmente zerar todo o seu progresso local?")) {
        global.MesaAuditorStorage.resetAll();
        updateHeader();
        renderHome();
        status.textContent = "Progresso local reiniciado.";
      }
    });

    // Global Keyboard Shortcuts
    document.addEventListener("keydown", (e) => {
      if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;

      if (e.key === "Escape") {
        if (global.MesaAuditorVadeMecum.isOpen()) global.MesaAuditorVadeMecum.close();
        if (!modal.hidden) modal.hidden = true;
        return;
      }
      if (e.key.toLowerCase() === "v") {
        e.preventDefault();
        if (global.MesaAuditorVadeMecum.isOpen()) global.MesaAuditorVadeMecum.close();
        else global.MesaAuditorVadeMecum.open();
        return;
      }
      if (e.key.toLowerCase() === "m") {
        const cur = global.MesaAuditorStorage.getState().preferences.soundEnabled;
        global.MesaAuditorStorage.setPreference("soundEnabled", !cur);
        updateHeader();
        return;
      }

      const stage = document.getElementById("main-stage");
      if (stage && typeof stage._handleKey === "function") {
        stage._handleKey(e);
      }
    });
  }

  function bootstrap() {
    global.MesaAuditorStorage.load();
    global.MesaAuditorVadeMecum.init({
      onOpen: () => {
        const stage = document.getElementById("main-stage");
        if (stage && typeof stage._onVadeUsed === "function") {
          stage._onVadeUsed();
        }
      },
    });
    setupGlobalControls();
    updateHeader();
    renderHome();
  }

  document.addEventListener("DOMContentLoaded", bootstrap);
})(window);
