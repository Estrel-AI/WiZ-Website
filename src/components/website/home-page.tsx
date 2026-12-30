"use client";

import { hl } from "@/src/components/website/hl";
import Capabilities from "@/src/components/website/capabilities";
import PlatformLayers from "@/src/components/website/platform-layers";
import type { PlatformContent } from "@/src/types/site";

import { T, useSiteText } from "@/src/components/website/site-text";
import Image from "next/image";
import Link from "next/link";
import type {
  HeroSectionData,
  HomeFeatureHeader,
  HomeFeatureRow,
  HomeFaqRow,
  HomeTestimonialRow,
  HomeUseCaseHeader,
  HomeUseCasePublicRow,
  SectionHeaderData,
} from "@/src/types/admin-api";
import type { HomePageContent } from "@/src/types/admin-cms";
import { ComplianceChatbotPreview } from "@/src/components/website/compliance-chatbot-preview";
import { WEBSITE_CHATBOT_OPEN_EVENT } from "@/src/components/website/website-chatbot-iframe";
import WebsiteCtaButton, {
  resolveWebsiteCtaHref,
} from "@/src/components/website/website-cta-button";
import { TrustedBySection } from "@/src/components/website/trusted-by-section";
import {
  Activity,
  ArrowRight,
  Check,
  ChevronDown,
  CreditCard,
  ChartNoAxesColumnIncreasing,
  ClipboardList,
  Layers,
  Maximize2,
  Play,
  Plug,
  ShieldCheck,
  X,
} from "lucide-react";
import AOS from "aos";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { ReactNode } from "react";

import type { HomeAiAdoptionCardRow } from "@/src/types/admin-api";

const DEFAULT_HOME_SECTION_ORDER = [
  "HERO",
  "TRUSTED_BY",
  "FEATURES",
  "USE_CASES",
  "AI_ADOPTION",
  "OPERATIONALIZE",
  "TESTIMONIALS",
  "FAQS",
  "CTA",
];

type HomePageProps = {
  managedContent: HomePageContent;
  heroSection?: HeroSectionData | null;
  homeFeatures?: HomeFeatureRow[];
  homeFeatureHeader?: HomeFeatureHeader | null;
  homeUseCases?: HomeUseCasePublicRow[];
  homeUseCaseHeader?: HomeUseCaseHeader | null;
  homeTestimonialHeader?: SectionHeaderData | null;
  homeTestimonials?: HomeTestimonialRow[];
  homeFaqHeader?: SectionHeaderData | null;
  homeFaqs?: HomeFaqRow[];
  homeAiAdoptionHeader?: SectionHeaderData | null;
  homeAiAdoptionCards?: HomeAiAdoptionCardRow[];
  sectionOrder?: string[];
  connectors?: ReactNode;
  banner?: PlatformContent["banner"];
};

function getHeroMediaUrl(filepath: string | null) {
  if (!filepath) {
    return null;
  }

  const [folder, fileName] = filepath.split("/");
  if (!folder || !fileName) {
    return null;
  }

  return `/api/media/${folder}/${fileName}`;
}

function getFeatureMediaUrl(filepathOrUrl: string | null) {
  if (!filepathOrUrl) {
    return null;
  }

  // If the URL is an obsolete wiiz.it video asset, map to local video asset
  if (filepathOrUrl.includes("wiiz.it/assets/img/videos/")) {
    const lower = filepathOrUrl.toLowerCase();
    if (lower.includes("workflow")) {
      return "/api/assets/dummy_image/videos-home/workflow-builder.mp4";
    }
    if (lower.includes("guardrail")) {
      return "/api/assets/dummy_image/videos-home/guardrail.mp4";
    }
    if (lower.includes("mcp")) {
      return "/api/assets/dummy_image/videos-home/mcp.mp4";
    }
    return "/api/assets/dummy_image/videos-home/multi-agent.mp4";
  }

  if (filepathOrUrl.startsWith("/")) {
    return filepathOrUrl;
  }

  try {
    const parsed = new URL(filepathOrUrl);
    return ["http:", "https:"].includes(parsed.protocol) ? parsed.toString() : null;
  } catch {
    const [folder, fileName] = filepathOrUrl.split("/");
    if (!folder || !fileName) {
      return null;
    }

    return `/api/media/${folder}/${fileName}`;
  }
}

function isVideoMedia(path: string | null) {
  if (!path) {
    return false;
  }

  const cleanPath = path.split("?")[0].split("#")[0].toLowerCase();
  return (
    cleanPath.endsWith(".mp4") ||
    cleanPath.endsWith(".webm") ||
    cleanPath.endsWith(".mov") ||
    cleanPath.endsWith(".ogv")
  );
}

type ResolvedFeatureMedia =
  | { kind: "video"; src: string }
  | { kind: "embed"; src: string }
  | { kind: "image"; src: string };

function getYouTubeEmbedUrl(url: URL) {
  const host = url.hostname.toLowerCase();

  if (host.includes("youtu.be")) {
    const videoId = url.pathname.split("/").filter(Boolean)[0];
    return videoId ? `https://www.youtube.com/embed/${videoId}` : null;
  }

  if (host.includes("youtube.com")) {
    if (url.pathname.startsWith("/shorts/")) {
      const videoId = url.pathname.split("/")[2];
      return videoId ? `https://www.youtube.com/embed/${videoId}` : null;
    }

    if (url.pathname.startsWith("/embed/")) {
      return url.toString();
    }

    const videoId = url.searchParams.get("v");
    return videoId ? `https://www.youtube.com/embed/${videoId}` : null;
  }

  return null;
}

function getVimeoEmbedUrl(url: URL) {
  const host = url.hostname.toLowerCase();
  if (!host.includes("vimeo.com")) {
    return null;
  }

  if (url.pathname.startsWith("/video/")) {
    return `https://player.vimeo.com${url.pathname}`;
  }

  const videoId = url.pathname.split("/").filter(Boolean).find((segment) => /^\d+$/.test(segment));
  return videoId ? `https://player.vimeo.com/video/${videoId}` : null;
}

function getGoogleDriveFileId(url: URL) {
  const host = url.hostname.toLowerCase();
  if (!host.includes("drive.google.com")) {
    return null;
  }

  const pathMatch = url.pathname.match(/\/file\/d\/([^/]+)/);
  if (pathMatch?.[1]) {
    return pathMatch[1];
  }

  const searchId = url.searchParams.get("id");
  return searchId?.trim() || null;
}

function getGoogleDriveEmbedUrl(url: URL) {
  if (url.pathname.includes("/preview")) {
    return url.toString();
  }

  const fileId = getGoogleDriveFileId(url);
  return fileId ? `https://drive.google.com/file/d/${fileId}/preview` : null;
}

function getGoogleDriveImageUrl(url: URL) {
  const fileId = getGoogleDriveFileId(url);
  return fileId ? `https://drive.google.com/thumbnail?id=${fileId}&sz=w2000` : null;
}

function getLoomEmbedUrl(url: URL) {
  const host = url.hostname.toLowerCase();
  if (!host.includes("loom.com")) {
    return null;
  }

  if (url.pathname.startsWith("/embed/")) {
    return url.toString();
  }

  const videoId = url.pathname.split("/").filter(Boolean).pop();
  return videoId ? `https://www.loom.com/embed/${videoId}` : null;
}

function resolveFeatureMedia(mediaType: string | null, mediaUrl: string | null): ResolvedFeatureMedia | null {
  const resolvedUrl = getFeatureMediaUrl(mediaUrl);

  if (!resolvedUrl) {
    return null;
  }

  if (isVideoMedia(resolvedUrl)) {
    return { kind: "video", src: resolvedUrl };
  }

  if (mediaType !== "video") {
    try {
      const parsedUrl = new URL(resolvedUrl);
      const googleDriveEmbedUrl = getGoogleDriveEmbedUrl(parsedUrl);
      if (googleDriveEmbedUrl) {
        return { kind: "embed", src: googleDriveEmbedUrl };
      }

      return { kind: "image", src: getGoogleDriveImageUrl(parsedUrl) ?? resolvedUrl };
    } catch {
      return { kind: "image", src: resolvedUrl };
    }
  }

  try {
    const parsedUrl = new URL(resolvedUrl);
    const embedUrl =
      getYouTubeEmbedUrl(parsedUrl)
      ?? getVimeoEmbedUrl(parsedUrl)
      ?? getGoogleDriveEmbedUrl(parsedUrl)
      ?? getLoomEmbedUrl(parsedUrl)
      ?? resolvedUrl;

    return { kind: "embed", src: embedUrl };
  } catch {
    return { kind: "video", src: resolvedUrl };
  }
}

function stripHtml(value: string | null | undefined) {
  if (!value) {
    return "";
  }

  return value.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

const defaultServiceTabs = [
  {
    id: "tab-mcp",
    mobile: "Workflow Builder",
    desktop: "Workflow Builder",
    title: "No-Code Workflow Builder & Intent Studio",
    body: "Build agent workflows visually with clear intent definition and execution logic.",
    points: [
      "Drag-and-drop workflow design",
      "Intent configuration and flow logic",
      "Faster prototyping and deployment",
    ],
    icon: Check,
    video: "/api/assets/dummy_image/videos-home/workflow-builder.mp4",
  },
  {
    id: "tab-governance-ai",
    mobile: "Orchestration",
    desktop: "Orchestration",
    title: "Agent Orchestration Engine",
    body: "Coordinate multiple AI agents across enterprise workflows.",
    points: [
      "Multi-agent collaboration",
      "Task sequencing and orchestration",
      "Reliable workflow execution",
    ],
    icon: ShieldCheck,
    video: "/api/assets/dummy_image/videos-home/multi-agent.mp4",
  },
  {
    id: "tab-multimodal",
    mobile: "EvalOps",
    desktop: "EvalOps",
    title: "Built-in EvalOps & Monitoring",
    body: "Track, evaluate, and improve agent performance continuously.",
    points: [
      "Execution visibility",
      "Performance monitoring",
      "Built-in evaluation framework",
    ],
    icon: Layers,
  },
  {
    id: "tab-observability",
    mobile: "Guardrails",
    desktop: "Guardrails",
    title: "AI Governance Guardrails & Policy Enforcement",
    body: "Apply enterprise control across AI workflows and agent actions.",
    points: [
      "Policy enforcement",
      "Role-based access control",
      "Audit trails and compliance visibility",
    ],
    icon: Activity,
    video: "/api/assets/dummy_image/videos-home/guardrail.mp4",
  },
  {
    id: "tab-integrations",
    mobile: "MCP Integrations",
    desktop: "MCP Integration",
    title: "MCP Administration & Integrations",
    body: "Securely connect agents with enterprise systems through Model Context Protocol (MCP).",
    points: [
      "Centralized MCP management",
      "Secure access to tools, APIs, and databases",
      "Controlled enterprise data connectivity",
    ],
    icon: Plug,
    video: "/api/assets/dummy_image/videos-home/mcp.mp4",
  },
  {
    id: "tab-handling",
    mobile: "Multimodal",
    desktop: "Multimodal",
    title: "Multimodal Data Handling",
    body: "Enable agents to work across multiple data formats and enterprise content types.",
    points: [
      "Text and documents",
      "PDFs, images, and video",
      "Emails, databases, and APIs"

    ],
    icon: Activity,
  },
  {
    id: "tab-infra",
    mobile: "Deployment",
    desktop: "Deployment",
    title: "Flexible Deployment Infrastructure",
    body: "Deploy WiiZ based on enterprise infrastructure needs.",
    points: [
      "SaaS or self-hosted",
      "Private cloud or on-premise",
      "Air-gapped environments",
    ],
    icon: Activity,
  },
];

const testimonials = [
  {
    id: "card-1",
    name: "Sai Shruthi",
    role: "Agentic AI Developer",
    image: null,
    quote:
      "WiiZ has been instrumental in bridging the gap between AI capabilities and business applications. It supports practical implementation, making it easier to deliver scalable and impactful solutions.",
  },
  {
    id: "card-2",
    name: "Paarth",
    role: "AI Engineer",
    image: null,
    quote:
      "Using WiiZ has significantly improved the way I build and manage AI workflows. The platform is intuitive yet powerful, reducing manual effort and accelerating workflow development.",
  },
  {
    id: "card-3",
    name: "Gowtham Sai",
    role: "AI Engineer",
    image: null,
    quote:
      "WiiZ redefines the integration of automation and AI through a highly intuitive and scalable platform. It transformed complex concepts into efficient real-world workflows with speed and flexibility.",
  },
  {
    id: "card-4",
    name: "Aravind",
    role: "Software Engineer",
    image: null,
    quote:
      "WiiZ transforms the complexity of AI orchestration into an intuitive, streamlined process. It has been a significant catalyst in advancing my technical expertise and understanding of enterprise AI efficiency.",
  },
  {
    id: "card-5",
    name: "Ankur",
    role: "AI Engineer",
    image: null,
    quote:
      "WiiZ is a strong platform for building AI workflows in a clear and structured way. It simplifies complex automation while still allowing full control over how systems are designed.",
  },
];

const faqs = [
  {
    question: "What is WiiZ?",
    answer:
      "WiiZ is an Enterprise Agentic AI Operating System that enables organizations to design, orchestrate, govern, monitor, and scale AI agents from one unified platform.",
  },
  {
    question: "How is WiiZ different from traditional AI workflow platforms?",
    answer:
      "WiiZ goes beyond workflow tools by providing enterprise-grade AI orchestration, governance, observability, EvalOps, multi-agent coordination, and centralized AI operations in a single platform.",
  },
  {
    question: "Can WiiZ orchestrate multiple AI agents and models together?",
    answer:
      "Yes. WiiZ supports multi-agent orchestration and centralized provisioning across multiple LLMs, VLMs, enterprise systems, APIs, and workflows.",
  },
  {
    question: "Does WiiZ provide AI governance and compliance controls?",
    answer:
      "Yes. WiiZ includes enterprise governance capabilities such as policy enforcement, audit visibility, monitoring, guardrails, access control, and AI execution oversight.",
  },
  {
    question: "Can WiiZ work with existing enterprise systems?",
    answer:
      "Yes. WiiZ integrates with enterprise applications, APIs, databases, cloud platforms, and existing AI infrastructure through its orchestration and integration framework.",
  },
  {
    question: "Does WiiZ support on-premise or air-gapped deployments?",
    answer:
      "Yes. WiiZ supports SaaS, private cloud, on-premise, and air-gapped enterprise deployments for organizations with strict security and compliance requirements.",
  },
  {
    question: "What is EvalOps in WiiZ?",
    answer:
      "EvalOps continuously monitors AI workflows, agent performance, hallucinations, execution quality, and operational reliability to ensure trustworthy enterprise AI operations.",
  },
  {
    question: "Who is WiiZ designed for?",
    answer:
      "WiiZ is designed for enterprise business teams, AI engineering teams, IT governance teams, system integrators, and organizations scaling enterprise AI adoption.",
  },
  {
    question: "Does WiiZ require coding expertise?",
    answer:
      "No. WiiZ includes a no-code orchestration environment that allows teams to design and manage AI workflows visually while still supporting advanced extensibility for technical teams.",
  },
  {
    question: "Can WiiZ monitor AI usage and operational costs?",
    answer:
      "Yes. WiiZ provides centralized visibility into AI usage, token consumption, workflow execution, performance metrics, and operational insights across the enterprise.",
  },
  {
    question: "How does WiiZ help enterprises scale AI adoption?",
    answer:
      "WiiZ centralizes AI orchestration, governance, visibility, and operations, helping organizations move from fragmented AI experiments to scalable enterprise AI operations.",
  },
  {
    question: "Is WiiZ only for AI chatbots?",
    answer:
      "No. WiiZ supports enterprise AI workflows, autonomous agents, orchestration pipelines, multimodal AI operations, business process Agentification, and cross-system AI collaboration.",
  },
  {
    question: "What deployment models does WiiZ support?",
    answer:
      "WiiZ supports cloud, private tenant, hybrid, self-hosted, and enterprise on-premise deployments.",
  },
  {
    question: "Can WiiZ support enterprise security requirements?",
    answer:
      "Yes. WiiZ supports enterprise-grade security including RBAC, JWT authentication, audit logging, credential vaulting, governance controls, and policy enforcement.",
  },
  {
    question: "Why do enterprises need an AI Operating System?",
    answer:
      "As AI adoption grows, enterprises need centralized orchestration, governance, visibility, and operational control to manage AI agents securely and at scale. WiiZ provides that unified control layer.",
  },
];

const audienceCards = [
  {
    title: "Enterprise Business Teams",
    image: "/api/assets/dummy_image/Product_builder.jpg",
    desc: "Adopt AI confidently across your everyday business operations with visibility, governance, and measurable performance.",
    bullets: [
      "Difficulty moving AI from pilots to daily operations",
      "Limited visibility into AI performance and business impact",
      "Low confidence in scaling AI across teams and workflows",
    ],
    cta: "Book an Appointment",
    positive: false,
  },
  {
    title: "Enterprise IT & AI Governance",
    image: "/api/assets/dummy_image/Enterprice_it.jpg",
    desc: "Design, Deploy, Maintain centralized control, governance, security, and compliance across enterprise AI operations.",
    bullets: [
      "Shadow AI and unmanaged agents",
      "Lack of AI governance and observability",
      "Compliance, security, and audit risks",
    ],
    cta: "Book an Appointment",
    positive: true,
  },
  {
    title: "System Integrators & Partners",
    image: "/api/assets/dummy_image/system_integrator.jpg",
    desc: "Deliver enterprise AI transformation faster with a unified orchestration and governance platform.",
    bullets: [
      "Complex enterprise integrations",
      "Managing multi-client AI deployments",
      "Long implementation timelines",
    ],
    cta: "Partner with Us",
    positive: false,
  },
  {
    title: "Legacy Product Enhancement",
    image: "/api/assets/dummy_image/Ai_Team.jpg",
    desc: "Enhance your existing platforms with ease using the Embedded WiiZ Platform",
    bullets: [
      "Multi-agent orchestration complexity",
      "Integrating models, APIs, and enterprise systems",
      "Scaling AI workflows into production",
    ],
    cta: "Partner with Us",
    positive: true,
  },
];

const audienceCardCtaHrefMap: Record<string, string> = {
  "Start Free": "/register",
  "Book an Appointment": "/contact",
  "Partner with Us": "/partner",
};

function MissingArtwork({
  label,
  className = "",
}: {
  label: string;
  className?: string;
}) {
  return (
    <div
      className={`relative h-full w-full overflow-hidden bg-white ${className}`}>
      <div className="absolute inset-0 bg-[url('/images/texture.png')] bg-cover bg-center opacity-20" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
      <div className="relative z-10 flex h-full min-h-[260px] items-center justify-center p-8 text-center">
        <div>
          <div className="text-2xl font-bold text-[var(--wz-navy)]">{label}</div>
        </div>
      </div>
    </div>
  );
}

function WebsiteAuthorAvatar({
  name,
  image,
  className = "w-12 h-12 rounded-full border border-[var(--wz-line)] text-xs font-bold",
}: {
  name: string;
  image?: string | null;
  className?: string;
}) {
  const [imgError, setImgError] = useState(false);
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const initials = parts.length > 1 ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase() : parts[0]?.slice(0, 2).toUpperCase() || "U";

  useEffect(() => {
    setImgError(false);
  }, [image]);

  const nonCircularClassName = className.replace(/\brounded-full\b/g, "");

  if (!image || imgError) {
    return (
      <div className={`flex shrink-0 items-center justify-center rounded-full font-bold text-white shadow-md ${className} bg-[var(--wz-blue)]`}>
        {initials}
      </div>
    );
  }

  return (
    <img
      src={image}
      alt={name}
      onError={() => setImgError(true)}
      className={`shrink-0 object-cover ${nonCircularClassName}`}
    />
  );
}

type ServiceTab = {
  id: string;
  mobile: string;
  desktop: string;
  title: string;
  body: string;
  points: string[];
  icon: React.ComponentType<{ className?: string }>;
  mediaType: string | null;
  mediaUrl: string | null;
};

type FeatureVideoModalProps = {
  isOpen: boolean;
  onClose: () => void;
  media: {
    kind: "video" | "embed" | "image";
    src: string;
    title: string;
  } | null;
};

function FeatureVideoModal({ isOpen, onClose, media }: FeatureVideoModalProps) {
  const tx = useSiteText();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!mounted || !isOpen || !media) {
    return null;
  }

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-5 md:p-8 bg-black/85 backdrop-blur-md animate-in fade-in duration-200"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="feature-video-modal-title"
    >
      <div
        className="relative w-full max-w-4xl max-h-[92vh] bg-white border border-[var(--wz-line)] rounded-2xl overflow-hidden shadow-2xl flex flex-col my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with Title and Close Button */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 border-b border-[var(--wz-line)] bg-[var(--wz-soft)]">
          <div className="flex items-center gap-2.5 min-w-0 pr-4">
            <div className="w-2.5 h-2.5 rounded-full bg-secondary flex-shrink-0 animate-pulse" />
            <h3
              id="feature-video-modal-title"
              className="text-sm sm:text-base md:text-lg font-semibold text-[var(--wz-navy)] truncate"
            >
              {media.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 sm:p-2 rounded-full text-[var(--wz-mute)] hover:text-[var(--wz-blue)] hover:bg-[var(--wz-tint)] transition-colors focus:outline-none focus:ring-2 focus:ring-secondary cursor-pointer"
            aria-label={tx("platform.70d3a544", "Close modal")}
          >
            <X className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>
        </div>

        {/* Responsive Media Area */}
        <div className="relative w-full bg-black flex items-center justify-center aspect-video max-h-[75vh]">
          {media.kind === "video" ? (
            <video
              key={media.src}
              src={media.src}
              controls
              autoPlay
              playsInline
              className="w-full h-full object-contain"
            >
              <source src={media.src} type="video/mp4" /><T k="platform.05b27e33" d={"Your browser does not support the video tag."} /></video>
          ) : media.kind === "embed" ? (
            <iframe
              src={media.src.includes("?") ? `${media.src}&autoplay=1` : `${media.src}?autoplay=1`}
              title={media.title}
              className="w-full h-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
            />
          ) : (
            <img
              src={media.src}
              alt={media.title}
              className="w-full h-full object-contain"
            />
          )}
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}

export default function HomePage({
  managedContent,
  heroSection,
  homeFeatures = [],
  homeFeatureHeader = null,
  homeUseCases = [],
  homeUseCaseHeader = null,
  homeTestimonialHeader = null,
  homeTestimonials = [],
  homeFaqHeader = null,
  homeFaqs = [],
  homeAiAdoptionHeader = null,
  homeAiAdoptionCards = [],
  sectionOrder = DEFAULT_HOME_SECTION_ORDER,
  connectors,
  banner,
}: HomePageProps) {
  const tx = useSiteText();
  // The adoption section now lives on the home page.
  const orderedSections = (sectionOrder.length > 0 ? sectionOrder : DEFAULT_HOME_SECTION_ORDER).filter((key) => key !== "AI_ADOPTION");
  const hero = managedContent.hero;
  const activeTestimonials = homeTestimonials.length
    ? homeTestimonials.map((item) => ({
        id: `card-${item.id}`,
        name: item.name,
        role: item.role,
        image: item.image
          ? /^(testimonials|trusted-by|hero|blog|feature|impact)\//i.test(item.image)
            ? `/api/media/${item.image}`
            : item.image
          : null,
        quote: item.quote,
      }))
    : testimonials;
  const serviceTabs = useMemo(() => {
    return homeFeatures.length
      ? homeFeatures.map((feature) => {
          let mediaType = feature.mediaType;
          let mediaUrl = feature.mediaUrl;

          // Provide matching fallback video if mediaUrl is missing or points to legacy wiiz.it
          if (!mediaUrl || mediaUrl.includes("wiiz.it/assets/img/videos/")) {
            mediaType = "video";
            const lowerLabel = (feature.label + " " + feature.title).toLowerCase();
            if (lowerLabel.includes("workflow") || lowerLabel.includes("builder")) {
              mediaUrl = "/api/assets/dummy_image/videos-home/workflow-builder.mp4";
            } else if (lowerLabel.includes("guardrail")) {
              mediaUrl = "/api/assets/dummy_image/videos-home/guardrail.mp4";
            } else if (lowerLabel.includes("mcp") || lowerLabel.includes("integrat")) {
              mediaUrl = "/api/assets/dummy_image/videos-home/mcp.mp4";
            } else {
              mediaUrl = "/api/assets/dummy_image/videos-home/multi-agent.mp4";
            }
          }

          return {
            id: `feature-${feature.id}`,
            mobile: feature.label,
            desktop: feature.label,
            title: feature.title,
            body: feature.description ?? "",
            points: feature.features,
            icon: Check,
            mediaType,
            mediaUrl,
          };
        })
      : defaultServiceTabs.map((tab) => ({
          ...tab,
          mediaType: tab.video ? "video" : null,
          mediaUrl: tab.video ?? null,
        }));
  }, [homeFeatures]);
  const heroPrimaryButton =
    hero.buttons.find((button) => button.variant === "primary") ?? hero.buttons[0];
  const heroSecondaryButton =
    hero.buttons.find((button) => button.variant === "secondary") ?? hero.buttons[1];
  const heroBackgroundMedia = getHeroMediaUrl(heroSection?.filepath ?? null);
  const resolvedHeroHeading = heroSection?.heroHeading?.trim() || hero.heading;
  const resolvedHeroHighlight = heroSection?.highlightedHeading?.trim() || hero.highlightedText;
  const resolvedHeroDescription = heroSection?.shortDescription?.trim() || hero.subheading;
  const resolvedHeroButtonText = heroSection?.buttonText?.trim() || heroSecondaryButton?.label || "Get Started";
  const resolvedHeroButtonText2 = heroSection?.buttonText2?.trim() || heroPrimaryButton?.label || "Book Enterprise Demo";
  const resolvedHeroSecondaryHref = resolveWebsiteCtaHref(heroSecondaryButton?.href, "/register");
  const resolvedHeroPrimaryHref = resolveWebsiteCtaHref(heroPrimaryButton?.href, "/contact");
  const featuredHomeUseCase = homeUseCases[0] ?? null;
  const secondaryHomeUseCases = homeUseCases.slice(1, 3);
  const [playing, setPlaying] = useState<{ kind: "video" | "embed" | "image"; src: string; title: string } | null>(null);
  const testimonialLoopOffset = activeTestimonials.length * 2;
  // Limit duplication - only 3 copies needed for smooth looping
  const testimonialLoopItems = useMemo(() => {
    return [...activeTestimonials, ...activeTestimonials, ...activeTestimonials];
  }, [activeTestimonials]);
  const [activeTestimonial, setActiveTestimonial] = useState(
    testimonialLoopOffset,
  );
  const [mobileActiveTestimonial, setMobileActiveTestimonial] = useState(
    testimonialLoopOffset,
  );
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [showAllFaqs, setShowAllFaqs] = useState(false);
  const activeFaqs = homeFaqs.length
    ? homeFaqs.map((f) => ({ question: f.question, answer: f.answer }))
    : faqs;
  const visibleFaqs = showAllFaqs ? activeFaqs : activeFaqs.slice(0, 5);
  const testimonialTabsRef = useRef<HTMLDivElement | null>(null);
  const testimonialBtnRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const mobileTestimonialsRef = useRef<HTMLDivElement | null>(null);
  const mobileScrollTimeoutRef = useRef<number | null>(null);
  const mobileHasInitializedRef = useRef(false);
  const mobileIsSyncingRef = useRef(false);
  const currentTestimonial =
    activeTestimonials[activeTestimonial % activeTestimonials.length] ?? activeTestimonials[0];
  const currentMobileTestimonial =
    activeTestimonials[mobileActiveTestimonial % activeTestimonials.length] ?? activeTestimonials[0];

  useEffect(() => {
    AOS.init({ duration: 800, once: true, offset: 100, mirror: false });
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => {
      setActiveTestimonial((prev) => prev + 1);
      setMobileActiveTestimonial((prev) => prev + 1);
    }, 2500);
    return () => {
      window.clearInterval(id);
    };
  }, []);

  useEffect(() => {
    const container = testimonialTabsRef.current;
    const activeBtn = testimonialBtnRefs.current[activeTestimonial];
    if (!container || !activeBtn) return;
    container.scrollTo({
      left:
        activeBtn.offsetLeft -
        container.offsetWidth / 2 +
        activeBtn.offsetWidth / 2,
      behavior: "smooth",
    });
  }, [activeTestimonial]);

  useEffect(() => {
    const container = testimonialTabsRef.current;
    if (!container) return;

    const loopSize = testimonials.length;
    let resetIndex = activeTestimonial;

    if (activeTestimonial >= loopSize * 4) {
      resetIndex = activeTestimonial - loopSize;
    } else if (activeTestimonial < loopSize) {
      resetIndex = activeTestimonial + loopSize;
    }

    if (resetIndex === activeTestimonial) return;

    const resetBtn = testimonialBtnRefs.current[resetIndex];
    if (!resetBtn) return;

    window.requestAnimationFrame(() => {
      container.scrollTo({
        left:
          resetBtn.offsetLeft -
          container.offsetWidth / 2 +
          resetBtn.offsetWidth / 2,
        behavior: "auto",
      });
      setActiveTestimonial(resetIndex);
    });
  }, [activeTestimonial]);

  useEffect(() => {
    const container = mobileTestimonialsRef.current;
    if (!container || mobileHasInitializedRef.current) return;

    const initialCard = container.children[testimonialLoopOffset] as
      | HTMLElement
      | undefined;
    if (!initialCard) return;

    mobileIsSyncingRef.current = true;
    container.scrollTo({
      left: initialCard.offsetLeft,
      behavior: "auto",
    });

    window.requestAnimationFrame(() => {
      mobileHasInitializedRef.current = true;
      mobileIsSyncingRef.current = false;
    });
  }, [testimonialLoopOffset]);

  useEffect(() => {
    const container = mobileTestimonialsRef.current;
    if (!container || !mobileHasInitializedRef.current) return;

    const activeCard = container.children[mobileActiveTestimonial] as
      | HTMLElement
      | undefined;
    if (!activeCard) return;

    mobileIsSyncingRef.current = true;
    container.scrollTo({
      left: activeCard.offsetLeft,
      behavior: "smooth",
    });

    window.setTimeout(() => {
      mobileIsSyncingRef.current = false;
    }, 350);
  }, [mobileActiveTestimonial]);

  useEffect(() => {
    const container = mobileTestimonialsRef.current;
    if (!container || !mobileHasInitializedRef.current) return;

    const loopSize = testimonials.length;
    let resetIndex = mobileActiveTestimonial;

    if (mobileActiveTestimonial >= loopSize * 4) {
      resetIndex = mobileActiveTestimonial - loopSize;
    } else if (mobileActiveTestimonial < loopSize) {
      resetIndex = mobileActiveTestimonial + loopSize;
    }

    if (resetIndex === mobileActiveTestimonial) return;

    const resetCard = container.children[resetIndex] as HTMLElement | undefined;
    if (!resetCard) return;

    window.requestAnimationFrame(() => {
      mobileIsSyncingRef.current = true;
      container.scrollTo({
        left: resetCard.offsetLeft,
        behavior: "auto",
      });
      setMobileActiveTestimonial(resetIndex);

      window.requestAnimationFrame(() => {
        mobileIsSyncingRef.current = false;
      });
    });
  }, [mobileActiveTestimonial]);

  useEffect(() => {
    return () => {
      if (mobileScrollTimeoutRef.current !== null) {
        window.clearTimeout(mobileScrollTimeoutRef.current);
      }
    };
  }, []);

  const handleMobileTestimonialsScroll = () => {
    if (mobileIsSyncingRef.current) return;

    if (mobileScrollTimeoutRef.current !== null) {
      window.clearTimeout(mobileScrollTimeoutRef.current);
    }

    mobileScrollTimeoutRef.current = window.setTimeout(() => {
      const container = mobileTestimonialsRef.current;
      if (!container) return;

      const cards = Array.from(container.children) as HTMLElement[];
      if (!cards.length) return;

      const containerCenter = container.scrollLeft + container.clientWidth / 2;
      let closestIndex = 0;
      let closestDistance = Number.POSITIVE_INFINITY;

      cards.forEach((card, index) => {
        const cardCenter = card.offsetLeft + card.offsetWidth / 2;
        const distance = Math.abs(cardCenter - containerCenter);

        if (distance < closestDistance) {
          closestDistance = distance;
          closestIndex = index;
        }
      });

      setMobileActiveTestimonial(closestIndex);
    }, 120);
  };

  const sectionsByKey: Record<string, ReactNode> = {
    HERO: (
      <main className="wz-lightbanner wz-platformhero wz-edge-b relative overflow-hidden font-sans">
        {heroBackgroundMedia ? (
          <div className="absolute inset-0">
            {isVideoMedia(heroBackgroundMedia) ? (
              <video className="h-full w-full object-cover opacity-55" autoPlay muted loop playsInline preload="metadata">
                <source src={heroBackgroundMedia} />
              </video>
            ) : (
              <Image
                src={heroBackgroundMedia}
                alt={resolvedHeroHeading}
                fill
                unoptimized
                className="object-cover opacity-55"
                sizes="100vw"
              />
            )}
            <div className="absolute inset-0 bg-white/80" />
          </div>
        ) : null}
        <div className="container mx-auto grid items-center gap-6 px-4 sm:px-6 lg:px-8 relative z-10 lg:grid-cols-[1.08fr_1fr]">
        <div className="min-w-0 text-center lg:text-left">
          <h1
            data-aos="fade-up"
            data-aos-duration="1000"
            className="text-4xl lg:text-4xl xl:text-5xl leading-tight md:leading-[1.1] font-bold text-[var(--wz-navy)] mb-2 md:mb-3 tracking-tight"
          >
            {resolvedHeroHeading}
            <br />
            <span className="bg-gradient-to-r from-[var(--wz-orange)] to-[var(--wz-magenta)] bg-clip-text text-transparent">
              {resolvedHeroHighlight}
            </span>
          </h1>
          <p
            data-aos="fade-up"
            data-aos-duration="1000"
            data-aos-delay="200"
            className="text-base md:text-xl text-[var(--wz-navy)] max-w-2xl mx-auto lg:mx-0 mb-5 md:mb-10"
          >
            {resolvedHeroDescription}
          </p>
          <div
            className="flex gap-4 flex-col sm:flex-row justify-center items-center lg:justify-start"
            data-aos="fade-up"
            data-aos-duration="1000"
            data-aos-delay="400"
          >
            <WebsiteCtaButton
              href={resolvedHeroSecondaryHref}
              fallbackHref="/register"
              className="hero-cta inline-flex w-fit items-center justify-center bg-[var(--wz-blue)] border border-[var(--wz-blue)] text-white px-5 py-2 rounded-full text-sm font-semibold hover:scale-105 hover:shadow-lg hover:shadow-tertiary/20 transition-all duration-300"
            >
              {resolvedHeroButtonText}
            </WebsiteCtaButton>
            <WebsiteCtaButton
              href={resolvedHeroPrimaryHref}
              fallbackHref="/contact"
              className="hero-cta inline-flex w-fit items-center justify-center text-white px-5 py-2 rounded-full text-sm font-semibold hover:scale-105 hover:shadow-lg hover:shadow-tertiary/20 transition-all duration-300 group bg-[var(--wz-blue)]"
            >
              {resolvedHeroButtonText2}
              <ArrowRight className="w-3.5 h-3.5 ml-1.5 group-hover:translate-x-1 transition-transform" />
            </WebsiteCtaButton>
          </div>
        </div>
        <div className="min-w-0">
          {banner ? <PlatformLayers layers={banner.layers} /> : null}
        </div>
        </div>
      </main>
    ),
    TRUSTED_BY: (
      <TrustedBySection />
    ),

    FEATURES: (
      <section className="wz-night py-10 md:py-12 xl:py-16 relative overflow-hidden font-sans">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10 animate-section">
          <div className="text-center max-w-3xl mx-auto mb-8 md:mb-16">
            <h2
              data-aos="fade-up"
              data-aos-duration="700"
              className="text-2xl md:text-3xl lg:text-4xl font-bold text-[var(--wz-navy)] mb-2 md:mb-4 tracking-tight"
            >
              {hl(homeFeatureHeader?.heading?.trim() || "Everything you need to move from prototype to production")}
            </h2>
            <p
              data-aos="fade-up"
              data-aos-delay="150"
              className="text-base md:text-lg font-light text-[var(--wz-mute)] md:px-20"
            >
              {homeFeatureHeader?.description?.trim() ||
                "WiiZ brings together the core capabilities required to Orchestrate enterprise AI agents at scale."}
            </p>
          </div>
          <Capabilities
            items={serviceTabs.map((tab) => {
              const media = resolveFeatureMedia(tab.mediaType, tab.mediaUrl);
              return { id: tab.id, label: tab.mobile || tab.desktop, title: tab.title, body: tab.body, points: tab.points, Icon: tab.icon, kind: media?.kind ?? null, src: media?.src ?? "", url: tab.mediaUrl ?? "" };
            })}
            onPlay={(item) => item.kind && setPlaying({ kind: item.kind, src: item.src, title: item.title })}
          />
          <FeatureVideoModal isOpen={Boolean(playing)} onClose={() => setPlaying(null)} media={playing} />
        </div>
      </section>
    ),
    AI_ADOPTION: (
      <section className="bg-white py-8 md:py-12 xl:py-16 relative overflow-hidden font-sans">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div
            data-aos="fade-down"
            className="text-center max-w-3xl mx-auto mb-8 md:mb-16"
          >
            <h2 className="text-2xl md:text-3xl lg:text-4xl font-bold text-[var(--wz-navy)] mb-2 md:mb-4 tracking-tight">
              {hl(homeAiAdoptionHeader?.heading || "Accelerating Enterprise AI Adoption")}
            </h2>
            {homeAiAdoptionHeader?.description ? (
              <p className="text-base text-[var(--wz-mute)] max-w-2xl mx-auto leading-relaxed">
                {homeAiAdoptionHeader.description}
              </p>
            ) : null}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 md:gap-6 xl:gap-8">
            {(homeAiAdoptionCards.length > 0
              ? homeAiAdoptionCards.map((c) => ({
                  title: c.title,
                  image: c.image,
                  desc: c.description,
                  cta: c.ctaText || "Book an Appointment",
                  ctaUrl: c.ctaUrl || "/contact",
                }))
              : audienceCards.map((c) => ({
                  title: c.title,
                  image: c.image,
                  desc: c.desc,
                  cta: c.cta,
                  ctaUrl: audienceCardCtaHrefMap[c.cta] ?? "/register",
                }))
            ).map((card, idx) => (
              <div
                key={card.title + idx}
                className="rounded-2xl md:rounded-3xl overflow-hidden flex flex-col bg-white border border-[var(--wz-line)] shadow-2xl"
              >
                <div className="h-[260px] sm:h-[200px] xl:h-[220px] lg:h-[150px] relative">
                  {card.image ? (
                    <Image
                      src={card.image}
                      alt={card.title}
                      fill
                      unoptimized
                      className="object-cover"
                      sizes="(max-width: 768px) 100vw, 50vw"
                    />
                  ) : (
                    <MissingArtwork label={card.title} />
                  )}
                </div>
                <div className="p-4 sm:p-6 lg:p-4 xl:p-5 flex-1 flex flex-col justify-start">
                  <h3 className="text-xl sm:text-xl font-bold text-[var(--wz-blue2)] mb-2 sm:mb-3 text-center">
                    {card.title}
                  </h3>
                  <p className="mb-2 md:mb-4 text-base text-[var(--wz-mute)] text-center">
                    {card.desc}
                  </p>
                  <div className="mt-auto pt-6 text-center">
                    <WebsiteCtaButton
                      href={card.ctaUrl}
                      fallbackHref="/register"
                      className="inline-flex w-fit items-center justify-center text-white hover:text-white px-5 py-2 rounded-full text-sm font-semibold transition-all duration-300 bg-[var(--wz-blue)]"
                    >
                      {card.cta}
                    </WebsiteCtaButton>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    ),
    OPERATIONALIZE: (
      <section className="bg-[var(--wz-soft)] px-4 py-8 md:py-12">
        <div className="mx-auto grid max-w-6xl items-center gap-6 rounded-3xl border border-[var(--wz-line)] bg-white p-6 shadow-[0_12px_32px_rgba(14,30,69,0.08)] md:p-10 lg:grid-cols-[1.4fr_1fr]">
          <div className="text-center lg:text-left">
            <h2 className="text-[var(--wz-navy)]"><T k="platform.8bfeb3d5" d={"Operationalize Enterprise AI"} /> <T k="platform.5e385061" d={"with Confidence"} hl /></h2>
            <p className="mt-3 text-sm leading-relaxed text-[var(--wz-mute)] md:text-base"><T k="platform.80926272" d={"Defragment your AI Chaos with WiiZ, Centralize AI agents, governance, and observability across your Organization."} /></p>
            <div className="mt-5 flex flex-wrap justify-center gap-3 lg:justify-start">
              <WebsiteCtaButton href="/register" fallbackHref="/register" className="inline-flex items-center justify-center rounded-full px-6 py-2.5 text-sm font-semibold border border-[var(--wz-line)] text-[var(--wz-navy)]"><T k="platform.bd2cb051" d={"Get Started"} /></WebsiteCtaButton>
              <WebsiteCtaButton href="/contact" fallbackHref="/contact" className="inline-flex items-center justify-center rounded-full px-6 py-2.5 text-sm font-semibold bg-[var(--wz-blue)] text-white"><T k="platform.879a835b" d={"Book Enterprise Demo"} /></WebsiteCtaButton>
            </div>
          </div>
          <div className="text-center">
            <div className="flex flex-wrap items-start justify-center gap-4">
              <figure className="w-20 text-center md:w-24">
                <img src="/api/assets/dummy_image/certificates/iso27001.png" alt={tx("platform.7bf5e285", "ISO 27001 Certified")} loading="lazy" className="mx-auto h-16 w-16 rounded-full object-cover md:h-20 md:w-20" />
                <figcaption className="mt-2 text-xs font-bold text-[var(--wz-navy)]"><T k="platform.iso27001" d={"ISO 27001"} /></figcaption>
              </figure>
              <figure className="w-20 text-center md:w-24">
                <img src="/api/assets/dummy_image/certificates/hippa.jpg" alt={tx("platform.a8ae6233", "HIPAA Compliant")} loading="lazy" className="mx-auto h-16 w-16 rounded-full object-cover md:h-20 md:w-20" />
                <figcaption className="mt-2 text-xs font-bold text-[var(--wz-navy)]"><T k="platform.hipaa" d={"HIPAA"} /></figcaption>
              </figure>
              <figure className="w-20 text-center md:w-24">
                <img src="/api/assets/dummy_image/certificates/gdpr.png" alt={tx("platform.e928834c", "GDPR Compliant")} loading="lazy" className="mx-auto h-16 w-16 rounded-full object-cover md:h-20 md:w-20" />
                <figcaption className="mt-2 text-xs font-bold text-[var(--wz-navy)]"><T k="platform.gdpr" d={"GDPR"} /></figcaption>
              </figure>
              <figure className="w-20 text-center md:w-24">
                <img src="/api/assets/dummy_image/certificates/aicpa.png" alt={tx("platform.0d3c38c1", "SOC 2 Type II")} loading="lazy" className="mx-auto h-16 w-16 rounded-full object-cover md:h-20 md:w-20" />
                <figcaption className="mt-2 text-xs font-bold text-[var(--wz-navy)]"><T k="platform.soc2" d={"SOC 2 Type II"} /></figcaption>
              </figure>
            </div>
            <p className="mt-4 inline-block rounded-full border border-[var(--wz-line)] bg-[var(--wz-soft)] px-4 py-1.5 text-xs font-semibold text-[var(--wz-mute)]"><T k="platform.inprogress" d={"In progress: ISO 42001 and DPDP"} /></p>
          </div>
        </div>
      </section>
    ),
    TESTIMONIALS: (
      <section className="bg-white py-8 md:py-12 xl:py-20 relative overflow-hidden font-sans bg-white">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-12 lg:gap-24 mb-8 md:mb-16 relative md:min-h-[300px]">
            <div
              className="flex flex-col justify-center items-center md:items-start "
              data-aos="fade-right"
            >
              <div className="inline-flex max-w-[180px] px-3.5 py-1 rounded-full border border-[var(--wz-blue)] bg-[var(--wz-soft)] mb-4">
                <span className="wz-eyebrow text-[0.75rem] font-bold tracking-widest capitalize">
                  {homeTestimonialHeader?.badgeText?.trim() || "TESTIMONIAL"}
                </span>
              </div>
              <h2 className="text-2xl md:text-3xl lg:text-4xl font-bold text-[var(--wz-navy)] mb-3 md:mb-6 leading-tight font-sans text-center md:text-left">
                {hl(homeTestimonialHeader?.heading?.trim() || "What our builders say")}
              </h2>
              <p className="text-base md:text-lg text-[var(--wz-mute)] max-w-lg lg:max-w-md font-sans text-center md:text-left font-light">
                {homeTestimonialHeader?.description?.trim() ||
                  "Real feedback from engineers and developers building practical AI workflows with WiiZ."}
              </p>
            </div>

            <div
              className="relative w-full h-full hidden md:flex items-center mt-16 lg:mt-0"
              data-aos="fade-left"
              data-aos-delay="100"
            >
              {activeTestimonials.map((item) => (
                <div
                  key={item.id}
                  className={`absolute w-full transition-all duration-500 ${item.id === currentTestimonial.id ? "opacity-100 translate-y-0 z-10" : "opacity-0 translate-y-4 pointer-events-none z-0"}`}
                >
                  <div className="border border-[var(--wz-line)] rounded-xl md:rounded-2xl p-6 lg:p-10 shadow-2xl lg:h-[320px] h-[240px] overflow-hidden">
                    <div className="flex items-center gap-4 mb-6">
                      <WebsiteAuthorAvatar
                        name={item.name}
                        image={item.image}
                        className="w-12 h-12 rounded-full border border-[var(--wz-line)]"
                      />
                      <div>
                        <h4 className="text-[var(--wz-navy)] font-semibold text-lg">
                          {item.name}
                        </h4>
                        <span className="text-[var(--wz-mute)] text-sm">
                          {item.role}
                        </span>
                      </div>
                    </div>
                    <p className="text-[var(--wz-mute)] text-lg leading-relaxed custom-line-clamp-4">
                      &quot;{item.quote}&quot;
                    </p>
                  </div>
                </div>
              ))}
            </div>
            <div className="md:hidden relative">
              <div
                ref={mobileTestimonialsRef}
                onScroll={handleMobileTestimonialsScroll}
                className="flex overflow-x-auto gap-4 snap-x snap-mandatory hide-scrollbar scroll-smooth"
              >
                {testimonialLoopItems.map((item, index) => (
                  <div
                    key={`${item.id}-mobile-${index}`}
                    className="w-full shrink-0 snap-center"
                  >
                    <div className="min-h-[200px] border border-[var(--wz-line)] rounded-[1rem] md:rounded-[1.5rem] p-6 shadow-xl">
                      <div className="flex items-center gap-4 mb-4">
                        <WebsiteAuthorAvatar
                          name={item.name}
                          image={item.image}
                          className="w-10 h-10 rounded-full"
                        />
                        <div className="flex flex-col">
                          <h3 className="text-[1rem] font-semibold text-[var(--wz-navy)] leading-tight">
                            {item.name}
                          </h3>
                          <p className="text-[0.875rem] font-normal text-[var(--wz-mute)] mt-1">
                            {item.role}
                          </p>
                        </div>
                      </div>
                      <p className="text-sm md:text-[1rem] font-normal text-[var(--wz-blue2)] leading-relaxed tracking-wide custom-line-clamp-4">
                        {item.quote}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-5 flex justify-center gap-2">
                {activeTestimonials.map((item) => {
                  const isActive = item.id === currentMobileTestimonial.id;

                  return (
                    <button
                      key={`${item.id}-mobile-dot`}
                      type="button"
                      aria-label={`Show testimonial from ${item.name}`}
                      onClick={() =>
                        setMobileActiveTestimonial(
                          testimonialLoopOffset +
                          activeTestimonials.findIndex(
                            (testimonial) => testimonial.id === item.id,
                          ),
                        )
                      }
                      className={`h-2 rounded-full transition-all duration-300 ${isActive
                        ? "w-4 bg-[var(--wz-blue)]"
                        : "w-2 bg-[var(--wz-tint)]"
                        }`}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          <div
            className="lg:pt-0 md:pt-28 hidden md:block relative w-full border-b border-[var(--wz-line)]"
            data-aos="fade-up"
            data-aos-delay="200"
          >
            <div
              ref={testimonialTabsRef}
              className="flex overflow-x-auto snap-x snap-mandatory cursor-grab select-none no-scrollbar transition-all"
            >
              {testimonialLoopItems.map((item, index) => {
                const normalizedIndex = index % activeTestimonials.length;
                const active = index === activeTestimonial;
                return (
                  <button
                    key={`${item.id}-${index}`}
                    ref={(el) => {
                      testimonialBtnRefs.current[index] = el;
                    }}
                    type="button"
                    onClick={() =>
                      setActiveTestimonial(
                        testimonialLoopOffset + normalizedIndex,
                      )
                    }
                    className={`group flex-shrink-0 w-full md:w-1/3 xl:w-1/5 flex items-center gap-4 px-8 py-4 border-b-2 snap-start transition-all ${active ? "border-secondary" : "hover:bg-[var(--wz-soft)] border-transparent"}`}
                  >
                    <WebsiteAuthorAvatar
                      name={item.name}
                      image={item.image}
                      className={`w-12 h-12 rounded-full border-2 transition-colors ${active ? "border-secondary/50" : "border-transparent"}`}
                    />
                    <div className="text-left overflow-hidden">
                      <span className="block text-[var(--wz-navy)] font-medium truncate">
                        {item.name}
                      </span>
                      <span className="block text-[var(--wz-mute)] text-sm truncate">
                        {item.role}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    ),
    FAQS: (
      <section className="bg-white py-8 md:py-10 font-sans">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-8">
            <div className="col-span-1 md:col-span-4">
              <h2 className="text-2xl md:text-3xl lg:text-4xl font-bold text-[var(--wz-navy)] mb-3 md:mb-6 tracking-tight leading-[1.15] text-center md:text-left">
                {hl(homeFaqHeader?.heading?.trim() || "Frequently Asked Questions")}
              </h2>
              {homeFaqHeader?.description ? (
                <p className="text-[var(--wz-mute)] text-sm md:text-base leading-relaxed hidden md:block">
                  {homeFaqHeader.description}
                </p>
              ) : null}
            </div>
            <div className="col-span-1 md:col-span-8 gap-2 md:gap-0 flex flex-col md:border-t border-[var(--wz-line)]">
              {visibleFaqs.map((item, index) => {
                const open = openFaq === index;
                return (
                  <div
                    key={`${item.question}-${index}`}
                    className="border md:border-0 rounded-xl md:rounded-none md:border-b border-[var(--wz-line)] faq-item px-4 md:px-0 bg-white"
                    data-aos="fade-up"
                    data-aos-delay={index * 100}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(open ? null : index)}
                      className="w-full flex justify-between items-center py-3 text-left group focus:outline-none cursor-pointer"
                    >
                      <span className="font-sans text-sm md:text-base text-[var(--wz-mute)] group-hover:text-[var(--wz-blue)] transition-colors duration-200">
                        {item.question}
                      </span>
                      <ChevronDown
                        className={`w-5 h-5 text-[var(--wz-mute)] shrink-0 ml-4 transition-transform duration-300 ${open ? "rotate-180" : ""}`}
                      />
                    </button>
                    <div
                      className="overflow-hidden transition-all duration-300 ease-in-out"
                      style={{ maxHeight: open ? 300 : 0 }}
                    >
                      <p className="font-sans pb-3 text-[var(--wz-mute)] text-sm leading-relaxed">
                        {item.answer}
                      </p>
                    </div>
                  </div>
                );
              })}
              <div
                className="mt-3 flex justify-center md:justify-end"
                data-aos="fade-up"
                data-aos-delay="300"
              >
                <button
                  type="button"
                  onClick={() => {
                    if (activeFaqs.length > 5) {
                      setShowAllFaqs(!showAllFaqs);
                    } else {
                      window.dispatchEvent(new Event(WEBSITE_CHATBOT_OPEN_EVENT));
                    }
                  }}
                  className="flex items-center gap-2 text-sm md:text-base px-5 py-1.5 rounded-full border border-[var(--wz-line)] text-[var(--wz-navy)] font-medium hover:bg-[var(--wz-tint)] transition-colors duration-300 focus:outline-none cursor-pointer"
                >
                  <span>{activeFaqs.length > 5 && showAllFaqs ? <T k="platform.08d205dd" d={"Show Less"} /> : <T k="platform.6319b15f" d={"View More"} />}</span>
                  <ChevronDown className={`w-4 h-4 transition-transform duration-300 ${activeFaqs.length > 5 && showAllFaqs ? "rotate-180" : ""}`} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    ),
    CTA: (
      <section className="bg-white px-4 py-8 md:py-12">
        <div className="mx-auto max-w-6xl rounded-3xl bg-[var(--wz-navy)] px-6 py-10 text-center md:py-12">
          <h2 className="!text-white"><T k="platform.304cdd99" d={"Start Building Enterprise"} /> <T k="platform.25905287" d={"AI Agents Today"} hl /></h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-white/75 md:text-base"><T k="platform.9db46559" d={"Join teams using WiiZ to design, deploy, and scale enterprise AI systems with confidence."} /></p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <WebsiteCtaButton href="/contact" fallbackHref="/contact" className="inline-flex items-center justify-center rounded-full px-6 py-2.5 text-sm font-semibold bg-white text-[var(--wz-navy)]"><T k="platform.879a835b" d={"Book Enterprise Demo"} /></WebsiteCtaButton>
            <WebsiteCtaButton href="/register" fallbackHref="/register" className="inline-flex items-center justify-center rounded-full px-6 py-2.5 text-sm font-semibold border border-white/40 text-white"><T k="platform.bd2cb051" d={"Get Started"} /></WebsiteCtaButton>
          </div>
        </div>
      </section>
    ),
  };

  return (
    <>
      {orderedSections.map((key, index) => (
        <Fragment key={key ?? `unknown-${index}`}>
          {sectionsByKey[key] ?? null}
          {key === (orderedSections.includes("FEATURES") ? "FEATURES" : orderedSections.at(-1)) ? connectors : null}
        </Fragment>
      ))}

      <style jsx global>{`
        .hide-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .hide-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        .custom-line-clamp-4 {
          display: -webkit-box;
          -webkit-line-clamp: 4;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
        @keyframes fade-in-up {
          from {
            opacity: 0;
            transform: translateY(30px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-section {
          animation: fade-in-up 1s ease-out forwards;
        }
      `}</style>
    </>
  );
}
