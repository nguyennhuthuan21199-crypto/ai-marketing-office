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
  | "storyboard"
  | "competitors"
  | "kanban"
  | "overview"
  | "strategy"
  | "calendar"
  | "analytics"
  | "autopilot";

export interface AdFontOption {
  id: string;
  shortName: string;
  label: string;
  family: string;
  cssName: string;
  weight: number;
  sample: string;
}

export const VIETNAMESE_AD_FONTS: AdFontOption[] = [
  {
    id: "be-vietnam",
    shortName: "Be Vietnam Pro",
    label: "Be Vietnam Pro (Hiện đại · Chuẩn UA)",
    family: '"Be Vietnam Pro", system-ui, sans-serif',
    cssName: "Be Vietnam Pro",
    weight: 900,
    sample: "SIÊU PHẨM ĐẠI CHIẾN",
  },
  {
    id: "montserrat",
    shortName: "Montserrat",
    label: "Montserrat Black (Đậm chắc · Game RPG)",
    family: '"Montserrat", system-ui, sans-serif',
    cssName: "Montserrat",
    weight: 900,
    sample: "NHẬN THẦN BINH SSR",
  },
  {
    id: "oswald",
    shortName: "Oswald",
    label: "Oswald Bold (Cao gọn · Công thành SLG)",
    family: '"Oswald", system-ui, sans-serif',
    cssName: "Oswald",
    weight: 700,
    sample: "CÔNG THÀNH ĐẠI CHIẾN",
  },
  {
    id: "anton",
    shortName: "Anton Impact",
    label: "Anton Impact (Siêu đập mắt · Hook 3s)",
    family: '"Anton", Impact, sans-serif',
    cssName: "Anton",
    weight: 400,
    sample: "99% NGƯỜI CHƠI THUA!",
  },
  {
    id: "baloo",
    shortName: "Baloo 2",
    label: "Baloo 2 ExtraBold (Bo tròn · Casual / Puzzle)",
    family: '"Baloo 2", system-ui, sans-serif',
    cssName: "Baloo 2",
    weight: 800,
    sample: "NỔ COMBO QUÀ TÂN THỦ",
  },
  {
    id: "chakra",
    shortName: "Chakra Petch",
    label: "Chakra Petch (Góc cạnh · Sci-Fi / E-Sports)",
    family: '"Chakra Petch", system-ui, sans-serif',
    cssName: "Chakra Petch",
    weight: 700,
    sample: "ĐẤU TRƯỜNG CYBER PK",
  },
  {
    id: "noto-serif",
    shortName: "Noto Serif",
    label: "Noto Serif Black (Cổ trang · Kiếm hiệp)",
    family: '"Noto Serif", Georgia, serif',
    cssName: "Noto Serif",
    weight: 900,
    sample: "TUYỆT ĐỈNH KIẾM HIỆP",
  },
];

export interface CuratedDemoAsset {
  id: string;
  title: string;
  badge: string;
  imageUrl: string;
  promptTemplate: string;
  artStyleHint: string;
}

export const CURATED_DEMO_ASSETS: CuratedDemoAsset[] = [
  {
    id: "demo-ugc-cafe",
    title: "Demo Bạn Nữ Cầm Máy (UGC Cafe)",
    badge: "CTR Cao Nhất",
    imageUrl: "/generated/demo-ugc-cafe.webp",
    promptTemplate:
      "Ảnh chụp thật bạn nữ ngồi bàn gỗ quán cafe nắng ấm hào hứng cầm ngang điện thoại chiến trận đánh Boss rực lửa",
    artStyleHint:
      "Photorealistic real-life photograph shot on Sony A7R V 35mm f/1.4 lens, authentic natural lighting, realistic human skin and hands, shallow depth of field",
  },
  {
    id: "demo-ugc-room",
    title: "Demo Game Thủ Phòng LED Cầm Máy",
    badge: "UGC Đời Thực",
    imageUrl: "/generated/demo-ugc-room.webp",
    promptTemplate:
      "Ảnh chụp thật nam game thủ cười phấn khích trong phòng gaming ánh đèn LED ấm cầm ngang điện thoại chiến kiếm sĩ rồng lửa",
    artStyleHint:
      "Photorealistic real-life photograph shot on Sony A7R V 35mm f/1.4 lens, warm ambient room lighting, realistic skin and hands",
  },
  {
    id: "demo-fire-dragon",
    title: "Demo Đại Kiếm Lửa Đấu Rồng Khổng Lồ",
    badge: "UE5 Điện Ảnh",
    imageUrl: "/generated/demo-fire-dragon.webp",
    promptTemplate:
      "Hiệp sĩ giáp chiến cầm đại kiếm dung nham phát sáng đối diện Rồng Lửa khổng lồ gầm vang trên đỉnh núi đá",
    artStyleHint:
      "AAA 3D mobile game Unreal Engine 5 key art, dramatic volumetric lighting, glowing weapon VFX, ultra detailed",
  },
  {
    id: "demo-gacha-chest",
    title: "Demo Mở Rương Nổ Thần Binh SSR",
    badge: "FOMO / Giftcode",
    imageUrl: "/generated/demo-gacha-chest.webp",
    promptTemplate:
      "Rương kho báu hoàng kim chạm khắc tinh xảo bật mở tung luồng sáng vàng kim và hàng loạt thần kiếm SSR lơ lửng",
    artStyleHint:
      "AAA 3D mobile game Unreal Engine 5 key art, dramatic volumetric lighting, glowing weapon VFX, ultra detailed",
  },
  {
    id: "demo-rpg-boss",
    title: "Demo Đại Chiến Rồng Boss 5% HP",
    badge: "Playable RPG",
    imageUrl: "/generated/rpg-boss-playable.jpg",
    promptTemplate:
      "Chiến binh giáp hoàng kim tung tuyệt kỹ kiếm khí đối đầu Rồng Lửa khổng lồ trên đỉnh vách đá cổ đại",
    artStyleHint:
      "AAA 3D mobile game Unreal Engine 5 key art, dramatic volumetric lighting, glowing weapon VFX, ultra detailed",
  },
  {
    id: "demo-lv1-lv99",
    title: "Demo Tiến Hóa Tân Thủ Lv.1 → Lv.99",
    badge: "Progression",
    imageUrl: "/generated/rpg-lv1-lv99.jpg",
    promptTemplate:
      "Khung hình đối lập sự lột xác ngoạn mục từ nhân vật tân thủ áo vải Lv.1 tiến hóa thành Chiến Thần giáp rồng phát sáng Lv.99",
    artStyleHint:
      "AAA 3D mobile game Unreal Engine 5 key art, dramatic volumetric lighting, high contrast progression comparison",
  },
  {
    id: "demo-puzzle-blocks",
    title: "Demo Giải Đố Khối Gỗ & Pha Lê",
    badge: "Casual / ASMR",
    imageUrl: "/generated/puzzle-block-fail.jpg",
    promptTemplate:
      "Bàn cờ giải đố 3D khối gỗ và đá quý pha lê phát sáng bùng nổ hiệu ứng chuỗi combo cầu vồng mãn nhãn",
    artStyleHint:
      "Bright colorful 3D tactile casual mobile puzzle game render, glossy blocks and gems, satisfying high contrast lighting",
  },
  {
    id: "demo-lava-rescue",
    title: "Demo Thử Thách Giải Cứu 99% Thua",
    badge: "Fail-Hook 3s",
    imageUrl: "/generated/puzzle-lava-rescue.jpg",
    promptTemplate:
      "Màn thử thách rút chốt giải đố 3D kịch tính với kho báu vàng rực và bẫy dung nham nóng chảy",
    artStyleHint:
      "Bright colorful 3D tactile casual mobile puzzle game render, Pixar-level 3D materials, dramatic lava glow",
  },
];

export interface GameAssetDTO {
  id: string;
  projectId: string;
  kind: string; // REAL_GAME | DEMO_REF
  title: string;
  imageUrl: string;
  notes: string;
  createdAt: string;
}

export interface StoryboardFrameDTO {
  frameIndex: number;
  timeRange: string;
  phaseTitle: string;
  visualDescription: string;
  overlayText: string;
  voiceover: string;
  sfx: string;
  imageUrl: string;
  imageSource?: string;
}

export interface StoryboardDTO {
  id: string;
  projectId: string;
  title: string;
  formula: string;
  channel: string;
  aspectRatio: string;
  hooksJson: string;
  framesJson: string;
  createdAt: string;
  updatedAt: string;
}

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
  gameAssets?: GameAssetDTO[];
  storyboards?: StoryboardDTO[];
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
