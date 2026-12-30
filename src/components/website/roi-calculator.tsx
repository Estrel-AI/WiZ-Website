"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { useSiteText } from "@/src/components/website/site-text";
import { hl } from "@/src/components/website/hl";
import { ROI_EXAMPLE, roi, roiShown, type RoiInput } from "@/src/lib/roi";
import { track } from "@/src/lib/track";

const box = "w-full rounded-lg border border-[var(--wz-line)] bg-white px-3 py-2 text-base font-semibold text-[var(--wz-navy)] outline-none focus:border-[var(--wz-blue2)]";

export default function RoiCalculator({ compact = false }: { compact?: boolean }) {
  const t = useSiteText();
  const [raw, setRaw] = useState<Record<keyof RoiInput, string>>(() => Object.fromEntries(Object.entries(ROI_EXAMPLE).map(([k, v]) => [k, String(v)])) as Record<keyof RoiInput, string>);
  const [state, setState] = useState<"" | "sending" | "done" | "error">("");
  const used = useRef(false);
  const shown = roiShown(roi(Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, Number(v)])) as RoiInput));

  const field = (name: keyof RoiInput, label: string) => (
    <label className="block text-sm text-[var(--wz-mute)]">{label}
      <input type="number" inputMode="decimal" min="0" step="any" data-roi={name} value={raw[name]} className={`${box} mt-1`}
        onChange={(e) => {
          setRaw((old) => ({ ...old, [name]: e.target.value }));
          if (!used.current) { used.current = true; track("roi_calculator_used", { place: compact ? "home" : "solutions" }); }
        }} />
    </label>
  );
  const out = (name: keyof typeof shown) => <span data-out={name}>{shown[name]}</span>;
  const result = (name: keyof typeof shown, label: string, big = false) => (
    <div className={big ? "col-span-2" : ""}>
      <p className="text-xs text-white/70">{label}</p>
      <p data-out={name} className={`font-extrabold ${big ? "wz-grad-text text-4xl" : "text-lg text-white"}`}>{shown[name]}</p>
    </div>
  );

  const send = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setState("sending");
    const estimate = `Volume ${raw.volume}/month, ${raw.hours}h now, ${raw.review}h review, $${raw.rate}/h. People on task ${shown.people}. Value ${shown.net}/month (${shown.yearly}/year).`;
    const response = await fetch("/api/enquiries", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ form: "roi", data: { name: form.get("name"), email: form.get("email"), organization: form.get("organization"), estimate } }),
    }).catch(() => null);
    setState(response?.ok ? "done" : "error");
    if (response?.ok) track("generate_lead", { form: "roi" });
  };

  return (
    <div data-roibox="">
      <p className="wz-eyebrow text-xs font-bold tracking-[0.08em] capitalize">{t("roi.eyebrow", "ROI calculator")}</p>
      <h2 className="mt-1 text-3xl font-bold text-[var(--wz-navy)]">{hl(t("roi.heading", "What could one process save?"))}</h2>
      <p className="mt-2 max-w-2xl text-sm text-[var(--wz-mute)]">{t("roi.text", "Agents do the work and a person reviews it. The figures start with an example (a small back-office process); enter your own.")}</p>
      <div className="mt-5 grid gap-4 lg:grid-cols-[1.3fr_1fr] lg:items-start">
        <div className="wz-frost rounded-2xl p-5">
          <p className="mb-3 text-xs text-[var(--wz-mute)]">{t("roi.runhint", "A run is one time a process with several people and approvals happens, for example a PO or an invoice.")}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {field("volume", t("roi.volume", "Process runs per month"))}
            {field("hours", t("roi.hours", "Hours per run today"))}
            {field("review", t("roi.review", "Review hours per run with agents"))}
            {field("rate", t("roi.rate", "Cost per person hour (US$)"))}
            {field("monthHours", t("roi.monthhours", "Working hours per person a month"))}
          </div>
          {compact ? null : (
            <details className="mt-4">
              <summary className="cursor-pointer text-sm font-semibold text-[var(--wz-navy)]">{t("roi.ai", "AI usage assumptions (from WiiZ token reports)")}</summary>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {field("inTokens", t("roi.intokens", "Input tokens per run"))}
                {field("outTokens", t("roi.outtokens", "Output tokens per run"))}
                {field("inPrice", t("roi.inprice", "Input price per million tokens (US$)"))}
                {field("outPrice", t("roi.outprice", "Output price per million tokens (US$)"))}
              </div>
            </details>
          )}
          <details open={!compact} className="wz-info mt-4">
            <summary><span className="wz-info-i" aria-hidden>i</span>{t("roi.how", "How this is calculated")}</summary>
            <ul>
              <li><b>{t("roi.how.people", "People")}</b>{out("volume")} runs × {out("hours")} h = {out("totalHours")} h a month ÷ {out("monthHours")} h per person = {out("people")}</li>
              <li><b>{t("roi.how.today", "Cost today")}</b>{out("totalHours")} h × {out("rate")} = {out("current")} a month</li>
              <li><b>{t("roi.how.tokens", "Tokens per run (standard)")}</b>{out("inTokens")} input at {out("inPrice")} and {out("outTokens")} output at {out("outPrice")} per million = {out("aiCase")}</li>
              <li><b>{t("roi.how.ai", "AI usage")}</b>{out("volume")} runs × {out("aiCase")} = {out("ai")} a month</li>
              <li><b>{t("roi.how.review", "Human review")}</b>{out("volume")} runs × {out("review")} h × {out("rate")} = {out("reviewCost")} a month</li>
              <li><b>{t("roi.how.value", "Value generated")}</b>{out("current")} − {out("ai")} − {out("reviewCost")} = {out("net")} a month, × 12 = {out("yearly")} a year</li>
            </ul>
          </details>
        </div>
        <div className="rounded-2xl bg-[var(--wz-navy)] p-5">
          <div className="grid grid-cols-2 gap-4">
            {result("yearly", t("roi.value", "Estimated value generated per year"), true)}
            {result("people", t("roi.people", "People's time on this task today"))}
            {result("peopleFreed", t("roi.peoplefreed", "People's time freed for other work"))}
            {result("net", t("roi.netmonth", "Value per month"))}
            {result("productivity", t("roi.productivity", "Productivity improvement"))}
            {compact ? null : <>{result("hoursFreed", t("roi.freed", "Hours released per month"))}{result("current", t("roi.current", "Cost today"))}{result("next", t("roi.next", "Cost with agents"))}{result("ai", t("roi.aicost", "of which AI usage"))}</>}
          </div>
          {compact ? <Link href="/solutions#roi" className="mt-4 inline-block rounded-full bg-white px-4 py-2 text-sm font-semibold text-[var(--wz-navy)]">{t("roi.full", "Open the full calculator")}</Link> : null}
        </div>
      </div>
      <p className="mt-3 text-xs text-[var(--wz-mute)]">{t("roi.note", "An estimate, not a quote or a guarantee. It excludes WiiZ platform, implementation and infrastructure costs.")}</p>
      {compact ? null : state === "done" ? (
        <p className="mt-4 rounded-xl bg-[var(--wz-tint)] p-4 text-sm font-semibold text-[var(--wz-navy)]">{t("roi.thanks", "Thank you. Your estimate has reached the WiiZ team.")}</p>
      ) : (
        <form onSubmit={send} className="mt-5 rounded-2xl border border-[var(--wz-line)] p-5">
          <h3 className="text-[var(--wz-navy)]">{t("roi.formheading", "Send this estimate to the WiiZ team")}</h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <input name="name" required maxLength={120} placeholder={t("roi.name", "Your name")} aria-label={t("roi.name", "Your name")} className={box} />
            <input name="email" type="email" required maxLength={200} placeholder={t("roi.email", "Work email")} aria-label={t("roi.email", "Work email")} className={box} />
            <input name="organization" maxLength={200} placeholder={t("roi.org", "Organisation")} aria-label={t("roi.org", "Organisation")} className={box} />
          </div>
          <label className="mt-3 flex items-start gap-2 text-sm text-[var(--wz-mute)]"><input type="checkbox" required className="mt-1" />{t("roi.consent", "I agree that WiiZ may store these details and contact me about this estimate.")}</label>
          <button disabled={state === "sending"} className="mt-3 rounded-full bg-[var(--wz-blue)] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{state === "sending" ? t("roi.sending", "Sending...") : t("roi.send", "Send estimate")}</button>
          {state === "error" ? <p className="mt-2 text-sm font-semibold text-red-600">{t("roi.error", "That did not go through. Please try again or use Contact Us.")}</p> : null}
        </form>
      )}
    </div>
  );
}
