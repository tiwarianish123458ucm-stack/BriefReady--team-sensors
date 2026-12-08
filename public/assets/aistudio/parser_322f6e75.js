(function (global) {
  const VAGUE_LEXICON = [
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
      note: "No concrete target date. Needs an exact calendar deadline."
    },
    {
      regex: /\blike\s+zomato\b/i,
      term: "like Zomato",
      note: "Massive scope trap. Zomato includes live tracking, payments, rider apps, and restaurant dashboards."
    },
    {
      regex: /\bnext\s+friday\b/i,
      term: "next Friday",
      note: "Relative date without a confirmed calendar date or timezone."
    },
    {
      regex: /\bbasic\s+seo\b/i,
      term: "basic SEO",
      note: "Undefined deliverable. Clarify if this means meta tags/sitemap only or keyword research/copywriting."
    }
  ];

  function extractQuote(text, regex) {
    const match = text.match(regex);
    return match ? match[0].trim() : null;
  }

  function deterministicParse(rawText) {
    const text = (rawText || "").trim();
    const confirmed = [];
    const unclear = [];
    const missing = [];

    let pillarsConfirmed = 0;

    // 1. Scope / Pages
    const pageCountMatch = text.match(/\b(\d+\s*-?\s*page[s]?\s*(?:portfolio\s*)?(?:site|website)?(?:\s*\([^)]+\))?)/i);
    const websiteForMatch = text.match(/\b((?:website|site|app)\s+for\s+(?:my|our)\s+[a-z0-9\s]+?)(?=\s+(?:asap|by|should|keep|built|\.|,|$))/i);

    let scopePagesValue = "To be confirmed";
    if (pageCountMatch) {
      const quote = pageCountMatch[1].trim();
      confirmed.push({ label: "Scope / Pages", value: quote, quote });
      scopePagesValue = quote;
      pillarsConfirmed += 1;
    } else if (websiteForMatch) {
      const quote = websiteForMatch[1].trim();
      confirmed.push({ label: "Project Type", value: quote, quote });
      scopePagesValue = `${quote} (page/screen count to be confirmed)`;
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
    const featureMatches = [];
    const mobileMatch = extractQuote(text, /\bwork on phones\b/i);
    if (mobileMatch) featureMatches.push({ label: "Responsive / Mobile support", quote: mobileMatch });

    const layoutSeoMatch = extractQuote(text, /\bhandle layout and basic SEO\b/i);
    if (layoutSeoMatch) featureMatches.push({ label: "Layout & basic SEO", quote: layoutSeoMatch });

    let coreFeaturesValue = "To be confirmed";
    if (featureMatches.length > 0) {
      featureMatches.forEach((f) => {
        confirmed.push({ label: "Feature / Responsibility", value: f.label, quote: f.quote });
      });
      coreFeaturesValue = featureMatches.map((f) => f.label).join(", ");
      pillarsConfirmed += 1;
    } else {
      missing.push({
        item: "Core features & functionality",
        reason: "No specific user flows, integrations, or technical features were stated."
      });
    }

    // 3. Content Owner
    const contentMatch = extractQuote(text, /\b(?:we|client)\s+will\s+provide\s+text\b/i);
    let contentOwnerValue = "To be confirmed";
    if (contentMatch) {
      confirmed.push({ label: "Content Owner", value: "Client provides text copy", quote: contentMatch });
      contentOwnerValue = "Client provides text (images/media to be confirmed)";
      pillarsConfirmed += 1;
    } else {
      missing.push({
        item: "Content & asset provider",
        reason: "Not stated who will supply copy, images, logo, or product data."
      });
    }

    // 4. Target Deadline
    const explicitDateMatch = extractQuote(text, /\bby\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2}\b/i);
    let targetDeadlineValue = "To be confirmed";
    if (explicitDateMatch) {
      confirmed.push({ label: "Target Deadline", value: explicitDateMatch, quote: explicitDateMatch });
      targetDeadlineValue = explicitDateMatch;
      pillarsConfirmed += 1;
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

    // Budget (tracked in Missing Decisions & Draft Brief)
    const budgetMatch = extractQuote(text, /\b(?:budget\s+is\s+)?(?:around\s+)?[₹$€£]\s?\d[\d,]*(?:\.\d+)?k?\b/i);
    let budgetValue = "To be confirmed";
    if (budgetMatch) {
      confirmed.push({ label: "Budget", value: budgetMatch, quote: budgetMatch });
      budgetValue = budgetMatch;
    } else {
      missing.push({
        item: "Budget range",
        reason: "No budget or pricing expectation was stated."
      });
    }

    // Unclear / Vague Terms
    VAGUE_LEXICON.forEach((entry) => {
      const quote = extractQuote(text, entry.regex);
      if (quote) {
        unclear.push({
          term: entry.term,
          quote,
          note: entry.note
        });
      }
    });

    // Readiness Score (out of 5 core pillars)
    const readinessScore = Math.round((pillarsConfirmed / 5) * 100);
    let riskText = "High Risk of Scope Creep";
    if (readinessScore >= 80) riskText = "Ready for Kickoff";
    else if (readinessScore >= 40) riskText = "Moderate Risk — Clarify Gaps";

    // Deliverables Checklist (strictly grounded)
    const deliverables = [];
    if (confirmed.length > 0) {
      confirmed.forEach((c) => {
        if (c.label !== "Budget" && c.label !== "Target Deadline") {
          deliverables.push({
            text: `${c.label}: ${c.value}`,
            done: false
          });
        }
      });
    }
    if (deliverables.length === 0) {
      deliverables.push({
        text: "Confirm exact page/screen list and core features before starting",
        done: false
      });
    }
    deliverables.push({
      text: "Client sign-off on final brief & Definition of Done (To be confirmed)",
      done: false
    });

    // Prioritized Client Questions (3-5 concise, polite questions)
    const questions = [];
    if (unclear.some((u) => u.term === "like Zomato")) {
      questions.push(
        "You mentioned 'like Zomato' — which specific features are essential for v1 (e.g., menu browsing, online ordering, payments, or live delivery tracking)?"
      );
    }
    if (scopePagesValue === "To be confirmed" || scopePagesValue.includes("to be confirmed")) {
      questions.push(
        "How many pages or screens do you need in total, and what should each page include?"
      );
    }
    if (contentOwnerValue === "To be confirmed" || contentOwnerValue.includes("to be confirmed")) {
      questions.push(
        "Will you be providing all final text, images, and branding assets, or should we include content/photography in the scope?"
      );
    }
    if (targetDeadlineValue === "To be confirmed") {
      questions.push(
        "What is your exact target launch date, and are there any hard external deadlines we should plan around?"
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
      readinessScore,
      readinessLabel: `${readinessScore}% Ready — ${riskText}`,
      confirmed,
      unclear,
      missing,
      draftFields: {
        projectType: websiteForMatch ? websiteForMatch[1].trim() : pageCountMatch ? "Website / Portfolio" : "To be confirmed",
        scopePages: scopePagesValue,
        coreFeatures: coreFeaturesValue,
        contentOwner: contentOwnerValue,
        targetDeadline: targetDeadlineValue,
        budget: budgetValue,
        definitionOfDone: "To be confirmed"
      },
      deliverables,
      questions: questions.slice(0, 5)
    };
  }

  async function geminiParse(rawText, apiKey) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;

    const systemInstruction = [
      "You are BriefReady, a strict scope-clarification assistant.",
      "CRITICAL RULE: Never invent unstated assumptions. Every confirmed item MUST include an exact verbatim quote from the user's text.",
      "Anything not explicitly stated must be marked 'To be confirmed' or listed in missing.",
      "Evaluate 5 core pillars for readinessScore (0, 20, 40, 60, 80, 100): Scope/Pages, Features, Content Owner, Deadline, Definition of Done."
    ].join(" ");

    const responseSchema = {
      type: "OBJECT",
      properties: {
        readinessScore: { type: "INTEGER" },
        readinessLabel: { type: "STRING" },
        confirmed: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            properties: {
              label: { type: "STRING" },
              value: { type: "STRING" },
              quote: { type: "STRING" }
            },
            required: ["label", "value", "quote"]
          }
        },
        unclear: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            properties: {
              term: { type: "STRING" },
              quote: { type: "STRING" },
              note: { type: "STRING" }
            },
            required: ["term", "quote", "note"]
          }
        },
        missing: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            properties: {
              item: { type: "STRING" },
              reason: { type: "STRING" }
            },
            required: ["item", "reason"]
          }
        },
        draftFields: {
          type: "OBJECT",
          properties: {
            projectType: { type: "STRING" },
            scopePages: { type: "STRING" },
            coreFeatures: { type: "STRING" },
            contentOwner: { type: "STRING" },
            targetDeadline: { type: "STRING" },
            budget: { type: "STRING" },
            definitionOfDone: { type: "STRING" }
          },
          required: [
            "projectType",
            "scopePages",
            "coreFeatures",
            "contentOwner",
            "targetDeadline",
            "budget",
            "definitionOfDone"
          ]
        },
        deliverables: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            properties: {
              text: { type: "STRING" },
              done: { type: "BOOLEAN" }
            },
            required: ["text", "done"]
          }
        },
        questions: {
          type: "ARRAY",
          items: { type: "STRING" }
        }
      },
      required: [
        "readinessScore",
        "readinessLabel",
        "confirmed",
        "unclear",
        "missing",
        "draftFields",
        "deliverables",
        "questions"
      ]
    };

    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemInstruction }] },
        contents: [{ role: "user", parts: [{ text: rawText }] }],
        generationConfig: {
          temperature: 0.1,
          responseMimeType: "application/json",
          responseSchema
        }
      })
    });

    if (!res.ok) {
      throw new Error(`Gemini API error: ${res.status}`);
    }

    const data = await res.json();
    const jsonText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!jsonText) {
      throw new Error("Empty response from Gemini API");
    }

    const parsed = JSON.parse(jsonText);
    parsed.parserMode = "gemini";
    return parsed;
  }

  async function analyzeRequest(rawText) {
    const apiKey = global.BriefState.getGeminiKey();
    if (apiKey) {
      try {
        return await geminiParse(rawText, apiKey);
      } catch (err) {
        console.warn("Gemini API failed, falling back to deterministic parser:", err);
      }
    }
    return deterministicParse(rawText);
  }

  global.BriefParser = {
    analyzeRequest,
    deterministicParse
  };
})(window);
