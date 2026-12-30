export type SolutionStep = { name: string; does: string; sample: string; human: boolean };
export type SolutionFlow = { trigger: string; steps: SolutionStep[]; outcome: string   /** Systems this use case could connect to, what to measure, and the sample records used by its demo. */
  systems?: string[];
  measures?: string[];
  records?: [string, string, string[][], string][];
  typical?: boolean;
};
export type SolutionStory = { headline: string; summary: string; title: string; label: string; place: string; icon: string; challenge?: string; value?: string };

export type SolutionUseCase = {
  id: string;
  industry: string;
  dept: string;
  title: string;
  status: string;
  customerLabel: string;
  subSegment: string;
  area: string;
  geo: string;
  alsoApplies: string;
  result: string;
  flow: SolutionFlow | null;
  featured: SolutionStory | null;
  published: boolean;
  sortOrder: number;
  /** Optional wording that replaces the typical "today" and "with WiiZ" text on the brief. */
  kind?: string;
  today?: string;
  withWiiz?: string;
};

export type SolutionIndustry = {
  name: string;
  shortName: string;
  icon: string;
  sortOrder: number;
  visible: boolean;
};

export const SOLUTION_STATUSES = [
  { value: "Production", label: "Live in production" },
  { value: "POC delivered", label: "Pilot delivered" },
  { value: "POC in progress", label: "Pilot running" },
  { value: "Proposal / pitched", label: "Proposed" },
  { value: "Demo ready", label: "Live demo" },
  { value: "Solution designed", label: "Designed" },
  { value: "Catalogue", label: "Idea" },
] as const;

export type LinkItem = { label: string; href: string };
export type IconText = { title: string; text: string };

export type Achievement = { visible: boolean; date: string; title: string; text: string; media: string; details: string; gallery: { media: string }[]; link: LinkItem };
export type ArchitectureBox = { title: string; chips: string[] };
export type ArchitectureStack = {
  sources: ArchitectureBox;
  layers: { name: string; note: string; chips: string[]; extraTitle: string; extra: string[]; sideBySide: boolean }[];
  outputs: ArchitectureBox;
  journey?: { at: string; text: string }[];
  bars: ArchitectureBox[];
};

export type PlatformContent = {
  banner: { picture: string; pictureAlt: string; layers: { level: string; name: string; text: string; items: string[] }[] };
  sections: { visible: boolean; visual: string; eyebrow: string; heading: string; subheading: string; cards: { title: string; points: string[] }[] }[];
  architecture: { visible: boolean; eyebrow: string; heading: string; subheading: string; stack: ArchitectureStack };
};

export type LandingContent = {
  achievements: { eyebrow: string; heading: string; subheading: string; layout: string; items: Achievement[] };
  sectionOrder: { key: string; visible: boolean }[];
  hero: { eyebrow: string; heading: string; highlight: string; subheading: string; primaryButton: LinkItem; secondaryButton: LinkItem; tertiaryButton: LinkItem };
  stats: { useCasesLabel: string; industriesLabel: string; liveLabel: string; pilotsLabel: string };
  outcomes: { eyebrow: string; heading: string; subheading: string; note: string; action: string };
  journey: { heading: string; steps: string[] };
  adoption: {
    eyebrow: string;
    heading: string;
    subheading: string;
    stages: { visible: boolean; tag: string; title: string; text: string; help: string; picture: string }[];
  };
  engine: { eyebrow: string; heading: string; subheading: string; picture: string; pictureAlt: string; caption: string; link: LinkItem; leadersTitle: string; leaders: string[]; layers: { title: string; tag: string; text: string; items: string[] }[]; systemsTitle: string; systems: string[]; banner: string };
  banking: { eyebrow: string; heading: string; text: string; points: string[]; link: LinkItem };
  highlightsHeading: string;
  manufacturing: { eyebrow: string; heading: string; text: string; points: string[]; link: LinkItem };
  government: { eyebrow: string; heading: string; text: string; points: string[]; link: LinkItem };
  healthcare: { eyebrow: string; heading: string; text: string; points: string[]; link: LinkItem };
  realEstate: { eyebrow: string; heading: string; text: string; points: string[]; link: LinkItem };
  industries: { heading: string; subheading: string };
  cta: { heading: string; text: string; primaryButton: LinkItem; secondaryButton: LinkItem };
};

export type BrandContent = {
  logo: string;
  footerLogo: string;
  logoAlt: string;
  colors: { navy: string; blue: string; blueBright: string; accent: string; orange: string; magenta: string };
  menu: { label: string; href: string; visible: boolean }[];
  type: { bodyFont: string; headingFont: string; textSize: string; h1: string; h2: string; h3: string; headingWeight: string };
  customCss: string;
};
export type ConnectorsContent = {
  visible: boolean;
  eyebrow: string;
  heading: string;
  subheading: string;
  note: string;
  moreLabel: string;
  groups: { title: string; items: { visible: boolean; name: string; image: string }[] }[];
};

/** The three stages shown to visitors. Each use case keeps its exact status, shown beside the stage. */
export const SOLUTION_STAGES = [
  { key: "ref", textKey: "solutions.stage.ref", label: "Reference case studies", statuses: ["Production", "Demo ready"] },
  { key: "dep", textKey: "solutions.stage.dep", label: "Pilot use cases", statuses: ["POC delivered", "POC in progress", "Proposal / pitched"] },
  { key: "idea", textKey: "solutions.stage.idea", label: "Ideated with customer", statuses: ["Solution designed", "Catalogue"] },
] as const;
