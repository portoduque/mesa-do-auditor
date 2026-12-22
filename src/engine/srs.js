/* ==========================================================================
   SRS, Mastery & Career Progression Engine
   Implements Active Recall, Spaced Repetition (Leitner-inspired boxes),
   Adaptive Review Queue weighted by FGV importance, and Career Ranks.
   ========================================================================== */
(function (global) {
  // Intervals in minutes for boxes 0..5 (tuned for active study sessions & multi-day retention)
  const BOX_INTERVAL_MINUTES = [2, 15, 180, 1440, 4320, 10080];

  const CAREER_RANKS = [
    { id: "estagiario", title: "Estagiário Fiscal", minMastery: 0, requireFgv: false },
    { id: "auxiliar", title: "Auxiliar de Triagem", minMastery: 15, requireFgv: false },
    { id: "tecnico", title: "Técnico de Protocolo", minMastery: 35, requireFgv: false },
    { id: "analista_jr", title: "Analista Júnior", minMastery: 55, requireFgv: false },
    { id: "analista_pleno", title: "Analista-Tributário Pleno", minMastery: 75, requireFgv: false },
    { id: "rfb_fgv", title: "Analista-Tributário RFB (Padrão FGV)", minMastery: 90, requireFgv: true },
  ];

  function recordAttempt(caseId, isCorrect, usedVadeMecum) {
    const storage = global.MesaAuditorStorage;
    const state = storage.getState();
    const now = Date.now();
    const prev = state.caseRecords[caseId] || {
      box: 0,
      nextReviewAt: 0,
      attempts: 0,
      correct: 0,
      streak: 0,
      memoryCorrect: 0,
      lastResult: null,
      lastMistakeAt: null,
    };

    prev.attempts += 1;
    state.stats.totalAudits += 1;

    if (isCorrect) {
      prev.correct += 1;
      prev.streak += 1;
      prev.lastResult = "correct";
      state.stats.totalCorrect += 1;
      if (!usedVadeMecum) {
        prev.memoryCorrect += 1;
        state.stats.memoryAudits += 1;
        prev.box = Math.min(BOX_INTERVAL_MINUTES.length - 1, prev.box + 1);
      } else {
        // Correct with consultation advances more conservatively
        prev.box = Math.min(3, Math.max(1, prev.box));
      }
    } else {
      prev.streak = 0;
      prev.lastResult = "incorrect";
      prev.lastMistakeAt = now;
      prev.box = 0;
    }

    const minutes = BOX_INTERVAL_MINUTES[prev.box] || 15;
    prev.nextReviewAt = now + minutes * 60 * 1000;
    state.caseRecords[caseId] = prev;
    storage.save();
    return prev;
  }

  function applySelfRating(caseId, rating) {
    // rating: "again" | "hard" | "easy"
    const storage = global.MesaAuditorStorage;
    const state = storage.getState();
    const rec = state.caseRecords[caseId];
    if (!rec) return;

    const now = Date.now();
    if (rating === "again") {
      rec.box = 0;
      rec.nextReviewAt = now + 2 * 60 * 1000;
    } else if (rating === "hard") {
      rec.box = Math.max(1, rec.box - 1);
      rec.nextReviewAt = now + 15 * 60 * 1000;
    } else if (rating === "easy") {
      rec.box = Math.min(BOX_INTERVAL_MINUTES.length - 1, rec.box + 1);
      rec.nextReviewAt = now + BOX_INTERVAL_MINUTES[rec.box] * 60 * 1000;
    }
    storage.save();
  }

  function getTopicMastery(topicId) {
    const registry = global.MesaAuditorRegistry;
    const state = global.MesaAuditorStorage.getState();
    const topic = registry.getTopic(topicId);
    if (!topic) return { pct: 0, lessonsDone: 0, lessonsTotal: 0, casesMastered: 0, casesTotal: 0, status: "Novo" };

    const lessons = topic.lessons || [];
    const lessonsDone = lessons.filter((l) => state.guidedLessons[l.id]?.completed).length;

    const cases = registry.getCasesByTopic(topicId);
    let caseScoreSum = 0;
    let casesMastered = 0;
    cases.forEach((c) => {
      const rec = state.caseRecords[c.id];
      if (!rec) return;
      if (rec.lastResult === "correct") {
        // Up to 1.0 per case based on box / active recall
        const weight = rec.box >= 2 ? 1.0 : rec.box === 1 ? 0.72 : 0.45;
        caseScoreSum += weight;
        if (rec.box >= 2) casesMastered += 1;
      } else if (rec.attempts > 0) {
        caseScoreSum += 0.15;
      }
    });

    // Foundation topics (0 audit cases) track 100% by guided lessons; standard topics use 35% guided + 65% audits
    const lessonPart = lessons.length > 0 ? (lessonsDone / lessons.length) * 35 : 35;
    const casePart = cases.length > 0 ? (caseScoreSum / cases.length) * 65 : 65;
    const pct =
      cases.length === 0
        ? lessons.length > 0
          ? Math.round((lessonsDone / lessons.length) * 100)
          : 0
        : Math.min(100, Math.round(lessonPart + casePart));

    let status = "Novo";
    if (pct >= 85) status = "Dominado";
    else if (pct >= 45) status = "Em Prática";
    else if (lessonsDone > 0 || caseScoreSum > 0) status = "Iniciado";

    return {
      pct,
      lessonsDone,
      lessonsTotal: lessons.length,
      casesMastered,
      casesTotal: cases.length,
      status,
    };
  }

  function getOverallMastery() {
    const topics = global.MesaAuditorRegistry.getAllTopics().filter((t) => !t.isFoundation);
    if (topics.length === 0) return 0;
    // Weighted slightly by FGV importance so high-yield topics matter most, while all topics count
    let totalWeight = 0;
    let weightedSum = 0;
    topics.forEach((t) => {
      const w = Math.max(6, t.fgvWeight || 6);
      totalWeight += w;
      weightedSum += getTopicMastery(t.id).pct * w;
    });
    return Math.round(weightedSum / totalWeight);
  }

  function getCareerRank() {
    const state = global.MesaAuditorStorage.getState();
    const overall = getOverallMastery();
    const hasPassedFgv = (state.fgvRuns || []).some((r) => r.accuracy >= 70);
    let current = CAREER_RANKS[0];
    let next = CAREER_RANKS[1] || null;

    for (let i = 0; i < CAREER_RANKS.length; i++) {
      const r = CAREER_RANKS[i];
      if (overall >= r.minMastery && (!r.requireFgv || hasPassedFgv)) {
        current = r;
        next = CAREER_RANKS[i + 1] || null;
      }
    }
    return { current, next, overall, hasPassedFgv };
  }

  function getAdaptiveQueue(limit) {
    const registry = global.MesaAuditorRegistry;
    const state = global.MesaAuditorStorage.getState();
    const now = Date.now();
    const allCases = registry.getAllCases();

    const scored = allCases.map((c) => {
      const rec = state.caseRecords[c.id];
      const topic = registry.getTopic(c.topicId);
      const fgvBoost = (topic?.fgvWeight || 6) * 1.4;
      let urgency = 0;
      let reason = "";

      if (rec && rec.lastResult === "incorrect") {
        urgency = 200 + fgvBoost;
        reason = "Erro recente — reforço imediato";
      } else if (rec && rec.nextReviewAt <= now) {
        urgency = 140 + (5 - rec.box) * 15 + fgvBoost;
        reason = "Revisão espaçada vencida";
      } else if (rec && rec.box <= 1) {
        urgency = 85 + fgvBoost;
        reason = "Consolidar memória ativa";
      } else if (!rec) {
        // Prioritize cases whose guided lesson is already done, or high FGV topics
        const topicDone = getTopicMastery(c.topicId).lessonsDone > 0;
        urgency = (topicDone ? 70 : 25) + fgvBoost;
        reason = topicDone ? "Praticar conteúdo recém-estudado" : `Prioridade FGV (${topic?.fgvLabel || ""})`;
      } else {
        urgency = 10 + fgvBoost * 0.2;
        reason = "Manutenção de domínio";
      }

      return { item: c, urgency, reason, isDue: !!(rec && (rec.lastResult === "incorrect" || rec.nextReviewAt <= now)) };
    });

    scored.sort((a, b) => b.urgency - a.urgency);
    return scored.slice(0, limit || 8);
  }

  function getDueCount() {
    const state = global.MesaAuditorStorage.getState();
    const now = Date.now();
    let due = 0;
    Object.values(state.caseRecords).forEach((rec) => {
      if (rec.lastResult === "incorrect" || (rec.nextReviewAt && rec.nextReviewAt <= now)) {
        due += 1;
      }
    });
    return due;
  }

  global.MesaAuditorSRS = {
    recordAttempt,
    applySelfRating,
    getTopicMastery,
    getOverallMastery,
    getCareerRank,
    getAdaptiveQueue,
    getDueCount,
    CAREER_RANKS,
  };
})(window);
