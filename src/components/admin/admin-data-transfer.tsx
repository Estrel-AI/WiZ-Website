"use client";

import { useState } from "react";
import { Download, Upload } from "lucide-react";
import { useAdminToast } from "@/src/components/admin/admin-toast";

const button = "inline-flex h-10 cursor-pointer items-center gap-2 rounded-[12px] border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50";

export function DataTransfer({ table, label, onDone }: { table: "use-cases" | "industries" | "connectors"; label: string; onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const { showToast } = useAdminToast();

  const upload = async (file: File) => {
    setBusy(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const response = await fetch(`/api/admin/data/${table}`, { method: "POST", body: form });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message);
      showToast({ title: "Upload complete", description: `${payload.data.added} added, ${payload.data.updated} updated.`, tone: "success" });
      onDone();
    } catch (error) {
      showToast({ title: "Upload failed", description: error instanceof Error ? error.message : "Try again.", tone: "error" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <a className={button} href={`/api/admin/data/${table}`} download><Download className="h-4 w-4" />Download {label}</a>
      <label className={button}>
        <Upload className="h-4 w-4" />{busy ? "Uploading..." : `Upload ${label}`}
        <input type="file" accept=".csv,text/csv" className="sr-only" disabled={busy} onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; if (file) void upload(file); }} />
      </label>
    </div>
  );
}
