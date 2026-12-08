(function () {
  const {
    SAMPLE_PRESETS,
    getState,
    setState,
    resetState,
    getGeminiKey,
    setGeminiKey
  } = window.BriefState;
  const { analyzeRequest } = window.BriefParser;

  const els = {
    rawInput: document.getElementById("rawRequestInput"),
    analyzeBtn: document.getElementById("analyzeBtn"),
    resetBtn: document.getElementById("resetBtn"),
    sampleSelect: document.getElementById("sampleSelect"),
    parserModeBadge: document.getElementById("parserModeBadge"),
    verbatimCard: document.getElementById("verbatimCard"),
    verbatimQuoteText: document.getElementById("verbatimQuoteText"),
    emptyState: document.getElementById("emptyState"),
    briefOutput: document.getElementById("briefOutput"),
    readinessPill: document.getElementById("readinessPill"),
    confirmedList: document.getElementById("confirmedList"),
    unclearList: document.getElementById("unclearList"),
    missingList: document.getElementById("missingList"),
    draftFields: document.getElementById("draftFields"),
    deliverablesList: document.getElementById("deliverablesList"),
    questionsList: document.getElementById("questionsList"),
    copyFullBriefBtn: document.getElementById("copyFullBriefBtn"),
    copyQuestionsBtn: document.getElementById("copyQuestionsBtn"),
    tabBtns: document.querySelectorAll(".tab-btn"),
    briefTab: document.getElementById("briefTab"),
    costTab: document.getElementById("costTab"),
    calendarTab: document.getElementById("calendarTab"),
    apiSettingsBtn: document.getElementById("apiSettingsBtn"),
    apiModal: document.getElementById("apiModal"),
    closeModalBtn: document.getElementById("closeModalBtn"),
    geminiKeyInput: document.getElementById("geminiKeyInput"),
    saveKeyBtn: document.getElementById("saveKeyBtn"),
    clearKeyBtn: document.getElementById("clearKeyBtn"),
    toast: document.getElementById("toast")
  };

  const DRAFT_FIELD_LABELS = {
    projectType: "Project Type",
    scopePages: "Scope / Pages",
    coreFeatures: "Core Features",
    contentOwner: "Content Owner",
    targetDeadline: "Target Deadline",
    budget: "Budget",
    definitionOfDone: "Definition of Done"
  };

  let toastTimer = null;

  function showToast(message) {
    els.toast.textContent = message;
    els.toast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.classList.add("hidden");
    }, 2400);
  }

  function updateParserModeBadge() {
    const hasKey = Boolean(getGeminiKey());
    els.parserModeBadge.textContent = hasKey
      ? "Gemini 2.5 Flash (with Offline Fallback)"
      : "Offline Deterministic Parser";
  }

  function switchTab(tabName) {
    setState({ activeTab: tabName });
    els.tabBtns.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === tabName);
    });
    els.briefTab.classList.toggle("hidden", tabName !== "brief");
    els.costTab.classList.toggle("hidden", tabName !== "cost");
    els.calendarTab.classList.toggle("hidden", tabName !== "calendar");
  }

  function render() {
    const state = getState();
    els.rawInput.value = state.rawText || "";
    updateParserModeBadge();

    if (!state.analyzed) {
      els.verbatimCard.classList.add("hidden");
      els.emptyState.classList.remove("hidden");
      els.briefOutput.classList.add("hidden");
      return;
    }

    els.verbatimCard.classList.remove("hidden");
    els.verbatimQuoteText.textContent = state.rawText;
    els.emptyState.classList.add("hidden");
    els.briefOutput.classList.remove("hidden");

    // Readiness Pill
    els.readinessPill.textContent = state.readinessLabel;
    els.readinessPill.className = "readiness-pill";
    if (state.readinessScore >= 80) {
      els.readinessPill.classList.add("risk-low");
    } else if (state.readinessScore >= 40) {
      els.readinessPill.classList.add("risk-medium");
    } else {
      els.readinessPill.classList.add("risk-high");
    }

    // Section A: Confirmed Requirements
    els.confirmedList.innerHTML = "";
    if (state.confirmed.length === 0) {
      const li = document.createElement("li");
      li.className = "item-card";
      li.innerHTML =
        '<div class="item-title">No explicit requirements confirmed</div><div class="item-note">Everything in this request requires clarification.</div>';
      els.confirmedList.appendChild(li);
    } else {
      state.confirmed.forEach((item) => {
        const li = document.createElement("li");
        li.className = "item-card";

        const title = document.createElement("div");
        title.className = "item-title";
        title.textContent = `${item.label}: ${item.value}`;

        const quote = document.createElement("div");
        quote.className = "item-quote";
        quote.textContent = `Quote: "${item.quote}"`;

        li.appendChild(title);
        li.appendChild(quote);
        els.confirmedList.appendChild(li);
      });
    }

    // Section B: Unclear Wording & Vague Terms
    els.unclearList.innerHTML = "";
    if (state.unclear.length === 0) {
      const li = document.createElement("li");
      li.className = "item-card";
      li.innerHTML = '<div class="item-title">No vague buzzwords flagged</div>';
      els.unclearList.appendChild(li);
    } else {
      state.unclear.forEach((item) => {
        const li = document.createElement("li");
        li.className = "item-card";

        const quote = document.createElement("div");
        quote.className = "item-quote";
        quote.textContent = `Quote: "${item.quote}"`;

        const note = document.createElement("div");
        note.className = "item-note";
        note.textContent = item.note;

        li.appendChild(quote);
        li.appendChild(note);
        els.unclearList.appendChild(li);
      });
    }

    // Section C: Missing Decisions
    els.missingList.innerHTML = "";
    if (state.missing.length === 0) {
      const li = document.createElement("li");
      li.className = "item-card";
      li.innerHTML = '<div class="item-title">All core pillars accounted for</div>';
      els.missingList.appendChild(li);
    } else {
      state.missing.forEach((item) => {
        const li = document.createElement("li");
        li.className = "item-card";

        const row = document.createElement("div");
        row.className = "missing-row";

        const title = document.createElement("div");
        title.className = "item-title";
        title.textContent = item.item;

        const badge = document.createElement("span");
        badge.className = "badge badge-missing";
        badge.textContent = "To be confirmed";

        row.appendChild(title);
        row.appendChild(badge);

        const note = document.createElement("div");
        note.className = "item-note";
        note.textContent = item.reason;

        li.appendChild(row);
        li.appendChild(note);
        els.missingList.appendChild(li);
      });
    }

    // Section D: Editable Draft Brief
    els.draftFields.innerHTML = "";
    Object.entries(DRAFT_FIELD_LABELS).forEach(([key, label]) => {
      const wrapper = document.createElement("div");
      wrapper.className = "draft-field";

      const lbl = document.createElement("span");
      lbl.className = "draft-field-label";
      lbl.textContent = label;

      const val = document.createElement("div");
      val.className = "draft-field-value";
      val.contentEditable = "true";
      val.dataset.fieldKey = key;
      val.textContent = state.draftFields[key] || "To be confirmed";

      val.addEventListener("input", () => {
        const updatedText = val.textContent.trim() || "To be confirmed";
        setState((prev) => ({
          ...prev,
          draftFields: {
            ...prev.draftFields,
            [key]: updatedText
          }
        }));
      });

      wrapper.appendChild(lbl);
      wrapper.appendChild(val);
      els.draftFields.appendChild(wrapper);
    });

    // Deliverables Checklist
    els.deliverablesList.innerHTML = "";
    state.deliverables.forEach((item, index) => {
      const li = document.createElement("li");
      li.className = `checklist-item${item.done ? " done" : ""}`;

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = Boolean(item.done);
      checkbox.addEventListener("change", () => {
        setState((prev) => {
          const next = prev.deliverables.map((d, i) =>
            i === index ? { ...d, done: checkbox.checked } : d
          );
          return { ...prev, deliverables: next };
        });
        li.classList.toggle("done", checkbox.checked);
      });

      const span = document.createElement("span");
      span.className = "checklist-text";
      span.contentEditable = "true";
      span.textContent = item.text;
      span.addEventListener("input", () => {
        const newText = span.textContent.trim();
        setState((prev) => {
          const next = prev.deliverables.map((d, i) =>
            i === index ? { ...d, text: newText } : d
          );
          return { ...prev, deliverables: next };
        });
      });

      li.appendChild(checkbox);
      li.appendChild(span);
      els.deliverablesList.appendChild(li);
    });

    // Section E: Prioritized Client Questions
    els.questionsList.innerHTML = "";
    state.questions.forEach((q) => {
      const li = document.createElement("li");
      li.textContent = q;
      els.questionsList.appendChild(li);
    });
  }

  async function handleAnalyze() {
    const rawText = els.rawInput.value.trim();
    if (!rawText) {
      showToast("Please paste a client request first.");
      return;
    }

    els.analyzeBtn.disabled = true;
    els.analyzeBtn.textContent = "Analyzing…";

    try {
      const result = await analyzeRequest(rawText);
      setState({
        rawText,
        analyzed: true,
        ...result
      });
      render();
      showToast("Brief analyzed.");
    } finally {
      els.analyzeBtn.disabled = false;
      els.analyzeBtn.textContent = "Analyze Request";
    }
  }

  function formatFullBriefMarkdown() {
    const state = getState();
    const lines = [
      `# Project Brief — BriefReady`,
      `**Readiness:** ${state.readinessLabel}`,
      "",
      `## Original Request (Verbatim)`,
      `> ${state.rawText}`,
      "",
      `## Draft Brief`,
      ...Object.entries(DRAFT_FIELD_LABELS).map(
        ([key, label]) => `- **${label}:** ${state.draftFields[key] || "To be confirmed"}`
      ),
      "",
      `## Deliverables Checklist`,
      ...state.deliverables.map((d) => `- [${d.done ? "x" : " "}] ${d.text}`),
      "",
      `## Prioritized Client Questions`,
      ...state.questions.map((q, i) => `${i + 1}. ${q}`)
    ];
    return lines.join("\n");
  }

  async function copyToClipboard(text, successMsg) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(successMsg);
    } catch (err) {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      showToast(successMsg);
    }
  }

  // Event Listeners
  els.analyzeBtn.addEventListener("click", handleAnalyze);

  els.rawInput.addEventListener("input", () => {
    setState({ rawText: els.rawInput.value });
  });

  els.sampleSelect.addEventListener("change", () => {
    const key = els.sampleSelect.value;
    if (!key || !SAMPLE_PRESETS[key]) return;
    els.rawInput.value = SAMPLE_PRESETS[key];
    setState({ rawText: SAMPLE_PRESETS[key] });
    handleAnalyze();
  });

  els.resetBtn.addEventListener("click", () => {
    resetState();
    els.sampleSelect.value = "";
    render();
    showToast("Started a new brief.");
  });

  els.copyFullBriefBtn.addEventListener("click", () => {
    copyToClipboard(formatFullBriefMarkdown(), "Full brief copied to clipboard!");
  });

  els.copyQuestionsBtn.addEventListener("click", () => {
    const state = getState();
    const text = state.questions.map((q, i) => `${i + 1}. ${q}`).join("\n");
    copyToClipboard(text, "Client questions copied to clipboard!");
  });

  els.tabBtns.forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  // API Settings Modal
  els.apiSettingsBtn.addEventListener("click", () => {
    els.geminiKeyInput.value = getGeminiKey();
    els.apiModal.classList.remove("hidden");
  });

  els.closeModalBtn.addEventListener("click", () => {
    els.apiModal.classList.add("hidden");
  });

  els.saveKeyBtn.addEventListener("click", () => {
    setGeminiKey(els.geminiKeyInput.value);
    updateParserModeBadge();
    els.apiModal.classList.add("hidden");
    showToast("API key saved locally.");
  });

  els.clearKeyBtn.addEventListener("click", () => {
    setGeminiKey("");
    els.geminiKeyInput.value = "";
    updateParserModeBadge();
    els.apiModal.classList.add("hidden");
    showToast("API key cleared. Using offline parser.");
  });

  // Initial render
  switchTab(getState().activeTab || "brief");
  render();
})();
