(function (global) {
  "use strict";

  var State = global.BriefState;
  var Cal = global.BriefCalendar;
  var Parser = global.BriefParser;
  var Urgency = global.BriefUrgency;
  var Est = global.BriefEstimator;

  var ICONS = {
    alert:
      '<svg class="icon icon-md" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>',
    alertSm:
      '<svg class="icon icon-xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>',
    flag:
      '<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" x2="4" y1="22" y2="15"/></svg>',
    copy:
      '<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>',
    x:
      '<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>',
    chevLeft:
      '<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>',
    chevRight:
      '<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>',
    chevDown:
      '<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
    plus:
      '<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="M12 5v14"/></svg>',
    trash:
      '<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/></svg>',
    pin:
      '<svg class="icon icon-xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/></svg>',
    calendar:
      '<svg class="icon icon-xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/></svg>',
    download:
      '<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>'
  };

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // Transient UI state
  var isAnalyzing = false;
  var selectedCalendarDate = Cal.getTodayIso();
  var toastTimer = null;

  var els = {
    brandHomeBtn: document.getElementById("brandHomeBtn"),
    topTabBar: document.getElementById("topTabBar"),
    topTabIndicator: document.getElementById("topTabIndicator"),
    calTabDot: document.getElementById("calTabDot"),
    newBriefBtn: document.getElementById("newBriefBtn"),
    particleCanvas: document.getElementById("particleCanvas"),
    briefView: document.getElementById("briefView"),
    costView: document.getElementById("costView"),
    calendarView: document.getElementById("calendarView"),
    rawInput: document.getElementById("rawRequestInput"),
    sampleSelect: document.getElementById("sampleSelect"),
    analyzeBtn: document.getElementById("analyzeBtn"),
    briefEmptyState: document.getElementById("briefEmptyState"),
    briefResultsGrid: document.getElementById("briefResultsGrid"),
    costContent: document.getElementById("costContent"),
    calendarMetaBadges: document.getElementById("calendarMetaBadges"),
    importDeliverablesBtn: document.getElementById("importDeliverablesBtn"),
    calendarContent: document.getElementById("calendarContent"),
    toast: document.getElementById("toast")
  };

  function showToast(message) {
    els.toast.textContent = message;
    els.toast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      els.toast.classList.add("hidden");
    }, 2400);
  }

  function copyToClipboard(text, successMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        function () {
          showToast(successMsg);
        },
        function () {
          fallbackCopy(text, successMsg);
        }
      );
    } else {
      fallbackCopy(text, successMsg);
    }
  }

  function fallbackCopy(text, successMsg) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
      showToast(successMsg);
    } catch (err) {
      showToast("Copy failed — please select and copy manually.");
    }
    document.body.removeChild(ta);
  }

  function getDetectedDeadline(state) {
    var iso =
      state.autoDetectedDeadlineIso ||
      Cal.parseConfirmedDeadline(state.draftFields.targetDeadline) ||
      null;
    if (!iso) return null;
    var phrase = state.autoDetectedDeadlinePhrase || null;
    return {
      iso: iso,
      isoDate: iso,
      phrase: phrase,
      rawPhrase: phrase
    };
  }

  function getEffectiveDeadline(state) {
    var deadlineEvent =
      state.calendarEvents.find(function (ev) {
        return ev.type === "deadline";
      }) || null;
    var iso = deadlineEvent ? deadlineEvent.date : null;
    var isPinned = Boolean(deadlineEvent);
    var phrase =
      (deadlineEvent && deadlineEvent.rawPhrase) ||
      null;
    return {
      event: deadlineEvent,
      iso: iso,
      isAutoPinned: isPinned,
      phrase: phrase
    };
  }

  /**
   * Builds inline color-coded highlights on the verbatim client message.
   * Green (#dcfce7) = confirmed quote, Amber (#fef3c7) = unclear quote.
   * Safe against HTML injection (escapes every slice).
   */
  function buildHighlightedMessageHtml(rawText, confirmed, unclear) {
    var text = String(rawText || "");
    if (!text) return "";

    var lower = text.toLowerCase();
    var ranges = [];

    function collectPhrase(phrase, kind) {
      if (!phrase) return;
      var needle = String(phrase).trim().toLowerCase();
      if (!needle) return;
      var idx = lower.indexOf(needle);
      while (idx !== -1) {
        ranges.push({
          start: idx,
          end: idx + needle.length,
          kind: kind,
          priority: kind === "unclear" ? 2 : 1
        });
        idx = lower.indexOf(needle, idx + needle.length);
      }
    }

    (confirmed || []).forEach(function (c) {
      collectPhrase(c.quote, "confirmed");
    });
    (unclear || []).forEach(function (u) {
      collectPhrase(u.quote, "unclear");
    });

    if (ranges.length === 0) return esc(text);

    // Sort by start position, then longest match first, then unclear priority
    ranges.sort(function (a, b) {
      if (a.start !== b.start) return a.start - b.start;
      var lenDiff = b.end - b.start - (a.end - a.start);
      if (lenDiff !== 0) return lenDiff;
      return b.priority - a.priority;
    });

    // Resolve overlaps cleanly
    var accepted = [];
    var cursor = 0;
    for (var i = 0; i < ranges.length; i += 1) {
      var r = ranges[i];
      if (r.start >= cursor) {
        accepted.push(r);
        cursor = r.end;
      }
    }

    var out = "";
    var pos = 0;
    for (var j = 0; j < accepted.length; j += 1) {
      var seg = accepted[j];
      if (seg.start > pos) {
        out += esc(text.slice(pos, seg.start));
      }
      var cls = seg.kind === "confirmed" ? "hl-confirmed" : "hl-unclear";
      var label = seg.kind === "confirmed" ? "Confirmed fact" : "Unclear / vague phrase";
      out +=
        '<mark class="' +
        cls +
        '" title="' +
        label +
        '">' +
        esc(text.slice(seg.start, seg.end)) +
        "</mark>";
      pos = seg.end;
    }
    if (pos < text.length) {
      out += esc(text.slice(pos));
    }
    return out;
  }

  function formatFullBriefMarkdown(state) {
    var lines = [
      "# Project Brief — BriefReady",
      "**Readiness:** " + state.readinessLabel,
      "",
      "## Original Request (Verbatim)",
      "> " + state.rawText,
      "",
      "## Draft Brief"
    ];
    Object.keys(State.DRAFT_FIELD_LABELS).forEach(function (key) {
      lines.push(
        "- **" +
          State.DRAFT_FIELD_LABELS[key] +
          ":** " +
          (state.draftFields[key] || "To be confirmed")
      );
    });
    lines.push("", "## Deliverables Checklist");
    state.deliverables.forEach(function (d) {
      lines.push("- [" + (d.done ? "x" : " ") + "] " + d.text);
    });
    lines.push("", "## Questions to Ask the Client");
    state.questions.forEach(function (q, i) {
      lines.push(i + 1 + ". " + q);
    });
    return lines.join("\n");
  }

  function buildCompletePackageMarkdown(state) {
    var quoteSection = Est.buildQuoteSummary(state);
    var dl = getEffectiveDeadline(state);
    var sorted = state.calendarEvents.slice().sort(function (a, b) {
      return a.date.localeCompare(b.date);
    });
    var scheduleLines = [
      "## Work Calendar & Timeline",
      "- **Client Deadline:** " +
        (dl.iso ? Cal.formatReadableDate(dl.iso) : "To be confirmed")
    ];
    sorted.forEach(function (ev) {
      if (ev.type === "deadline") return;
      var tag = ev.type === "checkin" ? " [Client Check-in]" : " [Deliverable]";
      var conflict = Cal.isDeadlineConflict(ev.date, dl.iso)
        ? " — DEADLINE CONFLICT"
        : "";
      scheduleLines.push(
        "- [" +
          (ev.done ? "x" : " ") +
          "] " +
          Cal.formatReadableDate(ev.date) +
          " — " +
          ev.title +
          tag +
          conflict
      );
    });
    return [
      formatFullBriefMarkdown(state),
      "",
      "---",
      "",
      quoteSection,
      "",
      "---",
      "",
      scheduleLines.join("\n")
    ].join("\n");
  }

  // ---------- TOP NAV ----------

  var hasPaintedTabIndicator = false;

  function updateTopTabIndicator(immediate) {
    if (!els.topTabBar || !els.topTabIndicator) return;
    var activeBtn = els.topTabBar.querySelector(".top-tab-btn.active");
    if (!activeBtn) return;
    var left = activeBtn.offsetLeft;
    var width = activeBtn.offsetWidth;
    if (immediate) {
      els.topTabIndicator.classList.add("no-anim");
    }
    els.topTabIndicator.style.width = width + "px";
    els.topTabIndicator.style.transform = "translateX(" + left + "px)";
    if (immediate) {
      // Force reflow so subsequent switches animate smoothly
      void els.topTabIndicator.offsetWidth;
      els.topTabIndicator.classList.remove("no-anim");
    }
  }

  function renderTopNav() {
    var state = State.getState();
    els.topTabBar.querySelectorAll("[data-tab]").forEach(function (btn) {
      var isActive = btn.getAttribute("data-tab") === state.activeTab;
      btn.classList.toggle("active", isActive);
    });

    var dl = getEffectiveDeadline(state);
    var conflictCount = dl.iso
      ? state.calendarEvents.filter(function (ev) {
          return ev.type !== "deadline" && ev.date > dl.iso;
        }).length
      : 0;
    var hasOverdueDeadline =
      (dl.iso && Cal.isDatePassed(dl.iso)) ||
      state.calendarEvents.some(function (ev) {
        return ev.type === "deadline" && Cal.isDatePassed(ev.date);
      });
    els.calTabDot.classList.toggle(
      "hidden",
      conflictCount === 0 && !hasOverdueDeadline
    );

    updateTopTabIndicator(!hasPaintedTabIndicator);
    hasPaintedTabIndicator = true;
  }

  // ---------- TAB 1: BRIEF REVIEW ----------

  function buildReviewCards(state) {
    var overrides = state.reviewOverrides || {};
    var cards = [];
    var detectedDl = getDetectedDeadline(state);
    var deadlineCardAttached = false;
    var deadlineLabelRe = /(?:deadline|timeline|launch\s+date|due\s+date|target\s+date)/i;

    (state.confirmed || []).forEach(function (item, idx) {
      var id = "conf_" + idx + "_" + item.label;
      var status = overrides[id] || "confirmed";
      var isDl = Boolean(
        detectedDl && !deadlineCardAttached && deadlineLabelRe.test(item.label || "")
      );
      if (isDl) deadlineCardAttached = true;
      cards.push({
        id: id,
        status: status,
        title: item.label + ": " + item.value,
        quote: item.quote,
        nextStep: "Keep this verbatim requirement locked in your kickoff summary.",
        isDeadlineCard: isDl
      });
    });

    (state.unclear || []).forEach(function (item, idx) {
      var id = "unc_" + idx + "_" + item.term;
      var status = overrides[id] || "unclear";
      var isDl = Boolean(
        detectedDl &&
          !deadlineCardAttached &&
          (deadlineLabelRe.test(item.note || "") ||
            /\b(?:friday|fri|tmrw|tmr|tomorrow|today|eod|tonight)\b/i.test(item.term || ""))
      );
      if (isDl) deadlineCardAttached = true;
      cards.push({
        id: id,
        status: status,
        title: 'Clarify "' + item.term + '"',
        quote: item.quote,
        nextStep: item.note,
        isDeadlineCard: isDl
      });
    });

    (state.missing || []).forEach(function (item, idx) {
      var id = "miss_" + idx + "_" + item.item;
      var status = overrides[id] || "missing";
      var isDl = Boolean(
        detectedDl && !deadlineCardAttached && deadlineLabelRe.test(item.item || "")
      );
      if (isDl) deadlineCardAttached = true;
      cards.push({
        id: id,
        status: status,
        title: item.item,
        quote: null,
        nextStep: item.reason + " Mark as To be confirmed until the client replies.",
        isDeadlineCard: isDl
      });
    });

    if (detectedDl && !deadlineCardAttached) {
      var fallbackId = "conf_detected_deadline";
      cards.unshift({
        id: fallbackId,
        status: overrides[fallbackId] || "confirmed",
        title: "Timeline / deadline: " + Cal.formatReadableDate(detectedDl.iso),
        quote: detectedDl.phrase || null,
        nextStep: "Confirm this target date before pinning it to your Work Calendar.",
        isDeadlineCard: true
      });
    }

    return cards;
  }

  function renderBriefView() {
    var state = State.getState();
    if (document.activeElement !== els.rawInput) {
      els.rawInput.value = state.rawText || "";
    }
    els.analyzeBtn.disabled = isAnalyzing;
    els.analyzeBtn.textContent = isAnalyzing ? "Reviewing…" : "Review request";

    if (!state.analyzed) {
      els.briefEmptyState.classList.remove("hidden");
      els.briefResultsGrid.classList.add("hidden");
      return;
    }

    els.briefEmptyState.classList.add("hidden");
    els.briefResultsGrid.classList.remove("hidden");

    var highlightedHtml = buildHighlightedMessageHtml(
      state.rawText,
      state.confirmed,
      state.unclear
    );

    var riskClass =
      state.readinessScore >= 80
        ? "risk-low"
        : state.readinessScore >= 40
          ? "risk-medium"
          : "risk-high";

    var reviewCards = buildReviewCards(state);
    var confirmedCount = reviewCards.filter(function (c) {
      return c.status === "confirmed";
    }).length;
    var unclearCount = reviewCards.filter(function (c) {
      return c.status === "unclear";
    }).length;
    var missingCount = reviewCards.filter(function (c) {
      return c.status === "missing";
    }).length;

    var detectedDl = getDetectedDeadline(state);
    var isDetectedPinned = Boolean(
      detectedDl &&
        state.calendarEvents.some(function (ev) {
          return ev.type === "deadline" && ev.date === detectedDl.iso;
        })
    );
    var detectedDlPassed = Boolean(detectedDl && Cal.isDatePassed(detectedDl.iso));

    var subcardsHtml = reviewCards
      .map(function (card) {
        var pinBarHtml = "";
        if (card.isDeadlineCard && detectedDl) {
          var formattedDate = Cal.formatReadableDate(detectedDl.iso);
          pinBarHtml =
            '<div class="subcard-pin-row">' +
            '<span class="subcard-pin-date">' +
            ICONS.calendar +
            "<span>" +
            esc(formattedDate) +
            "</span></span>" +
            (detectedDlPassed
              ? '<span class="subcard-overdue-tag">Deadline Passed</span>'
              : "") +
            '<div class="subcard-pin-actions">' +
            (isDetectedPinned
              ? '<span class="btn-pin-cal pinned" aria-label="Pinned to Calendar">&#10003; Pinned to Calendar</span>' +
                '<button type="button" class="btn-view-cal-link" data-view-in-cal="' +
                esc(detectedDl.iso) +
                '">View in Calendar &rarr;</button>'
              : '<button type="button" class="btn-pin-cal" data-pin-deadline="' +
                esc(detectedDl.iso) +
                '">+ Pin to Calendar</button>') +
            "</div>" +
            "</div>";
        }
        return (
          '<div class="subcard status-' +
          esc(card.status) +
          '">' +
          '<div class="subcard-top">' +
          '<div class="subcard-title">' +
          esc(card.title) +
          "</div>" +
          '<select class="status-select status-' +
          esc(card.status) +
          '" data-card-status="' +
          esc(card.id) +
          '" aria-label="Change status for ' +
          esc(card.title) +
          '">' +
          '<option value="confirmed"' +
          (card.status === "confirmed" ? " selected" : "") +
          ">Confirmed</option>" +
          '<option value="unclear"' +
          (card.status === "unclear" ? " selected" : "") +
          ">Unclear</option>" +
          '<option value="missing"' +
          (card.status === "missing" ? " selected" : "") +
          ">Missing</option>" +
          "</select>" +
          "</div>" +
          (card.quote
            ? '<div class="subcard-quote">Client said: <code>&ldquo;' +
              esc(card.quote) +
              "&rdquo;</code></div>"
            : '<div class="subcard-quote">Client said: <em>Not explicitly stated — To be confirmed</em></div>') +
          '<div class="subcard-next">' +
          esc(card.nextStep) +
          "</div>" +
          pinBarHtml +
          "</div>"
        );
      })
      .join("");

    var draftFieldsHtml = Object.keys(State.DRAFT_FIELD_LABELS)
      .map(function (key) {
        var label = State.DRAFT_FIELD_LABELS[key];
        var val = state.draftFields[key] || "To be confirmed";
        return (
          '<div class="draft-field">' +
          '<label class="draft-field-label" for="draft-' +
          esc(key) +
          '">' +
          esc(label) +
          "</label>" +
          '<input id="draft-' +
          esc(key) +
          '" type="text" class="draft-field-input" data-draft-key="' +
          esc(key) +
          '" value="' +
          esc(val) +
          '" />' +
          "</div>"
        );
      })
      .join("");

    var deliverablesHtml = state.deliverables
      .map(function (item) {
        return (
          '<li class="checklist-item">' +
          '<input type="checkbox" data-deliv-check="' +
          esc(item.id) +
          '"' +
          (item.done ? " checked" : "") +
          " />" +
          '<input type="text" class="checklist-input' +
          (item.done ? " done" : "") +
          '" data-deliv-text="' +
          esc(item.id) +
          '" value="' +
          esc(item.text) +
          '" />' +
          "</li>"
        );
      })
      .join("");

    var questionsHtml =
      state.questions.length === 0
        ? '<li class="privacy-note" style="padding:8px 0;">All follow-up questions removed.</li>'
        : state.questions
            .map(function (q, idx) {
              return (
                '<li class="question-row">' +
                '<div><span class="question-num">' +
                (idx + 1) +
                ".</span><span>" +
                esc(q) +
                "</span></div>" +
                '<button type="button" class="btn-text-danger" data-remove-q="' +
                idx +
                '">Remove</button>' +
                "</li>"
              );
            })
            .join("");

    els.briefResultsGrid.innerHTML =
      // Left Card: Original message with inline green/amber highlights
      '<article class="card sticky-card" aria-label="Original message">' +
      '<div class="card-header">' +
      '<h2 class="card-title">Original message</h2>' +
      "</div>" +
      '<div class="original-msg-body">' +
      highlightedHtml +
      "</div>" +
      '<div class="highlight-legend">' +
      '<span class="legend-dot-wrap"><span class="legend-swatch-sm green"></span>Green = confirmed,</span>' +
      '<span class="legend-dot-wrap"><span class="legend-swatch-sm amber"></span>amber = unclear</span>' +
      "</div>" +
      "</article>" +
      // Right Card: Confirmed / Unclear / Missing + Draft Fields + Checklist + Questions + Copy Buttons
      '<article class="card" aria-label="Structured review">' +
      '<div class="card-header">' +
      "<div>" +
      '<h2 class="card-title">Confirmed · Unclear · Missing</h2>' +
      '<p class="card-subtitle">' +
      confirmedCount +
      " confirmed · " +
      unclearCount +
      " unclear · " +
      missingCount +
      " missing</p>" +
      "</div>" +
      '<span class="readiness-pill ' +
      riskClass +
      '">' +
      esc(state.readinessLabel) +
      "</span>" +
      "</div>" +
      '<div class="card-pad">' +
      '<div class="review-subcards">' +
      subcardsHtml +
      "</div>" +
      // Editable Draft Brief fields (expandable so users can refine deadline/budget inline)
      '<div class="divider-block">' +
      "<details>" +
      '<summary class="draft-toggle-summary">' +
      "<span>Editable draft brief fields</span>" +
      '<span style="display:inline-flex;align-items:center;gap:4px;font-weight:500;text-transform:none;letter-spacing:0;">Edit inline ' +
      ICONS.chevDown +
      "</span>" +
      "</summary>" +
      '<div class="draft-grid">' +
      draftFieldsHtml +
      "</div>" +
      "</details>" +
      "</div>" +
      // Deliverables checklist
      '<div class="divider-block">' +
      '<h3 class="review-section-title"><span>Deliverables checklist</span><span>' +
      state.deliverables.length +
      " items</span></h3>" +
      '<ul class="checklist">' +
      deliverablesHtml +
      "</ul>" +
      "</div>" +
      // Questions to ask the client (with Remove links)
      '<div class="divider-block">' +
      '<h3 class="review-section-title"><span>Questions to ask the client</span><span>' +
      state.questions.length +
      " questions</span></h3>" +
      '<ul class="questions-list">' +
      questionsHtml +
      "</ul>" +
      "</div>" +
      // Bottom action buttons (ONLY Copy brief solid dark + Copy questions outlined)
      '<div class="right-card-actions">' +
      '<button type="button" id="copyBriefBtn" class="btn btn-primary">' +
      ICONS.copy +
      "<span>Copy brief</span></button>" +
      '<button type="button" id="copyQuestionsBtn" class="btn">' +
      ICONS.copy +
      "<span>Copy questions</span></button>" +
      "</div>" +
      "</div>" +
      "</article>";

    // Status dropdown overrides on sub-cards
    els.briefResultsGrid
      .querySelectorAll("[data-card-status]")
      .forEach(function (sel) {
        sel.addEventListener("change", function () {
          var cardId = sel.getAttribute("data-card-status");
          var nextStatus = sel.value;
          State.setState(function (prev) {
            var nextOverrides = Object.assign({}, prev.reviewOverrides || {});
            nextOverrides[cardId] = nextStatus;
            return Object.assign({}, prev, { reviewOverrides: nextOverrides });
          });
          renderBriefView();
        });
      });

    // One-click + Pin to Calendar button inside Timeline / deadline review card
    els.briefResultsGrid
      .querySelectorAll("[data-pin-deadline]")
      .forEach(function (btn) {
        btn.addEventListener("click", function () {
          var cur = State.getState();
          var targetIso = btn.getAttribute("data-pin-deadline");
          var dlInfo = getDetectedDeadline(cur);
          var isoToPin = targetIso || (dlInfo && dlInfo.iso);
          if (!isoToPin || !/^\d{4}-\d{2}-\d{2}$/.test(isoToPin)) return;
          var phrase = dlInfo ? dlInfo.phrase : undefined;

          State.setState(function (prev) {
            return Object.assign({}, prev, {
              calendarEvents: Cal.upsertAutoDeadlineEvent(prev.calendarEvents, {
                isoDate: isoToPin,
                rawPhrase: phrase
              }),
              calendarMonth: isoToPin.slice(0, 7)
            });
          });
          selectedCalendarDate = isoToPin;
          showToast("Pinned " + Cal.formatReadableDate(isoToPin) + " to Work Calendar.");
          renderTopNav();
          renderBriefView();
        });
      });

    // Subtle "View in Calendar →" link after pinning
    els.briefResultsGrid
      .querySelectorAll("[data-view-in-cal]")
      .forEach(function (btn) {
        btn.addEventListener("click", function () {
          var targetIso = btn.getAttribute("data-view-in-cal");
          if (targetIso && /^\d{4}-\d{2}-\d{2}$/.test(targetIso)) {
            selectedCalendarDate = targetIso;
            State.setState({ calendarMonth: targetIso.slice(0, 7) });
          }
          switchTab("calendar");
        });
      });

    // Editable draft fields (preserve caret without full re-render)
    els.briefResultsGrid
      .querySelectorAll("[data-draft-key]")
      .forEach(function (input) {
        var key = input.getAttribute("data-draft-key");
        input.addEventListener("input", function () {
          var val = input.value;
          State.setState(function (prev) {
            var nextDraft = Object.assign({}, prev.draftFields);
            nextDraft[key] = val;
            if (key === "targetDeadline") {
              var parsed = Cal.extractDeadlineFromText(val);
              return Object.assign({}, prev, {
                draftFields: nextDraft,
                autoDetectedDeadlineIso: parsed ? parsed.isoDate : null,
                autoDetectedDeadlinePhrase: parsed ? parsed.rawPhrase : null
              });
            }
            return Object.assign({}, prev, { draftFields: nextDraft });
          });
          if (key === "targetDeadline") renderTopNav();
        });
        input.addEventListener("blur", function () {
          if (!input.value.trim()) {
            input.value = "To be confirmed";
            input.dispatchEvent(new Event("input"));
          }
        });
      });

    // Deliverables checkboxes & text
    els.briefResultsGrid
      .querySelectorAll("[data-deliv-check]")
      .forEach(function (cb) {
        var id = cb.getAttribute("data-deliv-check");
        cb.addEventListener("change", function () {
          var done = cb.checked;
          State.setState(function (prev) {
            return Object.assign({}, prev, {
              deliverables: prev.deliverables.map(function (d) {
                return d.id === id ? Object.assign({}, d, { done: done }) : d;
              }),
              calendarEvents: prev.calendarEvents.map(function (ev) {
                return ev.deliverableId === id
                  ? Object.assign({}, ev, { done: done })
                  : ev;
              })
            });
          });
          var textInput = els.briefResultsGrid.querySelector(
            '[data-deliv-text="' + id + '"]'
          );
          if (textInput) textInput.classList.toggle("done", done);
        });
      });

    els.briefResultsGrid
      .querySelectorAll("[data-deliv-text]")
      .forEach(function (input) {
        var id = input.getAttribute("data-deliv-text");
        input.addEventListener("input", function () {
          var newText = input.value;
          State.setState(function (prev) {
            return Object.assign({}, prev, {
              deliverables: prev.deliverables.map(function (d) {
                return d.id === id
                  ? Object.assign({}, d, { text: newText })
                  : d;
              }),
              calendarEvents: prev.calendarEvents.map(function (ev) {
                return ev.deliverableId === id
                  ? Object.assign({}, ev, { title: newText })
                  : ev;
              })
            });
          });
        });
      });

    // Remove question links
    els.briefResultsGrid
      .querySelectorAll("[data-remove-q]")
      .forEach(function (btn) {
        btn.addEventListener("click", function () {
          var idx = Number(btn.getAttribute("data-remove-q"));
          State.setState(function (prev) {
            return Object.assign({}, prev, {
              questions: prev.questions.filter(function (_, i) {
                return i !== idx;
              })
            });
          });
          renderBriefView();
          showToast("Question removed.");
        });
      });

    // Bottom copy buttons
    document
      .getElementById("copyBriefBtn")
      .addEventListener("click", function () {
        copyToClipboard(
          formatFullBriefMarkdown(State.getState()),
          "Brief copied to clipboard!"
        );
      });

    document
      .getElementById("copyQuestionsBtn")
      .addEventListener("click", function () {
        var qs = State.getState().questions;
        if (qs.length === 0) {
          showToast("No questions to copy.");
          return;
        }
        var text = qs
          .map(function (q, i) {
            return i + 1 + ". " + q;
          })
          .join("\n");
        copyToClipboard(text, "Client questions copied to clipboard!");
      });
  }

  // ---------- TAB 2: COST ESTIMATE ----------

  function updateCostSummaryNumbers() {
    var state = State.getState();
    var totals = Est.calculateEstimateTotals(
      state.estimate,
      state.missing.length
    );
    var gapInfo = Est.analyzeBudgetGap(
      state.estimate.clientTargetBudget,
      totals.finalTotal,
      state.estimate.lineItems
    );

    var summaryRowsEl = document.getElementById("costSummaryRows");
    if (summaryRowsEl) {
      summaryRowsEl.innerHTML =
        '<div class="summary-row"><span>Total hours</span><strong>' +
        esc(totals.totalHours) +
        " hrs</strong></div>" +
        '<div class="summary-row"><span>Rate</span><strong>' +
        esc(Est.formatINR(totals.hourlyRate)) +
        " / hr</strong></div>" +
        '<div class="summary-row"><span>Subtotal</span><strong>' +
        esc(Est.formatINR(totals.baseSubtotal)) +
        "</strong></div>" +
        (totals.discountPercent > 0
          ? '<div class="summary-row green"><span>Bargain discount (' +
            esc(totals.discountPercent) +
            "%)</span><strong>-" +
            esc(Est.formatINR(totals.discountAmount)) +
            "</strong></div>"
          : "") +
        '<div class="summary-total-row">' +
        '<span class="summary-total-label">Total</span>' +
        '<span class="summary-total-val">' +
        esc(Est.formatINR(totals.finalTotal)) +
        "</span>" +
        "</div>";
    }

    var gapHost = document.getElementById("costGapHost");
    if (gapHost) {
      if (!gapInfo) {
        gapHost.innerHTML = "";
      } else {
        gapHost.innerHTML =
          '<div class="gap-note' +
          (gapInfo.status === "over" ? " over" : "") +
          '">' +
          "<strong>" +
          esc(
            gapInfo.status === "over"
              ? "Gap: " + Est.formatINR(gapInfo.gap) + " above target"
              : gapInfo.status === "exact"
                ? "Exact match"
                : Est.formatINR(Math.abs(gapInfo.gap)) + " under target"
          ) +
          "</strong> — " +
          esc(gapInfo.suggestion) +
          "</div>";
      }
    }
  }

  var budgetAdjustFeedback = null;

  function renderPackageQuoteBody(state) {
    var estimate = state.estimate || {};
    var bd = Est.getPackageBreakdown(estimate.selectedPackage, estimate.priceList);
    var titleEl = document.getElementById("pkgQuoteTitle");
    if (titleEl) {
      titleEl.textContent = bd.plan
        ? "Quote: " + bd.plan.name
        : "Quote: No plan selected";
    }

    var bodyEl = document.getElementById("pkgQuoteBody");
    if (!bodyEl) return;

    if (!bd.plan) {
      bodyEl.innerHTML =
        '<div class="est-empty" style="padding:28px 16px;">' +
        '<div style="font-size:0.9rem;font-weight:600;color:var(--ink);">No package selected</div>' +
        '<p class="privacy-note" style="margin-top:4px;">Choose Standard, Medium, or Premium above to view the itemized quote and payment split.</p>' +
        "</div>";
      return;
    }

    var rowsHtml = bd.items
      .map(function (it) {
        return (
          '<div class="quote-item-row">' +
          '<div style="min-width:0;">' +
          '<div class="quote-item-title">' +
          esc(it.title) +
          "</div>" +
          '<div class="quote-item-sub">' +
          esc(it.subtitle) +
          "</div>" +
          "</div>" +
          '<div class="quote-item-amt">' +
          esc(Est.formatINR(it.amount)) +
          "</div>" +
          "</div>"
        );
      })
      .join("");

    bodyEl.innerHTML =
      '<div class="quote-items">' +
      rowsHtml +
      "</div>" +
      '<div class="summary-total-row">' +
      '<span class="summary-total-label">Total</span>' +
      '<span class="summary-total-val">' +
      esc(Est.formatINR(bd.total)) +
      "</span>" +
      "</div>" +
      '<div class="payments-box">' +
      '<h4 class="payments-title">Suggested payments</h4>' +
      '<div class="payments-row"><span>40% to start</span><strong>' +
      esc(Est.formatINR(bd.payments.start)) +
      "</strong></div>" +
      '<div class="payments-row"><span>30% at design approval</span><strong>' +
      esc(Est.formatINR(bd.payments.approval)) +
      "</strong></div>" +
      '<div class="payments-row"><span>30% on delivery</span><strong>' +
      esc(Est.formatINR(bd.payments.delivery)) +
      "</strong></div>" +
      "</div>" +
      '<button type="button" id="copyPkgQuoteBtn" class="btn btn-primary btn-full">' +
      ICONS.copy +
      "<span>Copy quote</span></button>";

    var copyBtn = document.getElementById("copyPkgQuoteBtn");
    if (copyBtn) {
      copyBtn.addEventListener("click", function () {
        copyToClipboard(
          Est.buildPackageQuoteSummary(State.getState()),
          "Quote copied to clipboard!"
        );
      });
    }
  }

  function updatePackagePricesInPlace() {
    var state = State.getState();
    var estimate = state.estimate || {};
    var prices = Est.calculatePackagePrices(estimate.priceList);
    Est.PACKAGE_PLANS.forEach(function (plan) {
      var priceEl = document.getElementById("pkgPrice-" + plan.id);
      if (priceEl) {
        priceEl.textContent = Est.formatINR(prices[plan.id]);
      }
      var cardEl = els.costContent.querySelector(
        '[data-pkg-card="' + plan.id + '"]'
      );
      var btnEl = els.costContent.querySelector(
        '[data-pkg-select="' + plan.id + '"]'
      );
      var isSel = estimate.selectedPackage === plan.id;
      if (cardEl) cardEl.classList.toggle("selected", isSel);
      if (btnEl) {
        btnEl.classList.toggle("btn-primary", isSel);
        btnEl.setAttribute("aria-pressed", isSel ? "true" : "false");
        btnEl.textContent = isSel ? "Selected" : "Choose " + plan.name;
      }
    });
    renderPackageQuoteBody(state);
  }

  function renderBudgetFeedback() {
    var host = document.getElementById("budgetFeedbackHost");
    if (!host) return;
    if (!budgetAdjustFeedback) {
      host.innerHTML = "";
      return;
    }
    host.innerHTML =
      '<div class="budget-feedback' +
      (budgetAdjustFeedback.warn ? " warn" : "") +
      '">' +
      esc(budgetAdjustFeedback.text) +
      "</div>";
  }

  function renderCostView() {
    var state = State.getState();
    var estimate = state.estimate;
    var confirmed = state.confirmed;
    var costMode = estimate.costMode === "hourly" ? "hourly" : "packages";
    var pl = Est.normalizePriceList(estimate.priceList);
    var pkgPrices = Est.calculatePackagePrices(pl);
    var currentRateCard = estimate.rateCard || "freelancer";
    var hourlyRate =
      Number(estimate.hourlyRate) > 0 ? Number(estimate.hourlyRate) : 1000;
    var bargainMode = Boolean(estimate.bargainMode);
    var detectedBudget = Est.parseDetectedBudget(state.draftFields.budget);
    var confirmedDeliverableCount = confirmed.filter(function (c) {
      return c.label !== "Budget" && c.label !== "Target Deadline";
    }).length;

    // Top-left Mode Toggle (Packages | Hourly) with sliding pill
    var modeBarHtml =
      '<div class="cost-mode-bar">' +
      '<div class="mode-segmented" role="tablist" aria-label="Pricing mode">' +
      '<span id="costModeSlider" class="mode-segmented-slider" aria-hidden="true" style="transform:translateX(' +
      (costMode === "hourly" ? "100%" : "0%") +
      ');"></span>' +
      '<button type="button" role="tab" class="mode-segmented-btn' +
      (costMode === "packages" ? " active" : "") +
      '" data-cost-mode="packages" aria-selected="' +
      (costMode === "packages" ? "true" : "false") +
      '">Packages</button>' +
      '<button type="button" role="tab" class="mode-segmented-btn' +
      (costMode === "hourly" ? " active" : "") +
      '" data-cost-mode="hourly" aria-selected="' +
      (costMode === "hourly" ? "true" : "false") +
      '">Hourly</button>' +
      "</div>" +
      "</div>";

    // Full-width Client Budget Bar
    var budgetSubtext =
      detectedBudget !== null
        ? "Detected " +
          Est.formatINR(detectedBudget) +
          " from the client's message. Edit to compare."
        : "No clear budget amount in the message. Enter one to compare.";

    var budgetBarHtml =
      '<section class="card budget-bar-card" aria-label="Client budget">' +
      '<div class="budget-bar-row">' +
      "<div>" +
      '<h2 class="budget-bar-title">Client budget</h2>' +
      '<p class="budget-bar-sub">' +
      esc(budgetSubtext) +
      "</p>" +
      "</div>" +
      '<div class="budget-bar-controls">' +
      '<label class="num-box budget-input-box">' +
      '<span style="margin-right:6px;">₹</span>' +
      '<input id="clientBudgetBarInput" type="number" min="0" step="500" placeholder="Enter a budget" value="' +
      esc(estimate.clientTargetBudget) +
      '" aria-label="Client target budget in rupees" />' +
      "</label>" +
      '<button type="button" id="adjustPlanBtn" class="btn">Adjust plan to budget</button>' +
      "</div>" +
      "</div>" +
      '<div id="budgetFeedbackHost"></div>' +
      "</section>";

    // Packages Mode: 3-Column Package Cards
    var featureRows = [
      { key: "design", label: "Website design" },
      { key: "backend", label: "Backend" },
      { key: "domainHosting", label: "Domain and hosting" },
      { key: "maintenance", label: "Maintenance" }
    ];

    var pkgCardsHtml = Est.PACKAGE_PLANS.map(function (plan) {
      var isSel = estimate.selectedPackage === plan.id;
      var listHtml = featureRows
        .map(function (f) {
          var inc = Boolean(plan.includes[f.key]);
          return (
            '<li class="' +
            (inc ? "" : "excluded") +
            '">' +
            '<span class="pkg-mark ' +
            (inc ? "yes" : "no") +
            '" aria-hidden="true">' +
            (inc ? "✓" : "–") +
            "</span>" +
            "<span>" +
            esc(f.label) +
            "</span>" +
            "</li>"
          );
        })
        .join("");

      return (
        '<article class="card pkg-card' +
        (isSel ? " selected" : "") +
        '" data-pkg-card="' +
        esc(plan.id) +
        '" role="button" tabindex="0" aria-pressed="' +
        (isSel ? "true" : "false") +
        '" title="' +
        (isSel ? "Click to deselect " + esc(plan.name) : "Click to select " + esc(plan.name)) +
        '">' +
        "<div>" +
        '<h3 class="pkg-name">' +
        esc(plan.name) +
        "</h3>" +
        '<p class="pkg-sub">' +
        esc(plan.subtitle) +
        "</p>" +
        '<div id="pkgPrice-' +
        esc(plan.id) +
        '" class="pkg-price">' +
        esc(Est.formatINR(pkgPrices[plan.id])) +
        "</div>" +
        '<ul class="pkg-checklist">' +
        listHtml +
        "</ul>" +
        "</div>" +
        '<button type="button" class="btn btn-full' +
        (isSel ? " btn-primary" : "") +
        '" data-pkg-select="' +
        esc(plan.id) +
        '" aria-pressed="' +
        (isSel ? "true" : "false") +
        '">' +
        (isSel ? "Selected" : "Choose " + esc(plan.name)) +
        "</button>" +
        "</article>"
      );
    }).join("");

    // Packages Mode: Bottom 2-Column Split (Quote Summary + Editable Price List)
    var packagesPaneHtml =
      '<div id="packagesPane" class="' +
      (costMode === "packages" ? "" : "hidden") +
      '">' +
      '<div class="pkg-grid">' +
      pkgCardsHtml +
      "</div>" +
      '<div class="pkg-bottom-grid">' +
      // Left: Quote Summary
      '<section class="card" aria-label="Selected package quote">' +
      '<div class="card-header"><h2 id="pkgQuoteTitle" class="card-title">Quote</h2></div>' +
      '<div id="pkgQuoteBody" class="card-pad"></div>' +
      "</section>" +
      // Right: Editable Price List
      '<section class="card" aria-label="Editable price list">' +
      '<div class="card-header">' +
      "<div>" +
      '<h2 class="card-title">Price list</h2>' +
      '<p class="card-subtitle">Placeholder prices. Edit them to match your own rates.</p>' +
      "</div>" +
      "</div>" +
      '<div class="card-pad">' +
      '<div class="price-list-rows">' +
      '<div class="price-list-row">' +
      '<label for="pl-designBase" class="price-list-label">Design base price</label>' +
      '<div class="num-box price-list-input"><span style="margin-right:4px;">₹</span><input id="pl-designBase" type="number" min="0" step="500" data-price-key="designBase" value="' +
      esc(pl.designBase) +
      '" /></div>' +
      "</div>" +
      '<div class="price-list-row">' +
      '<label for="pl-perPage" class="price-list-label">Per page</label>' +
      '<div class="num-box price-list-input"><span style="margin-right:4px;">₹</span><input id="pl-perPage" type="number" min="0" step="250" data-price-key="perPage" value="' +
      esc(pl.perPage) +
      '" /></div>' +
      "</div>" +
      '<div class="price-list-row">' +
      '<label for="pl-backend" class="price-list-label">Backend</label>' +
      '<div class="num-box price-list-input"><span style="margin-right:4px;">₹</span><input id="pl-backend" type="number" min="0" step="500" data-price-key="backend" value="' +
      esc(pl.backend) +
      '" /></div>' +
      "</div>" +
      '<div class="price-list-row">' +
      '<label for="pl-domainHosting" class="price-list-label">Domain and hosting</label>' +
      '<div class="num-box price-list-input"><span style="margin-right:4px;">₹</span><input id="pl-domainHosting" type="number" min="0" step="500" data-price-key="domainHosting" value="' +
      esc(pl.domainHosting) +
      '" /></div>' +
      "</div>" +
      '<div class="price-list-row">' +
      '<label for="pl-maintenancePerMonth" class="price-list-label">Maintenance per month</label>' +
      '<div class="num-box price-list-input"><span style="margin-right:4px;">₹</span><input id="pl-maintenancePerMonth" type="number" min="0" step="100" data-price-key="maintenancePerMonth" value="' +
      esc(pl.maintenancePerMonth) +
      '" /></div>' +
      "</div>" +
      '<hr class="price-divider" />' +
      "<div>" +
      '<div class="price-list-row">' +
      '<label for="pl-pages" class="price-list-label">Pages</label>' +
      '<div class="num-box price-list-input"><input id="pl-pages" type="number" min="1" max="50" step="1" data-price-key="pages" value="' +
      esc(pl.pages) +
      '" /></div>' +
      "</div>" +
      (pl.pagesInferred
        ? '<p id="plPagesHint" class="price-hint">Page count not stated in the message. Using ' +
          esc(pl.pages) +
          ". Edit it.</p>"
        : "") +
      "</div>" +
      '<div class="price-list-row">' +
      '<label for="pl-maintenanceMonths" class="price-list-label">Maintenance months</label>' +
      '<div class="num-box price-list-input"><input id="pl-maintenanceMonths" type="number" min="0" max="60" step="1" data-price-key="maintenanceMonths" value="' +
      esc(pl.maintenanceMonths) +
      '" /></div>' +
      "</div>" +
      "</div>" +
      "</div>" +
      "</section>" +
      "</div>" +
      "</div>";

    // Hourly Mode (existing rate card sliding pill + deliverables hours table + summary + bargain mode)
    var activeRateIdx = Math.max(
      0,
      Est.RATE_CARDS.findIndex(function (rc) {
        return rc.id === currentRateCard;
      })
    );

    var ratePillsHtml =
      '<span id="rateCardSlider" class="segmented-slider" aria-hidden="true" style="transform:translateX(' +
      activeRateIdx * 100 +
      '%);"></span>' +
      Est.RATE_CARDS.map(function (rc) {
        var active = currentRateCard === rc.id;
        return (
          '<button type="button" class="segmented-btn' +
          (active ? " active" : "") +
          '" data-rate-card="' +
          esc(rc.id) +
          '" aria-pressed="' +
          (active ? "true" : "false") +
          '">' +
          esc(rc.label) +
          "</button>"
        );
      }).join("");

    var tierPillsHtml = Est.SERVICE_TIERS.map(function (t) {
      var sel = estimate.selectedTier === t.id;
      return (
        '<button type="button" class="tier-pill' +
        (sel ? " selected" : "") +
        '" data-tier="' +
        esc(t.id) +
        '" aria-pressed="' +
        (sel ? "true" : "false") +
        '" title="' +
        (sel ? "Click again to deselect preset" : "Apply " + esc(t.name) + " preset") +
        '">' +
        esc(t.name) +
        " · " +
        esc(Est.formatINR(t.price)) +
        "</button>"
      );
    }).join("");

    var tableHtml =
      estimate.lineItems.length === 0
        ? '<div class="est-empty">' +
          '<div style="font-size:0.9rem;font-weight:600;color:var(--ink);">No deliverables added yet</div>' +
          '<p class="privacy-note" style="margin-top:4px;">Choose a preset tier above or click <strong>+ Add item</strong> to itemize your estimate.</p>' +
          "</div>"
        : '<div class="est-table-head">' +
          '<span class="sr-only">Include</span>' +
          "<span>Deliverable</span>" +
          '<span style="text-align:right;">Hours</span>' +
          '<span style="text-align:right;">Amount</span>' +
          '<span class="sr-only">Delete</span>' +
          "</div>" +
          '<div class="est-rows">' +
          estimate.lineItems
            .map(function (item) {
              var hrsVal =
                typeof item.hours === "number" && item.hours > 0
                  ? item.hours
                  : item.amount > 0 && hourlyRate > 0
                    ? Math.round((item.amount / hourlyRate) * 10) / 10
                    : "";
              return (
                '<div class="est-row' +
                (item.included ? "" : " excluded") +
                '" data-est-row="' +
                esc(item.id) +
                '">' +
                '<input type="checkbox" data-est-check="' +
                esc(item.id) +
                '"' +
                (item.included ? " checked" : "") +
                ' aria-label="Include ' +
                esc(item.label) +
                '" />' +
                '<div class="est-label-wrap">' +
                '<input type="text" class="est-label-input' +
                (item.included ? "" : " excluded") +
                '" data-est-label="' +
                esc(item.id) +
                '" value="' +
                esc(item.label) +
                '" />' +
                (item.source === "brief"
                  ? '<span class="tag-brief">From Brief</span>'
                  : "") +
                "</div>" +
                '<div class="num-box">' +
                '<input type="number" min="0" step="0.5" placeholder="0" data-est-hours="' +
                esc(item.id) +
                '" value="' +
                esc(hrsVal) +
                '" aria-label="Hours for ' +
                esc(item.label) +
                '" />' +
                '<span style="margin-left:3px;">h</span>' +
                "</div>" +
                '<div class="num-box">' +
                '<span style="margin-right:3px;">₹</span>' +
                '<input type="number" min="0" step="500" placeholder="0" data-est-amount="' +
                esc(item.id) +
                '" value="' +
                (item.amount === 0 ? "" : esc(item.amount)) +
                '" aria-label="Amount for ' +
                esc(item.label) +
                '" />' +
                "</div>" +
                '<button type="button" class="btn-icon danger" data-est-del="' +
                esc(item.id) +
                '" aria-label="Delete ' +
                esc(item.label) +
                '">' +
                ICONS.trash +
                "</button>" +
                "</div>"
              );
            })
            .join("") +
          "</div>";

    var discountsHtml = Est.DISCOUNT_OPTIONS.map(function (pct) {
      return (
        '<button type="button" class="discount-btn' +
        (estimate.discountPercent === pct ? " active" : "") +
        '" data-discount="' +
        pct +
        '">' +
        pct +
        "%</button>"
      );
    }).join("");

    var hourlyPaneHtml =
      '<div id="hourlyPane" class="cost-grid' +
      (costMode === "hourly" ? "" : " hidden") +
      '">' +
      // Left 2fr Card: Deliverables + Rate Card Toggle
      '<section class="card" aria-label="Deliverables pricing">' +
      '<div class="card-header">' +
      '<h2 class="card-title">Deliverables</h2>' +
      '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">' +
      (confirmedDeliverableCount > 0
        ? '<button type="button" id="syncBriefBtn" class="btn btn-xs">Sync Brief Items</button>'
        : "") +
      '<button type="button" id="addEstItemBtn" class="btn btn-primary btn-xs">' +
      ICONS.plus +
      "<span>Add item</span></button>" +
      "</div>" +
      "</div>" +
      '<div class="rate-bar">' +
      '<div class="rate-bar-left">' +
      '<span class="rate-card-label">Rate card</span>' +
      '<div class="segmented-control" role="group" aria-label="Rate card preset">' +
      ratePillsHtml +
      "</div>" +
      "</div>" +
      '<label class="hourly-rate-wrap">' +
      "<span>₹</span>" +
      '<input id="hourlyRateInput" type="number" min="100" step="100" class="hourly-rate-input" value="' +
      esc(hourlyRate) +
      '" aria-label="Hourly rate in rupees" />' +
      "<span>/ hr</span>" +
      "</label>" +
      "</div>" +
      '<div class="card-pad">' +
      '<div class="tier-strip">' +
      '<span class="rate-card-label">Quick tiers:</span>' +
      '<div class="tier-pills">' +
      tierPillsHtml +
      "</div>" +
      "</div>" +
      tableHtml +
      "</div>" +
      "</section>" +
      // Right 1fr Column: Summary + Bargain mode
      '<aside class="stack-col sticky-card">' +
      '<section class="card" aria-label="Quote summary">' +
      '<div class="card-header"><h2 class="card-title">Summary</h2></div>' +
      '<div class="card-pad-sm">' +
      '<div id="costSummaryRows"></div>' +
      '<p class="privacy-note" style="margin-top:10px;margin-bottom:14px;">Valid only once TBC items are confirmed.</p>' +
      '<button type="button" id="copyQuoteBtn" class="btn btn-primary btn-full">' +
      ICONS.copy +
      "<span>Copy quote summary</span></button>" +
      "</div>" +
      "</section>" +
      '<section class="card" aria-label="Bargain mode">' +
      '<div class="card-header"><h2 class="card-title">Bargain mode</h2></div>' +
      '<div class="card-pad-sm">' +
      '<label class="bargain-toggle-label">' +
      '<input type="checkbox" id="bargainModeCb"' +
      (bargainMode ? " checked" : "") +
      " />" +
      "<span>Offer a discounted bundle or unlock a client discount to drop in from the wings.</span>" +
      "</label>" +
      '<div id="bargainControlsWrap" class="bargain-controls' +
      (bargainMode ? "" : " hidden") +
      '">' +
      "<div>" +
      '<span class="field-label">Discount</span>' +
      '<div class="discount-grid">' +
      discountsHtml +
      "</div>" +
      "</div>" +
      "<div>" +
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">' +
      '<label for="targetBudgetInput" class="field-label" style="margin:0;">Client target budget</label>' +
      (detectedBudget !== null
        ? '<button type="button" id="useBriefBudgetBtn" class="btn-link">Use brief (' +
          esc(Est.formatINR(detectedBudget)) +
          ")</button>"
        : "") +
      "</div>" +
      '<div class="num-box" style="padding:7px 10px;">' +
      '<span style="margin-right:6px;">₹</span>' +
      '<input id="targetBudgetInput" type="number" min="0" step="500" style="text-align:left;" placeholder="e.g. 12000" value="' +
      esc(estimate.clientTargetBudget) +
      '" />' +
      "</div>" +
      '<div id="costGapHost"></div>' +
      "</div>" +
      "</div>" +
      "</div>" +
      "</section>" +
      "</aside>" +
      "</div>";

    els.costContent.innerHTML =
      modeBarHtml + budgetBarHtml + packagesPaneHtml + hourlyPaneHtml;

    renderPackageQuoteBody(state);
    updateCostSummaryNumbers();
    renderBudgetFeedback();

    // Wire Mode Toggle (Packages | Hourly) with smooth in-place sliding pill
    els.costContent
      .querySelectorAll("[data-cost-mode]")
      .forEach(function (btn) {
        btn.addEventListener("click", function () {
          var nextMode = btn.getAttribute("data-cost-mode");
          if (nextMode !== "packages" && nextMode !== "hourly") return;
          budgetAdjustFeedback = null;
          renderBudgetFeedback();
          State.setState(function (prev) {
            return Object.assign({}, prev, {
              estimate: Object.assign({}, prev.estimate, {
                costMode: nextMode
              })
            });
          });
          var slider = document.getElementById("costModeSlider");
          if (slider) {
            slider.style.transform =
              "translateX(" + (nextMode === "hourly" ? "100%" : "0%") + ")";
          }
          els.costContent
            .querySelectorAll("[data-cost-mode]")
            .forEach(function (b) {
              var isAct = b.getAttribute("data-cost-mode") === nextMode;
              b.classList.toggle("active", isAct);
              b.setAttribute("aria-selected", isAct ? "true" : "false");
            });
          var pkgPane = document.getElementById("packagesPane");
          var hrPane = document.getElementById("hourlyPane");
          if (pkgPane) pkgPane.classList.toggle("hidden", nextMode !== "packages");
          if (hrPane) hrPane.classList.toggle("hidden", nextMode !== "hourly");
        });
      });

    // Wire Top Client Budget Bar input (synced with hourly targetBudgetInput)
    var budgetBarInput = document.getElementById("clientBudgetBarInput");
    if (budgetBarInput) {
      budgetBarInput.addEventListener("input", function () {
        var val = budgetBarInput.value;
        budgetAdjustFeedback = null;
        renderBudgetFeedback();
        State.setState(function (prev) {
          return Object.assign({}, prev, {
            estimate: Object.assign({}, prev.estimate, {
              clientTargetBudget: val
            })
          });
        });
        var hourlyInp = document.getElementById("targetBudgetInput");
        if (hourlyInp && hourlyInp !== document.activeElement) {
          hourlyInp.value = val;
        }
        updateCostSummaryNumbers();
      });
    }

    // Wire "Adjust plan to budget" button
    var adjustBtn = document.getElementById("adjustPlanBtn");
    if (adjustBtn) {
      adjustBtn.addEventListener("click", function () {
        var cur = State.getState();
        var raw = String(cur.estimate.clientTargetBudget || "").replace(
          /[^\d.]/g,
          ""
        );
        var target = Math.round(parseFloat(raw));
        if (!raw || !Number.isFinite(target) || target <= 0) {
          showToast("Enter a client budget amount first.");
          if (budgetBarInput) budgetBarInput.focus();
          return;
        }

        if (cur.estimate.costMode === "packages") {
          var prices = Est.calculatePackagePrices(cur.estimate.priceList);
          var chosen = "standard";
          if (target >= prices.premium) {
            chosen = "premium";
            budgetAdjustFeedback = {
              warn: false,
              text:
                "Selected Premium (" +
                Est.formatINR(prices.premium) +
                ") — fits within the " +
                Est.formatINR(target) +
                " budget with " +
                Est.formatINR(target - prices.premium) +
                " headroom."
            };
          } else if (target >= prices.medium) {
            chosen = "medium";
            budgetAdjustFeedback = {
              warn: false,
              text:
                "Selected Medium (" +
                Est.formatINR(prices.medium) +
                ") — best fit for a " +
                Est.formatINR(target) +
                " budget (" +
                Est.formatINR(target - prices.medium) +
                " headroom)."
            };
          } else if (target >= prices.standard) {
            chosen = "standard";
            budgetAdjustFeedback = {
              warn: false,
              text:
                "Selected Standard (" +
                Est.formatINR(prices.standard) +
                ") — fits within the " +
                Est.formatINR(target) +
                " budget."
            };
          } else {
            chosen = "standard";
            budgetAdjustFeedback = {
              warn: true,
              text:
                "Selected Standard (" +
                Est.formatINR(prices.standard) +
                ") — lowest package is still " +
                Est.formatINR(prices.standard - target) +
                " above " +
                Est.formatINR(target) +
                ". Consider reducing page count or adjusting the Price list."
            };
          }

          State.setState(function (prev) {
            return Object.assign({}, prev, {
              estimate: Object.assign({}, prev.estimate, {
                selectedPackage: chosen
              })
            });
          });
          updatePackagePricesInPlace();
          renderBudgetFeedback();
          showToast("Plan adjusted to " + chosen.charAt(0).toUpperCase() + chosen.slice(1) + ".");
        } else {
          // Hourly mode: pick closest preset tier if no priced items exist, or pick best rate card / discount
          var items = cur.estimate.lineItems || [];
          var hasPriced = items.some(function (i) {
            return i.included && i.amount > 0;
          });
          if (!hasPriced) {
            var tierToUse =
              target >= 25000
                ? "custom"
                : target >= 15000
                  ? "standard"
                  : "starter";
            var built = Est.buildLineItemsForTier(
              tierToUse,
              cur.confirmed,
              cur.estimate.hourlyRate
            );
            State.setState(function (prev) {
              return Object.assign({}, prev, {
                estimate: Object.assign({}, prev.estimate, {
                  selectedTier: tierToUse,
                  lineItems: built
                })
              });
            });
            var tierLabel =
              tierToUse.charAt(0).toUpperCase() + tierToUse.slice(1);
            budgetAdjustFeedback = {
              warn: target < 8000,
              text:
                target < 8000
                  ? "Loaded Starter (₹8,000) — " +
                    Est.formatINR(8000 - target) +
                    " above target. Uncheck secondary items or lower your hourly rate."
                  : "Loaded " +
                    tierLabel +
                    " deliverables to match the " +
                    Est.formatINR(target) +
                    " budget."
            };
            renderCostView();
            return;
          }

          var totals = Est.calculateEstimateTotals(cur.estimate, 0);
          if (totals.baseSubtotal <= target) {
            State.setState(function (prev) {
              return Object.assign({}, prev, {
                estimate: Object.assign({}, prev.estimate, {
                  discountPercent: 0
                })
              });
            });
            budgetAdjustFeedback = {
              warn: false,
              text:
                "Current hourly scope (" +
                Est.formatINR(totals.baseSubtotal) +
                ") already fits within " +
                Est.formatINR(target) +
                " — no discount needed."
            };
            renderCostView();
            return;
          }

          // Try smallest discount (5, 10, 15%) that fits
          var fitDiscount = null;
          [5, 10, 15].forEach(function (pct) {
            if (fitDiscount !== null) return;
            var discounted =
              totals.baseSubtotal - Math.round(totals.baseSubtotal * (pct / 100));
            if (discounted <= target) fitDiscount = pct;
          });

          if (fitDiscount !== null) {
            State.setState(function (prev) {
              return Object.assign({}, prev, {
                estimate: Object.assign({}, prev.estimate, {
                  bargainMode: true,
                  discountPercent: fitDiscount
                })
              });
            });
            budgetAdjustFeedback = {
              warn: false,
              text:
                "Applied " +
                fitDiscount +
                "% bargain discount to bring the estimate within " +
                Est.formatINR(target) +
                "."
            };
            renderCostView();
          } else {
            State.setState(function (prev) {
              return Object.assign({}, prev, {
                estimate: Object.assign({}, prev.estimate, {
                  bargainMode: true,
                  discountPercent: 15
                })
              });
            });
            var afterMax =
              totals.baseSubtotal - Math.round(totals.baseSubtotal * 0.15);
            budgetAdjustFeedback = {
              warn: true,
              text:
                "Even with a 15% discount (" +
                Est.formatINR(afterMax) +
                "), scope is " +
                Est.formatINR(afterMax - target) +
                " above " +
                Est.formatINR(target) +
                ". Consider switching rate card or unchecking 1–2 deliverables."
            };
            renderCostView();
          }
        }
      });
    }

    // Wire 3 Package Cards — entire box AND button toggle selection / deselect on second click
    function togglePackagePlan(planId) {
      State.setState(function (prev) {
        var nextSel = prev.estimate.selectedPackage === planId ? null : planId;
        return Object.assign({}, prev, {
          estimate: Object.assign({}, prev.estimate, {
            selectedPackage: nextSel
          })
        });
      });
      updatePackagePricesInPlace();
      els.costContent.querySelectorAll("[data-pkg-card]").forEach(function (cardEl) {
        var pid = cardEl.getAttribute("data-pkg-card");
        var isSel = State.getState().estimate.selectedPackage === pid;
        cardEl.setAttribute("aria-pressed", isSel ? "true" : "false");
        var pObj = Est.PACKAGE_PLANS.find(function (p) {
          return p.id === pid;
        });
        if (pObj) {
          cardEl.title = isSel
            ? "Click to deselect " + pObj.name
            : "Click to select " + pObj.name;
        }
      });
    }

    els.costContent
      .querySelectorAll("[data-pkg-card]")
      .forEach(function (cardEl) {
        var planId = cardEl.getAttribute("data-pkg-card");
        cardEl.addEventListener("click", function () {
          togglePackagePlan(planId);
        });
        cardEl.addEventListener("keydown", function (e) {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            togglePackagePlan(planId);
          }
        });
      });

    els.costContent
      .querySelectorAll("[data-pkg-select]")
      .forEach(function (btn) {
        btn.addEventListener("click", function (e) {
          e.stopPropagation();
          togglePackagePlan(btn.getAttribute("data-pkg-select"));
        });
      });

    // Wire Editable Price List inputs (live in-place updates without losing focus)
    els.costContent
      .querySelectorAll("[data-price-key]")
      .forEach(function (inp) {
        var key = inp.getAttribute("data-price-key");
        inp.addEventListener("input", function () {
          var rawNum = Number(inp.value);
          var safeVal = Number.isFinite(rawNum) && rawNum >= 0 ? Math.round(rawNum) : 0;
          if (key === "pages") safeVal = Math.max(1, Math.min(50, safeVal || 1));
          if (key === "maintenanceMonths") safeVal = Math.max(0, Math.min(60, safeVal));

          State.setState(function (prev) {
            var nextPl = Object.assign(
              {},
              Est.normalizePriceList(prev.estimate.priceList)
            );
            nextPl[key] = safeVal;
            if (key === "pages") {
              nextPl.pagesInferred = false;
            }
            return Object.assign({}, prev, {
              estimate: Object.assign({}, prev.estimate, {
                priceList: nextPl
              })
            });
          });

          if (key === "pages") {
            var hintEl = document.getElementById("plPagesHint");
            if (hintEl) hintEl.remove();
          }
          updatePackagePricesInPlace();
        });
      });

    // Wire Rate card segmented pills with smooth in-place sliding pill transition
    els.costContent
      .querySelectorAll("[data-rate-card]")
      .forEach(function (btn, idx) {
        btn.addEventListener("click", function () {
          var id = btn.getAttribute("data-rate-card");
          var card = Est.RATE_CARDS.find(function (rc) {
            return rc.id === id;
          });
          if (!card) return;
          State.setState(function (prev) {
            return Object.assign({}, prev, {
              estimate: Object.assign({}, prev.estimate, {
                rateCard: card.id,
                hourlyRate: card.rate,
                lineItems: prev.estimate.lineItems.map(function (it) {
                  if (typeof it.hours === "number" && it.hours > 0) {
                    return Object.assign({}, it, {
                      amount: Math.round(it.hours * card.rate)
                    });
                  }
                  return it;
                })
              })
            });
          });

          // Slide the indicator pill smoothly without destroying the DOM
          var slider = document.getElementById("rateCardSlider");
          if (slider) {
            slider.style.transform = "translateX(" + idx * 100 + "%)";
          }
          els.costContent
            .querySelectorAll("[data-rate-card]")
            .forEach(function (b) {
              var isAct = b.getAttribute("data-rate-card") === card.id;
              b.classList.toggle("active", isAct);
              b.setAttribute("aria-pressed", isAct ? "true" : "false");
            });

          var rateInp = document.getElementById("hourlyRateInput");
          if (rateInp) rateInp.value = String(card.rate);

          var updatedItems = State.getState().estimate.lineItems;
          updatedItems.forEach(function (it) {
            var amtInput = els.costContent.querySelector(
              '[data-est-amount="' + it.id + '"]'
            );
            if (amtInput && typeof it.hours === "number" && it.hours > 0) {
              amtInput.value = String(it.amount);
            }
          });
          updateCostSummaryNumbers();
        });
      });

    // Wire hourly rate direct edit
    document
      .getElementById("hourlyRateInput")
      .addEventListener("input", function (e) {
        var val = Math.max(0, Number(e.target.value) || 0);
        State.setState(function (prev) {
          return Object.assign({}, prev, {
            estimate: Object.assign({}, prev.estimate, {
              hourlyRate: val,
              lineItems: prev.estimate.lineItems.map(function (it) {
                if (typeof it.hours === "number" && it.hours > 0 && val > 0) {
                  return Object.assign({}, it, {
                    amount: Math.round(it.hours * val)
                  });
                }
                return it;
              })
            })
          });
        });
        // Update displayed row amounts without re-rendering focused hourly input
        var items = State.getState().estimate.lineItems;
        items.forEach(function (it) {
          var amtInput = els.costContent.querySelector(
            '[data-est-amount="' + it.id + '"]'
          );
          if (amtInput && typeof it.hours === "number" && it.hours > 0 && val > 0) {
            amtInput.value = String(it.amount);
          }
        });
        updateCostSummaryNumbers();
      });

    // Wire quick tier pills (toggleable / deselectable on second click)
    els.costContent.querySelectorAll("[data-tier]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var tierId = btn.getAttribute("data-tier");
        var cur = State.getState();

        if (cur.estimate.selectedTier === tierId) {
          // Deselect active preset and clear its tier-generated line items
          var keptItems = cur.estimate.lineItems.filter(function (it) {
            return it.source !== "tier";
          });
          State.setState(function (prev) {
            return Object.assign({}, prev, {
              estimate: Object.assign({}, prev.estimate, {
                selectedTier: null,
                lineItems: keptItems
              })
            });
          });
          renderCostView();
          return;
        }

        var items = Est.buildLineItemsForTier(
          tierId,
          cur.confirmed,
          cur.estimate.hourlyRate
        );
        State.setState(function (prev) {
          return Object.assign({}, prev, {
            estimate: Object.assign({}, prev.estimate, {
              selectedTier: tierId,
              lineItems: items
            })
          });
        });
        renderCostView();
      });
    });

    var syncBtn = document.getElementById("syncBriefBtn");
    if (syncBtn) {
      syncBtn.addEventListener("click", function () {
        var cur = State.getState();
        var briefItems = Est.extractConfirmedBriefLineItems(cur.confirmed);
        if (briefItems.length === 0) return;
        State.setState(function (prev) {
          var existing = {};
          prev.estimate.lineItems.forEach(function (i) {
            existing[i.label.trim().toLowerCase()] = true;
          });
          var fresh = briefItems.filter(function (b) {
            return !existing[b.label.trim().toLowerCase()];
          });
          if (fresh.length === 0) return prev;
          return Object.assign({}, prev, {
            estimate: Object.assign({}, prev.estimate, {
              lineItems: fresh.concat(prev.estimate.lineItems)
            })
          });
        });
        renderCostView();
        showToast("Synced confirmed brief deliverables.");
      });
    }

    document
      .getElementById("addEstItemBtn")
      .addEventListener("click", function () {
        var curRate = Number(State.getState().estimate.hourlyRate) || 1000;
        State.setState(function (prev) {
          return Object.assign({}, prev, {
            estimate: Object.assign({}, prev.estimate, {
              lineItems: prev.estimate.lineItems.concat([
                {
                  id: State.makeId("est"),
                  label: "New deliverable",
                  hours: 2,
                  amount: curRate * 2,
                  included: true,
                  source: "custom"
                }
              ])
            })
          });
        });
        renderCostView();
      });

    // Row checkboxes, labels, hours, amounts, deletes
    els.costContent
      .querySelectorAll("[data-est-check]")
      .forEach(function (cb) {
        var id = cb.getAttribute("data-est-check");
        cb.addEventListener("change", function () {
          var inc = cb.checked;
          State.setState(function (prev) {
            return Object.assign({}, prev, {
              estimate: Object.assign({}, prev.estimate, {
                lineItems: prev.estimate.lineItems.map(function (i) {
                  return i.id === id
                    ? Object.assign({}, i, { included: inc })
                    : i;
                })
              })
            });
          });
          var row = els.costContent.querySelector('[data-est-row="' + id + '"]');
          if (row) row.classList.toggle("excluded", !inc);
          var lbl = els.costContent.querySelector('[data-est-label="' + id + '"]');
          if (lbl) lbl.classList.toggle("excluded", !inc);
          updateCostSummaryNumbers();
        });
      });

    els.costContent
      .querySelectorAll("[data-est-label]")
      .forEach(function (input) {
        var id = input.getAttribute("data-est-label");
        input.addEventListener("input", function () {
          var val = input.value;
          State.setState(function (prev) {
            return Object.assign({}, prev, {
              estimate: Object.assign({}, prev.estimate, {
                lineItems: prev.estimate.lineItems.map(function (i) {
                  return i.id === id ? Object.assign({}, i, { label: val }) : i;
                })
              })
            });
          });
        });
      });

    els.costContent
      .querySelectorAll("[data-est-hours]")
      .forEach(function (input) {
        var id = input.getAttribute("data-est-hours");
        input.addEventListener("input", function () {
          var hrs = Math.max(0, Number(input.value) || 0);
          var rate = Number(State.getState().estimate.hourlyRate) || 1000;
          var nextAmt = Math.round(hrs * rate);
          State.setState(function (prev) {
            return Object.assign({}, prev, {
              estimate: Object.assign({}, prev.estimate, {
                lineItems: prev.estimate.lineItems.map(function (i) {
                  return i.id === id
                    ? Object.assign({}, i, { hours: hrs, amount: nextAmt })
                    : i;
                })
              })
            });
          });
          var amtInput = els.costContent.querySelector(
            '[data-est-amount="' + id + '"]'
          );
          if (amtInput) amtInput.value = nextAmt === 0 ? "" : String(nextAmt);
          updateCostSummaryNumbers();
        });
      });

    els.costContent
      .querySelectorAll("[data-est-amount]")
      .forEach(function (input) {
        var id = input.getAttribute("data-est-amount");
        input.addEventListener("input", function () {
          var amt = Math.max(0, Number(input.value) || 0);
          var rate = Number(State.getState().estimate.hourlyRate) || 1000;
          var nextHrs =
            rate > 0 ? Math.round((amt / rate) * 10) / 10 : 0;
          State.setState(function (prev) {
            return Object.assign({}, prev, {
              estimate: Object.assign({}, prev.estimate, {
                lineItems: prev.estimate.lineItems.map(function (i) {
                  return i.id === id
                    ? Object.assign({}, i, { amount: amt, hours: nextHrs })
                    : i;
                })
              })
            });
          });
          var hrsInput = els.costContent.querySelector(
            '[data-est-hours="' + id + '"]'
          );
          if (hrsInput) hrsInput.value = nextHrs === 0 ? "" : String(nextHrs);
          updateCostSummaryNumbers();
        });
      });

    els.costContent.querySelectorAll("[data-est-del]").forEach(function (btn) {
      var id = btn.getAttribute("data-est-del");
      btn.addEventListener("click", function () {
        State.setState(function (prev) {
          return Object.assign({}, prev, {
            estimate: Object.assign({}, prev.estimate, {
              lineItems: prev.estimate.lineItems.filter(function (i) {
                return i.id !== id;
              })
            })
          });
        });
        renderCostView();
      });
    });


    document
      .getElementById("bargainModeCb")
      .addEventListener("change", function (e) {
        var enabled = e.target.checked;
        State.setState(function (prev) {
          return Object.assign({}, prev, {
            estimate: Object.assign({}, prev.estimate, {
              bargainMode: enabled
            })
          });
        });
        var wrap = document.getElementById("bargainControlsWrap");
        if (wrap) wrap.classList.toggle("hidden", !enabled);
        updateCostSummaryNumbers();
      });

    els.costContent
      .querySelectorAll("[data-discount]")
      .forEach(function (btn) {
        btn.addEventListener("click", function () {
          var pct = Number(btn.getAttribute("data-discount"));
          State.setState(function (prev) {
            return Object.assign({}, prev, {
              estimate: Object.assign({}, prev.estimate, {
                bargainMode: true,
                discountPercent: pct
              })
            });
          });
          els.costContent
            .querySelectorAll("[data-discount]")
            .forEach(function (b) {
              b.classList.toggle(
                "active",
                Number(b.getAttribute("data-discount")) === pct
              );
            });
          updateCostSummaryNumbers();
        });
      });

    var useBriefBtn = document.getElementById("useBriefBudgetBtn");
    if (useBriefBtn && detectedBudget !== null) {
      useBriefBtn.addEventListener("click", function () {
        var inp = document.getElementById("targetBudgetInput");
        if (inp) inp.value = String(detectedBudget);
        State.setState(function (prev) {
          return Object.assign({}, prev, {
            estimate: Object.assign({}, prev.estimate, {
              clientTargetBudget: String(detectedBudget)
            })
          });
        });
        updateCostSummaryNumbers();
      });
    }

    var targetBudgetInput = document.getElementById("targetBudgetInput");
    if (targetBudgetInput) {
      targetBudgetInput.addEventListener("input", function () {
        var val = targetBudgetInput.value;
        State.setState(function (prev) {
          return Object.assign({}, prev, {
            estimate: Object.assign({}, prev.estimate, {
              clientTargetBudget: val
            })
          });
        });
        var topBudgetInp = document.getElementById("clientBudgetBarInput");
        if (topBudgetInp && topBudgetInp !== document.activeElement) {
          topBudgetInp.value = val;
        }
        updateCostSummaryNumbers();
      });
    }

    document
      .getElementById("copyQuoteBtn")
      .addEventListener("click", function () {
        copyToClipboard(
          Est.buildQuoteSummary(State.getState()),
          "Quote summary copied to clipboard!"
        );
      });
  }

  // ---------- TAB 3: FREELANCER WORK CALENDAR ----------

  function getEventTypeLabel(type) {
    if (type === "deadline") return "Deadline";
    if (type === "checkin") return "Client Check-in";
    return "Deliverable";
  }

  function renderCalendarView() {
    var state = State.getState();
    var dl = getEffectiveDeadline(state);
    var deadlineMonthKey = dl.iso ? dl.iso.slice(0, 7) : null;
    var cells = Cal.buildMonthGrid(state.calendarMonth, dl.iso);
    var unscheduled = Cal.getUnscheduledDeliverables(
      state.deliverables,
      state.calendarEvents
    );

    var eventsByDate = {};
    state.calendarEvents.forEach(function (ev) {
      if (!eventsByDate[ev.date]) eventsByDate[ev.date] = [];
      eventsByDate[ev.date].push(ev);
    });

    var conflictCount = dl.iso
      ? state.calendarEvents.filter(function (ev) {
          return ev.type !== "deadline" && ev.date > dl.iso;
        }).length
      : 0;

    var dlPassed = Boolean(dl.iso && Cal.isDatePassed(dl.iso));

    // Header meta badges
    els.calendarMetaBadges.innerHTML =
      (dl.iso
        ? '<span class="deadline-badge' +
          (dlPassed ? " overdue" : "") +
          '">' +
          (dlPassed ? ICONS.alertSm : ICONS.pin) +
          "<span>Client Deadline: " +
          esc(Cal.formatReadableDate(dl.iso)) +
          (dl.isAutoPinned ? " (Pinned)" : "") +
          (dlPassed ? " · Deadline Passed" : "") +
          "</span></span>"
        : '<span class="deadline-badge tbc">' +
          ICONS.calendar +
          "<span>Client Deadline: To be confirmed</span></span>") +
      (dl.iso && deadlineMonthKey && deadlineMonthKey !== state.calendarMonth
        ? '<button type="button" id="jumpDeadlineBtn" class="btn-link">Jump to deadline</button>'
        : "") +
      (conflictCount > 0
        ? '<span class="conflict-badge">' +
          ICONS.alertSm +
          "<span>" +
          conflictCount +
          " Deadline Conflict" +
          (conflictCount === 1 ? "" : "s") +
          "</span></span>"
        : "");

    var jumpBtn = document.getElementById("jumpDeadlineBtn");
    if (jumpBtn && deadlineMonthKey) {
      jumpBtn.addEventListener("click", function () {
        State.setState({ calendarMonth: deadlineMonthKey });
        selectedCalendarDate = dl.iso;
        renderCalendarView();
      });
    }

    var weekdaysHtml = Cal.WEEKDAY_LABELS.map(function (day) {
      return '<div class="cal-weekday">' + esc(day) + "</div>";
    }).join("");

    var daysHtml = cells
      .map(function (cell) {
        var dayEvents = eventsByDate[cell.isoDate] || [];
        var isSel = selectedCalendarDate === cell.isoDate;
        var hasDlEvent = dayEvents.some(function (e) {
          return e.type === "deadline";
        });
        var hasDl = cell.isDeadline || hasDlEvent;
        var isOverdueCell = hasDl && Cal.isDatePassed(cell.isoDate);

        var cls = "cal-day";
        if (!cell.inCurrentMonth) cls += " outside";
        if (cell.isToday) cls += " today";
        if (isSel) cls += " selected";
        if (hasDl) cls += " has-deadline";
        if (isOverdueCell) cls += " deadline-passed";

        var pillsHtml = dayEvents
          .map(function (ev) {
            var isOverdueEv =
              ev.type === "deadline" && Cal.isDatePassed(ev.date);
            var isConflict =
              ev.type !== "deadline" && Cal.isDeadlineConflict(ev.date, dl.iso);
            var pCls =
              "cal-pill " +
              (isOverdueEv
                ? "overdue"
                : isConflict
                  ? "conflict"
                  : ev.type || "milestone") +
              (ev.done ? " done" : "");
            var shortTitle = isOverdueEv
              ? "Deadline Passed"
              : ev.type === "deadline"
                ? "Deadline"
                : ev.title;
            return (
              '<div class="' +
              pCls +
              '" title="' +
              esc(
                ev.title +
                  (isOverdueEv
                    ? " (Deadline Passed)"
                    : isConflict
                      ? " (Deadline Conflict)"
                      : "")
              ) +
              '">' +
              '<span class="cal-pill-text">' +
              esc(shortTitle) +
              "</span>" +
              '<button type="button" class="cal-pill-del" data-cal-del="' +
              esc(ev.id) +
              '" aria-label="Remove ' +
              esc(ev.title) +
              '" title="Remove">&times;</button>' +
              "</div>"
            );
          })
          .join("");

        if (isOverdueCell && !hasDlEvent) {
          pillsHtml =
            '<div class="cal-pill overdue" title="Client Deadline Passed">' +
            '<span class="cal-pill-text">Deadline Passed</span>' +
            '<button type="button" class="cal-pill-del" data-cal-clear-dl="1" aria-label="Remove deadline" title="Remove deadline">&times;</button>' +
            "</div>" +
            pillsHtml;
        }

        return (
          '<div class="' +
          cls +
          '" data-cal-day="' +
          esc(cell.isoDate) +
          '" role="button" tabindex="0" aria-label="Select ' +
          esc(Cal.formatReadableDate(cell.isoDate)) +
          (isOverdueCell ? " (Deadline Passed)" : "") +
          '">' +
          '<span class="cal-day-num">' +
          cell.dayNumber +
          "</span>" +
          pillsHtml +
          "</div>"
        );
      })
      .join("");

    var unscheduledChipsHtml =
      unscheduled.length > 0
        ? '<div><span class="field-label">Quick fill from brief</span><div class="unscheduled-chips">' +
          unscheduled
            .map(function (d) {
              return (
                '<button type="button" class="unscheduled-chip" data-fill-deliv="' +
                esc(d.id) +
                '" title="' +
                esc(d.text) +
                '">+ ' +
                esc(d.text) +
                "</button>"
              );
            })
            .join("") +
          "</div></div>"
        : "";

    var sortedTimeline = state.calendarEvents.slice().sort(function (a, b) {
      return a.date.localeCompare(b.date);
    });

    var timelineHtml =
      sortedTimeline.length === 0
        ? '<p class="privacy-note" style="padding:12px 0;text-align:center;">No milestones scheduled yet. Click a date and add one above, or import deliverables from your brief.</p>'
        : '<ul class="timeline-list">' +
          sortedTimeline
            .map(function (ev) {
              var isOverdue =
                ev.type === "deadline" && Cal.isDatePassed(ev.date);
              var isConflict =
                ev.type !== "deadline" &&
                Cal.isDeadlineConflict(ev.date, dl.iso);
              return (
                '<li class="timeline-item' +
                (isOverdue ? " overdue" : isConflict ? " conflict" : "") +
                '">' +
                '<div class="timeline-item-left">' +
                '<input type="checkbox" data-tl-check="' +
                esc(ev.id) +
                '"' +
                (ev.done ? " checked" : "") +
                ' aria-label="Mark ' +
                esc(ev.title) +
                ' complete" />' +
                '<div style="min-width:0;">' +
                '<div class="timeline-title' +
                (ev.done ? " done" : "") +
                '">' +
                esc(ev.title) +
                "</div>" +
                '<div class="timeline-meta">' +
                '<span class="timeline-date">' +
                esc(Cal.formatReadableDate(ev.date)) +
                "</span>" +
                '<span class="type-tag ' +
                esc(ev.type) +
                '">' +
                esc(getEventTypeLabel(ev.type)) +
                "</span>" +
                (isOverdue
                  ? '<span class="type-tag overdue">DEADLINE PASSED</span>'
                  : "") +
                (isConflict
                  ? '<span class="type-tag conflict">Deadline Conflict</span>'
                  : "") +
                "</div>" +
                "</div>" +
                "</div>" +
                '<button type="button" class="btn-icon danger" data-tl-del="' +
                esc(ev.id) +
                '" aria-label="Delete ' +
                esc(ev.title) +
                '">' +
                ICONS.trash +
                "</button>" +
                "</li>"
              );
            })
            .join("") +
          "</ul>";

    els.calendarContent.innerHTML =
      '<div class="cal-layout">' +
      // Left Card: Monthly Calendar Grid
      '<section class="card" aria-label="Monthly calendar">' +
      '<div class="cal-month-bar">' +
      '<h2 class="cal-month-title">' +
      esc(Cal.formatMonthTitle(state.calendarMonth)) +
      "</h2>" +
      '<div class="cal-nav-group">' +
      '<button type="button" id="calPrevBtn" class="cal-nav-btn" aria-label="Previous month">' +
      ICONS.chevLeft +
      "</button>" +
      '<button type="button" id="calTodayBtn" class="btn btn-xs">Today</button>' +
      '<button type="button" id="calNextBtn" class="cal-nav-btn" aria-label="Next month">' +
      ICONS.chevRight +
      "</button>" +
      "</div>" +
      "</div>" +
      '<div class="cal-grid-wrap">' +
      '<div class="cal-grid-inner">' +
      '<div class="cal-weekdays">' +
      weekdaysHtml +
      "</div>" +
      '<div class="cal-days">' +
      daysHtml +
      "</div>" +
      "</div>" +
      "</div>" +
      '<div id="calSelectedDayDrawer" class="cal-day-drawer" aria-live="polite"></div>' +
      "</section>" +
      // Right Column: Add Milestone or Check-in + Scheduled Timeline
      '<aside class="stack-col sticky-card">' +
      '<section class="card" aria-label="Add milestone or check-in">' +
      '<div class="card-header"><h2 class="card-title">Add Milestone or Check-in</h2></div>' +
      '<div class="card-pad-sm">' +
      (function () {
        var det = getDetectedDeadline(state);
        var detAlreadyPinned = Boolean(
          det &&
            state.calendarEvents.some(function (ev) {
              return ev.type === "deadline" && ev.date === det.iso;
            })
        );
        if (!det || detAlreadyPinned) return "";
        var detPassed = Cal.isDatePassed(det.iso);
        return (
          '<button type="button" id="quickFillDeadlinePill" class="cal-detect-pill' +
          (detPassed ? " overdue" : "") +
          '" data-fill-iso="' +
          esc(det.iso) +
          '">' +
          ICONS.calendar +
          "<span>Detected deadline: <strong>" +
          esc(Cal.formatReadableDate(det.iso)) +
          "</strong>" +
          (detPassed ? ' <em class="cal-detect-overdue">Deadline Passed</em>' : "") +
          " &mdash; Click to fill</span>" +
          "</button>"
        );
      })() +
      '<form id="addMilestoneForm" class="cal-form-stack">' +
      '<input type="hidden" id="milestoneDelivId" value="" />' +
      "<div>" +
      '<label for="milestoneTitleInput" class="field-label">Title</label>' +
      '<input id="milestoneTitleInput" type="text" class="text-input" style="width:100%;" placeholder="e.g. Homepage wireframe review" required />' +
      "</div>" +
      '<div class="cal-form-row">' +
      "<div>" +
      '<label for="milestoneDateInput" class="field-label">Date</label>' +
      '<input id="milestoneDateInput" type="date" class="text-input" style="width:100%;" value="' +
      esc(selectedCalendarDate) +
      '" required />' +
      "</div>" +
      "<div>" +
      '<label for="milestoneTypeSelect" class="field-label">Type</label>' +
      '<select id="milestoneTypeSelect" class="select-input" style="width:100%;">' +
      '<option value="milestone">Deliverable</option>' +
      '<option value="checkin">Client Check-in</option>' +
      '<option value="deadline">Deadline</option>' +
      "</select>" +
      "</div>" +
      "</div>" +
      unscheduledChipsHtml +
      '<button type="submit" class="btn btn-primary btn-full">' +
      ICONS.plus +
      "<span>Add</span></button>" +
      "</form>" +
      "</div>" +
      "</section>" +
      '<section class="card" aria-label="Scheduled timeline">' +
      '<div class="card-header">' +
      '<h2 class="card-title">Scheduled Timeline</h2>' +
      '<span class="card-subtitle" style="margin:0;">' +
      sortedTimeline.length +
      " item" +
      (sortedTimeline.length === 1 ? "" : "s") +
      "</span>" +
      "</div>" +
      '<div class="card-pad-sm">' +
      timelineHtml +
      '<div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--border);">' +
      '<button type="button" id="copyFullPackageBtn" class="btn btn-sm btn-full">' +
      ICONS.copy +
      "<span>Copy Brief, Quote &amp; Schedule</span></button>" +
      "</div>" +
      "</div>" +
      "</section>" +
      "</aside>" +
      "</div>";

    // Wire month nav
    document
      .getElementById("calPrevBtn")
      .addEventListener("click", function () {
        State.setState(function (prev) {
          return Object.assign({}, prev, {
            calendarMonth: Cal.shiftMonthKey(prev.calendarMonth, -1)
          });
        });
        renderCalendarView();
      });

    document
      .getElementById("calTodayBtn")
      .addEventListener("click", function () {
        selectedCalendarDate = Cal.getTodayIso();
        State.setState({ calendarMonth: State.getCurrentMonthKey() });
        renderCalendarView();
      });

    document
      .getElementById("calNextBtn")
      .addEventListener("click", function () {
        State.setState(function (prev) {
          return Object.assign({}, prev, {
            calendarMonth: Cal.shiftMonthKey(prev.calendarMonth, 1)
          });
        });
        renderCalendarView();
      });

    // Click calendar day cell to select & update date picker
    els.calendarContent
      .querySelectorAll("[data-cal-day]")
      .forEach(function (cellEl) {
        var iso = cellEl.getAttribute("data-cal-day");
        function pickDay() {
          selectedCalendarDate = iso;
          var dateInput = document.getElementById("milestoneDateInput");
          if (dateInput) dateInput.value = iso;
          els.calendarContent
            .querySelectorAll("[data-cal-day]")
            .forEach(function (el) {
              el.classList.toggle(
                "selected",
                el.getAttribute("data-cal-day") === iso
              );
            });
          renderSelectedDayDrawer();
        }
        cellEl.addEventListener("click", pickDay);
        cellEl.addEventListener("keydown", function (e) {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            pickDay();
          }
        });
      });

    function deleteCalendarEvent(evId) {
      State.setState(function (prev) {
        var nextEvents = prev.calendarEvents.filter(function (ev) {
          return ev.id !== evId;
        });
        return Object.assign({}, prev, {
          calendarEvents: nextEvents
        });
      });
      showToast("Removed from calendar.");
      renderTopNav();
      renderCalendarView();
    }

    function clearImplicitDeadline() {
      State.setState(function (prev) {
        return Object.assign({}, prev, {
          calendarEvents: prev.calendarEvents.filter(function (ev) {
            return ev.type !== "deadline";
          }),
          draftFields: Object.assign({}, prev.draftFields, {
            targetDeadline: "To be confirmed"
          }),
          autoDetectedDeadlineIso: null,
          autoDetectedDeadlinePhrase: null
        });
      });
      showToast("Deadline removed.");
      renderTopNav();
      renderCalendarView();
    }

    function renderSelectedDayDrawer() {
      var drawer = document.getElementById("calSelectedDayDrawer");
      if (!drawer) return;
      var cur = State.getState();
      var curDl = getEffectiveDeadline(cur);
      var dayIso = selectedCalendarDate || Cal.getTodayIso();
      var dayItems = cur.calendarEvents.filter(function (ev) {
        return ev.date === dayIso;
      });
      var hasImplicitDl =
        curDl.iso === dayIso &&
        !dayItems.some(function (ev) {
          return ev.type === "deadline";
        });

      var count = dayItems.length + (hasImplicitDl ? 1 : 0);
      var listHtml = "";
      if (count === 0) {
        listHtml =
          '<p class="privacy-note">No items scheduled for this date. Use the form on the right to add a deliverable, check-in, or deadline.</p>';
      } else {
        var rows = dayItems
          .map(function (ev) {
            var isOverdue =
              ev.type === "deadline" && Cal.isDatePassed(ev.date);
            var isConflict =
              ev.type !== "deadline" &&
              Cal.isDeadlineConflict(ev.date, curDl.iso);
            return (
              '<li class="cal-day-drawer-item' +
              (isOverdue ? " overdue" : isConflict ? " conflict" : "") +
              '">' +
              '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;min-width:0;">' +
              '<strong style="font-weight:600;">' +
              esc(ev.title) +
              "</strong>" +
              '<span class="type-tag ' +
              esc(ev.type) +
              '">' +
              esc(getEventTypeLabel(ev.type)) +
              "</span>" +
              (isOverdue
                ? '<span class="type-tag overdue">DEADLINE PASSED</span>'
                : "") +
              (isConflict
                ? '<span class="type-tag conflict">Deadline Conflict</span>'
                : "") +
              "</div>" +
              '<button type="button" class="cal-drawer-remove-btn" data-drawer-del="' +
              esc(ev.id) +
              '" aria-label="Remove ' +
              esc(ev.title) +
              '">' +
              ICONS.trash +
              "<span>Remove</span></button>" +
              "</li>"
            );
          })
          .join("");

        if (hasImplicitDl) {
          var impOverdue = Cal.isDatePassed(dayIso);
          rows =
            '<li class="cal-day-drawer-item' +
            (impOverdue ? " overdue" : "") +
            '">' +
            '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;min-width:0;">' +
            '<strong style="font-weight:600;">Client Deadline</strong>' +
            '<span class="type-tag deadline">Deadline</span>' +
            (impOverdue
              ? '<span class="type-tag overdue">DEADLINE PASSED</span>'
              : "") +
            "</div>" +
            '<button type="button" class="cal-drawer-remove-btn" data-cal-clear-dl="1" aria-label="Remove deadline">' +
            ICONS.trash +
            "<span>Remove</span></button>" +
            "</li>" +
            rows;
        }
        listHtml = '<ul class="cal-day-drawer-list">' + rows + "</ul>";
      }

      drawer.innerHTML =
        '<div class="cal-day-drawer-head">' +
        '<h3 class="cal-day-drawer-title">Selected date: ' +
        esc(Cal.formatReadableDate(dayIso)) +
        "</h3>" +
        '<span class="card-subtitle" style="margin:0;">' +
        count +
        " item" +
        (count === 1 ? "" : "s") +
        "</span>" +
        "</div>" +
        listHtml;

      drawer.querySelectorAll("[data-drawer-del]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          deleteCalendarEvent(btn.getAttribute("data-drawer-del"));
        });
      });
      drawer.querySelectorAll("[data-cal-clear-dl]").forEach(function (btn) {
        btn.addEventListener("click", clearImplicitDeadline);
      });
    }

    renderSelectedDayDrawer();

    // Direct one-click delete buttons inside calendar grid cell pills
    els.calendarContent.querySelectorAll("[data-cal-del]").forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        deleteCalendarEvent(btn.getAttribute("data-cal-del"));
      });
    });
    els.calendarContent
      .querySelectorAll("[data-cal-clear-dl]")
      .forEach(function (btn) {
        btn.addEventListener("click", function (e) {
          e.stopPropagation();
          clearImplicitDeadline();
        });
      });

    // Quick fill from unscheduled brief deliverables
    els.calendarContent
      .querySelectorAll("[data-fill-deliv]")
      .forEach(function (chip) {
        chip.addEventListener("click", function () {
          var delivId = chip.getAttribute("data-fill-deliv");
          var item = State.getState().deliverables.find(function (d) {
            return d.id === delivId;
          });
          if (!item) return;
          var titleInput = document.getElementById("milestoneTitleInput");
          var hiddenId = document.getElementById("milestoneDelivId");
          var typeSel = document.getElementById("milestoneTypeSelect");
          if (titleInput) {
            titleInput.value = item.text;
            titleInput.focus();
          }
          if (hiddenId) hiddenId.value = item.id;
          if (typeSel) typeSel.value = "milestone";
        });
      });

    // Quick-fill detected deadline suggestion pill
    var quickFillPill = document.getElementById("quickFillDeadlinePill");
    if (quickFillPill) {
      quickFillPill.addEventListener("click", function () {
        var fillIso = quickFillPill.getAttribute("data-fill-iso");
        var titleInput = document.getElementById("milestoneTitleInput");
        var dateInput = document.getElementById("milestoneDateInput");
        var typeSel = document.getElementById("milestoneTypeSelect");
        var hiddenId = document.getElementById("milestoneDelivId");
        if (titleInput && !titleInput.value.trim()) {
          titleInput.value = "Client Deadline";
        }
        if (dateInput && fillIso) {
          dateInput.value = fillIso;
        }
        if (typeSel) {
          typeSel.value = "deadline";
        }
        if (hiddenId) {
          hiddenId.value = "";
        }
        if (titleInput) {
          titleInput.focus();
        }
      });
    }

    // Add Milestone or Check-in form submit
    document
      .getElementById("addMilestoneForm")
      .addEventListener("submit", function (e) {
        e.preventDefault();
        var titleInput = document.getElementById("milestoneTitleInput");
        var dateInput = document.getElementById("milestoneDateInput");
        var typeSel = document.getElementById("milestoneTypeSelect");
        var hiddenId = document.getElementById("milestoneDelivId");

        var title = (titleInput.value || "").trim();
        var date = dateInput.value || selectedCalendarDate;
        var type = typeSel.value || "milestone";
        var deliverableId = hiddenId.value || null;
        if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return;

        State.setState(function (prev) {
          var nextEvents = prev.calendarEvents.concat([
            {
              id: State.makeId("cal"),
              type: type,
              deliverableId: type === "milestone" ? deliverableId : null,
              title: title,
              date: date,
              done: false
            }
          ]);
          return Object.assign({}, prev, {
            calendarEvents: nextEvents,
            calendarMonth: date.slice(0, 7)
          });
        });

        selectedCalendarDate = date;
        showToast("Added to " + Cal.formatReadableDate(date) + ".");
        renderTopNav();
        renderCalendarView();
      });

    // Timeline checkboxes
    els.calendarContent
      .querySelectorAll("[data-tl-check]")
      .forEach(function (cb) {
        var evId = cb.getAttribute("data-tl-check");
        cb.addEventListener("change", function () {
          var done = cb.checked;
          State.setState(function (prev) {
            var target = prev.calendarEvents.find(function (ev) {
              return ev.id === evId;
            });
            return Object.assign({}, prev, {
              calendarEvents: prev.calendarEvents.map(function (ev) {
                return ev.id === evId
                  ? Object.assign({}, ev, { done: done })
                  : ev;
              }),
              deliverables:
                target && target.deliverableId
                  ? prev.deliverables.map(function (d) {
                      return d.id === target.deliverableId
                        ? Object.assign({}, d, { done: done })
                        : d;
                    })
                  : prev.deliverables
            });
          });
          renderCalendarView();
        });
      });

    // Timeline deletes (upcoming & overdue deadlines + milestones)
    els.calendarContent
      .querySelectorAll("[data-tl-del]")
      .forEach(function (btn) {
        var evId = btn.getAttribute("data-tl-del");
        btn.addEventListener("click", function () {
          deleteCalendarEvent(evId);
        });
      });

    document
      .getElementById("copyFullPackageBtn")
      .addEventListener("click", function () {
        copyToClipboard(
          buildCompletePackageMarkdown(State.getState()),
          "Complete brief, quote & schedule copied!"
        );
      });
  }

  function importDeliverablesFromBrief() {
    var state = State.getState();
    if (!state.deliverables || state.deliverables.length === 0) {
      showToast("Review a client brief first to import deliverables.");
      return;
    }

    var unscheduled = Cal.getUnscheduledDeliverables(
      state.deliverables,
      state.calendarEvents
    );
    if (unscheduled.length === 0) {
      showToast("All brief deliverables are already on the calendar.");
      return;
    }

    var dl = getEffectiveDeadline(state);
    var baseParts = (selectedCalendarDate || Cal.getTodayIso())
      .split("-")
      .map(Number);
    var startDate = new Date(baseParts[0], baseParts[1] - 1, baseParts[2]);

    // If a client deadline exists, space deliverables cleanly leading up to it when possible
    if (dl.iso) {
      var dlParts = dl.iso.split("-").map(Number);
      var dlDate = new Date(dlParts[0], dlParts[1] - 1, dlParts[2]);
      var today = new Date();
      var todayMid = new Date(
        today.getFullYear(),
        today.getMonth(),
        today.getDate()
      );
      if (dlDate >= todayMid) {
        var spanDays = Math.max(
          0,
          Math.floor((dlDate - todayMid) / 86400000)
        );
        var step =
          unscheduled.length > 1
            ? Math.max(1, Math.floor(spanDays / unscheduled.length))
            : 0;
        var newEvents = unscheduled.map(function (d, idx) {
          var dayOffset =
            step === 0 ? spanDays : Math.min(spanDays, idx * step + 1);
          var dt = new Date(
            todayMid.getFullYear(),
            todayMid.getMonth(),
            todayMid.getDate() + dayOffset
          );
          if (dt > dlDate) dt = new Date(dlDate.getTime());
          return {
            id: State.makeId("cal"),
            type: "milestone",
            deliverableId: d.id,
            title: d.text,
            date: Cal.toIsoDate(dt.getFullYear(), dt.getMonth(), dt.getDate()),
            done: Boolean(d.done)
          };
        });
        State.setState(function (prev) {
          return Object.assign({}, prev, {
            calendarEvents: prev.calendarEvents.concat(newEvents),
            calendarMonth: dl.iso.slice(0, 7)
          });
        });
        showToast(
          "Imported " +
            newEvents.length +
            " deliverable" +
            (newEvents.length === 1 ? "" : "s") +
            " from brief."
        );
        renderTopNav();
        renderCalendarView();
        return;
      }
    }

    var spacedEvents = unscheduled.map(function (d, idx) {
      var dt = new Date(
        startDate.getFullYear(),
        startDate.getMonth(),
        startDate.getDate() + idx * 2
      );
      return {
        id: State.makeId("cal"),
        type: "milestone",
        deliverableId: d.id,
        title: d.text,
        date: Cal.toIsoDate(dt.getFullYear(), dt.getMonth(), dt.getDate()),
        done: Boolean(d.done)
      };
    });

    State.setState(function (prev) {
      return Object.assign({}, prev, {
        calendarEvents: prev.calendarEvents.concat(spacedEvents)
      });
    });

    showToast(
      "Imported " +
        spacedEvents.length +
        " deliverable" +
        (spacedEvents.length === 1 ? "" : "s") +
        " from brief."
    );
    renderTopNav();
    renderCalendarView();
  }

  // ---------- NAVIGATION & ANALYSIS ----------

  function switchTab(tabId) {
    State.setState({ activeTab: tabId });
    renderAll();
    global.scrollTo({ top: 0, behavior: "smooth" });
  }

  function renderAll() {
    var state = State.getState();
    renderTopNav();

    els.briefView.classList.toggle("hidden", state.activeTab !== "brief");
    els.costView.classList.toggle("hidden", state.activeTab !== "cost");
    els.calendarView.classList.toggle("hidden", state.activeTab !== "calendar");

    if (state.activeTab === "brief") {
      renderBriefView();
    } else if (state.activeTab === "cost") {
      renderCostView();
    } else if (state.activeTab === "calendar") {
      renderCalendarView();
    }
  }

  function runAnalysis(textToAnalyze) {
    var trimmed = (textToAnalyze || "").trim();
    if (!trimmed) {
      showToast("Please paste a client message first.");
      return;
    }

    isAnalyzing = true;
    els.analyzeBtn.disabled = true;
    els.analyzeBtn.textContent = "Reviewing…";

    Parser.analyzeRequest(trimmed)
      .then(function (result) {
        var detectedDeadline = result.detectedDeadline || null;
        var detectedBudget =
          typeof result.budgetNumber === "number" && result.budgetNumber > 0
            ? Math.round(result.budgetNumber)
            : Est.parseDetectedBudget(result.draftFields.budget);
        var detectedPages = Est.detectPageCount(trimmed);
        budgetAdjustFeedback = null;

        State.setState(function (prev) {
          var urgency = Urgency.evaluateUrgency(
            trimmed,
            result.missing,
            prev.urgency.manualFlag,
            prev.urgency.pulseKey
          );

          var nextLineItems = prev.estimate.selectedTier
            ? Est.buildLineItemsForTier(
                prev.estimate.selectedTier,
                result.confirmed,
                prev.estimate.hourlyRate
              )
            : Est.extractConfirmedBriefLineItems(result.confirmed);

          var sameRequest = prev.rawText.trim() === trimmed && prev.analyzed;
          var nextCalendarEvents = sameRequest ? prev.calendarEvents : [];
          var prevPl = Est.normalizePriceList(prev.estimate.priceList);
          var nextPl = sameRequest
            ? prevPl
            : Object.assign({}, prevPl, {
                pages: detectedPages.count,
                pagesInferred: detectedPages.inferred
              });

          return Object.assign({}, prev, {
            rawText: trimmed,
            analyzed: true,
            parserMode: result.parserMode,
            readinessScore: result.readinessScore,
            readinessLabel: result.readinessLabel,
            confirmed: result.confirmed,
            unclear: result.unclear,
            missing: result.missing,
            reviewOverrides: sameRequest ? prev.reviewOverrides || {} : {},
            draftFields: result.draftFields,
            deliverables: result.deliverables,
            questions: result.questions,
            urgency: urgency,
            estimate: Object.assign({}, prev.estimate, {
              priceList: nextPl,
              lineItems: nextLineItems,
              includeBuffer: false,
              clientTargetBudget:
                detectedBudget !== null
                  ? String(detectedBudget)
                  : sameRequest
                    ? prev.estimate.clientTargetBudget
                    : ""
            }),
            calendarEvents: nextCalendarEvents,
            autoDetectedDeadlineIso: detectedDeadline
              ? detectedDeadline.isoDate
              : null,
            autoDetectedDeadlinePhrase: detectedDeadline
              ? detectedDeadline.rawPhrase
              : null
          });
        });

        showToast("Brief reviewed.");
      })
      .finally(function () {
        isAnalyzing = false;
        renderAll();
      });
  }

  function loadSample(key) {
    if (!key || !State.SAMPLE_PRESETS[key]) return;
    var presetText = State.SAMPLE_PRESETS[key];
    els.sampleSelect.value = key;
    els.rawInput.value = presetText;
    State.setState({ rawText: presetText, activeTab: "brief" });
    runAnalysis(presetText);
  }

  // ---------- GLOBAL EVENT LISTENERS ----------

  els.brandHomeBtn.addEventListener("click", function () {
    switchTab("brief");
  });

  els.topTabBar.querySelectorAll("[data-tab]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      switchTab(btn.getAttribute("data-tab"));
    });
  });

  els.newBriefBtn.addEventListener("click", function () {
    State.resetState();
    budgetAdjustFeedback = null;
    selectedCalendarDate = Cal.getTodayIso();
    els.sampleSelect.value = "";
    els.rawInput.value = "";
    renderAll();
    els.rawInput.focus();
    showToast("Started a new brief.");
  });

  // Live urgency scan on paste/typing
  els.rawInput.addEventListener("input", function () {
    var text = els.rawInput.value;
    var liveScan = Urgency.scanUrgencyTriggers(text);

    State.setState(function (prev) {
      var prevSig =
        prev.urgency.rushMatches.join("|") +
        "::" +
        prev.urgency.dateMatches.join("|");
      var nextSig =
        liveScan.rushMatches.join("|") + "::" + liveScan.dateMatches.join("|");
      var triggersChanged = prevSig !== nextSig;
      var hasNewTrigger =
        triggersChanged &&
        (liveScan.rushMatches.length > 0 || liveScan.dateMatches.length > 0);

      return Object.assign({}, prev, {
        rawText: text,
        urgency: Object.assign({}, prev.urgency, {
          rushMatches: liveScan.rushMatches,
          dateMatches: liveScan.dateMatches,
          dismissed: hasNewTrigger ? false : prev.urgency.dismissed,
          pulseKey: hasNewTrigger
            ? prev.urgency.pulseKey + 1
            : prev.urgency.pulseKey
        })
      });
    });
  });

  // Enter key submits review; Shift + Enter inserts a new line
  els.rawInput.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      if (!isAnalyzing) {
        runAnalysis(els.rawInput.value);
      }
    }
  });

  els.analyzeBtn.addEventListener("click", function () {
    runAnalysis(els.rawInput.value);
  });

  els.sampleSelect.addEventListener("change", function () {
    var key = els.sampleSelect.value;
    if (key) loadSample(key);
  });

  document.querySelectorAll("[data-sample]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      loadSample(btn.getAttribute("data-sample"));
    });
  });

  els.importDeliverablesBtn.addEventListener(
    "click",
    importDeliverablesFromBrief
  );

  // Responsive Google Antigravity-style ink-black background particle field (strictly behind content)
  function initParticleField() {
    var canvas = els.particleCanvas;
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext("2d");
    if (!ctx) return;

    var PARTICLE_COUNT = 145;
    var ORBIT_RADIUS = 180;
    var LERP_FACTOR = 0.22;
    var IDLE_DISPERSE_MS = 1400;
    var reducedMotion =
      global.matchMedia &&
      global.matchMedia("(prefers-reduced-motion: reduce)").matches;

    var width = 0;
    var height = 0;
    var dpr = 1;
    var particles = [];

    var pointerX = -9999;
    var pointerY = -9999;
    var pointerActive = false;
    var lastMoveTime = 0;

    function createParticle(idx) {
      var angle = Math.random() * Math.PI * 2;
      var speed = 0.16 + Math.random() * 0.3;
      var homeX = Math.random() * (width || 1200);
      var homeY = Math.random() * (height || 800);
      return {
        x: homeX,
        y: homeY,
        homeX: homeX,
        homeY: homeY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 2 + Math.random() * 1.6,
        isDash: Math.random() > 0.3,
        alpha: 0.3 + Math.random() * 0.3, // 0.30 - 0.60
        rot: angle,
        orbitAngle: (idx / PARTICLE_COUNT) * Math.PI * 2 + Math.random() * 0.5,
        orbitDist: 22 + Math.random() * 82,
        orbitSpeed: (0.025 + Math.random() * 0.035) * (idx % 2 === 0 ? 1 : -1)
      };
    }

    function resize() {
      dpr = Math.min(global.devicePixelRatio || 1, 2);
      width = global.innerWidth || document.documentElement.clientWidth || 1200;
      height = global.innerHeight || document.documentElement.clientHeight || 800;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = width + "px";
      canvas.style.height = height + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (particles.length === 0) {
        for (var i = 0; i < PARTICLE_COUNT; i += 1) {
          particles.push(createParticle(i));
        }
      } else {
        for (var j = 0; j < particles.length; j += 1) {
          if (particles[j].homeX > width) particles[j].homeX = Math.random() * width;
          if (particles[j].homeY > height) particles[j].homeY = Math.random() * height;
        }
      }
      updateTopTabIndicator(true);
    }

    function drawParticle(p, alphaBoost) {
      var a = Math.min(0.6, p.alpha * alphaBoost);
      if (a <= 0.01) return;
      ctx.fillStyle = "rgba(28, 25, 23, " + a.toFixed(3) + ")";
      if (p.isDash) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        var len = p.size * 2.2;
        var thick = Math.max(1.3, p.size * 0.52);
        if (typeof ctx.roundRect === "function") {
          ctx.beginPath();
          ctx.roundRect(-len * 0.5, -thick * 0.5, len, thick, thick * 0.5);
          ctx.fill();
        } else {
          ctx.fillRect(-len * 0.5, -thick * 0.5, len, thick);
        }
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.56, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function frame(now) {
      ctx.clearRect(0, 0, width, height);

      var isMoving = pointerActive && now - lastMoveTime < IDLE_DISPERSE_MS;
      var pad = 14;

      for (var i = 0; i < particles.length; i += 1) {
        var p = particles[i];

        // Ambient grid drift on home position
        p.homeX += p.vx;
        p.homeY += p.vy;
        if (p.homeX < -pad) {
          p.homeX = width + pad;
          p.x = p.homeX;
        } else if (p.homeX > width + pad) {
          p.homeX = -pad;
          p.x = p.homeX;
        }
        if (p.homeY < -pad) {
          p.homeY = height + pad;
          p.y = p.homeY;
        } else if (p.homeY > height + pad) {
          p.homeY = -pad;
          p.y = p.homeY;
        }

        var prevX = p.x;
        var prevY = p.y;
        var alphaBoost = 1;

        var dx = p.homeX - pointerX;
        var dy = p.homeY - pointerY;
        var distSq = dx * dx + dy * dy;

        if (isMoving && distSq < ORBIT_RADIUS * ORBIT_RADIUS) {
          var dist = Math.sqrt(distSq);
          var pull = 1 - dist / ORBIT_RADIUS;
          p.orbitAngle += p.orbitSpeed * (1 + pull * 1.4);

          var ringR = p.orbitDist * (0.45 + 0.55 * (dist / ORBIT_RADIUS));
          var targetX = pointerX + Math.cos(p.orbitAngle) * ringR;
          var targetY = pointerY + Math.sin(p.orbitAngle) * ringR;

          // Immediate zero-lag responsive lerp (0.22)
          p.x += (targetX - p.x) * (LERP_FACTOR * (0.45 + 0.55 * pull));
          p.y += (targetY - p.y) * (LERP_FACTOR * (0.45 + 0.55 * pull));
          alphaBoost = 1 + pull * 0.35;
        } else {
          // Smoothly disperse back into ambient grid drift
          p.x += (p.homeX - p.x) * 0.08;
          p.y += (p.homeY - p.y) * 0.08;
        }

        var moveX = p.x - prevX;
        var moveY = p.y - prevY;
        if (moveX * moveX + moveY * moveY > 0.02) {
          p.rot = Math.atan2(moveY, moveX);
        }

        drawParticle(p, alphaBoost);
      }

      global.requestAnimationFrame(frame);
    }

    resize();
    global.addEventListener("resize", resize, { passive: true });

    if (reducedMotion) {
      for (var k = 0; k < particles.length; k += 1) {
        drawParticle(particles[k], 0.8);
      }
      return;
    }

    function onPointerMove(e) {
      pointerX = e.clientX;
      pointerY = e.clientY;
      pointerActive = true;
      lastMoveTime = global.performance ? global.performance.now() : Date.now();
    }

    document.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("mousemove", onPointerMove, { passive: true });

    document.addEventListener("mouseleave", function () {
      pointerActive = false;
    });

    global.requestAnimationFrame(frame);
  }

  // Initial render
  renderAll();
  global.requestAnimationFrame(function () {
    updateTopTabIndicator(true);
  });
  initParticleField();
})(window);
