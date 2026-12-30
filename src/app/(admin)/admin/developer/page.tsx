"use client";

import { useState } from "react";
import { AdminButton, AdminCard, AdminInput, AdminSelect, AdminTextarea, SectionHeader } from "@/src/components/admin/admin-ui";
import { useAdminToast } from "@/src/components/admin/admin-toast";

type Table = { name: string; rows: number; editable: boolean };
type Route = { url: string; methods: string[]; file: string; adminOnly: boolean; source: string };
type Detail = { columns: { name: string; type: string; nullable: boolean; primary: boolean }[]; rows: Record<string, string | number | null>[]; editable: boolean };

export default function DeveloperPage() {
  const [key, setKey] = useState("");
  const [index, setIndex] = useState<{ tables: Table[]; routes: Route[] } | null>(null);
  const [tab, setTab] = useState<"tables" | "apis">("tables");
  const [table, setTable] = useState("");
  const [page, setPage] = useState(0);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [cell, setCell] = useState<{ id: string; column: string; value: string } | null>(null);
  const [column, setColumn] = useState({ name: "", type: "short text" });
  const [route, setRoute] = useState("");
  const { showToast } = useAdminToast();

  const call = async (query = "", body?: unknown) => {
    const response = await fetch(`/api/admin/developer${query}`, { method: body ? "POST" : "GET", cache: "no-store", headers: { "x-developer-key": key, "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.message);
    return payload.data;
  };
  const run = (action: () => Promise<void>) => action().catch((error) => showToast({ title: "That did not work", description: error.message, tone: "error" }));

  const open = (name: string, next = 0) => run(async () => {
    setDetail(await call(`?table=${encodeURIComponent(name)}&page=${next}`));
    setTable(name);
    setPage(next);
    setCell(null);
  });

  if (!index) {
    return (
      <div>
        <SectionHeader title="Tables and APIs" description="For developers. Needs the developer key that is set on the server, in addition to your sign-in." />
        <AdminCard className="max-w-md space-y-3 p-5">
          <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); void run(async () => setIndex(await call())); }}>
            <AdminInput label="Developer key" type="password" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} />
            <AdminButton type="submit">Open</AdminButton>
          </form>
        </AdminCard>
      </div>
    );
  }

  const primary = detail?.columns.find((c) => c.primary)?.name ?? "";
  const selected = index.routes.find((r) => r.url === route);
  const short = (value: unknown) => (value === null ? "empty" : String(value).length > 60 ? `${String(value).slice(0, 60)}...` : String(value));

  return (
    <div>
      <SectionHeader title="Tables and APIs" description="Content tables can be edited. Other tables show their structure only. APIs are read-only." action={<AdminButton variant="secondary" onClick={() => setTab(tab === "tables" ? "apis" : "tables")}>{tab === "tables" ? "Show APIs" : "Show tables"}</AdminButton>} />

      {tab === "apis" ? (
        <AdminCard className="space-y-3 p-5">
          <AdminSelect label={`API (${index.routes.length})`} value={route} onChange={(e) => setRoute(e.target.value)}>
            <option value="">Choose an API</option>
            {index.routes.map((r) => <option key={r.file} value={r.url}>{r.methods.join(", ")} {r.url}</option>)}
          </AdminSelect>
          {selected ? (
            <>
              <p className="text-sm text-slate-600">{selected.adminOnly ? "Checks for an admin sign-in." : "No admin check in this file."} File: {selected.file}</p>
              <pre className="max-h-[60vh] overflow-auto rounded-xl bg-slate-950 p-4 text-xs text-slate-100">{selected.source}</pre>
              <p className="text-xs text-slate-500">To change an API, edit this file and deploy. Code cannot be changed from the browser.</p>
            </>
          ) : null}
        </AdminCard>
      ) : (
        <div className="grid items-start gap-4 lg:grid-cols-[240px_1fr]">
          <AdminCard className="max-h-[70vh] overflow-auto p-2">
            {index.tables.map((t) => (
              <button key={t.name} type="button" onClick={() => void open(t.name)} className={`block w-full cursor-pointer rounded-lg px-3 py-2 text-left text-sm ${t.name === table ? "bg-slate-900 text-white" : "hover:bg-slate-100"}`}>
                {t.name}{t.editable ? " (editable)" : ""}
              </button>
            ))}
          </AdminCard>
          {detail ? (
            <div className="min-w-0 space-y-4">
              <AdminCard className="overflow-auto p-4">
                <h3 className="mb-2 text-base font-bold text-slate-950">{table}: structure</h3>
                <table className="w-full text-left text-sm">
                  <thead><tr className="text-xs text-slate-500"><th className="py-1 pr-4">Column</th><th className="pr-4">Type</th><th className="pr-4">May be empty</th><th>Primary key</th></tr></thead>
                  <tbody>{detail.columns.map((c) => <tr key={c.name} className="border-t border-slate-100"><td className="py-1 pr-4 font-medium">{c.name}</td><td className="pr-4">{c.type}</td><td className="pr-4">{c.nullable ? "yes" : "no"}</td><td>{c.primary ? "yes" : ""}</td></tr>)}</tbody>
                </table>
                {detail.editable ? (
                  <form className="mt-3 flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); if (window.confirm(`Add the column "${column.name}" to ${table}? It cannot be removed from this screen.`)) void run(async () => { await call("", { action: "add-column", table, ...column }); setColumn({ name: "", type: "short text" }); await open(table, page); }); }}>
                    <AdminInput label="New column name" value={column.name} onChange={(e) => setColumn({ ...column, name: e.target.value })} />
                    <AdminSelect label="Type" value={column.type} onChange={(e) => setColumn({ ...column, type: e.target.value })}>
                      {["short text", "long text", "number", "yes or no"].map((t) => <option key={t} value={t}>{t}</option>)}
                    </AdminSelect>
                    <AdminButton type="submit" variant="secondary">Add column</AdminButton>
                  </form>
                ) : null}
              </AdminCard>
              {detail.editable ? (
                <AdminCard className="space-y-3 p-4">
                  <h3 className="text-base font-bold text-slate-950">Rows (click a value to change it)</h3>
                  {cell ? (
                    <div className="space-y-2 rounded-xl border border-slate-300 p-3">
                      <AdminTextarea label={`${cell.column} of ${cell.id}`} rows={8} value={cell.value} onChange={(e) => setCell({ ...cell, value: e.target.value })} />
                      <div className="flex gap-2">
                        <AdminButton onClick={() => void run(async () => { await call("", { action: "update", table, ...cell }); await open(table, page); showToast({ title: "Saved", tone: "success" }); })}>Save value</AdminButton>
                        <AdminButton variant="secondary" onClick={() => setCell(null)}>Cancel</AdminButton>
                      </div>
                    </div>
                  ) : null}
                  <div className="max-h-[55vh] overflow-auto">
                    <table className="text-left text-xs">
                      <thead><tr>{detail.columns.map((c) => <th key={c.name} className="whitespace-nowrap px-2 py-1">{c.name}</th>)}</tr></thead>
                      <tbody>
                        {detail.rows.map((row) => (
                          <tr key={String(row[primary])} className="border-t border-slate-100">
                            {detail.columns.map((c) => (
                              <td key={c.name} className="max-w-[220px] truncate px-2 py-1">
                                {c.primary ? String(row[c.name]) : <button type="button" className="cursor-pointer hover:underline" onClick={() => setCell({ id: String(row[primary]), column: c.name, value: String(row[c.name] ?? "") })}>{short(row[c.name])}</button>}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="flex gap-2">
                    <AdminButton variant="secondary" disabled={!page} onClick={() => void open(table, page - 1)}>Previous</AdminButton>
                    <AdminButton variant="secondary" disabled={detail.rows.length < 25} onClick={() => void open(table, page + 1)}>Next</AdminButton>
                  </div>
                </AdminCard>
              ) : null}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
