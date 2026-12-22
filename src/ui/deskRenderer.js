/* ==========================================================================
   Auditor's Desk Renderer — 3 Non-Quiz Tactile Game Mechanics:
     1) type: "audit"          -> Clause Highlighter + Official Verdict Stamps
     2) type: "melhoria_lab"   -> Art. 82 Checklist + Live Limit Sliders (Total vs Individual)
     3) type: "classify_bench" -> Multi-Axis Doctrinal Classification Switchboard
   ========================================================================== */
(function (global) {
  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatBRL(val) {
    return "R$ " + Number(val || 0).toLocaleString("pt-BR");
  }

  function renderSession(container, config) {
    // config: { mode, title, badgeText, badgeClass, queue: [{item, reason}], onExit, onProgressChanged, onFinishSession }
    const queue = config.queue || [];
    let currentIdx = 0;
    let sessionCorrect = 0;
    let sessionMemoryCorrect = 0;
    const mistakeTopics = new Set();

    function renderCurrent() {
      if (currentIdx >= queue.length) {
        renderSummary();
        return;
      }

      const entry = queue[currentIdx];
      const dossier = entry.item;
      const topic = global.MesaAuditorRegistry.getTopic(dossier.topicId);

      let usedVadeInCase = false;
      let submitted = false;
      let isCorrect = false;
      let ratingChosen = null;

      // State per mechanic type
      const highlightedIds = new Set();
      let selectedStampId = null;

      // Melhoria Lab state
      const checkedReqs = new Set();
      let sliderIndividual = dossier.sim ? dossier.sim.initialIndividual : 0;

      // Classification bench state
      const dimSelections = {};

      // Hook Vade Mecum open detection for active recall tracking
      const prevVadeOpen = global.MesaAuditorVadeMecum.isOpen();
      if (prevVadeOpen) usedVadeInCase = true;

      function markVadeUsed() {
        usedVadeInCase = true;
      }
      container._onVadeUsed = markVadeUsed;

      function buildDossierBody() {
        if (dossier.type === "melhoria_lab") {
          const sim = dossier.sim;
          const totalCollected = sliderIndividual * sim.propertiesCount;
          const overIndividual = sliderIndividual > sim.valorizationPerProperty;
          const overTotal = totalCollected > sim.obraCost;

          return `
            <div class="instruction-ribbon">
              📐 Bancada de Contribuição de Melhoria: marque os requisitos exigidos pelo CTN (art. 82) e ajuste o valor máximo cobrável por imóvel respeitando os dois tetos legais.
            </div>
            <div class="sim-grid">
              <div class="sim-field">
                <div style="font-size:0.84rem;color:#50606e;margin-bottom:8px;">
                  <strong>Dados da Obra:</strong> Custo total = <strong>${formatBRL(sim.obraCost)}</strong> · Imóveis beneficiados = <strong>${sim.propertiesCount}</strong> · Valorização individual = <strong>${formatBRL(sim.valorizationPerProperty)}</strong>
                </div>
                <label for="slider-ind">
                  <span>Cobrança proposta por imóvel:</span>
                  <span style="font-family:var(--font-mono);color:var(--stamp-blue);">${formatBRL(sliderIndividual)}</span>
                </label>
                <div style="display:flex;align-items:center;gap:8px;">
                  <button type="button" class="mini-toggle" id="btn-ind-minus" ${submitted || sliderIndividual <= 0 ? "disabled" : ""} aria-label="Reduzir valor por imóvel">− ${formatBRL(sim.sliderStep)}</button>
                  <input type="range" id="slider-ind" min="0" max="${sim.sliderMax}" step="${sim.sliderStep}" value="${sliderIndividual}" ${submitted ? "disabled" : ""} />
                  <button type="button" class="mini-toggle" id="btn-ind-plus" ${submitted || sliderIndividual >= sim.sliderMax ? "disabled" : ""} aria-label="Aumentar valor por imóvel">+ ${formatBRL(sim.sliderStep)}</button>
                </div>
                <div class="sim-meter-row">
                  <div class="sim-gauge ${overIndividual ? "over" : "safe"}">
                    <strong>Limite Individual (valorização):</strong><br/>
                    ${formatBRL(sliderIndividual)} / ${formatBRL(sim.valorizationPerProperty)}
                    ${overIndividual ? " ⚠ EXCEDIDO" : " ✔ Dentro do teto"}
                  </div>
                  <div class="sim-gauge ${overTotal ? "over" : "safe"}">
                    <strong>Limite Total (despesa da obra):</strong><br/>
                    ${formatBRL(totalCollected)} / ${formatBRL(sim.obraCost)}
                    ${overTotal ? " ⚠ EXCEDIDO" : " ✔ Dentro do teto"}
                  </div>
                </div>
              </div>

              <div class="sim-field">
                <div class="dim-group-title">Checklist do Edital (marque SOMENTE o que o art. 82 do CTN exige previamente):</div>
                <div class="clause-list">
                  ${sim.requirements
                    .map((req) => {
                      const isSel = checkedReqs.has(req.id);
                      let cls = isSel ? "highlighted" : "";
                      if (submitted) {
                        cls = req.required ? "reveal-ok" : isSel ? "reveal-flaw" : "";
                      }
                      return `
                        <button type="button" class="clause-item ${cls}" data-req-id="${req.id}" ${submitted ? "disabled" : ""}>
                          <span class="clause-code">${isSel ? "☑" : "☐"}</span>
                          <span>${escapeHtml(req.text)}</span>
                        </button>`;
                    })
                    .join("")}
                </div>
              </div>
            </div>
          `;
        }

        if (dossier.type === "classify_bench") {
          return `
            <div class="instruction-ribbon">
              🧭 Bancada Cadastral: selecione a classificação correta do tributo em cada eixo doutrinário e clique em Protocolar Cadastro.
            </div>
            <div class="sim-grid">
              ${(dossier.dimensions || [])
                .map((dim) => {
                  const chosen = dimSelections[dim.id];
                  return `
                    <div class="dim-group">
                      <div class="dim-group-title">${escapeHtml(dim.label)}</div>
                      <div class="dim-options">
                        ${dim.options
                          .map((opt) => {
                            let extraStyle = "";
                            if (submitted) {
                              if (opt === dim.answer) extraStyle = "border-color:#1b6e49;background:#e3f4eb;color:#124d32;";
                              else if (chosen === opt && opt !== dim.answer) extraStyle = "border-color:#b52d25;background:#fbe7e5;color:#7a1c17;";
                            }
                            return `
                              <button type="button" class="mini-toggle ${chosen === opt ? "selected" : ""}"
                                style="${extraStyle}"
                                data-dim-id="${dim.id}" data-dim-opt="${escapeHtml(opt)}" ${submitted ? "disabled" : ""}>
                                ${escapeHtml(opt)}
                              </button>`;
                          })
                          .join("")}
                      </div>
                    </div>`;
                })
                .join("")}
            </div>
          `;
        }

        // Default: type === "audit" (Document Inspection + Highlighter + Stamp)
        const needsHighlight = (dossier.flawClauseIds || []).length > 0;
        const multiFlaw = (dossier.flawClauseIds || []).length > 1;
        return `
          <div class="instruction-ribbon">
            🖍 Passo 1: Clique nas cláusulas com vício ou inversão para grifá-las${
              multiFlaw ? " (pode haver mais de uma!)" : " (ou não grife nenhuma se o ato for 100% regular)"
            }. Passo 2: Bata o carimbo à direita.
          </div>
          <div class="clause-list" role="group" aria-label="Cláusulas do processo">
            ${(dossier.clauses || [])
              .map((cl, i) => {
                const isHi = highlightedIds.has(cl.id);
                const isFlaw = (dossier.flawClauseIds || []).includes(cl.id);
                let cls = isHi ? "highlighted" : "";
                if (submitted) {
                  if (isFlaw) cls = "reveal-flaw";
                  else if (isHi && !isFlaw) cls = "highlighted";
                  else if (!needsHighlight) cls = "reveal-ok";
                }
                return `
                  <button type="button" class="clause-item ${cls}" data-clause-id="${cl.id}" ${submitted ? "disabled" : ""}>
                    <span class="clause-code">§${i + 1}</span>
                    <span>${escapeHtml(cl.text)}</span>
                  </button>`;
              })
              .join("")}
          </div>
        `;
      }

      function buildConsoleBody() {
        if (dossier.type === "melhoria_lab") {
          return `
            <h3>Protocolar Parecer Técnico</h3>
            <p style="margin:0;font-size:0.84rem;color:var(--text-light-muted);">
              Defina o <strong>maior valor legal por imóvel</strong> sem estourar o limite individual nem o total da obra, e marque os requisitos válidos do art. 82 do CTN.
            </p>
            <button type="button" class="btn btn-primary" id="btn-submit-case" ${submitted ? "disabled" : ""}>
              🔨 Carimbar Parecer da Obra
            </button>
          `;
        }

        if (dossier.type === "classify_bench") {
          const allChosen = (dossier.dimensions || []).every((d) => Boolean(dimSelections[d.id]));
          return `
            <h3>Registro no Sistema Tributário</h3>
            <p style="margin:0;font-size:0.84rem;color:var(--text-light-muted);">
              Preencha todos os eixos doutrinários à esquerda e protocole a ficha oficial.
            </p>
            <button type="button" class="btn btn-primary" id="btn-submit-case" ${submitted || !allChosen ? "disabled" : ""}>
              🔨 Protocolar Cadastro
            </button>
          `;
        }

        // Audit stamps
        const stamps = dossier.stamps || [];
        return `
          <h3>Carimbos da Mesa</h3>
          <div class="stamp-tray" role="radiogroup" aria-label="Carimbos de decisão">
            ${stamps
              .map(
                (st, idx) => `
                <button type="button" class="stamp-btn ${selectedStampId === st.id ? "selected" : ""}"
                  data-stamp-id="${st.id}" ${submitted ? "disabled" : ""}>
                  <span>
                    <span class="stamp-label">${escapeHtml(st.icon || "📌")} ${escapeHtml(st.label)}</span>
                    <span class="stamp-sub">${escapeHtml(st.sub || "")}</span>
                  </span>
                  <span class="stamp-key">${idx + 1}</span>
                </button>`
              )
              .join("")}
          </div>
          <button type="button" class="btn btn-primary" id="btn-submit-case" ${submitted || !selectedStampId ? "disabled" : ""}>
            🔨 Bater Carimbo (Enter)
          </button>
        `;
      }

      function evaluate() {
        if (submitted) return;
        submitted = true;

        if (dossier.type === "melhoria_lab") {
          const sim = dossier.sim;
          const expectedMax = Math.min(sim.valorizationPerProperty, Math.floor(sim.obraCost / sim.propertiesCount));
          const reqsRight = sim.requirements.every((r) => checkedReqs.has(r.id) === Boolean(r.required));
          const valRight = sliderIndividual === expectedMax;
          isCorrect = reqsRight && valRight;
        } else if (dossier.type === "classify_bench") {
          isCorrect = (dossier.dimensions || []).every((d) => dimSelections[d.id] === d.answer);
        } else {
          const stampOk = selectedStampId === dossier.correctStampId;
          const expectedFlaws = dossier.flawClauseIds || [];
          const flawsOk =
            expectedFlaws.length === highlightedIds.size &&
            expectedFlaws.every((id) => highlightedIds.has(id));
          isCorrect = stampOk && flawsOk;
        }

        global.MesaAuditorSRS.recordAttempt(dossier.id, isCorrect, usedVadeInCase);
        if (isCorrect) {
          sessionCorrect += 1;
          if (!usedVadeInCase) sessionMemoryCorrect += 1;
          global.MesaAuditorAudio.playCorrect();
        } else {
          mistakeTopics.add(topic ? topic.shortTitle : dossier.topicId);
          global.MesaAuditorAudio.playIncorrect();
        }

        callbacks.onProgressChanged();
        draw();
      }

      function buildVerdictBlock() {
        if (!submitted) return "";
        const consequence = isCorrect ? dossier.consequenceOk : dossier.consequenceErr;
        let detailNote = "";

        if (!isCorrect && dossier.type === "audit") {
          const expectedFlaws = dossier.flawClauseIds || [];
          const stampObj = (dossier.stamps || []).find((s) => s.id === dossier.correctStampId);
          detailNote = `<p style="margin:6px 0 0;font-size:0.86rem;"><strong>Gabarito de Auditoria:</strong> Carimbo correto = <em>${escapeHtml(
            stampObj ? stampObj.label : ""
          )}</em> · Cláusula(s) com vício = <em>${
            expectedFlaws.length ? expectedFlaws.map((id) => {
              const i = dossier.clauses.findIndex((c) => c.id === id);
              return "§" + (i + 1);
            }).join(", ") : "Nenhuma (ato 100% regular)"
          }</em>.</p>`;
        } else if (!isCorrect && dossier.type === "melhoria_lab") {
          const sim = dossier.sim;
          const expectedMax = Math.min(sim.valorizationPerProperty, Math.floor(sim.obraCost / sim.propertiesCount));
          detailNote = `<p style="margin:6px 0 0;font-size:0.86rem;"><strong>Valor máximo legal por imóvel:</strong> ${formatBRL(
            expectedMax
          )} (total arrecadado = ${formatBRL(expectedMax * sim.propertiesCount)}). Os requisitos obrigatórios do art. 82 estão destacados em verde acima.</p>`;
        }

        const recallTag = isCorrect
          ? usedVadeInCase
            ? "📖 Acertou com consulta ao Vade Mecum (agendado para consolidar de memória)."
            : "🧠 Evocação Ativa de memória! Intervalo de revisão ampliado."
          : "♻ Adicionado à fila prioritária de Revisão Adaptativa.";

        const ratingBar =
          config.mode === "review"
            ? `
            <div class="srs-rating-row">
              <span>Como sentiu sua memória?</span>
              <button type="button" class="mini-toggle ${ratingChosen === "again" ? "selected" : ""}" data-srs-rate="again">Rever logo</button>
              <button type="button" class="mini-toggle ${ratingChosen === "hard" ? "selected" : ""}" data-srs-rate="hard">Com esforço</button>
              <button type="button" class="mini-toggle ${ratingChosen === "easy" ? "selected" : ""}" data-srs-rate="easy">Fácil</button>
            </div>`
            : "";

        const isApprove = dossier.correctStampId === "deferir" || dossier.type !== "audit";
        const inlineStamp = `<span class="stamp-overlay ${isCorrect ? "approve" : "reject"}">${
          isCorrect ? (isApprove ? "VALIDADO" : "VÍCIO DETECTADO") : "REVISAR"
        }</span>`;

        return `
          <section class="verdict-card ${isCorrect ? "correct" : "incorrect"}" role="status" aria-live="polite">
            <div class="verdict-head">
              <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
                <strong>${isCorrect ? "✔ Auditoria Validada!" : "✖ Parecer Reformado na Revisão"}</strong>
                ${inlineStamp}
              </div>
              <span class="source-chip">📄 ${escapeHtml(dossier.sourceRef)}</span>
            </div>
            <p style="margin:0;font-size:0.9rem;">${escapeHtml(dossier.explanation)}</p>
            ${detailNote}
            <div class="consequence-tag">
              <strong>Desdobramento na repartição:</strong> ${escapeHtml(consequence)}
            </div>
            <p style="margin:8px 0 0;font-size:0.82rem;opacity:0.9;">${recallTag}</p>
            ${ratingBar}
            <div style="margin-top:12px;display:flex;justify-content:flex-end;">
              <button type="button" class="btn ${isCorrect ? "btn-success" : "btn-primary"}" id="btn-next-dossier">
                ${currentIdx + 1 < queue.length ? "Próximo Dossiê →" : "Ver Relatório do Expediente →"}
              </button>
            </div>
          </section>
        `;
      }

      function draw() {
        const dots = queue
          .map((_, idx) => {
            const cls = idx < currentIdx ? "done" : idx === currentIdx ? "current" : "";
            return `<span class="step-dot ${cls}" aria-hidden="true"></span>`;
          })
          .join("");

        container.innerHTML = `
          <div class="session-topbar">
            <div class="session-crumb">
              <button type="button" class="btn btn-secondary" id="desk-back">← Central</button>
              <span class="session-badge ${config.badgeClass || ""}">${escapeHtml(config.badgeText)}</span>
              <span class="session-badge">Dossiê ${currentIdx + 1}/${queue.length} · ${escapeHtml(topic ? topic.shortTitle : "")}</span>
            </div>
            <div class="step-dots">${dots}</div>
          </div>

          <div class="desk-layout">
            <article class="dossier-paper">
              <div class="dossier-meta">
                <span>PROTOCOLO: ${escapeHtml(dossier.protocol)}</span>
                <span>${escapeHtml(entry.reason || (topic ? topic.fgvLabel : ""))}</span>
              </div>
              <h2 class="dossier-title">${escapeHtml(dossier.title)}</h2>
              <p class="dossier-context">${escapeHtml(dossier.context)}</p>
              ${buildDossierBody()}
              ${buildVerdictBlock()}
            </article>

            <aside class="console-panel">
              <div class="recall-banner">
                <span>${
                  usedVadeInCase
                    ? "📖 Consulta registrada neste dossiê"
                    : "🧠 Evocação Ativa: tente decidir de memória!"
                }</span>
                <button type="button" class="mini-toggle" id="btn-desk-vade">Consultar (V)</button>
              </div>
              ${buildConsoleBody()}
            </aside>
          </div>
        `;

        document.getElementById("desk-back").addEventListener("click", config.onExit);
        document.getElementById("btn-desk-vade").addEventListener("click", () => {
          usedVadeInCase = true;
          global.MesaAuditorVadeMecum.open(dossier.vadeCategory || "all", "");
        });

        // Bind clause highlighting
        container.querySelectorAll("[data-clause-id]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const id = btn.getAttribute("data-clause-id");
            if (highlightedIds.has(id)) highlightedIds.delete(id);
            else highlightedIds.add(id);
            global.MesaAuditorAudio.playHighlight();
            draw();
          });
        });

        // Bind stamp buttons
        container.querySelectorAll("[data-stamp-id]").forEach((btn) => {
          btn.addEventListener("click", () => {
            selectedStampId = btn.getAttribute("data-stamp-id");
            global.MesaAuditorAudio.playPaper();
            draw();
          });
        });

        // Bind Melhoria Lab controls
        const slider = document.getElementById("slider-ind");
        if (slider) {
          slider.addEventListener("input", () => {
            sliderIndividual = Number(slider.value);
            draw();
            const refreshed = document.getElementById("slider-ind");
            if (refreshed) refreshed.focus();
          });
        }
        const btnMinus = document.getElementById("btn-ind-minus");
        if (btnMinus) {
          btnMinus.addEventListener("click", () => {
            sliderIndividual = Math.max(0, sliderIndividual - dossier.sim.sliderStep);
            global.MesaAuditorAudio.playPaper();
            draw();
          });
        }
        const btnPlus = document.getElementById("btn-ind-plus");
        if (btnPlus) {
          btnPlus.addEventListener("click", () => {
            sliderIndividual = Math.min(dossier.sim.sliderMax, sliderIndividual + dossier.sim.sliderStep);
            global.MesaAuditorAudio.playPaper();
            draw();
          });
        }
        container.querySelectorAll("[data-req-id]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const id = btn.getAttribute("data-req-id");
            if (checkedReqs.has(id)) checkedReqs.delete(id);
            else checkedReqs.add(id);
            global.MesaAuditorAudio.playHighlight();
            draw();
          });
        });

        // Bind Classification Bench controls
        container.querySelectorAll("[data-dim-id]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const dimId = btn.getAttribute("data-dim-id");
            const opt = btn.getAttribute("data-dim-opt");
            dimSelections[dimId] = opt;
            global.MesaAuditorAudio.playHighlight();
            draw();
          });
        });

        // Bind Submit
        const submitBtn = document.getElementById("btn-submit-case");
        if (submitBtn) {
          submitBtn.addEventListener("click", evaluate);
        }

        // Bind Next
        const nextBtn = document.getElementById("btn-next-dossier");
        if (nextBtn) {
          nextBtn.addEventListener("click", () => {
            global.MesaAuditorAudio.playPaper();
            currentIdx += 1;
            renderCurrent();
          });
        }

        // Bind SRS self-rating
        container.querySelectorAll("[data-srs-rate]").forEach((btn) => {
          btn.addEventListener("click", () => {
            ratingChosen = btn.getAttribute("data-srs-rate");
            global.MesaAuditorSRS.applySelfRating(dossier.id, ratingChosen);
            global.MesaAuditorAudio.playPaper();
            callbacks.onProgressChanged();
            draw();
          });
        });

        // Keyboard handler stored on container for app.js delegation
        container._handleKey = function (e) {
          if (global.MesaAuditorVadeMecum.isOpen()) return;
          if (!submitted && dossier.type === "audit") {
            const num = Number(e.key);
            if (num >= 1 && num <= (dossier.stamps || []).length) {
              selectedStampId = dossier.stamps[num - 1].id;
              global.MesaAuditorAudio.playPaper();
              draw();
              return;
            }
          }
          if (e.key === "Enter") {
            if (submitted) {
              currentIdx += 1;
              renderCurrent();
            } else if (submitBtn && !submitBtn.disabled) {
              evaluate();
            }
          }
        };
      }

      const callbacks = {
        onProgressChanged: config.onProgressChanged,
      };

      draw();
    }

    function renderSummary() {
      container._handleKey = null;
      const total = queue.length || 1;
      const accuracy = Math.round((sessionCorrect / total) * 100);
      const rankInfo = global.MesaAuditorSRS.getCareerRank();

      if (config.mode === "fgv") {
        global.MesaAuditorStorage.recordFgvRun({
          runId: "fgv_" + Date.now(),
          date: Date.now(),
          correct: sessionCorrect,
          total,
          accuracy,
        });
        config.onProgressChanged();
      }

      if (accuracy >= 70) global.MesaAuditorAudio.playPromote();

      container.innerHTML = `
        <article class="summary-sheet">
          <span class="source-chip">📋 Relatório de Encerramento · ${escapeHtml(config.title)}</span>
          <h2>Expediente Concluído!</h2>
          <p style="color:#50606e;">
            Cargo atual na carreira: <strong>${escapeHtml(rankInfo.current.title)}</strong> (Domínio geral: ${rankInfo.overall}%).
          </p>
          <div class="summary-kpis">
            <div class="kpi-box">
              <strong>${sessionCorrect}/${total}</strong>
              <span>Dossiês Validados (${accuracy}%)</span>
            </div>
            <div class="kpi-box">
              <strong>${sessionMemoryCorrect}</strong>
              <span>Acertos em Evocação Ativa</span>
            </div>
            <div class="kpi-box">
              <strong>${global.MesaAuditorSRS.getDueCount()}</strong>
              <span>Itens na Revisão Adaptativa</span>
            </div>
          </div>
          ${
            mistakeTopics.size > 0
              ? `<div class="exception-box">
                  <strong>♻ Reforço Automático Agendado</strong>
                  <p style="margin:4px 0 0;font-size:0.88rem;">Os dossiês com erro em <strong>${escapeHtml(
                    Array.from(mistakeTopics).join(", ")
                  )}</strong> já foram priorizados na sua fila de Revisão Adaptativa.</p>
                </div>`
              : `<div class="minilab-feedback ok"><strong>🌟 Desempenho impecável!</strong> Todos os dossiês deste expediente foram validados corretamente.</div>`
          }
          <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:18px;">
            <button type="button" class="btn btn-primary" id="summary-home">Voltar à Central</button>
            <button type="button" class="btn btn-paper" id="summary-review">Abrir Revisão Adaptativa</button>
          </div>
        </article>
      `;

      document.getElementById("summary-home").addEventListener("click", config.onExit);
      document.getElementById("summary-review").addEventListener("click", () => {
        if (config.onOpenReview) config.onOpenReview();
      });
    }

    renderCurrent();
  }

  global.MesaAuditorDesk = { renderSession };
})(window);
