export type Status = "confirmed" | "unclear" | "missing";

export interface BriefItem {
  dimension: string;
  status: Status;
  quote: string | null;
  action: string;
}

export interface Question {
  text: string;
  priority: number;
}

export interface ReviewResult {
  items: BriefItem[];
  questions: Question[];
}