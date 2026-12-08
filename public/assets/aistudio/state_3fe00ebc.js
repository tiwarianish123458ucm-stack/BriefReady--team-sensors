(function (global) {
  const STORAGE_KEY = "briefready_state_v1";
  const API_KEY_STORAGE = "briefready_gemini_key";

  const SAMPLE_PRESETS = {
    vague:
      "Hey, need a modern website for my bakery ASAP. Should look clean and work on phones. Let me know cost.",
    partial:
      "We need a 4-page portfolio site (Home, Work, About, Contact) built by Dec 20. We will provide text, need you to handle layout and basic SEO. Budget is around ₹15,000.",
    scopeTrap:
      "Build an app like Zomato for our local cloud kitchen. Keep it simple, launch by next Friday."
  };

  function createEmptyState() {
    return {
      rawText: "",
      analyzed: false,
      parserMode: "offline",
      activeTab: "brief",
      readinessScore: 0,
      readinessLabel: "0% Ready — High Risk of Scope Creep",
      confirmed: [],
      unclear: [],
      missing: [],
      draftFields: {
        projectType: "To be confirmed",
        scopePages: "To be confirmed",
        coreFeatures: "To be confirmed",
        contentOwner: "To be confirmed",
        targetDeadline: "To be confirmed",
        budget: "To be confirmed",
        definitionOfDone: "To be confirmed"
      },
      deliverables: [],
      questions: []
    };
  }

  let briefState = loadState();

  function loadState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return createEmptyState();
      const parsed = JSON.parse(saved);
      return Object.assign(createEmptyState(), parsed);
    } catch (err) {
      return createEmptyState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(briefState));
    } catch (err) {
      console.warn("Failed to save briefState to localStorage:", err);
    }
  }

  function resetState() {
    briefState = createEmptyState();
    saveState();
    return briefState;
  }

  function getState() {
    return briefState;
  }

  function setState(updater) {
    if (typeof updater === "function") {
      briefState = updater(briefState);
    } else {
      briefState = Object.assign({}, briefState, updater);
    }
    saveState();
    return briefState;
  }

  function getGeminiKey() {
    try {
      return localStorage.getItem(API_KEY_STORAGE) || "";
    } catch (err) {
      return "";
    }
  }

  function setGeminiKey(key) {
    try {
      const trimmed = (key || "").trim();
      if (trimmed) {
        localStorage.setItem(API_KEY_STORAGE, trimmed);
      } else {
        localStorage.removeItem(API_KEY_STORAGE);
      }
    } catch (err) {
      console.warn("Failed to save Gemini API key:", err);
    }
  }

  global.BriefState = {
    SAMPLE_PRESETS,
    getState,
    setState,
    resetState,
    saveState,
    getGeminiKey,
    setGeminiKey
  };
})(window);
