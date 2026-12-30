"use client";

import { useEffect, useState } from "react";
import { AdminButton, AdminCard, AdminInput, AdminSelect, AdminTextarea, InlineLoader, SectionHeader } from "@/src/components/admin/admin-ui";
import { useAdminToast } from "@/src/components/admin/admin-toast";
import registry from "@/src/data/site-text.json";

const entries = Object.entries(registry as Record<string, { page: string; text: string }>);
const pages = [...new Set(entries.map(([, e]) => e.page))].sort();
const url = "/api/admin/site-settings/text";

export default function PageTextPage() {
  const [saved, setSaved] = useState<Record<string, string> | null>(null);
  const [page, setPage] = useState(pages[0]);
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);
  const { showToast } = useAdminToast();

  useEffect(() => {
    fetch(url, { cache: "no-store" }).then(async (response) => {
      const payload = await response.json();
      if (response.ok) setSaved(payload.data);
      else showToast({ title: "Could not load", description: payload.message, tone: "error" });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!saved) return <InlineLoader label="Loading..." />;

  const save = async () => {
    setBusy(true);
    const changes = Object.fromEntries(Object.entries(saved).filter(([key, value]) => value.trim() && value !== (registry as Record<string, { text: string }>)[key]?.text));
    const response = await fetch(url, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(changes) });
    const payload = await response.json();
    setBusy(false);
    if (response.ok) setSaved(payload.data);
    showToast(response.ok ? { title: "Saved", description: "The website now shows your changes.", tone: "success" } : { title: "Could not save", description: payload.message, tone: "error" });
  };

  const query = search.trim().toLowerCase();
  const shown = entries.filter(([key, e]) => (query ? `${e.text} ${saved[key] ?? ""}`.toLowerCase().includes(query) : e.page === page));

  return (
    <div>
      <SectionHeader title="Page Text" description="Headings, briefs, labels and buttons written into each page. Clear a box to go back to the original." action={<AdminButton disabled={busy} onClick={() => void save()}>{busy ? "Saving..." : "Save"}</AdminButton>} />
      <AdminCard className="mb-4 grid gap-3 p-5 md:grid-cols-2">
        <AdminSelect label="Page" value={page} onChange={(e) => { setPage(e.target.value); setSearch(""); }}>
          {pages.map((name) => <option key={name} value={name}>{name}</option>)}
        </AdminSelect>
        <AdminInput label="Find wording on any page" value={search} onChange={(e) => setSearch(e.target.value)} />
      </AdminCard>
      <AdminCard className="space-y-4 p-5">
        {shown.map(([key, e]) => {
          const value = saved[key] ?? e.text;
          const label = `${query ? `${e.page}: ` : ""}${e.text.length > 70 ? `${e.text.slice(0, 70)}...` : e.text}${saved[key] && saved[key] !== e.text ? " (changed)" : ""}`;
          const change = (next: string) => setSaved({ ...saved, [key]: next });
          return e.text.length > 80 ? <AdminTextarea key={key} label={label} value={value} onChange={(event) => change(event.target.value)} /> : <AdminInput key={key} label={label} value={value} onChange={(event) => change(event.target.value)} />;
        })}
        {shown.length ? null : <p className="text-sm text-slate-500">Nothing matches.</p>}
      </AdminCard>
    </div>
  );
}
