(function (global) {
  "use strict";

  var RUSH_KEYWORDS = [
    { label: "quick", regex: /\bquick\b/i },
    { label: "quickly", regex: /\bquickly\b/i },
    { label: "ASAP", regex: /\basap\b/i },
    { label: "jaldi", regex: /\bjaldi\b/i },
    { label: "urgent", regex: /\burgent\b/i },
    { label: "urgently", regex: /\burgently\b/i },
    { label: "today", regex: /\btoday\b/i },
    { label: "tomorrow", regex: /\btomorrow\b/i },
    { label: "tonight", regex: /\btonight\b/i },
    { label: "immediately", regex: /\bimmediately\b/i },
    { label: "rush", regex: /\brush\b/i },
    { label: "48 hours", regex: /\b48\s*hours?\b/i },
    { label: "24 hours", regex: /\b24\s*hours?\b/i },
    { label: "this Friday", regex: /\bthis\s+friday\b/i },
    { label: "next Friday", regex: /\bnext\s+friday\b/i },
    { label: "this weekend", regex: /\bthis\s+weekend\b/i },
    { label: "within a week", regex: /\b(?:within|in)\s+(?:a|one)\s+week\b/i },
    { label: "in N days", regex: /\b(?:in|within)\s+\d{1,2}\s+days?\b/i },
    { label: "kal tak", regex: /\bkal\s+tak\b/i },
    { label: "parso", regex: /\bparso(?:\s+tak)?\b/i }
  ];

  var SCOPE_RISK_MISSING_THRESHOLD = 3;

  /**
   * Lightweight scan for rush keywords AND explicit deadline dates.
   * Runs immediately on paste/typing as well as on Analyze.
   */
  function scanUrgencyTriggers(rawText) {
    var text = rawText || "";
    var rushMatches = [];

    for (var i = 0; i < RUSH_KEYWORDS.length; i += 1) {
      var match = text.match(RUSH_KEYWORDS[i].regex);
      if (match) {
        var verbatim = match[0].trim();
        var exists = rushMatches.some(function (m) {
          return m.toLowerCase() === verbatim.toLowerCase();
        });
        if (!exists) {
          rushMatches.push(verbatim);
        }
      }
    }

    var explicitDates = global.BriefCalendar.extractExplicitDateMatches(text);
    var dateMatches = explicitDates.map(function (d) {
      return d.rawPhrase;
    });

    return {
      rushMatches: rushMatches,
      dateMatches: dateMatches
    };
  }

  function evaluateUrgency(rawText, missing, prevManualFlag, prevPulseKey) {
    var scan = scanUrgencyTriggers(rawText);
    var missingCount = Array.isArray(missing) ? missing.length : 0;
    var scopeRisk = missingCount >= SCOPE_RISK_MISSING_THRESHOLD;

    return {
      rushMatches: scan.rushMatches,
      dateMatches: scan.dateMatches,
      scopeRisk: scopeRisk,
      missingCount: missingCount,
      manualFlag: Boolean(prevManualFlag),
      dismissed: false,
      pulseKey: (typeof prevPulseKey === "number" ? prevPulseKey : 0) + 1
    };
  }

  function isHighUrgency(urgency) {
    return (
      Boolean(urgency.manualFlag) ||
      urgency.rushMatches.length > 0 ||
      urgency.dateMatches.length > 0
    );
  }

  function isUrgencyActive(urgency, analyzed) {
    if (isHighUrgency(urgency)) return true;
    if (!analyzed) return false;
    return Boolean(urgency.scopeRisk);
  }

  function getUrgencyHeadline(urgency) {
    var hasRush = urgency.rushMatches.length > 0;
    var hasDate = urgency.dateMatches.length > 0;

    if ((hasRush || hasDate) && urgency.scopeRisk) {
      return "HIGH URGENCY — Timeline & Scope Risk";
    }
    if (hasRush && hasDate) {
      return "HIGH URGENCY — Rush Language & Deadline Date";
    }
    if (hasRush) {
      return "HIGH URGENCY — Rush Keyword Detected";
    }
    if (hasDate) {
      return "HIGH URGENCY — Explicit Deadline Detected";
    }
    if (urgency.manualFlag && urgency.scopeRisk) {
      return "HIGH URGENCY — Manual Flag & Scope Risk";
    }
    if (urgency.manualFlag) {
      return "HIGH URGENCY — Manually Flagged";
    }
    return "Scope Risk Alert";
  }

  function getTriggerCitations(urgency) {
    var citations = [];
    if (urgency.rushMatches.length > 0) {
      var quoted = urgency.rushMatches
        .map(function (m) {
          return '"' + m + '"';
        })
        .join(", ");
      citations.push("Flagged phrase: " + quoted);
    }
    if (urgency.dateMatches.length > 0) {
      var quotedDates = urgency.dateMatches
        .map(function (d) {
          return '"' + d + '"';
        })
        .join(", ");
      citations.push("Flagged date: " + quotedDates);
    }
    if (urgency.scopeRisk) {
      citations.push(
        "Scope Risk: " + urgency.missingCount + " core fields missing (To be confirmed)"
      );
    }
    if (urgency.manualFlag) {
      citations.push("Flagged manually in brief header");
    }
    return citations;
  }

  function buildRushDisclaimer(urgency) {
    var allRefs = urgency.rushMatches.concat(urgency.dateMatches);
    var phraseNote =
      allRefs.length > 0 ? ' (regarding "' + allRefs.join('", "') + '")' : "";

    return [
      "Hi there, thanks for reaching out!",
      "",
      "To accommodate an expedited timeline" +
        phraseNote +
        ", we require all finalized copy, images, branding assets, and sign-off on exact scope upfront before work begins. Please note that rush turnarounds also include an expedited delivery fee to prioritize your slot in the schedule.",
      "",
      "Once we confirm the open details and exact target date, I'll send over the updated timeline and quote right away."
    ].join("\n");
  }

  function buildEscalationSummary(state) {
    var citations = getTriggerCitations(state.urgency);
    var missingList =
      state.missing.length > 0
        ? state.missing
            .map(function (m) {
              return "  - " + m.item;
            })
            .join("\n")
        : "  - None";

    var trimmed = (state.rawText || "").trim();
    var excerpt = trimmed
      ? '"' + trimmed.slice(0, 280) + (trimmed.length > 280 ? "…" : "") + '"'
      : "(No client message entered yet)";

    return [
      "[HIGH URGENCY ESCALATION — BriefReady]",
      "Status: " + getUrgencyHeadline(state.urgency),
      "Readiness: " + (state.analyzed ? state.readinessLabel : "Not analyzed yet")
    ]
      .concat(
        citations.map(function (c) {
          return "• " + c;
        })
      )
      .concat([
        "",
        "Target Deadline: " + (state.draftFields.targetDeadline || "To be confirmed"),
        "Budget: " + (state.draftFields.budget || "To be confirmed"),
        "",
        "Missing Decisions (" + state.missing.length + "):",
        missingList,
        "",
        "Original Client Request (Verbatim):",
        excerpt,
        "",
        "Recommended Next Step: Confirm TBC items and approve rush fee / asset delivery dates before starting work."
      ])
      .join("\n");
  }

  function buildMailtoHref(summary, urgency) {
    var subject = "[BriefReady Escalation] " + getUrgencyHeadline(urgency);
    return (
      "mailto:?subject=" +
      encodeURIComponent(subject) +
      "&body=" +
      encodeURIComponent(summary)
    );
  }

  function buildWhatsAppHref(summary) {
    return "https://wa.me/?text=" + encodeURIComponent(summary);
  }

  global.BriefUrgency = {
    RUSH_KEYWORDS: RUSH_KEYWORDS,
    SCOPE_RISK_MISSING_THRESHOLD: SCOPE_RISK_MISSING_THRESHOLD,
    scanUrgencyTriggers: scanUrgencyTriggers,
    evaluateUrgency: evaluateUrgency,
    isHighUrgency: isHighUrgency,
    isUrgencyActive: isUrgencyActive,
    getUrgencyHeadline: getUrgencyHeadline,
    getTriggerCitations: getTriggerCitations,
    buildRushDisclaimer: buildRushDisclaimer,
    buildEscalationSummary: buildEscalationSummary,
    buildMailtoHref: buildMailtoHref,
    buildWhatsAppHref: buildWhatsAppHref
  };
})(window);
