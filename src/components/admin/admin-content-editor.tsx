"use client";

import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2, Upload } from "lucide-react";
import { AdminButton, AdminCard, AdminInput, AdminSelect, AdminTextarea, InlineLoader, SectionHeader } from "@/src/components/admin/admin-ui";
import { DataTransfer } from "@/src/components/admin/admin-data-transfer";
import { useAdminToast } from "@/src/components/admin/admin-toast";

type Json = string | boolean | Json[] | { [key: string]: Json };

const NAMES: Record<string, string> = {
  sectionOrder: "Sections: order and visibility",
  bfs: "Top highlights from industries",
  cta: "Closing call to action",
  href: "Link",
  stats: "Headline numbers (counted from Solutions)",
  outcomes: "Reference case studies (cards come from Solutions)",
  achievements: "Achievements and news",
  media: "Picture, video or YouTube link",
  details: "More information (shown in the pop-up)",
  gallery: "More pictures and videos (shown in the pop-up)",
  stack: "Architecture diagram",
  journey: "Request walkthrough, in order",
  at: "Happens in (a layer name, sources or outputs)",
  adoption: "Three stages of AI adoption",
  stages: "Stages",
  banner: "Banner picture",
  sections: "Agent types steps (shown on Solutions)",
  cards: "Cards",
  moreLabel: "Closing line (and many more)",
  pictureAlt: "Picture description",
  sources: "Bottom layer: enterprise data",
  outputs: "Bottom layer: integrations",
  layers: "Layers, top to bottom",
  bars: "Bottom bars",
  chips: "Labels",
  extra: "Second group of labels",
  extraTitle: "Second group title",
  sideBySide: "Place next to the neighbouring layer",
  type: "Fonts and sizes",
  bodyFont: "Text font",
  headingFont: "Heading font",
  textSize: "Base text size (14 to 18)",
  h1: "Page title size (32 to 72)",
  h2: "Section heading size (24 to 48)",
  h3: "Card heading size (16 to 28)",
  headingWeight: "Heading weight",
  customCss: "Custom CSS (website and Solutions page)",
  image: "Logo (optional)",
  groups: "Connector groups",
  banking: "Banking and Credit Unions",
  highlightsHeading: "Highlights heading",
  manufacturing: "Manufacturing",
  government: "Government",
  healthcare: "Healthcare",
  realEstate: "Real Estate",
  leadersTitle: "Leadership row title",
  systemsTitle: "Systems row title",
  menu: "Header menu",
  colors: "Brand colours",
  logo: "Header logo (link or path)",
  footerLogo: "Footer logo (link or path)",
};
const nameOf = (key: string) => NAMES[key] ?? key.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase());

/** A blank copy of an item, used when adding to a list. */
const blank = (value: Json): Json => {
  if (typeof value === "string") return "";
  if (typeof value === "boolean") return true;
  if (Array.isArray(value)) return [];
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, blank(v)]));
};

function Field({ name, value, onChange }: { name: string; value: Json; onChange: (next: Json) => void }) {
  if (typeof value === "boolean") {
    return (
      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} />
        {nameOf(name)}
      </label>
    );
  }
  if (typeof value === "string" && name === "customCss") return <AdminTextarea label={nameOf(name)} rows={10} spellCheck={false} value={value} onChange={(e) => onChange(e.target.value)} />;
  if (typeof value === "string" && (name === "bodyFont" || name === "headingFont" || name === "headingWeight")) {
    const options = name === "headingWeight" ? ["600", "700", "800"] : ["Inter", "Nunito", "System"];
    return (
      <AdminSelect label={nameOf(name)} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((option) => <option key={option} value={option}>{option}</option>)}
      </AdminSelect>
    );
  }
  if (typeof value === "string" && name === "picture") return <MediaField value={value} onChange={onChange} name="picture" />;
  if (typeof value === "string" && name === "image") return <MediaField value={value} onChange={onChange} name="image" />;
  if (typeof value === "string" && name === "media") return <MediaField value={value} onChange={onChange} />;
  if (typeof value === "string" && name === "visual") {
    return (
      <AdminSelect label="Picture style" value={value} onChange={(e) => onChange(e.target.value)}>
        {[["patterns", "Team pattern diagram"], ["stages", "Steps joined by arrows"], ["hub", "Hub with WiiZ in the middle"], ["loop", "Repeating cycle"], ["grid", "Icon cards"]].map(([key, text]) => <option key={key} value={key}>{text}</option>)}
      </AdminSelect>
    );
  }
  if (typeof value === "string" && name === "layout") {
    return (
      <AdminSelect label="Show as" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="carousel">Carousel</option>
        <option value="tiles">Tiles</option>
      </AdminSelect>
    );
  }
  if (typeof value === "string") {
    if (/^#[0-9a-f]{6}$/i.test(value)) {
      return (
        <label className="flex items-center gap-3 text-sm text-slate-700">
          <input type="color" value={value} onChange={(e) => onChange(e.target.value)} className="h-10 w-14 rounded border border-slate-200" />
          {nameOf(name)}
        </label>
      );
    }
    return value.length > 80 || ["text", "subheading", "details"].includes(name) ? (
      <AdminTextarea label={nameOf(name)} value={value} onChange={(e) => onChange(e.target.value)} />
    ) : (
      <AdminInput label={nameOf(name)} value={value} onChange={(e) => onChange(e.target.value)} />
    );
  }
  if (Array.isArray(value)) return <List name={name} items={value} onChange={onChange} />;
  return (
    <div className="space-y-3">
      {Object.entries(value).filter(([key]) => !("leadersTitle" in value && ["layers", "systems", "systemsTitle", "picture", "pictureAlt", "caption"].includes(key))).map(([key, item]) => (
        <Field key={key} name={key} value={item} onChange={(next) => onChange({ ...value, [key]: next })} />
      ))}
    </div>
  );
}

function MediaField({ value, onChange, name = "media" }: { value: string; onChange: (next: Json) => void; name?: string }) {
  const [busy, setBusy] = useState(false);
  const { showToast } = useAdminToast();

  const upload = async (file: File) => {
    setBusy(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const response = await fetch("/api/admin/site-media", { method: "POST", body: form });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message);
      onChange(payload.url);
      showToast({ title: "Uploaded", description: "Press Save to show it on the website.", tone: "success" });
    } catch (error) {
      showToast({ title: "Upload failed", description: error instanceof Error ? error.message : "Try again.", tone: "error" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2">
      {name === "media" || name === "picture" ? <MediaPreview value={value} /> : value ? <img src={value} alt="" className="h-10 w-auto rounded" /> : null}
      <AdminInput label={name === "picture" ? "Picture" : nameOf(name)} value={value} placeholder={name === "image" ? "Upload a logo, or leave empty" : name === "picture" ? "Upload a picture below" : "Paste a YouTube link, or upload below"} onChange={(e) => onChange(e.target.value)} />
      <label className="inline-flex cursor-pointer items-center gap-2 rounded-[12px] border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700">
        <Upload className="h-4 w-4" /> {busy ? "Uploading..." : name === "image" ? "Upload logo" : name === "picture" ? "Upload picture (5 MB)" : "Upload image (5 MB) or video (20 MB)"}
        <input type="file" className="sr-only" disabled={busy} accept={name !== "media" ? "image/jpeg,image/png,image/webp" : "image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm"} onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; if (file) void upload(file); }} />
      </label>
    </div>
  );
}

function MediaPreview({ value }: { value: string }) {
  const video = /(?:youtu\.be\/|v=|embed\/|shorts\/|live\/)([\w-]{11})/.exec(value)?.[1];
  const box = "h-28 w-48 rounded-lg border border-slate-200 object-cover";
  if (video) return <img src={`https://i.ytimg.com/vi/${video}/hqdefault.jpg`} alt="YouTube preview" className={box} />;
  if (/\.(mp4|webm)(\?.*)?$/i.test(value)) return <video src={value} preload="metadata" className={box} />;
  if (value) return <img src={value} alt="Current picture" className={box} />;
  return <div className="wz-grad-bg flex h-28 w-48 items-center justify-center rounded-lg px-3 text-center text-xs font-bold text-white">Orange tile shown until you add a picture</div>;
}

/** Used to add the first entry again if a list has been emptied. */
const EMPTY_ITEMS: Record<string, Json> = {
  items: { visible: true, date: "", title: "", text: "", media: "", details: "", gallery: [], link: { label: "", href: "" } },
  gallery: { media: "" },
  journey: { at: "", text: "" },
  connectors: { visible: true, name: "", image: "" },
  chips: "",
  extra: "",
  points: "",
  cards: { title: "", points: [] },
  steps: "",
};

function List({ name, items, onChange }: { name: string; items: Json[]; onChange: (next: Json) => void }) {
  const fixed = name === "sectionOrder";
  const move = (from: number, to: number) => {
    if (to < 0 || to >= items.length) return;
    const next = [...items];
    next.splice(to, 0, ...next.splice(from, 1));
    onChange(next);
  };
  const icon = "rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-50";

  return (
    <fieldset className="space-y-2">
      <legend className="mb-1 text-xs font-semibold uppercase tracking-wider text-slate-500">{nameOf(name)}</legend>
      {items.map((item, index) => (
        <div key={index} className="flex items-start gap-2 rounded-xl border border-slate-200 bg-white p-3">
          <div className="min-w-0 flex-1">
            {fixed && typeof item === "object" && !Array.isArray(item) ? (
              <label className="flex items-center gap-2 text-sm font-medium text-slate-800">
                <input type="checkbox" checked={Boolean(item.visible)} onChange={(e) => onChange(items.map((x, i) => (i === index ? { ...item, visible: e.target.checked } : x)))} />
                Show {nameOf(String(item.key)).toLowerCase()}
              </label>
            ) : (
              <Field name={typeof item === "string" ? `Item ${index + 1}` : name} value={item} onChange={(next) => onChange(items.map((x, i) => (i === index ? next : x)))} />
            )}
          </div>
          <div className="flex shrink-0 gap-1">
            <button type="button" aria-label="Move up" className={icon} onClick={() => move(index, index - 1)}><ArrowUp className="h-4 w-4" /></button>
            <button type="button" aria-label="Move down" className={icon} onClick={() => move(index, index + 1)}><ArrowDown className="h-4 w-4" /></button>
            {fixed ? null : <button type="button" aria-label="Remove" className={icon} onClick={() => onChange(items.filter((_, i) => i !== index))}><Trash2 className="h-4 w-4" /></button>}
          </div>
        </div>
      ))}
      {fixed || (!items.length && !EMPTY_ITEMS[name]) ? null : (
        <button type="button" className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--wz-blue)]" onClick={() => onChange([...items, EMPTY_ITEMS[name] ?? blank(items[0])])}>
          <Plus className="h-4 w-4" /> Add
        </button>
      )}
    </fieldset>
  );
}

export function AdminContentEditor({ settingKey, title, description, previewHref }: { settingKey: "landing" | "brand" | "connectors" | "platform"; title: string; description: string; previewHref: string }) {
  const [data, setData] = useState<{ [key: string]: Json } | null>(null);
  const [saving, setSaving] = useState(false);
  const { showToast: pushToast } = useAdminToast();
  const url = `/api/admin/site-settings/${settingKey}`;

  const send = async (method: "GET" | "PUT" | "DELETE", body?: unknown) => {
    setSaving(method !== "GET");
    try {
      const response = await fetch(url, { method, cache: "no-store", headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message);
      setData(payload.data);
      if (method !== "GET") pushToast({ title: "Saved", description: "The website now shows your changes.", tone: "success" });
    } catch (error) {
      pushToast({ title: "Could not save or load", description: error instanceof Error ? error.message : "Try again.", tone: "error" });
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    void send("GET");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url]);

  if (!data) return <InlineLoader label="Loading..." />;

  return (
    <div>
      <SectionHeader
        title={title}
        description={description}
        action={
          <div className="flex flex-wrap gap-2">
            <a href={previewHref} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center rounded-[12px] border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700">View page</a>
            <AdminButton variant="secondary" disabled={saving} onClick={() => window.confirm("Replace all of this with the original content?") && void send("DELETE")}>Restore original</AdminButton>
            <AdminButton disabled={saving} onClick={() => void send("PUT", data)}>{saving ? "Saving..." : "Save"}</AdminButton>
          </div>
        }
      />
      {settingKey === "connectors" ? <div className="mb-4"><DataTransfer table="connectors" label="connectors" onDone={() => void send("GET")} /></div> : null}
      <div className="grid items-start gap-5 xl:grid-cols-2">
        {Object.entries(data).map(([key, value]) => (
          <AdminCard key={key} className="space-y-3 p-5">
            <h3 className="text-base font-bold text-slate-950">{nameOf(key)}</h3>
            <Field name={key} value={value} onChange={(next) => setData({ ...data, [key]: next })} />
          </AdminCard>
        ))}
      </div>
    </div>
  );
}
