(function (global) {
  "use strict";

  var SERVICE_TIERS = [
    {
      id: "starter",
      name: "Starter",
      price: 8000,
      summary: "Focused 1–2 page launch with mobile responsiveness and basic inquiry setup.",
      defaultItems: [
        { label: "Discovery & brief alignment", amount: 1500 },
        { label: "1–2 page responsive layout & build", amount: 4500 },
        { label: "Contact form & basic deployment", amount: 2000 }
      ]
    },
    {
      id: "standard",
      name: "Standard",
      price: 15000,
      summary: "Complete 4–5 page business or portfolio site with basic SEO metadata and QA.",
      defaultItems: [
        { label: "Discovery, sitemap & wireframe setup", amount: 2500 },
        { label: "Core multi-page responsive build (up to 4–5 pages)", amount: 8000 },
        { label: "Basic on-page SEO metadata & performance pass", amount: 2500 },
        { label: "Cross-device QA, domain setup & launch", amount: 2000 }
      ]
    },
    {
      id: "custom",
      name: "Custom",
      price: 25000,
      summary: "Tailored design system, custom interactions, integrations, and extended launch support.",
      defaultItems: [
        { label: "Architecture, discovery & custom UI system", amount: 5500 },
        { label: "Multi-page / interactive custom build", amount: 11500 },
        { label: "Custom workflow / third-party integration", amount: 4500 },
        { label: "SEO setup, QA testing & handover support", amount: 3500 }
      ]
    }
  ];

  var RATE_CARDS = [
    { id: "student", label: "Student", rate: 400 },
    { id: "freelancer", label: "Freelancer", rate: 1000 },
    { id: "agency", label: "Agency", rate: 2500 }
  ];

  var DISCOUNT_OPTIONS = [0, 5, 10, 15];
  var UNCONFIRMED_BUFFER_RATE = 0.15;

  var DEFAULT_PRICE_LIST = {
    designBase: 6000,
    perPage: 1000,
    backend: 10000,
    domainHosting: 3000,
    maintenancePerMonth: 500,
    pages: 3,
    pagesInferred: true,
    maintenanceMonths: 12
  };

  var PACKAGE_PLANS = [
    {
      id: "standard",
      name: "Standard",
      subtitle: "Design only",
      includes: {
        design: true,
        backend: false,
        domainHosting: false,
        maintenance: false
      }
    },
    {
      id: "medium",
      name: "Medium",
      subtitle: "Design and backend",
      includes: {
        design: true,
        backend: true,
        domainHosting: false,
        maintenance: false
      }
    },
    {
      id: "premium",
      name: "Premium",
      subtitle: "Everything, with domain and maintenance",
      includes: {
        design: true,
        backend: true,
        domainHosting: true,
        maintenance: true
      }
    }
  ];

  function normalizePriceList(raw) {
    var src = Object.assign({}, DEFAULT_PRICE_LIST, raw || {});
    function num(v, fallback) {
      var n = Number(v);
      return Number.isFinite(n) && n >= 0 ? n : fallback;
    }
    return {
      designBase: Math.round(num(src.designBase, 6000)),
      perPage: Math.round(num(src.perPage, 1000)),
      backend: Math.round(num(src.backend, 10000)),
      domainHosting: Math.round(num(src.domainHosting, 3000)),
      maintenancePerMonth: Math.round(num(src.maintenancePerMonth, 500)),
      pages: Math.max(1, Math.round(num(src.pages, 3))),
      pagesInferred: Boolean(src.pagesInferred),
      maintenanceMonths: Math.max(0, Math.round(num(src.maintenanceMonths, 12)))
    };
  }

  function detectPageCount(rawText) {
    var text = String(rawText || "");
    if (!text) return { count: 3, inferred: true };
    var match = text.match(/\b(\d{1,2})\s*(?:-\s*)?pages?\b/i);
    if (match) {
      var n = parseInt(match[1], 10);
      if (Number.isFinite(n) && n >= 1 && n <= 50) {
        return { count: n, inferred: false };
      }
    }
    if (/\bsingle[\s-]page\b|\bone[\s-]page\b|\blanding\s+page\b/i.test(text)) {
      return { count: 1, inferred: false };
    }
    return { count: 3, inferred: true };
  }

  function calculatePackagePrices(rawPriceList) {
    var pl = normalizePriceList(rawPriceList);
    var designTotal = pl.designBase + pl.perPage * pl.pages;
    var backendTotal = pl.backend;
    var domainTotal = pl.domainHosting;
    var maintenanceTotal = pl.maintenancePerMonth * pl.maintenanceMonths;

    return {
      priceList: pl,
      designTotal: designTotal,
      backendTotal: backendTotal,
      domainTotal: domainTotal,
      maintenanceTotal: maintenanceTotal,
      standard: designTotal,
      medium: designTotal + backendTotal,
      premium: designTotal + backendTotal + domainTotal + maintenanceTotal
    };
  }

  function getPackageBreakdown(planId, rawPriceList) {
    var calc = calculatePackagePrices(rawPriceList);
    var pl = calc.priceList;
    var plan = PACKAGE_PLANS.find(function (p) {
      return p.id === planId;
    });
    if (!plan) {
      return {
        plan: null,
        items: [],
        total: 0,
        payments: { start: 0, approval: 0, delivery: 0 },
        calc: calc
      };
    }

    var pageWord = pl.pages === 1 ? "page" : "pages";
    var monthWord = pl.maintenanceMonths === 1 ? "month" : "months";
    var items = [];

    if (plan.includes.design) {
      items.push({
        title: "Website design (" + pl.pages + " " + pageWord + ")",
        subtitle: "UI design and responsive front-end pages",
        amount: calc.designTotal
      });
    }
    if (plan.includes.backend) {
      items.push({
        title: "Backend",
        subtitle: "Database, APIs, and server-side functionality",
        amount: calc.backendTotal
      });
    }
    if (plan.includes.domainHosting) {
      items.push({
        title: "Domain and hosting",
        subtitle: "Domain connection, SSL, and live deployment",
        amount: calc.domainTotal
      });
    }
    if (plan.includes.maintenance) {
      items.push({
        title: "Maintenance (" + pl.maintenanceMonths + " " + monthWord + ")",
        subtitle:
          formatINR(pl.maintenancePerMonth) +
          "/mo for updates, backups, and minor fixes",
        amount: calc.maintenanceTotal
      });
    }

    var total = items.reduce(function (sum, it) {
      return sum + it.amount;
    }, 0);
    var start = Math.round(total * 0.4);
    var approval = Math.round(total * 0.3);
    var delivery = Math.max(0, total - start - approval);

    return {
      plan: plan,
      items: items,
      total: total,
      payments: {
        start: start,
        approval: approval,
        delivery: delivery
      },
      calc: calc
    };
  }

  function buildPackageQuoteSummary(state) {
    var estimate = state.estimate || {};
    var draftFields = state.draftFields || {};
    var bd = getPackageBreakdown(estimate.selectedPackage, estimate.priceList);
    var lines = [
      "# Project Quote — BriefReady",
      "Project: " + (draftFields.projectType || "To be confirmed"),
      "Selected Plan: " + (bd.plan ? bd.plan.name + " (" + bd.plan.subtitle + ")" : "None selected"),
      "Target Deadline: " + (draftFields.targetDeadline || "To be confirmed"),
      "",
      "## Itemized Breakdown"
    ];

    if (!bd.plan || bd.items.length === 0) {
      lines.push("- (No package selected yet)");
    } else {
      bd.items.forEach(function (it) {
        lines.push("- " + it.title + ": " + formatINR(it.amount));
      });
      lines.push(
        "",
        "**Total: " + formatINR(bd.total) + "**",
        "",
        "## Suggested Payments",
        "- 40% to start: " + formatINR(bd.payments.start),
        "- 30% at design approval: " + formatINR(bd.payments.approval),
        "- 30% on delivery: " + formatINR(bd.payments.delivery)
      );
    }

    var targetRaw = String(estimate.clientTargetBudget || "").replace(/[^\d.]/g, "");
    if (targetRaw) {
      var targetNum = Math.round(parseFloat(targetRaw));
      if (Number.isFinite(targetNum) && targetNum > 0) {
        lines.push("", "Client Target Budget: " + formatINR(targetNum));
      }
    }

    lines.push(
      "",
      "---",
      "Placeholder estimate — confirm final scope and TBC items before kickoff."
    );
    return lines.join("\n");
  }

  function formatINR(amount) {
    var safe = Number.isFinite(amount) ? Math.round(amount) : 0;
    return "₹" + safe.toLocaleString("en-IN");
  }

  function parseDetectedBudget(budgetText) {
    if (!budgetText || /to be confirmed/i.test(budgetText)) return null;
    var match = budgetText.match(/[₹$€£]\s?(\d[\d,]*(?:\.\d+)?)\s*(k)?/i);
    if (!match) return null;
    var rawNum = parseFloat(match[1].replace(/,/g, ""));
    if (!Number.isFinite(rawNum) || rawNum <= 0) return null;
    var multiplier = match[2] ? 1000 : 1;
    return Math.round(rawNum * multiplier);
  }

  function extractConfirmedBriefLineItems(confirmed) {
    var makeId = global.BriefState.makeId;
    return (confirmed || [])
      .filter(function (c) {
        return c.label !== "Budget" && c.label !== "Target Deadline";
      })
      .map(function (c) {
        return {
          id: makeId("est"),
          label: c.label + ": " + c.value,
          hours: 0,
          amount: 0,
          included: true,
          source: "brief"
        };
      });
  }

  function buildLineItemsForTier(tierId, confirmed, hourlyRate) {
    var makeId = global.BriefState.makeId;
    var preset = SERVICE_TIERS.find(function (t) {
      return t.id === tierId;
    });
    if (!preset) return [];
    var rate = Number(hourlyRate) > 0 ? Number(hourlyRate) : 1000;

    var tierItems = preset.defaultItems.map(function (item) {
      return {
        id: makeId("est"),
        label: item.label,
        hours: Math.max(0.5, Math.round((item.amount / rate) * 2) / 2),
        amount: item.amount,
        included: true,
        source: "tier"
      };
    });

    var briefItems = extractConfirmedBriefLineItems(confirmed);
    return briefItems.concat(tierItems);
  }

  function calculateEstimateTotals(estimate, missingCount) {
    var items = (estimate && estimate.lineItems) || [];
    var includedItems = items.filter(function (item) {
      return item.included;
    });
    var excludedCount = items.length - includedItems.length;
    var hourlyRate =
      estimate && Number(estimate.hourlyRate) > 0
        ? Number(estimate.hourlyRate)
        : 1000;

    var totalHours = includedItems.reduce(function (sum, item) {
      var hrs = Number(item.hours);
      if (Number.isFinite(hrs) && hrs > 0) return sum + hrs;
      var amt = Number(item.amount);
      if (Number.isFinite(amt) && amt > 0 && hourlyRate > 0) {
        return sum + amt / hourlyRate;
      }
      return sum;
    }, 0);
    totalHours = Math.round(totalHours * 10) / 10;

    var baseSubtotal = includedItems.reduce(function (sum, item) {
      var amt = Number(item.amount);
      return sum + (Number.isFinite(amt) && amt > 0 ? amt : 0);
    }, 0);

    var bufferActive = false;
    var bufferAmount = 0;
    var grossTotal = baseSubtotal;

    var rawDiscount =
      estimate && estimate.bargainMode !== false
        ? Number(estimate.discountPercent) || 0
        : 0;
    var discountPercent = Math.max(0, Math.min(50, rawDiscount));
    var discountAmount = Math.round(grossTotal * (discountPercent / 100));
    var finalTotal = Math.max(0, grossTotal - discountAmount);

    return {
      totalHours: totalHours,
      hourlyRate: hourlyRate,
      baseSubtotal: baseSubtotal,
      bufferActive: bufferActive,
      bufferAmount: bufferAmount,
      grossTotal: grossTotal,
      discountPercent: discountPercent,
      discountAmount: discountAmount,
      finalTotal: finalTotal,
      includedCount: includedItems.length,
      excludedCount: excludedCount
    };
  }

  function analyzeBudgetGap(clientTargetBudgetRaw, finalTotal, lineItems) {
    var cleaned = String(clientTargetBudgetRaw || "").replace(/[^\d.]/g, "");
    if (!cleaned) return null;
    var targetBudget = Math.round(parseFloat(cleaned));
    if (!Number.isFinite(targetBudget) || targetBudget <= 0) return null;

    var gap = finalTotal - targetBudget;
    if (gap === 0) {
      return {
        targetBudget: targetBudget,
        gap: 0,
        status: "exact",
        suggestion:
          "Exact match with the client target budget. Hold scope firm before kickoff."
      };
    }

    if (gap < 0) {
      return {
        targetBudget: targetBudget,
        gap: gap,
        status: "under",
        suggestion:
          "Within budget — " +
          formatINR(Math.abs(gap)) +
          " headroom remaining. No discount needed."
      };
    }

    var pricedIncluded = (lineItems || [])
      .filter(function (i) {
        return i.included && i.amount > 0;
      })
      .sort(function (a, b) {
        return Math.abs(a.amount - gap) - Math.abs(b.amount - gap);
      });

    var closestItem = pricedIncluded[0];
    var suggestion;

    if (
      closestItem &&
      closestItem.amount <= gap * 1.4 &&
      pricedIncluded.length > 1
    ) {
      suggestion =
        "Gap: " +
        formatINR(gap) +
        ' — consider removing or deferring "' +
        closestItem.label +
        '" (' +
        formatINR(closestItem.amount) +
        ") to v2 instead of cutting your rate.";
    } else if (gap <= 3500) {
      suggestion =
        "Gap: " +
        formatINR(gap) +
        " — consider removing 1 secondary feature instead of cutting your rate.";
    } else {
      suggestion =
        "Gap: " +
        formatINR(gap) +
        " — consider phasing out 1–2 secondary deliverables or stepping down to a leaner tier instead of discounting your rate.";
    }

    return {
      targetBudget: targetBudget,
      gap: gap,
      status: "over",
      suggestion: suggestion
    };
  }

  function buildQuoteSummary(state) {
    if (state && state.estimate && state.estimate.costMode === "packages") {
      return buildPackageQuoteSummary(state);
    }
    var estimate = state.estimate;
    var missing = state.missing || [];
    var draftFields = state.draftFields || {};
    var totals = calculateEstimateTotals(estimate, missing.length);
    var gapInfo = analyzeBudgetGap(
      estimate.clientTargetBudget,
      totals.finalTotal,
      estimate.lineItems
    );

    var tierObj = SERVICE_TIERS.find(function (t) {
      return t.id === estimate.selectedTier;
    });
    var includedItems = estimate.lineItems.filter(function (i) {
      return i.included;
    });
    var excludedItems = estimate.lineItems.filter(function (i) {
      return !i.included;
    });

    var lines = [
      "# Project Quote Summary — BriefReady",
      "Project: " + (draftFields.projectType || "To be confirmed"),
      "Tier Reference: " +
        (tierObj
          ? tierObj.name + " (" + formatINR(tierObj.price) + " preset)"
          : "Custom Itemized"),
      "Target Deadline: " + (draftFields.targetDeadline || "To be confirmed"),
      "",
      "## Included Deliverables"
    ];

    if (includedItems.length === 0) {
      lines.push("- (No deliverable line items added yet)");
    } else {
      includedItems.forEach(function (item) {
        var tag = item.source === "brief" ? " [Confirmed in Brief]" : "";
        var priceLabel =
          item.amount > 0 ? formatINR(item.amount) : "Included / TBC";
        lines.push("- " + item.label + tag + ": " + priceLabel);
      });
    }

    if (excludedItems.length > 0) {
      lines.push("", "## Excluded / Deferred to Phase 2");
      excludedItems.forEach(function (item) {
        lines.push("- " + item.label + " (" + formatINR(item.amount) + ")");
      });
    }

    lines.push(
      "",
      "## Estimate Breakdown",
      "- Base Deliverables Subtotal: " + formatINR(totals.baseSubtotal)
    );


    if (totals.discountPercent > 0) {
      lines.push(
        "- Gross Estimate: " + formatINR(totals.grossTotal),
        "- Negotiation Discount (" +
          totals.discountPercent +
          "%): -" +
          formatINR(totals.discountAmount)
      );
    }

    lines.push(
      "- **Estimated Total (Bargain Price): " + formatINR(totals.finalTotal) + "**"
    );

    if (gapInfo) {
      lines.push("- Client Target Budget: " + formatINR(gapInfo.targetBudget));
      lines.push("- Trade-off Note: " + gapInfo.suggestion);
    }

    lines.push(
      "",
      "---",
      "Disclaimer: Valid only once TBC items are confirmed. Any scope additions beyond the itemized deliverables above will be quoted separately."
    );

    return lines.join("\n");
  }

  global.BriefEstimator = {
    SERVICE_TIERS: SERVICE_TIERS,
    PACKAGE_PLANS: PACKAGE_PLANS,
    DEFAULT_PRICE_LIST: DEFAULT_PRICE_LIST,
    RATE_CARDS: RATE_CARDS,
    DISCOUNT_OPTIONS: DISCOUNT_OPTIONS,
    UNCONFIRMED_BUFFER_RATE: UNCONFIRMED_BUFFER_RATE,
    formatINR: formatINR,
    parseDetectedBudget: parseDetectedBudget,
    detectPageCount: detectPageCount,
    normalizePriceList: normalizePriceList,
    calculatePackagePrices: calculatePackagePrices,
    getPackageBreakdown: getPackageBreakdown,
    buildPackageQuoteSummary: buildPackageQuoteSummary,
    extractConfirmedBriefLineItems: extractConfirmedBriefLineItems,
    buildLineItemsForTier: buildLineItemsForTier,
    calculateEstimateTotals: calculateEstimateTotals,
    analyzeBudgetGap: analyzeBudgetGap,
    buildQuoteSummary: buildQuoteSummary
  };
})(window);
