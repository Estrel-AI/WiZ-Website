import template from "@/src/data/solutions/template.json";
import { patternFor } from "@/src/lib/solutions-patterns";
import { customCss, themeCss } from "@/src/lib/site-theme";
import siteText from "@/src/data/site-text.json";
import icons from "@/src/data/solutions/icons.json";
import { SOLUTION_STAGES, SOLUTION_STATUSES, type BrandContent, type SolutionIndustry, type SolutionUseCase } from "@/src/types/site";

const escapeHtml = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Page Text can land inside a quoted string in the page script, so quotes and line breaks must not end it.
const inScript = (value: string) =>
  escapeHtml(value).replace(/'/g, "&#39;").replace(/`/g, "&#96;").replace(/\$/g, "&#36;").replace(/\\/g, "&#92;").replace(/[\r\n\u2028\u2029]+/g, " ");

// Safe to place inside an inline <script>.
const json = (value: unknown) => JSON.stringify(value).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");

const icon = (name: string) => ((icons as string[]).includes(name) ? name : "ti-point");
const hex = (value: string, fallback: string) => (/^#[0-9a-fA-F]{6}$/.test(value) ? value : fallback);

export function renderSolutions(industries: SolutionIndustry[], useCases: SolutionUseCase[], brand: BrandContent, text: Record<string, string> = {}) {
  const statuses = new Set<string>(SOLUTION_STATUSES.map((s) => s.value));
  const order = new Map(industries.map((item, index) => [item.name, index]));
  const sorted = [...useCases].sort((a, b) => (order.get(a.industry) ?? 99) - (order.get(b.industry) ?? 99) || a.sortOrder - b.sortOrder);

  const rows = sorted.map((u) => [u.id, u.industry, u.dept, u.title, statuses.has(u.status) ? u.status : "Catalogue", u.customerLabel, u.subSegment, u.area, u.geo, u.alsoApplies, "", "", "", ""]);
  const results = Object.fromEntries(sorted.filter((u) => u.result).map((u) => [u.id, escapeHtml(u.result)]));
  const stories = sorted.flatMap((u) => u.featured ? [{ id: u.id, ic: icon(u.featured.icon), anon: u.featured.label, place: u.featured.place, big: u.featured.headline, sm: u.featured.summary, t: u.featured.title }] : []);
  const flows = Object.fromEntries(sorted.filter((u) => u.flow?.steps.length).map((u) => [u.id, {
    in: u.flow!.trigger,
    s: u.flow!.steps.map((step) => [step.name, step.does, step.sample, step.human ? 1 : 0, (step as { uses?: string[] }).uses ?? []]),
    out: u.flow!.outcome,
    sys: u.flow!.systems ?? [],
    rec: u.flow!.records ?? [],
    typ: u.flow!.typical ? 1 : 0,
  }]));

  const impact = Object.fromEntries(sorted.map((u) => {
    const pattern = patternFor(u);
    return [u.id, { t: u.today || u.featured?.challenge || pattern.today, w: u.withWiiz || pattern.withWiiz, m: u.flow?.measures?.length ? u.flow.measures : pattern.measures, k: u.kind || "", v: u.featured?.value || "" }];
  }));

  const values: Record<string, unknown> = {
    __WZ_IMPACT__: impact,
    __WZ_D__: rows,
    __WZ_OUT__: results,
    __WZ_STORIES__: stories,
    __WZ_F__: flows,
    __WZ_COUNT__: rows.length,
    __WZ_GROUPS__: SOLUTION_STAGES.map((s) => ({ key: s.key, label: text[s.textKey] || s.label, statuses: s.statuses })),
    __WZ_SHORT__: Object.fromEntries(industries.map((i) => [i.name, i.shortName || i.name])),
    __WZ_ICON__: Object.fromEntries(industries.map((i) => [i.name, icon(i.icon)])),
  };

  const c = brand.colors;
  // Colour the last words of each heading, including headings the page draws later.
  const colourHeads = `<script>(function(){function paint(){document.querySelectorAll('h1,h2').forEach(function(h){if(h.querySelector('*')||h.closest('dialog'))return;var w=h.textContent.trim().split(/\\s+/),n=w.length;if(n<2)return;var a=n>3?n-2:n-1,b=n,z=-1,f=-1;w.forEach(function(x,i){if(x.indexOf('WiiZ')>-1){z=i;if(f<0)f=i}});if(z>=a){if(z<n-1)a=z+1;else{a=0;b=Math.min(n>3?2:1,f)}}if(b<=a)return;var s=document.createElement('span');s.className='wz-hl';s.textContent=w.slice(a,b).join(' ');h.textContent=a?w.slice(0,a).join(' ')+' ':'';h.appendChild(s);if(b<n)h.appendChild(document.createTextNode(' '+w.slice(b).join(' ')))})}new MutationObserver(paint).observe(document.documentElement,{subtree:true,childList:true});addEventListener('DOMContentLoaded',paint)})()</script>`;
  const theme = `<style>${themeCss(brand)}:root{--navy:${hex(c.navy, "#0E1E45")};--blue:${hex(c.blue, "#1E4398")};--blue2:${hex(c.blueBright, "#2B57C4")};--warm:linear-gradient(90deg,${hex(c.accent, "#FCAF17")},${hex(c.orange, "#F05A28")} 55%,${hex(c.magenta, "#D11588")})}body,button,input,select{font-family:var(--wz-font)}h1,h2,h3{font-family:var(--wz-heading-font);text-transform:capitalize}h1{font-size:clamp(28px,4vw,var(--wz-h1,48px))!important;font-weight:var(--wz-heading-weight,700)!important}h2{font-size:clamp(22px,2.6vw,var(--wz-h2,36px))!important;font-weight:var(--wz-heading-weight,700)!important}h3{font-size:var(--wz-h3,18px)!important}@media(max-width:760px){.wznav{grid-template-columns:repeat(3,1fr)!important}}@media(min-width:761px) and (max-width:1100px){.wznav a{padding-left:8px!important;padding-right:8px!important}}.wz-hl,h1 em{font-style:normal;background:var(--warm);-webkit-background-clip:text;background-clip:text;color:transparent}
${customCss(brand)}</style>`;

  // One pass, so text typed in the CMS can never be read as a placeholder.
  let html = template.html;
  for (const [key, entry] of Object.entries(siteText)) {
    if (entry.page === "Solutions" && text[key]) for (const end of ["<", " <"]) html = html.split(`>${entry.text}${end}`).join(`>${inScript(text[key])}${end}`);
  }
  return html.replace("</head>", () => `${colourHeads}</head>`)
    .replace(/__WZ_(?:GROUPS|D|OUT|STORIES|F|SHORT|ICON|IMPACT|COUNT)__/g, (key) => json(values[key]))
    .replace("__WZ_MORE__", () => inScript(text["solutions.more"] || "and adding more"))
    .replace("</head>", () => `${theme}\n</head>`);
}
