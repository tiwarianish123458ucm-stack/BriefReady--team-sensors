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
    perPage: 1500,
    backend: 10000,
    domainHosting: 3000,
    maintenancePerMonth: 1500,
    pages: 3,
    pagesInferred: true,
    maintenanceMonths: 12,
    maintenanceMonthsInferred: true
  };

  var DEFAULT_FALLBACK_MAINTENANCE_RATE = 1500;

  var PACKAGE_PLANS = [
    {
      id: "standard",
      name: "Standard",
      subtitle: "Design & post-launch maintenance",
      includes: {
        design: true,
        backend: false,
        domainHosting: false,
        maintenance: true
      }
    },
    {
      id: "medium",
      name: "Medium",
      subtitle: "Design, backend & maintenance",
      includes: {
        design: true,
        backend: true,
        domainHosting: false,
        maintenance: true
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

  function getProfileDefaults() {
    if (
      global.BriefState &&
      typeof global.BriefState.getProfile === "function"
    ) {
      var prof = global.BriefState.getProfile();
      if (prof) {
        return {
          perPage:
            typeof prof.perPageRate === "number" && prof.perPageRate >= 0
              ? prof.perPageRate
              : DEFAULT_PRICE_LIST.perPage,
          maintenancePerMonth:
            typeof prof.maintenanceRate === "number" &&
            prof.maintenanceRate >= 0
              ? prof.maintenanceRate
              : DEFAULT_PRICE_LIST.maintenancePerMonth
        };
      }
    }
    return {
      perPage: DEFAULT_PRICE_LIST.perPage,
      maintenancePerMonth: DEFAULT_PRICE_LIST.maintenancePerMonth
    };
  }

  function normalizePriceList(raw) {
    var profDefs = getProfileDefaults();
    var src = Object.assign(
      {},
      DEFAULT_PRICE_LIST,
      {
        perPage: profDefs.perPage,
        maintenancePerMonth: profDefs.maintenancePerMonth
      },
      raw || {}
    );
    function num(v, fallback) {
      var n = Number(v);
      return Number.isFinite(n) && n >= 0 ? n : fallback;
    }
    return {
      designBase: Math.round(num(src.designBase, 6000)),
      perPage: Math.round(num(src.perPage, profDefs.perPage)),
      backend: Math.round(num(src.backend, 10000)),
      domainHosting: Math.round(num(src.domainHosting, 3000)),
      maintenancePerMonth: Math.round(
        num(src.maintenancePerMonth, profDefs.maintenancePerMonth)
      ),
      pages: Math.max(1, Math.min(50, Math.round(num(src.pages, 3)))),
      pagesInferred: Boolean(src.pagesInferred),
      maintenanceMonths: Math.max(
        0,
        Math.min(60, Math.round(num(src.maintenanceMonths, 12)))
      ),
      maintenanceMonthsInferred:
        src.maintenanceMonthsInferred !== undefined
          ? Boolean(src.maintenanceMonthsInferred)
          : true
    };
  }

  function getEffectiveMaintenanceRate(rawPriceList) {
    var pl = normalizePriceList(rawPriceList);
    return pl.maintenancePerMonth > 0
      ? pl.maintenancePerMonth
      : DEFAULT_FALLBACK_MAINTENANCE_RATE;
  }

  function formatMaintenanceLabel(months, monthlyRate) {
    var safeMonths = Math.max(0, Math.round(Number(months) || 0));
    var safeRate =
      Number(monthlyRate) > 0
        ? Math.round(Number(monthlyRate))
        : DEFAULT_FALLBACK_MAINTENANCE_RATE;
    var monthWord = safeMonths === 1 ? "month" : "months";
    return (
      "Post-Launch Maintenance (" +
      safeMonths +
      " " +
      monthWord +
      " × " +
      formatINR(safeRate) +
      "/mo)"
    );
  }

  var WORD_NUMBERS = {
    single: 1,
    one: 1,
    two: 2,
    three: 3,
    four: 4,
    five: 5,
    six: 6,
    seven: 7,
    eight: 8,
    nine: 9,
    ten: 10,
    eleven: 11,
    twelve: 12
  };

  function detectPageCountInText(text) {
    var chunk = String(text || "");
    if (!chunk) return null;

    var pageUnitRe = "(?:pages?|pges?|pagse|paegs|pge|screens?|screns?|scren)";

    var rangeMatch = chunk.match(
      new RegExp(
        "\\b\\d{1,2}\\s*(?:[-–]|to)\\s*(\\d{1,2})\\s*(?:-\\s*)?" + pageUnitRe + "\\b",
        "i"
      )
    );
    if (rangeMatch) {
      var upper = parseInt(rangeMatch[1], 10);
      if (Number.isFinite(upper) && upper >= 1 && upper <= 50) {
        return { count: upper, inferred: false };
      }
    }

    var match = chunk.match(
      new RegExp("\\b(\\d{1,2})\\s*(?:-\\s*)?" + pageUnitRe + "\\b", "i")
    );
    if (match) {
      var n = parseInt(match[1], 10);
      if (Number.isFinite(n) && n >= 1 && n <= 50) {
        return { count: n, inferred: false };
      }
    }

    var wordMatch = chunk.match(
      new RegExp(
        "\\b(single|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)[\\s-]+" +
          pageUnitRe +
          "\\b",
        "i"
      )
    );
    if (wordMatch) {
      var mapped = WORD_NUMBERS[wordMatch[1].toLowerCase()];
      if (mapped) {
        return { count: mapped, inferred: false };
      }
    }

    if (/\blanding\s+(?:page|pge|pagse|paegs)\b/i.test(chunk)) {
      return { count: 1, inferred: false };
    }

    return null;
  }

  function detectPageCount(rawText, extraScopeText) {
    var fromRaw = detectPageCountInText(rawText);
    if (fromRaw) return fromRaw;
    var fromExtra = detectPageCountInText(extraScopeText);
    if (fromExtra) return fromExtra;
    return { count: 3, inferred: true };
  }

  function recommendTierForPages(pageCount) {
    var n = Number(pageCount);
    if (!Number.isFinite(n) || n <= 2) return "starter";
    if (n <= 6) return "standard";
    return "custom";
  }

  var MAINT_NUMBERS = {
    a: 1,
    an: 1,
    single: 1,
    one: 1,
    two: 2,
    three: 3,
    four: 4,
    five: 5,
    six: 6,
    seven: 7,
    eight: 8,
    nine: 9,
    ten: 10,
    eleven: 11,
    twelve: 12,
    eighteen: 18,
    twenty: 20,
    "twenty-four": 24,
    ek: 1,
    do: 2,
    du: 2,
    dui: 2,
    teen: 3,
    tin: 3,
    char: 4,
    chhar: 4,
    paanch: 5,
    pach: 5,
    panch: 5,
    chhe: 6,
    che: 6,
    choy: 6,
    saat: 7,
    sat: 7,
    aath: 8,
    aat: 8,
    nau: 9,
    noy: 9,
    das: 10,
    dosh: 10,
    barah: 12,
    bara: 12,
    baro: 12
  };

  function parseMaintNumberToken(tok) {
    if (!tok) return null;
    var clean = String(tok).trim().toLowerCase();
    if (/^\d+(?:\.\d+)?$/.test(clean)) {
      var val = parseFloat(clean);
      return Number.isFinite(val) ? val : null;
    }
    return Object.prototype.hasOwnProperty.call(MAINT_NUMBERS, clean)
      ? MAINT_NUMBERS[clean]
      : null;
  }

  function isYearUnit(unitTok) {
    return /^(?:years?|yrs?|saal|sal|barsa|bochor(?:er)?|bachor(?:er)?)$/i.test(
      String(unitTok || "").trim()
    );
  }

  function detectMaintenanceMonthsInText(text) {
    var chunk = String(text || "");
    if (!chunk) return null;

    var numWords = Object.keys(MAINT_NUMBERS)
      .map(function (k) {
        return k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      })
      .join("|");
    var numRe = "(\\d+(?:\\.\\d+)?|" + numWords + ")";
    var monthUnitRe =
      "(?:months?|mos?|mths?|mahin(?:a|e|o)|maheen(?:a|e|o)|maas(?:er|her|h)?|mas(?:er|her|h)?)";
    var yearUnitRe = "(?:years?|yrs?|saal|sal|barsa|bochor(?:er)?|bachor(?:er)?)";
    var unitRe = "(" + monthUnitRe + "|" + yearUnitRe + ")";
    var contextRe =
      "(?:maint[ae]n[ae]nce|maintenence|maintanance|mantenance|mantanance|maintence|maintenace|maintnace|su[p]{1,2}ort|amc|post[-\\s]?launch(?:\\s+su[p]{1,2}ort)?|retainer|upkeep|care|after[-\\s]?care|bug[-\\s]?fix(?:es|ing)?)";
    var preConnectorRe =
      "(?:ka|ki|ke|of|for|er|jonno|jonyo|free|post[-\\s]?launch|full|website|websit|web|site|app|tech|technical|ongoing|monthly|yearly|annual|bug|updates|and)";
    var postConnectorRe =
      "(?:for|of|free|upto|up\\s+to|period|duration|is|ka|ki|ke\\s+liye|er|jonno|jonyo|about|around|valid|included|and|su[p]{1,2}ort|maintenance|maintenence|maintanance)";

    // Pattern 1: Duration before support/maintenance keyword (e.g. "3 months maintenance", "6 months maintenence", "6 mahine ka support", "1 year AMC")
    var beforePattern = new RegExp(
      "\\b" +
        numRe +
        "\\s*-?\\s*" +
        unitRe +
        "(?:\\s+" +
        preConnectorRe +
        "){0,4}\\s+" +
        contextRe +
        "\\b",
      "i"
    );
    var m1 = chunk.match(beforePattern);
    if (m1) {
      var n1 = parseMaintNumberToken(m1[1]);
      if (n1 !== null && n1 >= 0) {
        var months1 = Math.round(n1 * (isYearUnit(m1[2]) ? 12 : 1));
        return {
          months: Math.max(0, Math.min(60, months1)),
          inferred: false,
          phrase: m1[0].trim()
        };
      }
    }

    // Pattern 2: Support/maintenance keyword before duration (e.g. "free support for 2 months", "maintenence: 6 months")
    var afterPattern = new RegExp(
      "\\b" +
        contextRe +
        "(?:\\s*[:\\-–]\\s*|\\s+)" +
        "(?:" +
        postConnectorRe +
        "\\s+){0,4}" +
        numRe +
        "\\s*-?\\s*" +
        unitRe +
        "\\b",
      "i"
    );
    var m2 = chunk.match(afterPattern);
    if (m2) {
      var n2 = parseMaintNumberToken(m2[1]);
      if (n2 !== null && n2 >= 0) {
        var months2 = Math.round(n2 * (isYearUnit(m2[2]) ? 12 : 1));
        return {
          months: Math.max(0, Math.min(60, months2)),
          inferred: false,
          phrase: m2[0].trim()
        };
      }
    }

    // Pattern 3: "annual AMC" / "yearly maintenance"
    var annualMatch = chunk.match(
      new RegExp(
        "\\b(annual|yearly)(?:\\s+(?:website|websit|app|tech|technical))?\\s+" +
          contextRe +
          "\\b",
        "i"
      )
    );
    if (annualMatch) {
      return {
        months: 12,
        inferred: false,
        phrase: annualMatch[0].trim()
      };
    }

    // Pattern 4: Explicit "no maintenance" / "without maintenance"
    var noMaintMatch = chunk.match(
      new RegExp("\\b(?:no|without)\\s+(?:post[-\\s]?launch\\s+)?" + contextRe + "\\b", "i")
    );
    if (noMaintMatch) {
      return {
        months: 0,
        inferred: false,
        phrase: noMaintMatch[0].trim()
      };
    }

    // Pattern 5: Fuzzy Levenshtein fallback for arbitrary 1-2 edit maintenance/support typos near a duration
    if (
      global.BriefParser &&
      typeof global.BriefParser.tokenizeWithOffsets === "function" &&
      typeof global.BriefParser.isFuzzyWordMatch === "function"
    ) {
      var tokens = global.BriefParser.tokenizeWithOffsets(chunk);
      var unitCheckRe = new RegExp("^" + unitRe + "$", "i");
      for (var ti = 0; ti < tokens.length; ti += 1) {
        var tok = tokens[ti];
        if (
          global.BriefParser.isFuzzyWordMatch(tok.clean, "maintenance") ||
          global.BriefParser.isFuzzyWordMatch(tok.clean, "support")
        ) {
          var winStart = Math.max(0, ti - 5);
          var winEnd = Math.min(tokens.length - 1, ti + 5);
          for (var wi = winStart; wi < winEnd; wi += 1) {
            var numVal = parseMaintNumberToken(tokens[wi].clean);
            var nextTok = tokens[wi + 1];
            if (numVal !== null && nextTok && unitCheckRe.test(nextTok.clean)) {
              var spanStart = Math.min(tok.start, tokens[wi].start);
              var spanEnd = Math.max(tok.end, nextTok.end);
              var fMonths = Math.round(numVal * (isYearUnit(nextTok.clean) ? 12 : 1));
              return {
                months: Math.max(0, Math.min(60, fMonths)),
                inferred: false,
                phrase: chunk.slice(spanStart, spanEnd).trim()
              };
            }
          }
        }
      }
    }

    return null;
  }

  function detectMaintenanceMonths(rawText, extraText) {
    var fromRaw = detectMaintenanceMonthsInText(rawText);
    if (fromRaw) return fromRaw;
    var fromExtra = detectMaintenanceMonthsInText(extraText);
    if (fromExtra) return fromExtra;
    return { months: 12, inferred: true, phrase: null };
  }

  function detectRequiredPackageTier(rawText, confirmedList) {
    var hasBackend = false;
    var hasDomainHosting = false;
    var backendMatches = [];
    var domainHostingMatches = [];
    var seenBack = {};
    var seenDom = {};

    function addBack(item) {
      if (!item || !item.label) return;
      var k = item.label.toLowerCase();
      if (seenBack[k]) return;
      seenBack[k] = true;
      backendMatches.push(item);
      hasBackend = true;
    }

    function addDom(item) {
      if (!item || !item.label) return;
      var k = item.label.toLowerCase();
      if (seenDom[k]) return;
      seenDom[k] = true;
      domainHostingMatches.push(item);
      hasDomainHosting = true;
    }

    if (
      global.BriefParser &&
      typeof global.BriefParser.detectScopeCapabilities === "function"
    ) {
      var caps = global.BriefParser.detectScopeCapabilities(rawText || "");
      (caps.backendMatches || []).forEach(addBack);
      (caps.domainHostingMatches || []).forEach(addDom);

      if (Array.isArray(confirmedList) && confirmedList.length > 0) {
        confirmedList.forEach(function (c) {
          if (!c) return;
          var snippet = [c.label, c.value, c.quote].filter(Boolean).join(" ");
          if (!snippet) return;
          var cCaps = global.BriefParser.detectScopeCapabilities(snippet);
          (cCaps.backendMatches || []).forEach(addBack);
          (cCaps.domainHostingMatches || []).forEach(addDom);
        });
      }
    } else {
      var fallbackTxt = String(rawText || "");
      if (/\b(?:backend|database|api|auth(?:entication)?|login|admin\s+panel|dashboard|payment(?:\s+gateway)?|e-?commerce|server)\b/i.test(fallbackTxt)) {
        addBack({ label: "Backend", quote: "backend" });
      }
      if (/\b(?:domain|hosting|deploy(?:ment)?|server\s+setup|ssl)\b/i.test(fallbackTxt)) {
        addDom({ label: "Domain & Hosting", quote: "domain/hosting" });
      }
    }

    var tier = "standard";
    var reason = "Standard scope (Design & Maintenance)";
    if (hasDomainHosting) {
      tier = "premium";
      reason = hasBackend
        ? "Recommended for Backend + Domain & Hosting scope"
        : "Recommended for Domain & Hosting scope";
    } else if (hasBackend) {
      tier = "medium";
      reason = "Recommended for Backend scope";
    }

    return {
      tier: tier,
      hasBackend: hasBackend,
      hasDomainHosting: hasDomainHosting,
      backendMatches: backendMatches,
      domainHostingMatches: domainHostingMatches,
      reason: reason
    };
  }

  function calculatePackagePrices(rawPriceList) {
    var pl = normalizePriceList(rawPriceList);
    var effectiveMaintRate = getEffectiveMaintenanceRate(pl);
    var designTotal = pl.designBase + pl.perPage * pl.pages;
    var backendTotal = pl.backend;
    var domainTotal = pl.domainHosting;
    var maintenanceTotal =
      pl.maintenanceMonths > 0 ? effectiveMaintRate * pl.maintenanceMonths : 0;

    return {
      priceList: pl,
      effectiveMaintRate: effectiveMaintRate,
      designTotal: designTotal,
      backendTotal: backendTotal,
      domainTotal: domainTotal,
      maintenanceTotal: maintenanceTotal,
      standard: designTotal + maintenanceTotal,
      medium: designTotal + backendTotal + maintenanceTotal,
      premium: designTotal + backendTotal + domainTotal + maintenanceTotal
    };
  }

  function calculateDiscountPercentForBudget(subtotal, clientBudget) {
    var sub = Number(subtotal);
    var target = Number(clientBudget);
    if (!Number.isFinite(sub) || sub <= 0 || !Number.isFinite(target) || target <= 0) {
      return 0;
    }
    if (target >= sub) {
      return 0;
    }
    var pct = Math.round(((sub - target) / sub) * 100);
    return Math.max(0, Math.min(100, pct));
  }

  function getPackageBreakdown(planId, rawPriceList, adjOpts) {
    var calc = calculatePackagePrices(rawPriceList);
    var pl = calc.priceList;
    var plan = PACKAGE_PLANS.find(function (p) {
      return p.id === planId;
    });
    if (!plan) {
      return {
        plan: null,
        items: [],
        subtotal: 0,
        discountPercent: 0,
        discountAmount: 0,
        total: 0,
        payments: { start: 0, approval: 0, delivery: 0 },
        calc: calc
      };
    }

    var pageWord = pl.pages === 1 ? "page" : "pages";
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
    if (plan.includes.maintenance && pl.maintenanceMonths > 0) {
      items.push({
        title: formatMaintenanceLabel(pl.maintenanceMonths, calc.effectiveMaintRate),
        subtitle: "Updates, security backups, and post-launch support",
        amount: calc.maintenanceTotal
      });
    }

    var subtotal = items.reduce(function (sum, it) {
      return sum + it.amount;
    }, 0);

    var opts = adjOpts || {};
    var rawDisc = Number(opts.discountPercent);
    var discountPercent = Number.isFinite(rawDisc)
      ? Math.max(0, Math.min(100, Math.round(rawDisc * 10) / 10))
      : 0;
    var discountAmount = Math.round(subtotal * (discountPercent / 100));
    var total = Math.max(0, subtotal - discountAmount);
    var start = Math.round(total * 0.4);
    var approval = Math.round(total * 0.3);
    var delivery = Math.max(0, total - start - approval);

    return {
      plan: plan,
      items: items,
      subtotal: subtotal,
      discountPercent: discountPercent,
      discountAmount: discountAmount,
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
    var bd = getPackageBreakdown(estimate.selectedPackage, estimate.priceList, estimate);
    var prof =
      global.BriefState && typeof global.BriefState.getProfile === "function"
        ? global.BriefState.getProfile()
        : null;
    var studioTitle = (prof && prof.studioName) || "BriefReady";
    var lines = [
      "# Project Quote — " + studioTitle,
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
      lines.push("", "- Subtotal: " + formatINR(bd.subtotal));
      if (bd.discountPercent > 0) {
        lines.push(
          "- Discount (" + bd.discountPercent + "%): -" + formatINR(bd.discountAmount)
        );
      }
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

    if (prof && prof.paymentDetails) {
      lines.push("", "Payment Details: " + prof.paymentDetails);
    }

    lines.push(
      "",
      "---",
      "Placeholder estimate — confirm final scope and TBC items before kickoff."
    );
    return lines.join("\n");
  }

  function getActiveCurrency() {
    if (
      global.BriefState &&
      typeof global.BriefState.getProfile === "function"
    ) {
      var prof = global.BriefState.getProfile();
      if (prof && prof.currency === "$") return "$";
    }
    return "₹";
  }

  function formatCurrency(amount, currencyOverride) {
    var cur =
      currencyOverride === "$" || currencyOverride === "₹"
        ? currencyOverride
        : getActiveCurrency();
    var safe = Number.isFinite(amount) ? Math.round(amount) : 0;
    if (cur === "$") {
      return "$" + safe.toLocaleString("en-US");
    }
    return "₹" + safe.toLocaleString("en-IN");
  }

  function formatINR(amount, currencyOverride) {
    return formatCurrency(amount, currencyOverride);
  }

  var NEGOTIATION_KEYWORDS_RE =
    /\b(?:adjust|negotiate|discount|reduce|lower|stretch|flexible|kam\s+karke|thoda\s+kam|thoda\s+adjust|kom\s+kore|komiye|mein\s+ho\s+jayega|me\s+ho\s+jayega|mein\s+kar\s+do|kar\s+do|te\s+hobe|make\s+it|can\s+you\s+do\s+(?:it\s+)?(?:for|in|at)|best\s+price|final\s+price)\b/i;

  function detectPriceAdjustmentRequest(rawText) {
    var str = String(rawText || "").trim();
    if (!str || /to be confirmed/i.test(str)) {
      return { amount: null, phrase: null, isNegotiation: false };
    }

    var isNeg = NEGOTIATION_KEYWORDS_RE.test(str);

    // 1. Explicit negotiation/adjustment phrase with currency, k/lakh, or bare number (e.g. "adjust the price to 25k", "can you adjust to 20000", "thoda kam karke 18k mein ho jayega?")
    var negAmountRe =
      /\b((?:adjust(?:\s+(?:the\s+)?(?:price|cost|quote|estimate|budget|amount|total))?\s*(?:down\s+)?(?:to|at|for|around|near)|reduce(?:\s+(?:the\s+)?(?:price|cost|quote|budget))?\s+(?:to|at)|make\s+it|keep\s+it\s+(?:at|under|within)|discount(?:\s+it)?\s+to|final\s+(?:price|amount|quote)\s*(?:of|at|is|:)?|thoda\s+kam\s+karke|kam\s+karke|kom\s+kore|can\s+you\s+do\s+(?:it\s+)?(?:for|in|at)|within|under|max(?:imum)?)\s+(?:about\s+|around\s+|approx\.?\s*)?(?:[₹$€£]\s*|rs\.?\s*|inr\s*|usd\s*)?(\d[\d,]*(?:\.\d+)?)\s*(lakhs?|lacs?|k)?(?:\s*(?:mein\s+ho\s+jayega|me\s+ho\s+jayega|mein\s+kar\s+do|te\s+hobe|me|mein))?)/i;
    var nm = str.match(negAmountRe);
    if (nm) {
      var rawN = parseFloat(nm[2].replace(/,/g, ""));
      var unit = (nm[3] || "").toLowerCase();
      if (Number.isFinite(rawN) && rawN > 0) {
        var mult = unit === "k" ? 1000 : /^lac|lakh/.test(unit) ? 100000 : 1;
        var scaled = Math.round(rawN * mult);
        if (scaled >= 500) {
          return {
            amount: scaled,
            phrase: nm[1].trim(),
            isNegotiation: true
          };
        }
      }
    }

    // 2. Number followed directly by Hinglish/Bengali pricing closing phrase ("18k mein ho jayega", "18000 mein kar do", "15000 te hobe")
    var suffixNegRe =
      /((?:[₹$€£]\s*|rs\.?\s*|inr\s*|usd\s*)?(\d[\d,]*(?:\.\d+)?)\s*(lakhs?|lacs?|k)?\s*(?:mein\s+ho\s+jayega|me\s+ho\s+jayega|mein\s+ho\s+sakta|mein\s+kar\s+do|kar\s+dijiye|te\s+hobe|te\s+parben))\b/i;
    var snm = str.match(suffixNegRe);
    if (snm) {
      var rawSn = parseFloat(snm[2].replace(/,/g, ""));
      var sUnit = (snm[3] || "").toLowerCase();
      if (Number.isFinite(rawSn) && rawSn > 0) {
        var sMult = sUnit === "k" ? 1000 : /^lac|lakh/.test(sUnit) ? 100000 : 1;
        var sScaled = Math.round(rawSn * sMult);
        if (sScaled >= 500) {
          return {
            amount: sScaled,
            phrase: snm[1].trim(),
            isNegotiation: true
          };
        }
      }
    }

    var parsedAmt = parseDetectedBudget(str);
    return {
      amount: parsedAmt,
      phrase: null,
      isNegotiation: isNeg
    };
  }

  function parseDetectedBudget(budgetText) {
    var str = String(budgetText || "").trim();
    if (!str || /to be confirmed/i.test(str)) return null;

    var lakhMatch = str.match(
      /(?:^|[\s,(~])(?:budget(?:\s+(?:is|of|around|about|approx\.?|max|under))?\s*[:\-]?\s*)?(?:[₹$€£]|rs\.?|inr|usd)?\s*(\d[\d,]*(?:\.\d+)?)\s*(?:lakhs?|lacs?)\b/i
    );
    if (lakhMatch) {
      var lakhNum = parseFloat(lakhMatch[1].replace(/,/g, ""));
      if (Number.isFinite(lakhNum) && lakhNum > 0) {
        return Math.round(lakhNum * 100000);
      }
    }

    var kMatch = str.match(
      /(?:^|[\s,(~])(?:budget(?:\s+(?:is|of|around|about|approx\.?|max|under))?\s*[:\-]?\s*)?(?:[₹$€£]|rs\.?|inr|usd)?\s*(\d[\d,]*(?:\.\d+)?)\s*k\b/i
    );
    if (kMatch) {
      var kNum = parseFloat(kMatch[1].replace(/,/g, ""));
      if (Number.isFinite(kNum) && kNum > 0) {
        return Math.round(kNum * 1000);
      }
    }

    var curMatch = str.match(
      /(?:[₹$€£]|\b(?:rs\.?|rupees?|inr|usd))\s*(\d[\d,]*(?:\.\d+)?)\b/i
    );
    if (curMatch) {
      var curNum = parseFloat(curMatch[1].replace(/,/g, ""));
      if (Number.isFinite(curNum) && curNum > 0) {
        return Math.round(curNum);
      }
    }

    var suffixCurMatch = str.match(
      /\b(\d[\d,]*(?:\.\d+)?)\s*(?:rupees?|inr|rs\.?|usd|dollars?)\b/i
    );
    if (suffixCurMatch) {
      var sCurNum = parseFloat(suffixCurMatch[1].replace(/,/g, ""));
      if (Number.isFinite(sCurNum) && sCurNum > 0) {
        return Math.round(sCurNum);
      }
    }

    var labeledMatch = str.match(
      /\bbudget(?:\s+(?:is|of|around|about|approx\.?|max|under))?\s*[:\-]?\s*(\d[\d,]*(?:\.\d+)?)\b/i
    );
    if (labeledMatch) {
      var lblNum = parseFloat(labeledMatch[1].replace(/,/g, ""));
      if (Number.isFinite(lblNum) && lblNum > 0) {
        return Math.round(lblNum);
      }
    }

    var adjMatch = str.match(
      /\b(?:adjust(?:\s+(?:the\s+)?(?:price|cost|quote|estimate|budget|amount|total))?\s*(?:down\s+)?(?:to|at|for|around|near)|reduce(?:\s+(?:the\s+)?(?:price|cost|quote|budget))?\s+(?:to|at)|make\s+it|discount(?:\s+it)?\s+to|final\s+(?:price|amount|quote)\s*(?:of|at|is|:)?|kam\s+karke|kom\s+kore)\s+(?:about\s+|around\s+|approx\.?\s*)?(\d{3,}[\d,]*(?:\.\d+)?)\b/i
    );
    if (adjMatch) {
      var adjNum = parseFloat(adjMatch[1].replace(/,/g, ""));
      if (Number.isFinite(adjNum) && adjNum > 0) {
        return Math.round(adjNum);
      }
    }

    var bareMatch = str.match(
      /^(?:around|about|approx\.?|under|max|~)?\s*(\d{3,}[\d,]*(?:\.\d+)?)\s*$/i
    );
    if (bareMatch) {
      var bareNum = parseFloat(bareMatch[1].replace(/,/g, ""));
      if (Number.isFinite(bareNum) && bareNum > 0) {
        return Math.round(bareNum);
      }
    }

    return null;
  }

  function extractConfirmedBriefLineItems(confirmed) {
    var makeId = global.BriefState.makeId;
    return (confirmed || [])
      .filter(function (c) {
        return (
          c.label !== "Budget" &&
          c.label !== "Target Deadline" &&
          !/maintenance|support/i.test(c.label || "")
        );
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

  function syncMaintenanceLineItem(lineItems, rawPriceList, hourlyRate) {
    var items = Array.isArray(lineItems) ? lineItems.slice() : [];
    var pl = normalizePriceList(rawPriceList);
    var months = pl.maintenanceMonths;
    var monthlyRate = getEffectiveMaintenanceRate(pl);
    var rate = Number(hourlyRate) > 0 ? Number(hourlyRate) : 1000;
    var makeId = global.BriefState && global.BriefState.makeId ? global.BriefState.makeId : function (p) {
      return (p || "est") + "_maint";
    };

    if (months <= 0) {
      return items.filter(function (it) {
        return !it || it.source !== "maintenance";
      });
    }

    var amt = Math.round(months * monthlyRate);
    var hrs = Math.max(0.5, Math.round((amt / rate) * 10) / 10);
    var label = formatMaintenanceLabel(months, monthlyRate);
    var updated = false;

    var next = items.map(function (it) {
      if (it && it.source === "maintenance" && !updated) {
        updated = true;
        return Object.assign({}, it, {
          label: label,
          hours: hrs,
          amount: amt,
          included: true,
          source: "maintenance"
        });
      }
      return it;
    });

    if (!updated) {
      next.push({
        id: makeId("est"),
        label: label,
        hours: hrs,
        amount: amt,
        included: true,
        source: "maintenance"
      });
    }

    return next;
  }

  function buildLineItemsForTier(tierId, confirmed, hourlyRate, rawPriceList) {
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
    var combined = briefItems.concat(tierItems);
    if (rawPriceList) {
      return syncMaintenanceLineItem(combined, rawPriceList, rate);
    }
    return combined;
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

    var rawDiscount = estimate ? Number(estimate.discountPercent) : 0;
    var discountPercent = Number.isFinite(rawDiscount)
      ? Math.max(0, Math.min(100, Math.round(rawDiscount * 10) / 10))
      : 0;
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

    var prof =
      global.BriefState && typeof global.BriefState.getProfile === "function"
        ? global.BriefState.getProfile()
        : null;
    var studioTitle = (prof && prof.studioName) || "BriefReady";

    var lines = [
      "# Project Quote Summary — " + studioTitle,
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
      "- Subtotal: " + formatINR(totals.baseSubtotal)
    );

    if (totals.discountPercent > 0) {
      lines.push(
        "- Discount (" +
          totals.discountPercent +
          "%): -" +
          formatINR(totals.discountAmount)
      );
    }

    lines.push(
      "- **Total (Final Price): " + formatINR(totals.finalTotal) + "**"
    );

    if (gapInfo) {
      lines.push("- Client Target Budget: " + formatINR(gapInfo.targetBudget));
      lines.push("- Trade-off Note: " + gapInfo.suggestion);
    }

    if (prof && prof.paymentDetails) {
      lines.push("", "Payment Details: " + prof.paymentDetails);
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
    getActiveCurrency: getActiveCurrency,
    formatCurrency: formatCurrency,
    formatINR: formatINR,
    parseDetectedBudget: parseDetectedBudget,
    detectPriceAdjustmentRequest: detectPriceAdjustmentRequest,
    detectPageCount: detectPageCount,
    detectMaintenanceMonths: detectMaintenanceMonths,
    detectRequiredPackageTier: detectRequiredPackageTier,
    recommendTierForPages: recommendTierForPages,
    normalizePriceList: normalizePriceList,
    getEffectiveMaintenanceRate: getEffectiveMaintenanceRate,
    formatMaintenanceLabel: formatMaintenanceLabel,
    calculatePackagePrices: calculatePackagePrices,
    calculateDiscountPercentForBudget: calculateDiscountPercentForBudget,
    getPackageBreakdown: getPackageBreakdown,
    buildPackageQuoteSummary: buildPackageQuoteSummary,
    extractConfirmedBriefLineItems: extractConfirmedBriefLineItems,
    syncMaintenanceLineItem: syncMaintenanceLineItem,
    buildLineItemsForTier: buildLineItemsForTier,
    calculateEstimateTotals: calculateEstimateTotals,
    analyzeBudgetGap: analyzeBudgetGap,
    buildQuoteSummary: buildQuoteSummary
  };
})(window);
