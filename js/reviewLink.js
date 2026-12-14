(function (global) {
  "use strict";

  var APPROVAL_STORAGE_PREFIX = "briefready_client_approval_v1_";
  var WORKSPACE_APPROVALS_KEY = "briefready_approved_scopes_v1";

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

  function encodeUtf8Base64Url(str) {
    var input = String(str || "");
    var bytes;
    if (typeof TextEncoder !== "undefined") {
      bytes = new TextEncoder().encode(input);
    } else {
      var encoded = encodeURIComponent(input).replace(
        /%([0-9A-F]{2})/g,
        function (_, p1) {
          return String.fromCharCode(parseInt(p1, 16));
        }
      );
      bytes = new Array(encoded.length);
      for (var i = 0; i < encoded.length; i += 1) {
        bytes[i] = encoded.charCodeAt(i);
      }
    }
    var binary = "";
    for (var j = 0; j < bytes.length; j += 1) {
      binary += String.fromCharCode(bytes[j]);
    }
    var b64 =
      typeof btoa === "function"
        ? btoa(binary)
        : global.Buffer
          ? global.Buffer.from(binary, "binary").toString("base64")
          : "";
    return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function decodeUtf8Base64Url(token) {
    var clean = String(token || "")
      .trim()
      .replace(/-/g, "+")
      .replace(/_/g, "/");
    if (!clean) {
      throw new Error("Empty review payload.");
    }
    while (clean.length % 4 !== 0) {
      clean += "=";
    }
    var binary =
      typeof atob === "function"
        ? atob(clean)
        : global.Buffer
          ? global.Buffer.from(clean, "base64").toString("binary")
          : "";
    var bytes = new Uint8Array(binary.length);
    for (var i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    if (typeof TextDecoder !== "undefined") {
      return new TextDecoder().decode(bytes);
    }
    var pct = "";
    for (var j = 0; j < bytes.length; j += 1) {
      pct += "%" + ("00" + bytes[j].toString(16)).slice(-2);
    }
    return decodeURIComponent(pct);
  }

  function shortTokenKey(token) {
    var str = String(token || "");
    var hash = 2166136261;
    for (var i = 0; i < str.length; i += 1) {
      hash ^= str.charCodeAt(i);
      hash = (hash * 16777619) >>> 0;
    }
    return APPROVAL_STORAGE_PREFIX + hash.toString(36) + "_" + str.length;
  }

  function buildReviewPayload(state, deps) {
    var d = deps || {};
    var Est = d.Est || global.BriefEstimator;
    var Cal = d.Cal || global.BriefCalendar;
    var Pdf = d.Pdf || global.BriefPdf;
    var State = d.State || global.BriefState;

    var profile =
      d.profile ||
      (State && typeof State.getProfile === "function"
        ? State.getProfile()
        : {
            studioName: "BriefReady Studio",
            contactEmail: "",
            contactPhone: "",
            contactInfo: "",
            paymentDetails: "",
            currency: "₹"
          });

    var currency = profile.currency === "$" ? "$" : "₹";
    var projectTitle =
      Pdf && typeof Pdf.deriveProjectTitle === "function"
        ? Pdf.deriveProjectTitle(state)
        : (state && state.draftFields && state.draftFields.projectType) ||
          "Client Project";

    // Audited scope items with exact client quote proofs
    var rawScope =
      Pdf && typeof Pdf.buildAuditedScopeItems === "function"
        ? Pdf.buildAuditedScopeItems(state)
        : [];
    var auditedScope = rawScope.map(function (item) {
      var st = String(item.status || "Missing").toLowerCase();
      if (st !== "confirmed" && st !== "unclear") st = "missing";
      var obj = {
        l: String(item.label || ""),
        s: st,
        v: String(item.value || "To be confirmed")
      };
      if (item.quote) {
        obj.q = String(item.quote).slice(0, 220);
      }
      return obj;
    });

    // Deadline / urgency summary
    var df = (state && state.draftFields) || {};
    var dlIso =
      (state && state.autoDetectedDeadlineIso) ||
      (Cal && typeof Cal.parseConfirmedDeadline === "function"
        ? Cal.parseConfirmedDeadline(df.targetDeadline)
        : null) ||
      null;
    var deadlineInfo = {
      txt:
        dlIso && Cal && typeof Cal.formatReadableDate === "function"
          ? Cal.formatReadableDate(dlIso)
          : df.targetDeadline && !/^to be confirmed$/i.test(df.targetDeadline)
            ? String(df.targetDeadline)
            : "To be confirmed",
      iso: dlIso || null,
      urgent: false,
      badge: dlIso ? "DEADLINE CONFIRMED" : "TO BE CONFIRMED",
      days: null
    };
    if (dlIso && Cal && typeof Cal.getDaysRemaining === "function") {
      var daysLeft = Cal.getDaysRemaining(dlIso);
      deadlineInfo.days = daysLeft;
      if (daysLeft !== null && daysLeft <= 7) {
        deadlineInfo.urgent = true;
        if (daysLeft < 0) {
          var absD = Math.abs(daysLeft);
          deadlineInfo.badge =
            "URGENT: OVERDUE BY " + absD + (absD === 1 ? " DAY" : " DAYS");
        } else if (daysLeft === 0) {
          deadlineInfo.badge = "URGENT: DUE TODAY";
        } else if (daysLeft === 1) {
          deadlineInfo.badge = "URGENT: DUE IN 1 DAY";
        } else {
          deadlineInfo.badge = "URGENT: DUE IN " + daysLeft + " DAYS";
        }
      }
    }

    // Cost Estimate breakdown (Packages or Hourly)
    var estimate = (state && state.estimate) || {};
    var costMode = estimate.costMode === "hourly" ? "hourly" : "packages";
    var estPayload = {
      mode: costMode,
      planName: "Fixed Package",
      items: [],
      sub: 0,
      dp: 0,
      da: 0,
      tot: 0
    };

    if (Est) {
      if (costMode === "packages") {
        var bd = Est.getPackageBreakdown(
          estimate.selectedPackage,
          estimate.priceList,
          estimate
        );
        estPayload.planName = bd.plan
          ? bd.plan.name + " Package"
          : "No Package Selected";
        estPayload.items = (bd.items || []).map(function (it) {
          return {
            t: String(it.title || ""),
            sub: String(it.subtitle || ""),
            a: Math.round(Number(it.amount) || 0)
          };
        });
        estPayload.sub = Math.round(Number(bd.subtotal) || 0);
        estPayload.dp = Number(bd.discountPercent) || 0;
        estPayload.da = Math.round(Number(bd.discountAmount) || 0);
        estPayload.tot = Math.round(Number(bd.total) || 0);
      } else {
        var missingCount = ((state && state.missing) || []).length;
        var totals = Est.calculateEstimateTotals(estimate, missingCount);
        var rateObj = (Est.RATE_CARDS || []).find(function (rc) {
          return rc.id === (estimate.rateCard || "freelancer");
        });
        estPayload.planName =
          "Hourly / Itemized (" +
          (rateObj ? rateObj.label : "Custom") +
          " @ " +
          Est.formatCurrency(totals.hourlyRate, currency) +
          "/hr)";
        estPayload.items = (estimate.lineItems || [])
          .filter(function (it) {
            return it && it.included;
          })
          .map(function (it) {
            var hrs = Number(it.hours) || 0;
            return {
              t: String(it.label || ""),
              sub: hrs > 0 ? hrs + " hrs" : "Deliverable",
              a: Math.round(Number(it.amount) || 0)
            };
          });
        estPayload.sub = Math.round(Number(totals.baseSubtotal) || 0);
        estPayload.dp = Number(totals.discountPercent) || 0;
        estPayload.da = Math.round(Number(totals.discountAmount) || 0);
        estPayload.tot = Math.round(Number(totals.finalTotal) || 0);
      }
    }

    var targetRaw = String(estimate.clientTargetBudget || "").replace(
      /[^\d.]/g,
      ""
    );
    if (targetRaw) {
      var targetNum = Math.round(parseFloat(targetRaw));
      if (Number.isFinite(targetNum) && targetNum > 0) {
        estPayload.tb = targetNum;
      }
    }

    var questions = Array.isArray(state && state.questions)
      ? state.questions.map(function (q) {
          return String(q || "").trim();
        }).filter(Boolean)
      : [];

    var contactEmail = profile.contactEmail
      ? String(profile.contactEmail).trim()
      : extractEmailFromText(profile.contactInfo || "");
    var contactPhone = profile.contactPhone
      ? String(profile.contactPhone).trim()
      : extractPhoneFromText(profile.contactInfo || "");
    var contactCombined = profile.contactInfo
      ? String(profile.contactInfo).trim()
      : [contactEmail, contactPhone].filter(Boolean).join(" | ");

    return {
      v: 1,
      sn: String(profile.studioName || "BriefReady Studio"),
      em: contactEmail,
      ph: contactPhone,
      sc: contactCombined,
      sp: profile.paymentDetails ? String(profile.paymentDetails) : "",
      cur: currency,
      pt: String(projectTitle || "Client Project"),
      dl: deadlineInfo,
      ai: auditedScope,
      qs: questions,
      est: estPayload,
      ts: new Date().toISOString()
    };
  }

  function encodeReviewPayload(payload) {
    return encodeUtf8Base64Url(JSON.stringify(payload));
  }

  function resolveDynamicOriginBase(currentHref) {
    if (
      global.location &&
      global.location.origin &&
      global.location.origin !== "null"
    ) {
      return global.location.origin + (global.location.pathname || "/");
    }
    var raw = String(
      currentHref || (global.location && global.location.href) || ""
    );
    if (!raw) return "";
    try {
      var u = new URL(raw);
      if (u.origin && u.origin !== "null") {
        return u.origin + u.pathname;
      }
    } catch (err) {
      // Fallback for non-standard/file URLs
    }
    return raw.split("#")[0].split("?")[0];
  }

  function buildShareableReviewUrl(state, currentHref, deps) {
    var payload = buildReviewPayload(state, deps);
    var token = encodeReviewPayload(payload);
    var baseUrl = "";
    if (currentHref) {
      try {
        var u = new URL(String(currentHref));
        if (u.origin && u.origin !== "null") {
          baseUrl = u.origin + u.pathname;
        } else {
          baseUrl = String(currentHref).split("#")[0].split("?")[0];
        }
      } catch (err) {
        baseUrl = String(currentHref).split("#")[0].split("?")[0];
      }
    } else {
      baseUrl = resolveDynamicOriginBase("");
    }
    return {
      url: baseUrl + "#review=" + token,
      token: token,
      payload: payload
    };
  }

  function normalizeDecodedPayload(raw) {
    if (!raw || typeof raw !== "object") return null;
    if (typeof raw.pt !== "string" && !Array.isArray(raw.ai) && !raw.est) {
      return null;
    }

    var cur = raw.cur === "$" ? "$" : "₹";
    var dlSrc = raw.dl && typeof raw.dl === "object" ? raw.dl : {};
    var estSrc = raw.est && typeof raw.est === "object" ? raw.est : {};

    var scope = Array.isArray(raw.ai)
      ? raw.ai
          .filter(function (item) {
            return item && typeof item === "object";
          })
          .map(function (item) {
            var st =
              item.s === "confirmed" || item.s === "unclear"
                ? item.s
                : "missing";
            return {
              label: String(item.l || "Scope Item"),
              status: st,
              value: String(item.v || "To be confirmed"),
              quote: item.q ? String(item.q) : ""
            };
          })
      : [];

    var questions = Array.isArray(raw.qs)
      ? raw.qs.map(function (q) {
          return String(q || "").trim();
        }).filter(Boolean)
      : [];

    var estItems = Array.isArray(estSrc.items)
      ? estSrc.items
          .filter(function (it) {
            return it && typeof it === "object";
          })
          .map(function (it) {
            return {
              title: String(it.t || "Deliverable"),
              subtitle: String(it.sub || ""),
              amount: Math.max(0, Math.round(Number(it.a) || 0))
            };
          })
      : [];

    var subtotal = Math.max(0, Math.round(Number(estSrc.sub) || 0));
    var discountPercent = Math.max(
      0,
      Math.min(100, Number(estSrc.dp) || 0)
    );
    var discountAmount = Math.max(
      0,
      Math.round(
        Number(estSrc.da) || subtotal * (discountPercent / 100) || 0
      )
    );
    var finalTotal = Math.max(
      0,
      Math.round(
        Number(estSrc.tot) || Math.max(0, subtotal - discountAmount)
      )
    );

    var legacySc = typeof raw.sc === "string" ? raw.sc.trim() : "";
    var contactEmail =
      typeof raw.em === "string" && raw.em.trim()
        ? raw.em.trim()
        : extractEmailFromText(legacySc);
    var contactPhone =
      typeof raw.ph === "string" && raw.ph.trim()
        ? raw.ph.trim()
        : extractPhoneFromText(legacySc);
    var combinedContact =
      legacySc || [contactEmail, contactPhone].filter(Boolean).join(" | ");

    return {
      version: Number(raw.v) || 1,
      studioName:
        typeof raw.sn === "string" && raw.sn.trim()
          ? raw.sn.trim()
          : "BriefReady Studio",
      contactEmail: contactEmail,
      contactPhone: contactPhone,
      studioContact: combinedContact,
      studioPayment: typeof raw.sp === "string" ? raw.sp.trim() : "",
      currency: cur,
      projectTitle:
        typeof raw.pt === "string" && raw.pt.trim()
          ? raw.pt.trim()
          : "Client Project",
      deadline: {
        text: String(dlSrc.txt || "To be confirmed"),
        iso: typeof dlSrc.iso === "string" ? dlSrc.iso : null,
        urgent: Boolean(dlSrc.urgent),
        badge: String(dlSrc.badge || "TO BE CONFIRMED"),
        days: typeof dlSrc.days === "number" ? dlSrc.days : null
      },
      auditedScope: scope,
      questions: questions,
      estimate: {
        mode: estSrc.mode === "hourly" ? "hourly" : "packages",
        planName: String(estSrc.planName || "Project Estimate"),
        items: estItems,
        subtotal: subtotal,
        discountPercent: discountPercent,
        discountAmount: discountAmount,
        total: finalTotal,
        targetBudget:
          typeof estSrc.tb === "number" && estSrc.tb > 0
            ? Math.round(estSrc.tb)
            : null
      },
      createdAtIso: typeof raw.ts === "string" ? raw.ts : null
    };
  }

  function parseReviewHash(hashStr) {
    var rawHash = String(hashStr || "");
    if (!rawHash) return { active: false, valid: false, token: "", payload: null };

    var match = rawHash.match(/^#?review=(.+)$/);
    if (!match) {
      return { active: false, valid: false, token: "", payload: null };
    }

    var token = match[1].trim();
    try {
      var jsonStr = decodeUtf8Base64Url(token);
      var parsed = JSON.parse(jsonStr);
      var normalized = normalizeDecodedPayload(parsed);
      if (!normalized) {
        return { active: true, valid: false, token: token, payload: null };
      }
      return {
        active: true,
        valid: true,
        token: token,
        payload: normalized
      };
    } catch (err) {
      return { active: true, valid: false, token: token, payload: null };
    }
  }

  function computeScopeSignature(payload) {
    if (!payload || typeof payload !== "object") return "";
    var pt = String(payload.projectTitle || payload.pt || "").trim();
    var dl = payload.deadline || payload.dl || {};
    var dlTxt = String(dl.text || dl.txt || "").trim();
    var est = payload.estimate || payload.est || {};
    var tot = Math.round(Number(est.total != null ? est.total : est.tot) || 0);
    var scopeArr = Array.isArray(payload.auditedScope)
      ? payload.auditedScope
      : Array.isArray(payload.ai)
        ? payload.ai
        : [];
    var scopeSummary = scopeArr
      .map(function (it) {
        return String(it.label || it.l || "") + ":" + String(it.value || it.v || "");
      })
      .join("|");
    var raw = pt + "::" + dlTxt + "::" + tot + "::" + scopeSummary;
    var hash = 2166136261;
    for (var i = 0; i < raw.length; i += 1) {
      hash ^= raw.charCodeAt(i);
      hash = (hash * 16777619) >>> 0;
    }
    return "sig_" + hash.toString(36) + "_" + raw.length;
  }

  function generateApprovalRefId() {
    var num = 1000 + Math.floor(Math.random() * 9000);
    return "APR-" + num;
  }

  function getSavedApproval(token) {
    if (!token) return null;
    try {
      var raw = global.localStorage.getItem(shortTokenKey(token));
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (parsed && parsed.approvedAtIso) {
        if (!parsed.refId) {
          parsed.refId = generateApprovalRefId();
        }
        return parsed;
      }
      return null;
    } catch (err) {
      return null;
    }
  }

  function loadWorkspaceApprovalsMap() {
    try {
      var raw = global.localStorage.getItem(WORKSPACE_APPROVALS_KEY);
      if (!raw) return {};
      var parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (err) {
      return {};
    }
  }

  function saveApproval(token, payload) {
    var existing = token ? getSavedApproval(token) : null;
    if (existing && existing.approvedAtIso) {
      return existing;
    }
    var sig = payload ? computeScopeSignature(payload) : "";
    var record = {
      refId: generateApprovalRefId(),
      approvedAtIso: new Date().toISOString(),
      projectTitle: payload && (payload.projectTitle || payload.pt)
        ? String(payload.projectTitle || payload.pt)
        : "",
      studioName: payload && (payload.studioName || payload.sn)
        ? String(payload.studioName || payload.sn)
        : "",
      scopeSig: sig
    };
    if (token) {
      try {
        global.localStorage.setItem(
          shortTokenKey(token),
          JSON.stringify(record)
        );
      } catch (err) {
        // Ignore storage quota errors in read-only mode
      }
    }
    if (sig) {
      try {
        var map = loadWorkspaceApprovalsMap();
        map[sig] = record;
        global.localStorage.setItem(
          WORKSPACE_APPROVALS_KEY,
          JSON.stringify(map)
        );
      } catch (err) {
        // Ignore storage quota errors
      }
    }
    return record;
  }

  function getWorkspaceApproval(state, deps) {
    if (!state || !state.analyzed) return null;
    try {
      var payload = buildReviewPayload(state, deps);
      var sig = computeScopeSignature(payload);
      if (!sig) return null;
      var map = loadWorkspaceApprovalsMap();
      var rec = map[sig];
      return rec && rec.approvedAtIso ? rec : null;
    } catch (err) {
      return null;
    }
  }

  function formatApprovalTimestamp(isoStr) {
    try {
      var dt = isoStr ? new Date(isoStr) : new Date();
      if (isNaN(dt.getTime())) dt = new Date();
      return dt.toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit"
      });
    } catch (err) {
      return "";
    }
  }

  function formatMoneySimple(amount, currency) {
    var cur = currency === "$" ? "$" : "₹";
    var num = Math.round(Number(amount) || 0);
    if (global.BriefEstimator && typeof global.BriefEstimator.formatCurrency === "function") {
      return global.BriefEstimator.formatCurrency(num, cur);
    }
    return cur + num.toLocaleString(cur === "$" ? "en-US" : "en-IN");
  }

  function buildApprovalReceipt(payload, approvalRecord, formatCurrencyFn) {
    var data = payload || {};
    var rec = approvalRecord || {};
    var cur = data.currency === "$" ? "$" : "₹";
    var fmt =
      typeof formatCurrencyFn === "function"
        ? function (v) {
            return formatCurrencyFn(v, cur);
          }
        : function (v) {
            return formatMoneySimple(v, cur);
          };
    var est = data.estimate || {};
    var dl = data.deadline || {};
    var scopeArr = Array.isArray(data.auditedScope) ? data.auditedScope : [];
    var confirmedLines = scopeArr
      .filter(function (s) {
        return s.status === "confirmed";
      })
      .slice(0, 6)
      .map(function (s) {
        return "- " + s.label + ": " + s.value;
      });

    var lines = [
      "SCOPE & QUOTE APPROVED",
      "Approval Ref: " + (rec.refId || "APR-0000"),
      "Project: " + (data.projectTitle || "Client Project"),
      "Studio: " + (data.studioName || "BriefReady Studio"),
      "Final Total: " + fmt(est.total || 0) + (est.discountPercent > 0 ? " (includes " + est.discountPercent + "% discount)" : ""),
      "Deadline: " + (dl.text || "To be confirmed"),
      "Approved At: " + (formatApprovalTimestamp(rec.approvedAtIso) || new Date().toISOString())
    ];
    if (confirmedLines.length > 0) {
      lines.push("");
      lines.push("Confirmed Scope:");
      lines = lines.concat(confirmedLines);
    }
    return lines.join("\n");
  }

  function buildWhatsAppNotifyUrl(contactPhone, receipt) {
    var cleanPhone = String(contactPhone || "").replace(/\D/g, "");
    var textParam = encodeURIComponent(String(receipt || ""));
    if (cleanPhone) {
      return "https://wa.me/" + cleanPhone + "?text=" + textParam;
    }
    return "https://wa.me/?text=" + textParam;
  }

  function buildEmailNotifyUrl(contactEmail, projectTitle, receipt) {
    var email = String(contactEmail || "").trim();
    var subject = "Scope Approved: " + String(projectTitle || "Client Project");
    return (
      "https://mail.google.com/mail/u/0/?view=cm&fs=1&to=" +
      encodeURIComponent(email) +
      "&su=" +
      encodeURIComponent(subject) +
      "&body=" +
      encodeURIComponent(String(receipt || ""))
    );
  }

  function buildMailtoNotifyUrl(contactEmail, projectTitle, receipt) {
    var email = String(contactEmail || "").trim();
    var subject = "Scope Approved: " + String(projectTitle || "Client Project");
    return (
      "mailto:" +
      email +
      "?subject=" +
      encodeURIComponent(subject) +
      "&body=" +
      encodeURIComponent(String(receipt || ""))
    );
  }

  global.BriefReviewLink = {
    encodeUtf8Base64Url: encodeUtf8Base64Url,
    decodeUtf8Base64Url: decodeUtf8Base64Url,
    buildReviewPayload: buildReviewPayload,
    encodeReviewPayload: encodeReviewPayload,
    buildShareableReviewUrl: buildShareableReviewUrl,
    parseReviewHash: parseReviewHash,
    computeScopeSignature: computeScopeSignature,
    generateApprovalRefId: generateApprovalRefId,
    getSavedApproval: getSavedApproval,
    saveApproval: saveApproval,
    getWorkspaceApproval: getWorkspaceApproval,
    formatApprovalTimestamp: formatApprovalTimestamp,
    buildApprovalReceipt: buildApprovalReceipt,
    buildWhatsAppNotifyUrl: buildWhatsAppNotifyUrl,
    buildEmailNotifyUrl: buildEmailNotifyUrl,
    buildMailtoNotifyUrl: buildMailtoNotifyUrl
  };
})(window);
