export type KanbanColumnKey =
  | "IDEA"
  | "IN_PROGRESS"
  | "PENDING_APPROVAL"
  | "SCHEDULED"
  | "PUBLISHED";

export type AgentStatusKey =
  | "IDLE"
  | "WORKING"
  | "WAITING_APPROVAL"
  | "JUST_FINISHED";

export type ChannelKey =
  | "TikTok Game Ads"
  | "Meta Reels"
  | "Google UAC"
  | "App Store / Play"
  | "YouTube / Streamer";

export type PriorityKey = "HIGH" | "MEDIUM" | "LOW";

export type AspectRatioKey = "9:16" | "1:1" | "4:5" | "16:9";

export const ASPECT_DIMENSIONS: Record<
  AspectRatioKey,
  {
    width: number;
    height: number;
    exportW: number;
    exportH: number;
    label: string;
  }
> = {
  "9:16": {
    width: 720,
    height: 1280,
    exportW: 1080,
    exportH: 1920,
    label: "9:16 Dọc (1080×1920 · TikTok / Reels / Shorts)",
  },
  "1:1": {
    width: 1024,
    height: 1024,
    exportW: 1080,
    exportH: 1080,
    label: "1:1 Vuông (1080×1080 · FB / IG Feed)",
  },
  "4:5": {
    width: 864,
    height: 1080,
    exportW: 1080,
    exportH: 1350,
    label: "4:5 Dọc Feed (1080×1350 · Meta App Ads)",
  },
  "16:9": {
    width: 1280,
    height: 720,
    exportW: 1920,
    exportH: 1080,
    label: "16:9 Ngang (1920×1080 · YouTube / Steam / Cover)",
  },
};

export type TabKey =
  | "office3d"
  | "adops"
  | "studio"
  | "competitors"
  | "kanban"
  | "overview"
  | "strategy"
  | "calendar"
  | "analytics"
  | "autopilot";

export interface AgentDTO {
  id: string;
  projectId: string;
  code: string;
  name: string;
  role: string;
  zone: string;
  zoneName: string;
  avatarColor: string;
  status: string;
  statusDetail: string;
  creditsUsed: number;
  autopilotEnabled: boolean;
  sortOrder: number;
}

export interface KanbanTaskDTO {
  id: string;
  projectId: string;
  assigneeId: string | null;
  title: string;
  description: string;
  contentDraft: string | null;
  imageUrl: string | null;
  imageType: string | null;
  imagePrompt: string | null;
  column: string;
  channel: string;
  priority: string;
  qaScore: number | null;
  qaNote: string | null;
  creditsCost: number;
  scheduledAt: string | null;
  sortOrder: number;
  assignee?: AgentDTO | null;
}

export interface AnalyticsMetricDTO {
  id: string;
  projectId: string;
  dateLabel: string;
  dayOrder: number;
  channel: string;
  reach: number;
  engagement: number;
  views: number;
  er: number;
  spend: number;
  cpi: number;
  isRealData: boolean;
}

export interface AdConnectionDTO {
  id: string;
  projectId: string;
  platform: string;
  accountId: string;
  hasToken?: boolean;
  syncUrl: string;
  status: string;
  lastSyncedAt: string | null;
  lastSyncNote: string | null;
}

export interface CompetitorGameDTO {
  id: string;
  projectId: string;
  store: string;
  externalId: string;
  title: string;
  developer: string;
  iconUrl: string;
  headerUrl: string | null;
  screenshotsJson: string;
  rating: number;
  ratingCount: number;
  genre: string;
  price: string;
  storeUrl: string;
  aiAnalysis: string;
}

export interface GameDocumentDTO {
  id: string;
  projectId: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  fileUrl: string;
  extractedText: string;
  aiSummary: string;
  suggestedHooks: string | null;
  createdAt: string;
}

export interface ProjectDTO {
  id: string;
  slug: string;
  name: string;
  industry: string;
  campaignName: string;
  status: string; // RUNNING | AT_RISK
  riskReason: string | null;
  progress: number;
  healthScore: number;
  brief: string;
  targetAudience: string;
  keyMessage: string;
  budget: string;
  timeline: string;
  dataSource: string;
  iosStoreUrl: string | null;
  androidStoreUrl: string | null;
  agents: AgentDTO[];
  tasks: KanbanTaskDTO[];
  metrics: AnalyticsMetricDTO[];
  competitors: CompetitorGameDTO[];
  documents: GameDocumentDTO[];
  adConnections: AdConnectionDTO[];
}

export const GAME_CHANNELS: ChannelKey[] = [
  "TikTok Game Ads",
  "Meta Reels",
  "Google UAC",
  "App Store / Play",
  "YouTube / Streamer",
];

export const KANBAN_COLUMNS: {
  key: KanbanColumnKey;
  label: string;
  accent: string;
  badgeClass: string;
  headerBg: string;
}[] = [
  {
    key: "IDEA",
    label: "Ý tưởng Hook / Brief",
    accent: "#64748b",
    badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
    headerBg: "bg-slate-50 border-slate-200",
  },
  {
    key: "IN_PROGRESS",
    label: "Đang sản xuất",
    accent: "#2563eb",
    badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
    headerBg: "bg-blue-50/70 border-blue-200",
  },
  {
    key: "PENDING_APPROVAL",
    label: "Chờ duyệt Creative",
    accent: "#d97706",
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
    headerBg: "bg-amber-50/80 border-amber-200",
  },
  {
    key: "SCHEDULED",
    label: "Đã lên Camp / Lịch",
    accent: "#7c3aed",
    badgeClass: "bg-violet-50 text-violet-700 border-violet-200",
    headerBg: "bg-violet-50/70 border-violet-200",
  },
  {
    key: "PUBLISHED",
    label: "Đang chạy Live UA",
    accent: "#059669",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
    headerBg: "bg-emerald-50/70 border-emerald-200",
  },
];

export const AGENT_STATUS_META: Record<
  string,
  { label: string; shortLabel: string; dotClass: string; badgeClass: string }
> = {
  WORKING: {
    label: "Đang làm Creative",
    shortLabel: "Đang làm",
    dotClass: "bg-blue-500 animate-pulse",
    badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
  },
  WAITING_APPROVAL: {
    label: "Chờ phê duyệt",
    shortLabel: "Chờ duyệt",
    dotClass: "bg-amber-500 animate-pulse",
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
  },
  JUST_FINISHED: {
    label: "Vừa lên Camp xong",
    shortLabel: "Vừa xong",
    dotClass: "bg-emerald-500",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  IDLE: {
    label: "Đang nghỉ khu Arcade",
    shortLabel: "Đang rảnh",
    dotClass: "bg-slate-400",
    badgeClass: "bg-slate-100 text-slate-600 border-slate-200",
  },
};

export const CHANNEL_META: Record<
  string,
  { color: string; badgeClass: string }
> = {
  "TikTok Game Ads": {
    color: "#06b6d4",
    badgeClass: "bg-slate-900 text-cyan-300 border-slate-800",
  },
  "Meta Reels": {
    color: "#2563eb",
    badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
  },
  "Google UAC": {
    color: "#ea580c",
    badgeClass: "bg-orange-50 text-orange-700 border-orange-200",
  },
  "App Store / Play": {
    color: "#059669",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  "YouTube / Streamer": {
    color: "#e11d48",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
  },
};

export const PRIORITY_META: Record<
  string,
  { label: string; badgeClass: string }
> = {
  HIGH: {
    label: "Ưu tiên cao",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
  },
  MEDIUM: {
    label: "Trung bình",
    badgeClass: "bg-sky-50 text-sky-700 border-sky-200",
  },
  LOW: {
    label: "Thấp",
    badgeClass: "bg-slate-100 text-slate-600 border-slate-200",
  },
};

export const ZONE_META: Record<
  string,
  {
    title: string;
    shortTitle: string;
    subtitle: string;
    accentColor: string;
    borderClass: string;
    bgClass: string;
  }
> = {
  STRATEGY: {
    title: "1. Phòng Chiến Lược UA & Game Launch",
    shortTitle: "Chiến Lược UA",
    subtitle: "Hoạch định Global/SEA Launch, phân bổ CPI/ROAS & lộ trình LiveOps",
    accentColor: "#6366f1",
    borderClass: "border-indigo-200",
    bgClass: "bg-indigo-50/50",
  },
  CREATIVE: {
    title: "2. Studio Creative & Game Ads",
    shortTitle: "Studio Game Ads",
    subtitle: "Sản xuất Hook 3s, kịch bản UGC, ASO Store, Key Art & dựng Gameplay VFX",
    accentColor: "#ec4899",
    borderClass: "border-pink-200",
    bgClass: "bg-pink-50/40",
  },
  APPROVAL: {
    title: "3. Bàn Kiểm Duyệt Creative Trung Tâm",
    shortTitle: "Bàn Kiểm Duyệt",
    subtitle: "Rà soát chính sách Store/Ads (chống Misleading) & chờ Sếp duyệt",
    accentColor: "#f59e0b",
    borderClass: "border-amber-300",
    bgClass: "bg-amber-50/60",
  },
  PUBLISHING: {
    title: "4. Trạm Phát Hành, Streamer & Cộng Đồng",
    shortTitle: "Phát Hành & KOL",
    subtitle: "Đẩy camp đa kênh, phát Giftcode Pre-reg, booking Streamer & Discord",
    accentColor: "#3b82f6",
    borderClass: "border-blue-200",
    bgClass: "bg-blue-50/40",
  },
  OPTIMIZATION: {
    title: "5. Trung Tâm Tối Ưu UA & Hologram AI",
    shortTitle: "Hologram UA Core",
    subtitle: "Đấu thầu CPI / tROAS thời gian thực, tối ưu Playable Endcard & IPM",
    accentColor: "#06b6d4",
    borderClass: "border-cyan-200",
    bgClass: "bg-cyan-50/50",
  },
  ANALYTICS: {
    title: "6. Phòng Telemetry & Phân Tích ROAS",
    shortTitle: "Telemetry & ROAS",
    subtitle: "Theo dõi Installs, CTR, Retention D1/D7 & cảnh báo Creative Fatigue",
    accentColor: "#a855f7",
    borderClass: "border-purple-200",
    bgClass: "bg-purple-50/40",
  },
};
