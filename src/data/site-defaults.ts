import type { PlatformContent, BrandContent, LandingContent, ConnectorsContent } from "@/src/types/site";

export const DEFAULT_BRAND: BrandContent = {
  type: { bodyFont: "Inter", headingFont: "Inter", textSize: "16", h1: "48", h2: "36", h3: "18", headingWeight: "700" },
  customCss: "",
  logo: "/api/assets/logos/primary-logo.png",
  footerLogo: "/api/assets/logos/primary-white-logo.png",
  logoAlt: "WiiZ, AI for Enterprise",
  colors: { navy: "#0e1e45", blue: "#1e4398", blueBright: "#2b57c4", accent: "#fcaf17", orange: "#f05a28", magenta: "#d11588" },
  menu: [
    { label: "Home", href: "/", visible: true },
    { label: "Platform", href: "/platform", visible: true },
    { label: "Solutions", href: "/solutions", visible: true },
    { label: "About", href: "/about", visible: true },
    { label: "Partner", href: "/partner", visible: true },
    { label: "Pricing", href: "/pricing", visible: true },
    { label: "Contact", href: "/contact", visible: true },
    { label: "Blog", href: "/blog", visible: true },
  ],
};

export const DEFAULT_LANDING: LandingContent = {
  sectionOrder: ["hero", "achievements", "stats", "outcomes", "roi", "journey", "engine", "adoption", "bfs", "industries", "cta"].map((key) => ({ key, visible: key !== "journey" && key !== "stats" })),
  hero: {
    eyebrow: "",
    heading: "Orchestrate AI.",
    highlight: "Transform Business.",
    subheading: "WiiZ is a Sovereign Agentic AI Platform for Businesses, Enterprises, Regulated Entities and Governments to Build, Orchestrate, Connect, Monitor, Govern and Deploy Agentic AI solutions at scale with controls.",
    primaryButton: { label: "Explore solutions", href: "/solutions" },
    secondaryButton: { label: "See the platform", href: "/platform" },
    tertiaryButton: { label: "Book a demo", href: "/contact" },
  },
  achievements: {
    eyebrow: "What is new",
    heading: "Latest from WiiZ",
    subheading: "",
    layout: "carousel",
    items: [
      { visible: true, date: "2026", title: "WiiZ Part of Dubai AI Accelerator for Government Services 2026", text: "WiiZ is participating in the Build Phase of the accelerator.", media: "", details: "", gallery: [], link: { label: "", href: "" } },
      { visible: true, date: "2026", title: "WiiZ at Dubai AI Festival 2026", text: "WiiZ at booth S86.", media: "", details: "", gallery: [], link: { label: "", href: "" } },
      { visible: true, date: "", title: "Estrel AI Received Dubai AI Seal", text: "Estrel AI holds the Dubai AI Seal (Tier E) for AI consulting.", media: "", details: "", gallery: [], link: { label: "", href: "" } },
      { visible: true, date: "2026", title: "WHX Dubai", text: "", media: "", details: "", gallery: [], link: { label: "", href: "" } },
    ],
  },
  stats: { useCasesLabel: "Use cases", industriesLabel: "Industries", liveLabel: "Live in production", pilotsLabel: "Pilots delivered or running" },
  outcomes: {
    eyebrow: "Reference case studies",
    heading: "Proven for Enterprise Business Processes",
    subheading: "",
    action: "Run the agents",
    note: "Indicative figures, not a guarantee. Customer names withheld; simulations use sample data.",
  },
  journey: {
    heading: "From a business process to a business outcome",
    steps: ["Business process", "Data and systems", "Specialist agents", "Human review", "Controls", "Actions and write-back", "Business outcome"],
  },
  adoption: {
    "eyebrow": "Three stages of AI adoption",
    "heading": "WiiZ Solves the Enterprise AI Adoption Challenge",
    "subheading": "Start at any stage. The same platform takes you to enterprise scale.",
    "stages": [
      {
        "visible": true,
        "tag": "Start",
        "title": "No agent built yet",
        "text": "Exploring where to begin, with no live agent or agreed use case.",
        "help": "Launch a first governed workflow, with approvals built in.",
        "picture": "/api/assets/dummy_image/Product_builder.jpg"
      },
      {
        "visible": true,
        "tag": "Build",
        "title": "Building in-house",
        "text": "A model and engineers are in place, but each agent has its own plumbing.",
        "help": "Give agents shared connectors, guardrails and audit trails.",
        "picture": "/api/assets/dummy_image/Ai_Team.jpg"
      },
      {
        "visible": true,
        "tag": "Scale",
        "title": "Fragmented agents",
        "text": "Departments run separate agents, models and approval rules.",
        "help": "Bring them under one inventory, policy layer and orchestration.",
        "picture": "/api/assets/dummy_image/Enterprice_it.jpg"
      }
    ]
  },
  engine: {
    eyebrow: "The engine",
    heading: "The operating system behind every outcome",
    subheading: "One operating layer over the systems you already run.",
    picture: "/images/platform/enterprise-ai-os.webp",
    pictureAlt: "WiiZ Enterprise AI OS framework: visibility, control, agent workforce and orchestration over your enterprise systems",
    caption: "",
    leadersTitle: "For the whole organization",
    leaders: [],
    layers: [{"title": "Visibility & Intelligence", "tag": "See everything.", "text": "Real-time visibility into performance, cost, risk and business impact.", "items": ["Agent inventory", "Performance", "Cost", "Risk", "Business impact"]}, {"title": "Control & Governance", "tag": "Stay in control.", "text": "Enforce policies, keep compliance and manage risk with confidence.", "items": ["Policies and guardrails", "Security controls", "Compliance controls", "Human approval", "Audit and trails", "Cost controls", "Access and permissions"]}, {"title": "Agent Workforce", "tag": "Get work done.", "text": "A purpose-built workforce of AI agents that run business processes.", "items": ["Sales agent", "Customer service agent", "HR agent", "Finance agent", "Procurement agent", "Compliance agent", "Operations agent", "Knowledge agent", "More agents"]}, {"title": "Orchestration & Coordination", "tag": "Make everything work together.", "text": "The WiiZ orchestration engine coordinates models, agents, workflows and tools.", "items": ["WiiZ orchestration engine", "OpenAI", "Claude", "Gemini", "Llama", "Mistral AI", "VLMs", "Workflows", "Routing", "Tools", "Knowledge", "Collaboration"]}],
    systemsTitle: "Connected enterprise systems and data",
    systems: ["CRM", "ERP", "HRMS", "DMS", "Email", "Databases", "APIs", "Cloud applications"],
    banner: "",
    link: { label: "Read the platform briefing", href: "/platform" },
  },
  banking: {
    eyebrow: "Banking and Credit Unions",
    heading: "Member and customer journeys, credit and compliance",
    text: "",
    points: ["Member and customer experience", "Credit intelligence", "Compliance and risk"],
    link: { label: "Banking and credit union solutions", href: "/solutions#industry-banking-and-credit-unions" },
  },
  highlightsHeading: "Top highlights from the industries",
  manufacturing: {
    eyebrow: "Manufacturing",
    heading: "Orders, production, quality and maintenance",
    text: "",
    points: ["Order intake and validation", "Quality and inspection", "Maintenance"],
    link: { label: "Manufacturing solutions", href: "/solutions#industry-manufacturing" },
  },
  government: {
    eyebrow: "Government",
    heading: "Citizen services, inspections and internal operations",
    text: "",
    points: ["Citizen services", "Inspections", "Shared services"],
    link: { label: "Government solutions", href: "/solutions#industry-government" },
  },
  healthcare: {
    eyebrow: "Healthcare",
    heading: "Patient services, revenue cycle, safety and quality",
    text: "",
    points: ["Patient services", "Revenue cycle", "Safety and quality"],
    link: { label: "Healthcare solutions", href: "/solutions#industry-healthcare" },
  },
  realEstate: {
    eyebrow: "Real Estate",
    heading: "Maintenance, leasing, tenants and vendor payments",
    text: "",
    points: ["Maintenance", "Leasing and tenants", "Vendor invoices"],
    link: { label: "Real estate solutions", href: "/solutions#industry-real-estate" },
  },
  industries: { heading: "Solutions for every industry and team", subheading: "" },
  cta: {
    heading: "Start with one process. Scale on one platform.",
    text: "",
    primaryButton: { label: "Book a demo", href: "/contact" },
    secondaryButton: { label: "View pricing", href: "/pricing" },
  },
};

export const DEFAULT_CONNECTORS: ConnectorsContent = {
  visible: true,
  eyebrow: "Connectors",
  heading: "Connects to the systems you already run",
  subheading: "Agents read from and act in your existing applications through MCP, APIs and database connections.",
  note: "Availability depends on the interfaces your systems expose. Product names and logos belong to their owners.",
  moreLabel: "...and many more, through APIs, databases and MCP.",
  groups: [
    { title: "Enterprise applications", items: [{ visible: true, name: "SAP", image: "/images/connectors/sap.svg" }, { visible: true, name: "Salesforce", image: "/images/connectors/salesforce.svg" }, { visible: true, name: "Microsoft Dynamics 365", image: "/images/connectors/microsoft-dynamics-365.svg" }, { visible: true, name: "Oracle ERP", image: "/images/connectors/oracle-erp.svg" }, { visible: true, name: "ServiceNow", image: "/images/connectors/servicenow.svg" }, { visible: true, name: "Zoho", image: "/images/connectors/zoho.svg" }] },
    { title: "Documents and collaboration", items: [{ visible: true, name: "SharePoint", image: "/images/connectors/sharepoint.svg" }, { visible: true, name: "Google Drive", image: "/images/connectors/google-drive.svg" }, { visible: true, name: "Outlook", image: "/images/connectors/outlook.svg" }, { visible: true, name: "Gmail", image: "/images/connectors/gmail.svg" }, { visible: true, name: "Slack", image: "/images/connectors/slack.svg" }, { visible: true, name: "Confluence", image: "/images/connectors/confluence.svg" }] },
    { title: "Customer and team channels", items: [{ visible: true, name: "WhatsApp", image: "/images/connectors/whatsapp.svg" }, { visible: true, name: "Email", image: "/images/connectors/email.svg" }, { visible: true, name: "Web chat", image: "/images/connectors/web-chat.svg" }, { visible: true, name: "Voice", image: "/images/connectors/voice.svg" }] },
    { title: "Databases", items: [{ visible: true, name: "MySQL", image: "" }, { visible: true, name: "PostgreSQL", image: "" }, { visible: true, name: "SQL Server", image: "" }, { visible: true, name: "Oracle Database", image: "" }, { visible: true, name: "MariaDB", image: "" }, { visible: true, name: "MongoDB", image: "" }, { visible: true, name: "IBM Db2", image: "" }, { visible: true, name: "SAP HANA", image: "" }, { visible: true, name: "Redis", image: "" }, { visible: true, name: "Apache Cassandra", image: "" }, { visible: true, name: "Elasticsearch", image: "" }, { visible: true, name: "Neo4j", image: "" }, { visible: true, name: "ArangoDB", image: "" }, { visible: true, name: "Milvus", image: "" }] },
    { title: "Data warehouses", items: [{ visible: true, name: "Snowflake", image: "" }, { visible: true, name: "Google BigQuery", image: "" }, { visible: true, name: "Amazon Redshift", image: "" }, { visible: true, name: "Azure Synapse", image: "" }, { visible: true, name: "Teradata", image: "" }, { visible: true, name: "SAP BW", image: "" }] },
    { title: "Data lakes and lakehouses", items: [{ visible: true, name: "Databricks", image: "" }, { visible: true, name: "Amazon S3", image: "" }, { visible: true, name: "Azure Data Lake", image: "" }, { visible: true, name: "Google Cloud Storage", image: "" }, { visible: true, name: "Delta Lake", image: "" }, { visible: true, name: "Apache Iceberg", image: "" }, { visible: true, name: "Apache Kafka", image: "" }] },
    { title: "Semantic and knowledge layer", items: [{ visible: true, name: "Knowledge bases", image: "" }, { visible: true, name: "Knowledge graph", image: "" }, { visible: true, name: "Vector retrieval", image: "" }, { visible: true, name: "Semantic models", image: "" }, { visible: true, name: "Business glossary", image: "" }, { visible: true, name: "Metadata catalogue", image: "" }] },
    { title: "Developer and open standards", items: [{ visible: true, name: "MCP", image: "/images/connectors/mcp.svg" }, { visible: true, name: "REST APIs", image: "/images/connectors/rest-apis.svg" }, { visible: true, name: "GitHub", image: "/images/connectors/github.svg" }, { visible: true, name: "Jira", image: "/images/connectors/jira.svg" }] },
  ],
};

export const DEFAULT_PLATFORM: PlatformContent = {
  "banner": {
    "picture": "/images/platform/three-layers.webp",
    "pictureAlt": "Three layers: Business OS and Intent Studio, WiiZ Agentic Platform and Enterprise Foundation",
    "layers": [{"level": "Business value", "name": "Business OS and Intent Studio", "text": "", "items": ["Business apps", "Agent design"]}, {"level": "AI capabilities", "name": "WiiZ Agentic Platform", "text": "", "items": ["AI Gateway", "Orchestrate", "Govern", "Observe"]}, {"level": "Foundation", "name": "Enterprise Foundation", "text": "", "items": ["Models", "Data", "APIs and MCP"]}]
  },
  "sections": [
    {
      "visible": true,
      "eyebrow": "Agents",
      "heading": "Build any agent. Orchestrate any team.",
      "subheading": "From a single agent to an agentic system.",
      "cards": [
        {
          "title": "Types of agents",
          "points": [
            "Chat",
            "Voice",
            "Vision",
            "Video",
            "Document",
            "Research",
            "Reasoning",
            "Action",
            "Coding",
            "Audit",
            "Autonomous"
          ]
        },
        {
          "title": "Team patterns",
          "points": [
            "Single",
            "Sequential",
            "Collaborative",
            "Supervisor and workers",
            "Hierarchical",
            "Router",
            "Planner and executor",
            "Human and agent",
            "Agent to agent",
            "Autonomous systems"
          ]
        },
        {
          "title": "Human and silicon teams",
          "points": [
            "AI executes",
            "People supervise",
            "People approve and step in"
          ]
        }
      ],
      "visual": "patterns"
    },
    {
      "visible": true,
      "eyebrow": "Build",
      "heading": "From business intent to working agents",
      "subheading": "Define, build, connect, test, govern and deploy.",
      "cards": [
        {
          "title": "Create agents",
          "points": [
            "Prompt to agent",
            "No-code and low-code"
          ]
        },
        {
          "title": "Configure behaviour",
          "points": [
            "Models",
            "Instructions",
            "Knowledge",
            "Tools",
            "Memory",
            "Policies",
            "Permissions",
            "Integrations"
          ]
        },
        {
          "title": "Agentic workflows",
          "points": [
            "Stateful steps",
            "Conditional routing",
            "Human approvals",
            "Multi-agent collaboration",
            "Reusable workflows",
            "Dev, QA, staging and production"
          ]
        }
      ],
      "visual": "stages"
    },
    {
      "visible": true,
      "eyebrow": "Connect",
      "heading": "The intelligence and systems that run your enterprise",
      "subheading": "",
      "cards": [
        {
          "title": "Models",
          "points": [
            "Commercial",
            "Open source",
            "Enterprise",
            "Private and sovereign",
            "Model Management Centre"
          ]
        },
        {
          "title": "Knowledge",
          "points": [
            "Documents",
            "Vector retrieval",
            "Isolated by project",
            "Access controls"
          ]
        },
        {
          "title": "Tools and MCP",
          "points": [
            "Tools",
            "APIs",
            "Services",
            "MCP servers",
            "Central MCP administration"
          ]
        },
        {
          "title": "Enterprise systems",
          "points": [
            "Applications",
            "Databases",
            "Platforms",
            "Credential and API key manager"
          ]
        }
      ],
      "visual": "hub"
    },
    {
      "visible": true,
      "eyebrow": "Govern",
      "heading": "An agentic AI control plane",
      "subheading": "Every agent has an owner and every execution is governed.",
      "cards": [
        {
          "title": "Agent registry",
          "points": [
            "Identity and purpose",
            "Owner and project",
            "Lifecycle and versions"
          ]
        },
        {
          "title": "Identity and access",
          "points": [
            "Role-based access",
            "SSO and Active Directory",
            "Project access"
          ]
        },
        {
          "title": "Guardrails",
          "points": [
            "Policies",
            "Guardrails",
            "Human approvals",
            "Execution controls"
          ]
        },
        {
          "title": "Runtime control",
          "points": [
            "Activate",
            "Deactivate",
            "Promote",
            "Pause"
          ]
        }
      ],
      "visual": "grid"
    },
    {
      "visible": true,
      "eyebrow": "Observe",
      "heading": "Know what your AI is doing, and how well",
      "subheading": "",
      "cards": [
        {
          "title": "Observe",
          "points": [
            "Agents",
            "Workflows",
            "Models",
            "Tools",
            "Executions"
          ]
        },
        {
          "title": "Evaluate",
          "points": [
            "Rule-based checks",
            "LLM as judge",
            "Accuracy and relevance",
            "Safety and hallucination"
          ]
        },
        {
          "title": "Control",
          "points": [
            "Policy enforcement",
            "Runtime limits",
            "Audit and traceability"
          ]
        },
        {
          "title": "Improve",
          "points": [
            "Prompts",
            "Knowledge",
            "Agents",
            "Workflows"
          ]
        }
      ],
      "visual": "loop"
    },
    {
      "visible": true,
      "eyebrow": "WiiZ Genie",
      "heading": "From a business need to a ready-to-use app",
      "subheading": "",
      "cards": [
        {
          "title": "Describe",
          "points": [
            "Say what you need in business language"
          ]
        },
        {
          "title": "Build",
          "points": [
            "Genie sets up screens, workflows, data and guardrails"
          ]
        },
        {
          "title": "Operate",
          "points": [
            "Agents run the work with your tools and policies"
          ]
        },
        {
          "title": "Publish",
          "points": [
            "A role-based app on WiiZ Business OS, for web or mobile"
          ]
        }
      ],
      "visual": "stages"
    },
    {
      "visible": true,
      "eyebrow": "Deploy",
      "heading": "Deploy your way, on your terms",
      "subheading": "Same platform in your environment.",
      "cards": [
        {
          "title": "Cloud",
          "points": [
            "AWS, Azure or Google Cloud",
            "Managed",
            "Auto scaling"
          ]
        },
        {
          "title": "On-premises",
          "points": [
            "Behind your firewall",
            "Your hardware",
            "Full data control"
          ]
        },
        {
          "title": "Private cloud",
          "points": [
            "Dedicated environment",
            "Custom configuration",
            "Hybrid connectivity"
          ]
        },
        {
          "title": "Sovereign",
          "points": [
            "Air-gapped",
            "No external access",
            "Data residency"
          ]
        }
      ],
      "visual": "grid"
    },
    {
      "visible": true,
      "eyebrow": "Security",
      "heading": "Security and trust for regulated environments",
      "subheading": "",
      "cards": [
        {
          "title": "Security by design",
          "points": [
            "Encryption in transit and at rest",
            "SSO, MFA and role-based access",
            "Personal data detection and masking",
            "Network isolation",
            "Audit trails"
          ]
        },
        {
          "title": "Governance and control",
          "points": [
            "Policy enforcement",
            "Guardrails",
            "Human in the loop",
            "Monitoring",
            "Model and agent governance"
          ]
        },
        {
          "title": "Responsible AI",
          "points": [
            "Bias detection",
            "Explainability",
            "Risk management",
            "Your data, your rules"
          ]
        }
      ],
      "visual": "grid"
    }
  ],
  "architecture": {
    "visible": true,
    "eyebrow": "Architecture",
    "heading": "Unified and scalable architecture of WiiZ Agentic OS",
    "subheading": "",
    "stack": {
      "sources": {
        "title": "Enterprise data",
        "chips": [
          "Enterprise applications",
          "Documents and content",
          "Databases and data lake",
          "APIs and services",
          "Unstructured data",
          "Real-time streams",
          "Third-party sources"
        ]
      },
      "layers": [
        {
          "name": "Business OS and Intent Studio",
          "note": "Output layer: where results reach people",
          "chips": [
            "Intent Studio",
            "App builder",
            "Department workspaces",
            "App templates",
            "User management",
            "Usage analytics",
            "Enterprise controls"
          ],
          "extraTitle": "Channels",
          "extra": [
            "Web",
            "Mobile",
            "WhatsApp",
            "Custom apps",
            "Reports and analytics"
          ],
          "sideBySide": false
        },
        {
          "name": "Agent Orchestration",
          "note": "Create and manage agents",
          "chips": [
            "Agent Builder",
            "Workflow Orchestrator",
            "Tools and APIs (MCP)",
            "Human-in-the-loop"
          ],
          "extraTitle": "",
          "extra": [],
          "sideBySide": true
        },
        {
          "name": "AI Services",
          "note": "Tools and skills",
          "chips": [
            "OCR",
            "Speech to text",
            "Text to speech",
            "Image and video",
            "Image to image"
          ],
          "extraTitle": "",
          "extra": [],
          "sideBySide": true
        },
        {"name": "AI Gateway", "note": "One governed route to models, tools and agents", "chips": ["Multi-LLM gateway", "Model catalogue", "Model routing", "Providers", "Bring your own LLM", "On-prem and sovereign"], "extraTitle": "Tools, access and external agents", "extra": ["Tool Registry", "Integrations", "Authorization to trigger agents", "Monitoring of externally built agents"], "sideBySide": true},
        {
          "name": "Agent Controls",
          "note": "Safe, compliant execution",
          "chips": [
            "Guardrails and policies",
            "Access and permissions",
            "Model and prompt controls",
            "Execution controls",
            "Audit trails",
            "Compliance"
          ],
          "extraTitle": "",
          "extra": [],
          "sideBySide": true
        },
        {
          "name": "Evaluation and Observability",
          "note": "Measure and improve",
          "chips": [
            "Evaluation pipelines",
            "Quality and accuracy",
            "Hallucination detection",
            "Performance and cost",
            "Monitoring and alerts",
            "Continuous improvement"
          ],
          "extraTitle": "",
          "extra": [],
          "sideBySide": false
        },
        {
          "name": "Governance and Registry",
          "note": "Agents, tools and assets",
          "chips": [
            "Agent registry",
            "MCP registry",
            "Model registry",
            "Tool registry",
            "Policy and risk",
            "Lineage and traceability"
          ],
          "extraTitle": "",
          "extra": [],
          "sideBySide": false
        },
        {
          "name": "Knowledge and Data",
          "note": "Make knowledge usable",
          "chips": [
            "Graph DB",
            "Vector DB",
            "Relational DB",
            "Metadata and indexing",
            "Data connectors",
            "Knowledge graph",
            "Semantic search"
          ],
          "extraTitle": "",
          "extra": [],
          "sideBySide": false
        }
      ],
      "outputs": {
        "title": "Integrations",
        "chips": [
          "Business applications",
          "Microsoft 365, WhatsApp",
          "Custom applications",
          "Ecosystem APIs",
          "Agentification and RPA"
        ]
      },
      "bars": [
        {
          "title": "Security and responsible AI",
          "chips": [
            "Identity and access",
            "Data privacy",
            "AI governance",
            "Responsible AI",
            "Audit and compliance",
            "Risk management",
            "Usage and cost control"
          ]
        },
        {
          "title": "Deployment",
          "chips": [
            "Public cloud",
            "Private cloud",
            "On-premise",
            "Hybrid"
          ]
        },
        {
          "title": "Scale and reliability",
          "chips": [
            "Auto scaling",
            "High availability",
            "Disaster recovery",
            "Multi-region",
            "Monitoring"
          ]
        }
      ],
      "journey": [
        {
          "at": "sources",
          "text": "A customer complaint arrives by WhatsApp."
        },
        {
          "at": "Knowledge and Data",
          "text": "Customer history and policy documents are retrieved."
        },
        {
          "at": "Governance and Registry",
          "text": "Only registered agents and tools are used."
        },
        {
          "at": "Agent Orchestration",
          "text": "A team of agents classifies, investigates and drafts a reply."
        },
        {
          "at": "AI Services",
          "text": "Each step uses a suitable skill."
        },
        {
          "at": "AI Gateway",
          "text": "The gateway authorizes the agents and their tools, and routes model calls."
        },
        {
          "at": "Agent Controls",
          "text": "Guardrails check the draft and a person approves it."
        },
        {
          "at": "Evaluation and Observability",
          "text": "Quality, cost and every action are recorded."
        },
        {
          "at": "outputs",
          "text": "The business system is updated through its integration."
        },
        {
          "at": "Business OS and Intent Studio",
          "text": "The reply goes out and the service team sees the case in their workspace."
        }
      ]
    }
  }
};
