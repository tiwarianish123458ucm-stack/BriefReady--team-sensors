"use client";
import { useState } from "react";
import { BriefItem } from "@/lib/types";

const CURRENCY = "₹"; // change to "$" if you want
const RATE_CARDS: Record<string, number> = { Student: 500, Freelancer: 1000, Agency: 2000 };
const DEFAULT_HOURS: Record<string, number> = {
  "Core deliverable": 20,
  "Page count and features": 10,
  "Content and assets": 4,
};
const NOT_WORK = ["Deadline", "Budget"];

export default function CostEstimator({ items }: { items: BriefItem[] }) {
  const [rate, setRate] = useState(1000);
  const [hours, setHours] = useState<Record<string, number>>({});
  const [off, setOff] = useState<Record<string, boolean>>({});
  const [bargain, setBargain] = useState(false);
  const [discount, setDiscount] = useState(10);

  const lines = items.filter((i) => i.status === "confirmed" && !NOT_WORK.includes(i.dimension));
  const hrs = (i: BriefItem) => hours[i.dimension] ?? DEFAULT_HOURS[i.dimension] ?? 2;
  const included = lines.filter((i) => !off[i.dimension]);
  const totalHours = included.reduce((s, i) => s + hrs(i), 0);
  const subtotal = totalHours * rate;
  const saving = bargain ? Math.round((subtotal * discount) / 100) : 0;
  const total = subtotal - saving;
  const fmt = (n: number) => `${CURRENCY}${n.toLocaleString()}`;

  return (
    <div className="grid items-start gap-6 text-stone-900 lg:grid-cols-[1.4fr_1fr]">
      <div className="rounded-xl border border-stone-200 bg-white">
        <div className="flex items-center justify-between border-b border-stone-200 p-5">
          <h2 className="font-medium">Deliverables</h2>
          <span className="font-mono text-sm text-stone-500">{lines.length} items</span>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-b border-stone-100 p-5 text-sm">
          <span className="mr-1 text-stone-500">Rate card</span>
          {Object.entries(RATE_CARDS).map(([name, r]) => (
            <button
              key={name}
              onClick={() => setRate(r)}
              aria-pressed={rate === r}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                rate === r
                  ? "border-stone-900 bg-stone-900 text-white"
                  : "border-stone-300 hover:bg-stone-50"
              }`}
            >
              {name}
            </button>
          ))}
          <div className="ml-auto flex items-center gap-1">
            <span className="text-stone-500">{CURRENCY}</span>
            <input
              type="number"
              min={0}
              value={rate}
              onChange={(e) => setRate(Number(e.target.value) || 0)}
              className="w-24 rounded-lg border border-stone-200 px-2 py-1.5 font-mono text-sm outline-none focus:border-stone-400"
              aria-label="Hourly rate"
            />
            <span className="text-stone-500">/hr</span>
          </div>
        </div>

        {lines.length === 0 && (
          <p className="p-5 text-sm text-stone-500">
            No confirmed deliverables yet, so there is nothing to price. Confirm items in Brief Review first.
          </p>
        )}

        {lines.map((i) => {
          const on = !off[i.dimension];
          return (
            <div
              key={i.dimension}
              className={`flex items-center gap-3 border-b border-stone-100 p-4 last:border-b-0 ${on ? "" : "opacity-40"}`}
            >
              <input
                type="checkbox"
                checked={on}
                onChange={(e) => setOff({ ...off, [i.dimension]: !e.target.checked })}
                className="h-4 w-4"
                aria-label={`Include ${i.dimension}`}
              />
              <div className="flex-1">
                <div className="text-sm">{i.dimension}</div>
                <div className="text-xs text-stone-500">Client said: "{i.quote}"</div>
              </div>
              <input
                type="number"
                min={0}
                value={hrs(i)}
                onChange={(e) => setHours({ ...hours, [i.dimension]: Number(e.target.value) || 0 })}
                className="w-16 rounded-lg border border-stone-200 px-2 py-1.5 text-center font-mono text-sm outline-none focus:border-stone-400"
                aria-label={`Hours for ${i.dimension}`}
              />
              <span className="text-xs text-stone-500">hrs</span>
              <span className="w-24 text-right font-mono text-sm">{fmt(on ? hrs(i) * rate : 0)}</span>
            </div>
          );
        })}
      </div>

      <div className="space-y-6">
        <div className="rounded-xl border border-stone-200 bg-white p-6">
          <h2 className="mb-4 font-medium">Summary</h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-stone-500">Total hours</span>
              <span className="font-mono">{totalHours}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-stone-500">Rate</span>
              <span className="font-mono">{fmt(rate)}/hr</span>
            </div>
            <div className="flex justify-between">
              <span className="text-stone-500">Subtotal</span>
              <span className="font-mono">{fmt(subtotal)}</span>
            </div>
            {bargain && (
              <div className="flex justify-between text-green-700">
                <span>Bargain discount ({discount}%)</span>
                <span className="font-mono">-{fmt(saving)}</span>
              </div>
            )}
          </div>
          <div className="mt-4 flex items-end justify-between border-t border-stone-200 pt-4">
            <span className="text-sm text-stone-500">{bargain ? "Offer price" : "Total"}</span>
            <span className="font-mono text-3xl font-semibold">{fmt(total)}</span>
          </div>
        </div>

        <div className="rounded-xl border border-stone-200 bg-white p-6">
          <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
            <input type="checkbox" checked={bargain} onChange={(e) => setBargain(e.target.checked)} className="h-4 w-4" />
            Bargain mode
          </label>
          <p className="mt-1 text-xs text-stone-500">
            Offer a discounted bundle, or untick a deliverable to drop it from the scope.
          </p>
          {bargain && (
            <div className="mt-4">
              <div className="mb-1 flex justify-between text-xs text-stone-500">
                <span>Discount</span>
                <span className="font-mono">{discount}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={30}
                value={discount}
                onChange={(e) => setDiscount(Number(e.target.value))}
                className="w-full"
                aria-label="Discount percentage"
              />
            </div>
          )}
        </div>

        <p className="text-xs text-stone-500">
          Hours are placeholder defaults. Edit them to match your own estimate. Pricing changes never alter the confirmed scope.
        </p>
      </div>
    </div>
  );
}