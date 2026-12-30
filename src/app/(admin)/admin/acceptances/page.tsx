"use client";

import { useEffect, useState } from "react";
import { toCsv } from "@/src/lib/csv";

type Row = {
  id: number; at: string; event: string; email: string; name: string; organisation: string; accountType: string;
  plan: string; method: string; ticked: number; termsHash: string; privacyHash: string; termsDate: string; privacyDate: string;
};

const what = (r: Row) => (r.event === "signup" ? "Sign-up" : "Checkout started");
const consent = (r: Row) => (r.ticked ? "Box ticked" : "Not asked at this step");

export default function AcceptancesPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/admin/acceptances", { cache: "no-store" })
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) throw new Error(body.message);
        setRows(body.data);
      })
      .catch((e: Error) => setError(e.message));
  }, []);

  const shown = rows.filter((r) => `${r.email} ${r.name} ${r.organisation} ${r.plan}`.toLowerCase().includes(query.trim().toLowerCase()));

  const download = () => {
    const csv = toCsv(
      ["Date", "Event", "Email", "Name", "Organisation", "Account", "Plan", "Method", "Consent", "Terms dated", "Terms fingerprint", "Privacy dated", "Privacy fingerprint"],
      shown.map((r) => [r.at, what(r), r.email, r.name, r.organisation, r.accountType, r.plan, r.method, consent(r), r.termsDate, r.termsHash, r.privacyDate, r.privacyHash]),
    );
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    link.download = "sign-ups-and-purchases.csv";
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const policy = (hash: string, date: string) => (
    <a className="text-blue-700 underline" href={`/api/admin/acceptances?version=${hash}`} target="_blank" rel="noreferrer">
      {date || "View"} · {hash.slice(0, 7)}
    </a>
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Sign-Ups and Purchases</h1>
        <p className="text-sm text-slate-500">
          Which Terms and Privacy wording applied, and when. Entries are reported by the visitor&apos;s browser. A checkout entry means payment was opened, not that it was paid: confirm payment in your billing system.
        </p>
      </div>
      {error ? <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : null}
      <div className="flex flex-wrap gap-3">
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search email, name, organisation or plan" className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm" />
        <button type="button" onClick={download} disabled={!shown.length} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 disabled:opacity-40">Download CSV</button>
      </div>
      {shown.length ? (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead><tr>{["Date", "Event", "Who", "Plan", "Consent", "Terms", "Privacy"].map((h) => <th key={h} className="bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-500">{h}</th>)}</tr></thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.id} className="border-t border-slate-100 align-top text-slate-700">
                  <td className="whitespace-nowrap px-3 py-2">{r.at}</td>
                  <td className="px-3 py-2">{what(r)}</td>
                  <td className="px-3 py-2">{r.email}<br /><span className="text-xs text-slate-500">{[r.name, r.organisation].filter(Boolean).join(", ")}</span></td>
                  <td className="px-3 py-2">{r.plan}<br /><span className="text-xs text-slate-500">{r.accountType}</span></td>
                  <td className="px-3 py-2">{consent(r)}</td>
                  <td className="whitespace-nowrap px-3 py-2">{policy(r.termsHash, r.termsDate)}</td>
                  <td className="whitespace-nowrap px-3 py-2">{policy(r.privacyHash, r.privacyDate)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <p className="text-sm text-slate-500">Nothing recorded yet.</p>}
    </div>
  );
}
