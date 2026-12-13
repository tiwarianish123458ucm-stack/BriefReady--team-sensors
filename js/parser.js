(function (global) {
  "use strict";

  var VAGUE_LEXICON = [
    {
      regex: /\bmodern\b/i,
      term: "modern",
      note: "Subjective aesthetic term. Needs visual references or specific design direction."
    },
    {
      regex: /\bclean\b/i,
      term: "clean",
      note: "Subjective layout preference. Clarify spacing, minimalism, or brand style."
    },
    {
      regex: /\bsimple\b/i,
      term: "simple",
      note: "Ambiguous scope boundary. 'Simple' to a client may still require complex backend workflows."
    },
    {
      regex: /\basap\b/i,
      term: "ASAP",
      note: "Timeline / deadline: No concrete target date. Needs an exact calendar deadline and rush fee confirmation."
    },
    {
      regex: /\bquick(?:ly)?\b/i,
      term: "quick",
      note: "Timeline / deadline: Subjective speed expectation. Clarify exact delivery date and review turnaround."
    },
    {
      regex: /\bjaldi\b/i,
      term: "jaldi",
      note: "Timeline / deadline: Rush wording detected. Confirm an exact calendar date and whether expedited turnaround applies."
    },
    {
      regex: /\burgent(?:ly)?\b/i,
      term: "urgent",
      note: "Timeline / deadline: Rush request detected. Confirm upfront asset readiness and expedited fee."
    },
    {
      regex: /\b(?:rush|immediately|48\s*hours?|24\s*hours?|this\s+weekend)\b/i,
      term: "rush timeline",
      note: "Timeline / deadline: Short turnaround wording detected. Confirm exact delivery date and review windows before kickoff."
    },
    {
      regex: /\blike\s+zomato\b/i,
      term: "like Zomato",
      note: "Massive scope trap. Zomato includes live tracking, payments, rider apps, and restaurant dashboards."
    },
    {
      regex: /\bnext\s+fri(?:day)?\b/i,
      term: "next Friday",
      note: "Relative date — auto-pinned provisionally on calendar; confirm the exact calendar date & timezone with the client."
    },
    {
      regex: /\bthis\s+fri(?:day)?\b/i,
      term: "this Friday",
      note: "Relative date — auto-pinned provisionally on calendar; confirm the exact calendar date & timezone with the client."
    },
    {
      regex: /\b(?:tmrw|tmr)\b/i,
      term: "tmrw",
      note: "Timeline / deadline: Provisionally pinned to tomorrow — confirm exact date, timezone, and rush fee."
    },
    {
      regex: /\beod\b/i,
      term: "EOD",
      note: "Timeline / deadline: Provisionally pinned to today — confirm exact cutoff hour, timezone, and rush turnaround."
    },
    {
      regex: /\bbasic\s+seo\b/i,
      term: "basic SEO",
      note: "Undefined deliverable. Clarify if this means meta tags/sitemap only or keyword research/copywriting."
    }
  ];

  var externalProvider = null;

  /**
   * Registers an optional async parser provider (e.g. Phase 3 AI engine).
   * Falls back automatically to `runOfflineParser` if unset or on error.
   */
  function registerParserProvider(provider) {
    externalProvider = typeof provider === "function" ? provider : null;
  }

  function hasExternalParserProvider() {
    return externalProvider !== null;
  }

  function extractQuote(text, regex) {
    var match = text.match(regex);
    return match ? match[0].trim() : null;
  }

  /**
   * Strict anti-hallucination offline deterministic parser (active engine).
   * Never invents unstated facts; every confirmed requirement includes
   * an exact verbatim quote from the source request.
   */
  function runOfflineParser(rawText) {
    var makeId = global.BriefState.makeId;
    var cal = global.BriefCalendar;

    var text = (rawText || "").trim();
    var confirmed = [];
    var unclear = [];
    var missing = [];

    var pillarsConfirmed = 0;

    // 1. Scope / Pages / Screens
    var pageCountMatch = text.match(
      /\b((?:\d+(?:\s*[-–]\s*\d+)?|single|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\s*-?\s*(?:page[s]?|screen[s]?)\s*(?:portfolio\s*)?(?:site|website|app)?(?:\s*\([^)]+\))?)/i
    );
    var websiteForMatch = text.match(
      /\b((?:website|site|app)\s+for\s+(?:my|our)\s+[a-z0-9\s]+?)(?=\s+(?:asap|by|should|keep|built|\.|,|$))/i
    );

    var scopePagesValue = "To be confirmed";
    if (pageCountMatch) {
      var pageQuote = pageCountMatch[1].trim();
      confirmed.push({ label: "Scope / Pages", value: pageQuote, quote: pageQuote });
      scopePagesValue = pageQuote;
      pillarsConfirmed += 1;
    } else if (websiteForMatch) {
      var siteQuote = websiteForMatch[1].trim();
      confirmed.push({ label: "Project Type", value: siteQuote, quote: siteQuote });
      scopePagesValue = siteQuote + " (page/screen count to be confirmed)";
      missing.push({
        item: "Exact page or screen count",
        reason: "Project type is mentioned, but the number of pages/screens is not specified."
      });
    } else {
      missing.push({
        item: "Scope / Page count",
        reason: "No pages, screens, or deliverables list was provided."
      });
    }

    // 2. Features
    var featureMatches = [];
    var mobileMatch = extractQuote(text, /\bwork on phones\b/i);
    if (mobileMatch) {
      featureMatches.push({ label: "Responsive / Mobile support", quote: mobileMatch });
    }

    var layoutSeoMatch = extractQuote(text, /\bhandle layout and basic SEO\b/i);
    if (layoutSeoMatch) {
      featureMatches.push({ label: "Layout & basic SEO", quote: layoutSeoMatch });
    }

    var coreFeaturesValue = "To be confirmed";
    if (featureMatches.length > 0) {
      featureMatches.forEach(function (f) {
        confirmed.push({
          label: "Feature / Responsibility",
          value: f.label,
          quote: f.quote
        });
      });
      coreFeaturesValue = featureMatches
        .map(function (f) {
          return f.label;
        })
        .join(", ");
      pillarsConfirmed += 1;
    } else {
      missing.push({
        item: "Core features & functionality",
        reason: "No specific user flows, integrations, or technical features were stated."
      });
    }

    // 3. Content Owner
    var contentMatch = extractQuote(text, /\b(?:we|client)\s+will\s+provide\s+text\b/i);
    var contentOwnerValue = "To be confirmed";
    if (contentMatch) {
      confirmed.push({
        label: "Content Owner",
        value: "Client provides text copy",
        quote: contentMatch
      });
      contentOwnerValue = "Client provides text (images/media to be confirmed)";
      pillarsConfirmed += 1;
    } else {
      missing.push({
        item: "Content & asset provider",
        reason: "Not stated who will supply copy, images, logo, or product data."
      });
    }

    // 4. Target Deadline (Dec 20, 20 Dec, 12/20/2026, 2026-12-20, January 5 + today/tomorrow/next Friday)
    var explicitDates = cal.extractExplicitDateMatches(text);
    var detectedDeadline = cal.extractDeadlineFromText(text);

    var targetDeadlineValue = "To be confirmed";
    if (explicitDates.length > 0) {
      var primary = explicitDates[0];
      var readableExplicit = cal.formatReadableDate(primary.isoDate);
      confirmed.push({
        label: "Target Deadline",
        value: readableExplicit + " (explicit)",
        quote: primary.rawPhrase
      });
      targetDeadlineValue = readableExplicit;
      pillarsConfirmed += 1;
    } else if (detectedDeadline && detectedDeadline.isRelative) {
      var readableRel = cal.formatReadableDate(detectedDeadline.isoDate);
      targetDeadlineValue =
        detectedDeadline.rawPhrase + " → " + readableRel + " (confirm date)";
      missing.push({
        item: "Target deadline (exact date confirmation)",
        reason:
          'Client wrote "' +
          detectedDeadline.rawPhrase +
          '". Provisionally pinned to ' +
          readableRel +
          " — confirm exact date and timezone."
      });
    } else {
      missing.push({
        item: "Target deadline (exact date)",
        reason: "No concrete calendar date was provided."
      });
    }

    // 5. Definition of Done
    missing.push({
      item: "Definition of Done / Launch criteria",
      reason: "No acceptance criteria, hosting/deployment target, or sign-off process was stated."
    });

    // Budget / Price Adjustment Request (tracked in Confirmed / Missing Decisions & Draft Brief)
    var budgetRegexMatch = text.match(
      /(?:^|[\s,(])((?:(?:budget(?:\s+(?:is|of|around|about|approx\.?|under|max))?|around|about|approx\.?|under|max)\s+)?(?:[₹$€£]\s?\d[\d,]*(?:\.\d+)?\s*(?:lakhs?|lacs?|k)?|\d[\d,]*(?:\.\d+)?\s*(?:lakhs?|lacs?|k|rupees?|inr|rs\.?|usd|dollars?)|(?:rs\.?|rupees?|inr|usd)\s?\d[\d,]*(?:\.\d+)?(?:\s*(?:lakhs?|lacs?|k))?)|(?:budget(?:\s+(?:is|of|around|about|approx\.?|under|max))?)\s+\d[\d,]*(?:\.\d+)?)(?=$|[\s.,;!?)\]])/i
    );
    var adjDetected =
      global.BriefEstimator && global.BriefEstimator.detectPriceAdjustmentRequest
        ? global.BriefEstimator.detectPriceAdjustmentRequest(text)
        : { amount: null, phrase: null, isNegotiation: false };
    var budgetMatch = budgetRegexMatch ? budgetRegexMatch[1].trim() : null;
    if (!budgetMatch && adjDetected.phrase) {
      budgetMatch = adjDetected.phrase;
    }
    var budgetNumber =
      budgetMatch && global.BriefEstimator
        ? global.BriefEstimator.parseDetectedBudget(budgetMatch)
        : null;
    if (budgetNumber === null && adjDetected.amount !== null) {
      budgetNumber = adjDetected.amount;
    }
    var budgetValue = "To be confirmed";
    if (budgetMatch) {
      confirmed.push({ label: "Budget", value: budgetMatch, quote: budgetMatch });
      budgetValue = budgetMatch;
    } else if (budgetNumber !== null) {
      budgetValue = global.BriefEstimator.formatINR(budgetNumber);
    } else {
      missing.push({
        item: "Budget range",
        reason: "No budget or pricing expectation was stated."
      });
    }

    // Post-launch Maintenance / Support duration (English / Hinglish / Bengali)
    var maintInfo =
      global.BriefEstimator && global.BriefEstimator.detectMaintenanceMonths
        ? global.BriefEstimator.detectMaintenanceMonths(text)
        : { months: 12, inferred: true, phrase: null };
    if (!maintInfo.inferred && maintInfo.phrase) {
      var maintMonthWord = maintInfo.months === 1 ? "month" : "months";
      confirmed.push({
        label: "Maintenance / Support",
        value: maintInfo.months + " " + maintMonthWord,
        quote: maintInfo.phrase
      });
    }

    // Unclear / Vague Terms
    VAGUE_LEXICON.forEach(function (entry) {
      var quote = extractQuote(text, entry.regex);
      if (quote) {
        unclear.push({
          term: entry.term,
          quote: quote,
          note: entry.note
        });
      }
    });

    // Readiness Score (out of 5 core pillars)
    var readinessScore = Math.round((pillarsConfirmed / 5) * 100);
    var riskText = "High Risk of Scope Creep";
    if (readinessScore >= 80) riskText = "Ready for Kickoff";
    else if (readinessScore >= 40) riskText = "Moderate Risk — Clarify Gaps";

    // Deliverables Checklist (strictly grounded)
    var deliverables = [];
    if (confirmed.length > 0) {
      confirmed.forEach(function (c) {
        if (c.label !== "Budget" && c.label !== "Target Deadline") {
          deliverables.push({
            id: makeId("deliv"),
            text: c.label + ": " + c.value,
            done: false
          });
        }
      });
    }
    if (deliverables.length === 0) {
      deliverables.push({
        id: makeId("deliv"),
        text: "Confirm exact page/screen list and core features before starting",
        done: false
      });
    }
    deliverables.push({
      id: makeId("deliv"),
      text: "Client sign-off on final brief & Definition of Done (To be confirmed)",
      done: false
    });

    // Prioritized Client Questions (3-5 concise, polite questions)
    var questions = [];
    if (
      unclear.some(function (u) {
        return u.term === "like Zomato";
      })
    ) {
      questions.push(
        "You mentioned 'like Zomato' — which specific features are essential for v1 (e.g., menu browsing, online ordering, payments, or live delivery tracking)?"
      );
    }
    if (
      scopePagesValue === "To be confirmed" ||
      scopePagesValue.indexOf("to be confirmed") !== -1
    ) {
      questions.push(
        "How many pages or screens do you need in total, and what should each page include?"
      );
    }
    if (
      contentOwnerValue === "To be confirmed" ||
      contentOwnerValue.indexOf("to be confirmed") !== -1
    ) {
      questions.push(
        "Will you be providing all final text, images, and branding assets, or should we include content/photography in the scope?"
      );
    }
    if (
      targetDeadlineValue === "To be confirmed" ||
      (detectedDeadline && detectedDeadline.isRelative)
    ) {
      questions.push(
        detectedDeadline && detectedDeadline.isRelative
          ? 'You mentioned "' +
              detectedDeadline.rawPhrase +
              '" — can you confirm if ' +
              cal.formatReadableDate(detectedDeadline.isoDate) +
              " is the exact target launch date (and timezone)?"
          : "What is your exact target launch date, and are there any hard external deadlines we should plan around?"
      );
    }
    if (budgetValue === "To be confirmed") {
      questions.push(
        "Do you have an estimated budget range in mind so we can recommend the right scope?"
      );
    }
    if (questions.length < 3) {
      questions.push(
        "What does 'done' look like for launch (e.g., deployed to your domain, mobile-tested, and final sign-off)?"
      );
    }

    return {
      parserMode: "offline",
      readinessScore: readinessScore,
      readinessLabel: readinessScore + "% Ready — " + riskText,
      confirmed: confirmed,
      unclear: unclear,
      missing: missing,
      draftFields: {
        projectType: websiteForMatch
          ? websiteForMatch[1].trim()
          : pageCountMatch
            ? "Website / Portfolio"
            : "To be confirmed",
        scopePages: scopePagesValue,
        coreFeatures: coreFeaturesValue,
        contentOwner: contentOwnerValue,
        targetDeadline: targetDeadlineValue,
        budget: budgetValue,
        definitionOfDone: "To be confirmed"
      },
      deliverables: deliverables,
      questions: questions.slice(0, 5),
      budgetNumber: budgetNumber,
      isNegotiationRequest: Boolean(adjDetected.isNegotiation),
      maintenanceMonths: !maintInfo.inferred ? maintInfo.months : null,
      detectedDeadline: detectedDeadline
    };
  }

  var AI_REQUEST_TIMEOUT_MS = 12000;

  /**
   * Finds the exact verbatim substring inside `rawText` (case-insensitive fallback)
   * so inline green/amber highlights stay strictly grounded in the client's message.
   */
  function findExactVerbatimQuote(rawText, candidate) {
    if (!rawText || typeof candidate !== "string") return null;
    var trimmed = candidate.trim();
    if (!trimmed) return null;
    var directIdx = rawText.indexOf(trimmed);
    if (directIdx !== -1) {
      return rawText.slice(directIdx, directIdx + trimmed.length);
    }
    var lowerIdx = rawText.toLowerCase().indexOf(trimmed.toLowerCase());
    if (lowerIdx !== -1) {
      return rawText.slice(lowerIdx, lowerIdx + trimmed.length);
    }
    return null;
  }

  function cleanFieldString(val) {
    if (typeof val !== "string") return "To be confirmed";
    var trimmed = val.trim();
    return trimmed ? trimmed : "To be confirmed";
  }

  function isConfirmedField(val) {
    return (
      typeof val === "string" &&
      val.trim().length > 0 &&
      !/^to be confirmed$/i.test(val.trim())
    );
  }

  /**
   * Validates and normalizes AI JSON against `BriefState` schema and strict
   * anti-hallucination rules (every quote must exist verbatim in `rawText`).
   */
  function normalizeAiResult(rawPayload, rawText, providerName) {
    if (!rawPayload || typeof rawPayload !== "object") {
      throw new Error("Invalid AI payload");
    }

    var makeId = global.BriefState.makeId;
    var cal = global.BriefCalendar;
    var text = (rawText || "").trim();

    var confirmed = [];
    var seenConfirmed = {};
    if (Array.isArray(rawPayload.confirmed)) {
      rawPayload.confirmed.forEach(function (item) {
        if (!item || typeof item !== "object") return;
        var label = typeof item.label === "string" ? item.label.trim() : "";
        var value = typeof item.value === "string" ? item.value.trim() : "";
        var quote = findExactVerbatimQuote(text, item.quote);
        if (!label || !value || !quote) return;
        var key = (label + "|" + quote).toLowerCase();
        if (seenConfirmed[key]) return;
        seenConfirmed[key] = true;
        confirmed.push({ label: label, value: value, quote: quote });
      });
    }

    var unclear = [];
    var seenUnclear = {};
    if (Array.isArray(rawPayload.unclear)) {
      rawPayload.unclear.forEach(function (item) {
        if (!item || typeof item !== "object") return;
        var term = typeof item.term === "string" ? item.term.trim() : "";
        var note = typeof item.note === "string" ? item.note.trim() : "";
        var quote = findExactVerbatimQuote(text, item.quote);
        if (!quote) return;
        var key = quote.toLowerCase();
        if (seenUnclear[key]) return;
        seenUnclear[key] = true;
        unclear.push({
          term: term || quote,
          quote: quote,
          note: note || "Clarify this ambiguous phrase with the client before starting."
        });
      });
    }

    var missing = [];
    if (Array.isArray(rawPayload.missing)) {
      rawPayload.missing.forEach(function (item) {
        if (!item || typeof item !== "object") return;
        var label = typeof item.item === "string" ? item.item.trim() : "";
        var reason = typeof item.reason === "string" ? item.reason.trim() : "";
        if (!label) return;
        missing.push({
          item: label,
          reason: reason || "Not explicitly stated in the client's message."
        });
      });
    }

    var df =
      rawPayload.draftFields && typeof rawPayload.draftFields === "object"
        ? rawPayload.draftFields
        : {};

    var draftFields = {
      projectType: cleanFieldString(df.projectType),
      scopePages: cleanFieldString(df.scopePages),
      coreFeatures: cleanFieldString(df.coreFeatures),
      contentOwner: cleanFieldString(df.contentOwner),
      targetDeadline: cleanFieldString(df.targetDeadline),
      budget: cleanFieldString(df.budget),
      definitionOfDone: cleanFieldString(df.definitionOfDone)
    };

    // Reconcile deadline strictly with deterministic smart 2026/2027 rollover detector
    var localDeadline = cal.extractDeadlineFromText(text);
    var detectedDeadline = null;
    if (localDeadline) {
      detectedDeadline = localDeadline;
      if (!isConfirmedField(draftFields.targetDeadline)) {
        var readableLocal = cal.formatReadableDate(localDeadline.isoDate);
        draftFields.targetDeadline = localDeadline.isRelative
          ? localDeadline.rawPhrase + " → " + readableLocal + " (confirm date)"
          : readableLocal;
      }
    } else if (
      rawPayload.detectedDeadline &&
      typeof rawPayload.detectedDeadline === "object" &&
      typeof rawPayload.detectedDeadline.isoDate === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(rawPayload.detectedDeadline.isoDate)
    ) {
      var verifiedPhrase = findExactVerbatimQuote(
        text,
        rawPayload.detectedDeadline.rawPhrase
      );
      if (verifiedPhrase) {
        detectedDeadline = {
          isoDate: rawPayload.detectedDeadline.isoDate,
          rawPhrase: verifiedPhrase,
          isRelative: Boolean(rawPayload.detectedDeadline.isRelative)
        };
        if (!isConfirmedField(draftFields.targetDeadline)) {
          var readableAi = cal.formatReadableDate(detectedDeadline.isoDate);
          draftFields.targetDeadline = detectedDeadline.isRelative
            ? verifiedPhrase + " → " + readableAi + " (confirm date)"
            : readableAi;
        }
      }
    }

    var aiAdjDetected =
      global.BriefEstimator && global.BriefEstimator.detectPriceAdjustmentRequest
        ? global.BriefEstimator.detectPriceAdjustmentRequest(text)
        : { amount: null, phrase: null, isNegotiation: false };

    var budgetNumber = null;
    if (
      typeof rawPayload.budgetNumber === "number" &&
      Number.isFinite(rawPayload.budgetNumber) &&
      rawPayload.budgetNumber > 0
    ) {
      budgetNumber = Math.round(rawPayload.budgetNumber);
    } else if (global.BriefEstimator) {
      budgetNumber = global.BriefEstimator.parseDetectedBudget(draftFields.budget);
      if (budgetNumber === null) {
        for (var ci = 0; ci < confirmed.length; ci++) {
          if (/budget/i.test(confirmed[ci].label)) {
            budgetNumber = global.BriefEstimator.parseDetectedBudget(
              confirmed[ci].value || confirmed[ci].quote
            );
            if (budgetNumber !== null) break;
          }
        }
      }
      if (budgetNumber === null && aiAdjDetected.amount !== null) {
        budgetNumber = aiAdjDetected.amount;
      }
    }

    var maintenanceMonths = null;
    if (
      typeof rawPayload.maintenanceMonths === "number" &&
      Number.isFinite(rawPayload.maintenanceMonths) &&
      rawPayload.maintenanceMonths >= 0
    ) {
      maintenanceMonths = Math.max(
        0,
        Math.min(60, Math.round(rawPayload.maintenanceMonths))
      );
    } else if (
      global.BriefEstimator &&
      global.BriefEstimator.detectMaintenanceMonths
    ) {
      var aiMaint = global.BriefEstimator.detectMaintenanceMonths(text);
      if (!aiMaint.inferred) {
        maintenanceMonths = aiMaint.months;
      }
    }

    var deliverables = [];
    if (Array.isArray(rawPayload.deliverables)) {
      rawPayload.deliverables.forEach(function (item) {
        var dText =
          typeof item === "string"
            ? item.trim()
            : item && typeof item.text === "string"
              ? item.text.trim()
              : "";
        if (dText) {
          deliverables.push({
            id: makeId("deliv"),
            text: dText,
            done: false
          });
        }
      });
    }
    if (deliverables.length === 0) {
      deliverables.push({
        id: makeId("deliv"),
        text: "Confirm exact page/screen list and core features before starting",
        done: false
      });
    }

    var questions = [];
    if (Array.isArray(rawPayload.questions)) {
      rawPayload.questions.forEach(function (q) {
        if (typeof q === "string" && q.trim()) {
          questions.push(q.trim());
        }
      });
    }
    if (questions.length === 0) {
      var fallback = runOfflineParser(text);
      questions = fallback.questions;
    }

    // Readiness score across the 5 core brief pillars
    var pillarsConfirmed = 0;
    if (
      isConfirmedField(draftFields.scopePages) &&
      draftFields.scopePages.toLowerCase().indexOf("to be confirmed") === -1
    ) {
      pillarsConfirmed += 1;
    }
    if (isConfirmedField(draftFields.coreFeatures)) pillarsConfirmed += 1;
    if (isConfirmedField(draftFields.contentOwner)) pillarsConfirmed += 1;
    if (detectedDeadline && !detectedDeadline.isRelative) pillarsConfirmed += 1;
    if (isConfirmedField(draftFields.definitionOfDone)) pillarsConfirmed += 1;

    var readinessScore = Math.round((pillarsConfirmed / 5) * 100);
    var riskText = "High Risk of Scope Creep";
    if (readinessScore >= 80) riskText = "Ready for Kickoff";
    else if (readinessScore >= 40) riskText = "Moderate Risk — Clarify Gaps";

    return {
      parserMode: providerName || "ai",
      readinessScore: readinessScore,
      readinessLabel: readinessScore + "% Ready — " + riskText,
      confirmed: confirmed,
      unclear: unclear,
      missing: missing,
      draftFields: draftFields,
      deliverables: deliverables,
      questions: questions.slice(0, 5),
      budgetNumber: budgetNumber,
      isNegotiationRequest: Boolean(aiAdjDetected.isNegotiation),
      maintenanceMonths: maintenanceMonths,
      detectedDeadline: detectedDeadline
    };
  }

  /**
   * Calls the server-side `/api/analyze` route (Gemini `gemini-3.5-flash-lite` primary,
   * Groq `openai/gpt-oss-120b` secondary). Immediately falls back to
   * `runOfflineParser(rawText)` when opened via `file://`, if no API key is configured,
   * or on network error / timeout.
   */
  function runGeminiParser(rawText) {
    var text = (rawText || "").trim();
    if (!text) {
      return Promise.resolve(runOfflineParser(rawText));
    }

    // Preserve instant zero-error offline execution when opened directly via file://
    if (
      typeof window === "undefined" ||
      !window.location ||
      window.location.protocol === "file:" ||
      typeof fetch !== "function"
    ) {
      return Promise.resolve(runOfflineParser(text));
    }

    var controller =
      typeof AbortController === "function" ? new AbortController() : null;
    var timer = controller
      ? setTimeout(function () {
          controller.abort();
        }, AI_REQUEST_TIMEOUT_MS)
      : null;

    var todayIso =
      global.BriefCalendar && typeof global.BriefCalendar.getTodayIso === "function"
        ? global.BriefCalendar.getTodayIso()
        : undefined;

    return fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rawText: text, todayIso: todayIso }),
      signal: controller ? controller.signal : undefined
    })
      .then(function (res) {
        if (!res.ok) {
          throw new Error("AI endpoint HTTP " + res.status);
        }
        return res.json();
      })
      .then(function (envelope) {
        if (!envelope || envelope.fallback || !envelope.data) {
          throw new Error("Fallback requested by server");
        }
        return normalizeAiResult(envelope.data, text, envelope.provider);
      })
      .catch(function () {
        return runOfflineParser(text);
      })
      .finally(function () {
        if (timer) clearTimeout(timer);
      });
  }

  function analyzeBrief(rawText) {
    if (externalProvider) {
      return Promise.resolve()
        .then(function () {
          return externalProvider(rawText);
        })
        .catch(function () {
          return runOfflineParser(rawText);
        });
    }
    return runGeminiParser(rawText);
  }

  global.BriefParser = {
    runOfflineParser: runOfflineParser,
    deterministicParse: runOfflineParser,
    runGeminiParser: runGeminiParser,
    normalizeAiResult: normalizeAiResult,
    registerParserProvider: registerParserProvider,
    hasExternalParserProvider: hasExternalParserProvider,
    analyzeBrief: analyzeBrief,
    analyzeRequest: analyzeBrief
  };
})(window);
