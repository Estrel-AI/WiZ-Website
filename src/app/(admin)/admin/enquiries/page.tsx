"use client";

import { useState, type FormEvent } from "react";

type Enquiry = { id: number; form: string; details: Record<string, string>; sent: boolean; status: string; note: string; receivedAt: string };
const STATUSES = ["New", "Contacted", "Qualified", "Closed"];
const NAMES: Record<string, string> = { contact: "Contact Us", partner: "Partner application", roi: "ROI estimate" };

const label = (field: string) => field.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());

export default function EnquiriesPage() {
  const [key, setKey] = useState("");
  const [items, setItems] = useState<Enquiry[] | null>(null);
  const [form, setForm] = useState("");
  const [error, setError] = useState("");

  const load = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    const response = await fetch("/api/admin/enquiries", { headers: { "x-developer-key": key }, cache: "no-store" });
    const payload = await response.json().catch(() => null);
    if (!response.ok) {
      setItems(null);
      setError(payload?.message ?? "Could not load enquiries.");
      return;
    }
    setItems(payload.items);
  };

  const save = async (item: Enquiry, change: Partial<Enquiry>) => {
    const next = { ...item, ...change };
    setItems((all) => (all ?? []).map((i) => (i.id === item.id ? next : i)));
    const response = await fetch("/api/admin/enquiries", { method: "PATCH", headers: { "x-developer-key": key, "Content-Type": "application/json" }, body: JSON.stringify({ id: next.id, status: next.status, note: next.note }) });
    setError(response.ok ? "" : "That change was not saved. Try again.");
  };

  const shown = (items ?? []).filter((item) => !form || item.form === form);

  const download = () => {
    // A leading quote stops a spreadsheet from running a submitted value as a formula.
    const cell = (value: string) => `"${(/^[=+\-@\t\r]/.test(value) ? `'${value}` : value).replace(/"/g, '""')}"`;
    const rows = shown.map((i) => [i.receivedAt, i.form, i.form === "roi" ? "" : i.sent ? "Sent" : "Not sent", i.status, i.note, ...Object.entries(i.details).map(([k, v]) => `${label(k)}: ${v}`)].map(cell).join(","));
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([`\ufeffReceived,Form,Email service,Status,Note,Details\n${rows.join("\n")}`], { type: "text/csv" }));
    link.download = "wiiz-enquiries.csv";
    link.click();
    URL.revokeObjectURL(link.href);
  };

  return (
    <div className="space-y-5 p-1">
      <div>
        <h1 className="text-2xl font-bold">Enquiries</h1>
        <p className="text-sm opacity-70">Leads from Contact Us, Partner and the ROI calculator, newest first, with their follow-up status. Enter the developer access key to view them.</p>
      </div>
      <form onSubmit={load} className="flex flex-wrap items-center gap-2">
        <input type="password" value={key} onChange={(e) => setKey(e.target.value)} placeholder="Developer access key" autoComplete="off" className="min-w-64 rounded-lg border px-3 py-2 text-sm text-black" />
        <button className="rounded-lg bg-[#1E4398] px-4 py-2 text-sm font-semibold text-white">{items ? "Refresh" : "Show enquiries"}</button>
        {items ? (
          <>
            <select value={form} onChange={(e) => setForm(e.target.value)} className="rounded-lg border px-3 py-2 text-sm text-black">
              <option value="">All forms</option><option value="contact">Contact Us</option><option value="partner">Partner</option><option value="roi">ROI calculator</option>
            </select>
            <button type="button" onClick={download} className="rounded-lg border px-4 py-2 text-sm font-semibold">Download CSV</button>
          </>
        ) : null}
      </form>
      {error ? <p className="text-sm font-semibold text-red-600">{error}</p> : null}
      {items && !shown.length ? <p className="text-sm">No enquiries yet.</p> : null}
      <div className="space-y-3">
        {shown.map((item) => (
          <article key={item.id} className="rounded-xl border bg-white p-4 text-sm text-[#0E1E45]">
            <div className="flex flex-wrap items-center gap-3">
              <strong>{NAMES[item.form] ?? item.form}</strong>
              <span>{new Date(item.receivedAt).toLocaleString()}</span>
              {item.form === "roi" ? null : <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${item.sent ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}>{item.sent ? "Accepted by email service" : "Email service did not accept"}</span>}
            </div>
            <dl className="mt-3 grid gap-x-6 gap-y-1 sm:grid-cols-2">
              {Object.entries(item.details).filter(([, v]) => v).map(([k, v]) => (
                <div key={k} className={k === "message" ? "sm:col-span-2" : ""}><dt className="inline font-semibold">{label(k)}: </dt><dd className="inline whitespace-pre-wrap break-words">{v}</dd></div>
              ))}
            </dl>
            <div className="mt-3 flex flex-wrap gap-2">
              <select aria-label="Status" value={item.status} onChange={(e) => save(item, { status: e.target.value })} className="rounded-lg border px-2 py-1.5 text-sm">{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
              <input aria-label="Note" defaultValue={item.note} maxLength={1000} placeholder="Follow-up note (saved when you leave the box)" onBlur={(e) => { if (e.target.value !== item.note) save(item, { note: e.target.value }); }} className="min-w-64 flex-1 rounded-lg border px-3 py-1.5 text-sm" />
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
