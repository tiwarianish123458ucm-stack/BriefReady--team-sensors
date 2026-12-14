(function (global) {
  "use strict";

  var STORAGE_KEY = "briefready_state_v1";
  var PROFILE_STORAGE_KEY = "briefready_profile_v1";

  function createDefaultProfile() {
    return {
      studioName: "BriefReady Studio",
      contactEmail: "",
      contactPhone: "",
      contactInfo: "",
      paymentDetails: "",
      currency: "₹",
      perPageRate: 1500,
      maintenanceRate: 1500
    };
  }

  function extractEmailFromText(str) {
    var m = String(str || "").match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
    return m ? m[0].trim() : "";
  }

  function extractPhoneFromText(str) {
    var withoutEmail = String(str || "").replace(
      /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi,
      " "
    );
    var m = withoutEmail.match(/\+?\d[\d\s\-().]{6,}\d/);
    return m ? m[0].trim() : "";
  }

  function normalizeProfile(raw) {
    var def = createDefaultProfile();
    var src = raw && typeof raw === "object" ? raw : {};
    var studioName =
      typeof src.studioName === "string" && src.studioName.trim()
        ? src.studioName.trim()
        : def.studioName;
    var legacyContact =
      typeof src.contactInfo === "string" ? src.contactInfo.trim() : "";
    var contactEmail =
      typeof src.contactEmail === "string" && src.contactEmail.trim()
        ? src.contactEmail.trim()
        : extractEmailFromText(legacyContact);
    var contactPhone =
      typeof src.contactPhone === "string" && src.contactPhone.trim()
        ? src.contactPhone.trim()
        : extractPhoneFromText(legacyContact);
    var combinedParts = [];
    if (contactEmail) combinedParts.push(contactEmail);
    if (contactPhone) combinedParts.push(contactPhone);
    var contactInfo =
      combinedParts.length > 0 ? combinedParts.join(" | ") : legacyContact;
    var paymentDetails =
      typeof src.paymentDetails === "string" ? src.paymentDetails.trim() : "";
    var currency = src.currency === "$" ? "$" : "₹";
    var rawPerPage = Number(src.perPageRate);
    var perPageRate =
      Number.isFinite(rawPerPage) && rawPerPage >= 0
        ? Math.round(rawPerPage)
        : def.perPageRate;
    var rawMaint = Number(src.maintenanceRate);
    var maintenanceRate =
      Number.isFinite(rawMaint) && rawMaint >= 0
        ? Math.round(rawMaint)
        : def.maintenanceRate;
    return {
      studioName: studioName,
      contactEmail: contactEmail,
      contactPhone: contactPhone,
      contactInfo: contactInfo,
      paymentDetails: paymentDetails,
      currency: currency,
      perPageRate: perPageRate,
      maintenanceRate: maintenanceRate
    };
  }

  function loadProfile() {
    try {
      var saved = global.localStorage.getItem(PROFILE_STORAGE_KEY);
      if (!saved) return createDefaultProfile();
      var parsed = JSON.parse(saved);
      return normalizeProfile(parsed);
    } catch (err) {
      return createDefaultProfile();
    }
  }

  var studioProfile = loadProfile();

  function saveProfile(nextProfile) {
    studioProfile = normalizeProfile(nextProfile);
    try {
      global.localStorage.setItem(
        PROFILE_STORAGE_KEY,
        JSON.stringify(studioProfile)
      );
    } catch (err) {
      console.warn("Failed to save studioProfile to localStorage:", err);
    }
    return Object.assign({}, studioProfile);
  }

  function getProfile() {
    return Object.assign({}, studioProfile);
  }

  function resetProfile() {
    return saveProfile(createDefaultProfile());
  }

  var DRAFT_FIELD_LABELS = {
    projectType: "Project Type",
    scopePages: "Scope / Pages",
    coreFeatures: "Core Features",
    contentOwner: "Content Owner",
    targetDeadline: "Target Deadline",
    budget: "Budget",
    definitionOfDone: "Definition of Done"
  };

  var SAMPLE_PRESETS = {
    vague:
      "Hey, need a modern website for my bakery ASAP. Should look clean and work on phones. Let me know cost.",
    partial:
      "We need a 4-page portfolio site (Home, Work, About, Contact) built by Dec 20. We will provide text, need you to handle layout and basic SEO. Budget is around ₹15,000.",
    scopeTrap:
      "Build an app like Zomato for our local cloud kitchen. Keep it simple, launch by next Friday."
  };

  function getCurrentMonthKey() {
    var now = new Date();
    var y = now.getFullYear();
    var m = String(now.getMonth() + 1).padStart(2, "0");
    return y + "-" + m;
  }

  function makeId(prefix) {
    var p = prefix || "id";
    return (
      p +
      "_" +
      Math.random().toString(36).slice(2, 9) +
      "_" +
      Date.now().toString(36)
    );
  }

  function createEmptyUrgency() {
    return {
      rushMatches: [],
      dateMatches: [],
      scopeRisk: false,
      missingCount: 0,
      manualFlag: false,
      dismissed: false,
      pulseKey: 0
    };
  }

  function createDefaultPriceList() {
    var prof = getProfile();
    return {
      designBase: 6000,
      perPage: prof.perPageRate,
      backend: 10000,
      domainHosting: 3000,
      maintenancePerMonth: prof.maintenanceRate,
      pages: 3,
      pagesInferred: true,
      maintenanceMonths: 12,
      maintenanceMonthsInferred: true
    };
  }

  function createEmptyEstimate() {
    return {
      costMode: "packages",
      selectedPackage: "standard",
      recommendedPackage: "standard",
      packageCapabilityReason: "",
      priceList: createDefaultPriceList(),
      selectedTier: null,
      rateCard: "freelancer",
      hourlyRate: 1000,
      hourlyHours: 8,
      hourlyHoursInferred: true,
      bargainMode: false,
      lineItems: [],
      includeBuffer: false,
      discountPercent: 0,
      priceAdjustmentMode: "none",
      clientTargetBudget: "",
      manualOverrides: {
        pages: false,
        maintenanceMonths: false,
        hours: false,
        packageOrTier: false,
        discount: false,
        budget: false
      },
      syncedFromBrief: {
        pages: false,
        budget: false,
        maintenanceMonths: false,
        hours: false,
        rateCard: false
      }
    };
  }

  function createEmptyState() {
    return {
      rawText: "",
      analyzed: false,
      parserMode: "offline",
      activeTab: "brief",
      readinessScore: 0,
      readinessLabel: "0% Ready — High Risk of Scope Creep",
      confirmed: [],
      unclear: [],
      missing: [],
      reviewOverrides: {},
      draftFields: {
        projectType: "To be confirmed",
        scopePages: "To be confirmed",
        coreFeatures: "To be confirmed",
        contentOwner: "To be confirmed",
        targetDeadline: "To be confirmed",
        budget: "To be confirmed",
        definitionOfDone: "To be confirmed"
      },
      deliverables: [],
      questions: [],
      // Stage 2 persisted modules
      urgency: createEmptyUrgency(),
      estimate: createEmptyEstimate(),
      calendarEvents: [],
      calendarMonth: getCurrentMonthKey(),
      autoDetectedDeadlineIso: null,
      autoDetectedDeadlinePhrase: null,
      // Upgrade 3: Multi-Message Thread Stitching & Scope-Creep Diff Log
      messageThread: [],
      baselineSnapshot: null,
      scopeDiffs: []
    };
  }

  function normalizeDeliverables(raw) {
    if (!Array.isArray(raw)) return [];
    return raw.map(function (item, idx) {
      var obj = item && typeof item === "object" ? item : {};
      var text = typeof obj.text === "string" ? obj.text : "";
      return {
        id:
          typeof obj.id === "string" && obj.id
            ? obj.id
            : "deliv_" + idx + "_" + text.slice(0, 12),
        text: text,
        done: Boolean(obj.done)
      };
    });
  }

  function normalizeCalendarEvents(raw) {
    if (!Array.isArray(raw)) return [];
    return raw
      .filter(function (item) {
        return Boolean(item && typeof item === "object");
      })
      .map(function (obj, idx) {
        var evType = "milestone";
        if (obj.type === "deadline") evType = "deadline";
        else if (obj.type === "checkin") evType = "checkin";
        return {
          id: typeof obj.id === "string" && obj.id ? obj.id : "cal_" + idx,
          type: evType,
          deliverableId:
            typeof obj.deliverableId === "string" ? obj.deliverableId : null,
          title: typeof obj.title === "string" ? obj.title : "",
          date: typeof obj.date === "string" ? obj.date : "",
          done: Boolean(obj.done),
          rawPhrase:
            typeof obj.rawPhrase === "string" ? obj.rawPhrase : undefined
        };
      })
      .filter(function (ev) {
        return /^\d{4}-\d{2}-\d{2}$/.test(ev.date);
      });
  }

  function loadState() {
    var empty = createEmptyState();
    try {
      var saved = global.localStorage.getItem(STORAGE_KEY);
      if (!saved) return empty;
      var parsed = JSON.parse(saved);
      if (!parsed || typeof parsed !== "object") return empty;

      var urgency = Object.assign({}, empty.urgency, parsed.urgency || {});
      urgency.rushMatches = Array.isArray(urgency.rushMatches)
        ? urgency.rushMatches
        : [];
      urgency.dateMatches = Array.isArray(urgency.dateMatches)
        ? urgency.dateMatches
        : [];
      urgency.pulseKey =
        typeof urgency.pulseKey === "number" ? urgency.pulseKey : 0;

      var estimate = Object.assign({}, empty.estimate, parsed.estimate || {});
      estimate.costMode =
        estimate.costMode === "hourly" ? "hourly" : "packages";
      if (
        estimate.selectedPackage !== "standard" &&
        estimate.selectedPackage !== "medium" &&
        estimate.selectedPackage !== "premium" &&
        estimate.selectedPackage !== null
      ) {
        estimate.selectedPackage = "standard";
      }
      if (
        estimate.recommendedPackage !== "standard" &&
        estimate.recommendedPackage !== "medium" &&
        estimate.recommendedPackage !== "premium"
      ) {
        estimate.recommendedPackage = "standard";
      }
      estimate.packageCapabilityReason =
        typeof estimate.packageCapabilityReason === "string"
          ? estimate.packageCapabilityReason
          : "";
      estimate.priceList = Object.assign(
        {},
        createDefaultPriceList(),
        (parsed.estimate && parsed.estimate.priceList) || {}
      );
      estimate.includeBuffer = false;
      estimate.lineItems = Array.isArray(estimate.lineItems)
        ? estimate.lineItems
        : [];
      var rawHours = Number(estimate.hourlyHours);
      estimate.hourlyHours =
        Number.isFinite(rawHours) && rawHours >= 0
          ? Math.max(0, Math.min(500, Math.round(rawHours * 2) / 2))
          : 8;
      estimate.hourlyHoursInferred =
        estimate.hourlyHoursInferred !== undefined
          ? Boolean(estimate.hourlyHoursInferred)
          : true;
      var rawPct = Number(estimate.discountPercent);
      estimate.discountPercent = Number.isFinite(rawPct)
        ? Math.max(0, Math.min(100, Math.round(rawPct)))
        : 0;
      delete estimate.packageAdjustmentAmount;
      delete estimate.hourlyAdjustmentAmount;
      delete estimate.customFinalPrice;
      estimate.priceAdjustmentMode =
        estimate.priceAdjustmentMode === "auto" ||
        estimate.priceAdjustmentMode === "manual"
          ? estimate.priceAdjustmentMode
          : "none";
      estimate.manualOverrides = Object.assign(
        {},
        empty.estimate.manualOverrides,
        (parsed.estimate && parsed.estimate.manualOverrides) || {}
      );
      delete estimate.manualOverrides.priceAdjustment;
      estimate.syncedFromBrief = Object.assign(
        {},
        empty.estimate.syncedFromBrief,
        (parsed.estimate && parsed.estimate.syncedFromBrief) || {}
      );

      return Object.assign({}, empty, parsed, {
        draftFields: Object.assign(
          {},
          empty.draftFields,
          parsed.draftFields || {}
        ),
        deliverables: normalizeDeliverables(parsed.deliverables),
        urgency: urgency,
        estimate: estimate,
        calendarEvents: normalizeCalendarEvents(parsed.calendarEvents),
        calendarMonth:
          typeof parsed.calendarMonth === "string" &&
          /^\d{4}-\d{2}$/.test(parsed.calendarMonth)
            ? parsed.calendarMonth
            : empty.calendarMonth,
        autoDetectedDeadlineIso:
          typeof parsed.autoDetectedDeadlineIso === "string"
            ? parsed.autoDetectedDeadlineIso
            : null,
        autoDetectedDeadlinePhrase:
          typeof parsed.autoDetectedDeadlinePhrase === "string"
            ? parsed.autoDetectedDeadlinePhrase
            : null,
        messageThread: Array.isArray(parsed.messageThread)
          ? parsed.messageThread.filter(function (m) {
              return m && typeof m === "object" && typeof m.text === "string";
            })
          : [],
        baselineSnapshot:
          parsed.baselineSnapshot && typeof parsed.baselineSnapshot === "object"
            ? parsed.baselineSnapshot
            : null,
        scopeDiffs: Array.isArray(parsed.scopeDiffs) ? parsed.scopeDiffs : []
      });
    } catch (err) {
      return empty;
    }
  }

  var briefState = loadState();

  function saveState() {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(briefState));
    } catch (err) {
      console.warn("Failed to save briefState to localStorage:", err);
    }
  }

  function getState() {
    return briefState;
  }

  function setState(updater) {
    if (typeof updater === "function") {
      briefState = updater(briefState);
    } else {
      briefState = Object.assign({}, briefState, updater);
    }
    saveState();
    return briefState;
  }

  function resetState() {
    briefState = createEmptyState();
    saveState();
    return briefState;
  }

  global.BriefState = {
    STORAGE_KEY: STORAGE_KEY,
    PROFILE_STORAGE_KEY: PROFILE_STORAGE_KEY,
    DRAFT_FIELD_LABELS: DRAFT_FIELD_LABELS,
    SAMPLE_PRESETS: SAMPLE_PRESETS,
    createDefaultProfile: createDefaultProfile,
    normalizeProfile: normalizeProfile,
    loadProfile: loadProfile,
    saveProfile: saveProfile,
    getProfile: getProfile,
    resetProfile: resetProfile,
    getCurrentMonthKey: getCurrentMonthKey,
    makeId: makeId,
    createEmptyUrgency: createEmptyUrgency,
    createDefaultPriceList: createDefaultPriceList,
    createEmptyEstimate: createEmptyEstimate,
    createEmptyState: createEmptyState,
    loadState: loadState,
    saveState: saveState,
    getState: getState,
    setState: setState,
    resetState: resetState
  };
})(window);
