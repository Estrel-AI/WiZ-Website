"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { useSiteText } from "@/src/components/website/site-text";
import { hl } from "@/src/components/website/hl";
import { ROLES, roleOf } from "@/src/lib/roles";
import { track } from "@/src/lib/track";

export type RoleCase = { id: string; title: string; team: string; industry: string; stage: string };

/** Pick a role on the left, as with industries, and see its use cases by stage. */
export default function RoleView({ cases, stages, open }: { cases: RoleCase[]; stages: { key: string; label: string }[]; open: (hash: string) => void }) {
  const t = useSiteText();
  const list = ROLES.map((role) => ({ ...role, cases: cases.filter((c) => roleOf(c.team) === role.key) })).filter((r) => r.cases.length);
  // Operations is the catch-all rule, but reads best first.
  list.sort((a, b) => Number(b.key === "operations") - Number(a.key === "operations"));
  const [picked, setPicked] = useState(list[0]?.key);

  return (
    <div className="mx-auto max-w-6xl">
      <p className="wz-eyebrow text-xs font-bold tracking-[0.08em] capitalize">{t("roles.eyebrow", "For your role")}</p>
      <h2 className="mt-1 text-3xl font-bold text-[var(--wz-navy)]">{hl(t("roles.heading", "Start from the work you own"))}</h2>
      <div className="mt-5 grid gap-5 md:grid-cols-[260px_1fr]">
        <div role="group" aria-label="Roles" className="grid grid-cols-2 content-start gap-2 md:grid-cols-1">
          {list.map((role) => (
            <button key={role.key} type="button" data-role={role.key} aria-pressed={picked === role.key}
              onClick={() => { setPicked(role.key); track("role_selected", { role: role.key }); }}
              className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-[var(--wz-line)] bg-white px-3 py-2.5 text-left text-sm font-semibold text-[var(--wz-navy)] aria-[pressed=true]:border-[var(--wz-navy)] aria-[pressed=true]:bg-[var(--wz-navy)] aria-[pressed=true]:text-white">
              {role.label}<span className="text-xs opacity-60">{role.cases.length}</span>
            </button>
          ))}
        </div>
        {list.map((role) => (
          <div key={role.key} data-rolepanel={role.key} hidden={picked !== role.key}>
            <p className="text-sm text-[var(--wz-mute)]">{role.asks}</p>
            {stages.map((stage) => {
              const rows = role.cases.filter((c) => c.stage === stage.key);
              return rows.length ? (
                <section key={stage.key} className="mt-4">
                  <h3 className="text-[var(--wz-navy)]">{stage.label} <span className="text-sm font-semibold text-[var(--wz-mute)]">{rows.length}</span></h3>
                  <ul className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {rows.map((c) => (
                      <li key={c.id}>
                        <a href={`/solutions#uc-${c.id}`} onClick={(e) => { e.preventDefault(); open(`#uc-${c.id}`); }} className="wz-frost flex h-full items-start justify-between gap-2 rounded-xl p-3">
                          <span><span className="block text-sm font-semibold leading-snug text-[var(--wz-navy)]">{c.title}</span><span className="mt-1 block text-xs text-[var(--wz-mute)]">{c.industry} · {c.team}</span></span>
                          <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-[var(--wz-blue2)]" />
                        </a>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null;
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
