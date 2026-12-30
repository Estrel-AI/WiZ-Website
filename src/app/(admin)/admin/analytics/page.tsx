"use client";

import { useEffect, useState } from "react";

type Row = Record<string, string | number | null>;
type Report = { totals: Row; daily: Row[]; pages: Row[]; clicks: Row[]; funnel: Row; devices: Row[] };

function toCsv(rows: Row[]) {
  if (!rows.length) return "";
  const keys = Object.keys(rows[0]);
  // A leading = + - or @ is quoted so a spreadsheet never runs it as a formula.
  const cell = (v: unknown) => `"${String(v ?? "").replace(/^([=+\-@])/, "'$1").replace(/"/g, '""')}"`;
  return [keys.map(cell).join(","), ...rows.map((row) => keys.map((k) => cell(row[k])).join(","))].join("\n");
}

function Table({ title, rows, columns }: { title: string; rows: Row[]; columns: [string, string][] }) {
  const download = () => {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([toCsv(rows)], { type: "text/csv" }));
    link.download = `${title}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-base font-bold text-slate-800">{title}</h2>
        <button type="button" onClick={download} disabled={!rows.length} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 disabled:opacity-40">Download CSV</button>
      </div>
      {rows.length ? (
        <div className="max-h-96 overflow-auto">
          <table className="w-full text-left text-sm">
            <thead><tr>{columns.map(([key, label]) => <th key={key} className="sticky top-0 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-500">{label}</th>)}</tr></thead>
            <tbody>{rows.map((row, i) => <tr key={i} className="border-t border-slate-100">{columns.map(([key]) => <td key={key} className="px-3 py-2 text-slate-700">{row[key] ?? ""}</td>)}</tr>)}</tbody>
          </table>
        </div>
      ) : <p className="text-sm text-slate-500">Nothing recorded in this period.</p>}
    </section>
  );
}

export default function AnalyticsPage() {
  const [days, setDays] = useState(30);
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let live = true;
    fetch(`/api/admin/analytics?days=${days}`, { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.message);
        if (live) { setReport(data); setError(""); }
      })
      .catch((e: Error) => live && setError(e.message));
    return () => { live = false; };
  }, [days]);

  const t = report?.totals ?? {};
  const f = report?.funnel ?? {};
  const cards: [string, unknown][] = [["Visits", t.visits], ["Page views", t.views], ["Clicks", t.clicks], ["Enquiries", t.leads], ["Sign-ups", t.signups]];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Click Stream</h1>
          <p className="text-sm text-slate-500">Visitors who accepted analytics cookies. No names, emails or IP addresses are kept.</p>
        </div>
        <select value={days} onChange={(e) => setDays(Number(e.target.value))} aria-label="Period" className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
          {[[1, "Last 24 hours"], [7, "Last 7 days"], [30, "Last 30 days"], [90, "Last 90 days"], [180, "Last 180 days"]].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </div>
      {error ? <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : null}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {cards.map(([label, value]) => <div key={label} className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-2xl font-bold text-slate-800">{Number(value ?? 0)}</p><p className="text-xs text-slate-500">{label}</p></div>)}
      </div>
      <p className="rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-700">
        <b>Sign-up path:</b> {Number(f.opened ?? 0)} opened the page, {Number(f.code_sent ?? 0)} were sent a code, {Number(f.completed ?? 0)} finished.
        {report?.devices.map((d) => ` · ${d.visits} on ${d.device}`)}
      </p>
      <Table title="Pages" rows={report?.pages ?? []} columns={[["path", "Page"], ["views", "Views"], ["visits", "Visits"], ["read_to_end", "Read to the end"]]} />
      <Table title="Most clicked" rows={report?.clicks ?? []} columns={[["label", "Button or link"], ["path", "On page"], ["target", "Goes to"], ["clicks", "Clicks"]]} />
      <Table title="Day by day" rows={report?.daily ?? []} columns={[["day", "Day"], ["visits", "Visits"], ["views", "Views"]]} />
    </div>
  );
}
