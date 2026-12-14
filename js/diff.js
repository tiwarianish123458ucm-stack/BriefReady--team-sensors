(function (global) {
  "use strict";

  function cloneArray(arr) {
    if (!Array.isArray(arr)) return [];
    return arr.map(function (item) {
      return item && typeof item === "object"
        ? Object.assign({}, item)
        : item;
    });
  }

  function cloneDraftFields(df) {
    var src = df || {};
    return {
      projectType: src.projectType || "To be confirmed",
      scopePages: src.scopePages || "To be confirmed",
      coreFeatures: src.coreFeatures || "To be confirmed",
      contentOwner: src.contentOwner || "To be confirmed",
      targetDeadline: src.targetDeadline || "To be confirmed",
      budget: src.budget || "To be confirmed",
      definitionOfDone: src.definitionOfDone || "To be confirmed"
    };
  }

  function isConfirmedText(val) {
    var s = String(val || "").trim();
    return Boolean(s) && !/^to be confirmed$/i.test(s);
  }

  function formatMsgTimestamp(isoStr) {
    try {
      var d = isoStr ? new Date(isoStr) : new Date();
      if (isNaN(d.getTime())) d = new Date();
      return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    } catch (e) {
      return "";
    }
  }

  /**
   * Builds a clean, immutable ScopeSnapshot from a single parsed analysis result + rawText.
   */
  function buildSnapshotFromResult(rawText, result, Est, Cal) {
    var text = String(rawText || "").trim();
    var res = result || {};
    var df = cloneDraftFields(res.draftFields);
    var confirmed = cloneArray(res.confirmed);
    var unclear = cloneArray(res.unclear);
    var missing = cloneArray(res.missing);
    var deliverables = cloneArray(res.deliverables);
    var questions = Array.isArray(res.questions) ? res.questions.slice() : [];

    var scopeHints = [];
    if (isConfirmedText(df.scopePages)) scopeHints.push(df.scopePages);
    confirmed.forEach(function (c) {
      if (c && /scope|page|screen|project/i.test(c.label || "")) {
        scopeHints.push(c.value || "", c.quote || "");
      }
    });
    unclear.forEach(function (u) {
      if (u) scopeHints.push(u.term || "", u.quote || "");
    });
    var pagesInfo = Est
      ? Est.detectPageCount(text, scopeHints.join(" "))
      : { count: 3, inferred: true };

    var maintHints = [];
    confirmed.forEach(function (c) {
      if (c && /maintenance|support|amc/i.test(c.label || "")) {
        maintHints.push(c.value || "", c.quote || "");
      }
    });
    var maintInfo = Est
      ? Est.detectMaintenanceMonths(text, maintHints.join(" "))
      : { months: 12, inferred: true, phrase: null };
    if (
      maintInfo.inferred &&
      typeof res.maintenanceMonths === "number" &&
      Number.isFinite(res.maintenanceMonths) &&
      res.maintenanceMonths >= 0
    ) {
      maintInfo = {
        months: Math.max(0, Math.min(60, Math.round(res.maintenanceMonths))),
        inferred: false,
        phrase: null
      };
    }

    var budgetNum = null;
    if (typeof res.budgetNumber === "number" && res.budgetNumber > 0) {
      budgetNum = Math.round(res.budgetNumber);
    } else if (Est) {
      budgetNum = Est.parseDetectedBudget(df.budget);
      if (budgetNum === null) {
        for (var i = 0; i < unclear.length; i += 1) {
          var ub = Est.parseDetectedBudget(unclear[i].quote || unclear[i].term);
          if (ub !== null) {
            budgetNum = ub;
            break;
          }
        }
      }
      if (budgetNum === null) {
        budgetNum = Est.parseDetectedBudget(text);
      }
    }

    var dl = res.detectedDeadline || null;
    if (!dl && Cal && typeof Cal.extractDeadlineFromText === "function") {
      dl = Cal.extractDeadlineFromText(text);
    }
    var dlIso = dl && dl.isoDate ? dl.isoDate : null;
    if (!dlIso && Cal && typeof Cal.parseConfirmedDeadline === "function") {
      dlIso = Cal.parseConfirmedDeadline(df.targetDeadline);
    }

    var hourlyInfo =
      Est && typeof Est.detectHourlyEngagement === "function"
        ? Est.detectHourlyEngagement(text)
        : { isHourly: false, hours: null, hoursInferred: true, quote: null };
    if (
      typeof res.hourlyHours === "number" &&
      Number.isFinite(res.hourlyHours) &&
      res.hourlyHours > 0 &&
      hourlyInfo.hoursInferred
    ) {
      hourlyInfo = {
        isHourly: true,
        hours: Math.round(res.hourlyHours * 2) / 2,
        hoursInferred: false,
        quote: hourlyInfo.quote || res.hourlyHours + " hours"
      };
    }

    var hourlyProfile =
      Est && typeof Est.detectHourlyProfile === "function"
        ? Est.detectHourlyProfile(text)
        : { rateCard: null, rate: null, label: null, quote: null };

    return {
      rawText: text,
      parserMode: res.parserMode || "offline",
      readinessScore: typeof res.readinessScore === "number" ? res.readinessScore : 0,
      readinessLabel: res.readinessLabel || "0% Ready — High Risk of Scope Creep",
      confirmed: confirmed,
      unclear: unclear,
      missing: missing,
      draftFields: df,
      deliverables: deliverables,
      questions: questions,
      pageCount: pagesInfo.count,
      pagesInferred: Boolean(pagesInfo.inferred),
      maintenanceMonths: maintInfo.months,
      maintenanceInferred: Boolean(maintInfo.inferred),
      maintenancePhrase: maintInfo.phrase || null,
      isHourly: Boolean(hourlyInfo && hourlyInfo.isHourly),
      hourlyHours:
        hourlyInfo && typeof hourlyInfo.hours === "number"
          ? hourlyInfo.hours
          : null,
      hourlyHoursInferred: Boolean(!hourlyInfo || hourlyInfo.hoursInferred),
      hourlyQuote: (hourlyInfo && hourlyInfo.quote) || null,
      hourlyRateCard: (hourlyProfile && hourlyProfile.rateCard) || null,
      hourlyProfileQuote: (hourlyProfile && hourlyProfile.quote) || null,
      budgetNumber: budgetNum,
      detectedDeadline: dl || null,
      deadlineIso: dlIso,
      deadlinePhrase: (dl && dl.rawPhrase) || null
    };
  }

  /**
   * Detects additive page phrases like "add 3 more pages", "+3 extra pages", "another 2 pages".
   * Also checks if an explicit total is given ("8 pages total").
   */
  function resolvePageUpdate(currentCount, currentInferred, followUpText, followUpSnap) {
    var txt = String(followUpText || "");
    var pageWordRe = "(?:pages?|pges?|pagse|paegs|pge|screens?|screns?|scren)";
    var totalMatch = txt.match(
      new RegExp(
        "\\b(?:total(?:\\s+of)?|now|make\\s+it|expanded\\s+to|updated\\s+to)\\s+(\\d{1,2})\\s*(?:-\\s*)?" +
          pageWordRe +
          "\\b|\\b(\\d{1,2})\\s*(?:-\\s*)?" +
          pageWordRe +
          "\\s*(?:total|in\\s+total|altogether)\\b",
        "i"
      )
    );
    if (totalMatch) {
      var totN = parseInt(totalMatch[1] || totalMatch[2], 10);
      if (Number.isFinite(totN) && totN >= 1 && totN <= 50) {
        return {
          count: totN,
          inferred: false,
          quote: totalMatch[0].trim()
        };
      }
    }

    var addMatch = txt.match(
      new RegExp(
        "(?:\\+\\s*(\\d{1,2})\\s*(?:more\\s+|extra\\s+|additional\\s+)?" +
          pageWordRe +
          "|\\b(?:add|added|adding|include|plus|another|with)\\s+(\\d{1,2})\\s*(?:more|extra|additional|new)?\\s*" +
          pageWordRe +
          ")\\b",
        "i"
      )
    );
    if (addMatch) {
      var delta = parseInt(addMatch[1] || addMatch[2], 10);
      if (Number.isFinite(delta) && delta >= 1 && delta <= 40) {
        return {
          count: Math.min(50, (Number(currentCount) || 3) + delta),
          inferred: false,
          quote: addMatch[0].trim()
        };
      }
    }

    if (followUpSnap && !followUpSnap.pagesInferred) {
      var explicitMatch = txt.match(
        new RegExp(
          "\\b(\\d{1,2}\\s*(?:-\\s*)?" +
            pageWordRe +
            "|(?:single|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)[\\s-]+" +
            pageWordRe +
            "|landing\\s+(?:page|pge|pagse|paegs))\\b",
          "i"
        )
      );
      return {
        count: followUpSnap.pageCount,
        inferred: false,
        quote: explicitMatch ? explicitMatch[0].trim() : txt.slice(0, 90)
      };
    }

    return {
      count: currentCount,
      inferred: currentInferred,
      quote: null
    };
  }

  /**
   * Detects additive or updated maintenance duration in follow-up text.
   */
  function resolveMaintenanceUpdate(currentMonths, currentInferred, followUpText, followUpSnap) {
    var txt = String(followUpText || "");
    var addMaint = txt.match(
      /\b(?:add|extend(?:\s+(?:it|maintenance|support|amc))?\s+by|plus|another)\s+(\d{1,2})\s*(?:more|extra|additional)?\s*(months?|mos?|years?|yrs?)\b/i
    );
    if (addMaint) {
      var n = parseInt(addMaint[1], 10);
      var isYr = /^y/i.test(addMaint[2]);
      if (Number.isFinite(n) && n >= 1) {
        var addM = n * (isYr ? 12 : 1);
        return {
          months: Math.max(0, Math.min(60, (Number(currentMonths) || 0) + addM)),
          inferred: false,
          quote: addMaint[0].trim()
        };
      }
    }

    if (followUpSnap && !followUpSnap.maintenanceInferred) {
      return {
        months: followUpSnap.maintenanceMonths,
        inferred: false,
        quote: followUpSnap.maintenancePhrase || txt.slice(0, 90)
      };
    }

    return {
      months: currentMonths,
      inferred: currentInferred,
      quote: null
    };
  }

  /**
   * Detects additive or updated hour counts in follow-up text.
   */
  function resolveHourlyUpdate(currentHours, currentInferred, followUpText, followUpSnap) {
    var txt = String(followUpText || "");
    var hourUnitRe = "(?:hours?|hrs?|hr|hurs?|houres?|hors?)";
    var totalMatch = txt.match(
      new RegExp(
        "\\b(?:total(?:\\s+of)?|now|make\\s+it|expanded\\s+to|updated\\s+to)\\s+(\\d{1,3}(?:\\.\\d+)?)\\s*(?:-\\s*)?" +
          hourUnitRe +
          "\\b|\\b(\\d{1,3}(?:\\.\\d+)?)\\s*(?:-\\s*)?" +
          hourUnitRe +
          "\\s*(?:total|in\\s+total|altogether)\\b",
        "i"
      )
    );
    if (totalMatch) {
      var totH = parseFloat(totalMatch[1] || totalMatch[2]);
      if (Number.isFinite(totH) && totH >= 0.5 && totH <= 500) {
        return {
          isHourly: true,
          hours: Math.round(totH * 2) / 2,
          inferred: false,
          quote: totalMatch[0].trim()
        };
      }
    }

    var addMatch = txt.match(
      new RegExp(
        "(?:\\+\\s*(\\d{1,3}(?:\\.\\d+)?)\\s*(?:more\\s+|extra\\s+|additional\\s+)?" +
          hourUnitRe +
          "|\\b(?:add|added|adding|include|plus|another|with)\\s+(\\d{1,3}(?:\\.\\d+)?)\\s*(?:more|extra|additional|new)?\\s*" +
          hourUnitRe +
          ")\\b",
        "i"
      )
    );
    if (addMatch) {
      var deltaH = parseFloat(addMatch[1] || addMatch[2]);
      if (Number.isFinite(deltaH) && deltaH >= 0.5 && deltaH <= 400) {
        var baseH = typeof currentHours === "number" && currentHours > 0 ? currentHours : 0;
        return {
          isHourly: true,
          hours: Math.min(500, Math.round((baseH + deltaH) * 2) / 2),
          inferred: false,
          quote: addMatch[0].trim()
        };
      }
    }

    if (followUpSnap && followUpSnap.isHourly) {
      return {
        isHourly: true,
        hours:
          typeof followUpSnap.hourlyHours === "number" && followUpSnap.hourlyHours > 0
            ? followUpSnap.hourlyHours
            : currentHours,
        inferred:
          typeof followUpSnap.hourlyHours === "number" && followUpSnap.hourlyHours > 0
            ? false
            : currentInferred,
        quote: followUpSnap.hourlyQuote || txt.slice(0, 90)
      };
    }

    return {
      isHourly: false,
      hours: currentHours,
      inferred: currentInferred,
      quote: null
    };
  }

  /**
   * Extracts concise added feature / deliverable snippets from a follow-up message
   * when the client adds scope that might not match the brief's primary regex.
   */
  function extractFollowUpFeatureAdditions(followUpText, followUpSnap) {
    var txt = String(followUpText || "").trim();
    if (!txt) return [];
    var additions = [];
    var seen = {};

    function pushUnique(label, quote) {
      var cleanL = String(label || "").trim();
      var cleanQ = String(quote || cleanL).trim();
      if (!cleanL || cleanL.length < 3) return;
      var key = cleanL.toLowerCase();
      if (seen[key]) return;
      seen[key] = true;
      additions.push({ label: cleanL, quote: cleanQ });
    }

    if (followUpSnap && Array.isArray(followUpSnap.confirmed)) {
      followUpSnap.confirmed.forEach(function (c) {
        if (
          c &&
          /feature|responsibilit|deliverable|integration|design|scope/i.test(c.label || "") &&
          !/scope\s*\/\s*pages/i.test(c.label || "")
        ) {
          pushUnique(c.value, c.quote || c.value);
        }
      });
    }

    // Explicit additive feature/deliverable clauses in follow-ups
    var clauses = txt.split(/[\n.!?]+/);
    var addCueRe =
      /\b(?:also\s+(?:need|want|add|include)|can\s+we\s+(?:also\s+)?add|please\s+(?:also\s+)?add|add(?:ing)?\s+(?:a|an|the)?|include\s+(?:a|an|the)?|plus\s+(?:a|an|the)?|need\s+(?:a|an)?\s*(?:new|extra|additional))\s+([^,.;!?]{3,90})/gi;
    clauses.forEach(function (cl) {
      var m;
      addCueRe.lastIndex = 0;
      while ((m = addCueRe.exec(cl)) !== null) {
        var snippet = m[1].trim();
        // Strip leading page/maintenance counts (e.g., "3 more pages (8 pages total) plus ")
        snippet = snippet
          .replace(
            /^\d{1,2}\s*(?:more|extra|additional|new)?\s*(?:pages?|screens?|months?|mos?|years?|yrs?)\s*(?:\([^)]+\))?\s*(?:and|plus|with|,)?\s*/i,
            ""
          )
          .replace(/^(?:a|an|the)\s+/i, "")
          .trim();
        // Skip empty, pure page/maintenance/budget/timeline/pronoun-deadline clauses
        if (
          !snippet ||
          snippet.length < 3 ||
          /^(?:\d+\s*(?:more|extra|additional)?\s*(?:pages?|screens?|months?|mos?|yrs?|years?))\s*$/i.test(snippet) ||
          /^(?:it|this|that|everything)\b/i.test(snippet) ||
          /\b(?:extend|increase|add|change)\s+(?:maintenance|support|amc|budget|deadline|timeline)\b/i.test(snippet) ||
          /^(?:maintenance|support|amc|budget|deadline|timeline|by\s+\w+|before\s+\w+|on\s+\w+)\b/i.test(snippet)
        ) {
          continue;
        }
        pushUnique(snippet, m[0].trim());
      }
    });

    // Keyword scan for common scope-creep features added in follow-ups
    var scopeNounsRe =
      /\b(blog(?:\s+section)?|stripe(?:\s+checkout)?|razorpay|payment\s+gateway|checkout|e-?commerce|shopping\s+cart|admin\s+(?:panel|dashboard)|dashboard|cms|login|auth(?:entication)?|user\s+accounts?|booking\s+(?:system|flow)|whatsapp\s+(?:chat|integration)|chatbot|dark\s+mode|multi-?language|analytics|seo\s+audit|newsletter|animations?)\b/gi;
    var km;
    while ((km = scopeNounsRe.exec(txt)) !== null) {
      var noun = km[1].trim();
      var alreadyCovered = additions.some(function (a) {
        return a.label.toLowerCase().indexOf(noun.toLowerCase()) !== -1;
      });
      if (!alreadyCovered) {
        pushUnique(noun, km[0].trim());
      }
    }

    // Typo-tolerant capability scan (e.g. "bakend", "databse", "doman", "hostng", "ecomerce", "paymnt")
    if (
      global.BriefParser &&
      typeof global.BriefParser.detectScopeCapabilities === "function"
    ) {
      var fuCaps = global.BriefParser.detectScopeCapabilities(txt);
      fuCaps.backendMatches.concat(fuCaps.domainHostingMatches).forEach(function (cap) {
        var capLower = cap.label.toLowerCase();
        var quoteLower = (cap.quote || "").toLowerCase();
        var covered = additions.some(function (a) {
          var al = a.label.toLowerCase();
          var aq = (a.quote || "").toLowerCase();
          return (
            al.indexOf(capLower) !== -1 ||
            capLower.indexOf(al) !== -1 ||
            (quoteLower && (al.indexOf(quoteLower) !== -1 || aq.indexOf(quoteLower) !== -1))
          );
        });
        if (!covered) {
          pushUnique(cap.label, cap.quote);
        }
      });
    }

    return additions;
  }

  function findConfirmedEntry(confirmed, re) {
    return (confirmed || []).find(function (c) {
      return c && re.test(c.label || "");
    });
  }

  function hasRushShift(text) {
    var m = String(text || "").match(
      /\b(?:asap|urgent|urgently|earlier|sooner|move\s+(?:it\s+)?up|prepone|rush|jaldi|tonight|eod|tomorrow|tmrw)\b/i
    );
    return m ? m[0] : null;
  }

  /**
   * Deterministic Baseline (v1) vs. Latest Scope Diff Engine.
   * Compares baseline snapshot against stitched latest state & follow-up messages.
   */
  function computeScopeDiff(baselineSnap, latestSnap, threadMessages, Cal, Est) {
    if (!baselineSnap || !latestSnap || !Array.isArray(threadMessages) || threadMessages.length < 2) {
      return [];
    }

    var diffs = [];
    var followUps = threadMessages.slice(1);
    var latestMsgIndex = threadMessages[threadMessages.length - 1].index || threadMessages.length;

    function formatDateNice(iso, fallbackText) {
      if (iso && Cal && typeof Cal.formatReadableDate === "function") {
        return Cal.formatReadableDate(iso);
      }
      return isConfirmedText(fallbackText) ? fallbackText : "To be confirmed";
    }

    function formatMoney(num, fallbackText) {
      if (typeof num === "number" && Number.isFinite(num) && num > 0 && Est) {
        return Est.formatINR(num);
      }
      return isConfirmedText(fallbackText) ? fallbackText : "To be confirmed";
    }

    // 1. Page Count & Scope / Pages diff
    var basePages = baselineSnap.pageCount;
    var nextPages = latestSnap.pageCount;
    var pagesQuote = null;
    var pagesMsgIdx = latestMsgIdx(followUps);
    for (var pi = followUps.length - 1; pi >= 0; pi -= 1) {
      var fPages = resolvePageUpdate(
        basePages,
        baselineSnap.pagesInferred,
        followUps[pi].text,
        followUps[pi].snapshot
      );
      if (fPages.quote) {
        pagesQuote = fPages.quote;
        pagesMsgIdx = followUps[pi].index;
        break;
      }
    }

    if (nextPages > basePages || (!latestSnap.pagesInferred && baselineSnap.pagesInferred)) {
      var pageDelta = nextPages - basePages;
      diffs.push({
        id: "diff_pages",
        tagType: "scope_creep",
        tagLabel: "+ SCOPE CREEP",
        area: "Pages",
        summary:
          "Pages: " +
          basePages +
          (basePages === 1 ? " page" : " pages") +
          " -> " +
          nextPages +
          (nextPages === 1 ? " page" : " pages") +
          (pageDelta > 0 ? " (+" + pageDelta + (pageDelta === 1 ? " page added)" : " pages added)") : " (confirmed)"),
        baselineValue: basePages + (basePages === 1 ? " page" : " pages"),
        latestValue: nextPages + (nextPages === 1 ? " page" : " pages"),
        quote: pagesQuote,
        messageIndex: pagesMsgIdx
      });
    } else if (nextPages < basePages && !latestSnap.pagesInferred) {
      diffs.push({
        id: "diff_pages_reduced",
        tagType: "scope_update",
        tagLabel: "~ SCOPE UPDATE",
        area: "Pages",
        summary:
          "Pages: " +
          basePages +
          (basePages === 1 ? " page" : " pages") +
          " -> " +
          nextPages +
          (nextPages === 1 ? " page" : " pages"),
        baselineValue: basePages + " pages",
        latestValue: nextPages + " pages",
        quote: pagesQuote,
        messageIndex: pagesMsgIdx
      });
    }

    // 2. Maintenance Months diff
    var baseMaint = baselineSnap.maintenanceMonths;
    var nextMaint = latestSnap.maintenanceMonths;
    var maintQuote = null;
    var maintMsgIdx = latestMsgIdx(followUps);
    for (var mi = followUps.length - 1; mi >= 0; mi -= 1) {
      var fMaint = resolveMaintenanceUpdate(
        baseMaint,
        baselineSnap.maintenanceInferred,
        followUps[mi].text,
        followUps[mi].snapshot
      );
      if (fMaint.quote) {
        maintQuote = fMaint.quote;
        maintMsgIdx = followUps[mi].index;
        break;
      }
    }
    if (
      nextMaint !== baseMaint ||
      (!latestSnap.maintenanceInferred && baselineSnap.maintenanceInferred)
    ) {
      var maintDelta = nextMaint - baseMaint;
      diffs.push({
        id: "diff_maintenance",
        tagType: maintDelta > 0 ? "scope_creep" : "scope_update",
        tagLabel: maintDelta > 0 ? "+ SCOPE CREEP" : "~ SCOPE UPDATE",
        area: "Maintenance",
        summary:
          "Maintenance: " +
          baseMaint +
          (baseMaint === 1 ? " mo" : " mos") +
          (baselineSnap.maintenanceInferred ? " (default)" : "") +
          " -> " +
          nextMaint +
          (nextMaint === 1 ? " mo" : " mos") +
          (maintDelta > 0 ? " (+" + maintDelta + (maintDelta === 1 ? " mo added)" : " mos added)") : ""),
        baselineValue: baseMaint + " mos",
        latestValue: nextMaint + " mos",
        quote: maintQuote,
        messageIndex: maintMsgIdx
      });
    }

    // 2b. Hourly Engagement Hours diff
    var baseHrs = typeof baselineSnap.hourlyHours === "number" ? baselineSnap.hourlyHours : null;
    var nextHrs = typeof latestSnap.hourlyHours === "number" ? latestSnap.hourlyHours : null;
    var hrsQuote = null;
    var hrsMsgIdx = latestMsgIdx(followUps);
    for (var hi = followUps.length - 1; hi >= 0; hi -= 1) {
      var fHrs = resolveHourlyUpdate(
        baseHrs,
        baselineSnap.hourlyHoursInferred,
        followUps[hi].text,
        followUps[hi].snapshot
      );
      if (fHrs.quote && fHrs.hours !== null) {
        hrsQuote = fHrs.quote;
        hrsMsgIdx = followUps[hi].index;
        break;
      }
    }
    if (
      nextHrs !== null &&
      ((baseHrs !== null && nextHrs > baseHrs) || (baseHrs === null && !latestSnap.hourlyHoursInferred))
    ) {
      var hrDelta = baseHrs !== null ? Math.round((nextHrs - baseHrs) * 2) / 2 : 0;
      diffs.push({
        id: "diff_hours",
        tagType: "scope_creep",
        tagLabel: "+ SCOPE CREEP",
        area: "Hours",
        summary:
          "Hours: " +
          (baseHrs !== null ? baseHrs + " hrs" : "Fixed package") +
          " -> " +
          nextHrs +
          " hrs" +
          (hrDelta > 0 ? " (+" + hrDelta + " hrs added)" : " (hourly engagement)"),
        baselineValue: baseHrs !== null ? baseHrs + " hrs" : "Package scope",
        latestValue: nextHrs + " hrs",
        quote: hrsQuote,
        messageIndex: hrsMsgIdx
      });
    } else if (baseHrs !== null && nextHrs !== null && nextHrs < baseHrs) {
      diffs.push({
        id: "diff_hours_reduced",
        tagType: "scope_update",
        tagLabel: "~ SCOPE UPDATE",
        area: "Hours",
        summary: "Hours: " + baseHrs + " hrs -> " + nextHrs + " hrs",
        baselineValue: baseHrs + " hrs",
        latestValue: nextHrs + " hrs",
        quote: hrsQuote,
        messageIndex: hrsMsgIdx
      });
    }

    // 3. Newly added Core Features / Deliverables
    var baseFeatureText = (
      (baselineSnap.draftFields && baselineSnap.draftFields.coreFeatures) +
      " " +
      baselineSnap.rawText
    ).toLowerCase();
    var addedFeatures = [];
    var addedFeatureQuotes = [];
    var featureMsgIdx = latestMsgIndex;

    followUps.forEach(function (msg) {
      var feats = extractFollowUpFeatureAdditions(msg.text, msg.snapshot);
      feats.forEach(function (f) {
        var needle = f.label.toLowerCase();
        if (baseFeatureText.indexOf(needle) === -1) {
          var dup = addedFeatures.some(function (x) {
            return x.toLowerCase() === needle;
          });
          if (!dup) {
            addedFeatures.push(f.label);
            addedFeatureQuotes.push(f.quote || f.label);
            featureMsgIdx = msg.index;
          }
        }
      });
    });

    if (addedFeatures.length > 0) {
      var baseFeatDisp = isConfirmedText(baselineSnap.draftFields.coreFeatures)
        ? baselineSnap.draftFields.coreFeatures
        : "Original Request features";
      diffs.push({
        id: "diff_features",
        tagType: "scope_creep",
        tagLabel: "+ SCOPE CREEP",
        area: "Core Features & Deliverables",
        summary:
          "Added deliverables/features: " + addedFeatures.join(", "),
        baselineValue: baseFeatDisp,
        latestValue: latestSnap.draftFields.coreFeatures,
        quote: addedFeatureQuotes[0] || addedFeatures.join(", "),
        messageIndex: featureMsgIdx
      });
    }

    // 4. Target Deadline / Timeline Shift
    var baseDlIso = baselineSnap.deadlineIso;
    var nextDlIso = latestSnap.deadlineIso;
    var latestDlQuote = null;
    var dlMsgIdx = latestMsgIndex;
    for (var di = followUps.length - 1; di >= 0; di -= 1) {
      var fSnap = followUps[di].snapshot;
      if (fSnap && fSnap.deadlineIso) {
        latestDlQuote = fSnap.deadlinePhrase || formatDateNice(fSnap.deadlineIso);
        dlMsgIdx = followUps[di].index;
        break;
      }
      var rushQ = hasRushShift(followUps[di].text);
      if (rushQ && !latestDlQuote) {
        latestDlQuote = rushQ;
        dlMsgIdx = followUps[di].index;
      }
    }

    if (baseDlIso && nextDlIso && nextDlIso < baseDlIso) {
      var bTime = new Date(baseDlIso + "T00:00:00").getTime();
      var nTime = new Date(nextDlIso + "T00:00:00").getTime();
      var daysEarlier = Math.round((bTime - nTime) / (1000 * 60 * 60 * 24));
      diffs.push({
        id: "diff_deadline_tighter",
        tagType: "timeline_shift",
        tagLabel: "! TIMELINE SHIFT",
        area: "Target Deadline",
        summary:
          "Deadline tightened: " +
          formatDateNice(baseDlIso) +
          " -> " +
          formatDateNice(nextDlIso) +
          (daysEarlier > 0 ? " (" + daysEarlier + (daysEarlier === 1 ? " day earlier)" : " days earlier)") : ""),
        baselineValue: formatDateNice(baseDlIso),
        latestValue: formatDateNice(nextDlIso),
        quote: latestDlQuote,
        messageIndex: dlMsgIdx
      });
    } else if (baseDlIso && nextDlIso && nextDlIso !== baseDlIso) {
      diffs.push({
        id: "diff_deadline_moved",
        tagType: "timeline_shift",
        tagLabel: "! TIMELINE SHIFT",
        area: "Target Deadline",
        summary:
          "Deadline shifted: " +
          formatDateNice(baseDlIso) +
          " -> " +
          formatDateNice(nextDlIso),
        baselineValue: formatDateNice(baseDlIso),
        latestValue: formatDateNice(nextDlIso),
        quote: latestDlQuote,
        messageIndex: dlMsgIdx
      });
    } else if (!baseDlIso && nextDlIso) {
      diffs.push({
        id: "diff_deadline_new",
        tagType: "timeline_shift",
        tagLabel: "! TIMELINE SHIFT",
        area: "Target Deadline",
        summary:
          "Deadline set in follow-up: To be confirmed -> " +
          formatDateNice(nextDlIso),
        baselineValue: "To be confirmed",
        latestValue: formatDateNice(nextDlIso),
        quote: latestDlQuote,
        messageIndex: dlMsgIdx
      });
    } else if (latestDlQuote && !nextDlIso) {
      diffs.push({
        id: "diff_deadline_rush",
        tagType: "timeline_shift",
        tagLabel: "! TIMELINE SHIFT",
        area: "Target Deadline",
        summary:
          "Follow-up introduced urgency/timeline pressure without a fixed date.",
        baselineValue: formatDateNice(baseDlIso, baselineSnap.draftFields.targetDeadline),
        latestValue: latestSnap.draftFields.targetDeadline,
        quote: latestDlQuote,
        messageIndex: dlMsgIdx
      });
    }

    // 5. Budget / Margin Alert
    var baseBudget = baselineSnap.budgetNumber;
    var nextBudget = latestSnap.budgetNumber;
    var budgetQuote = null;
    var budgetMsgIdx = latestMsgIndex;
    for (var bi = followUps.length - 1; bi >= 0; bi -= 1) {
      var bSnap = followUps[bi].snapshot;
      if (bSnap && bSnap.budgetNumber !== null) {
        var bConf = findConfirmedEntry(bSnap.confirmed, /budget/i);
        budgetQuote = (bConf && bConf.quote) || formatMoney(bSnap.budgetNumber);
        budgetMsgIdx = followUps[bi].index;
        break;
      }
    }

    var scopeExpanded =
      nextPages > basePages || nextMaint > baseMaint || addedFeatures.length > 0;

    if (
      typeof baseBudget === "number" &&
      typeof nextBudget === "number" &&
      nextBudget < baseBudget
    ) {
      diffs.push({
        id: "diff_budget_lowered",
        tagType: "budget_alert",
        tagLabel: "! BUDGET / MARGIN ALERT",
        area: "Budget",
        summary:
          "Budget lowered: " +
          formatMoney(baseBudget) +
          " -> " +
          formatMoney(nextBudget) +
          " (-" +
          formatMoney(baseBudget - nextBudget) +
          ")",
        baselineValue: formatMoney(baseBudget),
        latestValue: formatMoney(nextBudget),
        quote: budgetQuote,
        messageIndex: budgetMsgIdx
      });
    } else if (scopeExpanded && (nextBudget === null || nextBudget <= (baseBudget || 0))) {
      var marginQuote =
        pagesQuote || addedFeatureQuotes[0] || maintQuote || budgetQuote;
      var marginMsgIdx =
        (pagesQuote && pagesMsgIdx) ||
        (addedFeatureQuotes.length > 0 && featureMsgIdx) ||
        maintMsgIdx;
      diffs.push({
        id: "diff_budget_margin",
        tagType: "budget_alert",
        tagLabel: "! BUDGET / MARGIN ALERT",
        area: "Budget & Margin",
        summary:
          "Scope expanded (" +
          [
            nextPages > basePages ? "+" + (nextPages - basePages) + " pages" : "",
            addedFeatures.length > 0 ? "new features" : "",
            nextMaint > baseMaint ? "+" + (nextMaint - baseMaint) + " mos maintenance" : ""
          ]
            .filter(Boolean)
            .join(", ") +
          ") with no budget increase (" +
          formatMoney(nextBudget, latestSnap.draftFields.budget) +
          ").",
        baselineValue: formatMoney(baseBudget, baselineSnap.draftFields.budget),
        latestValue: formatMoney(nextBudget, latestSnap.draftFields.budget),
        quote: marginQuote,
        messageIndex: marginMsgIdx
      });
    } else if (
      (typeof baseBudget !== "number" && typeof nextBudget === "number") ||
      (typeof baseBudget === "number" &&
        typeof nextBudget === "number" &&
        nextBudget !== baseBudget)
    ) {
      diffs.push({
        id: "diff_budget_updated",
        tagType: "scope_update",
        tagLabel: "~ SCOPE UPDATE",
        area: "Budget",
        summary:
          "Budget updated: " +
          formatMoney(baseBudget, baselineSnap.draftFields.budget) +
          " -> " +
          formatMoney(nextBudget, latestSnap.draftFields.budget),
        baselineValue: formatMoney(baseBudget, baselineSnap.draftFields.budget),
        latestValue: formatMoney(nextBudget, latestSnap.draftFields.budget),
        quote: budgetQuote,
        messageIndex: budgetMsgIdx
      });
    }

    // 6. Content Owner & Definition of Done diffs
    [
      { key: "contentOwner", label: "Content Owner", re: /content/i },
      { key: "definitionOfDone", label: "Definition of Done", re: /definition|launch/i }
    ].forEach(function (field) {
      var baseVal = (baselineSnap.draftFields && baselineSnap.draftFields[field.key]) || "To be confirmed";
      var latestVal = (latestSnap.draftFields && latestSnap.draftFields[field.key]) || "To be confirmed";
      if (baseVal.trim().toLowerCase() !== latestVal.trim().toLowerCase() && isConfirmedText(latestVal)) {
        var fQuote = null;
        var fMsgIdx = latestMsgIndex;
        for (var fi = followUps.length - 1; fi >= 0; fi -= 1) {
          var fc = findConfirmedEntry(
            followUps[fi].snapshot && followUps[fi].snapshot.confirmed,
            field.re
          );
          if (fc) {
            fQuote = fc.quote || fc.value;
            fMsgIdx = followUps[fi].index;
            break;
          }
        }
        diffs.push({
          id: "diff_" + field.key,
          tagType: "scope_update",
          tagLabel: "~ SCOPE UPDATE",
          area: field.label,
          summary: field.label + ": " + baseVal + " -> " + latestVal,
          baselineValue: baseVal,
          latestValue: latestVal,
          quote: fQuote,
          messageIndex: fMsgIdx
        });
      }
    });

    return diffs;
  }

  function latestMsgIdx(followUps) {
    return followUps && followUps.length > 0
      ? followUps[followUps.length - 1].index || followUps.length + 1
      : 2;
  }

  /**
   * Chronologically stitches Baseline (Message #1) + Follow-Up messages (#2, #3...)
   * into a unified Latest Scope snapshot and computes the Scope-Creep Diff Log.
   */
  function stitchThread(baselineSnap, threadMessages, Est, Cal) {
    if (!Array.isArray(threadMessages) || threadMessages.length === 0) {
      return { latest: baselineSnap, diffs: [], stitchedText: baselineSnap ? baselineSnap.rawText : "" };
    }

    var base = baselineSnap || threadMessages[0].snapshot;
    if (!base) {
      return { latest: null, diffs: [], stitchedText: "" };
    }

    if (threadMessages.length === 1) {
      return {
        latest: base,
        diffs: [],
        stitchedText: threadMessages[0].text
      };
    }

    var mergedConfirmed = cloneArray(base.confirmed);
    var mergedUnclear = cloneArray(base.unclear);
    var mergedMissing = cloneArray(base.missing);
    var mergedDraft = cloneDraftFields(base.draftFields);
    var mergedDeliverables = cloneArray(base.deliverables);
    var mergedQuestions = Array.isArray(base.questions) ? base.questions.slice() : [];

    var runningPages = base.pageCount;
    var runningPagesInferred = base.pagesInferred;
    var runningMaint = base.maintenanceMonths;
    var runningMaintInferred = base.maintenanceInferred;
    var runningMaintPhrase = base.maintenancePhrase;
    var runningIsHourly = Boolean(base.isHourly);
    var runningHours = typeof base.hourlyHours === "number" ? base.hourlyHours : null;
    var runningHoursInferred = Boolean(base.hourlyHoursInferred);
    var runningHourlyQuote = base.hourlyQuote || null;
    var runningHourlyRateCard = base.hourlyRateCard || null;
    var runningBudget = base.budgetNumber;
    var runningDeadline = base.detectedDeadline;
    var runningDeadlineIso = base.deadlineIso;
    var runningDeadlinePhrase = base.deadlinePhrase;

    function upsertConfirmed(labelRe, newItem) {
      if (!newItem) return;
      var idx = mergedConfirmed.findIndex(function (c) {
        return c && labelRe.test(c.label || "");
      });
      if (idx !== -1) {
        mergedConfirmed[idx] = Object.assign({}, newItem);
      } else {
        mergedConfirmed.push(Object.assign({}, newItem));
      }
    }

    function appendUniqueConfirmed(newItem) {
      if (!newItem || !newItem.value) return;
      var dup = mergedConfirmed.some(function (c) {
        return (
          c &&
          (c.label || "").toLowerCase() === (newItem.label || "").toLowerCase() &&
          (c.value || "").toLowerCase() === (newItem.value || "").toLowerCase()
        );
      });
      if (!dup) mergedConfirmed.push(Object.assign({}, newItem));
    }

    function addDeliverableUnique(textVal) {
      var clean = String(textVal || "").trim();
      if (!clean) return;
      var dup = mergedDeliverables.some(function (d) {
        return d && (d.text || "").trim().toLowerCase() === clean.toLowerCase();
      });
      if (!dup) {
        mergedDeliverables.push({
          id:
            global.BriefState && global.BriefState.makeId
              ? global.BriefState.makeId("deliv")
              : "deliv_" + mergedDeliverables.length,
          text: clean,
          done: false
        });
      }
    }

    var followUps = threadMessages.slice(1);
    followUps.forEach(function (msg) {
      var snap = msg.snapshot;
      var txt = String(msg.text || "");
      if (!snap) return;

      // 1. Page count
      var pUpd = resolvePageUpdate(runningPages, runningPagesInferred, txt, snap);
      if (pUpd.quote) {
        runningPages = pUpd.count;
        runningPagesInferred = pUpd.inferred;
        var pageVal = runningPages + (runningPages === 1 ? " page" : " pages");
        mergedDraft.scopePages = pageVal;
        upsertConfirmed(/scope|pages/i, {
          label: "Scope / Pages",
          value: pageVal,
          quote: pUpd.quote
        });
        mergedMissing = mergedMissing.filter(function (m) {
          return !/scope|page/i.test(m.item || "");
        });
      }

      // 2. Maintenance months
      var mUpd = resolveMaintenanceUpdate(
        runningMaint,
        runningMaintInferred,
        txt,
        snap
      );
      if (mUpd.quote) {
        runningMaint = mUpd.months;
        runningMaintInferred = mUpd.inferred;
        runningMaintPhrase = mUpd.quote;
        var mVal =
          runningMaint === 0
            ? "No maintenance"
            : runningMaint + (runningMaint === 1 ? " month" : " months");
        upsertConfirmed(/maintenance|support|amc/i, {
          label: "Maintenance / Support",
          value: mVal,
          quote: mUpd.quote
        });
      }

      // 2b. Hourly hours & profile
      var hUpd = resolveHourlyUpdate(
        runningHours,
        runningHoursInferred,
        txt,
        snap
      );
      if (hUpd.isHourly) {
        runningIsHourly = true;
        if (typeof hUpd.hours === "number" && hUpd.hours > 0) {
          runningHours = hUpd.hours;
          runningHoursInferred = hUpd.inferred;
        }
        if (hUpd.quote) {
          runningHourlyQuote = hUpd.quote;
        }
        var hrTextVal =
          runningHours !== null && runningHours > 0
            ? runningHours + (runningHours === 1 ? " hour" : " hours") + " (hourly)"
            : "Hourly engagement";
        mergedDraft.scopePages = hrTextVal;
        upsertConfirmed(/engagement\s*\/\s*hours/i, {
          label: "Engagement / Hours",
          value: hrTextVal,
          quote: hUpd.quote || runningHourlyQuote || hrTextVal
        });
      }
      if (snap.hourlyRateCard) {
        runningHourlyRateCard = snap.hourlyRateCard;
        var pConf = findConfirmedEntry(snap.confirmed, /engagement\s*profile/i);
        if (pConf) upsertConfirmed(/engagement\s*profile/i, pConf);
      }

      // 3. Budget
      if (typeof snap.budgetNumber === "number" && snap.budgetNumber > 0) {
        runningBudget = snap.budgetNumber;
        var bConf = findConfirmedEntry(snap.confirmed, /budget/i);
        var bDisp = Est ? Est.formatINR(runningBudget) : String(runningBudget);
        mergedDraft.budget = bDisp;
        upsertConfirmed(/budget/i, {
          label: "Budget",
          value: (bConf && bConf.value) || bDisp,
          quote: (bConf && bConf.quote) || bDisp
        });
        mergedMissing = mergedMissing.filter(function (m) {
          return !/budget/i.test(m.item || "");
        });
      }

      // 4. Target deadline
      if (snap.deadlineIso) {
        runningDeadline = snap.detectedDeadline;
        runningDeadlineIso = snap.deadlineIso;
        runningDeadlinePhrase = snap.deadlinePhrase;
        var dlDisp =
          Cal && typeof Cal.formatReadableDate === "function"
            ? Cal.formatReadableDate(runningDeadlineIso)
            : runningDeadlineIso;
        mergedDraft.targetDeadline = dlDisp;
        upsertConfirmed(/deadline|timeline/i, {
          label: "Target Deadline",
          value: dlDisp,
          quote: runningDeadlinePhrase || dlDisp
        });
        mergedMissing = mergedMissing.filter(function (m) {
          return !/deadline|timeline/i.test(m.item || "");
        });
      }

      // 5. Core Features & Deliverables additions
      var featureAdditions = extractFollowUpFeatureAdditions(txt, snap);
      if (featureAdditions.length > 0) {
        var addedLabels = featureAdditions.map(function (f) {
          return f.label;
        });
        if (!isConfirmedText(mergedDraft.coreFeatures)) {
          mergedDraft.coreFeatures = addedLabels.join(", ");
        } else {
          var existingLow = mergedDraft.coreFeatures.toLowerCase();
          var freshLabels = addedLabels.filter(function (lbl) {
            return existingLow.indexOf(lbl.toLowerCase()) === -1;
          });
          if (freshLabels.length > 0) {
            mergedDraft.coreFeatures =
              mergedDraft.coreFeatures + " + " + freshLabels.join(", ");
          }
        }
        featureAdditions.forEach(function (f) {
          appendUniqueConfirmed({
            label: "Added Feature",
            value: f.label,
            quote: f.quote || f.label
          });
          addDeliverableUnique("Core Feature (Follow-Up): " + f.label);
        });
        mergedMissing = mergedMissing.filter(function (m) {
          return !/feature/i.test(m.item || "");
        });
      }

      // 6. Content Owner / Definition of Done / Project Type / Deliverable
      if (isConfirmedText(snap.draftFields.projectType) && !isConfirmedText(mergedDraft.projectType)) {
        mergedDraft.projectType = snap.draftFields.projectType;
      }
      if (isConfirmedText(snap.draftFields.contentOwner)) {
        mergedDraft.contentOwner = snap.draftFields.contentOwner;
        var cConf = findConfirmedEntry(snap.confirmed, /content/i);
        if (cConf) upsertConfirmed(/content/i, cConf);
        mergedMissing = mergedMissing.filter(function (m) {
          return !/content/i.test(m.item || "");
        });
      }
      if (isConfirmedText(snap.draftFields.definitionOfDone)) {
        mergedDraft.definitionOfDone = snap.draftFields.definitionOfDone;
        var dodConf = findConfirmedEntry(snap.confirmed, /definition|launch/i);
        if (dodConf) upsertConfirmed(/definition|launch/i, dodConf);
        mergedMissing = mergedMissing.filter(function (m) {
          return !/definition/i.test(m.item || "");
        });
      }

      // 7. Merge new unclear phrases & deliverables
      (snap.unclear || []).forEach(function (u) {
        if (!u || !u.quote) return;
        var dupU = mergedUnclear.some(function (ex) {
          return ex && (ex.quote || "").toLowerCase() === (u.quote || "").toLowerCase();
        });
        if (!dupU) mergedUnclear.push(Object.assign({}, u));
      });
      (snap.deliverables || []).forEach(function (d) {
        if (d && d.text && !/confirm exact page/i.test(d.text)) {
          addDeliverableUnique(d.text);
        }
      });
    });

    // Recompute readiness score across the 5 core pillars of mergedDraft
    var pillars = 0;
    if (isConfirmedText(mergedDraft.scopePages) && mergedDraft.scopePages.toLowerCase().indexOf("to be confirmed") === -1) pillars += 1;
    if (isConfirmedText(mergedDraft.coreFeatures)) pillars += 1;
    if (isConfirmedText(mergedDraft.contentOwner)) pillars += 1;
    if (runningDeadlineIso) pillars += 1;
    if (isConfirmedText(mergedDraft.definitionOfDone)) pillars += 1;
    var readinessScore = Math.round((pillars / 5) * 100);
    var riskText = "High Risk of Scope Creep";
    if (readinessScore >= 80) riskText = "Ready for Kickoff";
    else if (readinessScore >= 40) riskText = "Moderate Risk — Clarify Gaps";

    var stitchedText = threadMessages
      .map(function (m, idx) {
        var header =
          idx === 0
            ? "[Original Request]"
            : "[Client Follow-Up #" + idx + "]";
        return header + "\n" + String(m.text || "").trim();
      })
      .join("\n\n");

    var latestSnap = {
      rawText: stitchedText,
      parserMode: base.parserMode,
      readinessScore: readinessScore,
      readinessLabel: readinessScore + "% Ready — " + riskText,
      confirmed: mergedConfirmed,
      unclear: mergedUnclear,
      missing: mergedMissing,
      draftFields: mergedDraft,
      deliverables: mergedDeliverables,
      questions: mergedQuestions,
      pageCount: runningPages,
      pagesInferred: runningPagesInferred,
      maintenanceMonths: runningMaint,
      maintenanceInferred: runningMaintInferred,
      maintenancePhrase: runningMaintPhrase,
      isHourly: runningIsHourly,
      hourlyHours: runningHours,
      hourlyHoursInferred: runningHoursInferred,
      hourlyQuote: runningHourlyQuote,
      hourlyRateCard: runningHourlyRateCard,
      budgetNumber: runningBudget,
      detectedDeadline: runningDeadline,
      deadlineIso: runningDeadlineIso,
      deadlinePhrase: runningDeadlinePhrase
    };

    var diffs = computeScopeDiff(base, latestSnap, threadMessages, Cal, Est);

    // Prepend urgent clarification questions when scope creep / margin alert occurs
    diffs.forEach(function (d) {
      if (d.tagType === "budget_alert" || d.tagType === "timeline_shift") {
        var qText =
          d.tagType === "budget_alert"
            ? "Given the added scope/budget shift (" + d.area + "), would you like to increase the budget or defer secondary items to Phase 2?"
            : "Confirm if the shifted timeline (" + d.latestValue + ") allows a phased launch for newly added features.";
        var hasQ = mergedQuestions.some(function (q) {
          return q.toLowerCase().indexOf(d.area.toLowerCase()) !== -1 && q.toLowerCase().indexOf("phase") !== -1;
        });
        if (!hasQ) {
          mergedQuestions.unshift(qText);
        }
      }
    });
    latestSnap.questions = mergedQuestions.slice(0, 6);

    return {
      latest: latestSnap,
      diffs: diffs,
      stitchedText: stitchedText
    };
  }

  global.BriefDiff = {
    formatMsgTimestamp: formatMsgTimestamp,
    buildSnapshotFromResult: buildSnapshotFromResult,
    resolvePageUpdate: resolvePageUpdate,
    resolveMaintenanceUpdate: resolveMaintenanceUpdate,
    extractFollowUpFeatureAdditions: extractFollowUpFeatureAdditions,
    computeScopeDiff: computeScopeDiff,
    stitchThread: stitchThread
  };
})(window);
