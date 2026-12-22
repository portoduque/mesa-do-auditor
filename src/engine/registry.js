/* ==========================================================================
   Content Registry — Modular & Extensible Architecture
   New PDF packs register themselves via MesaAuditorRegistry.registerModule()
   without modifying the engine or overwriting user progress.
   ========================================================================== */
(function (global) {
  const modules = [];
  const topicIndex = new Map();
  const caseIndex = new Map();

  function registerModule(mod) {
    if (!mod || !mod.id) {
      throw new Error("Module must have a unique id.");
    }
    if (modules.some((m) => m.id === mod.id)) {
      return;
    }
    modules.push(mod);

    (mod.topics || []).forEach((t) => {
      const enrichedTopic = Object.assign({}, t, { moduleId: mod.id, moduleTitle: mod.title });
      topicIndex.set(t.id, enrichedTopic);
    });

    (mod.cases || []).forEach((c) => {
      const enrichedCase = Object.assign({}, c, { moduleId: mod.id });
      caseIndex.set(c.id, enrichedCase);
    });
  }

  function getModules() {
    return modules.slice();
  }

  function getAllTopics() {
    const out = [];
    modules.forEach((m) => {
      (m.topics || []).forEach((t) => {
        out.push(topicIndex.get(t.id));
      });
    });
    return out;
  }

  function getTopic(topicId) {
    return topicIndex.get(topicId) || null;
  }

  function getCasesByTopic(topicId, modeFilter) {
    const out = [];
    modules.forEach((m) => {
      (m.cases || []).forEach((c) => {
        if (c.topicId === topicId) {
          if (!modeFilter || (c.modes || ["practice"]).includes(modeFilter)) {
            out.push(caseIndex.get(c.id));
          }
        }
      });
    });
    return out;
  }

  function getAllCases(modeFilter) {
    const out = [];
    modules.forEach((m) => {
      (m.cases || []).forEach((c) => {
        if (!modeFilter || (c.modes || ["practice"]).includes(modeFilter)) {
          out.push(caseIndex.get(c.id));
        }
      });
    });
    return out;
  }

  function getCase(caseId) {
    return caseIndex.get(caseId) || null;
  }

  function getAllVadeEntries() {
    const out = [];
    modules.forEach((m) => {
      (m.vadeMecum || []).forEach((entry) => {
        out.push(Object.assign({}, entry, { moduleId: m.id }));
      });
    });
    return out;
  }

  function getAllValidationNotes() {
    const out = [];
    modules.forEach((m) => {
      (m.validationNotes || []).forEach((note) => {
        out.push(Object.assign({}, note, { moduleId: m.id }));
      });
    });
    return out;
  }

  global.MesaAuditorRegistry = {
    registerModule,
    getModules,
    getAllTopics,
    getTopic,
    getCasesByTopic,
    getAllCases,
    getCase,
    getAllVadeEntries,
    getAllValidationNotes,
  };
})(window);
