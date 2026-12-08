"use client";
import { useEffect, useState } from "react";
import Navbar, { type Tab } from "@/components/Navbar";
import PageHeader from "@/components/PageHeader";
import PasteBox from "@/components/PasteBox";
import OriginalPanel from "@/components/OriginalPanel";
import BriefPanel from "@/components/BriefPanel";
import UrgencyBanner from "@/components/UrgencyBanner";
import CostEstimator from "@/components/CostEstimator";
import WorkCalendar from "@/components/WorkCalendar";
import { ReviewResult } from "@/lib/types";
import { mockReview } from "@/lib/mock";
import { detectUrgency, detectDeadline } from "@/lib/urgency";

const KEY = "briefready:last";

export default function Home() {
  const [tab, setTab] = useState<Tab>("review");
  const [text, setText] = useState("");
  const [submitted, setSubmitted] = useState("");
  const [result, setResult] = useState<ReviewResult | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const d = JSON.parse(raw);
        setText(d.text ?? "");
        setSubmitted(d.submitted ?? "");
        setResult(d.result ?? null);
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (!result) return;
    try {
      localStorage.setItem(KEY, JSON.stringify({ text, submitted, result }));
    } catch {}
  }, [text, submitted, result]);

  async function review() {
    setLoading(true);
    // LATER: replace mockReview with fetch("/api/review", ...)
    const r = await mockReview(text);
    setSubmitted(text);
    setResult(r);
    setLoading(false);
  }

  function newBrief() {
    try {
      localStorage.removeItem(KEY);
    } catch {}
    setText("");
    setSubmitted("");
    setResult(null);
    setTab("review");
  }

  const empty = (
    <div className="rounded-xl border border-dashed border-stone-300 bg-white p-8 text-center">
      <p className="text-sm text-stone-600">Review a client request first. Its confirmed deliverables will show up here.</p>
      <button
        onClick={() => setTab("review")}
        className="mt-4 rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800"
      >
        Go to Brief Review
      </button>
    </div>
  );

  return (
    <>
      <Navbar tab={tab} onTab={setTab} onNew={newBrief} />
      <main className="mx-auto max-w-6xl p-6">
        <section className={tab === "review" ? "space-y-5" : "hidden"}>
          <PageHeader
            title="Brief Review"
            subtitle="Paste a client request and see what is confirmed, unclear and missing."
          />
          <PasteBox value={text} onChange={setText} onSubmit={review} loading={loading} />
          {result && (
            <>
              <UrgencyBanner matches={detectUrgency(submitted)} deadline={detectDeadline(submitted)} />
              <div className="grid items-start gap-6 md:grid-cols-2">
                <OriginalPanel text={submitted} items={result.items} />
                <BriefPanel result={result} onChange={setResult} />
              </div>
            </>
          )}
        </section>

        <section className={tab === "cost" ? "" : "hidden"}>
          <PageHeader
            title="Cost Estimate"
            subtitle="Price the confirmed deliverables with a rate card, then try a bargain offer."
          />
          {result ? <CostEstimator key={submitted} items={result.items} /> : empty}
        </section>

        <section className={tab === "calendar" ? "" : "hidden"}>
          <WorkCalendar items={result?.items ?? []} />
        </section>
      </main>
    </>
  );
}