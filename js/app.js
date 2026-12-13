(function (global) {
  "use strict";

  var State = global.BriefState;
  var Cal = global.BriefCalendar;
  var Parser = global.BriefParser;
  var Urgency = global.BriefUrgency;
  var Est = global.BriefEstimator;
  var Diff = global.BriefDiff;
  var Pdf = global.BriefPdf;
  var Voice = global.BriefVoice;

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
    recordVoiceBtn: document.getElementById("recordVoiceBtn"),
    uploadAudioBtn: document.getElementById("uploadAudioBtn"),
    audioUploadInput: document.getElementById("audioUploadInput"),
    voiceStatusBadge: document.getElementById("voiceStatusBadge"),
    voiceInlineError: document.getElementById("voiceInlineError"),
    analyzeBtn: document.getElementById("analyzeBtn"),
    briefEmptyState: document.getElementById("briefEmptyState"),
    threadDiffHost: document.getElementById("threadDiffHost"),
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

  function handleExportSowPdf() {
    if (!Pdf || typeof Pdf.exportSowPdf !== "function") {
      showToast("PDF exporter unavailable.");
      return;
    }
    try {
      var filename = Pdf.exportSowPdf(State.getState());
      showToast("Downloaded " + filename);
    } catch (err) {
      showToast(err && err.message ? err.message : "Could not generate SOW PDF.");
    }
  }

  function handleDownloadInvoicePdf() {
    if (!Pdf || typeof Pdf.exportInvoicePdf !== "function") {
      showToast("Invoice PDF exporter unavailable.");
      return;
    }
    try {
      var filename = Pdf.exportInvoicePdf(State.getState());
      showToast("Downloaded " + filename);
    } catch (err) {
      showToast(err && err.message ? err.message : "Could not generate Invoice PDF.");
    }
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

  function buildHighlightedThreadHtml(state) {
    var thread =
      Array.isArray(state.messageThread) && state.messageThread.length >= 2
        ? state.messageThread
        : null;
    if (!thread) {
      return buildHighlightedMessageHtml(
        state.rawText,
        state.confirmed,
        state.unclear
      );
    }
    return thread
      .map(function (msg, idx) {
        var label =
          idx === 0
            ? "Original Request · Starting Agreement"
            : "Client Follow-Up #" + idx;
        var timePart =
          Diff && msg.timestampIso
            ? " · " + Diff.formatMsgTimestamp(msg.timestampIso)
            : "";
        var msgConfirmed =
          msg.snapshot && Array.isArray(msg.snapshot.confirmed)
            ? msg.snapshot.confirmed.concat(state.confirmed || [])
            : state.confirmed;
        var msgUnclear =
          msg.snapshot && Array.isArray(msg.snapshot.unclear)
            ? msg.snapshot.unclear.concat(state.unclear || [])
            : state.unclear;
        return (
          '<span class="msg-thread-divider">' +
          esc(label + timePart) +
          "</span>" +
          buildHighlightedMessageHtml(msg.text, msgConfirmed, msgUnclear)
        );
      })
      .join("");
  }

  var isFollowUpOpen = false;
  var followUpDraftText = "";
  var isFollowUpSubmitting = false;
  var isFollowUpTranscribing = false;
  var followUpVoiceErrorMsg = "";
  var followUpVoiceBadgeText = "";
  var followUpRecordSeconds = 0;

  function renderThreadAndDiffPanel(state) {
    if (!els.threadDiffHost) return;
    if (!state.analyzed) {
      els.threadDiffHost.classList.add("hidden");
      els.threadDiffHost.innerHTML = "";
      return;
    }

    els.threadDiffHost.classList.remove("hidden");

    var thread =
      Array.isArray(state.messageThread) && state.messageThread.length > 0
        ? state.messageThread
        : [
            {
              id: "msg_baseline",
              index: 1,
              role: "baseline",
              text: state.rawText || "",
              timestampIso: null
            }
          ];
    var followUpCount = Math.max(0, thread.length - 1);
    var diffs = Array.isArray(state.scopeDiffs) ? state.scopeDiffs : [];
    var isRec = Boolean(followUpVoiceRecorder && followUpVoiceRecorder.isRecording());

    var threadItemsHtml = thread
      .map(function (msg, idx) {
        var isBase = idx === 0;
        var badgeLabel = isBase
          ? "Original Request"
          : "Client Follow-Up #" + idx;
        var timeText =
          Diff && msg.timestampIso ? Diff.formatMsgTimestamp(msg.timestampIso) : "";
        return (
          '<div class="thread-item' +
          (isBase ? "" : " is-followup") +
          '">' +
          '<div class="thread-item-head">' +
          '<div class="thread-item-meta">' +
          '<span class="thread-msg-badge' +
          (isBase ? " baseline" : "") +
          '">' +
          esc(badgeLabel) +
          "</span>" +
          (isBase
            ? '<span class="thread-starting-tag">Starting Agreement</span>'
            : "") +
          (timeText
            ? '<span class="thread-msg-time">' + esc(timeText) + "</span>"
            : "") +
          "</div>" +
          (!isBase
            ? '<button type="button" class="btn-text-danger" data-delete-thread-msg="' +
              esc(msg.id) +
              '">Delete</button>'
            : "") +
          "</div>" +
          '<div class="thread-msg-text">' +
          esc(msg.text) +
          "</div>" +
          "</div>"
        );
      })
      .join("");

    var recordBtnHtml = isFollowUpTranscribing
      ? "<span>Transcribing…</span>"
      : isRec
        ? '<span class="voice-rec-dot" aria-hidden="true"></span><span>Stop &amp; Transcribe</span><span class="voice-rec-timer">' +
          esc(Voice ? Voice.formatTimer(followUpRecordSeconds) : "00:00") +
          "</span>"
        : '<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></svg><span>Record Voice</span>';

    var uploadBtnHtml =
      '<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/></svg><span>Upload Audio</span>';

    var composerHtml = isFollowUpOpen
      ? '<div class="thread-composer" id="followUpComposer">' +
        '<div class="thread-composer-label">' +
        '<label for="followUpInput">Client Follow-Up #' +
        thread.length +
        "</label>" +
        '<span class="thread-composer-sub">Adds a new reply below without editing your Original Request</span>' +
        "</div>" +
        '<textarea id="followUpInput" class="intake-textarea thread-composer-textarea" rows="3" placeholder="Paste or record the client&rsquo;s follow-up reply (e.g., &ldquo;Also add 3 more pages, Stripe checkout, move deadline to Dec 18, budget ₹15,000&rdquo;)…">' +
        esc(followUpDraftText) +
        "</textarea>" +
        (followUpVoiceErrorMsg
          ? '<div id="followUpVoiceError" class="voice-inline-error" role="alert">' +
            esc(followUpVoiceErrorMsg) +
            "</div>"
          : '<div id="followUpVoiceError" class="voice-inline-error hidden" role="alert"></div>') +
        '<div class="intake-footer">' +
        '<div class="intake-voice-toolbar">' +
        '<button type="button" id="followUpRecordBtn" class="btn voice-btn' +
        (isRec ? " recording" : "") +
        '" aria-pressed="' +
        (isRec ? "true" : "false") +
        '"' +
        (isFollowUpTranscribing || isFollowUpSubmitting ? " disabled" : "") +
        ">" +
        recordBtnHtml +
        "</button>" +
        '<button type="button" id="followUpUploadBtn" class="btn voice-btn"' +
        (isRec || isFollowUpTranscribing || isFollowUpSubmitting ? " disabled" : "") +
        ">" +
        uploadBtnHtml +
        "</button>" +
        '<input type="file" id="followUpAudioInput" class="hidden" accept=".mp3,.wav,.m4a,.ogg,.webm,audio/mpeg,audio/wav,audio/mp4,audio/ogg,audio/webm" />' +
        (followUpVoiceBadgeText
          ? '<span id="followUpVoiceBadge" class="voice-status-badge">' +
            esc(followUpVoiceBadgeText) +
            "</span>"
          : '<span id="followUpVoiceBadge" class="voice-status-badge hidden"></span>') +
        "</div>" +
        '<div class="intake-controls">' +
        '<button type="button" id="cancelFollowUpBtn" class="btn btn-sm"' +
        (isFollowUpSubmitting ? " disabled" : "") +
        ">Cancel</button>" +
        '<button type="button" id="submitFollowUpBtn" class="btn btn-primary btn-sm"' +
        (isFollowUpSubmitting || isFollowUpTranscribing ? " disabled" : "") +
        ">" +
        (isFollowUpSubmitting ? "Adding…" : "Add & Re-Audit") +
        "</button>" +
        "</div>" +
        "</div>" +
        "</div>"
      : "";

    var threadCardHtml =
      '<section class="card" aria-label="Client message thread">' +
      '<div class="card-header">' +
      "<div>" +
      '<h2 class="card-title">Client Message Thread</h2>' +
      '<p class="card-subtitle">' +
      (followUpCount === 0
        ? "Starting agreement locked · Add client follow-ups to track scope changes."
        : "Original Request + " +
          followUpCount +
          (followUpCount === 1 ? " client follow-up" : " client follow-ups")) +
      "</p>" +
      "</div>" +
      '<div class="thread-header-actions">' +
      (followUpCount > 0
        ? '<button type="button" id="resetBaselineBtn" class="btn btn-sm" title="Revert to original request">Clear Follow-Ups</button>'
        : "") +
      '<button type="button" id="toggleFollowUpBtn" class="btn btn-sm ' +
      (isFollowUpOpen ? "" : "btn-primary") +
      '">' +
      (isFollowUpOpen ? "Close Reply Box" : "+ Append Follow-Up Message") +
      "</button>" +
      "</div>" +
      "</div>" +
      composerHtml +
      '<div class="thread-list">' +
      threadItemsHtml +
      "</div>" +
      "</section>";

    var diffCardHtml = "";
    if (thread.length >= 2) {
      var diffBodyHtml =
        diffs.length === 0
          ? '<p class="privacy-note" style="padding:4px 0;">No scope, page count, maintenance, timeline, or budget changes detected between Original Request and Latest Client Messages.</p>'
          : '<div class="diff-list">' +
            diffs
              .map(function (d) {
                var followUpNum = Math.max(
                  1,
                  (d.messageIndex || thread.length) - 1
                );
                return (
                  '<div class="diff-row type-' +
                  esc(d.tagType || "scope_update") +
                  '">' +
                  '<div class="diff-row-top">' +
                  '<span class="diff-tag ' +
                  esc(d.tagType || "scope_update") +
                  '">' +
                  esc(d.tagLabel) +
                  "</span>" +
                  '<span class="diff-area-label">' +
                  esc(d.area) +
                  "</span>" +
                  "</div>" +
                  '<div class="diff-summary">' +
                  esc(d.summary) +
                  "</div>" +
                  '<div class="diff-compare">' +
                  '<span>Original Request:</span> <span class="diff-compare-pill">' +
                  esc(d.baselineValue) +
                  "</span>" +
                  "<span>&rarr; Latest:</span> <span class=\"diff-compare-pill\">" +
                  esc(d.latestValue) +
                  "</span>" +
                  "</div>" +
                  (d.quote
                    ? '<div class="diff-quote">Client Follow-Up #' +
                      esc(followUpNum) +
                      ' quote: <code>&ldquo;' +
                      esc(d.quote) +
                      "&rdquo;</code></div>"
                    : "") +
                  "</div>"
                );
              })
              .join("") +
            "</div>";

      diffCardHtml =
        '<section class="card diff-log-card" aria-label="Scope-Creep Diff Log">' +
        '<div class="card-header diff-log-header">' +
        "<div>" +
        '<h2 class="card-title">Scope-Creep Diff Log</h2>' +
        '<p class="card-subtitle">Comparing Original Request vs. Latest Client Messages</p>' +
        "</div>" +
        '<span class="diff-count-badge">' +
        diffs.length +
        (diffs.length === 1 ? " change detected" : " changes detected") +
        "</span>" +
        "</div>" +
        '<div class="card-pad">' +
        diffBodyHtml +
        "</div>" +
        "</section>";
    }

    els.threadDiffHost.innerHTML =
      '<div class="thread-diff-stack">' +
      threadCardHtml +
      diffCardHtml +
      "</div>";

    // Wire thread & follow-up controls
    var toggleBtn = document.getElementById("toggleFollowUpBtn");
    if (toggleBtn) {
      toggleBtn.addEventListener("click", function () {
        isFollowUpOpen = !isFollowUpOpen;
        renderThreadAndDiffPanel(State.getState());
        if (isFollowUpOpen) {
          var composerEl = document.getElementById("followUpComposer");
          if (composerEl && typeof composerEl.scrollIntoView === "function") {
            composerEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
          }
          var fuInp = document.getElementById("followUpInput");
          if (fuInp) fuInp.focus();
        }
      });
    }

    var resetBaseBtn = document.getElementById("resetBaselineBtn");
    if (resetBaseBtn) {
      resetBaseBtn.addEventListener("click", resetThreadToBaseline);
    }

    els.threadDiffHost
      .querySelectorAll("[data-delete-thread-msg]")
      .forEach(function (btn) {
        btn.addEventListener("click", function () {
          deleteThreadFollowUp(btn.getAttribute("data-delete-thread-msg"));
        });
      });

    var fuInput = document.getElementById("followUpInput");
    if (fuInput) {
      fuInput.addEventListener("input", function () {
        followUpDraftText = fuInput.value;
      });
      fuInput.addEventListener("keydown", function (e) {
        if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
          e.preventDefault();
          if (!isFollowUpSubmitting) {
            appendFollowUpMessage(fuInput.value);
          }
        }
      });
    }

    var cancelFuBtn = document.getElementById("cancelFollowUpBtn");
    if (cancelFuBtn) {
      cancelFuBtn.addEventListener("click", function () {
        if (followUpVoiceRecorder && followUpVoiceRecorder.isRecording()) {
          followUpVoiceRecorder.cancel();
        }
        isFollowUpOpen = false;
        followUpDraftText = "";
        followUpVoiceErrorMsg = "";
        followUpVoiceBadgeText = "";
        renderThreadAndDiffPanel(State.getState());
      });
    }

    var submitFuBtn = document.getElementById("submitFollowUpBtn");
    if (submitFuBtn) {
      submitFuBtn.addEventListener("click", function () {
        var inp = document.getElementById("followUpInput");
        appendFollowUpMessage(inp ? inp.value : followUpDraftText);
      });
    }

    var fuRecBtn = document.getElementById("followUpRecordBtn");
    if (fuRecBtn && followUpVoiceRecorder) {
      fuRecBtn.addEventListener("click", function () {
        if (isFollowUpTranscribing || isFollowUpSubmitting) return;
        followUpVoiceErrorMsg = "";

        if (!followUpVoiceRecorder.isRecording()) {
          if (voiceRecorder && voiceRecorder.isRecording()) {
            voiceRecorder.cancel();
            resetVoiceButtons();
          }
          fuRecBtn.disabled = true;
          followUpVoiceRecorder
            .start()
            .then(function () {
              followUpRecordSeconds = 0;
              renderThreadAndDiffPanel(State.getState());
            })
            .catch(function (err) {
              followUpVoiceErrorMsg =
                (err && err.message) || "Could not start recording.";
              renderThreadAndDiffPanel(State.getState());
            });
        } else {
          isFollowUpTranscribing = true;
          renderThreadAndDiffPanel(State.getState());
          followUpVoiceRecorder
            .stop()
            .then(function (result) {
              applyFollowUpVoiceText(result);
            })
            .catch(function (err) {
              followUpVoiceErrorMsg =
                (err && err.message) || "Could not transcribe recording.";
            })
            .finally(function () {
              isFollowUpTranscribing = false;
              renderThreadAndDiffPanel(State.getState());
            });
        }
      });
    }

    var fuUpBtn = document.getElementById("followUpUploadBtn");
    var fuUpInp = document.getElementById("followUpAudioInput");
    if (fuUpBtn && fuUpInp && Voice) {
      fuUpBtn.addEventListener("click", function () {
        if (
          isFollowUpTranscribing ||
          isFollowUpSubmitting ||
          (followUpVoiceRecorder && followUpVoiceRecorder.isRecording())
        ) {
          return;
        }
        followUpVoiceErrorMsg = "";
        fuUpInp.value = "";
        fuUpInp.click();
      });

      fuUpInp.addEventListener("change", function () {
        var file = fuUpInp.files && fuUpInp.files[0];
        if (!file) return;
        var validationErr = Voice.validateAudioFile(file);
        if (validationErr) {
          followUpVoiceErrorMsg = validationErr;
          renderThreadAndDiffPanel(State.getState());
          return;
        }
        isFollowUpTranscribing = true;
        renderThreadAndDiffPanel(State.getState());
        Voice.transcribeAudioBlob(file, file.name)
          .then(function (result) {
            applyFollowUpVoiceText(result);
          })
          .catch(function (err) {
            followUpVoiceErrorMsg =
              (err && err.message) ||
              "Could not transcribe the uploaded audio file.";
          })
          .finally(function () {
            isFollowUpTranscribing = false;
            renderThreadAndDiffPanel(State.getState());
          });
      });
    }
  }

  function renderBriefView() {
    var state = State.getState();
    var baselineInputText =
      Array.isArray(state.messageThread) && state.messageThread.length > 0
        ? state.messageThread[0].text
        : state.rawText || "";
    if (document.activeElement !== els.rawInput) {
      els.rawInput.value = baselineInputText;
    }
    els.analyzeBtn.disabled = isAnalyzing;
    els.analyzeBtn.textContent = isAnalyzing ? "Reviewing…" : "Review request";

    if (!state.analyzed) {
      els.briefEmptyState.classList.remove("hidden");
      els.briefResultsGrid.classList.add("hidden");
      renderThreadAndDiffPanel(state);
      return;
    }

    els.briefEmptyState.classList.add("hidden");
    els.briefResultsGrid.classList.remove("hidden");
    renderThreadAndDiffPanel(state);

    var highlightedHtml = buildHighlightedThreadHtml(state);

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
      // Bottom action buttons (Copy brief + Export SOW PDF + Copy questions)
      '<div class="right-card-actions">' +
      '<button type="button" id="copyBriefBtn" class="btn btn-primary">' +
      ICONS.copy +
      "<span>Copy brief</span></button>" +
      '<button type="button" id="exportSowBriefBtn" class="btn btn-primary">' +
      ICONS.download +
      "<span>Export SOW PDF</span></button>" +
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

    var exportSowBriefBtn = document.getElementById("exportSowBriefBtn");
    if (exportSowBriefBtn) {
      exportSowBriefBtn.addEventListener("click", handleExportSowPdf);
    }
  }

  // ---------- TAB 2: COST ESTIMATE ----------

  function renderPriceStatusBadgeHtml(estimate, discountPercent) {
    var est = estimate || {};
    var mode = est.priceAdjustmentMode;
    if (mode === "auto") {
      var rawBudget = String(est.clientTargetBudget || "").replace(/[^\d.]/g, "");
      var targetNum = rawBudget ? Math.round(parseFloat(rawBudget)) : 0;
      if ((Number(discountPercent) || 0) > 0 && Number.isFinite(targetNum) && targetNum > 0) {
        return (
          '<span class="price-status-badge auto">Auto-applied to match ' +
          esc(Est.formatINR(targetNum)) +
          " budget</span>"
        );
      }
      if (Number.isFinite(targetNum) && targetNum > 0) {
        return (
          '<span class="price-status-badge auto">Within ' +
          esc(Est.formatINR(targetNum)) +
          " budget</span>"
        );
      }
      return '<span class="price-status-badge auto">Auto-applied to client budget</span>';
    }
    if (mode === "manual") {
      return '<span class="price-status-badge manual">Manually adjusted</span>';
    }
    return "";
  }

  function nextManualAdjMode(prevEstimate) {
    if (!prevEstimate) return "none";
    if (
      prevEstimate.priceAdjustmentMode === "auto" ||
      prevEstimate.priceAdjustmentMode === "manual" ||
      (Number(prevEstimate.discountPercent) || 0) !== 0
    ) {
      return "manual";
    }
    return "none";
  }

  function clampDiscountPct(val) {
    var num = Number(val);
    if (!Number.isFinite(num) || num <= 0) return 0;
    return Math.max(0, Math.min(100, Math.round(num * 10) / 10));
  }

  function updateCostSummaryNumbers() {
    var state = State.getState();
    var estimate = state.estimate || {};
    var totals = Est.calculateEstimateTotals(estimate, state.missing.length);
    var gapInfo = Est.analyzeBudgetGap(
      estimate.clientTargetBudget,
      totals.finalTotal,
      estimate.lineItems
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
          ? '<div class="summary-row green"><span>Discount (' +
            esc(totals.discountPercent) +
            '%) <button type="button" id="removeHourlyDiscInlineBtn" class="btn-link" style="margin-left:6px;">Remove</button></span><strong>-' +
            esc(Est.formatINR(totals.discountAmount)) +
            "</strong></div>"
          : "") +
        '<div class="summary-total-row">' +
        '<div class="summary-total-left">' +
        '<span class="summary-total-label">Total</span>' +
        renderPriceStatusBadgeHtml(estimate, totals.discountPercent) +
        "</div>" +
        '<span class="summary-total-val">' +
        esc(Est.formatINR(totals.finalTotal)) +
        "</span>" +
        "</div>";

      var rmHrDiscBtn = document.getElementById("removeHourlyDiscInlineBtn");
      if (rmHrDiscBtn) {
        rmHrDiscBtn.addEventListener("click", function () {
          State.setState(function (prev) {
            return Object.assign({}, prev, {
              estimate: Object.assign({}, prev.estimate, {
                discountPercent: 0,
                priceAdjustmentMode: "manual",
                manualOverrides: Object.assign({}, prev.estimate.manualOverrides, {
                  discount: true
                })
              })
            });
          });
          var inp = document.getElementById("hourlyDiscountPercentInput");
          if (inp) inp.value = "0";
          var rng = document.getElementById("hourlyDiscountRange");
          if (rng) rng.value = "0";
          els.costContent.querySelectorAll("[data-discount]").forEach(function (b) {
            b.classList.toggle("active", Number(b.getAttribute("data-discount")) === 0);
          });
          updateCostSummaryNumbers();
        });
      }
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

  function computePackagesBudgetFit(priceList, target, forcedPlanId) {
    var prices = Est.calculatePackagePrices(priceList);
    var order = ["standard", "medium", "premium"];
    var chosen =
      forcedPlanId && order.indexOf(forcedPlanId) !== -1 ? forcedPlanId : null;

    if (!chosen) {
      for (var j = order.length - 1; j >= 0; j -= 1) {
        if (prices[order[j]] <= target) {
          chosen = order[j];
          break;
        }
      }
      if (!chosen) chosen = "standard";
    }

    var basePrice = prices[chosen];
    var planName = chosen.charAt(0).toUpperCase() + chosen.slice(1);
    var discountPercent = Est.calculateDiscountPercentForBudget(basePrice, target);
    var bd = Est.getPackageBreakdown(chosen, priceList, {
      discountPercent: discountPercent
    });

    if (discountPercent > 0) {
      return {
        chosen: chosen,
        discountPercent: discountPercent,
        discountAmount: bd.discountAmount,
        subtotal: bd.subtotal,
        finalTotal: bd.total,
        feedback: {
          warn: false,
          text:
            "Selected " +
            planName +
            " (Subtotal " +
            Est.formatINR(bd.subtotal) +
            ") with " +
            discountPercent +
            "% discount (-" +
            Est.formatINR(bd.discountAmount) +
            ") to match client's " +
            Est.formatINR(target) +
            " budget."
        }
      };
    }

    if (bd.subtotal === target) {
      return {
        chosen: chosen,
        discountPercent: 0,
        discountAmount: 0,
        subtotal: bd.subtotal,
        finalTotal: bd.total,
        feedback: {
          warn: false,
          text:
            "Selected " +
            planName +
            " (" +
            Est.formatINR(bd.subtotal) +
            ") — exact match with 0% discount."
        }
      };
    }

    return {
      chosen: chosen,
      discountPercent: 0,
      discountAmount: 0,
      subtotal: bd.subtotal,
      finalTotal: bd.total,
      feedback: {
        warn: false,
        text:
          "Selected " +
          planName +
          " (" +
          Est.formatINR(bd.subtotal) +
          ") — fits within the " +
          Est.formatINR(target) +
          " budget (0% discount, " +
          Est.formatINR(target - bd.subtotal) +
          " headroom)."
      }
    };
  }

  function computeHourlyTierFit(target, confirmed, hourlyRate, priceList) {
    var tiers = ["starter", "standard", "custom"];
    var candidates = tiers.map(function (tId) {
      var built = Est.buildLineItemsForTier(tId, confirmed, hourlyRate, priceList);
      var totals = Est.calculateEstimateTotals(
        {
          lineItems: built,
          hourlyRate: hourlyRate,
          discountPercent: 0
        },
        0
      );
      return {
        tierId: tId,
        lineItems: built,
        baseTotal: totals.baseSubtotal
      };
    });

    var picked = null;
    for (var j = candidates.length - 1; j >= 0; j -= 1) {
      if (candidates[j].baseTotal <= target) {
        picked = candidates[j];
        break;
      }
    }
    if (!picked) picked = candidates[0];

    var discountPercent = Est.calculateDiscountPercentForBudget(
      picked.baseTotal,
      target
    );
    var totals = Est.calculateEstimateTotals(
      {
        lineItems: picked.lineItems,
        hourlyRate: hourlyRate,
        discountPercent: discountPercent
      },
      0
    );
    var tierLabel = picked.tierId.charAt(0).toUpperCase() + picked.tierId.slice(1);

    return {
      selectedTier: picked.tierId,
      lineItems: picked.lineItems,
      discountPercent: discountPercent,
      discountAmount: totals.discountAmount,
      finalTotal: totals.finalTotal,
      feedback: {
        warn: false,
        text:
          discountPercent > 0
            ? "Loaded " +
              tierLabel +
              " (Subtotal " +
              Est.formatINR(totals.baseSubtotal) +
              ") with " +
              discountPercent +
              "% discount (-" +
              Est.formatINR(totals.discountAmount) +
              ") to match client's " +
              Est.formatINR(target) +
              " budget."
            : "Loaded " +
              tierLabel +
              " deliverables (" +
              Est.formatINR(totals.finalTotal) +
              ") within the " +
              Est.formatINR(target) +
              " budget (0% discount)."
      }
    };
  }

  function buildPackageQuoteDynamicHtml(estimate, bd) {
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

    rowsHtml +=
      '<div class="quote-item-row">' +
      '<div style="min-width:0;">' +
      '<div class="quote-item-title">Subtotal</div>' +
      '<div class="quote-item-sub">Full itemized package price before discount</div>' +
      "</div>" +
      '<div class="quote-item-amt">' +
      esc(Est.formatINR(bd.subtotal)) +
      "</div>" +
      "</div>";

    if (bd.discountPercent > 0) {
      rowsHtml +=
        '<div class="quote-item-row">' +
        '<div style="min-width:0;">' +
        '<div class="quote-item-title">Discount (' +
        esc(bd.discountPercent) +
        '%) <button type="button" id="removePkgDiscInlineBtn" class="btn-link" style="margin-left:6px;">Remove</button></div>' +
        '<div class="quote-item-sub">Percentage discount applied to subtotal</div>' +
        "</div>" +
        '<div class="quote-item-amt" style="color:var(--confirmed-ink);">-' +
        esc(Est.formatINR(bd.discountAmount)) +
        "</div>" +
        "</div>";
    }

    return (
      '<div class="quote-items">' +
      rowsHtml +
      "</div>" +
      '<div class="summary-total-row">' +
      '<div class="summary-total-left">' +
      '<span class="summary-total-label">Total</span>' +
      renderPriceStatusBadgeHtml(estimate, bd.discountPercent) +
      "</div>" +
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
      "</div>"
    );
  }

  function applyPkgDiscountManual(nextPct) {
    var clamped = clampDiscountPct(nextPct);
    State.setState(function (prev) {
      return Object.assign({}, prev, {
        estimate: Object.assign({}, prev.estimate, {
          discountPercent: clamped,
          priceAdjustmentMode: "manual",
          manualOverrides: Object.assign({}, prev.estimate.manualOverrides, {
            discount: true
          })
        })
      });
    });
    updatePackagePricesInPlace();
  }

  function wirePackageInlineRemoveButtons() {
    var rmDiscBtn = document.getElementById("removePkgDiscInlineBtn");
    if (rmDiscBtn) {
      rmDiscBtn.addEventListener("click", function () {
        applyPkgDiscountManual(0);
      });
    }
  }

  function renderPackageQuoteBody(state) {
    var estimate = state.estimate || {};
    var bd = Est.getPackageBreakdown(
      estimate.selectedPackage,
      estimate.priceList,
      estimate
    );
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
        "</div>" +
        '<div class="quote-pdf-row" style="margin-top:12px;">' +
        '<button type="button" id="exportSowPkgBtn" class="btn btn-primary btn-full">' +
        ICONS.download +
        "<span>Export SOW PDF</span></button>" +
        '<button type="button" id="downloadInvoicePkgBtn" class="btn btn-full">' +
        ICONS.download +
        "<span>Download Invoice PDF</span></button>" +
        "</div>";
      var emptyExportBtn = document.getElementById("exportSowPkgBtn");
      if (emptyExportBtn) {
        emptyExportBtn.addEventListener("click", handleExportSowPdf);
      }
      var emptyInvoiceBtn = document.getElementById("downloadInvoicePkgBtn");
      if (emptyInvoiceBtn) {
        emptyInvoiceBtn.addEventListener("click", handleDownloadInvoicePdf);
      }
      return;
    }

    var existingItemsHost = document.getElementById("pkgQuoteItemsHost");
    if (existingItemsHost) {
      existingItemsHost.innerHTML = buildPackageQuoteDynamicHtml(estimate, bd);
      wirePackageInlineRemoveButtons();
      var discInpSync = document.getElementById("pkgDiscountPercentInput");
      if (discInpSync && discInpSync !== document.activeElement) {
        discInpSync.value = String(bd.discountPercent);
      }
      var discRangeSync = document.getElementById("pkgDiscountRange");
      if (discRangeSync && discRangeSync !== document.activeElement) {
        discRangeSync.value = String(Math.round(bd.discountPercent));
      }
      return;
    }

    bodyEl.innerHTML =
      '<div id="pkgQuoteItemsHost">' +
      buildPackageQuoteDynamicHtml(estimate, bd) +
      "</div>" +
      '<div class="pkg-discount-box">' +
      '<div class="pkg-discount-head">' +
      '<label for="pkgDiscountPercentInput" class="payments-title" style="margin:0;">Discount (%)</label>' +
      '<button type="button" id="resetPkgDiscountBtn" class="btn-link">Reset (0%)</button>' +
      "</div>" +
      '<div class="discount-stepper-row">' +
      '<div class="discount-stepper" role="group" aria-label="Package discount percentage stepper">' +
      '<button type="button" id="pkgDiscMinusBtn" class="discount-step-btn" aria-label="Decrease discount percentage">−</button>' +
      '<div class="discount-step-input-wrap">' +
      '<input id="pkgDiscountPercentInput" type="number" min="0" max="100" step="1" value="' +
      esc(bd.discountPercent) +
      '" aria-label="Package discount percentage" />' +
      '<span style="margin-left:3px;">%</span>' +
      "</div>" +
      '<button type="button" id="pkgDiscPlusBtn" class="discount-step-btn" aria-label="Increase discount percentage">+</button>' +
      "</div>" +
      '<input id="pkgDiscountRange" type="range" min="0" max="100" step="1" class="discount-slider" value="' +
      esc(Math.round(bd.discountPercent)) +
      '" aria-label="Package discount percentage slider" />' +
      "</div>" +
      "</div>" +
      '<div class="quote-actions-stack">' +
      '<button type="button" id="copyPkgQuoteBtn" class="btn btn-primary btn-full">' +
      ICONS.copy +
      "<span>Copy quote</span></button>" +
      '<div class="quote-pdf-row">' +
      '<button type="button" id="exportSowPkgBtn" class="btn btn-primary btn-full">' +
      ICONS.download +
      "<span>Export SOW PDF</span></button>" +
      '<button type="button" id="downloadInvoicePkgBtn" class="btn btn-full">' +
      ICONS.download +
      "<span>Download Invoice PDF</span></button>" +
      "</div>" +
      "</div>";

    wirePackageInlineRemoveButtons();

    var pkgDiscInput = document.getElementById("pkgDiscountPercentInput");
    var pkgDiscRange = document.getElementById("pkgDiscountRange");
    var pkgDiscMinus = document.getElementById("pkgDiscMinusBtn");
    var pkgDiscPlus = document.getElementById("pkgDiscPlusBtn");
    var resetPkgDiscBtn = document.getElementById("resetPkgDiscountBtn");

    if (pkgDiscInput) {
      pkgDiscInput.addEventListener("input", function () {
        applyPkgDiscountManual(pkgDiscInput.value);
      });
    }
    if (pkgDiscRange) {
      pkgDiscRange.addEventListener("input", function () {
        applyPkgDiscountManual(pkgDiscRange.value);
      });
    }
    if (pkgDiscMinus) {
      pkgDiscMinus.addEventListener("click", function () {
        var curPct = Number(State.getState().estimate.discountPercent) || 0;
        applyPkgDiscountManual(Math.max(0, curPct - 1));
      });
    }
    if (pkgDiscPlus) {
      pkgDiscPlus.addEventListener("click", function () {
        var curPct = Number(State.getState().estimate.discountPercent) || 0;
        applyPkgDiscountManual(Math.min(100, curPct + 1));
      });
    }
    if (resetPkgDiscBtn) {
      resetPkgDiscBtn.addEventListener("click", function () {
        applyPkgDiscountManual(0);
      });
    }

    var copyBtn = document.getElementById("copyPkgQuoteBtn");
    if (copyBtn) {
      copyBtn.addEventListener("click", function () {
        copyToClipboard(
          Est.buildPackageQuoteSummary(State.getState()),
          "Quote copied to clipboard!"
        );
      });
    }
    var exportPkgBtn = document.getElementById("exportSowPkgBtn");
    if (exportPkgBtn) {
      exportPkgBtn.addEventListener("click", handleExportSowPdf);
    }
    var invoicePkgBtn = document.getElementById("downloadInvoicePkgBtn");
    if (invoicePkgBtn) {
      invoicePkgBtn.addEventListener("click", handleDownloadInvoicePdf);
    }
  }

  function updatePackagePricesInPlace() {
    var state = State.getState();
    var estimate = state.estimate || {};
    var prices = Est.calculatePackagePrices(estimate.priceList);
    var hasMaint = prices.priceList.maintenanceMonths > 0;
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
      var maintRowEl = els.costContent.querySelector(
        '[data-pkg-maint-row="' + plan.id + '"]'
      );
      if (maintRowEl) {
        var maintInc = Boolean(plan.includes.maintenance) && hasMaint;
        maintRowEl.classList.toggle("excluded", !maintInc);
        var markEl = maintRowEl.querySelector(".pkg-mark");
        if (markEl) {
          markEl.classList.toggle("yes", maintInc);
          markEl.classList.toggle("no", !maintInc);
          markEl.textContent = maintInc ? "✓" : "–";
        }
        var lblEl = maintRowEl.querySelector("[data-pkg-maint-label]");
        if (lblEl) {
          lblEl.textContent = hasMaint
            ? "Maintenance (" +
              prices.priceList.maintenanceMonths +
              (prices.priceList.maintenanceMonths === 1 ? " mo)" : " mos)")
            : "Maintenance";
        }
      }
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
    var syncedFlags = estimate.syncedFromBrief || {};
    var overrideFlags = estimate.manualOverrides || {};
    var detectedBudget = Est.parseDetectedBudget(state.draftFields.budget);
    if (
      detectedBudget === null &&
      syncedFlags.budget &&
      estimate.clientTargetBudget
    ) {
      var parsedSyncedBudget = Number(estimate.clientTargetBudget);
      if (Number.isFinite(parsedSyncedBudget) && parsedSyncedBudget > 0) {
        detectedBudget = Math.round(parsedSyncedBudget);
      }
    }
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
      '<div class="budget-bar-title-row">' +
      '<h2 class="budget-bar-title">Client budget</h2>' +
      (syncedFlags.budget
        ? '<span id="budgetSyncedBadge" class="synced-brief-badge">Synced from brief</span>'
        : "") +
      "</div>" +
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
          var isMaintRow = f.key === "maintenance";
          var inc = isMaintRow
            ? Boolean(plan.includes[f.key]) && pl.maintenanceMonths > 0
            : Boolean(plan.includes[f.key]);
          var labelText = isMaintRow
            ? pl.maintenanceMonths > 0
              ? "Maintenance (" +
                pl.maintenanceMonths +
                (pl.maintenanceMonths === 1 ? " mo)" : " mos)")
              : "Maintenance"
            : f.label;
          return (
            '<li class="' +
            (inc ? "" : "excluded") +
            '"' +
            (isMaintRow ? ' data-pkg-maint-row="' + esc(plan.id) + '"' : "") +
            ">" +
            '<span class="pkg-mark ' +
            (inc ? "yes" : "no") +
            '" aria-hidden="true">' +
            (inc ? "✓" : "–") +
            "</span>" +
            "<span" +
            (isMaintRow ? ' data-pkg-maint-label="1"' : "") +
            ">" +
            esc(labelText) +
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
      '<label for="pl-pages" class="price-list-label price-list-label-with-badge"><span>Pages</span>' +
      (syncedFlags.pages
        ? '<span id="plPagesSyncedBadge" class="synced-brief-badge">Synced from brief</span>'
        : "") +
      "</label>" +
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
      "<div>" +
      '<div class="price-list-row">' +
      '<label for="pl-maintenanceMonths" class="price-list-label price-list-label-with-badge"><span>Maintenance months</span>' +
      (syncedFlags.maintenanceMonths
        ? '<span id="plMaintSyncedBadge" class="synced-brief-badge">Synced from brief</span>'
        : "") +
      "</label>" +
      '<div class="num-box price-list-input"><input id="pl-maintenanceMonths" type="number" min="0" max="60" step="1" data-price-key="maintenanceMonths" value="' +
      esc(pl.maintenanceMonths) +
      '" /></div>' +
      "</div>" +
      '<div class="maint-slider-row">' +
      '<input id="pl-maintenanceMonthsRange" type="range" min="0" max="60" step="1" class="maint-slider" value="' +
      esc(pl.maintenanceMonths) +
      '" aria-label="Maintenance months slider" />' +
      '<span id="plMaintSliderVal" class="maint-slider-val">' +
      esc(pl.maintenanceMonths) +
      (pl.maintenanceMonths === 1 ? " mo" : " mos") +
      "</span>" +
      "</div>" +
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

    function buildHourlyTableHtml(curEstimate, curHourlyRate, curSynced, curOverrides) {
      var items = (curEstimate && curEstimate.lineItems) || [];
      if (items.length === 0) {
        return (
          '<div class="est-empty">' +
          '<div style="font-size:0.9rem;font-weight:600;color:var(--ink);">No deliverables added yet</div>' +
          '<p class="privacy-note" style="margin-top:4px;">Choose a preset tier above or click <strong>+ Add item</strong> to itemize your estimate.</p>' +
          "</div>"
        );
      }
      return (
        '<div class="est-table-head">' +
        '<span class="sr-only">Include</span>' +
        "<span>Deliverable</span>" +
        '<span style="text-align:right;">Hours</span>' +
        '<span style="text-align:right;">Amount</span>' +
        '<span class="sr-only">Delete</span>' +
        "</div>" +
        '<div class="est-rows">' +
        items
          .map(function (item) {
            var hrsVal =
              typeof item.hours === "number" && item.hours > 0
                ? item.hours
                : item.amount > 0 && curHourlyRate > 0
                  ? Math.round((item.amount / curHourlyRate) * 10) / 10
                  : "";
            return (
              '<div class="est-row' +
              (item.included ? "" : " excluded") +
              '" data-est-row="' +
              esc(item.id) +
              '"' +
              (item.source ? ' data-est-source="' + esc(item.source) + '"' : "") +
              ">" +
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
                : item.source === "maintenance" &&
                    curSynced.maintenanceMonths &&
                    !curOverrides.maintenanceMonths
                  ? '<span class="tag-brief" data-maint-hourly-badge="1">Synced from brief</span>'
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
        "</div>"
      );
    }

    var tableHtml = buildHourlyTableHtml(
      estimate,
      hourlyRate,
      syncedFlags,
      overrideFlags
    );
    var effMaintRate = Est.getEffectiveMaintenanceRate(pl);
    var maintPreviewTotal =
      pl.maintenanceMonths > 0 ? pl.maintenanceMonths * effMaintRate : 0;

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
      '<div class="hourly-maint-bar">' +
      '<div class="hourly-maint-left">' +
      '<label for="hr-maintenanceMonths" class="rate-card-label price-list-label-with-badge"><span>Maintenance months</span>' +
      (syncedFlags.maintenanceMonths && !overrideFlags.maintenanceMonths
        ? '<span id="hrMaintSyncedBadge" class="synced-brief-badge">Synced from brief</span>'
        : "") +
      "</label>" +
      '<span id="hrMaintRatePreview" class="hourly-maint-preview">' +
      esc(Est.formatINR(effMaintRate)) +
      "/mo = " +
      esc(Est.formatINR(maintPreviewTotal)) +
      "</span>" +
      "</div>" +
      '<div class="hourly-maint-controls">' +
      '<input id="hr-maintenanceMonthsRange" type="range" min="0" max="60" step="1" class="maint-slider" value="' +
      esc(pl.maintenanceMonths) +
      '" aria-label="Hourly maintenance months slider" />' +
      '<div class="num-box" style="width:94px;flex-shrink:0;">' +
      '<input id="hr-maintenanceMonths" type="number" min="0" max="60" step="1" value="' +
      esc(pl.maintenanceMonths) +
      '" aria-label="Maintenance months" />' +
      '<span style="margin-left:3px;">mos</span>' +
      "</div>" +
      "</div>" +
      "</div>" +
      '<div class="tier-strip">' +
      '<span class="rate-card-label price-list-label-with-badge"><span>Quick tiers:</span>' +
      ((syncedFlags.pages || syncedFlags.budget) &&
      !overrideFlags.packageOrTier &&
      estimate.selectedTier
        ? '<span id="hourlyTierSyncedBadge" class="synced-brief-badge">Synced from brief</span>'
        : "") +
      "</span>" +
      '<div class="tier-pills">' +
      tierPillsHtml +
      "</div>" +
      "</div>" +
      '<div id="hourlyTableHost">' +
      tableHtml +
      "</div>" +
      "</div>" +
      "</section>" +
      // Right 1fr Column: Summary + Bargain mode
      '<aside class="stack-col sticky-card">' +
      '<section class="card" aria-label="Quote summary">' +
      '<div class="card-header"><h2 class="card-title">Summary</h2></div>' +
      '<div class="card-pad-sm">' +
      '<div id="costSummaryRows"></div>' +
      '<p class="privacy-note" style="margin-top:10px;margin-bottom:14px;">Valid only once TBC items are confirmed.</p>' +
      '<div class="quote-actions-stack">' +
      '<button type="button" id="copyQuoteBtn" class="btn btn-primary btn-full">' +
      ICONS.copy +
      "<span>Copy quote summary</span></button>" +
      '<div class="quote-pdf-row">' +
      '<button type="button" id="exportSowHourlyBtn" class="btn btn-primary btn-full">' +
      ICONS.download +
      "<span>Export SOW PDF</span></button>" +
      '<button type="button" id="downloadInvoiceHourlyBtn" class="btn btn-full">' +
      ICONS.download +
      "<span>Download Invoice PDF</span></button>" +
      "</div>" +
      "</div>" +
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
      (bargainMode || (Number(estimate.discountPercent) || 0) > 0
        ? ""
        : " hidden") +
      '">' +
      "<div>" +
      '<div class="pkg-discount-head" style="margin-bottom:8px;">' +
      '<label for="hourlyDiscountPercentInput" class="field-label" style="margin:0;">Discount (%)</label>' +
      '<button type="button" id="resetHourlyDiscountBtn" class="btn-link">Reset (0%)</button>' +
      "</div>" +
      '<div class="discount-stepper-row" style="margin-bottom:10px;">' +
      '<div class="discount-stepper" role="group" aria-label="Hourly discount percentage stepper">' +
      '<button type="button" id="hourlyDiscMinusBtn" class="discount-step-btn" aria-label="Decrease discount percentage">−</button>' +
      '<div class="discount-step-input-wrap">' +
      '<input id="hourlyDiscountPercentInput" type="number" min="0" max="100" step="1" value="' +
      esc(clampDiscountPct(estimate.discountPercent)) +
      '" aria-label="Hourly discount percentage" />' +
      '<span style="margin-left:3px;">%</span>' +
      "</div>" +
      '<button type="button" id="hourlyDiscPlusBtn" class="discount-step-btn" aria-label="Increase discount percentage">+</button>' +
      "</div>" +
      '<input id="hourlyDiscountRange" type="range" min="0" max="100" step="1" class="discount-slider" value="' +
      esc(Math.round(clampDiscountPct(estimate.discountPercent))) +
      '" aria-label="Hourly discount percentage slider" />' +
      "</div>" +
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
          var curBefore = State.getState();
          var curEst = curBefore.estimate || {};
          var curSync = curEst.syncedFromBrief || {};
          var curOver = curEst.manualOverrides || {};
          var syncedTarget = Math.round(
            parseFloat(String(curEst.clientTargetBudget || "").replace(/[^\d.]/g, ""))
          );
          var nextDiscToSync = curEst.discountPercent;
          var nextBargainToSync = curEst.bargainMode;
          if (
            curSync.budget &&
            !curOver.discount &&
            Number.isFinite(syncedTarget) &&
            syncedTarget > 0
          ) {
            if (nextMode === "packages") {
              var pFit = computePackagesBudgetFit(
                curEst.priceList,
                syncedTarget,
                curOver.packageOrTier ? curEst.selectedPackage : null
              );
              budgetAdjustFeedback = pFit.feedback;
              nextDiscToSync = pFit.discountPercent;
            } else {
              if (curOver.packageOrTier) {
                var hrBaseTotals = Est.calculateEstimateTotals(
                  Object.assign({}, curEst, { discountPercent: 0 }),
                  0
                );
                nextDiscToSync = Est.calculateDiscountPercentForBudget(
                  hrBaseTotals.baseSubtotal,
                  syncedTarget
                );
                budgetAdjustFeedback = {
                  warn: false,
                  text:
                    nextDiscToSync > 0
                      ? "Applied " +
                        nextDiscToSync +
                        "% discount on " +
                        Est.formatINR(hrBaseTotals.baseSubtotal) +
                        " subtotal to match client's " +
                        Est.formatINR(syncedTarget) +
                        " budget."
                      : "Current hourly subtotal (" +
                        Est.formatINR(hrBaseTotals.baseSubtotal) +
                        ") fits within " +
                        Est.formatINR(syncedTarget) +
                        " (0% discount)."
                };
              } else {
                var hFit = computeHourlyTierFit(
                  syncedTarget,
                  curBefore.confirmed,
                  curEst.hourlyRate,
                  curEst.priceList
                );
                budgetAdjustFeedback = hFit.feedback;
                nextDiscToSync = hFit.discountPercent;
              }
              if (nextDiscToSync > 0) nextBargainToSync = true;
            }
          } else {
            budgetAdjustFeedback = null;
          }
          renderBudgetFeedback();
          State.setState(function (prev) {
            return Object.assign({}, prev, {
              estimate: Object.assign({}, prev.estimate, {
                costMode: nextMode,
                discountPercent: nextDiscToSync,
                bargainMode: nextBargainToSync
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
          if (nextMode === "packages") {
            updatePackagePricesInPlace();
          } else {
            var hrDiscInp = document.getElementById("hourlyDiscountPercentInput");
            if (hrDiscInp) hrDiscInp.value = String(nextDiscToSync);
            var hrDiscRng = document.getElementById("hourlyDiscountRange");
            if (hrDiscRng) hrDiscRng.value = String(Math.round(nextDiscToSync));
            var bargainCb = document.getElementById("bargainModeCb");
            if (bargainCb) bargainCb.checked = Boolean(nextBargainToSync);
            var bargainWrap = document.getElementById("bargainControlsWrap");
            if (bargainWrap) {
              bargainWrap.classList.toggle(
                "hidden",
                !nextBargainToSync && !(Number(nextDiscToSync) > 0)
              );
            }
            els.costContent.querySelectorAll("[data-discount]").forEach(function (b) {
              b.classList.toggle(
                "active",
                Number(b.getAttribute("data-discount")) === Number(nextDiscToSync)
              );
            });
            updateCostSummaryNumbers();
          }
        });
      });

    // Wire Top Client Budget Bar input (synced with hourly targetBudgetInput)
    var budgetBarInput = document.getElementById("clientBudgetBarInput");
    if (budgetBarInput) {
      budgetBarInput.addEventListener("input", function () {
        var val = budgetBarInput.value;
        budgetAdjustFeedback = null;
        renderBudgetFeedback();
        var syncedBadge = document.getElementById("budgetSyncedBadge");
        if (syncedBadge) syncedBadge.remove();
        State.setState(function (prev) {
          return Object.assign({}, prev, {
            estimate: Object.assign({}, prev.estimate, {
              clientTargetBudget: val,
              manualOverrides: Object.assign({}, prev.estimate.manualOverrides, {
                budget: true
              }),
              syncedFromBrief: Object.assign({}, prev.estimate.syncedFromBrief, {
                budget: false
              })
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
          var pkgFit = computePackagesBudgetFit(
            cur.estimate.priceList,
            target,
            cur.estimate.selectedPackage
          );
          budgetAdjustFeedback = pkgFit.feedback;

          State.setState(function (prev) {
            return Object.assign({}, prev, {
              estimate: Object.assign({}, prev.estimate, {
                selectedPackage: pkgFit.chosen,
                discountPercent: pkgFit.discountPercent,
                priceAdjustmentMode: "auto",
                manualOverrides: Object.assign({}, prev.estimate.manualOverrides, {
                  packageOrTier: true,
                  discount: false
                })
              })
            });
          });
          updatePackagePricesInPlace();
          renderBudgetFeedback();
          showToast(
            pkgFit.discountPercent > 0
              ? "Applied " +
                pkgFit.discountPercent +
                "% discount to match " +
                Est.formatINR(target) +
                "."
              : "Subtotal already fits within " + Est.formatINR(target) + " (0% discount)."
          );
        } else {
          var hasCustomItems = (cur.estimate.lineItems || []).some(function (i) {
            return i && i.source === "custom" && i.included && i.amount > 0;
          });
          if (!hasCustomItems && !cur.estimate.selectedTier) {
            var hourlyFit = computeHourlyTierFit(
              target,
              cur.confirmed,
              cur.estimate.hourlyRate,
              cur.estimate.priceList
            );
            State.setState(function (prev) {
              return Object.assign({}, prev, {
                estimate: Object.assign({}, prev.estimate, {
                  selectedTier: hourlyFit.selectedTier,
                  lineItems: hourlyFit.lineItems,
                  bargainMode: hourlyFit.discountPercent > 0,
                  discountPercent: hourlyFit.discountPercent,
                  priceAdjustmentMode: "auto",
                  manualOverrides: Object.assign(
                    {},
                    prev.estimate.manualOverrides,
                    { packageOrTier: true, discount: false }
                  )
                })
              });
            });
            budgetAdjustFeedback = hourlyFit.feedback;
            renderCostView();
            return;
          }

          var curTotals = Est.calculateEstimateTotals(
            Object.assign({}, cur.estimate, { discountPercent: 0 }),
            0
          );
          var discPct = Est.calculateDiscountPercentForBudget(
            curTotals.baseSubtotal,
            target
          );
          var newTotals = Est.calculateEstimateTotals(
            Object.assign({}, cur.estimate, { discountPercent: discPct }),
            0
          );
          State.setState(function (prev) {
            return Object.assign({}, prev, {
              estimate: Object.assign({}, prev.estimate, {
                bargainMode: discPct > 0 ? true : prev.estimate.bargainMode,
                discountPercent: discPct,
                priceAdjustmentMode: "auto",
                manualOverrides: Object.assign({}, prev.estimate.manualOverrides, {
                  discount: false
                })
              })
            });
          });
          budgetAdjustFeedback = {
            warn: false,
            text:
              discPct > 0
                ? "Applied " +
                  discPct +
                  "% discount (-" +
                  Est.formatINR(newTotals.discountAmount) +
                  ") on " +
                  Est.formatINR(newTotals.baseSubtotal) +
                  " subtotal to match " +
                  Est.formatINR(target) +
                  "."
                : "Current hourly subtotal (" +
                  Est.formatINR(curTotals.baseSubtotal) +
                  ") fits within " +
                  Est.formatINR(target) +
                  " (0% discount)."
          };
          renderCostView();
        }
      });
    }

    // Wire 3 Package Cards — entire box AND button toggle selection / deselect on second click
    function togglePackagePlan(planId) {
      State.setState(function (prev) {
        var nextSel = prev.estimate.selectedPackage === planId ? null : planId;
        var nextMode = nextManualAdjMode(prev.estimate);
        return Object.assign({}, prev, {
          estimate: Object.assign({}, prev.estimate, {
            selectedPackage: nextSel,
            priceAdjustmentMode: nextMode,
            manualOverrides: Object.assign({}, prev.estimate.manualOverrides, {
              packageOrTier: true
            })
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

    function syncMaintenanceControlsUI(plObj) {
      var mVal = plObj.maintenanceMonths;
      var effRate = Est.getEffectiveMaintenanceRate(plObj);
      var mTotal = mVal > 0 ? mVal * effRate : 0;

      var plNum = document.getElementById("pl-maintenanceMonths");
      if (plNum && plNum !== document.activeElement) plNum.value = String(mVal);
      var plRange = document.getElementById("pl-maintenanceMonthsRange");
      if (plRange && plRange !== document.activeElement) plRange.value = String(mVal);
      var plSliderVal = document.getElementById("plMaintSliderVal");
      if (plSliderVal) plSliderVal.textContent = mVal + (mVal === 1 ? " mo" : " mos");

      var hrNum = document.getElementById("hr-maintenanceMonths");
      if (hrNum && hrNum !== document.activeElement) hrNum.value = String(mVal);
      var hrRange = document.getElementById("hr-maintenanceMonthsRange");
      if (hrRange && hrRange !== document.activeElement) hrRange.value = String(mVal);
      var hrPreview = document.getElementById("hrMaintRatePreview");
      if (hrPreview) {
        hrPreview.textContent = Est.formatINR(effRate) + "/mo = " + Est.formatINR(mTotal);
      }

      var badgeIds = ["plMaintSyncedBadge", "hrMaintSyncedBadge"];
      badgeIds.forEach(function (bid) {
        var bel = document.getElementById(bid);
        if (bel) bel.remove();
      });
      els.costContent.querySelectorAll("[data-maint-hourly-badge]").forEach(function (el) {
        el.remove();
      });
    }

    function syncHourlyMaintenanceTableInPlace() {
      var curState = State.getState();
      var curEst = curState.estimate || {};
      var curItems = curEst.lineItems || [];
      var maintItem = curItems.find(function (it) {
        return it && it.source === "maintenance";
      });
      var existingRow = els.costContent.querySelector('[data-est-source="maintenance"]');

      if ((maintItem && !existingRow) || (!maintItem && existingRow)) {
        var host = document.getElementById("hourlyTableHost");
        if (host) {
          var curRate = Number(curEst.hourlyRate) > 0 ? Number(curEst.hourlyRate) : 1000;
          host.innerHTML = buildHourlyTableHtml(
            curEst,
            curRate,
            curEst.syncedFromBrief || {},
            curEst.manualOverrides || {}
          );
          wireHourlyTableRows();
        }
        return;
      }

      if (maintItem && existingRow) {
        var id = maintItem.id;
        existingRow.classList.toggle("excluded", !maintItem.included);
        var cb = existingRow.querySelector('[data-est-check="' + id + '"]');
        if (cb) cb.checked = Boolean(maintItem.included);
        var lbl = existingRow.querySelector('[data-est-label="' + id + '"]');
        if (lbl) {
          lbl.value = maintItem.label;
          lbl.classList.toggle("excluded", !maintItem.included);
        }
        var hrs = existingRow.querySelector('[data-est-hours="' + id + '"]');
        if (hrs) hrs.value = maintItem.hours > 0 ? String(maintItem.hours) : "";
        var amt = existingRow.querySelector('[data-est-amount="' + id + '"]');
        if (amt) amt.value = maintItem.amount > 0 ? String(maintItem.amount) : "";
      }
    }

    function applyMaintenanceMonthsChange(safeVal) {
      var normalizedVal = Math.max(0, Math.min(60, Math.round(Number(safeVal) || 0)));
      State.setState(function (prev) {
        var nextPl = Object.assign(
          {},
          Est.normalizePriceList(prev.estimate.priceList),
          {
            maintenanceMonths: normalizedVal,
            maintenanceMonthsInferred: false
          }
        );
        var nextOverrides = Object.assign({}, prev.estimate.manualOverrides, {
          maintenanceMonths: true
        });
        var nextSynced = Object.assign({}, prev.estimate.syncedFromBrief, {
          maintenanceMonths: false
        });
        var nextLineItems = Est.syncMaintenanceLineItem(
          prev.estimate.lineItems,
          nextPl,
          prev.estimate.hourlyRate
        );
        var nextMode = nextManualAdjMode(prev.estimate);
        return Object.assign({}, prev, {
          estimate: Object.assign({}, prev.estimate, {
            priceList: nextPl,
            lineItems: nextLineItems,
            priceAdjustmentMode: nextMode,
            manualOverrides: nextOverrides,
            syncedFromBrief: nextSynced
          })
        });
      });

      var updatedState = State.getState();
      syncMaintenanceControlsUI(Est.normalizePriceList(updatedState.estimate.priceList));
      syncHourlyMaintenanceTableInPlace();
      updatePackagePricesInPlace();
      updateCostSummaryNumbers();
    }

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

          if (key === "maintenanceMonths") {
            applyMaintenanceMonthsChange(safeVal);
            return;
          }

          State.setState(function (prev) {
            var nextPl = Object.assign(
              {},
              Est.normalizePriceList(prev.estimate.priceList)
            );
            nextPl[key] = safeVal;
            var nextOverrides = Object.assign({}, prev.estimate.manualOverrides);
            var nextSynced = Object.assign({}, prev.estimate.syncedFromBrief);
            if (key === "pages") {
              nextPl.pagesInferred = false;
              nextOverrides.pages = true;
              nextSynced.pages = false;
            }
            var nextLineItems = prev.estimate.lineItems;
            if (key === "maintenancePerMonth") {
              nextLineItems = Est.syncMaintenanceLineItem(
                nextLineItems,
                nextPl,
                prev.estimate.hourlyRate
              );
            }
            var nextMode = nextManualAdjMode(prev.estimate);
            return Object.assign({}, prev, {
              estimate: Object.assign({}, prev.estimate, {
                priceList: nextPl,
                lineItems: nextLineItems,
                priceAdjustmentMode: nextMode,
                manualOverrides: nextOverrides,
                syncedFromBrief: nextSynced
              })
            });
          });

          if (key === "pages") {
            var hintEl = document.getElementById("plPagesHint");
            if (hintEl) hintEl.remove();
            var syncedPagesEl = document.getElementById("plPagesSyncedBadge");
            if (syncedPagesEl) syncedPagesEl.remove();
          }
          if (key === "maintenancePerMonth") {
            var updatedPl = Est.normalizePriceList(State.getState().estimate.priceList);
            var hrPreview = document.getElementById("hrMaintRatePreview");
            if (hrPreview) {
              var eff = Est.getEffectiveMaintenanceRate(updatedPl);
              hrPreview.textContent =
                Est.formatINR(eff) +
                "/mo = " +
                Est.formatINR(updatedPl.maintenanceMonths > 0 ? updatedPl.maintenanceMonths * eff : 0);
            }
            syncHourlyMaintenanceTableInPlace();
            updateCostSummaryNumbers();
          }
          updatePackagePricesInPlace();
        });

        if (key === "maintenancePerMonth") {
          inp.addEventListener("blur", function () {
            var curPl = Est.normalizePriceList(State.getState().estimate.priceList);
            if (curPl.maintenanceMonths > 0 && curPl.maintenancePerMonth <= 0) {
              var fallbackRate = Est.getEffectiveMaintenanceRate(curPl);
              inp.value = String(fallbackRate);
              State.setState(function (prev) {
                var nextPl = Object.assign({}, Est.normalizePriceList(prev.estimate.priceList), {
                  maintenancePerMonth: fallbackRate
                });
                return Object.assign({}, prev, {
                  estimate: Object.assign({}, prev.estimate, {
                    priceList: nextPl,
                    lineItems: Est.syncMaintenanceLineItem(
                      prev.estimate.lineItems,
                      nextPl,
                      prev.estimate.hourlyRate
                    )
                  })
                });
              });
              syncHourlyMaintenanceTableInPlace();
              updatePackagePricesInPlace();
              updateCostSummaryNumbers();
            }
          });
        }
      });

    var maintRangeEl = document.getElementById("pl-maintenanceMonthsRange");
    if (maintRangeEl) {
      maintRangeEl.addEventListener("input", function () {
        applyMaintenanceMonthsChange(maintRangeEl.value);
      });
    }

    var hrMaintInputEl = document.getElementById("hr-maintenanceMonths");
    if (hrMaintInputEl) {
      hrMaintInputEl.addEventListener("input", function () {
        applyMaintenanceMonthsChange(hrMaintInputEl.value);
      });
    }

    var hrMaintRangeEl = document.getElementById("hr-maintenanceMonthsRange");
    if (hrMaintRangeEl) {
      hrMaintRangeEl.addEventListener("input", function () {
        applyMaintenanceMonthsChange(hrMaintRangeEl.value);
      });
    }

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
            var nextMode = nextManualAdjMode(prev.estimate);
            return Object.assign({}, prev, {
              estimate: Object.assign({}, prev.estimate, {
                rateCard: card.id,
                hourlyRate: card.rate,
                priceAdjustmentMode: nextMode,
                manualOverrides: Object.assign({}, prev.estimate.manualOverrides, {
                  packageOrTier: true
                }),
                lineItems: prev.estimate.lineItems.map(function (it) {
                  if (it && it.source === "maintenance") {
                    var fixedAmt = Number(it.amount) || 0;
                    return Object.assign({}, it, {
                      hours: fixedAmt > 0 ? Math.max(0.5, Math.round((fixedAmt / card.rate) * 10) / 10) : 0
                    });
                  }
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
            var hrsInput = els.costContent.querySelector(
              '[data-est-hours="' + it.id + '"]'
            );
            if (it.source === "maintenance") {
              if (hrsInput) hrsInput.value = it.hours > 0 ? String(it.hours) : "";
            } else if (amtInput && typeof it.hours === "number" && it.hours > 0) {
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
          var nextMode = nextManualAdjMode(prev.estimate);
          return Object.assign({}, prev, {
            estimate: Object.assign({}, prev.estimate, {
              hourlyRate: val,
              priceAdjustmentMode: nextMode,
              manualOverrides: Object.assign({}, prev.estimate.manualOverrides, {
                packageOrTier: true
              }),
              lineItems: prev.estimate.lineItems.map(function (it) {
                if (it && it.source === "maintenance") {
                  var fixedAmt = Number(it.amount) || 0;
                  return Object.assign({}, it, {
                    hours: val > 0 && fixedAmt > 0 ? Math.max(0.5, Math.round((fixedAmt / val) * 10) / 10) : it.hours
                  });
                }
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
          var hrsInput = els.costContent.querySelector(
            '[data-est-hours="' + it.id + '"]'
          );
          if (it.source === "maintenance") {
            if (hrsInput) hrsInput.value = it.hours > 0 ? String(it.hours) : "";
          } else if (amtInput && typeof it.hours === "number" && it.hours > 0 && val > 0) {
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
            var nextMode = nextManualAdjMode(prev.estimate);
            return Object.assign({}, prev, {
              estimate: Object.assign({}, prev.estimate, {
                selectedTier: null,
                lineItems: keptItems,
                priceAdjustmentMode: nextMode,
                manualOverrides: Object.assign({}, prev.estimate.manualOverrides, {
                  packageOrTier: true
                })
              })
            });
          });
          renderCostView();
          return;
        }

        var items = Est.buildLineItemsForTier(
          tierId,
          cur.confirmed,
          cur.estimate.hourlyRate,
          cur.estimate.priceList
        );
        State.setState(function (prev) {
          var nextMode = nextManualAdjMode(prev.estimate);
          return Object.assign({}, prev, {
            estimate: Object.assign({}, prev.estimate, {
              selectedTier: tierId,
              lineItems: items,
              priceAdjustmentMode: nextMode,
              manualOverrides: Object.assign({}, prev.estimate.manualOverrides, {
                packageOrTier: true
              })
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
          var nextMode = nextManualAdjMode(prev.estimate);
          return Object.assign({}, prev, {
            estimate: Object.assign({}, prev.estimate, {
              priceAdjustmentMode: nextMode,
              manualOverrides: Object.assign({}, prev.estimate.manualOverrides, {
                packageOrTier: true
              }),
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

    function wireHourlyTableRows() {
      var host = document.getElementById("hourlyTableHost");
      if (!host) return;

      host.querySelectorAll("[data-est-check]").forEach(function (cb) {
        var id = cb.getAttribute("data-est-check");
        cb.addEventListener("change", function () {
          var inc = cb.checked;
          var tierBadge = document.getElementById("hourlyTierSyncedBadge");
          if (tierBadge) tierBadge.remove();
          State.setState(function (prev) {
            var nextMode = nextManualAdjMode(prev.estimate);
            return Object.assign({}, prev, {
              estimate: Object.assign({}, prev.estimate, {
                priceAdjustmentMode: nextMode,
                manualOverrides: Object.assign({}, prev.estimate.manualOverrides, {
                  packageOrTier: true
                }),
                lineItems: prev.estimate.lineItems.map(function (i) {
                  return i.id === id
                    ? Object.assign({}, i, { included: inc })
                    : i;
                })
              })
            });
          });
          var row = host.querySelector('[data-est-row="' + id + '"]');
          if (row) row.classList.toggle("excluded", !inc);
          var lbl = host.querySelector('[data-est-label="' + id + '"]');
          if (lbl) lbl.classList.toggle("excluded", !inc);
          updateCostSummaryNumbers();
        });
      });

      host.querySelectorAll("[data-est-label]").forEach(function (input) {
        var id = input.getAttribute("data-est-label");
        input.addEventListener("input", function () {
          var val = input.value;
          State.setState(function (prev) {
            return Object.assign({}, prev, {
              estimate: Object.assign({}, prev.estimate, {
                manualOverrides: Object.assign({}, prev.estimate.manualOverrides, {
                  packageOrTier: true
                }),
                lineItems: prev.estimate.lineItems.map(function (i) {
                  return i.id === id ? Object.assign({}, i, { label: val }) : i;
                })
              })
            });
          });
        });
      });

      host.querySelectorAll("[data-est-hours]").forEach(function (input) {
        var id = input.getAttribute("data-est-hours");
        input.addEventListener("input", function () {
          var hrs = Math.max(0, Number(input.value) || 0);
          var rate = Number(State.getState().estimate.hourlyRate) || 1000;
          var nextAmt = Math.round(hrs * rate);
          var tierBadge = document.getElementById("hourlyTierSyncedBadge");
          if (tierBadge) tierBadge.remove();
          State.setState(function (prev) {
            var nextMode = nextManualAdjMode(prev.estimate);
            return Object.assign({}, prev, {
              estimate: Object.assign({}, prev.estimate, {
                priceAdjustmentMode: nextMode,
                manualOverrides: Object.assign({}, prev.estimate.manualOverrides, {
                  packageOrTier: true
                }),
                lineItems: prev.estimate.lineItems.map(function (i) {
                  return i.id === id
                    ? Object.assign({}, i, { hours: hrs, amount: nextAmt })
                    : i;
                })
              })
            });
          });
          var amtInput = host.querySelector('[data-est-amount="' + id + '"]');
          if (amtInput) amtInput.value = nextAmt === 0 ? "" : String(nextAmt);
          updateCostSummaryNumbers();
        });
      });

      host.querySelectorAll("[data-est-amount]").forEach(function (input) {
        var id = input.getAttribute("data-est-amount");
        input.addEventListener("input", function () {
          var amt = Math.max(0, Number(input.value) || 0);
          var rate = Number(State.getState().estimate.hourlyRate) || 1000;
          var nextHrs = rate > 0 ? Math.round((amt / rate) * 10) / 10 : 0;
          var tierBadge = document.getElementById("hourlyTierSyncedBadge");
          if (tierBadge) tierBadge.remove();
          State.setState(function (prev) {
            var nextMode = nextManualAdjMode(prev.estimate);
            return Object.assign({}, prev, {
              estimate: Object.assign({}, prev.estimate, {
                priceAdjustmentMode: nextMode,
                manualOverrides: Object.assign({}, prev.estimate.manualOverrides, {
                  packageOrTier: true
                }),
                lineItems: prev.estimate.lineItems.map(function (i) {
                  return i.id === id
                    ? Object.assign({}, i, { amount: amt, hours: nextHrs })
                    : i;
                })
              })
            });
          });
          var hrsInput = host.querySelector('[data-est-hours="' + id + '"]');
          if (hrsInput) hrsInput.value = nextHrs === 0 ? "" : String(nextHrs);
          updateCostSummaryNumbers();
        });
      });

      host.querySelectorAll("[data-est-del]").forEach(function (btn) {
        var id = btn.getAttribute("data-est-del");
        btn.addEventListener("click", function () {
          State.setState(function (prev) {
            var nextMode = nextManualAdjMode(prev.estimate);
            return Object.assign({}, prev, {
              estimate: Object.assign({}, prev.estimate, {
                priceAdjustmentMode: nextMode,
                manualOverrides: Object.assign({}, prev.estimate.manualOverrides, {
                  packageOrTier: true
                }),
                lineItems: prev.estimate.lineItems.filter(function (i) {
                  return i.id !== id;
                })
              })
            });
          });
          renderCostView();
        });
      });
    }

    // Row checkboxes, labels, hours, amounts, deletes
    wireHourlyTableRows();


    function applyHourlyDiscountManual(nextPct) {
      var clamped = clampDiscountPct(nextPct);
      State.setState(function (prev) {
        return Object.assign({}, prev, {
          estimate: Object.assign({}, prev.estimate, {
            bargainMode: clamped > 0 ? true : prev.estimate.bargainMode,
            discountPercent: clamped,
            priceAdjustmentMode: "manual",
            manualOverrides: Object.assign({}, prev.estimate.manualOverrides, {
              discount: true
            })
          })
        });
      });
      var hrDiscInp = document.getElementById("hourlyDiscountPercentInput");
      if (hrDiscInp && hrDiscInp !== document.activeElement) {
        hrDiscInp.value = String(clamped);
      }
      var hrDiscRng = document.getElementById("hourlyDiscountRange");
      if (hrDiscRng && hrDiscRng !== document.activeElement) {
        hrDiscRng.value = String(Math.round(clamped));
      }
      els.costContent
        .querySelectorAll("[data-discount]")
        .forEach(function (b) {
          b.classList.toggle(
            "active",
            Number(b.getAttribute("data-discount")) === clamped
          );
        });
      updateCostSummaryNumbers();
    }

    document
      .getElementById("bargainModeCb")
      .addEventListener("change", function (e) {
        var enabled = e.target.checked;
        State.setState(function (prev) {
          var nextMode = nextManualAdjMode(prev.estimate);
          return Object.assign({}, prev, {
            estimate: Object.assign({}, prev.estimate, {
              bargainMode: enabled,
              priceAdjustmentMode: nextMode,
              manualOverrides: Object.assign({}, prev.estimate.manualOverrides, {
                discount: true
              })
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
          applyHourlyDiscountManual(Number(btn.getAttribute("data-discount")));
        });
      });

    var hrDiscInput = document.getElementById("hourlyDiscountPercentInput");
    var hrDiscRange = document.getElementById("hourlyDiscountRange");
    var hrDiscMinus = document.getElementById("hourlyDiscMinusBtn");
    var hrDiscPlus = document.getElementById("hourlyDiscPlusBtn");
    var resetHrDiscBtn = document.getElementById("resetHourlyDiscountBtn");

    if (hrDiscInput) {
      hrDiscInput.addEventListener("input", function () {
        applyHourlyDiscountManual(hrDiscInput.value);
      });
    }
    if (hrDiscRange) {
      hrDiscRange.addEventListener("input", function () {
        applyHourlyDiscountManual(hrDiscRange.value);
      });
    }
    if (hrDiscMinus) {
      hrDiscMinus.addEventListener("click", function () {
        var curPct = Number(State.getState().estimate.discountPercent) || 0;
        applyHourlyDiscountManual(Math.max(0, curPct - 1));
      });
    }
    if (hrDiscPlus) {
      hrDiscPlus.addEventListener("click", function () {
        var curPct = Number(State.getState().estimate.discountPercent) || 0;
        applyHourlyDiscountManual(Math.min(100, curPct + 1));
      });
    }
    if (resetHrDiscBtn) {
      resetHrDiscBtn.addEventListener("click", function () {
        applyHourlyDiscountManual(0);
      });
    }

    var useBriefBtn = document.getElementById("useBriefBudgetBtn");
    if (useBriefBtn && detectedBudget !== null) {
      useBriefBtn.addEventListener("click", function () {
        var inp = document.getElementById("targetBudgetInput");
        if (inp) inp.value = String(detectedBudget);
        var topBudgetInp = document.getElementById("clientBudgetBarInput");
        if (topBudgetInp) topBudgetInp.value = String(detectedBudget);
        State.setState(function (prev) {
          return Object.assign({}, prev, {
            estimate: Object.assign({}, prev.estimate, {
              clientTargetBudget: String(detectedBudget),
              manualOverrides: Object.assign({}, prev.estimate.manualOverrides, {
                budget: false
              }),
              syncedFromBrief: Object.assign({}, prev.estimate.syncedFromBrief, {
                budget: true
              })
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
        var syncedBadge = document.getElementById("budgetSyncedBadge");
        if (syncedBadge) syncedBadge.remove();
        State.setState(function (prev) {
          return Object.assign({}, prev, {
            estimate: Object.assign({}, prev.estimate, {
              clientTargetBudget: val,
              manualOverrides: Object.assign({}, prev.estimate.manualOverrides, {
                budget: true
              }),
              syncedFromBrief: Object.assign({}, prev.estimate.syncedFromBrief, {
                budget: false
              })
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

    var exportHourlyBtn = document.getElementById("exportSowHourlyBtn");
    if (exportHourlyBtn) {
      exportHourlyBtn.addEventListener("click", handleExportSowPdf);
    }

    var invoiceHourlyBtn = document.getElementById("downloadInvoiceHourlyBtn");
    if (invoiceHourlyBtn) {
      invoiceHourlyBtn.addEventListener("click", handleDownloadInvoicePdf);
    }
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

  function applyStitchedState(prev, baselineSnap, nextThread, stitched, keepCalOnSame, keepOverridesOnSame) {
    var latest = stitched.latest;
    var diffs = stitched.diffs || [];
    var prevEst = prev.estimate || {};

    // Always clear previous manual lock flags on brief review / thread re-audit
    // and re-sync Cost Estimate strictly: Step A (pages) -> Step B (maintenance) -> Step C (subtotal) -> Step D (discount %).
    var freshOverrides = {
      pages: false,
      maintenanceMonths: false,
      packageOrTier: false,
      discount: false,
      budget: false
    };

    var urgency = Urgency.evaluateUrgency(
      stitched.stitchedText,
      latest.missing,
      prev.urgency.manualFlag,
      prev.urgency.pulseKey
    );

    var nextCalendarEvents = keepCalOnSame ? prev.calendarEvents : [];
    var prevPl = Est.normalizePriceList(prevEst.priceList);

    // Step A: pageCount
    var nextPages = latest.pageCount;
    var nextPagesInferred = latest.pagesInferred;

    // Step B: maintenanceMonths
    var nextMaintMonths = latest.maintenanceMonths;
    var nextMaintInferred = latest.maintenanceInferred;

    var nextPl = Object.assign({}, prevPl, {
      pages: nextPages,
      pagesInferred: nextPagesInferred,
      maintenanceMonths: nextMaintMonths,
      maintenanceMonthsInferred: nextMaintInferred
    });

    var nextSyncedPages = !nextPagesInferred;
    var nextSyncedMaint = !nextMaintInferred;

    // Step C & D: Subtotal -> clientBudget discount %
    var detectedBudget = latest.budgetNumber;
    var nextClientBudget =
      detectedBudget !== null ? String(detectedBudget) : "";
    var nextSyncedBudget = detectedBudget !== null;

    var nextSelectedPackage = "standard";
    var nextSelectedTier = null;
    var nextLineItems = [];
    var nextBargainMode = false;
    var nextDiscountPercent = 0;
    var nextPriceAdjustmentMode = "none";

    if (detectedBudget !== null) {
      var pkgFit = computePackagesBudgetFit(nextPl, detectedBudget);
      nextSelectedPackage = pkgFit.chosen;

      var hourlyFit = computeHourlyTierFit(
        detectedBudget,
        latest.confirmed,
        prevEst.hourlyRate,
        nextPl
      );
      nextSelectedTier = hourlyFit.selectedTier;
      nextLineItems = hourlyFit.lineItems;

      var activeModeFit =
        prevEst.costMode === "hourly" ? hourlyFit : pkgFit;

      nextDiscountPercent = activeModeFit.discountPercent;
      nextBargainMode = activeModeFit.discountPercent > 0;
      nextPriceAdjustmentMode = "auto";
      budgetAdjustFeedback = activeModeFit.feedback;
    } else if (!nextMaintInferred || !nextPagesInferred) {
      nextSelectedPackage = "standard";
      nextSelectedTier = !nextPagesInferred
        ? Est.recommendTierForPages(nextPages)
        : "standard";
      nextLineItems = Est.buildLineItemsForTier(
        nextSelectedTier,
        latest.confirmed,
        prevEst.hourlyRate,
        nextPl
      );
      budgetAdjustFeedback = null;
    } else {
      nextSelectedPackage = "standard";
      nextSelectedTier = null;
      nextLineItems = Est.syncMaintenanceLineItem(
        Est.extractConfirmedBriefLineItems(latest.confirmed),
        nextPl,
        prevEst.hourlyRate
      );
      budgetAdjustFeedback = null;
    }

    var dl = latest.detectedDeadline || null;

    return Object.assign({}, prev, {
      rawText: stitched.stitchedText,
      analyzed: true,
      parserMode: latest.parserMode,
      readinessScore: latest.readinessScore,
      readinessLabel: latest.readinessLabel,
      confirmed: latest.confirmed,
      unclear: latest.unclear,
      missing: latest.missing,
      reviewOverrides: keepOverridesOnSame ? prev.reviewOverrides || {} : {},
      draftFields: latest.draftFields,
      deliverables: latest.deliverables,
      questions: latest.questions,
      urgency: urgency,
      estimate: Object.assign({}, prevEst, {
        selectedPackage: nextSelectedPackage,
        selectedTier: nextSelectedTier,
        priceList: nextPl,
        lineItems: nextLineItems,
        bargainMode: nextBargainMode,
        discountPercent: nextDiscountPercent,
        priceAdjustmentMode: nextPriceAdjustmentMode,
        includeBuffer: false,
        clientTargetBudget: nextClientBudget,
        manualOverrides: freshOverrides,
        syncedFromBrief: {
          pages: nextSyncedPages,
          budget: nextSyncedBudget,
          maintenanceMonths: nextSyncedMaint
        }
      }),
      calendarEvents: nextCalendarEvents,
      autoDetectedDeadlineIso: dl ? dl.isoDate : null,
      autoDetectedDeadlinePhrase: dl ? dl.rawPhrase : null,
      messageThread: nextThread,
      baselineSnapshot: baselineSnap,
      scopeDiffs: diffs
    });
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
        var baselineSnap = Diff.buildSnapshotFromResult(trimmed, result, Est, Cal);
        var baselineMsg = {
          id: State.makeId("msg"),
          index: 1,
          role: "baseline",
          text: trimmed,
          timestampIso: new Date().toISOString(),
          snapshot: baselineSnap
        };
        var nextThread = [baselineMsg];
        var stitched = Diff.stitchThread(baselineSnap, nextThread, Est, Cal);

        isFollowUpOpen = false;
        followUpDraftText = "";
        followUpVoiceErrorMsg = "";
        followUpVoiceBadgeText = "";

        State.setState(function (prev) {
          var sameRequest = prev.rawText.trim() === trimmed && prev.analyzed;
          return applyStitchedState(
            prev,
            baselineSnap,
            nextThread,
            stitched,
            sameRequest,
            sameRequest
          );
        });

        showToast("Brief reviewed & saved as Original Request.");
      })
      .finally(function () {
        isAnalyzing = false;
        renderAll();
      });
  }

  function appendFollowUpMessage(followUpRawText) {
    var trimmed = (followUpRawText || "").trim();
    if (!trimmed) {
      showToast("Enter or record a follow-up message first.");
      return;
    }

    isFollowUpSubmitting = true;
    renderThreadAndDiffPanel(State.getState());

    Parser.analyzeRequest(trimmed)
      .then(function (fuResult) {
        var cur = State.getState();
        var existingThread =
          Array.isArray(cur.messageThread) && cur.messageThread.length > 0
            ? cur.messageThread.slice()
            : [
                {
                  id: State.makeId("msg"),
                  index: 1,
                  role: "baseline",
                  text: cur.rawText || "",
                  timestampIso: new Date().toISOString(),
                  snapshot:
                    cur.baselineSnapshot ||
                    Diff.buildSnapshotFromResult(cur.rawText || "", cur, Est, Cal)
                }
              ];

        var baselineSnap =
          cur.baselineSnapshot || existingThread[0].snapshot;
        var fuSnap = Diff.buildSnapshotFromResult(trimmed, fuResult, Est, Cal);
        var nextMsg = {
          id: State.makeId("msg"),
          index: existingThread.length + 1,
          role: "followup",
          text: trimmed,
          timestampIso: new Date().toISOString(),
          snapshot: fuSnap
        };
        var nextThread = existingThread.concat([nextMsg]);
        var stitched = Diff.stitchThread(baselineSnap, nextThread, Est, Cal);

        followUpDraftText = "";
        isFollowUpOpen = false;
        followUpVoiceErrorMsg = "";

        State.setState(function (prev) {
          return applyStitchedState(
            prev,
            baselineSnap,
            nextThread,
            stitched,
            true,
            false
          );
        });

        var diffCount = (stitched.diffs || []).length;
        showToast(
          diffCount > 0
            ? "Follow-up added (" + diffCount + (diffCount === 1 ? " scope change detected)." : " scope changes detected).")
            : "Client follow-up added to thread."
        );
      })
      .finally(function () {
        isFollowUpSubmitting = false;
        renderAll();
      });
  }

  function deleteThreadFollowUp(msgId) {
    if (!msgId) return;
    var cur = State.getState();
    var existing = Array.isArray(cur.messageThread) ? cur.messageThread : [];
    if (existing.length <= 1) return;

    var filtered = existing
      .filter(function (m, idx) {
        return idx === 0 || m.id !== msgId;
      })
      .map(function (m, idx) {
        return Object.assign({}, m, { index: idx + 1 });
      });

    var baselineSnap =
      cur.baselineSnapshot || (filtered[0] && filtered[0].snapshot);
    var stitched = Diff.stitchThread(baselineSnap, filtered, Est, Cal);

    State.setState(function (prev) {
      return applyStitchedState(
        prev,
        baselineSnap,
        filtered,
        stitched,
        true,
        false
      );
    });
    renderAll();
    showToast("Removed follow-up message and re-audited thread.");
  }

  function resetThreadToBaseline() {
    var cur = State.getState();
    var existing = Array.isArray(cur.messageThread) ? cur.messageThread : [];
    if (existing.length <= 1) return;

    var baseOnly = [Object.assign({}, existing[0], { index: 1 })];
    var baselineSnap = cur.baselineSnapshot || baseOnly[0].snapshot;
    var stitched = Diff.stitchThread(baselineSnap, baseOnly, Est, Cal);

    isFollowUpOpen = false;
    followUpDraftText = "";
    followUpVoiceErrorMsg = "";
    followUpVoiceBadgeText = "";

    State.setState(function (prev) {
      return applyStitchedState(
        prev,
        baselineSnap,
        baseOnly,
        stitched,
        true,
        false
      );
    });
    renderAll();
    showToast("Cleared follow-ups and reverted to original request.");
  }

  function applyFollowUpVoiceText(result) {
    var spoken = result && result.text ? String(result.text).trim() : "";
    if (!spoken) {
      followUpVoiceErrorMsg = "No spoken words were detected in the audio.";
      return;
    }
    followUpDraftText = followUpDraftText
      ? followUpDraftText.trim() + "\n" + spoken
      : spoken;
    if (result.badgeLabel) {
      followUpVoiceBadgeText = result.badgeLabel;
    }
    followUpVoiceErrorMsg = "";
    var fuInp = document.getElementById("followUpInput");
    if (fuInp) {
      fuInp.value = followUpDraftText;
    }
  }

  var followUpVoiceRecorder = Voice
    ? Voice.createRecorderController({
        onTick: function (seconds) {
          followUpRecordSeconds = seconds;
          var btn = document.getElementById("followUpRecordBtn");
          if (btn && followUpVoiceRecorder && followUpVoiceRecorder.isRecording()) {
            var timerEl = btn.querySelector(".voice-rec-timer");
            if (timerEl) {
              timerEl.textContent = Voice.formatTimer(seconds);
            }
          }
        },
        onUnexpectedError: function (err) {
          followUpVoiceErrorMsg =
            (err && err.message) || "Recording stopped unexpectedly.";
          renderThreadAndDiffPanel(State.getState());
        }
      })
    : null;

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
    if (voiceRecorder && voiceRecorder.isRecording()) {
      voiceRecorder.cancel();
    }
    if (followUpVoiceRecorder && followUpVoiceRecorder.isRecording()) {
      followUpVoiceRecorder.cancel();
    }
    isFollowUpOpen = false;
    followUpDraftText = "";
    followUpVoiceErrorMsg = "";
    followUpVoiceBadgeText = "";
    resetVoiceButtons();
    clearVoiceError();
    hideVoiceStatusBadge();
    State.resetState();
    budgetAdjustFeedback = null;
    selectedCalendarDate = Cal.getTodayIso();
    els.sampleSelect.value = "";
    els.rawInput.value = "";
    renderAll();
    els.rawInput.focus();
    showToast("Started a new brief.");
  });

  // ---------- VOICE INPUT & AUDIO TRANSCRIPTION ----------

  var isTranscribing = false;
  var defaultRecordBtnHtml = els.recordVoiceBtn ? els.recordVoiceBtn.innerHTML : "";
  var defaultUploadBtnHtml = els.uploadAudioBtn ? els.uploadAudioBtn.innerHTML : "";

  function showVoiceError(msg) {
    if (!els.voiceInlineError) return;
    els.voiceInlineError.textContent = msg || "Voice transcription failed.";
    els.voiceInlineError.classList.remove("hidden");
  }

  function clearVoiceError() {
    if (!els.voiceInlineError) return;
    els.voiceInlineError.textContent = "";
    els.voiceInlineError.classList.add("hidden");
  }

  function showVoiceStatusBadge(label) {
    if (!els.voiceStatusBadge || !label) return;
    els.voiceStatusBadge.textContent = label;
    els.voiceStatusBadge.classList.remove("hidden");
  }

  function hideVoiceStatusBadge() {
    if (!els.voiceStatusBadge) return;
    els.voiceStatusBadge.textContent = "";
    els.voiceStatusBadge.classList.add("hidden");
  }

  function setRecordingButtonState(seconds) {
    if (!els.recordVoiceBtn) return;
    var timerText = Voice ? Voice.formatTimer(seconds) : "00:00";
    els.recordVoiceBtn.classList.add("recording");
    els.recordVoiceBtn.setAttribute("aria-pressed", "true");
    els.recordVoiceBtn.innerHTML =
      '<span class="voice-rec-dot" aria-hidden="true"></span>' +
      "<span>Stop &amp; Transcribe</span>" +
      '<span class="voice-rec-timer">' +
      esc(timerText) +
      "</span>";
    if (els.uploadAudioBtn) els.uploadAudioBtn.disabled = true;
  }

  function resetVoiceButtons() {
    if (els.recordVoiceBtn) {
      els.recordVoiceBtn.classList.remove("recording");
      els.recordVoiceBtn.setAttribute("aria-pressed", "false");
      els.recordVoiceBtn.disabled = false;
      els.recordVoiceBtn.innerHTML = defaultRecordBtnHtml;
    }
    if (els.uploadAudioBtn) {
      els.uploadAudioBtn.disabled = false;
      els.uploadAudioBtn.innerHTML = defaultUploadBtnHtml;
    }
  }

  function applyTranscribedText(result) {
    var spoken = result && result.text ? String(result.text).trim() : "";
    if (!spoken) {
      showVoiceError("No spoken words were detected in the audio.");
      return;
    }

    var existing = (els.rawInput.value || "").trim();
    var combined = existing ? existing + "\n" + spoken : spoken;
    els.rawInput.value = combined;
    els.rawInput.dispatchEvent(new Event("input"));

    if (result.badgeLabel) {
      showVoiceStatusBadge(result.badgeLabel);
    }
    clearVoiceError();
    runAnalysis(combined);
  }

  var voiceRecorder = Voice
    ? Voice.createRecorderController({
        onTick: function (seconds) {
          if (voiceRecorder && voiceRecorder.isRecording()) {
            setRecordingButtonState(seconds);
          }
        },
        onUnexpectedError: function (err) {
          resetVoiceButtons();
          showVoiceError((err && err.message) || "Recording stopped unexpectedly.");
        }
      })
    : null;

  if (els.recordVoiceBtn && voiceRecorder) {
    els.recordVoiceBtn.addEventListener("click", function () {
      if (isTranscribing) return;
      clearVoiceError();

      if (!voiceRecorder.isRecording()) {
        els.recordVoiceBtn.disabled = true;
        voiceRecorder
          .start()
          .then(function () {
            els.recordVoiceBtn.disabled = false;
            setRecordingButtonState(0);
          })
          .catch(function (err) {
            resetVoiceButtons();
            showVoiceError((err && err.message) || "Could not start recording.");
          });
      } else {
        isTranscribing = true;
        els.recordVoiceBtn.disabled = true;
        els.recordVoiceBtn.classList.remove("recording");
        els.recordVoiceBtn.setAttribute("aria-pressed", "false");
        els.recordVoiceBtn.innerHTML = "<span>Transcribing…</span>";

        voiceRecorder
          .stop()
          .then(function (result) {
            applyTranscribedText(result);
          })
          .catch(function (err) {
            showVoiceError(
              (err && err.message) || "Could not transcribe recording."
            );
          })
          .finally(function () {
            isTranscribing = false;
            resetVoiceButtons();
          });
      }
    });
  }

  if (els.uploadAudioBtn && els.audioUploadInput && Voice) {
    els.uploadAudioBtn.addEventListener("click", function () {
      if (isTranscribing || (voiceRecorder && voiceRecorder.isRecording())) return;
      clearVoiceError();
      els.audioUploadInput.value = "";
      els.audioUploadInput.click();
    });

    els.audioUploadInput.addEventListener("change", function () {
      var file = els.audioUploadInput.files && els.audioUploadInput.files[0];
      if (!file) return;

      var validationErr = Voice.validateAudioFile(file);
      if (validationErr) {
        showVoiceError(validationErr);
        return;
      }

      isTranscribing = true;
      if (els.recordVoiceBtn) els.recordVoiceBtn.disabled = true;
      els.uploadAudioBtn.disabled = true;
      els.uploadAudioBtn.innerHTML = "<span>Transcribing…</span>";

      Voice.transcribeAudioBlob(file, file.name)
        .then(function (result) {
          applyTranscribedText(result);
        })
        .catch(function (err) {
          showVoiceError(
            (err && err.message) || "Could not transcribe the uploaded audio file."
          );
        })
        .finally(function () {
          isTranscribing = false;
          resetVoiceButtons();
        });
    });
  }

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
