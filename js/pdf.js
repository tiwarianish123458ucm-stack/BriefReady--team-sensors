(function (global) {
  "use strict";

  /**
   * Sanitizes text for jsPDF standard Type1 Helvetica (WinAnsiEncoding)
   * so currency symbols, dashes, quotes, and arrows render as crisp vector text
   * with zero glyph corruption.
   */
  function pdfSafeText(str) {
    return String(str == null ? "" : str)
      .replace(/\u20B9\s*/g, "INR ")
      .replace(/\u20AC\s*/g, "EUR ")
      .replace(/\u00A3\s*/g, "GBP ")
      .replace(/[\u2192\u2794]/g, "->")
      .replace(/\u2190/g, "<-")
      .replace(/[\u2014\u2013]/g, "-")
      .replace(/\u2026/g, "...")
      .replace(/[\u201C\u201D]/g, '"')
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u2713\u2714]/g, "[x]")
      .replace(/[\u2022\u00B7]/g, "-")
      .replace(/\s+/g, " ")
      .replace(/[^\x20-\x7E\xA0-\xFF]/g, "")
      .trim();
  }

  function getActiveProfile() {
    if (
      global.BriefState &&
      typeof global.BriefState.getProfile === "function"
    ) {
      return global.BriefState.getProfile();
    }
    return {
      studioName: "BriefReady Studio",
      contactInfo: "",
      paymentDetails: "",
      currency: "₹",
      perPageRate: 1500,
      maintenanceRate: 1500
    };
  }

  function formatPdfCurrency(amount, currencyOverride) {
    var cur =
      currencyOverride === "$" || currencyOverride === "₹"
        ? currencyOverride
        : getActiveProfile().currency;
    var safe = Number.isFinite(amount) ? Math.round(amount) : 0;
    if (cur === "$") {
      return "$" + safe.toLocaleString("en-US");
    }
    return "INR " + safe.toLocaleString("en-IN");
  }

  function formatPdfINR(amount) {
    return formatPdfCurrency(amount);
  }

  function formatTodayReadable() {
    return new Date().toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric"
    });
  }

  function deriveProjectTitle(state) {
    var df = (state && state.draftFields) || {};
    var candidate =
      df.projectType && !/^to be confirmed$/i.test(df.projectType.trim())
        ? df.projectType.trim()
        : "";

    if (!candidate && df.scopePages && !/^to be confirmed$/i.test(df.scopePages.trim())) {
      candidate = df.scopePages.replace(/\s*\(page\/screen count to be confirmed\)/i, "").trim();
    }

    if (!candidate && Array.isArray(state && state.confirmed)) {
      for (var i = 0; i < state.confirmed.length; i += 1) {
        var c = state.confirmed[i];
        if (c && c.label !== "Budget" && c.label !== "Target Deadline" && c.value) {
          candidate = c.value;
          break;
        }
      }
    }

    if (!candidate && Array.isArray(state && state.deliverables) && state.deliverables.length > 0) {
      var rawDeliv = String(state.deliverables[0].text || "")
        .replace(/^[^:]+:\s*/, "")
        .trim();
      if (rawDeliv && !/confirm exact page/i.test(rawDeliv)) {
        candidate = rawDeliv;
      }
    }

    if (!candidate) return "Client Project";
    var cleaned = pdfSafeText(candidate).replace(/[.]+$/, "").trim();
    if (!cleaned) return "Client Project";
    return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  }

  function buildPdfFilename(projectTitle) {
    var slug = pdfSafeText(projectTitle)
      .replace(/[^A-Za-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 60);
    return (slug || "Project") + "_SOW.pdf";
  }

  function normalizeStatusLabel(rawStatus) {
    if (rawStatus === "confirmed") return "Confirmed";
    if (rawStatus === "unclear") return "Unclear";
    return "Missing";
  }

  function findOverrideStatus(overrides, prefix, matchRe) {
    var keys = Object.keys(overrides || {});
    for (var i = 0; i < keys.length; i += 1) {
      var k = keys[i];
      if (k.indexOf(prefix) === 0 && matchRe.test(k)) {
        return overrides[k];
      }
    }
    return null;
  }

  /**
   * Builds the 6 audited scope items for Section 1 using grounded confirmed/unclear/missing
   * entries plus any manual status overrides from Brief Review.
   */
  function buildAuditedScopeItems(state) {
    var df = (state && state.draftFields) || {};
    var confirmed = (state && state.confirmed) || [];
    var unclear = (state && state.unclear) || [];
    var missing = (state && state.missing) || [];
    var overrides = (state && state.reviewOverrides) || {};

    function findConfirmed(re) {
      return confirmed.find(function (c) {
        return c && re.test(c.label || "");
      });
    }
    function findUnclear(re) {
      return unclear.find(function (u) {
        return u && (re.test(u.term || "") || re.test(u.note || ""));
      });
    }
    function findMissing(re) {
      return missing.find(function (m) {
        return m && re.test(m.item || "");
      });
    }

    // 1. Scope / Pages / Engagement
    var scopeConf = findConfirmed(/scope|pages|engagement\s*\/\s*hours|project\s*type/i);
    var scopeUnc = findUnclear(/zomato|simple|modern|clean|scope/i);
    var scopeMiss = findMissing(/scope|page|estimated\s*hours/i);
    var scopeOverride =
      findOverrideStatus(overrides, "conf_", /Scope|Engagement|Project Type/i) ||
      findOverrideStatus(overrides, "miss_", /Scope|page|estimated\s*hours/i);
    var scopeStatus = scopeOverride
      ? normalizeStatusLabel(scopeOverride)
      : scopeConf && !scopeMiss
        ? "Confirmed"
        : scopeConf || scopeUnc
          ? "Unclear"
          : "Missing";
    var scopeVal =
      df.scopePages && !/^to be confirmed$/i.test(df.scopePages)
        ? df.scopePages
        : df.projectType || "To be confirmed";
    var scopeQuote =
      (scopeConf && scopeConf.quote) || (scopeUnc && scopeUnc.quote) || null;

    // 2. Core Features
    var featConf = findConfirmed(/feature|responsibility/i);
    var featUnc = findUnclear(/basic\s*seo|zomato|simple/i);
    var featOverride =
      findOverrideStatus(overrides, "conf_", /Feature/i) ||
      findOverrideStatus(overrides, "miss_", /feature/i);
    var featStatus = featOverride
      ? normalizeStatusLabel(featOverride)
      : featConf
        ? "Confirmed"
        : featUnc
          ? "Unclear"
          : "Missing";
    var featVal = df.coreFeatures || "To be confirmed";
    var featQuote =
      (featConf && featConf.quote) || (featUnc && featUnc.quote) || null;

    // 3. Content Owner
    var contConf = findConfirmed(/content/i);
    var contOverride =
      findOverrideStatus(overrides, "conf_", /Content/i) ||
      findOverrideStatus(overrides, "miss_", /content/i);
    var contStatus = contOverride
      ? normalizeStatusLabel(contOverride)
      : contConf
        ? "Confirmed"
        : "Missing";
    var contVal = df.contentOwner || "To be confirmed";
    var contQuote = contConf ? contConf.quote : null;

    // 4. Target Deadline
    var dlConf = findConfirmed(/deadline|timeline/i);
    var dlUnc = findUnclear(/timeline|deadline|asap|quick|jaldi|urgent|rush|fri|tmrw|eod/i);
    var dlOverride =
      findOverrideStatus(overrides, "conf_", /Deadline/i) ||
      findOverrideStatus(overrides, "miss_", /deadline/i);
    var dlStatus = dlOverride
      ? normalizeStatusLabel(dlOverride)
      : dlConf
        ? "Confirmed"
        : dlUnc
          ? "Unclear"
          : "Missing";
    var dlVal = df.targetDeadline || "To be confirmed";
    var dlQuote =
      (dlConf && dlConf.quote) ||
      (dlUnc && dlUnc.quote) ||
      (state && state.autoDetectedDeadlinePhrase) ||
      null;

    // 5. Budget
    var budConf = findConfirmed(/budget/i);
    var budOverride =
      findOverrideStatus(overrides, "conf_", /Budget/i) ||
      findOverrideStatus(overrides, "miss_", /budget/i);
    var budStatus = budOverride
      ? normalizeStatusLabel(budOverride)
      : budConf
        ? "Confirmed"
        : "Missing";
    var budVal = df.budget || "To be confirmed";
    var budQuote = budConf ? budConf.quote : null;

    // 6. Definition of Done
    var dodConf = findConfirmed(/definition\s*of\s*done|launch/i);
    var dodOverride =
      findOverrideStatus(overrides, "conf_", /Definition/i) ||
      findOverrideStatus(overrides, "miss_", /Definition/i);
    var dodVal = df.definitionOfDone || "To be confirmed";
    var dodStatus = dodOverride
      ? normalizeStatusLabel(dodOverride)
      : dodConf || !/^to be confirmed$/i.test(dodVal)
        ? "Confirmed"
        : "Missing";
    var dodQuote = dodConf ? dodConf.quote : null;

    return [
      {
        label: "Scope / Pages",
        status: scopeStatus,
        value: scopeVal,
        quote: scopeQuote
      },
      {
        label: "Core Features",
        status: featStatus,
        value: featVal,
        quote: featQuote
      },
      {
        label: "Content Owner",
        status: contStatus,
        value: contVal,
        quote: contQuote
      },
      {
        label: "Target Deadline",
        status: dlStatus,
        value: dlVal,
        quote: dlQuote
      },
      {
        label: "Budget",
        status: budStatus,
        value: budVal,
        quote: budQuote
      },
      {
        label: "Definition of Done",
        status: dodStatus,
        value: dodVal,
        quote: dodQuote
      }
    ];
  }

  /**
   * Generates and triggers download of a clean vector-text black-and-white A4 PDF
   * ("Statement of Work & Project Proposal") from the active BriefReady session.
   */
  function exportSowPdf(state) {
    if (!global.jspdf || typeof global.jspdf.jsPDF !== "function") {
      throw new Error("PDF generator library is not loaded.");
    }

    var Est = global.BriefEstimator;
    var Cal = global.BriefCalendar;
    var JsPDF = global.jspdf.jsPDF;

    var doc = new JsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4"
    });

    var pageWidth = doc.internal.pageSize.getWidth();
    var pageHeight = doc.internal.pageSize.getHeight();
    var marginX = 18;
    var topMargin = 18;
    var bottomMargin = 20;
    var contentWidth = pageWidth - marginX * 2;
    var y = topMargin;

    function ensureSpace(neededMm) {
      if (y + neededMm > pageHeight - bottomMargin) {
        doc.addPage();
        y = topMargin;
      }
    }

    function drawRule(spaceBefore, spaceAfter, grayVal, lineWidth) {
      ensureSpace((spaceBefore || 0) + (spaceAfter || 0) + 2);
      y += spaceBefore || 0;
      doc.setDrawColor(grayVal != null ? grayVal : 180);
      doc.setLineWidth(lineWidth || 0.25);
      doc.line(marginX, y, pageWidth - marginX, y);
      y += spaceAfter || 0;
    }

    function drawWrappedText(text, x, fontSize, style, colorGray, maxW, lineHeight) {
      var clean = pdfSafeText(text);
      if (!clean) return;
      doc.setFont("helvetica", style || "normal");
      doc.setFontSize(fontSize || 10);
      doc.setTextColor(colorGray != null ? colorGray : 20);
      var lh = lineHeight || (fontSize || 10) * 0.45;
      var lines = doc.splitTextToSize(clean, maxW || contentWidth);
      for (var i = 0; i < lines.length; i += 1) {
        ensureSpace(lh + 1);
        doc.text(lines[i], x, y);
        y += lh;
      }
    }

    function drawSectionHeading(title) {
      ensureSpace(14);
      y += 4;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.setTextColor(15);
      doc.text(pdfSafeText(title), marginX, y);
      y += 2;
      doc.setDrawColor(30);
      doc.setLineWidth(0.4);
      doc.line(marginX, y, pageWidth - marginX, y);
      y += 5;
    }

    var profile = getActiveProfile();
    var projectTitle = deriveProjectTitle(state);
    var todayStr = formatTodayReadable();

    // ---------- HEADER ----------
    drawWrappedText(
      "Statement of Work & Project Proposal",
      marginX,
      18,
      "bold",
      10,
      contentWidth,
      7.5
    );
    y += 0.5;
    drawWrappedText(
      "Project: " + projectTitle,
      marginX,
      11.5,
      "bold",
      35,
      contentWidth,
      5.5
    );
    drawWrappedText(
      "From: " +
        profile.studioName +
        (profile.contactInfo ? "   |   " + profile.contactInfo : ""),
      marginX,
      9.6,
      "normal",
      45,
      contentWidth,
      4.6
    );
    drawWrappedText(
      "Date: " + todayStr + "   |   Prepared via BriefReady",
      marginX,
      9.2,
      "normal",
      90,
      contentWidth,
      4.5
    );
    drawRule(2, 4, 25, 0.55);

    // ---------- SECTION 1: AUDITED SCOPE & GROUNDED REQUIREMENTS ----------
    drawSectionHeading("1. Audited Scope & Grounded Requirements");

    var scopeItems = buildAuditedScopeItems(state);
    scopeItems.forEach(function (item, idx) {
      var headerLine =
        idx +
        1 +
        ". " +
        item.label +
        " [" +
        item.status +
        "]: " +
        pdfSafeText(item.value || "To be confirmed");
      var showQuote =
        (item.status === "Confirmed" || item.status === "Unclear") &&
        Boolean(item.quote);

      ensureSpace(showQuote ? 12 : 7);
      drawWrappedText(headerLine, marginX, 10, "bold", 20, contentWidth, 4.6);

      if (showQuote) {
        drawWrappedText(
          'Client quote: "' + pdfSafeText(item.quote) + '"',
          marginX + 5,
          9.2,
          "italic",
          80,
          contentWidth - 5,
          4.3
        );
      }
      y += 1.6;
    });

    // Include any additional unclear terms not already surfaced in the 6 core items
    var usedQuotes = {};
    scopeItems.forEach(function (s) {
      if (s.quote) usedQuotes[pdfSafeText(s.quote).toLowerCase()] = true;
    });
    var extraUnclear = ((state && state.unclear) || []).filter(function (u) {
      return u && u.quote && !usedQuotes[pdfSafeText(u.quote).toLowerCase()];
    });
    if (extraUnclear.length > 0) {
      ensureSpace(10);
      y += 1;
      drawWrappedText(
        "Additional Flagged Ambiguities [Unclear]:",
        marginX,
        9.5,
        "bold",
        40,
        contentWidth,
        4.5
      );
      extraUnclear.forEach(function (u) {
        ensureSpace(9);
        drawWrappedText(
          '- "' + pdfSafeText(u.quote) + '" - ' + pdfSafeText(u.note),
          marginX + 4,
          9.2,
          "italic",
          75,
          contentWidth - 4,
          4.2
        );
      });
      y += 1.5;
    }

    // ---------- SCOPE CHANGE LOG (Original Request -> Latest) WHENEVER FOLLOW-UPS EXIST ----------
    var threadMsgs = (state && state.messageThread) || [];
    var scopeDiffs = (state && state.scopeDiffs) || [];
    if (threadMsgs.length >= 2 || scopeDiffs.length > 0) {
      ensureSpace(16);
      y += 2;
      drawWrappedText(
        "Scope Change Log (Original Request -> Latest):",
        marginX,
        10.5,
        "bold",
        15,
        contentWidth,
        5
      );
      var fuPdfCount = Math.max(0, threadMsgs.length - 1);
      drawWrappedText(
        "Comparing Original Request vs. " +
          fuPdfCount +
          (fuPdfCount === 1 ? " client follow-up." : " client follow-ups."),
        marginX,
        9.1,
        "normal",
        80,
        contentWidth,
        4.2
      );
      y += 0.6;
      if (scopeDiffs.length === 0) {
        drawWrappedText(
          "- No scope, timeline, maintenance, or budget changes between Original Request and Latest Client Messages.",
          marginX + 3,
          9.3,
          "italic",
          75,
          contentWidth - 3,
          4.3
        );
      } else {
        scopeDiffs.forEach(function (d) {
          ensureSpace(12);
          var tag = "[" + pdfSafeText(d.tagLabel || "CHANGE") + "] ";
          drawWrappedText(
            "- " + tag + pdfSafeText(d.area) + ": " + pdfSafeText(d.summary),
            marginX + 2,
            9.5,
            "bold",
            25,
            contentWidth - 2,
            4.4
          );
          var fuNum = Math.max(1, (d.messageIndex || threadMsgs.length) - 1);
          var detailLine =
            "Original Request: " +
            pdfSafeText(d.baselineValue) +
            " -> Latest: " +
            pdfSafeText(d.latestValue) +
            (d.quote
              ? " | Client Follow-Up #" +
                fuNum +
                ' quote: "' +
                pdfSafeText(d.quote) +
                '"'
              : "");
          drawWrappedText(
            detailLine,
            marginX + 6,
            8.9,
            "italic",
            75,
            contentWidth - 6,
            4.1
          );
          y += 0.8;
        });
      }
      y += 1.5;
    }

    // ---------- SECTION 2: AGREED DELIVERABLES ----------
    drawSectionHeading("2. Agreed Deliverables");

    var allDeliverables = (state && state.deliverables) || [];
    var checkedDeliverables = allDeliverables.filter(function (d) {
      return d && d.done;
    });
    var activeDeliverables =
      checkedDeliverables.length > 0 ? checkedDeliverables : allDeliverables;

    if (activeDeliverables.length === 0) {
      drawWrappedText(
        "No deliverables finalized yet - pending client confirmation.",
        marginX,
        9.8,
        "italic",
        85,
        contentWidth,
        4.6
      );
    } else {
      activeDeliverables.forEach(function (deliv) {
        var prefix = deliv.done ? "[x] " : "- ";
        drawWrappedText(
          prefix + pdfSafeText(deliv.text),
          marginX + 2,
          9.8,
          "normal",
          25,
          contentWidth - 2,
          4.6
        );
        y += 0.8;
      });
    }

    // ---------- SECTION 3: OUT-OF-SCOPE GUARDRAIL & OPEN CLARIFICATIONS ----------
    drawSectionHeading("3. Out-of-Scope Guardrail & Open Clarifications");

    var guardrailText =
      "OUT-OF-SCOPE GUARDRAIL: Any item marked [Unclear] or [Missing] in Section 1 is explicitly excluded from fixed-scope delivery and timeline commitments until confirmed in writing by the client. Additional features, revisions, or scope changes requested after kickoff will be quoted and scheduled separately.";
    drawWrappedText(guardrailText, marginX, 9.6, "bold", 30, contentWidth, 4.5);
    y += 2.5;

    var questions = (state && state.questions) || [];
    drawWrappedText(
      "Ranked Clarification Questions (" + questions.length + "):",
      marginX,
      10,
      "bold",
      20,
      contentWidth,
      4.8
    );
    y += 0.8;

    if (questions.length === 0) {
      drawWrappedText(
        "All clarification questions have been resolved.",
        marginX + 2,
        9.6,
        "italic",
        85,
        contentWidth - 2,
        4.5
      );
    } else {
      questions.forEach(function (q, i) {
        drawWrappedText(
          i + 1 + ". " + pdfSafeText(q),
          marginX + 2,
          9.6,
          "normal",
          25,
          contentWidth - 2,
          4.5
        );
        y += 0.8;
      });
    }

    // ---------- SECTION 4: INVESTMENT ESTIMATE & MILESTONE SCHEDULE ----------
    drawSectionHeading("4. Investment Estimate & Milestone Schedule");

    var estimate = (state && state.estimate) || {};
    var costMode = estimate.costMode === "hourly" ? "hourly" : "packages";
    var totalAmount = 0;

    if (costMode === "packages") {
      var bd = Est.getPackageBreakdown(
        estimate.selectedPackage,
        estimate.priceList,
        estimate
      );
      var pkgLabel = bd.plan
        ? bd.plan.name + " (" + bd.plan.subtitle + ")"
        : "No package selected";
      drawWrappedText(
        "Pricing Mode: Fixed Package - " + pkgLabel,
        marginX,
        10,
        "bold",
        20,
        contentWidth,
        4.8
      );

      if (bd.plan && bd.items.length > 0) {
        var sowPl = bd.calc.priceList;
        var sowEffRate = bd.calc.effectiveMaintRate || Est.getEffectiveMaintenanceRate(sowPl);
        y += 0.8;
        bd.items.forEach(function (it) {
          var lineDesc = it.title;
          if (/maintenance/i.test(it.title) && !/[×x@]/i.test(it.title)) {
            lineDesc += " @ " + formatPdfINR(sowEffRate) + "/mo";
          }
          drawWrappedText(
            "- " + pdfSafeText(lineDesc) + ": " + formatPdfINR(it.amount),
            marginX + 3,
            9.6,
            "normal",
            35,
            contentWidth - 3,
            4.5
          );
        });
        drawWrappedText(
          "- Subtotal: " + formatPdfINR(bd.subtotal),
          marginX + 3,
          9.6,
          "normal",
          35,
          contentWidth - 3,
          4.5
        );
        if (bd.discountPercent > 0) {
          drawWrappedText(
            "- Discount (" +
              bd.discountPercent +
              "%): -" +
              formatPdfINR(bd.discountAmount),
            marginX + 3,
            9.6,
            "normal",
            50,
            contentWidth - 3,
            4.5
          );
        }
        totalAmount = bd.total;
      }
    } else {
      var missingCount = ((state && state.missing) || []).length;
      var totals = Est.calculateEstimateTotals(estimate, missingCount);
      var rateObj = Est.RATE_CARDS.find(function (rc) {
        return rc.id === (estimate.rateCard || "freelancer");
      });
      var tierObj = Est.SERVICE_TIERS.find(function (t) {
        return t.id === estimate.selectedTier;
      });
      var hourlyHeader =
        "Pricing Mode: Hourly / Itemized (" +
        (rateObj ? rateObj.label : "Custom") +
        " @ " +
        formatPdfINR(totals.hourlyRate) +
        "/hr" +
        (tierObj ? ", " + tierObj.name + " preset" : "") +
        ")";
      drawWrappedText(hourlyHeader, marginX, 10, "bold", 20, contentWidth, 4.8);

      var incItems = (estimate.lineItems || []).filter(function (it) {
        return it && it.included;
      });
      if (incItems.length > 0) {
        y += 0.8;
        incItems.forEach(function (it) {
          var hrsPart =
            Number(it.hours) > 0 ? " (" + it.hours + " hrs)" : "";
          var amtPart =
            Number(it.amount) > 0 ? formatPdfINR(it.amount) : "Included / TBC";
          drawWrappedText(
            "- " + pdfSafeText(it.label) + hrsPart + ": " + amtPart,
            marginX + 3,
            9.6,
            "normal",
            35,
            contentWidth - 3,
            4.5
          );
        });
      }
      drawWrappedText(
        "- Subtotal: " + formatPdfINR(totals.baseSubtotal),
        marginX + 3,
        9.6,
        "normal",
        35,
        contentWidth - 3,
        4.5
      );
      if (totals.discountPercent > 0) {
        drawWrappedText(
          "- Discount (" +
            totals.discountPercent +
            "%): -" +
            formatPdfINR(totals.discountAmount),
          marginX + 3,
          9.6,
          "normal",
          50,
          contentWidth - 3,
          4.5
        );
      }
      totalAmount = totals.finalTotal;
    }

    y += 1.2;
    drawWrappedText(
      "Total Investment Estimate: " + formatPdfINR(totalAmount),
      marginX,
      10.8,
      "bold",
      10,
      contentWidth,
      5.2
    );

    var targetRaw = String(estimate.clientTargetBudget || "").replace(/[^\d.]/g, "");
    if (targetRaw) {
      var targetNum = Math.round(parseFloat(targetRaw));
      if (Number.isFinite(targetNum) && targetNum > 0) {
        drawWrappedText(
          "Client Target Budget Stated: " + formatPdfINR(targetNum),
          marginX,
          9.3,
          "normal",
          80,
          contentWidth,
          4.4
        );
      }
    }

    var pStart = Math.round(totalAmount * 0.4);
    var pApproval = Math.round(totalAmount * 0.3);
    var pDelivery = Math.max(0, totalAmount - pStart - pApproval);

    y += 1.5;
    drawWrappedText(
      "Payment Terms & Milestone Split:",
      marginX,
      10,
      "bold",
      20,
      contentWidth,
      4.8
    );
    drawWrappedText(
      "- 40% to start (Kickoff): " + formatPdfINR(pStart),
      marginX + 3,
      9.5,
      "normal",
      35,
      contentWidth - 3,
      4.4
    );
    drawWrappedText(
      "- 30% at design approval: " + formatPdfINR(pApproval),
      marginX + 3,
      9.5,
      "normal",
      35,
      contentWidth - 3,
      4.4
    );
    drawWrappedText(
      "- 30% on final delivery: " + formatPdfINR(pDelivery),
      marginX + 3,
      9.5,
      "normal",
      35,
      contentWidth - 3,
      4.4
    );
    drawWrappedText(
      "Payable to: " + profile.studioName,
      marginX + 3,
      9.3,
      "bold",
      30,
      contentWidth - 3,
      4.4
    );
    if (profile.paymentDetails) {
      drawWrappedText(
        "UPI / Payment Details: " + profile.paymentDetails,
        marginX + 3,
        9.3,
        "normal",
        30,
        contentWidth - 3,
        4.4
      );
    }
    if (profile.contactInfo) {
      drawWrappedText(
        "Billing Contact: " + profile.contactInfo,
        marginX + 3,
        9.1,
        "normal",
        60,
        contentWidth - 3,
        4.3
      );
    }

    y += 2.5;
    var calEvents = ((state && state.calendarEvents) || [])
      .slice()
      .sort(function (a, b) {
        return String(a.date || "").localeCompare(String(b.date || ""));
      });

    drawWrappedText(
      "Pinned Work Calendar Schedule (" + calEvents.length + "):",
      marginX,
      10,
      "bold",
      20,
      contentWidth,
      4.8
    );
    y += 0.6;

    if (calEvents.length === 0) {
      drawWrappedText(
        "No tasks or deadlines currently pinned to the Work Calendar.",
        marginX + 3,
        9.5,
        "italic",
        85,
        contentWidth - 3,
        4.4
      );
    } else {
      calEvents.forEach(function (ev) {
        var typeLabel =
          ev.type === "deadline"
            ? "Deadline"
            : ev.type === "checkin"
              ? "Client Check-in"
              : "Deliverable";
        var statusTag = ev.done ? " [Done]" : "";
        var dateFormatted = Cal ? Cal.formatReadableDate(ev.date) : ev.date;
        var overdueTag =
          ev.type === "deadline" && Cal && Cal.isDatePassed(ev.date)
            ? " (DEADLINE PASSED)"
            : "";
        drawWrappedText(
          "- " +
            pdfSafeText(dateFormatted) +
            " [" +
            typeLabel +
            "] " +
            pdfSafeText(ev.title) +
            statusTag +
            overdueTag,
          marginX + 3,
          9.5,
          "normal",
          30,
          contentWidth - 3,
          4.5
        );
      });
    }

    // ---------- FOOTERS ACROSS ALL PAGES ----------
    var totalPages = doc.getNumberOfPages();
    for (var p = 1; p <= totalPages; p += 1) {
      doc.setPage(p);
      doc.setDrawColor(210);
      doc.setLineWidth(0.2);
      doc.line(marginX, pageHeight - 13, pageWidth - marginX, pageHeight - 13);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(115);
      doc.text(
        pdfSafeText("Statement of Work & Project Proposal  |  " + profile.studioName),
        marginX,
        pageHeight - 8.5
      );
      doc.text(
        "Page " + p + " of " + totalPages,
        pageWidth - marginX,
        pageHeight - 8.5,
        { align: "right" }
      );
    }

    var filename = buildPdfFilename(projectTitle);
    doc.save(filename);
    return filename;
  }

  function buildInvoiceFilename(projectTitle) {
    var slug = pdfSafeText(projectTitle)
      .replace(/[^A-Za-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 60);
    return (slug || "Project") + "_Invoice.pdf";
  }

  function generateInvoiceNumber() {
    var year = new Date().getFullYear();
    var code = 1000 + Math.floor(Math.random() * 9000);
    return "INV-" + year + "-" + code;
  }

  function resolveInvoiceDueDate(state, Cal) {
    var calEvents = (state && state.calendarEvents) || [];
    var pinnedDl = calEvents.find(function (ev) {
      return ev && ev.type === "deadline" && ev.date;
    });
    var df = (state && state.draftFields) || {};
    var dlIso =
      (pinnedDl && pinnedDl.date) ||
      (state && state.autoDetectedDeadlineIso) ||
      (Cal && Cal.parseConfirmedDeadline ? Cal.parseConfirmedDeadline(df.targetDeadline) : null);

    if (dlIso && Cal && typeof Cal.formatReadableDate === "function") {
      return Cal.formatReadableDate(dlIso);
    }
    if (
      df.targetDeadline &&
      !/to be confirmed/i.test(df.targetDeadline)
    ) {
      return pdfSafeText(df.targetDeadline);
    }
    return "Upon Milestone Completion";
  }

  /**
   * Generates and triggers download of a crisp minimalist black-and-white A4 commercial
   * invoice (`<Project_Title>_Invoice.pdf`) matching the active Cost Estimate.
   */
  function exportInvoicePdf(state) {
    if (!global.jspdf || typeof global.jspdf.jsPDF !== "function") {
      throw new Error("PDF generator library is not loaded.");
    }

    var Est = global.BriefEstimator;
    var Cal = global.BriefCalendar;
    var JsPDF = global.jspdf.jsPDF;

    var doc = new JsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4"
    });

    var pageWidth = doc.internal.pageSize.getWidth();
    var pageHeight = doc.internal.pageSize.getHeight();
    var marginX = 18;
    var topMargin = 18;
    var bottomMargin = 20;
    var contentWidth = pageWidth - marginX * 2;
    var y = topMargin;

    function ensureSpace(neededMm) {
      if (y + neededMm > pageHeight - bottomMargin) {
        doc.addPage();
        y = topMargin;
        return true;
      }
      return false;
    }

    function drawWrappedText(text, x, fontSize, style, colorGray, maxW, lineHeight) {
      var clean = pdfSafeText(text);
      if (!clean) return;
      doc.setFont("helvetica", style || "normal");
      doc.setFontSize(fontSize || 10);
      doc.setTextColor(colorGray != null ? colorGray : 20);
      var lh = lineHeight || (fontSize || 10) * 0.44;
      var lines = doc.splitTextToSize(clean, maxW || contentWidth);
      for (var i = 0; i < lines.length; i += 1) {
        ensureSpace(lh + 1);
        doc.text(lines[i], x, y);
        y += lh;
      }
    }

    var profile = getActiveProfile();
    var projectTitle = deriveProjectTitle(state);
    var invoiceNumber = generateInvoiceNumber();
    var issueDate = formatTodayReadable();
    var dueDate = resolveInvoiceDueDate(state, Cal);

    // ---------- 1. INVOICE HEADER ----------
    var headerTopY = y;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    doc.setTextColor(10);
    doc.text("INVOICE", marginX, headerTopY + 5);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.2);
    doc.setTextColor(95);
    doc.text("Commercial Project Invoice", marginX, headerTopY + 11.5);

    // Right-aligned invoice metadata
    var rightX = pageWidth - marginX;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.8);
    doc.setTextColor(15);
    doc.text("Invoice No: " + invoiceNumber, rightX, headerTopY + 1, { align: "right" });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.2);
    doc.setTextColor(55);
    doc.text("Issue Date: " + pdfSafeText(issueDate), rightX, headerTopY + 6.5, { align: "right" });
    doc.text("Due Date: " + pdfSafeText(dueDate), rightX, headerTopY + 12, { align: "right" });

    y = headerTopY + 17.5;
    drawWrappedText(
      "From: " + profile.studioName,
      marginX,
      9.8,
      "bold",
      20,
      contentWidth,
      4.5
    );
    if (profile.contactInfo) {
      drawWrappedText(
        profile.contactInfo,
        marginX,
        8.9,
        "normal",
        65,
        contentWidth,
        4.2
      );
    }

    y += 1.5;
    doc.setDrawColor(20);
    doc.setLineWidth(0.6);
    doc.line(marginX, y, pageWidth - marginX, y);
    y += 7;

    // ---------- 2. PROJECT & CLIENT SUMMARY ----------
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.setTextColor(15);
    doc.text("PROJECT & SCOPE SUMMARY", marginX, y);
    y += 5;

    drawWrappedText(
      "Project: " + projectTitle,
      marginX,
      10.5,
      "bold",
      20,
      contentWidth,
      4.8
    );
    y += 1;

    var scopeItems = buildAuditedScopeItems(state);
    var confirmedScope = scopeItems.filter(function (s) {
      return s.status === "Confirmed";
    });
    if (confirmedScope.length > 0) {
      confirmedScope.forEach(function (item) {
        drawWrappedText(
          "- " + item.label + ": " + pdfSafeText(item.value),
          marginX + 2,
          9.2,
          "normal",
          45,
          contentWidth - 2,
          4.2
        );
      });
    } else {
      drawWrappedText(
        "- Confirmed scope requirements: As agreed per project brief",
        marginX + 2,
        9.2,
        "normal",
        65,
        contentWidth - 2,
        4.2
      );
    }

    var allDeliv = (state && state.deliverables) || [];
    var checkedDeliv = allDeliv.filter(function (d) {
      return d && d.done;
    });
    var summaryDeliv = checkedDeliv.length > 0 ? checkedDeliv : allDeliv;
    if (summaryDeliv.length > 0) {
      y += 1.5;
      drawWrappedText(
        "Agreed Deliverables:",
        marginX,
        9.4,
        "bold",
        25,
        contentWidth,
        4.4
      );
      summaryDeliv.forEach(function (d) {
        drawWrappedText(
          "- " + pdfSafeText(d.text),
          marginX + 2,
          9.1,
          "normal",
          45,
          contentWidth - 2,
          4.2
        );
      });
    }

    y += 5;

    // ---------- 3. ITEMIZED COST BREAKDOWN TABLE ----------
    var estimate = (state && state.estimate) || {};
    var costMode = estimate.costMode === "hourly" ? "hourly" : "packages";
    var rows = [];
    var subtotal = 0;
    var discountPercent = 0;
    var discountAmount = 0;
    var finalTotal = 0;
    var modeSubtitle = "";

    if (costMode === "packages") {
      var bd = Est.getPackageBreakdown(
        estimate.selectedPackage,
        estimate.priceList,
        estimate
      );
      modeSubtitle = bd.plan
        ? "Package Tier: " + bd.plan.name + " (" + bd.plan.subtitle + ")"
        : "Package Tier: None selected";

      if (bd.plan && bd.items.length > 0) {
        var pl = bd.calc.priceList;
        var effMaintRate = bd.calc.effectiveMaintRate || Est.getEffectiveMaintenanceRate(pl);
        bd.items.forEach(function (it) {
          var basis = bd.plan.name + " Package";
          if (/website design/i.test(it.title)) {
            basis = bd.plan.name + " (" + pl.pages + (pl.pages === 1 ? " page)" : " pages)");
          } else if (/maintenance/i.test(it.title)) {
            basis =
              formatPdfINR(effMaintRate) +
              "/mo x " +
              pl.maintenanceMonths +
              (pl.maintenanceMonths === 1 ? " mo" : " mos");
          } else {
            basis = bd.plan.name + " (Fixed)";
          }
          rows.push({
            desc: it.title,
            sub: it.subtitle,
            basis: basis,
            amountText: formatPdfINR(it.amount)
          });
        });
        subtotal = bd.subtotal;
        discountPercent = bd.discountPercent;
        discountAmount = bd.discountAmount;
        finalTotal = bd.total;
      }
    } else {
      var missingCount = ((state && state.missing) || []).length;
      var totals = Est.calculateEstimateTotals(estimate, missingCount);
      var hrPl = Est.normalizePriceList(estimate.priceList);
      var hrEffMaintRate = Est.getEffectiveMaintenanceRate(hrPl);
      var rateObj = Est.RATE_CARDS.find(function (rc) {
        return rc.id === (estimate.rateCard || "freelancer");
      });
      var tierObj = Est.SERVICE_TIERS.find(function (t) {
        return t.id === estimate.selectedTier;
      });
      modeSubtitle =
        "Hourly / Itemized (" +
        (rateObj ? rateObj.label : "Custom") +
        " @ " +
        formatPdfINR(totals.hourlyRate) +
        "/hr" +
        (tierObj ? ", " + tierObj.name + " preset" : "") +
        ")";

      var incItems = (estimate.lineItems || []).filter(function (it) {
        return it && it.included;
      });
      incItems.forEach(function (it) {
        var hrs = Number(it.hours) || 0;
        var amt = Number(it.amount) || 0;
        var basis =
          it.source === "maintenance" && hrPl.maintenanceMonths > 0
            ? formatPdfINR(hrEffMaintRate) +
              "/mo x " +
              hrPl.maintenanceMonths +
              (hrPl.maintenanceMonths === 1 ? " mo" : " mos")
            : hrs > 0
              ? formatPdfINR(totals.hourlyRate) + "/hr x " + hrs + " hrs"
              : amt > 0
                ? "Fixed Deliverable"
                : "Included / TBC";
        rows.push({
          desc: it.label,
          sub: "",
          basis: basis,
          amountText: amt > 0 ? formatPdfINR(amt) : "Included"
        });
      });

      subtotal = totals.baseSubtotal;
      discountPercent = totals.discountPercent;
      discountAmount = totals.discountAmount;
      finalTotal = totals.finalTotal;
    }

    if (rows.length === 0) {
      rows.push({
        desc: "Project Scope (Pending Package or Line Item Selection)",
        sub: "",
        basis: "To be confirmed",
        amountText: formatPdfINR(0)
      });
    }

    ensureSpace(24);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.setTextColor(15);
    doc.text("ITEMIZED COST BREAKDOWN", marginX, y);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.8);
    doc.setTextColor(85);
    doc.text(pdfSafeText(modeSubtitle), pageWidth - marginX, y, { align: "right" });
    y += 4;

    var colDescX = marginX + 2;
    var colDescW = 86;
    var colBasisX = marginX + 92;
    var colBasisW = 48;
    var colAmtX = pageWidth - marginX - 2;

    function drawTableHeader() {
      doc.setFillColor(244, 244, 244);
      doc.rect(marginX, y, contentWidth, 7.5, "F");
      doc.setDrawColor(30);
      doc.setLineWidth(0.35);
      doc.line(marginX, y, pageWidth - marginX, y);
      doc.line(marginX, y + 7.5, pageWidth - marginX, y + 7.5);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.6);
      doc.setTextColor(15);
      doc.text("Line Item / Deliverable Description", colDescX, y + 5.1);
      doc.text("Rate / Basis", colBasisX, y + 5.1);
      doc.text("Amount", colAmtX, y + 5.1, { align: "right" });
      y += 7.5;
    }

    drawTableHeader();

    rows.forEach(function (row) {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9.3);
      var descLines = doc.splitTextToSize(pdfSafeText(row.desc), colDescW);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.2);
      var subLines = row.sub
        ? doc.splitTextToSize(pdfSafeText(row.sub), colDescW)
        : [];

      doc.setFontSize(8.8);
      var basisLines = doc.splitTextToSize(pdfSafeText(row.basis), colBasisW);

      var textLineCount = Math.max(
        descLines.length + subLines.length,
        basisLines.length,
        1
      );
      var rowHeight = Math.max(8.5, textLineCount * 4.2 + 4);

      if (ensureSpace(rowHeight + 2)) {
        drawTableHeader();
      }

      var textTopY = y + 4.8;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9.3);
      doc.setTextColor(20);
      for (var d = 0; d < descLines.length; d += 1) {
        doc.text(descLines[d], colDescX, textTopY + d * 4.2);
      }

      if (subLines.length > 0) {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8.1);
        doc.setTextColor(100);
        var subStart = textTopY + descLines.length * 4.2;
        for (var s = 0; s < subLines.length; s += 1) {
          doc.text(subLines[s], colDescX, subStart + s * 3.9);
        }
      }

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.8);
      doc.setTextColor(55);
      for (var b = 0; b < basisLines.length; b += 1) {
        doc.text(basisLines[b], colBasisX, textTopY + b * 4.2);
      }

      doc.setFont("helvetica", "bold");
      doc.setFontSize(9.4);
      doc.setTextColor(15);
      doc.text(pdfSafeText(row.amountText), colAmtX, textTopY, { align: "right" });

      y += rowHeight;
      doc.setDrawColor(220);
      doc.setLineWidth(0.2);
      doc.line(marginX, y, pageWidth - marginX, y);
    });

    // ---------- 4. TOTALS & PAYMENT TERMS FOOTER ----------
    ensureSpace(44);
    y += 5;

    var totalsLabelX = marginX + 106;
    var totalsValX = colAmtX;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.6);
    doc.setTextColor(55);
    doc.text("Subtotal", totalsLabelX, y);
    doc.text(formatPdfINR(subtotal), totalsValX, y, { align: "right" });
    y += 5.2;

    if (discountPercent > 0) {
      doc.text("Discount (" + discountPercent + "%)", totalsLabelX, y);
      doc.text("-" + formatPdfINR(discountAmount), totalsValX, y, { align: "right" });
      y += 5.2;
    }

    doc.setDrawColor(20);
    doc.setLineWidth(0.4);
    doc.line(totalsLabelX, y - 1, pageWidth - marginX, y - 1);
    y += 4;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(11.5);
    doc.setTextColor(10);
    doc.text("Total Amount Due", totalsLabelX, y);
    doc.text(formatPdfINR(finalTotal), totalsValX, y, { align: "right" });
    y += 9;

    // Payment Terms box / section
    ensureSpace(44);
    doc.setDrawColor(190);
    doc.setLineWidth(0.25);
    doc.line(marginX, y, pageWidth - marginX, y);
    y += 5.5;

    var mStart = Math.round(finalTotal * 0.4);
    var mReview = Math.round(finalTotal * 0.3);
    var mHandover = Math.max(0, finalTotal - mStart - mReview);

    drawWrappedText("Payment Terms & Milestone Schedule", marginX, 10, "bold", 15, contentWidth, 4.8);
    y += 0.5;
    drawWrappedText(
      "- 40% advance to initiate project: " + formatPdfINR(mStart),
      marginX + 2,
      9.2,
      "normal",
      45,
      contentWidth - 2,
      4.3
    );
    drawWrappedText(
      "- 30% on draft review / design approval: " + formatPdfINR(mReview),
      marginX + 2,
      9.2,
      "normal",
      45,
      contentWidth - 2,
      4.3
    );
    drawWrappedText(
      "- 30% on final handover & launch: " + formatPdfINR(mHandover),
      marginX + 2,
      9.2,
      "normal",
      45,
      contentWidth - 2,
      4.3
    );
    y += 1.2;
    drawWrappedText(
      "Payable to: " + profile.studioName,
      marginX,
      9.2,
      "bold",
      25,
      contentWidth,
      4.3
    );
    if (profile.paymentDetails) {
      drawWrappedText(
        "UPI / Payment Details: " + profile.paymentDetails,
        marginX,
        9.2,
        "bold",
        25,
        contentWidth,
        4.3
      );
    }
    if (profile.contactInfo) {
      drawWrappedText(
        "Billing Contact: " + profile.contactInfo,
        marginX,
        9,
        "normal",
        60,
        contentWidth,
        4.2
      );
    }
    y += 1.2;
    drawWrappedText(
      "Please reference Invoice No. " + invoiceNumber + " on all payments. Valid only for confirmed scope deliverables listed above.",
      marginX,
      8.6,
      "italic",
      95,
      contentWidth,
      4.1
    );

    // ---------- PAGE FOOTERS ----------
    var totalPages = doc.getNumberOfPages();
    for (var p = 1; p <= totalPages; p += 1) {
      doc.setPage(p);
      doc.setDrawColor(210);
      doc.setLineWidth(0.2);
      doc.line(marginX, pageHeight - 13, pageWidth - marginX, pageHeight - 13);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(115);
      doc.text(
        pdfSafeText("Invoice from " + profile.studioName + "  |  Generated via BriefReady"),
        marginX,
        pageHeight - 8.5
      );
      doc.text(
        "Page " + p + " of " + totalPages,
        pageWidth - marginX,
        pageHeight - 8.5,
        { align: "right" }
      );
    }

    var filename = buildInvoiceFilename(projectTitle);
    doc.save(filename);
    return filename;
  }

  global.BriefPdf = {
    pdfSafeText: pdfSafeText,
    deriveProjectTitle: deriveProjectTitle,
    buildPdfFilename: buildPdfFilename,
    buildInvoiceFilename: buildInvoiceFilename,
    buildAuditedScopeItems: buildAuditedScopeItems,
    exportSowPdf: exportSowPdf,
    exportInvoicePdf: exportInvoicePdf
  };
})(window);
