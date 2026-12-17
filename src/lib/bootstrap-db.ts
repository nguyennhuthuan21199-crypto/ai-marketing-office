import { prisma } from "@/lib/prisma";
import { syncProjectState } from "@/lib/sync";

const STARTER_AGENTS = [
  {
    code: "cmo",
    name: "Minh Quân",
    role: "Giám đốc UA & Game CMO",
    zone: "STRATEGY",
    zoneName: "Phòng Chiến Lược UA",
    avatarColor: "#6366f1",
    creditsUsed: 180,
    autopilotEnabled: false,
    sortOrder: 1,
  },
  {
    code: "planner",
    name: "Khánh Vy",
    role: "Kế hoạch LiveOps & Launch",
    zone: "STRATEGY",
    zoneName: "Phòng Chiến Lược UA",
    avatarColor: "#8b5cf6",
    creditsUsed: 140,
    autopilotEnabled: true,
    sortOrder: 2,
  },
  {
    code: "copywriter",
    name: "Bảo Ngọc",
    role: "Biên kịch Hook 3s & UGC",
    zone: "CREATIVE",
    zoneName: "Studio Game Ads",
    avatarColor: "#ec4899",
    creditsUsed: 245,
    autopilotEnabled: true,
    sortOrder: 3,
  },
  {
    code: "seo",
    name: "Hoàng Nam",
    role: "Chuyên viên ASO Store",
    zone: "CREATIVE",
    zoneName: "Studio Game Ads",
    avatarColor: "#14b8a6",
    creditsUsed: 190,
    autopilotEnabled: true,
    sortOrder: 4,
  },
  {
    code: "designer",
    name: "Thanh Tùng",
    role: "Thiết kế Key Art & Endcard",
    zone: "CREATIVE",
    zoneName: "Studio Game Ads",
    avatarColor: "#f59e0b",
    creditsUsed: 290,
    autopilotEnabled: false,
    sortOrder: 5,
  },
  {
    code: "video",
    name: "Phương Thảo",
    role: "Dựng Gameplay & VFX Ads",
    zone: "CREATIVE",
    zoneName: "Studio Game Ads",
    avatarColor: "#f43f5e",
    creditsUsed: 265,
    autopilotEnabled: false,
    sortOrder: 6,
  },
  {
    code: "qa",
    name: "Thiên Ân",
    role: "Kiểm duyệt Ads & Policy",
    zone: "APPROVAL",
    zoneName: "Bàn Kiểm Duyệt Trung Tâm",
    avatarColor: "#10b981",
    creditsUsed: 115,
    autopilotEnabled: true,
    sortOrder: 7,
  },
  {
    code: "publisher",
    name: "Gia Huy",
    role: "Điều phối Phát hành Ads",
    zone: "PUBLISHING",
    zoneName: "Trạm Phát Hành & KOL",
    avatarColor: "#3b82f6",
    creditsUsed: 95,
    autopilotEnabled: false,
    sortOrder: 8,
  },
  {
    code: "email",
    name: "Thu Hà",
    role: "CRM Pre-reg & Giftcode",
    zone: "PUBLISHING",
    zoneName: "Trạm Phát Hành & KOL",
    avatarColor: "#06b6d4",
    creditsUsed: 75,
    autopilotEnabled: false,
    sortOrder: 9,
  },
  {
    code: "kol",
    name: "Quỳnh Anh",
    role: "Booking Streamer & KOL",
    zone: "PUBLISHING",
    zoneName: "Trạm Phát Hành & KOL",
    avatarColor: "#d946ef",
    creditsUsed: 60,
    autopilotEnabled: false,
    sortOrder: 10,
  },
  {
    code: "community",
    name: "Đức Minh",
    role: "Quản trị Discord & Fanpage",
    zone: "PUBLISHING",
    zoneName: "Trạm Phát Hành & KOL",
    avatarColor: "#22c55e",
    creditsUsed: 85,
    autopilotEnabled: false,
    sortOrder: 11,
  },
  {
    code: "ads",
    name: "Tuấn Kiệt",
    role: "Chuyên viên Chạy UA Ads",
    zone: "OPTIMIZATION",
    zoneName: "Hologram UA Core",
    avatarColor: "#0ea5e9",
    creditsUsed: 210,
    autopilotEnabled: false,
    sortOrder: 12,
  },
  {
    code: "cro",
    name: "Lan Chi",
    role: "Tối ưu Playable & IPM",
    zone: "OPTIMIZATION",
    zoneName: "Hologram UA Core",
    avatarColor: "#64748b",
    creditsUsed: 130,
    autopilotEnabled: false,
    sortOrder: 13,
  },
  {
    code: "analyst",
    name: "Hải Đăng",
    role: "Phân tích CPI & ROAS",
    zone: "ANALYTICS",
    zoneName: "Phòng Telemetry & ROAS",
    avatarColor: "#a855f7",
    creditsUsed: 155,
    autopilotEnabled: true,
    sortOrder: 14,
  },
];

let bootstrappedInMemory = false;

/**
 * Tự động khởi tạo Văn phòng 14 Nhân viên Chibi & Dự án mẫu trong <300ms (0 tốn Token AI)
 * khi lần đầu tiên deploy lên Cloud Postgres (Supabase / Neon) mà DB còn trống.
 */
export async function ensureStudioBootstrapped(): Promise<void> {
  if (bootstrappedInMemory) return;

  const existingCount = await prisma.project.count();
  if (existingCount > 0) {
    bootstrappedInMemory = true;
    return;
  }

  const project = await prisma.project.create({
    data: {
      slug: "thien-kiem-mobile-rpg",
      name: "Thiên Kiếm Mobile - Action RPG",
      industry: "3D Open-World Action MMORPG (iOS / Android / PC)",
      campaignName: "Open Beta: Đại Chiến Liên Server & Tặng VIP10",
      status: "RUNNING",
      progress: 48,
      healthScore: 88,
      dataSource: "DEMO",
      brief:
        "Chiến dịch User Acquisition ra mắt Open Beta cho Thiên Kiếm Mobile tại Việt Nam & SEA. Điểm nhấn: PK tự do không khóa mục tiêu, săn Boss rơi đồ giao dịch trực tiếp, đăng nhập 7 ngày nhận Kỵ Thú SSR.",
      targetAudience:
        "Game thủ nam/nữ 18 - 35 tuổi yêu thích nhập vai kiếm hiệp/tiên hiệp, cày chay săn đồ và PK bang hội.",
      keyMessage:
        "Cày Chay Lên VIP10 — Săn Boss Rơi Đồ Hiếm Giao Dịch Tự Do! Nhập mã THIENKIEM999 nhận 100 vé quay SSR.",
      budget: "$30,000 / tháng",
      timeline: "17/12/2026 - 17/01/2027",
    },
  });

  const agentMap: Record<string, string> = {};
  for (const tpl of STARTER_AGENTS) {
    const created = await prisma.agent.create({
      data: {
        ...tpl,
        projectId: project.id,
      },
    });
    agentMap[tpl.code] = created.id;
  }

  const starterTasks = [
    {
      title: "Khung phân bổ ngân sách UA Open Beta ($1,000/ngày · tROAS D7 > 42%)",
      description: "Phân bổ 45% TikTok Game Ads, 30% Meta Reels, 25% Google UAC.",
      contentDraft:
        "Chiến lược 3 tầng Ad Set: Broad AutoML (50%) + Core RPG Gamers (30%) + Lookalike Whale Payers 2% (20%). Trần CPI mục tiêu: $0.58.",
      column: "PUBLISHED",
      channel: "Google UAC",
      priority: "HIGH",
      assigneeId: agentMap.cmo,
      qaScore: 96,
      qaNote: "Đã chuẩn hóa UTM & sự kiện MMP.",
      creditsCost: 35,
      scheduledAt: "2026-12-17",
    },
    {
      title: "Kịch bản Hook 3s UGC Handcam: 'Tưởng game hút máu ai ngờ cày chay lên VIP!'",
      description: "Quay góc nhìn tay thật mở rương Boss rơi thần binh SSR ngay 3 giây đầu.",
      contentDraft:
        "[00-03s] Cảnh tay thật đập bàn: 'Đừng nạp tiền vội! Nhập code THIENKIEM999 nổ luôn Kiếm SSR!' + SFX chuông vàng rơi dồn dập.",
      column: "IN_PROGRESS",
      channel: "TikTok Game Ads",
      priority: "HIGH",
      assigneeId: agentMap.copywriter,
      creditsCost: 30,
      scheduledAt: "2026-12-18",
    },
    {
      title: "Tối ưu ASO App Store & Google Play: Bộ từ khóa 'game kiếm hiệp cày chay'",
      description: "Chuẩn hóa Tiêu đề 30 ký tự, Phụ đề và 5 khung Screenshot dọc 9:16.",
      contentDraft:
        "Title: Thiên Kiếm Mobile: PK Tự Do | Subtitle: Săn Boss Rơi Đồ - Tặng VIP10",
      column: "IN_PROGRESS",
      channel: "App Store / Play",
      priority: "MEDIUM",
      assigneeId: agentMap.seo,
      creditsCost: 25,
      scheduledAt: "2026-12-19",
    },
    {
      title: "Thiết kế Playable Endcard 9:16: Chạm chọn Vũ Khí kết liễu Hỏa Long Boss",
      description: "Endcard tương tác 2 nút bấm kéo CTR sang Store > 4.8%.",
      contentDraft:
        "Thanh máu Boss còn 1% đỏ nhấp nháy + 2 nút phát sáng: [Trảm Thiên Kiếm] vs [Huyền Băng Cung] -> CTA: Tải Ngay Nhận SSR.",
      column: "PENDING_APPROVAL",
      channel: "TikTok Game Ads",
      priority: "HIGH",
      assigneeId: agentMap.designer,
      qaScore: 93,
      qaNote: "Bố cục tương phản tốt, chờ Sếp duyệt tại Bàn Kiểm Duyệt.",
      creditsCost: 40,
      scheduledAt: "2026-12-18",
    },
    {
      title: "Dựng Highlight PK Công Thành Chiến 60fps + SFX Combo Rung Màn Hình",
      description: "Video 22 giây dồn nhịp combat liên server cho Meta Reels.",
      contentDraft:
        "Ghép cảnh 50vs50 tung chiêu cuối + bảng sát thương nhảy số vàng + Endcard mã quà tặng.",
      column: "PENDING_APPROVAL",
      channel: "Meta Reels",
      priority: "HIGH",
      assigneeId: agentMap.video,
      qaScore: 91,
      qaNote: "Âm thanh SFX sống động, chờ Sếp duyệt xuất bản.",
      creditsCost: 35,
      scheduledAt: "2026-12-19",
    },
    {
      title: "Chuỗi thông báo Giftcode Tân Thủ & Sự kiện Đua Top Lực Chiến Tuần 1",
      description: "Giữ chân người chơi D1 > 42% và D7 > 16%.",
      contentDraft:
        "Lịch phát quà mốc 12h & 20h mỗi ngày kèm thông báo đẩy săn Boss Thế Giới.",
      column: "PENDING_APPROVAL",
      channel: "App Store / Play",
      priority: "MEDIUM",
      assigneeId: agentMap.email,
      qaScore: 94,
      qaNote: "Sẵn sàng lên lịch.",
      creditsCost: 20,
      scheduledAt: "2026-12-20",
    },
    {
      title: "Cấu hình Chiến dịch Test CPI & tROAS D7 đợt 1 trên Meta & TikTok",
      description: "Sẵn sàng xuất gói CSV Bulk Import trong tab Kết Nối & Set Camp Ads.",
      contentDraft: null,
      column: "IN_PROGRESS",
      channel: "Meta Reels",
      priority: "HIGH",
      assigneeId: agentMap.ads,
      creditsCost: 25,
      scheduledAt: "2026-12-20",
    },
  ];

  for (const t of starterTasks) {
    await prisma.kanbanTask.create({
      data: {
        ...t,
        projectId: project.id,
      },
    });
  }

  const days = ["11/12", "12/12", "13/12", "14/12", "15/12", "16/12", "17/12"];
  const channels = [
    { ch: "TikTok Game Ads", mult: 1.45, er: 5.1 },
    { ch: "Meta Reels", mult: 0.95, er: 4.1 },
    { ch: "Google UAC", mult: 1.15, er: 4.5 },
    { ch: "App Store / Play", mult: 0.42, er: 35.0 },
  ];

  for (let i = 0; i < days.length; i++) {
    for (const c of channels) {
      const reach = Math.round((48000 + i * 11000) * c.mult);
      const views = Math.round(reach * 0.68);
      const engagement = Math.round(reach * 0.023);
      await prisma.analyticsMetric.create({
        data: {
          projectId: project.id,
          dateLabel: days[i],
          dayOrder: i + 1,
          channel: c.ch,
          reach,
          views,
          engagement,
          er: Number((c.er + i * 0.1).toFixed(1)),
          spend: 0,
          cpi: 0,
          isRealData: false,
        },
      });
    }
  }

  await syncProjectState(prisma, project.id);
  bootstrappedInMemory = true;
}
