(function (global) {
  "use strict";

  var MONTH_MAP = {
    jan: 0,
    january: 0,
    feb: 1,
    february: 1,
    mar: 2,
    march: 2,
    apr: 3,
    april: 3,
    may: 4,
    jun: 5,
    june: 5,
    jul: 6,
    july: 6,
    aug: 7,
    august: 7,
    sep: 8,
    sept: 8,
    september: 8,
    oct: 9,
    october: 9,
    nov: 10,
    november: 10,
    dec: 11,
    december: 11
  };

  var WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  var AUTO_DEADLINE_EVENT_ID = "auto_client_deadline";

  function toIsoDate(year, monthIndex, day) {
    var y = String(year).padStart(4, "0");
    var m = String(monthIndex + 1).padStart(2, "0");
    var d = String(day).padStart(2, "0");
    return y + "-" + m + "-" + d;
  }

  function getTodayIso() {
    var now = new Date();
    return toIsoDate(now.getFullYear(), now.getMonth(), now.getDate());
  }

  function isValidCalendarDate(year, monthIndex, day) {
    if (monthIndex < 0 || monthIndex > 11 || day < 1 || day > 31) return false;
    var test = new Date(year, monthIndex, day);
    return (
      test.getFullYear() === year &&
      test.getMonth() === monthIndex &&
      test.getDate() === day
    );
  }

  var MONTH_PATTERN =
    "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";

  /**
   * Infers the calendar year for a month/day mention without an explicit year.
   * - Earlier months than today's month roll forward to next year (e.g. `15th jan` in Dec 2026 -> 2027).
   * - Dates earlier in the *current* month stay in the current year so e.g. `1st dec` on Dec 8 is flagged overdue.
   * - Handles Feb 29 by advancing to the next leap year when rolling forward.
   */
  function resolveInferredYear(monthIndex, day, baseDate) {
    var ref = baseDate || new Date();
    var currentYear = ref.getFullYear();
    var currentMonth = ref.getMonth();

    if (monthIndex < currentMonth) {
      var nextYear = currentYear + 1;
      if (monthIndex === 1 && day === 29 && !isValidCalendarDate(nextYear, 1, 29)) {
        for (var y = nextYear + 1; y <= nextYear + 8; y += 1) {
          if (isValidCalendarDate(y, 1, 29)) return y;
        }
      }
      return nextYear;
    }

    return currentYear;
  }

  /**
   * Extracts explicit calendar dates including abbreviated months, zero-space formats
   * (`12dec`, `12thdec`, `dec12`, `dec12th`, `9dec`), hyphen/slash dates (`15-dec`, `15/12`,
   * `15/12/2026`, `2026-12-15`), and standard prose dates (`Dec 20`, `20 Dec`, `January 5`).
   * Month/day dates without an explicit year automatically roll forward when the month is
   * earlier in the calendar year than today's month.
   */
  function extractExplicitDateMatches(text) {
    if (!text) return [];
    var results = [];
    var seen = {};
    var occupiedRanges = [];
    var now = new Date();

    function overlaps(start, end) {
      for (var i = 0; i < occupiedRanges.length; i += 1) {
        var r = occupiedRanges[i];
        if (start < r.end && end > r.start) return true;
      }
      return false;
    }

    function pushUnique(isoDate, rawPhrase, start, end, hasExplicitYear) {
      var trimmed = rawPhrase.trim();
      var key = isoDate + "|" + trimmed.toLowerCase();
      if (!seen[key]) {
        seen[key] = true;
        results.push({
          isoDate: isoDate,
          rawPhrase: trimmed,
          isRelative: false,
          hasExplicitYear: Boolean(hasExplicitYear),
          index: start
        });
      }
      if (typeof start === "number" && typeof end === "number") {
        occupiedRanges.push({ start: start, end: end });
      }
    }

    var m;

    // 1. ISO format: YYYY-MM-DD (or YYYY/MM/DD)
    var isoRegex = /\b(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})\b/g;
    while ((m = isoRegex.exec(text)) !== null) {
      var y1 = Number(m[1]);
      var mo1 = Number(m[2]) - 1;
      var d1 = Number(m[3]);
      if (isValidCalendarDate(y1, mo1, d1)) {
        pushUnique(toIsoDate(y1, mo1, d1), m[0], m.index, m.index + m[0].length, true);
      }
    }

    // 2. Full numeric slash/hyphen format with 4-digit year: DD/MM/YYYY or MM/DD/YYYY or DD-MM-YYYY
    var fullNumRegex = /\b(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})\b/g;
    while ((m = fullNumRegex.exec(text)) !== null) {
      if (overlaps(m.index, m.index + m[0].length)) continue;
      var a = Number(m[1]);
      var b = Number(m[2]);
      var y2 = Number(m[3]);
      // Disambiguate cleanly: if first > 12 it must be DD/MM; if second > 12 it must be MM/DD; otherwise prefer DD/MM
      if (a > 12 && b >= 1 && b <= 12 && isValidCalendarDate(y2, b - 1, a)) {
        pushUnique(toIsoDate(y2, b - 1, a), m[0], m.index, m.index + m[0].length, true);
      } else if (b > 12 && a >= 1 && a <= 12 && isValidCalendarDate(y2, a - 1, b)) {
        pushUnique(toIsoDate(y2, a - 1, b), m[0], m.index, m.index + m[0].length, true);
      } else if (b >= 1 && b <= 12 && isValidCalendarDate(y2, b - 1, a)) {
        pushUnique(toIsoDate(y2, b - 1, a), m[0], m.index, m.index + m[0].length, true);
      } else if (a >= 1 && a <= 12 && isValidCalendarDate(y2, a - 1, b)) {
        pushUnique(toIsoDate(y2, a - 1, b), m[0], m.index, m.index + m[0].length, true);
      }
    }

    // 3. Day + Month (with zero spaces, spaces, hyphens, or slashes) + optional Year:
    //    e.g. `12dec`, `12thdec`, `9dec`, `15-dec`, `15/dec`, `20 Dec`, `5 January 2027`, `12dec2026`
    var dmyRegex = new RegExp(
      "\\b(\\d{1,2})(?:st|nd|rd|th)?[\\s\\-\\/]*(" +
        MONTH_PATTERN +
        ")(?:(?:[\\s\\-\\/,]+)?(\\d{4}))?\\b",
      "gi"
    );
    while ((m = dmyRegex.exec(text)) !== null) {
      if (overlaps(m.index, m.index + m[0].length)) continue;
      var d3 = Number(m[1]);
      var mo3 = MONTH_MAP[m[2].toLowerCase()];
      var hasExplicitY3 = Boolean(m[3]);
      var y3 = hasExplicitY3
        ? Number(m[3])
        : resolveInferredYear(mo3, d3, now);
      if (mo3 !== undefined && isValidCalendarDate(y3, mo3, d3)) {
        pushUnique(toIsoDate(y3, mo3, d3), m[0], m.index, m.index + m[0].length, hasExplicitY3);
      }
    }

    // 4. Month + Day (with zero spaces, spaces, hyphens, or slashes) + optional Year:
    //    e.g. `dec12`, `dec12th`, `dec-12`, `dec/12`, `Dec 20`, `January 5`, `Jan 5, 2027`
    var mdyRegex = new RegExp(
      "\\b(" +
        MONTH_PATTERN +
        ")[\\s\\-\\/]*(\\d{1,2})(?:st|nd|rd|th)?(?:(?:,?\\s*|[\\-\\/])(\\d{4}))?\\b",
      "gi"
    );
    while ((m = mdyRegex.exec(text)) !== null) {
      if (overlaps(m.index, m.index + m[0].length)) continue;
      var mo4 = MONTH_MAP[m[1].toLowerCase()];
      var d4 = Number(m[2]);
      var hasExplicitY4 = Boolean(m[3]);
      var y4 = hasExplicitY4
        ? Number(m[3])
        : resolveInferredYear(mo4, d4, now);
      if (mo4 !== undefined && isValidCalendarDate(y4, mo4, d4)) {
        pushUnique(toIsoDate(y4, mo4, d4), m[0], m.index, m.index + m[0].length, hasExplicitY4);
      }
    }

    // 5. Short numeric slash format without year: e.g. `15/12`, `12/20`, `15/01` (avoiding portions of full dates)
    var shortSlashRegex = /\b(\d{1,2})\/(\d{1,2})\b/g;
    while ((m = shortSlashRegex.exec(text)) !== null) {
      var sStart = m.index;
      var sEnd = m.index + m[0].length;
      if (overlaps(sStart, sEnd)) continue;
      var prevCh = sStart > 0 ? text.charAt(sStart - 1) : "";
      var nextCh = sEnd < text.length ? text.charAt(sEnd) : "";
      if (prevCh === "/" || nextCh === "/") continue;

      var sa = Number(m[1]);
      var sb = Number(m[2]);
      var sMo = -1;
      var sDay = -1;
      if (sa > 12 && sb >= 1 && sb <= 12) {
        sMo = sb - 1;
        sDay = sa;
      } else if (sb > 12 && sa >= 1 && sa <= 12) {
        sMo = sa - 1;
        sDay = sb;
      } else if (sb >= 1 && sb <= 12) {
        sMo = sb - 1;
        sDay = sa;
      }
      if (sMo >= 0) {
        var sYear = resolveInferredYear(sMo, sDay, now);
        if (isValidCalendarDate(sYear, sMo, sDay)) {
          pushUnique(toIsoDate(sYear, sMo, sDay), m[0], sStart, sEnd, false);
        }
      }
    }

    // Preserve natural reading order in the client's message
    results.sort(function (x, y) {
      return x.index - y.index;
    });

    return results.map(function (r) {
      return {
        isoDate: r.isoDate,
        rawPhrase: r.rawPhrase,
        isRelative: r.isRelative,
        hasExplicitYear: r.hasExplicitYear
      };
    });
  }

  var WEEKDAY_NAMES = [
    "sunday",
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday"
  ];

  function getWeekdayOffsetDate(mode, targetDow, baseDate) {
    var ref = baseDate || new Date();
    var d = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate());
    var currentDow = d.getDay();
    var daysUntil = (targetDow - currentDow + 7) % 7;

    if (mode === "this") {
      d.setDate(d.getDate() + daysUntil);
      return d;
    }

    var offset = daysUntil === 0 ? 7 : daysUntil + 7;
    d.setDate(d.getDate() + offset);
    return d;
  }

  /**
   * Extracts explicit dates first, then relative day/week terms & multilingual abbreviations
   * (`today`, `eod`, `tonight`, `tomorrow`, `tmrw`, `kal tak`, `parso`, `in 3 days`, `within a week`,
   * `this Friday`, `next Friday`, etc.). Returns null if no date or relative deadline exists.
   */
  function extractDeadlineFromText(text, baseDate) {
    if (!text || /^to be confirmed$/i.test(text.trim())) return null;

    var explicit = extractExplicitDateMatches(text);
    if (explicit.length > 0) {
      return explicit[0];
    }

    var now = baseDate instanceof Date ? new Date(baseDate.getTime()) : new Date();

    function makeRelative(offsetDays, rawPhrase) {
      var target = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() + offsetDays
      );
      return {
        isoDate: toIsoDate(
          target.getFullYear(),
          target.getMonth(),
          target.getDate()
        ),
        rawPhrase: String(rawPhrase || "").trim(),
        isRelative: true
      };
    }

    var todayMatch = text.match(/\b(?:today|eod|end\s+of\s+day|tonight|aaj(?:\s+tak)?)\b/i);
    if (todayMatch) {
      return makeRelative(0, todayMatch[0]);
    }

    var tomorrowMatch = text.match(
      /\b(?:tomorrow|tmrw|tmr|kal\s+tak|kal\s+(?:ko|subah|shaam|morning|evening|night))\b|\b(?:by|before|till|until)\s+kal\b|\bkal\b/i
    );
    if (tomorrowMatch) {
      return makeRelative(1, tomorrowMatch[0]);
    }

    var dayAfterMatch = text.match(
      /\b(?:day\s+after\s+tomorrow|parso(?:\s+tak)?|parson(?:\s+tak)?)\b/i
    );
    if (dayAfterMatch) {
      return makeRelative(2, dayAfterMatch[0]);
    }

    var inDaysMatch =
      text.match(/\b(?:in|within|next|under)\s+(\d{1,2})\s+days?\b/i) ||
      text.match(/\b(\d{1,2})\s+days?\s*(?:left|remaining|from\s+now|deadline|tak|mein|me)\b/i) ||
      text.match(/\b(\d{1,2})\s+din(?:\s+(?:mein|me|tak))?\b/i);
    if (inDaysMatch) {
      var nDays = parseInt(inDaysMatch[1], 10);
      if (Number.isFinite(nDays) && nDays >= 0 && nDays <= 90) {
        return makeRelative(nDays, inDaysMatch[0]);
      }
    }

    var thisWeekendMatch = text.match(/\bthis\s+weekend\b/i);
    if (thisWeekendMatch) {
      var dowSat = (6 - now.getDay() + 7) % 7;
      return makeRelative(dowSat, thisWeekendMatch[0]);
    }

    var weekMatch = text.match(
      /\b(?:within|in|next|under)\s+(?:(a|one)|(\d{1,2}))\s+weeks?\b|\b(?:ek|1)\s+hafte(?:\s+(?:mein|me|tak))?\b/i
    );
    if (weekMatch) {
      var wCount = weekMatch[2] ? parseInt(weekMatch[2], 10) : 1;
      if (Number.isFinite(wCount) && wCount >= 1 && wCount <= 12) {
        return makeRelative(wCount * 7, weekMatch[0]);
      }
    }

    var weekdayMatch = text.match(
      /\b(this|next)\s+(sun(?:day)?|mon(?:day)?|tue(?:sday)?|wed(?:nesday)?|thu(?:rsday)?|fri(?:day)?|sat(?:urday)?)\b/i
    );
    if (weekdayMatch) {
      var mode = weekdayMatch[1].toLowerCase();
      var dayPrefix = weekdayMatch[2].toLowerCase().slice(0, 3);
      var targetDow = -1;
      for (var wi = 0; wi < WEEKDAY_NAMES.length; wi += 1) {
        if (WEEKDAY_NAMES[wi].slice(0, 3) === dayPrefix) {
          targetDow = wi;
          break;
        }
      }
      if (targetDow !== -1) {
        var wd = getWeekdayOffsetDate(mode, targetDow, now);
        return {
          isoDate: toIsoDate(wd.getFullYear(), wd.getMonth(), wd.getDate()),
          rawPhrase: weekdayMatch[0].trim(),
          isRelative: true
        };
      }
    }

    return null;
  }

  function getDaysRemaining(isoDate, referenceDate) {
    if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return null;
    var parts = isoDate.split("-").map(Number);
    var target = new Date(parts[0], parts[1] - 1, parts[2]);
    var refRaw = referenceDate instanceof Date ? referenceDate : new Date();
    var ref = new Date(refRaw.getFullYear(), refRaw.getMonth(), refRaw.getDate());
    return Math.round((target.getTime() - ref.getTime()) / 86400000);
  }

  function parseConfirmedDeadline(deadlineText) {
    var info = extractDeadlineFromText(deadlineText);
    return info ? info.isoDate : null;
  }

  /**
   * Inserts or updates the single auto-detected `type: "deadline"` event in `calendarEvents`
   * without creating duplicate pins on re-analysis.
   */
  function upsertAutoDeadlineEvent(events, detected) {
    var withoutAutoDeadline = (events || []).filter(function (ev) {
      return ev.type !== "deadline" && ev.id !== AUTO_DEADLINE_EVENT_ID;
    });

    if (!detected) {
      return withoutAutoDeadline;
    }

    var deadlineEvent = {
      id: AUTO_DEADLINE_EVENT_ID,
      type: "deadline",
      deliverableId: null,
      title: "Client Deadline",
      date: detected.isoDate,
      done: false,
      rawPhrase: detected.rawPhrase
    };

    return [deadlineEvent].concat(withoutAutoDeadline);
  }

  function formatReadableDate(isoDate) {
    if (!isoDate) return "";
    var parts = isoDate.split("-").map(Number);
    var y = parts[0];
    var m = parts[1];
    var d = parts[2];
    if (!y || !m || !d) return isoDate;
    var date = new Date(y, m - 1, d);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric"
    });
  }

  function formatMonthTitle(monthKey) {
    var parts = (monthKey || "").split("-").map(Number);
    var y = parts[0] || new Date().getFullYear();
    var m = parts[1] || 1;
    var date = new Date(y, m - 1, 1);
    return date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  }

  function shiftMonthKey(monthKey, delta) {
    var parts = (monthKey || "").split("-").map(Number);
    var y = parts[0] || new Date().getFullYear();
    var m = parts[1] || 1;
    var date = new Date(y, m - 1 + delta, 1);
    var nextY = date.getFullYear();
    var nextM = String(date.getMonth() + 1).padStart(2, "0");
    return nextY + "-" + nextM;
  }

  function buildMonthGrid(monthKey, deadlineIso) {
    var parts = (monthKey || "").split("-").map(Number);
    var year = parts[0] || new Date().getFullYear();
    var monthIndex = (parts[1] || 1) - 1;

    var firstDayOfMonth = new Date(year, monthIndex, 1);
    var startWeekday = firstDayOfMonth.getDay();
    var daysInMonth = new Date(year, monthIndex + 1, 0).getDate();

    var totalCells = Math.ceil((startWeekday + daysInMonth) / 7) * 7;
    var todayIso = getTodayIso();
    var cells = [];

    for (var i = 0; i < totalCells; i += 1) {
      var date = new Date(year, monthIndex, 1 - startWeekday + i);
      var isoDate = toIsoDate(
        date.getFullYear(),
        date.getMonth(),
        date.getDate()
      );
      cells.push({
        isoDate: isoDate,
        dayNumber: date.getDate(),
        inCurrentMonth: date.getMonth() === monthIndex,
        isToday: isoDate === todayIso,
        isDeadline: Boolean(deadlineIso) && isoDate === deadlineIso
      });
    }

    return cells;
  }

  function isDeadlineConflict(eventDate, deadlineIso) {
    if (!deadlineIso) return false;
    return eventDate > deadlineIso;
  }

  function isDatePassed(isoDate) {
    if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return false;
    var parts = isoDate.split("-").map(Number);
    var target = new Date(parts[0], parts[1] - 1, parts[2]);
    var now = new Date();
    var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return target.getTime() < today.getTime();
  }

  function getUnscheduledDeliverables(deliverables, events) {
    var scheduledIds = {};
    (events || []).forEach(function (ev) {
      if (ev.type !== "deadline" && ev.deliverableId) {
        scheduledIds[ev.deliverableId] = true;
      }
    });
    return (deliverables || []).filter(function (d) {
      return !scheduledIds[d.id];
    });
  }

  global.BriefCalendar = {
    WEEKDAY_LABELS: WEEKDAY_LABELS,
    AUTO_DEADLINE_EVENT_ID: AUTO_DEADLINE_EVENT_ID,
    toIsoDate: toIsoDate,
    getTodayIso: getTodayIso,
    extractExplicitDateMatches: extractExplicitDateMatches,
    extractDeadlineFromText: extractDeadlineFromText,
    getDaysRemaining: getDaysRemaining,
    parseConfirmedDeadline: parseConfirmedDeadline,
    upsertAutoDeadlineEvent: upsertAutoDeadlineEvent,
    formatReadableDate: formatReadableDate,
    formatMonthTitle: formatMonthTitle,
    shiftMonthKey: shiftMonthKey,
    buildMonthGrid: buildMonthGrid,
    isDeadlineConflict: isDeadlineConflict,
    isDatePassed: isDatePassed,
    getUnscheduledDeliverables: getUnscheduledDeliverables
  };
})(window);
