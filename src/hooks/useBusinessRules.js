// src/hooks/useBusinessRules.js — business rules from /api/catalog (cached once per page load).
import { useEffect, useState } from "react";
import { apiGet } from "@/lib/api";

let cache = null;
let inflight = null;

export function useBusinessRules() {
  const [rules, setRules] = useState(cache);
  useEffect(() => {
    if (cache) return undefined;
    let alive = true;
    inflight = inflight || apiGet("/catalog").then((c) => (cache = c.rules)).catch(() => null);
    inflight.then((r) => alive && r && setRules(r));
    return () => {
      alive = false;
    };
  }, []);
  return rules;
}

/** Deposit wording driven by business.deposit_refund_policy (owner decision; refunds remain an admin action). */
export function depositPolicyPhrase(rules) {
  const hours = rules?.changeCutoffHours ?? 24;
  return rules?.depositRefundPolicy === "refundable_before_cutoff"
    ? `deposit (refundable if you cancel at least ${hours} hours ahead)`
    : "non-refundable deposit";
}

export function depositPolicySentence(rules) {
  const hours = rules?.changeCutoffHours ?? 24;
  return rules?.depositRefundPolicy === "refundable_before_cutoff"
    ? `Deposits are refunded if you cancel at least ${hours} hours before your appointment, or can be moved to a new date when you reschedule.`
    : `Deposits are non-refundable but can usually be transferred once to a new date if you reschedule with at least ${hours} hours’ notice.`;
}

/** "9:00 AM – 3:00 PM" style summaries of appointment start times, from business.slots (1 = Mon … 7 = Sun). */
export function appointmentHours(rules) {
  const slots = rules?.slots;
  if (!slots) return null;
  const fmt = (hm) => {
    const [h, m] = hm.split(":").map(Number);
    return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
  };
  const span = (d) => (slots[d]?.length ? `${fmt(slots[d][0])} – ${fmt(slots[d][slots[d].length - 1])}` : "Closed");
  const weekdays = [1, 2, 3, 4, 5].map(span);
  const out = [];
  if (weekdays.every((x) => x === weekdays[0])) out.push({ label: "Mon–Fri", value: weekdays[0] });
  else ["Mon", "Tue", "Wed", "Thu", "Fri"].forEach((l, i) => out.push({ label: l, value: weekdays[i] }));
  out.push({ label: "Saturday", value: span(6) });
  out.push({ label: "Sunday", value: span(7) });
  return out;
}

let priceCache = null;
/**
 * Starting prices straight from the booking engine (POST /api/quote) so marketing copy can never
 * disagree with what checkout charges: smallest home (1 bed / 1 bath) or 1,000 sq ft for offices.
 */
export function useStartingPrices(slugs) {
  const [prices, setPrices] = useState(priceCache);
  useEffect(() => {
    if (priceCache) return undefined;
    let alive = true;
    Promise.all(
      slugs.map((slug) =>
        fetch("/api/quote", {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(slug === "office-cleaning" ? { serviceSlug: slug, sqft: 1000 } : { serviceSlug: slug, bedrooms: 1, bathrooms: 1 }),
        })
          .then((r) => (r.ok ? r.json() : null))
          .then((q) => [slug, q ? { total: q.totalPrice, hours: q.durationHours } : null])
          .catch(() => [slug, null])
      )
    ).then((pairs) => {
      priceCache = Object.fromEntries(pairs);
      if (alive) setPrices(priceCache);
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return prices;
}

/** Compact one-line business hours, e.g. "Mon–Fri 9 AM – 3 PM · Sat 9 AM – 1 PM". */
export function businessHoursShort(rules) {
  const rows = appointmentHours(rules);
  if (!rows) return "Mon–Fri 9 AM – 3 PM · Sat 9 AM – 1 PM";
  const short = (v) => v.replace(/:00/g, "");
  return rows
    .filter((r) => r.value !== "Closed")
    .map((r) => `${r.label === "Saturday" ? "Sat" : r.label === "Sunday" ? "Sun" : r.label} ${short(r.value)}`)
    .join(" · ");
}
