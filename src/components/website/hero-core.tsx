"use client";

import { useSiteText } from "@/src/components/website/site-text";

const TONES = ["#f59e0b", "#f05a28", "#d0118a", "#7c3aed", "#2b57c4"];
const Y = [28, 89, 150, 211, 272];

/** Banner visual: your systems in, outcomes out, controls above and models below. Words are editable in Page Text. */
export default function HeroCore() {
  const tx = useSiteText();
  const systems = [tx("flow.sys1", "ERP"), tx("flow.sys2", "CRM"), tx("flow.sys3", "Documents"), tx("flow.sys4", "Email and chat"), tx("flow.sys5", "Data lake")];
  const outcomes = [tx("flow.out1", "Faster decisions"), tx("flow.out2", "Cases closed"), tx("flow.out3", "Reports ready"), tx("flow.out4", "Exceptions flagged"), tx("flow.out5", "Records updated")];
  const controls = [tx("flow.ctl1", "Guardrails"), tx("flow.ctl2", "Human approval"), tx("flow.ctl3", "Access"), tx("flow.ctl4", "Audit trail"), tx("flow.ctl5", "Cost limits")];
  const models = [tx("flow.model1", "OpenAI"), tx("flow.model2", "Claude"), tx("flow.model3", "Gemini"), tx("flow.model4", "Llama"), tx("flow.model5", "Mistral"), tx("flow.model6", "Your own LLM")];

  const lines = [
    ...Y.map((y, i) => ({ d: `M152,${y} C215,${y} 200,150 280,150`, tone: TONES[i] })),
    ...Y.map((y, i) => ({ d: `M280,150 C360,150 345,${y} 408,${y}`, tone: TONES[i] })),
    ...[220, 280, 340].map((x, i) => ({ d: `M${x},0 C${x},60 280,50 280,150`, tone: "#1e4397", key: i })),
    ...[220, 280, 340].map((x) => ({ d: `M${x},300 C${x},240 280,250 280,150`, tone: "#f15b35" })),
  ];
  const band = (title: string, items: string[], kind: string) => (
    <div className={`wz-hflow-band wz-hflow-${kind}`}>
      <b>{title}</b>
      <ul>{items.map((item) => <li key={item}>{item}</li>)}</ul>
    </div>
  );
  const column = (title: string, items: string[], side: string) => (
    <ul className={`wz-hflow-side wz-hflow-${side}`} aria-label={title}>
      {items.map((item, i) => <li key={item} style={{ top: `${Y[i] / 3}%`, "--tone": TONES[i] } as React.CSSProperties}>{item}</li>)}
    </ul>
  );

  return (
    <figure className="wz-hflow" aria-label={tx("flow.label", "Your systems connect through WiiZ to business outcomes, with AI controls above and AI models below")}>
      {band(tx("flow.controls", "AI Controls"), controls, "top")}
      <div className="wz-hflow-mid">
        <svg viewBox="0 0 560 300" preserveAspectRatio="none" aria-hidden>
          {lines.map((line, i) => (
            <g key={i} fill="none" stroke={line.tone} strokeLinecap="round">
              <path d={line.d} strokeOpacity="0.28" strokeWidth="1.25" />
              <path d={line.d} pathLength={100} strokeWidth="3" className="wz-hflow-pulse" style={{ animationDelay: `-${(i * 0.73) % 3.2}s`, animationDirection: i >= 5 && i < 10 ? "normal" : undefined }} />
            </g>
          ))}
        </svg>
        {column(tx("flow.systems", "Your systems"), systems, "left")}
        <div className="wz-hflow-core">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/icon-light.jpg" alt="WiiZ" />
        </div>
        {column(tx("flow.outcomes", "Outcomes"), outcomes, "right")}
      </div>
      {band(tx("flow.models", "AI Models"), models, "bottom")}
    </figure>
  );
}
