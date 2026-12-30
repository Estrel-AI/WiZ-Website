"use client";

import { useEffect, useRef, useState } from "react";
import { Search } from "lucide-react";
import RoiCalculator from "@/src/components/website/roi-calculator";
import RoleView, { type RoleCase } from "@/src/components/website/role-view";
import { track } from "@/src/lib/track";
import PlatformExplorer from "@/src/components/website/platform-explorer";
import { useSiteText } from "@/src/components/website/site-text";
import type { PlatformContent } from "@/src/types/site";

/** Shows the repository, and the agent types view, keeping #industry / #uc / #run / #agents links in the page address. */
const OWN = ["#agents", "#role", "#roi"]; // views drawn by this page, not inside the frame

export default function SolutionsFrame({ sections, cases, stages }: { sections: PlatformContent["sections"]; cases: RoleCase[]; stages: { key: string; label: string }[] }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [view, setView] = useState("");
  const own = (hash: string) => (OWN.includes(hash) ? hash : "");
  const tx = useSiteText();
  const [detail, setDetail] = useState(false); // a single use case or its live demo
  const [tall, setTall] = useState<number | null>(null); // height of views that scroll with the page
  const isDetail = (hash: string) => /^#(uc|run)-/.test(hash);

  useEffect(() => {
    // A visit always starts on Solutions Home; Agent types opens only when it is picked.
    if (window.location.hash === "#agents") window.history.replaceState(null, "", "/solutions");
    setSrc(`/solutions/embed${own(window.location.hash) ? "" : window.location.hash}`);
    setDetail(isDetail(window.location.hash));
    setView(own(window.location.hash)); // links from Home open the calculator directly

    const fromAddress = () => {
      const hash = window.location.hash;
      setView(own(hash));
      setDetail(isDetail(hash));
      const inner = frame.current?.contentWindow;
      if (!own(hash) && inner && inner.location.hash !== hash) inner.location.hash = hash;
    };
    // "Solutions" in the menu always lands on the Solutions home, even from a view inside it.
    const toHome = (event: MouseEvent) => {
      if (!(event.target as HTMLElement).closest?.('a[href="/solutions"]')) return;
      setView("");
      setDetail(false);
      window.scrollTo(0, 0);
      const inner = frame.current?.contentWindow;
      if (inner) inner.location.hash = "";
    };
    window.addEventListener("hashchange", fromAddress);
    document.addEventListener("click", toHome);
    return () => {
      window.removeEventListener("hashchange", fromAddress);
      document.removeEventListener("click", toHome);
    };
  }, []);

  const followFrame = () => {
    const inner = frame.current?.contentWindow;
    const body = inner?.document.body;
    const fit = () => setTall(body?.classList.contains("flow") ? Math.ceil(body.getBoundingClientRect().height) : null);
    if (body) { new ResizeObserver(fit).observe(body); fit(); }
    inner?.addEventListener("hashchange", () => {
      const hash = inner.location.hash;
      setDetail(isDetail(hash));
      window.scrollTo(0, 0);
      window.requestAnimationFrame(fit);
      window.history.replaceState(null, "", `/solutions${hash}`);
      setView(own(hash));
      if (own(hash)) window.scrollTo(0, 0);
      track("solutions_view", { view: hash.slice(1, 60) || "home" });
    });
    let wait = 0;
    inner?.document.getElementById("q")?.addEventListener("input", (event) => {
      window.clearTimeout(wait);
      const query = (event.target as HTMLInputElement).value.trim();
      if (query.length > 2 && !query.includes("@")) wait = window.setTimeout(() => track("search", { search_term: query.slice(0, 60) }), 1200);
    });
  };

  const go = (hash: string) => {
    if (own(hash)) {
      setView(hash);
      window.history.replaceState(null, "", `/solutions${hash}`);
      window.scrollTo(0, 0);
      track("solutions_view", { view: hash.slice(1) });
    } else back(hash);
  };
  const back = (hash: string) => {
    setView("");
    setDetail(isDetail(hash));
    window.scrollTo(0, 0);
    window.history.replaceState(null, "", `/solutions${hash}`);
    const inner = frame.current?.contentWindow;
    if (inner) inner.location.hash = hash;
  };

  return (
    <>
      {view || !detail ? (
        <header data-sol-banner="" className="wz-lightbanner px-4 py-4 text-center md:py-5">
          <h2 className="!m-0 text-2xl font-bold text-[var(--wz-navy)] md:text-3xl">{tx("solutions.banner_title", "WiiZ Orchestrated Agentic AI")} <span className="wz-hl">{tx("solutions.banner_highlight", "Solutions")}</span></h2>
          <p className="mt-1 text-sm text-[var(--wz-mute)]">{tx("solutions.banner_line", "Use cases by industry, team and role.")}</p>
        </header>
      ) : null}
      {view ? (
        <section data-agents="" data-view={view} className="bg-white px-4 py-6">
          <div className="relative -mx-4 -mt-6 mb-6 flex flex-wrap items-center gap-2 px-2.5 py-2 after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-[linear-gradient(90deg,var(--wz-accent,#FCAF17),var(--wz-orange),var(--wz-magenta))] md:gap-4 md:px-5 md:py-2.5">
            <nav aria-label="Solutions" className="grid w-full grid-cols-3 gap-1.5 md:flex md:w-auto">
              {[["Home", ""], ["Industry map", "#map"], ["All use cases", "#search"], ["By role", "#role"], ["ROI calculator", "#roi"], ["Agent types", "#agents"]].map(([label, hash]) => (
                <button key={label} type="button" data-back={hash} aria-current={hash === view ? "page" : undefined} onClick={() => go(hash)} className="cursor-pointer rounded-[10px] border border-[var(--wz-line)] bg-white px-1 py-[7px] text-center text-xs font-semibold leading-tight text-[var(--wz-navy)] aria-[current=page]:border-[var(--wz-navy)] aria-[current=page]:bg-[var(--wz-navy)] aria-[current=page]:text-white md:rounded-full md:px-4 md:py-2 md:text-sm">{label}</button>
              ))}
            </nav>
            <button type="button" data-back="#search" onClick={() => back("#search")} className="flex w-full cursor-pointer items-center gap-2 rounded-xl border border-[var(--wz-line)] bg-[var(--wz-soft)] px-3.5 py-2.5 text-left text-sm text-[var(--wz-mute)] md:ml-auto md:w-80"><Search className="h-4 w-4" />{tx("solutions.search", "Search use cases")}</button>
          </div>
          {view === "#agents" ? <PlatformExplorer sections={sections} /> : view === "#roi" ? <div className="mx-auto max-w-6xl"><RoiCalculator /></div> : <RoleView cases={cases} stages={stages} open={back} />}
        </section>
      ) : null}
      <div style={tall ? { height: tall, minHeight: 0 } : undefined} className={`h-[calc(100dvh-64px)] min-h-[560px] w-full bg-white md:h-[calc(100dvh-72px)] lg:h-[calc(111.12dvh-72px)] ${view ? "hidden" : ""}`}>
        {src ? <iframe ref={frame} src={src} onLoad={followFrame} title="WiiZ solutions" className="h-full w-full border-0" /> : null}
      </div>
    </>
  );
}
