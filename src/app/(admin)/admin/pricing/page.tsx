"use client";

import { Eye, EyeOff, Pencil, Plus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AdminCard,
  AdminButton,
  EmptyState,
  AdminInput,
  AdminSelect,
  AdminTableToolbar,
  AdminTextarea,
  ConfirmDialog,
  InlineLoader,
  LoadingSkeleton,
  Modal,
  SearchField,
  SectionHeader,
  StatusPill,
} from "@/src/components/admin/admin-ui";
import { useAdminToast } from "@/src/components/admin/admin-toast";
import { normalizePlanFeatures, parsePlanFeatures } from "@/src/lib/plan-features";
import type { ApiResponse, ListData, PlanRow } from "@/src/types/admin-api";

type PlanListFilter = "all" | "visible" | "hidden";

type PricingCardType = "developer" | "business" | "enterprise_custom";

type PlanForm = {
  id: number;
  cardType: PricingCardType;
  monthlyPlanCode: string;
  annualPlanCode: string;
  displayOrder: number;
  shortDescription: string;
  show: boolean;
  isDeveloper: boolean;
  isBusiness: boolean;
};

type PlanListFields = {
  highlightedFeatures: string[];
  features: string[];
};

function emptyForm(cardType: PricingCardType = "developer"): PlanForm {
  return {
    id: 0,
    cardType,
    monthlyPlanCode: "",
    annualPlanCode: "",
    displayOrder: 0,
    shortDescription: "",
    // Developer plans are hidden by default; business and enterprise are visible
    show: cardType !== "developer",
    isDeveloper: cardType === "developer",
    isBusiness: cardType === "business",
  };
}

const CARD_TYPE_META: Record<PricingCardType, { title: string; subtitle: string }> = {
  developer: { title: "WiiZ For Developer", subtitle: "Solo builders and small teams shipping with agentic AI." },
  business: { title: "WiiZ For Business", subtitle: "Growing teams that need shared execution capacity." },
  enterprise_custom: { title: "WiiZ Enterprise", subtitle: "Custom volume, custom terms — priced on request." },
};

const CARD_TYPE_ORDER: PricingCardType[] = ["developer", "business", "enterprise_custom"];

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

// Prices come from the payments API as either a number or a literal such as "Custom".
type RemotePlan = {
  id: string;
  name: string;
  price: number | string;
  annualBilling: number | string | null;
  type: "plan" | "addon";
};

function toNumeric(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined || value === "") return null;
  const numeric = typeof value === "number" ? value : Number(value);
  return Number.isFinite(numeric) ? numeric : null;
}

function formatPlanPrice(value: number | string | null | undefined) {
  const numeric = toNumeric(value);
  if (numeric !== null) return numeric.toFixed(2);
  if (value === null || value === undefined || value === "") return "";
  return String(value);
}

// Monthly view: the plan's own display price.
function formatMonthlyPrice(plan: RemotePlan | undefined) {
  if (!plan) return null;
  return formatPlanPrice(plan.price);
}

// Annual view: per-month equivalent billed yearly, matching the public pricing page.
function formatAnnualPrice(plan: RemotePlan | undefined) {
  if (!plan) return null;
  const annual = toNumeric(plan.annualBilling);
  if (annual !== null) {
    const perMonth = Math.round((annual / 12) * 100) / 100;
    return { perMonth: perMonth.toFixed(2), billed: annual.toFixed(2) };
  }
  const price = formatPlanPrice(plan.price);
  return price ? { perMonth: price, billed: null } : null;
}

function featureItemsOrPlaceholder(items: string[] | null | undefined, emptyMessage: string) {
  const list = parsePlanFeatures(items);
  return list.length ? list : [emptyMessage];
}

function toEditableList(items: string[] | null | undefined) {
  const list = parsePlanFeatures(items);
  return list.length ? list : [""];
}

function PlanListEditor({
  label,
  emptyLabel,
  items,
  onChange,
}: {
  label: string;
  emptyLabel: string;
  items: string[];
  onChange: (nextItems: string[]) => void;
}) {
  const safeItems = items.length ? items : [""];

  function updateItem(index: number, value: string) {
    onChange(safeItems.map((item, itemIndex) => (itemIndex === index ? value : item)));
  }

  function addItem() {
    onChange([...safeItems, ""]);
  }

  function removeItem(index: number) {
    const nextItems = safeItems.filter((_, itemIndex) => itemIndex !== index);
    onChange(nextItems.length ? nextItems : [""]);
  }

  const filledCount = safeItems.filter((item) => item.trim()).length;

  return (
    <div className="rounded-[16px] border border-slate-200 bg-slate-50/70 p-4 md:p-5">
      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <h4 className="text-sm font-semibold text-slate-950">{label}</h4>
        </div>
        <div className="flex items-center gap-3">
          <span className="rounded-full bg-white px-3 py-1 text-xs font-medium text-slate-500">
            {filledCount} item{filledCount === 1 ? "" : "s"}
          </span>
          <AdminButton variant="secondary" onClick={addItem}>
            <Plus className="mr-2 h-4 w-4" />
            Add More
          </AdminButton>
        </div>
      </div>

      <div className="space-y-3">
        {safeItems.map((item, index) => (
          <div key={`${label}-${index}`} className="flex items-start gap-3 rounded-[14px] border border-slate-200 bg-white p-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-sm font-semibold text-slate-600">
              {index + 1}
            </div>
            <div className="flex-1">
              <AdminInput
                label={safeItems.length === 1 ? emptyLabel : `${emptyLabel} ${index + 1}`}
                value={item}
                onChange={(event) => updateItem(index, event.target.value)}
                placeholder={`Enter ${emptyLabel.toLowerCase()}`}
              />
            </div>
            {safeItems.length > 1 ? (
              <AdminButton
                variant="ghost"
                className="mt-7 h-[46px] px-3 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                onClick={() => removeItem(index)}
                aria-label={`Remove ${label} item ${index + 1}`}
              >
                <Trash2 className="h-4 w-4 text-rose-600" />
              </AdminButton>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}

function PlanCodePanel({
  period,
  planCode,
  remotePlan,
  loading,
}: {
  period: "Monthly" | "Annually";
  planCode: string | null;
  remotePlan?: RemotePlan;
  loading: boolean;
}) {
  const code = planCode?.trim() || "";
  const upper = code.toUpperCase();
  const resolved = remotePlan ?? undefined;

  const priceLabel = period === "Monthly" ? formatMonthlyPrice(resolved) : null;
  const annual = period === "Annually" ? formatAnnualPrice(resolved) : null;

  return (
    <div className="flex min-w-0 flex-col rounded-[14px] border border-white/10 bg-white/[0.04] p-3.5">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/55">{period}</span>
        {!code ? (
          <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-white/50">Not set</span>
        ) : resolved ? (
          <span className="rounded-full bg-emerald-400/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">Matched</span>
        ) : (
          <span className="rounded-full bg-amber-400/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
            {loading ? "Loading…" : "No price"}
          </span>
        )}
      </div>

      <code className="mb-2.5 block break-all rounded-lg bg-black/25 px-2 py-1.5 font-mono text-[11px] leading-4 text-white/85">
        {code || "—"}
      </code>

      {period === "Monthly" ? (
        <p className="text-lg font-bold text-white">
          {priceLabel ? `$${priceLabel}` : "—"}
          {priceLabel ? <span className="ml-1 text-xs font-medium text-white/50">/mo</span> : null}
        </p>
      ) : annual ? (
        <div className="leading-tight">
          <p className="text-lg font-bold text-white">
            ${annual.perMonth}
            <span className="ml-1 text-xs font-medium text-white/50">/mo</span>
          </p>
          {annual.billed ? (
            <p className="mt-0.5 text-[11px] text-white/50">Billed ${annual.billed}/yr</p>
          ) : null}
        </div>
      ) : (
        <p className="text-lg font-bold text-white">—</p>
      )}
    </div>
  );
}

function PricingCardSlot({
  cardType,
  plan,
  remotePlanById,
  remotePlansLoading,
  onCreate,
  onEdit,
  onToggleVisibility,
  onDelete,
}: {
  cardType: PricingCardType;
  plan: PlanRow | null;
  remotePlanById: Map<string, RemotePlan>;
  remotePlansLoading: boolean;
  onCreate: () => void;
  onEdit: () => void;
  onToggleVisibility: () => void;
  onDelete: () => void;
}) {
  const meta = CARD_TYPE_META[cardType];

  const lookup = (code: string | null | undefined) => {
    const key = code?.trim().toUpperCase();
    return key ? remotePlanById.get(key) : undefined;
  };

  if (!plan) {
    const skeletonFeatureWidths = ["68%", "78%", "54%", "72%", "60%", "46%"];

    return (
      <div className="relative flex h-full flex-col rounded-[22px] border-2 border-dashed border-slate-300 bg-white p-6 shadow-[0_18px_45px_rgba(15,23,42,0.04)]">
        <div aria-hidden="true" className="pointer-events-none flex flex-1 select-none flex-col opacity-35">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-2.5">
              <div className="h-5 w-24 rounded-full bg-[var(--wz-blue)]/15" />
              <div className="h-6 w-48 max-w-full rounded-lg bg-slate-200/80" />
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <div className="h-7 w-20 rounded-full bg-slate-200/70" />
              <div className="h-9 w-9 rounded-[10px] bg-slate-200/70" />
              <div className="h-9 w-9 rounded-[10px] bg-slate-200/70" />
              <div className="h-9 w-9 rounded-[10px] bg-slate-200/70" />
            </div>
          </div>

          <div className="mb-4 space-y-2">
            <div className="h-3 w-full rounded-full bg-slate-200/70" />
            <div className="h-3 w-3/5 rounded-full bg-slate-200/60" />
          </div>

          <div className="mb-4 grid gap-3">
            {[0, 1].map((panelIndex) => (
              <div
                key={panelIndex}
                className="rounded-[14px] border border-slate-200/90 bg-slate-50/80 p-3.5"
              >
                <div className="mb-2.5 flex items-center justify-between gap-3">
                  <div className="h-2.5 w-16 rounded-full bg-slate-200/80" />
                  <div className="h-4 w-14 rounded-full bg-[var(--wz-blue)]/12" />
                </div>
                <div className="mb-2.5 h-4 w-40 max-w-full rounded-full bg-slate-300/70" />
                <div className="h-5 w-24 rounded-full bg-slate-200/80" />
              </div>
            ))}
          </div>

          <div className="mb-5 space-y-2.5">
            <div className="h-3 w-2/3 rounded-full bg-[var(--wz-blue)]/15" />
            <div className="h-3 w-1/2 rounded-full bg-[var(--wz-blue)]/12" />
          </div>

          <div className="mb-4 h-px w-full bg-slate-200/90" />
          <div className="mb-4 h-3 w-20 rounded-full bg-slate-200/80" />

          <div className="flex-1 space-y-3">
            {skeletonFeatureWidths.map((width, lineIndex) => (
              <div
                key={lineIndex}
                className="h-3 rounded-full bg-slate-200/70"
                style={{ width }}
              />
            ))}
          </div>

          <div className="mt-6 flex items-center justify-between gap-3 border-t border-slate-200/90 pt-4">
            <div className="h-2.5 w-24 rounded-full bg-slate-200/70" />
            <div className="h-2.5 w-20 rounded-full bg-slate-200/70" />
          </div>
        </div>

        <div className="absolute inset-0 flex items-center justify-center px-6">
          <button
            type="button"
            onClick={onCreate}
            aria-label={`Add plan for ${meta.title}`}
            className="group pointer-events-auto flex flex-col items-center gap-4 rounded-[26px] border border-dashed border-slate-300 bg-white px-14 py-10 shadow-[0_10px_30px_rgba(15,23,42,0.06)] transition-all duration-200 hover:border-[var(--wz-blue)]/55 hover:shadow-[0_16px_40px_rgba(30,67,152,0.16)] active:scale-[0.98]"
          >
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--wz-blue)]/10 text-[var(--wz-blue)] transition-all duration-200 group-hover:bg-[var(--wz-blue)] group-hover:text-white">
              <Plus className="h-7 w-7" />
            </span>
            <span className="text-sm font-bold uppercase tracking-[0.16em] text-slate-900 transition-colors duration-200 group-hover:text-[var(--wz-blue)]">
              Add Plan
            </span>
          </button>
        </div>
      </div>
    );
  }

  const monthlyCode = plan.monthlyPlanCode ?? plan.planCode;
  const annualCode = plan.annualPlanCode;

  return (
    <div className="flex h-full flex-col rounded-[22px] border border-white/10 bg-[linear-gradient(180deg,#2a0f1f_0%,#341126_100%)] p-4 shadow-[0_24px_60px_rgba(8,19,48,0.45)]">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <span className="rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white/70">
            {cardType === "enterprise_custom" ? "Custom" : cardType}
          </span>
          <h3 className="mt-2 text-lg font-semibold leading-6 text-white">{meta.title}</h3>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <StatusPill value={plan.show ? "visible" : "hidden"} />
          <button
            type="button"
            className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-white/12 bg-white/8 text-white/75 transition hover:border-white/20 hover:bg-white/12 hover:text-white"
            onClick={onToggleVisibility}
            aria-label={plan.show ? "Hide plan" : "Show plan"}
            title={plan.show ? "Hide" : "Show"}
          >
            {plan.show ? <EyeOff className="h-4 w-4 stroke-[1.9]" /> : <Eye className="h-4 w-4 stroke-[1.9]" />}
          </button>
          <button
            type="button"
            className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-blue-200 bg-white text-blue-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
            onClick={onEdit}
            aria-label="Edit plan"
            title="Edit Plan"
          >
            <Pencil className="h-4 w-4 stroke-[1.9]" />
          </button>
          <button
            type="button"
            className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-rose-200 bg-white text-rose-500 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600"
            onClick={onDelete}
            aria-label="Delete plan"
            title="Delete"
          >
            <Trash2 className="h-4 w-4 stroke-[1.9]" />
          </button>
        </div>
      </div>

      {plan.shortDescription ? (
        <p className="mb-4 text-sm leading-6 text-white/70">{plan.shortDescription}</p>
      ) : null}

      <div className="mb-4 grid gap-3">
        {cardType === "enterprise_custom" ? (
          <div className="flex flex-col rounded-[14px] border border-white/10 bg-white/[0.04] p-3.5">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/55">Pricing</span>
              <span className="rounded-full bg-[var(--wz-blue)]/35 px-2 py-0.5 text-[10px] font-semibold text-[var(--wz-accent)]">
                Quote based
              </span>
            </div>
            <p className="text-lg font-bold text-white">Custom</p>
            <div className="mt-2.5 inline-flex w-fit items-center gap-2 rounded-full bg-gradient-to-r from-[var(--wz-blue)] to-[var(--wz-blue-light)] px-4 py-1.5 text-xs font-semibold text-white">
              Contact Sales
            </div>
            <p className="mt-3 text-[11px] leading-4 text-white/50">
              Renders as <span className="font-semibold text-white/80">Custom</span> with a Contact Sales button — no
              plan code required.
            </p>
          </div>
        ) : (
          <>
            <PlanCodePanel
              period="Monthly"
              planCode={monthlyCode}
              remotePlan={lookup(monthlyCode)}
              loading={remotePlansLoading}
            />
            <PlanCodePanel
              period="Annually"
              planCode={annualCode}
              remotePlan={lookup(annualCode)}
              loading={remotePlansLoading}
            />
          </>
        )}
      </div>

      <div className="pricing-highlighted-preview mb-5">
        {featureItemsOrPlaceholder(plan.highlightedFeatures, "No highlighted features yet.").map((item, index) => (
          <div key={`highlight-${plan.id}-${index}`} className="pricing-highlighted-item">
            {item}
          </div>
        ))}
      </div>

      <div className="mb-4 h-px w-full bg-white/12" />
      <p className="mb-4 text-xs font-bold uppercase tracking-[0.14em] text-white/70">Features</p>
      <div className="pricing-feature-preview flex-1">
        {featureItemsOrPlaceholder(plan.features, "No features yet.").map((item, index) => (
          <div key={`feature-${plan.id}-${index}`} className="pricing-feature-item">
            {item}
          </div>
        ))}
      </div>

      <div className="mt-6 flex items-center justify-between gap-3 border-t border-white/8 pt-4">
        <span className="text-[11px] uppercase tracking-[0.12em] text-white/45">Updated {formatDate(plan.updatedAt)}</span>
        <span className="text-[11px] text-white/40">Admin pricing card</span>
      </div>
    </div>
  );
}

export default function AdminPricingPage() {
  return (
    <div className="space-y-8">
      <FrontendPlansTab />
    </div>
  );
}

function FrontendPlansTab() {
  const { showToast } = useAdminToast();
  const [rows, setRows] = useState<PlanRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<PlanListFilter>("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [form, setForm] = useState<PlanForm>(emptyForm());
  const [planListFields, setPlanListFields] = useState<PlanListFields>({
    highlightedFeatures: [""],
    features: [""],
  });
  const [remotePlans, setRemotePlans] = useState<RemotePlan[]>([]);
  const [remotePlansLoading, setRemotePlansLoading] = useState(false);
  const [remotePlansError, setRemotePlansError] = useState<string | null>(null);
  const requestRef = useRef<AbortController | null>(null);

  // Search + visibility filter apply to the grouped cards below.
  const visibleRows = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return rows.filter((row) => {
      if (filter === "visible" && !row.show) return false;
      if (filter === "hidden" && row.show) return false;
      if (!needle) return true;
      return [row.planCode, row.monthlyPlanCode, row.annualPlanCode, row.shortDescription]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(needle));
    });
  }, [rows, search, filter]);

  const filledCardTypes = useMemo(() => new Set(rows.map((row) => row.cardType)), [rows]);

  const nextAvailableCardType = useMemo<PricingCardType | null>(() => {
    return CARD_TYPE_ORDER.find((cardType) => !filledCardTypes.has(cardType)) ?? null;
  }, [filledCardTypes]);

  const remotePlanById = useMemo(() => {
    const map = new Map<string, RemotePlan>();
    for (const plan of remotePlans) {
      if (plan.type === "plan") map.set(plan.id.trim().toUpperCase(), plan);
    }
    return map;
  }, [remotePlans]);

  const loadRemotePlans = useCallback(async () => {
    setRemotePlansLoading(true);
    setRemotePlansError(null);
    try {
      const response = await fetch("/api/pricing/plans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = await response.json();
      if (!response.ok || data?.code !== 0) {
        throw new Error(data?.message || "Unable to load subscription plans.");
      }

      // Match the public pricing page priority: promotional_cost -> price -> recurring_price
      const mappedPlans = (data.plans || []).map((plan: { plan_code?: string; name?: string; price?: number | string; promotional_cost?: number | string; recurring_price?: number | string; annual_billing?: number | string | null }) => ({
        id: plan.plan_code || "",
        name: plan.name || plan.plan_code || "",
        price: plan.promotional_cost ?? plan.price ?? plan.recurring_price ?? 0,
        annualBilling: plan.annual_billing ?? null,
        type: "plan" as const,
      })).filter((plan: RemotePlan) => plan.id);
      const mappedAddons = (data.addons_packs || []).map((plan: { addon_code?: string; name?: string; price?: number | string; promotional_cost?: number | string }) => ({
        id: plan.addon_code || "",
        name: plan.name || plan.addon_code || "",
        price: plan.promotional_cost ?? plan.price ?? 0,
        annualBilling: null,
        type: "addon" as const,
      })).filter((plan: RemotePlan) => plan.id);
      setRemotePlans([...mappedPlans, ...mappedAddons]);
    } catch (error) {
      setRemotePlansError(error instanceof Error ? error.message : "Unable to load subscription plans.");
    } finally {
      setRemotePlansLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRemotePlans();
  }, [loadRemotePlans]);
  const loadPlans = useCallback(async (query: string, nextFilter: PlanListFilter) => {
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;
    setLoading(true);

    try {
      const response = await fetch("/api/admin/plans/list", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        signal: controller.signal,
        body: JSON.stringify({
          search: query.trim(),
          hide: nextFilter === "all" ? null : nextFilter === "hidden",
        }),
      });

      const payload = (await response.json()) as ApiResponse<ListData<PlanRow>>;
      if (!response.ok || !payload.success || !payload.data) {
        throw new Error(payload.error || payload.message || "Unable to load plans.");
      }

      setRows(payload.data.result);
    } catch (error) {
      if (controller.signal.aborted) {
        return;
      }

      showToast({
        tone: "error",
        title: "Unable to load plans",
        description: error instanceof Error ? error.message : "Please try again.",
      });
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }, [showToast]);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      void loadPlans(search, filter);
    }, 300);

    return () => {
      window.clearTimeout(timeout);
    };
  }, [filter, loadPlans, search]);

  useEffect(() => {
    return () => {
      requestRef.current?.abort();
    };
  }, []);

  function openCreate(cardType?: PricingCardType) {
    const targetType = cardType && !filledCardTypes.has(cardType)
      ? cardType
      : nextAvailableCardType ?? "developer";

    setForm(emptyForm(targetType));
    setPlanListFields({
      highlightedFeatures: [""],
      features: [""],
    });
    setModalOpen(true);
  }

  function openEdit(plan: PlanRow) {
    setForm({
      id: plan.id,
      cardType: plan.cardType,
      monthlyPlanCode: plan.monthlyPlanCode ?? "",
      annualPlanCode: plan.annualPlanCode ?? "",
      displayOrder: plan.displayOrder ?? 0,
      shortDescription: plan.shortDescription ?? "",
      show: plan.show,
      isDeveloper: plan.isDeveloper,
      isBusiness: plan.isBusiness,
    });
    setPlanListFields({
      highlightedFeatures: toEditableList(plan.highlightedFeatures),
      features: toEditableList(plan.features),
    });
    setModalOpen(true);
  }

  function updateListForm(key: keyof PlanListFields, items: string[]) {
    setPlanListFields((current) => ({
      ...current,
      [key]: items,
    }));
  }

  async function handleSave() {
    setSaving(true);
    try {
      const response = await fetch("/api/admin/plans/upsert", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          id: form.id,
          cardType: form.cardType,
          monthlyPlanCode: form.monthlyPlanCode.trim() || null,
          annualPlanCode: form.annualPlanCode.trim() || null,
          displayOrder: Number(form.displayOrder) || 0,
          shortDescription: form.shortDescription.trim() || null,
          highlightedFeatures: normalizePlanFeatures(planListFields.highlightedFeatures),
          features: normalizePlanFeatures(planListFields.features),
          show: form.show,
          isDeveloper: form.isDeveloper,
          isBusiness: form.isBusiness,
        }),
      });

      const payload = (await response.json()) as ApiResponse<{ id: number; action: "created" | "updated" }>;
      if (!response.ok || !payload.success) {
        throw new Error(payload.error || payload.message || "Unable to save plan.");
      }

      setModalOpen(false);
      setForm(emptyForm());
      setPlanListFields({
        highlightedFeatures: [""],
        features: [""],
      });
      showToast({
        tone: "success",
        title: form.id > 0 ? "Plan updated" : "Plan created",
        description: payload.message,
      });
      await loadPlans(search, filter);
    } catch (error) {
      showToast({
        tone: "error",
        title: "Unable to save plan",
        description: error instanceof Error ? error.message : "Please try again.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleVisibility(plan: PlanRow) {
    try {
      const response = await fetch(`/api/admin/plans/${plan.id}/visibility`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ show: !plan.show }),
      });

      const payload = (await response.json()) as ApiResponse<{ id: number; show: boolean }>;
      if (!response.ok || !payload.success) {
        throw new Error(payload.error || payload.message || "Unable to update plan visibility.");
      }

      setRows((current) =>
        current.map((item) => (item.id === plan.id ? { ...item, show: !plan.show } : item)),
      );
      showToast({
        tone: "success",
        title: !plan.show ? "Plan shown" : "Plan hidden",
        description: payload.message,
      });
    } catch (error) {
      showToast({
        tone: "error",
        title: "Unable to update visibility",
        description: error instanceof Error ? error.message : "Please try again.",
      });
    }
  }

  async function handleDelete() {
    if (!deleteId) {
      return;
    }

    try {
      const response = await fetch(`/api/admin/plans/${deleteId}`, {
        method: "DELETE",
        credentials: "include",
      });

      const payload = (await response.json()) as ApiResponse<{ deletedId: number }>;
      if (!response.ok || !payload.success) {
        throw new Error(payload.error || payload.message || "Unable to delete plan.");
      }

      setDeleteId(null);
      setRows((current) => current.filter((item) => item.id !== deleteId));
      showToast({
        tone: "success",
        title: "Plan deleted",
        description: payload.message,
      });
    } catch (error) {
      showToast({
        tone: "error",
        title: "Unable to delete plan",
        description: error instanceof Error ? error.message : "Please try again.",
      });
    }
  }

  return (
    <div className="space-y-8">
      <AdminCard className="overflow-hidden rounded-[10px] border border-slate-200/90 shadow-[0_18px_45px_rgba(15,23,42,0.06)]">
        <AdminTableToolbar
          search={
            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="min-w-0 flex-1">
                <SearchField value={search} onChange={setSearch} placeholder="Search plan code or feature content" />
              </div>
              <div className="sm:w-44">
                <AdminSelect label="" value={filter} onChange={(event) => setFilter(event.target.value as PlanListFilter)} className="h-11 py-0">
                  <option value="all">All Plans</option>
                  <option value="visible">Visible</option>
                  <option value="hidden">Hidden</option>
                </AdminSelect>
              </div>
            </div>
          }
          primaryAction={
            !loading && visibleRows.length > 0 ? null : (
              <AdminButton onClick={() => openCreate()}>
                <Plus className="mr-2 h-4 w-4" />
                Add Plan
              </AdminButton>
            )
          }
          secondaryActions={loading ? <InlineLoader label="Refreshing plans..." /> : null}
        />

        {loading ? <LoadingSkeleton rows={6} /> : null}

        {!loading && visibleRows.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No plans found"
              description="Create your first plan or adjust the current search and visibility filter."
            />
          </div>
        ) : null}

        {!loading && visibleRows.length > 0 ? (
          <div className="grid gap-6 p-6 xl:grid-cols-3">
            {CARD_TYPE_ORDER.map((cardType) => {
              const plan = visibleRows.find((row) => row.cardType === cardType) ?? null;
              return (
                <PricingCardSlot
                  key={cardType}
                  cardType={cardType}
                  plan={plan}
                  remotePlanById={remotePlanById}
                  remotePlansLoading={remotePlansLoading}
                  onCreate={() => openCreate(cardType)}
                  onEdit={() => plan && openEdit(plan)}
                  onToggleVisibility={() => plan && void handleToggleVisibility(plan)}
                  onDelete={() => plan && setDeleteId(plan.id)}
                />
              );
            })}
          </div>
        ) : null}
      </AdminCard>

      <Modal
        open={modalOpen}
        onClose={() => {
          if (saving) {
            return;
          }
          setModalOpen(false);
        }}
        title={form.id > 0 ? "Edit Plan" : "Add Plan"}
        description="Use database-backed pricing plans so the admin portal and frontend stay in sync."
        size="lg"
        right={
          <div
            role="radiogroup"
            aria-label="Card type"
            className="relative isolate flex w-[280px] rounded-full border border-[var(--wz-blue)]/20 bg-[var(--wz-blue)]/10 p-1"
          >
            <span
              aria-hidden="true"
              className={`absolute inset-y-1 left-1 z-0 w-[calc(33.333%-3px)] rounded-full bg-gradient-to-r from-[var(--wz-blue)] to-[var(--wz-blue-light)] shadow-[0_6px_16px_rgba(30,67,152,0.35)] transition-transform duration-300 ease-in-out ${
                form.cardType === "business"
                  ? "translate-x-full"
                  : form.cardType === "enterprise_custom"
                    ? "translate-x-[200%]"
                    : "translate-x-0"
              }`}
            />
            {([
              ["developer", "Developer"],
              ["business", "Business"],
              ["enterprise_custom", "Enterprise"],
            ] as const).map(([typeVal, label]) => (
              <button
                key={typeVal}
                type="button"
                role="radio"
                aria-checked={form.cardType === typeVal}
                aria-label={`${label} card type`}
                onClick={() => {
                  if (form.id === 0 && filledCardTypes.has(typeVal)) {
                    return;
                  }
                  setForm((current) => ({
                    ...current,
                    cardType: typeVal,
                    isDeveloper: typeVal === "developer",
                    isBusiness: typeVal === "business",
                    // Only seed the default when creating. Editing must never
                    // silently flip an existing plan's visibility.
                    show: current.id > 0 ? current.show : typeVal !== "developer",
                  }));
                }}
                className={`relative z-10 flex-1 rounded-full px-2 py-1.5 text-xs font-semibold transition-colors duration-200 ${
                  form.cardType === typeVal ? "text-white" : "text-[var(--wz-blue-deep)] hover:text-[var(--wz-blue)]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        }
        footer={
          <div className="flex items-center justify-end gap-3">
            <AdminButton variant="secondary" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancel
            </AdminButton>
            <AdminButton onClick={() => void handleSave()} disabled={saving}>
              {saving ? "Saving..." : form.id > 0 ? "Save Changes" : "Save Plan"}
            </AdminButton>
          </div>
        }
      >
        <div className="space-y-5">
          <div className="flex flex-col gap-4 rounded-[16px] border border-slate-200 bg-slate-50/70 p-4 md:p-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h4 className="text-sm font-semibold text-slate-950">Plan Codes</h4>
                <p className="text-xs text-slate-500">
                  Bind the monthly and annual plan codes pulled from the payments API. Prices below update live.
                </p>
              </div>
              <div className="h-11 flex items-center">
                <label className="flex h-full items-center justify-between gap-4 rounded-[14px] border border-slate-200 bg-white px-4 shadow-2xs">
                  <span className="text-xs font-semibold text-slate-800">Show Plan</span>
                  <button
                    type="button"
                    onClick={() => setForm((current) => ({ ...current, show: !current.show }))}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition shrink-0 ${form.show ? "bg-[var(--wz-blue)]" : "bg-slate-300"}`}
                    aria-pressed={form.show}
                  >
                    <span
                      className={`inline-block h-4 w-4 rounded-full bg-white transition ${form.show ? "translate-x-6" : "translate-x-1"}`}
                    />
                  </button>
                </label>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {([
                ["monthly", "Monthly Plan Code", form.monthlyPlanCode, "monthlyPlanCode"],
                ["annually", "Annual Plan Code", form.annualPlanCode, "annualPlanCode"],
              ] as const).map(([period, label, value, field]) => {
                const selected = remotePlans.find((p) => p.id === value);
                const annual = period === "annually" ? formatAnnualPrice(selected) : null;
                const monthly = period === "monthly" ? formatMonthlyPrice(selected) : null;

                return (
                  <div key={period} className="flex flex-col gap-2">
                    <AdminSelect
                      label={label}
                      value={value}
                      onChange={(event) => {
                        const nextValue = event.target.value;
                        setForm((current) => ({ ...current, [field]: nextValue }));
                      }}
                    >
                      <option value="">
                        {remotePlansLoading ? "Loading plans..." : `Select ${label}`}
                      </option>
                      {remotePlans.map((p) => (
                        <option key={`plan-${period}-${p.id}`} value={p.id}>
                          {p.name} — {p.id} (${formatPlanPrice(p.price)})
                        </option>
                      ))}
                      {!remotePlans.find((p) => p.id === value) && value ? (
                        <option value={value}>{value}</option>
                      ) : null}
                    </AdminSelect>

                    <div className="rounded-[14px] border border-slate-200 bg-white px-4 py-3 shadow-2xs">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                        {period === "monthly" ? "Customer pays" : "Per month, billed yearly"}
                      </p>
                      <p className="mt-1 text-lg font-bold text-slate-950">
                        {period === "monthly"
                          ? monthly
                            ? `$${monthly}/mo`
                            : "—"
                          : annual
                            ? `$${annual.perMonth}/mo`
                            : "—"}
                      </p>
                      {period === "annually" && annual?.billed ? (
                        <p className="mt-0.5 text-xs text-slate-500">${annual.billed} per year</p>
                      ) : null}
                      {value && !selected ? (
                        <p className="mt-0.5 text-xs text-amber-600">Plan code not found in payments API</p>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>

            {form.cardType === "enterprise_custom" ? (
              <p className="rounded-[14px] border border-slate-200 bg-white px-4 py-3 text-xs leading-5 text-slate-600">
                Enterprise renders as <span className="font-semibold text-slate-900">Custom</span> with a Contact Sales
                button — plan codes are optional here.
              </p>
            ) : null}
          </div>

          <AdminTextarea
            label="Short Description"
            value={form.shortDescription}
            onChange={(event) => setForm((current) => ({ ...current, shortDescription: event.target.value }))}
            placeholder="Brief summary shown on the pricing card."
            className="min-h-[110px]"
          />

          <PlanListEditor
            label="Highlighted Features"
            emptyLabel="Highlighted Feature"
            items={planListFields.highlightedFeatures}
            onChange={(items) => updateListForm("highlightedFeatures", items)}
          />

          <PlanListEditor
            label="Features"
            emptyLabel="Feature"
            items={planListFields.features}
            onChange={(items) => updateListForm("features", items)}
          />
        </div>
      </Modal>

      <ConfirmDialog
        open={deleteId !== null}
        onClose={() => setDeleteId(null)}
        onConfirm={() => void handleDelete()}
        title="Delete plan?"
        description="This will soft delete the plan and remove it from the active pricing list."
        confirmLabel="Delete"
      />

      <style jsx global>{`
        .pricing-highlighted-preview {
          display: flex;
          flex-direction: column;
          gap: 0.8rem;
        }

        .pricing-highlighted-item {
          position: relative;
          padding-left: 1.55rem;
          color: #FCAF17;
          font-size: 0.98rem;
          font-weight: 500;
          line-height: 1.45;
        }

        .pricing-highlighted-item::before {
          content: "⚡";
          position: absolute;
          left: 0;
          top: 0.02rem;
          color: #FCAF17;
          font-size: 0.92rem;
        }

        .pricing-feature-preview {
          display: flex;
          flex-direction: column;
          gap: 0.85rem;
        }

        .pricing-feature-item {
          position: relative;
          padding-left: 1.9rem;
          color: rgba(255, 255, 255, 0.9);
          font-size: 0.98rem;
          line-height: 1.45;
        }

        .pricing-feature-item::before {
          content: "";
          position: absolute;
          left: 0.22rem;
          top: 0.48rem;
          width: 0.5rem;
          height: 0.28rem;
          border-left: 2px solid #39e58f;
          border-bottom: 2px solid #39e58f;
          transform: rotate(-45deg);
        }
      `}</style>
    </div>
  );
}
