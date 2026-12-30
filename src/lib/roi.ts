/** WiiZ "Token Advantage": today's manual cost against agent AI cost plus people reviewing. Monthly figures, US dollars. */
export type RoiInput = { volume: number; hours: number; review: number; rate: number; inTokens: number; outTokens: number; inPrice: number; outPrice: number; monthHours: number };

// One person works about this many hours a month; used to turn hours into people.
export const HOURS_PER_PERSON = 160;

// The worked example (reconciliation exceptions) shown until the visitor types their own numbers.
export const ROI_EXAMPLE: RoiInput = { volume: 200, hours: 2, review: 0.25, rate: 30, monthHours: HOURS_PER_PERSON, inTokens: 150000, outTokens: 22000, inPrice: 3, outPrice: 15 };

export function roi(input: RoiInput) {
  const v = Object.fromEntries(Object.entries(input).map(([k, n]) => [k, Number.isFinite(n) && n > 0 ? n : 0])) as RoiInput;
  const current = v.volume * v.hours * v.rate;
  const ai = (v.volume * (v.inTokens * v.inPrice + v.outTokens * v.outPrice)) / 1_000_000;
  const next = ai + v.volume * v.review * v.rate;
  const hoursFreed = v.volume * (v.hours - v.review);
  return { v, current, ai, next, hoursFreed, net: current - next, yearly: (current - next) * 12, productivity: v.hours ? ((v.hours - v.review) / v.hours) * 100 : 0 };
}

export const money = (n: number) => `${n < 0 ? "-" : ""}$${Math.round(Math.abs(n)).toLocaleString("en-US")}`;
const num = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: n < 10 ? 2 : n < 100 ? 1 : 0 });

export const roiShown = (r: ReturnType<typeof roi>) => ({
  net: money(r.net), yearly: money(r.yearly), hoursFreed: num(r.hoursFreed),
  productivity: `${r.productivity.toFixed(1)}%`, current: money(r.current), next: money(r.next), ai: money(r.ai),
  people: num(r.v.monthHours ? (r.v.volume * r.v.hours) / r.v.monthHours : 0), peopleFreed: num(r.v.monthHours ? Math.max(0, r.hoursFreed) / r.v.monthHours : 0),
  monthHours: num(r.v.monthHours), volume: num(r.v.volume), hours: num(r.v.hours), review: num(r.v.review), rate: money(r.v.rate), totalHours: num(r.v.volume * r.v.hours),
  inTokens: num(r.v.inTokens), outTokens: num(r.v.outTokens), inPrice: `$${r.v.inPrice}`, outPrice: `$${r.v.outPrice}`,
  aiCase: `$${(r.v.volume ? r.ai / r.v.volume : 0).toFixed(2)}`, reviewCost: money(r.next - r.ai),
});
