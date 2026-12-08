const URGENT_WORDS = ["asap", "urgent", "immediately", "right away", "today", "tonight", "tomorrow", "this week", "end of day"];

// A deadline this many days away (or fewer) counts as urgent
export const URGENT_DAYS = 7;

export function detectUrgency(text: string): string[] {
  const t = text.toLowerCase();
  return URGENT_WORDS.filter((w) => new RegExp(`\\b${w}\\b`).test(t));
}

export interface DeadlineInfo {
  phrase: string;   // exact words from the client
  daysLeft: number; // negative = already passed
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const MONTH_RE = "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";
const DAY_MONTH = new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?${MONTH_RE}\\b`, "i");
const MONTH_DAY = new RegExp(`\\b${MONTH_RE}\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b`, "i");
const RELATIVE = /\b(?:within|withing|in)\s+(\d+)\s+(hour|day|week|month)s?\b/i;

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

function daysUntil(monthName: string, day: number, today: Date): number {
  const month = MONTHS.indexOf(monthName.slice(0, 3).toLowerCase());
  let date = new Date(today.getFullYear(), month, day);
  let diff = Math.round((date.getTime() - today.getTime()) / 86400000);
  // A date long past is assumed to mean next year; a recent one counts as overdue
  if (diff < -30) {
    date = new Date(today.getFullYear() + 1, month, day);
    diff = Math.round((date.getTime() - today.getTime()) / 86400000);
  }
  return diff;
}

export function detectDeadline(text: string, now: Date = new Date()): DeadlineInfo | null {
  const today = startOfDay(now);
  let m: RegExpMatchArray | null;

  if ((m = text.match(DAY_MONTH))) return { phrase: m[0], daysLeft: daysUntil(m[2], Number(m[1]), today) };
  if ((m = text.match(MONTH_DAY))) return { phrase: m[0], daysLeft: daysUntil(m[1], Number(m[2]), today) };

  if ((m = text.match(RELATIVE))) {
    const n = Number(m[1]);
    const unit = m[2].toLowerCase();
    const days = unit === "hour" ? 0 : unit === "day" ? n : unit === "week" ? n * 7 : n * 30;
    return { phrase: m[0], daysLeft: days };
  }

  if ((m = text.match(/\b(today|tonight)\b/i))) return { phrase: m[0], daysLeft: 0 };
  if ((m = text.match(/\btomorrow\b/i))) return { phrase: m[0], daysLeft: 1 };

  return null;
}