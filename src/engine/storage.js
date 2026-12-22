/* ==========================================================================
   Versioned Save Storage — Additive Merge Across Future PDF Modules
   Follows ga-save-progression: safe migration, recoverable copy, non-destructive.
   ========================================================================== */
(function (global) {
  const STORAGE_KEY = "mesa_auditor_save_v1";
  const SCHEMA_VERSION = 1;

  function createDefaultSave() {
    return {
      schemaVersion: SCHEMA_VERSION,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      preferences: {
        soundEnabled: true,
        reducedMotion: false,
        topicSort: "beginner", // "beginner" | "fgv"
      },
      // Keyed by lessonId: { completed: true, completedAt }
      guidedLessons: {},
      // Keyed by caseId: { box, nextReviewAt, attempts, correct, streak, lastResult, lastMistakeAt, memoryCorrect }
      caseRecords: {},
      // Completed FGV challenges count & history (deduped by sessionId)
      fgvRuns: [],
      stats: {
        totalAudits: 0,
        totalCorrect: 0,
        memoryAudits: 0,
      },
    };
  }

  function sanitizeSave(raw) {
    const base = createDefaultSave();
    if (!raw || typeof raw !== "object") return base;

    return {
      schemaVersion: SCHEMA_VERSION,
      createdAt: typeof raw.createdAt === "number" ? raw.createdAt : base.createdAt,
      updatedAt: Date.now(),
      preferences: Object.assign({}, base.preferences, raw.preferences || {}),
      guidedLessons: Object.assign({}, raw.guidedLessons || {}),
      caseRecords: Object.assign({}, raw.caseRecords || {}),
      fgvRuns: Array.isArray(raw.fgvRuns) ? raw.fgvRuns.slice(-50) : [],
      stats: Object.assign({}, base.stats, raw.stats || {}),
    };
  }

  let state = createDefaultSave();
  let storageWarning = null;

  function load() {
    try {
      const txt = global.localStorage.getItem(STORAGE_KEY);
      if (!txt) {
        state = createDefaultSave();
        return state;
      }
      const parsed = JSON.parse(txt);
      state = sanitizeSave(parsed);
      storageWarning = null;
    } catch (err) {
      storageWarning = "Armazenamento local indisponível ou corrompido; progresso ativo apenas nesta sessão.";
      state = createDefaultSave();
    }
    return state;
  }

  function save() {
    state.updatedAt = Date.now();
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      storageWarning = null;
      return true;
    } catch (err) {
      storageWarning = "Não foi possível gravar no navegador (armazenamento cheio ou bloqueado).";
      return false;
    }
  }

  function getState() {
    return state;
  }

  function getWarning() {
    return storageWarning;
  }

  function markLessonDone(lessonId) {
    if (!state.guidedLessons[lessonId]) {
      state.guidedLessons[lessonId] = {
        completed: true,
        completedAt: Date.now(),
      };
      save();
    }
  }

  function setPreference(key, value) {
    state.preferences[key] = value;
    save();
  }

  function recordFgvRun(runSummary) {
    if (!state.fgvRuns.some((r) => r.runId === runSummary.runId)) {
      state.fgvRuns.push(runSummary);
      save();
    }
  }

  function exportJson() {
    return JSON.stringify(state, null, 2);
  }

  function importJson(jsonText) {
    const parsed = JSON.parse(jsonText);
    if (!parsed || typeof parsed !== "object" || !parsed.schemaVersion) {
      throw new Error("Arquivo de backup inválido.");
    }
    state = sanitizeSave(parsed);
    save();
    return state;
  }

  function resetAll() {
    state = createDefaultSave();
    save();
    return state;
  }

  global.MesaAuditorStorage = {
    load,
    save,
    getState,
    getWarning,
    markLessonDone,
    setPreference,
    recordFgvRun,
    exportJson,
    importJson,
    resetAll,
  };
})(window);
