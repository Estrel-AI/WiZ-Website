import {
  Activity, AppWindow, BarChart3, Bot, Box, Boxes, Brain, Building2, CheckCheck, CircleDollarSign, Cloud, Code2, Cpu, Database, Eye, FileSearch, FileText,
  GitBranch, Globe, Image as ImageIcon, KeyRound, LayoutGrid, Library, Lock, MessageSquare, Mic, Network, PlayCircle, Plug, RefreshCw, Route, Scale,
  ScanText, Search, Server, Settings2, Share2, ShieldCheck, Smartphone, Sparkles, UserCheck, Users, Video, Volume2, Workflow, Wrench, Zap,
  type LucideIcon,
} from "lucide-react";

// The first matching word wins, so labels typed in the CMS still get a sensible icon.
const RULES: [RegExp, LucideIcon][] = [
  [/graph/i, Share2], [/ocr/i, ScanText], [/speech to|voice/i, Mic], [/to speech/i, Volume2], [/video/i, Video], [/image|vision/i, ImageIcon],
  [/whatsapp|chat|email/i, MessageSquare], [/mobile/i, Smartphone], [/\bweb\b|industry|third/i, Globe], [/guardrail|safety|secur|protect|sovereign|air/i, ShieldCheck],
  [/identity|access|permission|sso|credential|key/i, KeyRound], [/encrypt|privacy|private|masking|isolat|firewall|on-prem/i, Lock],
  [/approv|human|people|supervis/i, UserCheck], [/user|team|department|workspace/i, Users], [/audit|trail|lineage|trace/i, FileSearch],
  [/cost|usage|finance/i, CircleDollarSign], [/analytic|report|performance|accura|quality|dashboard/i, BarChart3], [/monitor|observ|alert|execut/i, Activity],
  [/evaluat|judge|check|test|hallucin|bias|complian/i, CheckCheck], [/improv|continuous|auto scal|recovery|reusable/i, RefreshCw], [/risk|polic|govern|regulat/i, Scale],
  [/rout|gateway/i, Route], [/workflow|orchestrat|automat|sequential|stateful/i, Workflow], [/intent|prompt|describe|genie/i, Sparkles],
  [/mcp|api|connector|integrat|service/i, Plug], [/tool|skill|config/i, Wrench], [/model|llm|reason|research/i, Brain], [/agent|autonom/i, Bot],
  [/database|\bdb\b|sql|lake|data/i, Database], [/document|content|instruction|unstructured|pdf|file/i, FileText], [/knowledge|semantic|metadata|memory|catalog|registry/i, Library],
  [/cloud|hybrid|region/i, Cloud], [/server|hardware|infrastructure|managed|availab/i, Server], [/code|coding|developer|no-code|low-code/i, Code2],
  [/enterprise|business|system/i, Building2], [/app|template|builder|screen|publish/i, AppWindow], [/search|retriev/i, Search], [/stream|real-time|event/i, Zap],
  [/branch|version|lifecycle|promot/i, GitBranch], [/activat|pause|run|operate/i, PlayCircle], [/explain|visib|see/i, Eye], [/control|setting/i, Settings2],
  [/network|multi/i, Network], [/platform|scale|build/i, Boxes], [/provider|hosting|process/i, Cpu], [/sales|layout/i, LayoutGrid],
];

export default function IconFor({ label, className = "h-4 w-4" }: { label: string; className?: string }) {
  const Icon = RULES.find(([pattern]) => pattern.test(label))?.[1] ?? Box;
  return <Icon className={className} aria-hidden />;
}
