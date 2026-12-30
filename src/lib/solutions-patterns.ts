// The same grouping the Solutions repository uses to pick a typical agent flow.
const PATTERNS = {
  complaint: {"today": "Requests arrive on many channels and are read, sorted and chased by hand.", "withWiiz": "Every request is captured, understood, prioritised and routed with a due time. Your team approves the reply.", "line": "Faster answers, fewer repeat issues", "measures": ["Time to first response", "Time to resolution", "Repeat complaints"]},
  document: {"today": "People open each document, retype fields and check them against rules and records.", "withWiiz": "Agents read, check and update systems. Your team reviews only the exceptions.", "line": "Your team handles only the exceptions", "measures": ["Processing time per document", "Share needing manual touch", "Rework and errors"]},
  monitor: {"today": "Risks surface late, after someone pulls evidence from several systems.", "withWiiz": "Activity is watched continuously and each alert arrives with its evidence. An analyst decides.", "line": "Risks spotted early, with the evidence ready", "measures": ["Time from signal to review", "Cases cleared per analyst", "False alerts"]},
  inspect: {"today": "Inspections rely on manual observation, with reports and work orders written afterwards.", "withWiiz": "Photos or video are analysed, findings graded and the report drafted on the spot. A supervisor reviews.", "line": "Inspections finished on the spot", "measures": ["Time per inspection", "Report turnaround", "Findings closed on time"]},
  recon: {"today": "Two sets of records are matched in spreadsheets and mismatches are traced one by one.", "withWiiz": "Records are matched and each break is explained with a drafted fix. Your team approves.", "line": "Reconciliation in minutes, not days", "measures": ["Time to close", "Unmatched items", "Ageing of breaks"]},
  sales: {"today": "Signals sit in different systems and follow-ups depend on who remembers.", "withWiiz": "Opportunities are scored and followed up on time. Your salesperson takes the best ones.", "line": "No follow-up missed", "measures": ["Response time to leads", "Conversion rate", "Follow-ups completed"]},
  knowledge: {"today": "Staff and customers search several places or wait for an expert.", "withWiiz": "Answers come from approved sources, with references. Experts handle the hard cases.", "line": "Consistent answers from your own documents", "measures": ["Time to answer", "Questions resolved without an expert", "Answer accuracy"]},
  report: {"today": "Analysts collect data and assemble packs by hand, so decisions wait.", "withWiiz": "Data is gathered, changes explained and the pack drafted. A manager signs off.", "line": "Decision-ready reports without the manual work", "measures": ["Time to produce a pack", "Data freshness", "Analyst hours"]},
  approval: {"today": "Applications move between desks while completeness and rules are checked by hand.", "withWiiz": "Completeness and rules are checked and a recommendation is prepared with reasons. Your officer decides.", "line": "Faster, consistent decisions with reasons recorded", "measures": ["Turnaround time", "Returned for missing items", "Decisions with full rationale"]},
} as const;

const RULES: [keyof typeof PATTERNS, RegExp][] = [
  ["complaint", /complain|grievance|dispute|feedback|escalat|service request|helpdesk|ticket|support/],
  ["monitor", /aml|fraud|monitor|warning|risk|sanction|surveil|alert|anomal|covenant|liquidity|delinquen/],
  ["inspect", /inspect|defect|damage|vision|quality|safety|ppe|condition/],
  ["recon", /reconcil|matching|gst|ledger/],
  ["sales", /lead|sales|campaign|upsell|cross-sell|conversion|booking|admission|marketing|offer|recommendation|opportunit|churn|pipeline|rfp|proposal/],
  ["knowledge", /knowledge|assistant|query|faq|policy|sop|search|chatbot|advisor|helpdesk|copilot/],
  ["report", /report|dashboard|analytic|kpi|insight|forecast|planning|intelligence|analysis|note/],
  ["approval", /approv|permit|licen|onboard|application|underwrit|credit|loan|claim|kyc|tender|bid|deviation|routing|evaluation/],
  ["document", /invoice|document|extract|contract|lease|claim|order|payment|expense|file|record|summar/],
];

export function patternFor(useCase: { title: string; dept: string; area: string; kind?: string }) {
  const text = `${useCase.title} ${useCase.dept} ${useCase.area}`.toLowerCase();
  if (useCase.kind && useCase.kind in PATTERNS) return PATTERNS[useCase.kind as keyof typeof PATTERNS];
  return PATTERNS[RULES.find(([, rule]) => rule.test(text))?.[0] ?? "document"];
}
