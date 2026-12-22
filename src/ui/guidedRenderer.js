/* ==========================================================================
   Guided Learning Renderer v2 — Zero-Prior-Knowledge Micro-Step Engine
   Supports:
     - New structured micro-step lessons (steps: Visual Scene -> Gradual Terms
       + Inline Glossary -> Step-by-step Worked Example -> Zero-Penalty Mini-Lab
       -> Exceptions & FGV Traps)
     - Full backward compatibility with legacy single-page lessons (Topics 2–8
       until migrated after pilot approval)
   ========================================================================== */
(function (global) {
  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // Highlights glossary terms inline as clickable buttons (Unicode/accent-safe for PT-BR)
  function renderTextWithGlossary(text, glossary) {
    const safe = escapeHtml(text);
    if (!glossary || !glossary.length) return safe;

    // Sort longest terms first to prevent partial overlaps
    const sorted = glossary.slice().sort((a, b) => b.term.length - a.term.length);
    let result = safe;
    const placeholders = [];

    sorted.forEach((g, idx) => {
      const escapedTerm = escapeHtml(g.term).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const re = new RegExp(`(?<![A-Za-zÀ-ÖØ-öø-ÿ0-9_])(${escapedTerm})(?![A-Za-zÀ-ÖØ-öø-ÿ0-9_])`, "gi");
      result = result.replace(re, (match) => {
        const token = `__GLOSS_${idx}_${placeholders.length}__`;
        placeholders.push({
          token,
          html: `<button type="button" class="gloss-chip" data-gloss-term="${escapeHtml(g.term)}" title="Clique para ver o significado em linguagem simples">${match}</button>`,
        });
        return token;
      });
    });

    placeholders.forEach((p) => {
      result = result.replace(p.token, p.html);
    });
    return result;
  }

  // Lightweight, legally accurate interactive visuals (pure HTML/CSS/SVG)
  function renderVisualWidget(visual, widgetState, glossary) {
    if (!visual) return "";

    if (visual.kind === "federation_ladder") {
      const activeIdx = widgetState.activeNode ?? 0;
      const nodes = visual.nodes || [];
      const active = nodes[activeIdx] || nodes[0];
      return `
        <div class="visual-stage">
          <div class="visual-caption">${escapeHtml(visual.caption)}</div>
          <div class="vis-federation-strip" aria-label="Entes federados">
            ${(visual.entities || [])
              .map(
                (ent) => `
                <div class="vis-entity-pill">
                  <span class="vis-entity-icon" aria-hidden="true">${escapeHtml(ent.icon)}</span>
                  <strong>${escapeHtml(ent.name)}</strong>
                  <small>${escapeHtml(ent.scope)}</small>
                </div>`
              )
              .join("")}
          </div>
          <div class="vis-ladder" role="tablist" aria-label="Estrutura das normas">
            ${nodes
              .map(
                (n, i) => `
                <button type="button" role="tab" aria-selected="${i === activeIdx}"
                  class="vis-ladder-btn ${i === activeIdx ? "active" : ""}" data-vis-node="${i}">
                  <span class="vis-step-num">${i + 1}</span>
                  <span><strong>${escapeHtml(n.title)}</strong><small>${escapeHtml(n.short)}</small></span>
                </button>`
              )
              .join("")}
          </div>
          ${
            active
              ? `<div class="vis-detail-box" role="tabpanel">
                  <strong>${renderTextWithGlossary(active.title, glossary)}</strong>
                  <p>${renderTextWithGlossary(active.detail, glossary)}</p>
                  <span class="source-chip">📄 ${escapeHtml(active.sourceRef)}</span>
                </div>`
              : ""
          }
        </div>
      `;
    }

    if (visual.kind === "four_pieces") {
      const activeIdx = widgetState.activeNode ?? 0;
      const pieces = visual.pieces || [];
      const active = pieces[activeIdx] || pieces[0];
      return `
        <div class="visual-stage">
          <div class="visual-caption">${escapeHtml(visual.caption)}</div>
          <div class="vis-note-banner">${escapeHtml(visual.exampleHeader)}</div>
          <div class="vis-pieces-grid" role="tablist" aria-label="As 4 peças de uma cobrança tributária">
            ${pieces
              .map(
                (p, i) => `
                <button type="button" role="tab" aria-selected="${i === activeIdx}"
                  class="vis-piece-card ${i === activeIdx ? "active" : ""}" data-vis-node="${i}">
                  <span class="vis-piece-tag">${escapeHtml(p.tag)}</span>
                  <strong>${escapeHtml(p.everyday)}</strong>
                  <small>→ ${escapeHtml(p.official)}</small>
                </button>`
              )
              .join("")}
          </div>
          ${
            active
              ? `<div class="vis-detail-box" role="tabpanel">
                  <strong>${escapeHtml(active.official)}</strong>
                  <p>${escapeHtml(active.detail)}</p>
                  <div class="vis-example-line"><strong>No exemplo:</strong> ${escapeHtml(active.inExample)}</div>
                  <span class="source-chip">📄 ${escapeHtml(active.sourceRef)}</span>
                </div>`
              : ""
          }
        </div>
      `;
    }

    if (visual.kind === "two_paths") {
      const activeIdx = widgetState.activeNode ?? 0;
      const paths = visual.paths || [];
      const active = paths[activeIdx] || paths[0];
      return `
        <div class="visual-stage">
          <div class="visual-caption">${escapeHtml(visual.caption)}</div>
          <div class="vis-two-paths" role="tablist">
            ${paths
              .map(
                (p, i) => `
                <button type="button" role="tab" aria-selected="${i === activeIdx}"
                  class="vis-path-card ${i === activeIdx ? "active" : ""}" data-vis-node="${i}">
                  <div class="vis-path-flow">${escapeHtml(p.from)} ➔ ${escapeHtml(p.to)}</div>
                  <strong>${escapeHtml(p.title)}</strong>
                  <small>${escapeHtml(p.everyday)}</small>
                </button>`
              )
              .join("")}
          </div>
          ${
            active
              ? `<div class="vis-detail-box" role="tabpanel">
                  <strong>${renderTextWithGlossary(active.title, glossary)}</strong>
                  <p>${renderTextWithGlossary(active.detail, glossary)}</p>
                  <span class="source-chip">📄 ${escapeHtml(active.sourceRef)}</span>
                </div>`
              : ""
          }
        </div>
      `;
    }

    if (visual.kind === "five_gates") {
      const activeIdx = widgetState.activeNode ?? 0;
      const gates = visual.gates || [];
      const active = gates[activeIdx] || gates[0];
      return `
        <div class="visual-stage">
          <div class="visual-caption">${escapeHtml(visual.caption)}</div>
          <div class="vis-gates-row" role="tablist" aria-label="Os 5 portões do art. 3º do CTN">
            ${gates
              .map(
                (g, i) => `
                <button type="button" role="tab" aria-selected="${i === activeIdx}"
                  class="vis-gate-btn ${i === activeIdx ? "active" : ""}" data-vis-node="${i}">
                  <span class="vis-step-num">${i + 1}</span>
                  <span>${escapeHtml(g.short)}</span>
                </button>`
              )
              .join("")}
          </div>
          ${
            active
              ? `<div class="vis-detail-box" role="tabpanel">
                  <strong>Portão ${activeIdx + 1}: ${renderTextWithGlossary(active.official, glossary)}</strong>
                  <p><strong>Em palavras simples:</strong> ${renderTextWithGlossary(active.plain, glossary)}</p>
                  <div class="vis-gate-compare">
                    <span class="gate-pass">✔ Passa: ${escapeHtml(active.passes)}</span>
                    <span class="gate-fail">✖ Barra: ${escapeHtml(active.fails)}</span>
                  </div>
                  <span class="source-chip">📄 ${escapeHtml(active.sourceRef)}</span>
                </div>`
              : ""
          }
        </div>
      `;
    }

    if (visual.kind === "species_nested") {
      const activeIdx = widgetState.activeNode ?? 0;
      const views = visual.views || [];
      const active = views[activeIdx] || views[0];
      return `
        <div class="visual-stage">
          <div class="visual-caption">${escapeHtml(visual.caption)}</div>
          <div class="vis-switch-row" role="tablist">
            ${views
              .map(
                (v, i) => `
                <button type="button" role="tab" aria-selected="${i === activeIdx}"
                  class="mini-toggle ${i === activeIdx ? "selected" : ""}" data-vis-node="${i}">
                  ${escapeHtml(v.label)}
                </button>`
              )
              .join("")}
          </div>
          ${
            active
              ? `<div class="vis-nested-box" role="tabpanel">
                  <div class="vis-genus-tag">GÊNERO: TRIBUTO (${escapeHtml(active.countLabel)})</div>
                  <div class="vis-species-chips">
                    ${active.items
                      .map((it) => `<span class="vis-species-chip ${it.extra ? "extra" : ""}">${escapeHtml(it.name)}</span>`)
                      .join("")}
                  </div>
                  <p style="margin:10px 0 6px;font-size:0.86rem;">${escapeHtml(active.note)}</p>
                  <span class="source-chip">📄 ${escapeHtml(active.sourceRef)}</span>
                </div>`
              : ""
          }
        </div>
      `;
    }

    if (visual.kind === "law_split") {
      const activeIdx = widgetState.activeNode ?? 0;
      const columns = visual.columns || [];
      const active = columns[activeIdx] || columns[0];
      return `
        <div class="visual-stage">
          <div class="visual-caption">${escapeHtml(visual.caption)}</div>
          <div class="vis-two-paths" role="tablist">
            ${columns
              .map(
                (c, i) => `
                <button type="button" role="tab" aria-selected="${i === activeIdx}"
                  class="vis-path-card ${i === activeIdx ? "active" : ""}" data-vis-node="${i}">
                  <div class="vis-path-flow">${escapeHtml(c.badge)}</div>
                  <strong>${escapeHtml(c.title)}</strong>
                  <small>${escapeHtml(c.short)}</small>
                </button>`
              )
              .join("")}
          </div>
          ${
            active
              ? `<div class="vis-detail-box" role="tabpanel">
                  <strong>${escapeHtml(active.title)}</strong>
                  <ul class="vis-bullet-list">
                    ${active.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join("")}
                  </ul>
                  <span class="source-chip">📄 ${escapeHtml(active.sourceRef)}</span>
                </div>`
              : ""
          }
        </div>
      `;
    }

    if (visual.kind === "timeline_anteriority") {
      const activeIdx = widgetState.activeNode ?? 0;
      const tracks = visual.tracks || [];
      const active = tracks[activeIdx] || tracks[0];
      return `
        <div class="visual-stage">
          <div class="visual-caption">${escapeHtml(visual.caption)}</div>
          <div class="vis-switch-row" role="tablist">
            ${tracks
              .map(
                (tr, i) => `
                <button type="button" role="tab" aria-selected="${i === activeIdx}"
                  class="mini-toggle ${i === activeIdx ? "selected" : ""}" data-vis-node="${i}">
                  ${escapeHtml(tr.label)}
                </button>`
              )
              .join("")}
          </div>
          ${
            active
              ? `<div class="vis-detail-box" role="tabpanel">
                  <strong>${renderTextWithGlossary(active.title, glossary)}</strong>
                  <div class="vis-timeline-row">
                    ${(active.milestones || [])
                      .map(
                        (ms) => `
                        <div class="vis-milestone ${ms.blocked ? "blocked" : ms.ready ? "ready" : ""}">
                          <span class="vis-ms-date">${escapeHtml(ms.when)}</span>
                          <strong>${escapeHtml(ms.status)}</strong>
                          <small>${escapeHtml(ms.note)}</small>
                        </div>`
                      )
                      .join("")}
                  </div>
                  <p>${renderTextWithGlossary(active.detail, glossary)}</p>
                  <span class="source-chip">📄 ${escapeHtml(active.sourceRef)}</span>
                </div>`
              : ""
          }
        </div>
      `;
    }

    if (visual.kind === "comparison_cards") {
      const activeIdx = widgetState.activeNode ?? 0;
      const rows = visual.rows || [];
      const active = rows[activeIdx] || rows[0];
      return `
        <div class="visual-stage">
          <div class="visual-caption">${escapeHtml(visual.caption)}</div>
          <div class="vis-switch-row" role="tablist">
            ${rows
              .map(
                (r, i) => `
                <button type="button" role="tab" aria-selected="${i === activeIdx}"
                  class="mini-toggle ${i === activeIdx ? "selected" : ""}" data-vis-node="${i}">
                  ${escapeHtml(r.criterion)}
                </button>`
              )
              .join("")}
          </div>
          ${
            active
              ? `<div class="vis-compare-pair" role="tabpanel">
                  <div class="vis-compare-col left">
                    <span class="vis-compare-head">${escapeHtml(visual.leftTitle)}</span>
                    <strong>${renderTextWithGlossary(active.leftValue, glossary)}</strong>
                    <small>${renderTextWithGlossary(active.leftNote || "", glossary)}</small>
                  </div>
                  <div class="vis-compare-col right">
                    <span class="vis-compare-head">${escapeHtml(visual.rightTitle)}</span>
                    <strong>${renderTextWithGlossary(active.rightValue, glossary)}</strong>
                    <small>${renderTextWithGlossary(active.rightNote || "", glossary)}</small>
                  </div>
                </div>
                <div style="margin-top:8px;"><span class="source-chip">📄 ${escapeHtml(active.sourceRef || visual.sourceRef)}</span></div>`
              : ""
          }
        </div>
      `;
    }

    return "";
  }

  // =========================================================================
  // NEW MICRO-STEP GUIDED RENDERER (Pilot: Passo 0 + Tópico 1)
  // =========================================================================
  function renderMicroLesson(container, topic, lessonIndex, callbacks) {
    const lessons = topic.lessons || [];
    const lesson = lessons[lessonIndex];

    // Build micro-stages dynamically from lesson definition:
    // 0: Cena Cotidiana + Visual Interativo
    // 1: Termos Oficiais (revelados um a um) + Glossário Inline
    // 2: Exemplo Resolvido Passo a Passo (Worked Example)
    // 3: Mini-Laboratório Seguro (Zero Penalidade — cobra SOMENTE o que acabou de ser ensinado)
    // 4: Exceções & Pegadinhas da FGV (se houver, separada da regra geral!)
    const stages = [
      { id: "scene", label: "1. Na Prática" },
      { id: "terms", label: "2. Na Lei" },
      { id: "worked", label: "3. Exemplo Resolvido" },
      { id: "lab", label: "4. Sua Vez (Sem Nota)" },
    ];
    if (lesson.exceptions && lesson.exceptions.length) {
      stages.push({ id: "exceptions", label: "5. Exceções & FGV" });
    }

    let stageIdx = 0;
    const widgetState = { activeNode: 0 };
    let revealedTerms = 1;
    let workedStepIdx = 0;
    let openGlossTerm = null;

    const selections = {};
    let labSolved = false;
    let labHintMsg = "";

    function getGlossDef(termName) {
      return (lesson.glossary || []).find((g) => g.term.toLowerCase() === String(termName || "").toLowerCase()) || null;
    }

    function draw() {
      const stage = stages[stageIdx];
      const dots = lessons
        .map((l, idx) => {
          const cls = idx < lessonIndex ? "done" : idx === lessonIndex ? "current" : "";
          return `<span class="step-dot ${cls}" aria-hidden="true"></span>`;
        })
        .join("");

      const stageTabs = stages
        .map((st, idx) => {
          const isCur = idx === stageIdx;
          const isDone = idx < stageIdx || (st.id === "lab" && labSolved);
          const locked = idx > stageIdx && st.id === "exceptions" && !labSolved;
          return `
            <button type="button" class="micro-tab ${isCur ? "active" : ""} ${isDone ? "done" : ""}"
              data-stage-jump="${idx}" ${locked ? "disabled" : ""}>
              ${isDone && !isCur ? "✔ " : ""}${escapeHtml(st.label)}
            </button>`;
        })
        .join("");

      const activeGloss = openGlossTerm ? getGlossDef(openGlossTerm) : null;
      const glossPopupHtml = activeGloss
        ? `
        <div class="gloss-popover" role="note" aria-live="polite">
          <div>
            <strong>📘 O que significa "${escapeHtml(activeGloss.term)}"?</strong>
            <p>${escapeHtml(activeGloss.meaning)}</p>
            ${activeGloss.sourceRef ? `<span class="source-chip">📄 ${escapeHtml(activeGloss.sourceRef)}</span>` : ""}
          </div>
          <button type="button" class="icon-btn gloss-close" id="btn-close-gloss" aria-label="Fechar explicação do termo">✕</button>
        </div>`
        : "";

      let bodyHtml = "";
      let canAdvanceStage = true;
      let nextLabel = "Continuar →";

      if (stage.id === "scene") {
        bodyHtml = `
          <section class="analogy-box">
            <h3>💡 Situação do dia a dia (sem juridiquês)</h3>
            <p>${renderTextWithGlossary(lesson.analogy, lesson.glossary)}</p>
          </section>
          ${renderVisualWidget(lesson.visual, widgetState, lesson.glossary)}
          ${
            lesson.glossary && lesson.glossary.length
              ? `<p class="gloss-tip">💡 Dica: sempre que vir uma <span class="gloss-sample">palavra sublinhada</span>, clique nela para abrir a tradução simples.</p>`
              : ""
          }
        `;
        nextLabel = "Entendi a cena → Ver o nome na lei";
      } else if (stage.id === "terms") {
        const terms = lesson.terms || [];
        const visibleTerms = terms.slice(0, revealedTerms);
        const allRevealed = revealedTerms >= terms.length;
        bodyHtml = `
          <p class="stage-intro">Agora vamos traduzir essa situação cotidiana para os termos oficiais usados nos PDFs, <strong>um conceito por vez</strong>:</p>
          <div class="term-stack">
            ${visibleTerms
              .map(
                (t, i) => `
                <div class="term-card term-card-step">
                  <div class="everyday">Passo ${i + 1} · No dia a dia: ${escapeHtml(t.everyday)}</div>
                  <div class="official">→ ${escapeHtml(t.official)}</div>
                  <p class="detail">${renderTextWithGlossary(t.rule, lesson.glossary)}</p>
                  <span class="source-chip">📄 ${escapeHtml(t.sourceRef)}</span>
                </div>`
              )
              .join("")}
          </div>
          ${
            !allRevealed
              ? `<div style="margin-top:12px;">
                  <button type="button" class="btn btn-paper" id="btn-reveal-term">
                    + Revelar próximo conceito (${revealedTerms}/${terms.length})
                  </button>
                </div>`
              : ""
          }
        `;
        canAdvanceStage = allRevealed;
        nextLabel = "Ver exemplo resolvido passo a passo →";
      } else if (stage.id === "worked") {
        const we = lesson.workedExample;
        const wSteps = (we && we.steps) || [];
        const visibleW = wSteps.slice(0, workedStepIdx + 1);
        const allShown = workedStepIdx >= wSteps.length - 1;
        bodyHtml = `
          <section class="worked-box">
            <div class="worked-kicker">🔎 Exemplo Resolvido (antes de você tentar sozinho)</div>
            <h3>${escapeHtml(we.scenarioTitle)}</h3>
            <p class="worked-scenario">${renderTextWithGlossary(we.scenarioText, lesson.glossary)}</p>
            <div class="worked-steps">
              ${visibleW
                .map(
                  (ws, i) => `
                  <div class="worked-step-card">
                    <span class="worked-step-num">Passo ${i + 1}</span>
                    <div>
                      <strong>${escapeHtml(ws.heading)}</strong>
                      <p>${renderTextWithGlossary(ws.text, lesson.glossary)}</p>
                    </div>
                  </div>`
                )
                .join("")}
            </div>
            ${
              !allShown
                ? `<button type="button" class="btn btn-paper" id="btn-next-worked" style="margin-top:10px;">
                    Mostrar próximo passo do raciocínio (${workedStepIdx + 1}/${wSteps.length}) →
                  </button>`
                : `<div class="worked-conclusion">
                    <strong>✔ Conclusão:</strong> ${renderTextWithGlossary(we.conclusion, lesson.glossary)}
                    <div style="margin-top:6px;"><span class="source-chip">📄 ${escapeHtml(we.sourceRef)}</span></div>
                  </div>`
            }
          </section>
        `;
        canAdvanceStage = allShown;
        nextLabel = "Agora é sua vez (sem penalidade) →";
      } else if (stage.id === "lab") {
        const lab = lesson.miniLab;
        const labRowsHtml = (lab.items || [])
          .map((item, i) => {
            const chosen = selections[i];
            const isChecked = chosen !== undefined;
            const isRight = isChecked && chosen === item.answer;
            const rowCls = isChecked ? (isRight ? "ok" : "retry") : "";
            return `
              <div class="minilab-row ${rowCls}">
                <div style="flex:1;min-width:220px;">
                  <strong>${renderTextWithGlossary(item.label, lesson.glossary)}</strong>
                  ${
                    isChecked && !isRight
                      ? `<div style="font-size:0.82rem;color:#7c5206;margin-top:4px;">💡 Dica (sem penalidade): ${escapeHtml(item.hint)}</div>`
                      : ""
                  }
                  ${
                    isChecked && isRight
                      ? `<div style="font-size:0.82rem;color:#145c3c;margin-top:4px;">✔ ${escapeHtml(item.okNote)}</div>`
                      : ""
                  }
                </div>
                <div class="minilab-choice-group" role="group" aria-label="${escapeHtml(item.label)}">
                  ${lab.options
                    .map(
                      (opt) => `
                      <button type="button" class="mini-toggle ${chosen === opt ? "selected" : ""}"
                        data-lab-idx="${i}" data-lab-opt="${escapeHtml(opt)}">${escapeHtml(opt)}</button>`
                    )
                    .join("")}
                </div>
              </div>`;
          })
          .join("");

        bodyHtml = `
          <section class="minilab-box" style="margin-top:0;">
            <h3>🧪 Mini-Laboratório Seguro (testa apenas o que você acabou de ver!)</h3>
            <p class="minilab-prompt">${escapeHtml(lab.prompt)}</p>
            <div class="minilab-items">${labRowsHtml}</div>
            ${
              labSolved
                ? `<div class="minilab-feedback ok"><strong>🎉 Muito bem!</strong> ${escapeHtml(lab.completionNote)} <span class="source-chip">📄 ${escapeHtml(lesson.sourceRef)}</span></div>`
                : labHintMsg
                ? `<div class="minilab-feedback hint">${escapeHtml(labHintMsg)}</div>`
                : ""
            }
          </section>
        `;
        canAdvanceStage = labSolved;
        nextLabel =
          stageIdx + 1 < stages.length
            ? "Ver exceções e pegadinhas da FGV →"
            : lessonIndex + 1 < lessons.length
            ? "Concluir e Ir para Próxima Lição →"
            : topic.isFoundation
            ? "Concluir Alicerce & Iniciar Tópico 1 →"
            : "Concluir Tópico & Praticar na Mesa →";
      } else if (stage.id === "exceptions") {
        bodyHtml = `
          <p class="stage-intro">Você já dominou a regra geral! Só agora vamos ver os <strong>cuidados extras e pegadinhas</strong> que a FGV costuma usar neste ponto:</p>
          <div class="exception-box" style="margin-bottom:12px;">
            <strong>⚠ Atenção às Exceções e Pegadinhas da FGV</strong>
            <ul>
              ${lesson.exceptions.map((ex) => `<li>${renderTextWithGlossary(ex, lesson.glossary)}</li>`).join("")}
            </ul>
          </div>
          <div class="minilab-feedback ok">
            <strong>✔ Lição pronta para avançar!</strong> Este conteúdo está 100% fundamentado em <span class="source-chip">📄 ${escapeHtml(lesson.sourceRef)}</span>.
          </div>
        `;
        nextLabel =
          lessonIndex + 1 < lessons.length
            ? "Concluir e Ir para Próxima Lição →"
            : topic.isFoundation
            ? "Concluir Alicerce & Iniciar Tópico 1 →"
            : "Concluir Tópico & Praticar na Mesa →";
      }

      const isFinalStep = stageIdx === stages.length - 1;

      container.innerHTML = `
        <div class="session-topbar">
          <div class="session-crumb">
            <button type="button" class="btn btn-secondary" id="guided-back">← Central</button>
            <span class="session-badge zero-penalty">🌱 Aprendizagem Guiada · Zero Penalidade</span>
            <span class="session-badge">${escapeHtml(topic.shortTitle)} · Lição ${lessonIndex + 1}/${lessons.length}</span>
          </div>
          <div class="step-dots" aria-label="Progresso da lição ${lessonIndex + 1} de ${lessons.length}">${dots}</div>
        </div>

        <article class="lesson-sheet">
          <header class="lesson-header">
            <span class="source-chip">📄 ${escapeHtml(lesson.sourceRef)}</span>
            <h2>${escapeHtml(lesson.title)}</h2>
            <div class="micro-tabs" role="navigation" aria-label="Etapas desta lição">${stageTabs}</div>
          </header>

          ${glossPopupHtml}
          <div class="micro-stage-body">${bodyHtml}</div>

          <footer class="lesson-footer">
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="btn btn-paper" id="btn-open-vade-lesson">📖 Vade Mecum</button>
              ${
                stageIdx > 0
                  ? `<button type="button" class="btn btn-paper" id="stage-prev">← Etapa Anterior</button>`
                  : lessonIndex > 0
                  ? `<button type="button" class="btn btn-paper" id="guided-prev">← Lição Anterior</button>`
                  : ""
              }
            </div>
            <button type="button" class="btn ${isFinalStep && canAdvanceStage ? "btn-success" : "btn-primary"}" id="stage-next" ${
              canAdvanceStage ? "" : "disabled"
            }>
              ${escapeHtml(nextLabel)}
            </button>
          </footer>
        </article>
      `;

      // Bindings
      document.getElementById("guided-back").addEventListener("click", callbacks.onExit);
      document.getElementById("btn-open-vade-lesson").addEventListener("click", () => {
        global.MesaAuditorVadeMecum.open(lesson.vadeCategory || "all", "");
      });

      const closeGloss = document.getElementById("btn-close-gloss");
      if (closeGloss) {
        closeGloss.addEventListener("click", () => {
          openGlossTerm = null;
          draw();
        });
      }

      container.querySelectorAll("[data-gloss-term]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const t = btn.getAttribute("data-gloss-term");
          openGlossTerm = openGlossTerm === t ? null : t;
          global.MesaAuditorAudio.playHighlight();
          draw();
        });
      });

      container.querySelectorAll("[data-vis-node]").forEach((btn) => {
        btn.addEventListener("click", () => {
          widgetState.activeNode = Number(btn.getAttribute("data-vis-node"));
          global.MesaAuditorAudio.playPaper();
          draw();
        });
      });

      container.querySelectorAll("[data-stage-jump]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const target = Number(btn.getAttribute("data-stage-jump"));
          if (target <= stageIdx || (stages[target].id !== "exceptions" || labSolved)) {
            stageIdx = target;
            openGlossTerm = null;
            global.MesaAuditorAudio.playPaper();
            draw();
          }
        });
      });

      const revealBtn = document.getElementById("btn-reveal-term");
      if (revealBtn) {
        revealBtn.addEventListener("click", () => {
          revealedTerms += 1;
          global.MesaAuditorAudio.playHighlight();
          draw();
        });
      }

      const nextWorkedBtn = document.getElementById("btn-next-worked");
      if (nextWorkedBtn) {
        nextWorkedBtn.addEventListener("click", () => {
          workedStepIdx += 1;
          global.MesaAuditorAudio.playHighlight();
          draw();
        });
      }

      container.querySelectorAll("[data-lab-idx]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const idx = Number(btn.getAttribute("data-lab-idx"));
          const opt = btn.getAttribute("data-lab-opt");
          selections[idx] = opt;
          const item = lesson.miniLab.items[idx];
          if (opt === item.answer) {
            global.MesaAuditorAudio.playHighlight();
          } else {
            global.MesaAuditorAudio.playPaper();
          }

          const allCorrect = lesson.miniLab.items.every((it, k) => selections[k] === it.answer);
          if (allCorrect) {
            labSolved = true;
            labHintMsg = "";
            global.MesaAuditorStorage.markLessonDone(lesson.id);
            global.MesaAuditorAudio.playCorrect();
            callbacks.onProgressChanged();
          } else {
            const wrongCount = lesson.miniLab.items.filter(
              (it, k) => selections[k] !== undefined && selections[k] !== it.answer
            ).length;
            if (wrongCount > 0) {
              labHintMsg = "Ajuste à vontade! Leia a dica amarela — aqui erros não descontam nada.";
            }
          }
          draw();
        });
      });

      const prevStageBtn = document.getElementById("stage-prev");
      if (prevStageBtn) {
        prevStageBtn.addEventListener("click", () => {
          stageIdx -= 1;
          openGlossTerm = null;
          global.MesaAuditorAudio.playPaper();
          draw();
        });
      }

      const prevLessonBtn = document.getElementById("guided-prev");
      if (prevLessonBtn) {
        prevLessonBtn.addEventListener("click", () => {
          global.MesaAuditorAudio.playPaper();
          render(container, topic, lessonIndex - 1, callbacks);
        });
      }

      document.getElementById("stage-next").addEventListener("click", () => {
        global.MesaAuditorAudio.playPaper();
        openGlossTerm = null;
        if (stageIdx + 1 < stages.length) {
          stageIdx += 1;
          draw();
          global.scrollTo({ top: 0, behavior: "instant" });
        } else {
          // Ensure lesson marked complete
          global.MesaAuditorStorage.markLessonDone(lesson.id);
          callbacks.onProgressChanged();
          global.scrollTo({ top: 0, behavior: "instant" });
          if (lessonIndex + 1 < lessons.length) {
            render(container, topic, lessonIndex + 1, callbacks);
          } else {
            callbacks.onCompleteTopic(topic);
          }
        }
      });
    }

    draw();
  }

  // =========================================================================
  // LEGACY SINGLE-PAGE RENDERER (Fallback for Topics 2–8 pending pilot approval)
  // =========================================================================
  function renderLegacyLesson(container, topic, lessonIndex, callbacks) {
    const lessons = topic.lessons || [];
    const lesson = lessons[lessonIndex];
    const selections = {};
    let labSolved = false;
    let feedbackHtml = "";

    function draw() {
      const dots = lessons
        .map((l, idx) => {
          const cls = idx < lessonIndex ? "done" : idx === lessonIndex ? "current" : "";
          return `<span class="step-dot ${cls}" aria-hidden="true"></span>`;
        })
        .join("");

      const bridgeHtml = (lesson.terms || [])
        .map(
          (t) => `
          <div class="term-card">
            <div class="everyday">No dia a dia: ${escapeHtml(t.everyday)}</div>
            <div class="official">→ ${escapeHtml(t.official)}</div>
            <p class="detail">${escapeHtml(t.rule)}</p>
            <span class="source-chip">📄 ${escapeHtml(t.sourceRef)}</span>
          </div>`
        )
        .join("");

      const exceptionsHtml =
        lesson.exceptions && lesson.exceptions.length
          ? `
          <div class="exception-box">
            <strong>⚠ Atenção às Exceções e Pegadinhas da FGV</strong>
            <ul>
              ${lesson.exceptions.map((ex) => `<li>${escapeHtml(ex)}</li>`).join("")}
            </ul>
          </div>`
          : "";

      const lab = lesson.miniLab;
      const labRowsHtml = (lab.items || [])
        .map((item, i) => {
          const chosen = selections[i];
          const isChecked = chosen !== undefined;
          const isRight = isChecked && chosen === item.answer;
          const rowCls = isChecked ? (isRight ? "ok" : "retry") : "";
          return `
            <div class="minilab-row ${rowCls}">
              <div>
                <strong>${escapeHtml(item.label)}</strong>
                ${
                  isChecked && !isRight
                    ? `<div style="font-size:0.8rem;color:#7c5206;margin-top:3px;">💡 Dica (sem penalidade): ${escapeHtml(item.hint)}</div>`
                    : ""
                }
                ${
                  isChecked && isRight
                    ? `<div style="font-size:0.8rem;color:#145c3c;margin-top:3px;">✔ ${escapeHtml(item.okNote)}</div>`
                    : ""
                }
              </div>
              <div class="minilab-choice-group" role="group" aria-label="${escapeHtml(item.label)}">
                ${lab.options
                  .map(
                    (opt) => `
                    <button type="button" class="mini-toggle ${chosen === opt ? "selected" : ""}"
                      data-lab-idx="${i}" data-lab-opt="${escapeHtml(opt)}">${escapeHtml(opt)}</button>`
                  )
                  .join("")}
              </div>
            </div>`;
        })
        .join("");

      container.innerHTML = `
        <div class="session-topbar">
          <div class="session-crumb">
            <button type="button" class="btn btn-secondary" id="guided-back">← Central</button>
            <span class="session-badge zero-penalty">🌱 Aprendizagem Guiada · Sem Penalidade</span>
            <span class="session-badge">${escapeHtml(topic.shortTitle)} · Lição ${lessonIndex + 1}/${lessons.length}</span>
          </div>
          <div class="step-dots" aria-label="Progresso da lição ${lessonIndex + 1} de ${lessons.length}">${dots}</div>
        </div>

        <article class="lesson-sheet">
          <header class="lesson-header">
            <span class="source-chip">📄 ${escapeHtml(lesson.sourceRef)}</span>
            <h2>${escapeHtml(lesson.title)}</h2>
          </header>

          <section class="analogy-box">
            <h3>💡 Começando pelo cotidiano</h3>
            <p>${escapeHtml(lesson.analogy)}</p>
          </section>

          <section aria-label="Ponte para a terminologia jurídica">
            <div class="term-bridge">${bridgeHtml}</div>
          </section>

          ${exceptionsHtml}

          <section class="minilab-box" aria-label="Prática guiada sem penalidade">
            <h3>🧪 Mini-Laboratório Tátil (tente à vontade — erros não descontam nada!)</h3>
            <p class="minilab-prompt">${escapeHtml(lab.prompt)}</p>
            <div class="minilab-items">${labRowsHtml}</div>
            ${feedbackHtml}
          </section>

          <footer class="lesson-footer">
            <button type="button" class="btn btn-paper" id="btn-open-vade-lesson">📖 Ver no Vade Mecum</button>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              ${
                lessonIndex > 0
                  ? `<button type="button" class="btn btn-paper" id="guided-prev">← Lição Anterior</button>`
                  : ""
              }
              <button type="button" class="btn ${labSolved ? "btn-success" : "btn-primary"}" id="guided-next" ${
                labSolved ? "" : "disabled"
              }>
                ${lessonIndex + 1 < lessons.length ? "Concluir e Ir para Próxima Lição →" : "Concluir Aprendizagem & Ir para a Mesa →"}
              </button>
            </div>
          </footer>
        </article>
      `;

      document.getElementById("guided-back").addEventListener("click", callbacks.onExit);
      document.getElementById("btn-open-vade-lesson").addEventListener("click", () => {
        global.MesaAuditorVadeMecum.open(lesson.vadeCategory || "all", "");
      });

      const prevBtn = document.getElementById("guided-prev");
      if (prevBtn) {
        prevBtn.addEventListener("click", () => {
          global.MesaAuditorAudio.playPaper();
          render(container, topic, lessonIndex - 1, callbacks);
        });
      }

      container.querySelectorAll("[data-lab-idx]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const idx = Number(btn.getAttribute("data-lab-idx"));
          const opt = btn.getAttribute("data-lab-opt");
          selections[idx] = opt;
          const item = lab.items[idx];
          if (opt === item.answer) global.MesaAuditorAudio.playHighlight();
          else global.MesaAuditorAudio.playPaper();

          const allCorrect = lab.items.every((it, k) => selections[k] === it.answer);
          if (allCorrect) {
            labSolved = true;
            global.MesaAuditorStorage.markLessonDone(lesson.id);
            global.MesaAuditorAudio.playCorrect();
            feedbackHtml = `<div class="minilab-feedback ok"><strong>🎉 Excelente!</strong> Você concluiu o mini-laboratório desta lição. ${escapeHtml(lab.completionNote)} <span class="source-chip">📄 ${escapeHtml(lesson.sourceRef)}</span></div>`;
            callbacks.onProgressChanged();
          } else {
            const wrongCount = lab.items.filter((it, k) => selections[k] !== undefined && selections[k] !== it.answer).length;
            if (wrongCount > 0) {
              feedbackHtml = `<div class="minilab-feedback hint">Você pode ajustar quantas vezes precisar! Leia a dica amarela no item destacado — aqui é espaço seguro para aprender.</div>`;
            }
          }
          draw();
        });
      });

      document.getElementById("guided-next").addEventListener("click", () => {
        global.MesaAuditorAudio.playPaper();
        if (lessonIndex + 1 < lessons.length) {
          render(container, topic, lessonIndex + 1, callbacks);
        } else {
          callbacks.onCompleteTopic(topic);
        }
      });
    }

    draw();
  }

  function render(container, topic, lessonIndex, callbacks) {
    const lessons = topic.lessons || [];
    const lesson = lessons[lessonIndex];
    if (!lesson) {
      callbacks.onCompleteTopic(topic);
      return;
    }
    if (lesson.microMode) {
      renderMicroLesson(container, topic, lessonIndex, callbacks);
    } else {
      renderLegacyLesson(container, topic, lessonIndex, callbacks);
    }
  }

  global.MesaAuditorGuided = { render };
})(window);
