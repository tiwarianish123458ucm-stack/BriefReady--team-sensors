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

  function levenshteinDistance(a, b) {
    var s = String(a || "");
    var t = String(b || "");
    var m = s.length;
    var n = t.length;
    if (m === 0) return n;
    if (n === 0) return m;
    var prev = new Array(n + 1);
    var curr = new Array(n + 1);
    for (var j = 0; j <= n; j += 1) prev[j] = j;
    for (var i = 1; i <= m; i += 1) {
      curr[0] = i;
      var sc = s.charCodeAt(i - 1);
      for (var k = 1; k <= n; k += 1) {
        var cost = sc === t.charCodeAt(k - 1) ? 0 : 1;
        var del = prev[k] + 1;
        var ins = curr[k - 1] + 1;
        var sub = prev[k - 1] + cost;
        curr[k] = del < ins ? (del < sub ? del : sub) : (ins < sub ? ins : sub);
      }
      var tmp = prev;
      prev = curr;
      curr = tmp;
    }
    return prev[n];
  }

  var PHONETIC_TYPO_VARIANTS = {
    backend: ["backend", "backnd", "bakend", "back-end", "bckend", "backned", "bachend", "bakcend"],
    database: ["database", "databse", "datbase", "databas", "databsae", "db", "databse"],
    api: ["api", "apis", "restapi"],
    auth: ["auth", "authentication", "authetication", "authentiction", "authenication", "oauth"],
    login: ["login", "log-in", "loign", "logn", "loginn", "signin", "sign-in"],
    server: ["server", "servr", "sevr", "serer", "servers"],
    domain: ["domain", "doman", "domian", "domian", "doamin", "domn"],
    hosting: ["hosting", "hostng", "hostig", "hsoting", "hostin", "hoisting"],
    deploy: ["deploy", "deployed", "deploying", "deployment", "deploment", "deploymnt", "deplay"],
    ssl: ["ssl", "https"],
    maintenance: ["maintenance", "maintenence", "maintanance", "mantenance", "mantanance", "maintanence", "maintence", "maintenace"],
    website: ["website", "websit", "webstie", "webste", "websiet", "wbsite"],
    ecommerce: ["ecommerce", "ecomerce", "e-commerce", "e-comerce", "ecom", "ecommerse"],
    payment: ["payment", "paymnt", "payemnt", "paymet", "payments", "paymnts", "razorpay", "stripe"],
    gateway: ["gateway", "gatway", "gatewy", "gatway"],
    dashboard: ["dashboard", "dashbord", "dashbaord", "dashborad"],
    admin: ["admin", "admn", "adimn"],
    panel: ["panel", "pannel", "panl"],
    pages: ["pages", "page", "pges", "pagse", "paegs", "pge"],
    screens: ["screens", "screen", "screns", "sceens"],
    modern: ["modern", "modrn", "modren"],
    simple: ["simple", "simpl", "simpel"],
    urgent: ["urgent", "urgnt", "urgen", "urgently", "urgentl"],
    quick: ["quick", "quik", "quickly", "quikly"],
    student: ["student", "studnt", "studet", "stuent", "students"],
    college: ["college", "colleg", "colege", "collage", "colleges"],
    university: ["university", "univeristy", "univrsity", "universty"],
    academic: ["academic", "acadmic", "acedemic", "academics"],
    assignment: ["assignment", "assignmnt", "asignment", "asignmnt", "assignments"],
    capstone: ["capstone", "capston", "capstne"],
    freelancer: ["freelancer", "frelancer", "freelancr", "freelance", "freelancers"],
    entrepreneur: ["entrepreneur", "entreprneur", "entreprenuer", "entreprener", "entrepreneurs"],
    independent: ["independent", "independnt", "independant", "indepndent"],
    startup: ["startup", "startp", "strtup", "startups"],
    agency: ["agency", "ageny", "agncy", "agecy", "agencies"],
    enterprise: ["enterprise", "enterpris", "entprise", "enterprize"],
    company: ["company", "compny", "comapny", "compnay", "companies"],
    senior: ["senior", "senor", "senir"],
    hours: ["hours", "hour", "hrs", "hr", "hurs", "houres", "hors"],
    hourly: ["hourly", "houry", "hrly"]
  };

  var VARIANT_LOOKUP = (function () {
    var map = {};
    Object.keys(PHONETIC_TYPO_VARIANTS).forEach(function (canon) {
      PHONETIC_TYPO_VARIANTS[canon].forEach(function (v) {
        map[v.replace(/-/g, "").toLowerCase()] = canon;
      });
    });
    return map;
  })();

  function tokenizeWithOffsets(rawText) {
    var str = String(rawText || "");
    var tokens = [];
    var re = /[A-Za-z0-9][A-Za-z0-9'-]*/g;
    var m;
    while ((m = re.exec(str)) !== null) {
      var word = m[0];
      var lower = word.toLowerCase();
      var clean = lower.replace(/[-']/g, "");
      tokens.push({
        word: word,
        lower: lower,
        clean: clean,
        start: m.index,
        end: m.index + word.length
      });
    }
    return tokens;
  }

  function isFuzzyWordMatch(tokenClean, targetWord) {
    var cand = String(tokenClean || "").toLowerCase().replace(/[-']/g, "");
    var target = String(targetWord || "").toLowerCase().replace(/[-']/g, "");
    if (!cand || !target) return false;
    if (cand === target) return true;

    var mapped = VARIANT_LOOKUP[cand];
    if (mapped && mapped === target) return true;

    // Plural/singular tolerance for >=5 char words (e.g. websites / databases / domains)
    if (
      (cand === target + "s" || target === cand + "s") &&
      Math.min(cand.length, target.length) >= 4
    ) {
      return true;
    }

    // Fuzzy Levenshtein distance: 1-2 edits for words >= 5 characters
    if (target.length < 5 || cand.length < 4) return false;
    var maxEdits = target.length >= 8 ? 2 : 1;
    if (Math.abs(cand.length - target.length) > maxEdits) return false;

    // Guard against unrelated short-word collisions (e.g. "posting" vs "hosting")
    var sameFirst = cand[0] === target[0];
    var swappedFirstTwo =
      cand.length >= 2 &&
      target.length >= 2 &&
      cand[0] === target[1] &&
      cand[1] === target[0];
    if (!sameFirst && !swappedFirstTwo) return false;

    return levenshteinDistance(cand, target) <= maxEdits;
  }

  function isSpanNegated(tokens, startIdx) {
    for (var back = 1; back <= 3; back += 1) {
      var prevIdx = startIdx - back;
      if (prevIdx < 0) break;
      var w = tokens[prevIdx].clean;
      if (/^(?:no|without|exclude|excluding|skip|neither|nor)$/.test(w)) {
        return true;
      }
      if (
        back <= 2 &&
        /^(?:not|dont|didnt|doesnt|wont)$/.test(w)
      ) {
        return true;
      }
      if (!/^(?:any|a|an|the|or|and|need|want|require|include)$/.test(w)) {
        break;
      }
    }
    return false;
  }

  function fuzzyFindPhrase(rawText, phraseOptions, tokensCache, skipNegated) {
    var str = String(rawText || "");
    if (!str) return null;
    var tokens = tokensCache || tokenizeWithOffsets(str);
    var candidates = Array.isArray(phraseOptions) ? phraseOptions : [phraseOptions];

    for (var p = 0; p < candidates.length; p += 1) {
      var phrase = String(candidates[p] || "").trim();
      if (!phrase) continue;
      var parts = phrase.toLowerCase().split(/\s+/).filter(Boolean);
      if (parts.length === 0) continue;

      if (parts.length === 1) {
        var singleTarget = parts[0].replace(/[-']/g, "");
        for (var i = 0; i < tokens.length; i += 1) {
          if (isFuzzyWordMatch(tokens[i].clean, singleTarget)) {
            if (skipNegated && isSpanNegated(tokens, i)) continue;
            return str.slice(tokens[i].start, tokens[i].end);
          }
        }
      } else {
        // Multi-word window match OR joined compound word (e.g. "ecommerce" for "e commerce")
        var joinedTarget = parts.join("").replace(/[-']/g, "");
        for (var j = 0; j < tokens.length; j += 1) {
          if (
            joinedTarget.length >= 5 &&
            isFuzzyWordMatch(tokens[j].clean, joinedTarget)
          ) {
            if (skipNegated && isSpanNegated(tokens, j)) continue;
            return str.slice(tokens[j].start, tokens[j].end);
          }
          if (j + parts.length <= tokens.length) {
            var allOk = true;
            for (var k = 0; k < parts.length; k += 1) {
              if (!isFuzzyWordMatch(tokens[j + k].clean, parts[k])) {
                allOk = false;
                break;
              }
            }
            if (allOk) {
              if (skipNegated && isSpanNegated(tokens, j)) continue;
              return str.slice(
                tokens[j].start,
                tokens[j + parts.length - 1].end
              );
            }
          }
        }
      }
    }
    return null;
  }

  var BACKEND_CAPABILITY_SPECS = [
    { label: "Backend", terms: ["backend"] },
    { label: "Database", terms: ["database"] },
    { label: "API Integration", terms: ["api"] },
    { label: "Authentication / Login", terms: ["authentication", "auth", "login"] },
    { label: "Admin Panel / Dashboard", terms: ["admin panel", "dashboard"] },
    { label: "Payment Gateway", terms: ["payment gateway", "payment", "razorpay", "stripe"] },
    { label: "E-Commerce", terms: ["ecommerce"] },
    { label: "Server Logic", terms: ["server"], excludeIfPhrase: "server setup" }
  ];

  var DOMAIN_HOSTING_SPECS = [
    { label: "Domain", terms: ["domain"] },
    { label: "Hosting", terms: ["hosting"] },
    { label: "Deployment", terms: ["deployment", "deploy"] },
    { label: "Server Setup", terms: ["server setup"] },
    { label: "SSL Certificate", terms: ["ssl"] }
  ];

  function detectScopeCapabilities(rawText) {
    var str = String(rawText || "");
    var tokens = tokenizeWithOffsets(str);
    var backendMatches = [];
    var domainHostingMatches = [];

    var serverSetupQuote = fuzzyFindPhrase(str, ["server setup"], tokens, true);

    BACKEND_CAPABILITY_SPECS.forEach(function (spec) {
      var quote = fuzzyFindPhrase(str, spec.terms, tokens, true);
      if (quote && spec.excludeIfPhrase && serverSetupQuote) {
        // Check if every non-negated occurrence of "server" is inside "server setup"
        var nonSetupServer = false;
        for (var ti = 0; ti < tokens.length; ti += 1) {
          if (isFuzzyWordMatch(tokens[ti].clean, "server") && !isSpanNegated(tokens, ti)) {
            var nextTok = tokens[ti + 1];
            var isSetupFollow = nextTok && isFuzzyWordMatch(nextTok.clean, "setup");
            if (!isSetupFollow) {
              nonSetupServer = true;
              quote = str.slice(tokens[ti].start, tokens[ti].end);
              break;
            }
          }
        }
        if (!nonSetupServer) quote = null;
      }
      if (quote) {
        backendMatches.push({ label: spec.label, quote: quote });
      }
    });

    DOMAIN_HOSTING_SPECS.forEach(function (spec) {
      var quote = fuzzyFindPhrase(str, spec.terms, tokens, true);
      if (quote) {
        domainHostingMatches.push({ label: spec.label, quote: quote });
      }
    });

    return {
      hasBackend: backendMatches.length > 0,
      hasDomainHosting: domainHostingMatches.length > 0,
      backendMatches: backendMatches,
      domainHostingMatches: domainHostingMatches
    };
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

    // 1. Scope / Pages / Screens (with typo tolerance for "websit", "pges", "screns")
    var pageWordRe = "(?:pages?|pges?|pagse|paegs|screens?|screns?)";
    var siteWordRe = "(?:site|website|websit|webstie|webste|app)";
    var pageCountMatch = text.match(
      new RegExp(
        "\\b((?:\\d+(?:\\s*[-–]\\s*\\d+)?|single|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\\s*-?\\s*" +
          pageWordRe +
          "\\s*(?:portfolio\\s*)?" +
          siteWordRe +
          "?(?:\\s*\\([^)]+\\))?)",
        "i"
      )
    );
    var websiteForMatch = text.match(
      new RegExp(
        "\\b(" +
          siteWordRe +
          "\\s+for\\s+(?:my|our)\\s+[a-z0-9\\s]+?)(?=\\s+(?:asap|by|should|keep|built|\\.|,|$))",
        "i"
      )
    );

    var hourlyEngagement =
      global.BriefEstimator &&
      typeof global.BriefEstimator.detectHourlyEngagement === "function"
        ? global.BriefEstimator.detectHourlyEngagement(text)
        : { isHourly: false, hours: null, hoursInferred: true, quote: null };
    var hourlyProfile =
      global.BriefEstimator &&
      typeof global.BriefEstimator.detectHourlyProfile === "function"
        ? global.BriefEstimator.detectHourlyProfile(text)
        : { rateCard: null, rate: null, label: null, quote: null };

    var scopePagesValue = "To be confirmed";
    if (pageCountMatch) {
      var pageQuote = pageCountMatch[1].trim();
      confirmed.push({ label: "Scope / Pages", value: pageQuote, quote: pageQuote });
      scopePagesValue = pageQuote;
      pillarsConfirmed += 1;
    } else if (hourlyEngagement && hourlyEngagement.isHourly) {
      var hrVal =
        typeof hourlyEngagement.hours === "number" && hourlyEngagement.hours > 0
          ? hourlyEngagement.hours + (hourlyEngagement.hours === 1 ? " hour" : " hours") + " (hourly)"
          : "Hourly engagement";
      confirmed.push({
        label: "Engagement / Hours",
        value: hrVal,
        quote: hourlyEngagement.quote
      });
      scopePagesValue = hrVal;
      if (typeof hourlyEngagement.hours === "number" && hourlyEngagement.hours > 0) {
        pillarsConfirmed += 1;
      } else {
        missing.push({
          item: "Exact estimated hours",
          reason: "Hourly engagement was mentioned, but total hours were not stated."
        });
      }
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

    if (hourlyProfile && hourlyProfile.rateCard && hourlyProfile.quote) {
      confirmed.push({
        label: "Client / Engagement Profile",
        value: hourlyProfile.label,
        quote: hourlyProfile.quote
      });
    }

    // 2. Features & Technical Capabilities (typo-tolerant + verbatim quote grounded)
    var featureMatches = [];
    var seenFeatureQuotes = {};
    function pushFeature(label, quote) {
      if (!quote) return;
      var k = (label + "|" + quote).toLowerCase();
      if (seenFeatureQuotes[k]) return;
      seenFeatureQuotes[k] = true;
      featureMatches.push({ label: label, quote: quote, category: "Feature / Responsibility" });
    }

    var mobileMatch = extractQuote(text, /\bwork on phones\b/i);
    if (mobileMatch) {
      pushFeature("Responsive / Mobile support", mobileMatch);
    }

    var layoutSeoMatch = extractQuote(text, /\bhandle layout and basic SEO\b/i);
    if (layoutSeoMatch) {
      pushFeature("Layout & basic SEO", layoutSeoMatch);
    }

    var scopeCaps = detectScopeCapabilities(text);
    scopeCaps.backendMatches.forEach(function (bm) {
      featureMatches.push({
        label: bm.label,
        quote: bm.quote,
        category: "Feature / Backend"
      });
    });
    scopeCaps.domainHostingMatches.forEach(function (dm) {
      featureMatches.push({
        label: dm.label,
        quote: dm.quote,
        category: "Domain & Hosting"
      });
    });

    var coreFeaturesValue = "To be confirmed";
    if (featureMatches.length > 0) {
      featureMatches.forEach(function (f) {
        confirmed.push({
          label: f.category || "Feature / Responsibility",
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
      reason: scopeCaps.hasDomainHosting
        ? "No acceptance criteria or final sign-off process was stated."
        : "No acceptance criteria, hosting/deployment target, or sign-off process was stated."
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

    // Unclear / Vague Terms (with fuzzy fallback for >=5-char vague words)
    var textTokens = tokenizeWithOffsets(text);
    VAGUE_LEXICON.forEach(function (entry) {
      var quote = extractQuote(text, entry.regex);
      if (!quote && entry.term && entry.term.length >= 5 && entry.term.indexOf(" ") === -1) {
        quote = fuzzyFindPhrase(text, [entry.term], textTokens);
      }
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
            : hourlyEngagement && hourlyEngagement.isHourly
              ? hourlyProfile && hourlyProfile.rateCard === "student"
                ? "Academic / Student Hourly Project"
                : "Hourly Project Engagement"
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
      hourlyHours:
        hourlyEngagement && typeof hourlyEngagement.hours === "number"
          ? hourlyEngagement.hours
          : null,
      isHourlyEngagement: Boolean(hourlyEngagement && hourlyEngagement.isHourly),
      hourlyProfile:
        hourlyProfile && hourlyProfile.rateCard ? hourlyProfile.rateCard : null,
      detectedDeadline: detectedDeadline
    };
  }

  var AI_REQUEST_TIMEOUT_MS = 12000;

  /**
   * Finds the exact verbatim substring inside `rawText` (case-insensitive + typo-tolerant fuzzy fallback)
   * so inline green/amber highlights stay strictly grounded in the client's actual message.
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

    // Typo-tolerant token-window match returning the client's exact verbatim slice
    var candTokens = tokenizeWithOffsets(trimmed);
    if (candTokens.length === 0) return null;
    var rawTokens = tokenizeWithOffsets(rawText);
    if (rawTokens.length === 0) return null;

    var len = candTokens.length;
    for (var i = 0; i <= rawTokens.length - len; i += 1) {
      var matched = true;
      for (var k = 0; k < len; k += 1) {
        if (!isFuzzyWordMatch(rawTokens[i + k].clean, candTokens[k].clean)) {
          matched = false;
          break;
        }
      }
      if (matched) {
        return rawText.slice(rawTokens[i].start, rawTokens[i + len - 1].end);
      }
    }

    // Single joined-token fallback (e.g. AI returns "e-commerce" for client's "ecomerce")
    if (len >= 2) {
      var joined = candTokens
        .map(function (t) {
          return t.clean;
        })
        .join("");
      if (joined.length >= 5) {
        for (var j = 0; j < rawTokens.length; j += 1) {
          if (isFuzzyWordMatch(rawTokens[j].clean, joined)) {
            return rawText.slice(rawTokens[j].start, rawTokens[j].end);
          }
        }
      }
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
    analyzeRequest: analyzeBrief,
    levenshteinDistance: levenshteinDistance,
    tokenizeWithOffsets: tokenizeWithOffsets,
    isFuzzyWordMatch: isFuzzyWordMatch,
    fuzzyFindPhrase: fuzzyFindPhrase,
    detectScopeCapabilities: detectScopeCapabilities,
    findExactVerbatimQuote: findExactVerbatimQuote
  };
})(window);
