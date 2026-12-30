/** Groups use cases by the person who owns the problem, from each use case's team name. First match wins. */
export const ROLES: { key: string; label: string; asks: string; teams: RegExp }[] = [
  { key: "risk", label: "Risk, Compliance and Security", asks: "Policy, evidence, fraud and audit trails", teams: /risk|compliance(?!.*safety)|legal|fraud|financial crime|regulatory|security|privacy|credit|underwriting|lending|collections/i },
  { key: "finance", label: "Finance and Procurement", asks: "Reconciliation, spend and supplier work", teams: /finance|procurement|revenue/i },
  { key: "customer", label: "Customer and Citizen Experience", asks: "Requests, complaints and front-line service", teams: /customer|member service|front office|citizen|patient|student|admissions|^service$/i },
  { key: "sales", label: "Sales and Marketing", asks: "Leads, campaigns and pipeline", teams: /sales|marketing/i },
  { key: "tech", label: "Technology and Data", asks: "Engineering, IT and knowledge", teams: /\bit\b|engineering|knowledge|document/i },
  { key: "people", label: "People and HR", asks: "Hiring, onboarding and employee support", teams: /human resources|\bhr\b|employee/i },
  { key: "leadership", label: "Leadership and Strategy", asks: "Priorities, performance and decisions", teams: /management$|strategy|executive|projects/i },
  { key: "operations", label: "Operations and Field Teams", asks: "Inspections, maintenance, supply and delivery", teams: /.*/ },
];
export const roleOf = (team: string) => (ROLES.find((role) => role.teams.test(team)) ?? ROLES[ROLES.length - 1]).key;
