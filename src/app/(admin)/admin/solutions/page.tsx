"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from "lucide-react";
import { AdminButton, AdminCard, AdminInput, AdminSelect, AdminTextarea, InlineLoader, SectionHeader } from "@/src/components/admin/admin-ui";
import { useAdminToast } from "@/src/components/admin/admin-toast";
import { DataTransfer } from "@/src/components/admin/admin-data-transfer";
import icons from "@/src/data/solutions/icons.json";
import { SOLUTION_STAGES, SOLUTION_STATUSES, type SolutionFlow, type SolutionIndustry, type SolutionStory, type SolutionUseCase } from "@/src/types/site";

type Draft = SolutionUseCase & { isNew?: boolean };
type IndustryDraft = SolutionIndustry & { previousName?: string };

const emptyFlow: SolutionFlow = { trigger: "", steps: [{ name: "", does: "", sample: "", human: false }], outcome: "" };
const emptyStory: SolutionStory = { headline: "", summary: "", title: "", label: "", place: "", icon: "ti-building-bank" };

const IconSelect = ({ value, onChange }: { value: string; onChange: (v: string) => void }) => (
  <AdminSelect label="Icon" value={value} onChange={(e) => onChange(e.target.value)}>
    {(icons as string[]).map((name) => <option key={name} value={name}>{name.replace("ti-", "").replace(/-/g, " ")}</option>)}
  </AdminSelect>
);

export default function AdminSolutionsPage() {
  const [industries, setIndustries] = useState<IndustryDraft[]>([]);
  const [useCases, setUseCases] = useState<SolutionUseCase[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"cases" | "industries">("cases");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [search, setSearch] = useState("");
  const [industry, setIndustry] = useState("");
  const [busy, setBusy] = useState(false);
  const { showToast: pushToast } = useAdminToast();

  const call = async (url: string, method = "GET", body?: unknown) => {
    const response = await fetch(url, { method, cache: "no-store", headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.message);
    return payload;
  };

  const run = async (action: () => Promise<void>, done?: string) => {
    setBusy(true);
    try {
      await action();
      if (done) pushToast({ title: done, tone: "success" });
    } catch (error) {
      pushToast({ title: "That did not work", description: error instanceof Error ? error.message : "Try again.", tone: "error" });
    } finally {
      setBusy(false);
    }
  };

  const load = async () => {
    const data = await call("/api/admin/solutions");
    setIndustries(data.industries.map((i: SolutionIndustry) => ({ ...i, previousName: i.name })));
    setUseCases(data.useCases);
  };

  useEffect(() => {
    void run(load).finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return useCases.filter((u) => (!industry || u.industry === industry) && (!q || `${u.id} ${u.title} ${u.dept}`.toLowerCase().includes(q)));
  }, [useCases, search, industry]);

  const set = (patch: Partial<Draft>) => setDraft((d) => (d ? { ...d, ...patch } : d));
  const text = (key: "dept" | "customerLabel" | "subSegment" | "area" | "geo" | "alsoApplies" | "result", label: string) => (
    <AdminInput label={label} value={draft![key]} onChange={(e) => set({ [key]: e.target.value })} />
  );

  if (loading) return <InlineLoader label="Loading solutions..." />;

  if (draft) {
    const flow = draft.flow;
    const setFlow = (patch: Partial<SolutionFlow>) => set({ flow: { ...flow!, ...patch } });
    const setStep = (index: number, patch: Partial<SolutionFlow["steps"][number]>) => setFlow({ steps: flow!.steps.map((s, i) => (i === index ? { ...s, ...patch } : s)) });
    const moveStep = (from: number, to: number) => {
      if (to < 0 || to >= flow!.steps.length) return;
      const steps = [...flow!.steps];
      steps.splice(to, 0, ...steps.splice(from, 1));
      setFlow({ steps });
    };
    const save = () => run(async () => {
      const tidy = (list?: string[]) => list?.map((v) => v.trim()).filter(Boolean);
      const cleaned = draft.flow ? { ...draft, flow: { ...draft.flow, steps: draft.flow.steps.filter((s) => s.name.trim()), systems: tidy(draft.flow.systems), measures: tidy(draft.flow.measures), records: draft.flow.records?.filter((r) => r[0].trim()) } } : draft;
      await call("/api/admin/solutions", "POST", cleaned);
      await load();
      setDraft(null);
    }, "Use case saved");

    return (
      <div className="space-y-5">
        <SectionHeader
          title={draft.isNew ? "New use case" : `Edit ${draft.id}`}
          description="Everything here is public once published. Do not enter customer names you are not allowed to show."
          action={<div className="flex gap-2"><AdminButton variant="secondary" onClick={() => setDraft(null)}>Cancel</AdminButton><AdminButton disabled={busy} onClick={() => void save()}>Save</AdminButton></div>}
        />
        <AdminCard className="grid gap-4 p-5 md:grid-cols-2">
          <AdminInput label="ID" value={draft.id} disabled={!draft.isNew} onChange={(e) => set({ id: e.target.value })} />
          <AdminSelect label="Status" value={draft.status} onChange={(e) => set({ status: e.target.value })}>
            {SOLUTION_STAGES.map((g) => <optgroup key={g.key} label={g.label}>{SOLUTION_STATUSES.filter((s) => (g.statuses as readonly string[]).includes(s.value)).map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</optgroup>)}
          </AdminSelect>
          <div className="md:col-span-2"><AdminTextarea label="Use case title" value={draft.title} onChange={(e) => set({ title: e.target.value })} /></div>
          <AdminSelect label="Industry" value={draft.industry} onChange={(e) => set({ industry: e.target.value })}>
            {industries.map((i) => <option key={i.previousName} value={i.previousName}>{i.previousName}</option>)}
          </AdminSelect>
          {text("dept", "Team")}
          {text("area", "Area")}
          {text("subSegment", "Segment (for example Credit Unions)")}
          {text("geo", "Market")}
          {text("customerLabel", "Customer description shown to visitors")}
          {text("result", "Measured result (leave empty if none)")}
          {text("alsoApplies", "Also applies to (separate with ;)")}
          <AdminInput label="Today (leave empty for the typical wording)" value={draft.today ?? ""} onChange={(e) => set({ today: e.target.value })} />
          <AdminInput label="With WiiZ (leave empty for the typical wording)" value={draft.withWiiz ?? ""} onChange={(e) => set({ withWiiz: e.target.value })} />
          <label className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={draft.published} onChange={(e) => set({ published: e.target.checked })} /> Published on the website</label>
        </AdminCard>

        <AdminCard className="space-y-3 p-5">
          <label className="flex items-center gap-2 text-base font-bold text-slate-950"><input type="checkbox" checked={Boolean(flow)} onChange={(e) => set({ flow: e.target.checked ? emptyFlow : null })} /> Custom agent orchestration</label>
          {flow ? (
            <>
              <AdminInput label="It starts when" value={flow.trigger} onChange={(e) => setFlow({ trigger: e.target.value })} />
              {flow.steps.map((step, index) => (
                <div key={index} className="grid gap-3 rounded-xl border border-slate-200 p-3 md:grid-cols-[1fr_1.5fr_1.5fr_auto]">
                  <AdminInput label={`Agent ${index + 1}`} value={step.name} onChange={(e) => setStep(index, { name: e.target.value })} />
                  <AdminInput label="What it does" value={step.does} onChange={(e) => setStep(index, { does: e.target.value })} />
                  <AdminInput label="Sample output" value={step.sample} onChange={(e) => setStep(index, { sample: e.target.value })} />
                  <div className="flex items-end gap-2 pb-2 text-slate-500">
                    <label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={step.human} onChange={(e) => setStep(index, { human: e.target.checked })} /> Human</label>
                    <button type="button" aria-label="Move up" onClick={() => moveStep(index, index - 1)}><ArrowUp className="h-4 w-4" /></button>
                    <button type="button" aria-label="Move down" onClick={() => moveStep(index, index + 1)}><ArrowDown className="h-4 w-4" /></button>
                    <button type="button" aria-label="Remove agent" onClick={() => setFlow({ steps: flow.steps.filter((_, i) => i !== index) })}><Trash2 className="h-4 w-4" /></button>
                  </div>
                </div>
              ))}
              <AdminButton variant="secondary" onClick={() => setFlow({ steps: [...flow.steps, { ...emptyFlow.steps[0] }] })}><Plus className="mr-1 h-4 w-4" /> Add agent</AdminButton>
              <AdminInput label="Outcome" value={flow.outcome} onChange={(e) => setFlow({ outcome: e.target.value })} />
              <AdminInput label="Potential integrations (separate with ;)" value={(flow.systems ?? []).join(";")} onChange={(e) => setFlow({ systems: e.target.value.split(";") })} />
              <AdminInput label="What to measure in a pilot (separate with ;)" value={(flow.measures ?? []).join(";")} onChange={(e) => setFlow({ measures: e.target.value.split(";") })} />
              <AdminTextarea label="Demo records, one per line: subject | from | field=value; field=value | exception (leave empty if none)"
                value={(flow.records ?? []).map(([title, from, fields, issue]) => [title, from, fields.map((f) => f.join("=")).join("; "), issue].join(" | ")).join("\n")}
                onChange={(e) => setFlow({ records: e.target.value.split("\n").map((line) => {
                  const [title = "", from = "", fields = "", issue = ""] = line.split("|").map((v) => v.replace(/^ /, "").replace(/ $/, ""));
                  return [title, from, fields.split(";").filter(Boolean).map((f) => { const [k, ...v] = f.replace(/^ /, "").split("="); return [k, v.join("=")]; }), issue];
                }) })} />
            </>
          ) : <p className="text-sm text-slate-500">A typical orchestration for this kind of work is shown.</p>}
        </AdminCard>

        <AdminCard className="space-y-3 p-5">
          <label className="flex items-center gap-2 text-base font-bold text-slate-950"><input type="checkbox" checked={Boolean(draft.featured)} onChange={(e) => set({ featured: e.target.checked ? emptyStory : null })} /> Show as a reference case study on the landing page</label>
          {draft.featured ? (
            <div className="grid gap-4 md:grid-cols-2">
              {(["headline", "title", "label", "place", "summary", "challenge", "value"] as const).map((key) => (
                <AdminInput key={key} label={{ headline: "Big headline", title: "Short title", label: "Who (no names unless approved)", place: "Where", summary: "One line", challenge: "The problem before", value: "Value released (optional)" }[key]} value={draft.featured![key] ?? ""} onChange={(e) => set({ featured: { ...draft.featured!, [key]: e.target.value } })} />
              ))}
              <IconSelect value={draft.featured.icon} onChange={(v) => set({ featured: { ...draft.featured!, icon: v } })} />
            </div>
          ) : null}
        </AdminCard>
      </div>
    );
  }

  const setRow = (index: number, patch: Partial<IndustryDraft>) => setIndustries(industries.map((x, i) => (i === index ? { ...x, ...patch } : x)));
  const moveRow = (from: number, to: number) => {
    if (to < 0 || to >= industries.length) return;
    const next = [...industries];
    next.splice(to, 0, ...next.splice(from, 1));
    setIndustries(next);
  };

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Solutions"
        description="The use cases and industries shown on the Solutions page and the landing page."
        action={
          <div className="flex flex-wrap gap-2">
            <a href="/solutions" target="_blank" rel="noreferrer" className="inline-flex h-10 items-center rounded-[12px] border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700">View page</a>
            <AdminButton variant="secondary" onClick={() => setTab(tab === "cases" ? "industries" : "cases")}>{tab === "cases" ? "Manage industries" : "Back to use cases"}</AdminButton>
            {tab === "cases" ? (
              <AdminButton onClick={() => setDraft({ isNew: true, id: "", industry: industry || industries[0]?.name || "", dept: "", title: "", status: "Catalogue", customerLabel: "", subSegment: "", area: "", geo: "", alsoApplies: "", result: "", flow: null, featured: null, published: false, sortOrder: 0 })}><Plus className="mr-1 h-4 w-4" /> New use case</AdminButton>
            ) : null}
          </div>
        }
      />
      <div className="mb-4 flex flex-wrap gap-3">
        <DataTransfer table="use-cases" label="use cases" onDone={() => void run(load)} />
        <DataTransfer table="industries" label="industries" onDone={() => void run(load)} />
      </div>

      {tab === "cases" ? (
        <AdminCard className="p-5">
          <div className="grid gap-3 md:grid-cols-[1fr_280px]">
            <AdminInput placeholder="Search by ID, title or team" value={search} onChange={(e) => setSearch(e.target.value)} />
            <AdminSelect value={industry} onChange={(e) => setIndustry(e.target.value)}>
              <option value="">All industries</option>
              {industries.map((i) => <option key={i.name} value={i.name}>{i.name}</option>)}
            </AdminSelect>
          </div>
          <p className="my-3 text-xs text-slate-500">{filtered.length} of {useCases.length} use cases</p>
          <ul className="divide-y divide-slate-100">
            {filtered.map((u) => (
              <li key={u.id} className="flex items-center gap-3 py-3 text-sm">
                <span className="w-20 shrink-0 font-mono text-xs text-slate-400">{u.id}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium text-slate-900">{u.title}</span>
                  <span className="text-xs text-slate-500">{u.industry} · {u.dept} · {SOLUTION_STATUSES.find((s) => s.value === u.status)?.label}{u.published ? "" : " · Hidden"}{u.featured ? " · Featured" : ""}</span>
                </span>
                <button type="button" aria-label={`Edit ${u.id}`} className="rounded-lg border border-slate-200 p-2" onClick={() => setDraft(u)}><Pencil className="h-4 w-4" /></button>
                <button type="button" aria-label={`Delete ${u.id}`} className="rounded-lg border border-slate-200 p-2 text-rose-600" disabled={busy} onClick={() => window.confirm(`Delete ${u.id}? This cannot be undone.`) && void run(async () => { await call(`/api/admin/solutions/${encodeURIComponent(u.id)}`, "DELETE"); await load(); }, "Deleted")}><Trash2 className="h-4 w-4" /></button>
              </li>
            ))}
          </ul>
        </AdminCard>
      ) : (
        <AdminCard className="space-y-3 p-5">
          {industries.map((item, index) => (
            <div key={index} className="grid items-end gap-3 rounded-xl border border-slate-200 p-3 md:grid-cols-[1.3fr_1fr_1fr_auto]">
              <AdminInput label="Name" value={item.name} onChange={(e) => setRow(index, { name: e.target.value })} />
              <AdminInput label="Short name" value={item.shortName} onChange={(e) => setRow(index, { shortName: e.target.value })} />
              <IconSelect value={item.icon} onChange={(v) => setRow(index, { icon: v })} />
              <div className="flex items-center gap-2 pb-3 text-slate-500">
                <label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={item.visible} onChange={(e) => setRow(index, { visible: e.target.checked })} /> Show</label>
                <button type="button" aria-label="Move up" onClick={() => moveRow(index, index - 1)}><ArrowUp className="h-4 w-4" /></button>
                <button type="button" aria-label="Move down" onClick={() => moveRow(index, index + 1)}><ArrowDown className="h-4 w-4" /></button>
                <button type="button" aria-label="Remove industry" onClick={() => setIndustries(industries.filter((_, i) => i !== index))}><Trash2 className="h-4 w-4" /></button>
              </div>
            </div>
          ))}
          <div className="flex gap-2">
            <AdminButton variant="secondary" onClick={() => setIndustries([...industries, { name: "", shortName: "", icon: "ti-building-bank", sortOrder: 0, visible: true }])}><Plus className="mr-1 h-4 w-4" /> Add industry</AdminButton>
            <AdminButton disabled={busy} onClick={() => void run(async () => { await call("/api/admin/solutions/industries", "PUT", { industries }); await load(); }, "Industries saved")}>Save industries</AdminButton>
          </div>
        </AdminCard>
      )}
    </div>
  );
}
