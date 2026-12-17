import { PrismaClient } from "@prisma/client";
import { syncProjectState } from "../src/lib/sync";
import { searchAppStoreGames, searchSteamGames } from "../src/lib/competitor-spy";

const prisma = new PrismaClient();

const GAME_AGENT_TEMPLATES = [
  // Zone 1: Phòng Chiến Lược UA & Game Launch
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
  // Zone 2: Studio Creative & Game Ads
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
  // Zone 3: Bàn Kiểm Duyệt Creative Trung Tâm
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
  // Zone 4: Trạm Phát Hành, Streamer & Cộng Đồng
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
    creditsUsed: 65,
    autopilotEnabled: true,
    sortOrder: 11,
  },
  // Zone 5: Trung Tâm Tối Ưu UA & Hologram AI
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
    creditsUsed: 85,
    autopilotEnabled: false,
    sortOrder: 13,
  },
  // Zone 6: Phòng Telemetry & Phân Tích ROAS
  {
    code: "analyst",
    name: "Hải Đăng",
    role: "Phân tích CPI & ROAS",
    zone: "ANALYTICS",
    zoneName: "Phòng Telemetry & ROAS",
    avatarColor: "#a855f7",
    creditsUsed: 130,
    autopilotEnabled: true,
    sortOrder: 14,
  },
];

async function main() {
  await prisma.analyticsMetric.deleteMany();
  await prisma.kanbanTask.deleteMany();
  await prisma.agent.deleteMany();
  await prisma.project.deleteMany();

  // =========================================================================
  // GAME 1: Thiên Kiếm Mobile - Action RPG (Đang chạy · CPI & ROAS vượt KPI)
  // =========================================================================
  const rpgGame = await prisma.project.create({
    data: {
      slug: "thien-kiem-mobile-rpg",
      name: "Thiên Kiếm Mobile - Action RPG",
      industry: "Open-World Martial Arts MMORPG (iOS / Android / PC)",
      campaignName: "Open Beta: Đại Chiến Liên Server & Ra Mắt Phái Ảnh Vũ",
      status: "RUNNING",
      riskReason: null,
      progress: 64,
      healthScore: 91,
      brief:
        "Chiến dịch User Acquisition (UA) quy mô lớn mở Server Open Beta cho Thiên Kiếm Mobile tại Việt Nam & SEA. Đẩy mạnh video Gameplay 9:16 khoe đồ họa Unreal 5, cơ chế khinh công không giới hạn, PK 100vs100 không giật lag và tặng 100 vé quay Thần Binh + Giftcode VIP8 ngay khi tải game.",
      targetAudience:
        "Game thủ Nam/Nữ 18 - 38 tuổi yêu thích nhập vai kiếm hiệp/tiên hiệp, thích PK bang hội, săn Boss rơi đồ tự do giao dịch và sưu tầm ngoại trang thần thú.",
      keyMessage:
        "Nhất Kiếm Định Giang Sơn — Đăng nhập nhận ngay 100 lượt quay & Thần Kiếm Tuyệt Thế (CPI mục tiêu < $0.72, D7 ROAS > 40%).",
      budget: "$45,000 / tháng (UA + Streamer)",
      timeline: "01/12/2026 - 31/12/2026",
    },
  });

  const rpgAgents: Record<string, string> = {};
  for (const tpl of GAME_AGENT_TEMPLATES) {
    const created = await prisma.agent.create({
      data: { ...tpl, projectId: rpgGame.id },
    });
    rpgAgents[tpl.code] = created.id;
  }

  const rpgTasks = [
    // PUBLISHED (Đang chạy Live UA)
    {
      title: "Khung phân bổ ngân sách UA Open Beta ($1,500/ngày · tROAS D7)",
      description:
        "Chia tỷ trọng 45% TikTok Game Ads, 30% Google UAC, 15% Meta Reels, 10% Streamer Showmatch.",
      contentDraft:
        "Chiến dịch tROAS D7 đạt 44.2% sau 72h học máy. Nhóm video Boss Fight Rồng Hắc Ám đang dẫn đầu IPM = 21.6.",
      column: "PUBLISHED",
      channel: "Google UAC",
      priority: "HIGH",
      assigneeCode: "cmo",
      qaScore: 97,
      qaNote: "Cấu trúc tracking AppsFlyer MMP & SKAdNetwork chuẩn 100%.",
      creditsCost: 40,
      scheduledAt: "2026-12-10",
      sortOrder: 1,
    },
    {
      title: "Video Ad Win #1: Lv.1 Bị Đuổi Khỏi Bang vs Lv.99 Thức Tỉnh Thần Kiếm",
      description:
        "Clip 27s mở đầu nhân vật mặc đồ tân thủ bị chê lực chiến thấp, nhặt Bí Kíp Ảnh Vũ hóa kiếm khí quét sạch bãi quái.",
      contentDraft:
        "[00-03s HOOK] Thanh lực chiến nhảy từ 1.200 lên 9.999.999 + SFX tiếng rút kiếm kim loại vang dội.\n[04-20s GAMEPLAY] Combo 4 chiêu khinh công chém Boss rơi Rương Đỏ.\n[21-27s CTA] Nhập mã THIENKIEM999 nhận Thần Kiếm SSR!",
      imageUrl: "/generated/rpg-lv1-lv99.jpg",
      imageType: "HOOK_KEYFRAME",
      imagePrompt: "Dynamic split transformation from novice swordsman to golden legendary armored warrior wielding blazing divine sword",
      column: "PUBLISHED",
      channel: "TikTok Game Ads",
      priority: "HIGH",
      assigneeCode: "publisher",
      qaScore: 95,
      qaNote: "CTR đạt 5.3%, không vi phạm chính sách phóng đại gameplay.",
      creditsCost: 35,
      scheduledAt: "2026-12-12",
      sortOrder: 2,
    },
    {
      title: "Báo cáo Telemetry Cohort D1/D7 & điểm rơi thoát Tutorial",
      description:
        "Đối chiếu tỷ lệ giữ chân D1 theo từng nhóm Creative Hook (Progression vs Boss Fight).",
      contentDraft:
        "User đến từ video Gameplay PK thực tế có D1 Retention 42.5% và tỷ lệ nạp đầu 8.4% (cao gấp 1.7x nhóm UGC hài).",
      column: "PUBLISHED",
      channel: "App Store / Play",
      priority: "MEDIUM",
      assigneeCode: "analyst",
      qaScore: 94,
      qaNote: "Khớp dữ liệu Firebase & AppsFlyer.",
      creditsCost: 25,
      scheduledAt: "2026-12-14",
      sortOrder: 3,
    },
    // SCHEDULED (Đã lên Camp / Lịch)
    {
      title: "Lộ trình LiveOps Sự kiện Công Thành Chiến Liên Server Tuần 3",
      description:
        "Chuỗi nhiệm vụ đua Top Bang Hội kết hợp đợt retargeting người chơi nghỉ > 3 ngày.",
      contentDraft:
        "Mở Server S15 - Tuyệt Đỉnh ngày 18/12 kèm nhân đôi tỷ lệ rớt trang bị Hoàng Kim.",
      column: "SCHEDULED",
      channel: "Meta Reels",
      priority: "HIGH",
      assigneeCode: "planner",
      qaScore: 92,
      qaNote: "Đồng bộ lịch bảo trì với đội vận hành Game.",
      creditsCost: 30,
      scheduledAt: "2026-12-18",
      sortOrder: 1,
    },
    // PENDING_APPROVAL (Chờ duyệt tại Bàn Kiểm Duyệt Trung Tâm)
    {
      title: "Playable Endcard Tương Tác: Chọn 1 Trong 3 Tuyệt Kỹ Kết Liễu Boss",
      description:
        "Màn hình Endcard HTML5 9:16 cho người xem bấm trực tiếp nút 'Vạn Kiếm Quy Tông' nổ sát thương chí mạng 999K.",
      contentDraft:
        "UI gồm thanh máu Boss còn 5% nhấp nháy đỏ + Bàn tay con trỏ gợi ý chạm vào icon kỹ năng Rồng Băng -> Hiệu ứng nổ vàng màn hình + nút 'Tải Ngay Nhận Tướng'.",
      imageUrl: "/generated/rpg-boss-playable.jpg",
      imageType: "PLAYABLE_ENDCARD",
      imagePrompt: "Epic 3D martial arts warrior with glowing cyan sword facing giant dark shadow dragon boss in ancient temple arena",
      column: "PENDING_APPROVAL",
      channel: "Google UAC",
      priority: "HIGH",
      assigneeCode: "designer",
      qaScore: 91,
      qaNote: "Dung lượng nhẹ 1.4MB (< chuẩn 2MB MRAID), chờ Sếp duyệt nút CTA.",
      creditsCost: 45,
      scheduledAt: "2026-12-19",
      sortOrder: 1,
    },
    {
      title: "Chiến dịch Push & Email Giftcode S15 cho 38.000 Game thủ Pre-register",
      description:
        "Phát mã code cá nhân hóa tặng Tọa Kỵ Bạch Hổ + 5.000 Kim Nguyên Bảo.",
      contentDraft:
        "Tiêu đề: [Thiên Kiếm Mobile] Đại Hiệp ơi, Server S15 khai mở 10:00 sáng mai — Nhận ngay Bạch Hổ Chí Tôn!",
      column: "PENDING_APPROVAL",
      channel: "App Store / Play",
      priority: "MEDIUM",
      assigneeCode: "email",
      qaScore: 89,
      qaNote: "Mã Giftcode hoạt động tốt, chờ Sếp xác nhận thời hạn nhập code.",
      creditsCost: 20,
      scheduledAt: "2026-12-18",
      sortOrder: 2,
    },
    // IN_PROGRESS (Đang ngồi làm tại Studio & Trạm Hologram)
    {
      title: "Kịch bản Hook 3s UGC Handcam: 'Tưởng game hút máu ai ngờ cày chay lên VIP!'",
      description:
        "Quay góc nhìn điện thoại thật trên tay game thủ đi săn Boss Thế Giới nhặt trang bị đỏ bán lấy KNB.",
      contentDraft:
        "[0-3s] Quay cận tay bấm mở rương Boss rơi Kiếm Tuyệt Thế + voice ngạc nhiên: 'Ơ kìa không nạp 1 xu vẫn rớt đồ Đỏ giao dịch tự do anh em ơi!'...",
      column: "IN_PROGRESS",
      channel: "TikTok Game Ads",
      priority: "HIGH",
      assigneeCode: "copywriter",
      qaScore: null,
      qaNote: null,
      creditsCost: 30,
      scheduledAt: "2026-12-20",
      sortOrder: 1,
    },
    {
      title: "Tối ưu ASO App Store & Google Play: Bộ từ khóa 'game kiếm hiệp cày chay'",
      description:
        "Cập nhật Short Description 80 ký tự và A/B test Icon Phái Ảnh Vũ nền lửa xanh.",
      contentDraft:
        "Đang chạy Google Play Store Listing Experiment đối chiếu CVR giữa Icon Kiếm Khách vs Icon Rồng Băng...",
      column: "IN_PROGRESS",
      channel: "App Store / Play",
      priority: "MEDIUM",
      assigneeCode: "seo",
      qaScore: null,
      qaNote: null,
      creditsCost: 30,
      scheduledAt: "2026-12-21",
      sortOrder: 2,
    },
    {
      title: "Dựng Video Gameplay 60fps: PK 100vs100 Công Thành Chiến + SFX Rung Chấn",
      description:
        "Cắt nhịp nhanh theo bass trống chiến trận, zoom cận cảnh chiêu cuối của 5 môn phái.",
      contentDraft:
        "Đang mix lớp âm thanh tiếng kiếm chạm nhau, hiệu ứng slow-motion 0.4s trước khi nổ sát thương AOE...",
      column: "IN_PROGRESS",
      channel: "Meta Reels",
      priority: "HIGH",
      assigneeCode: "video",
      qaScore: null,
      qaNote: null,
      creditsCost: 35,
      scheduledAt: "2026-12-21",
      sortOrder: 3,
    },
    {
      title: "Scale +30% ngân sách nhóm TikTok Spark Ads đang có CPI $0.58",
      description:
        "Nhân bản sang tệp Lookalike 2% người từng nạp IAP các tựa game MMORPG.",
      contentDraft:
        "Đang theo dõi chỉ số IPM 22.1 và giữ trần giá thầu Cost Cap ở $0.68...",
      column: "IN_PROGRESS",
      channel: "TikTok Game Ads",
      priority: "HIGH",
      assigneeCode: "ads",
      qaScore: null,
      qaNote: null,
      creditsCost: 25,
      scheduledAt: "2026-12-20",
      sortOrder: 4,
    },
    // IDEA (Agent của các thẻ này hiện đang nghỉ ở Arcade Lounge chờ kích hoạt!)
    {
      title: "Showmatch Livestream: 4 Top Streamer Đại Chiến Lôi Đài 2vs2 tối Thứ Bảy",
      description:
        "Mỗi Streamer dẫn dắt 1 Bang hội server mới, phát 500 Giftcode giới hạn ngay trên sóng live.",
      contentDraft: null,
      column: "IDEA",
      channel: "YouTube / Streamer",
      priority: "HIGH",
      assigneeCode: "kol",
      qaScore: null,
      qaNote: null,
      creditsCost: 35,
      scheduledAt: "2026-12-23",
      sortOrder: 1,
    },
    {
      title: "Sự kiện Discord 'Khoe Nhân Vật Đẹp - Nhận Vé Ngoại Trang Tuyệt Sắc'",
      description:
        "Tăng lượng UGC tự nhiên từ hệ thống nặn mặt 3D chi tiết của Thiên Kiếm Mobile.",
      contentDraft: null,
      column: "IDEA",
      channel: "YouTube / Streamer",
      priority: "MEDIUM",
      assigneeCode: "community",
      qaScore: null,
      qaNote: null,
      creditsCost: 20,
      scheduledAt: "2026-12-24",
      sortOrder: 2,
    },
    {
      title: "Thử nghiệm A/B rút ngắn Playable Tutorial từ 5 bước xuống 2 chạm",
      description:
        "Kéo tỷ lệ hoàn thành Playable Ad từ 58% lên trên 75% trên mạng Unity & Applovin.",
      contentDraft: null,
      column: "IDEA",
      channel: "Google UAC",
      priority: "MEDIUM",
      assigneeCode: "cro",
      qaScore: null,
      qaNote: null,
      creditsCost: 25,
      scheduledAt: "2026-12-25",
      sortOrder: 3,
    },
  ];

  for (const t of rpgTasks) {
    const { assigneeCode, ...rest } = t;
    await prisma.kanbanTask.create({
      data: {
        ...rest,
        projectId: rpgGame.id,
        assigneeId: rpgAgents[assigneeCode],
      },
    });
  }

  const days = ["10/12", "11/12", "12/12", "13/12", "14/12", "15/12", "16/12"];
  const rpgMetrics: Record<
    string,
    { reach: number[]; engagement: number[]; views: number[]; er: number[] }
  > = {
    "TikTok Game Ads": {
      reach: [120000, 145000, 182000, 195000, 238000, 275000, 318000],
      engagement: [2150, 2680, 3490, 3810, 4820, 5690, 6720], // Installs
      views: [78000, 96000, 124000, 136000, 169000, 198000, 234000],
      er: [4.4, 4.6, 4.9, 5.0, 5.2, 5.4, 5.6], // CTR %
    },
    "Meta Reels": {
      reach: [82000, 89000, 96000, 104000, 118000, 129000, 142000],
      engagement: [1180, 1320, 1490, 1650, 1920, 2140, 2430],
      views: [51000, 57000, 63000, 69000, 79000, 88000, 98000],
      er: [3.5, 3.6, 3.8, 3.9, 4.1, 4.2, 4.4],
    },
    "Google UAC": {
      reach: [95000, 102000, 115000, 121000, 134000, 149000, 166000],
      engagement: [1540, 1690, 1960, 2110, 2410, 2720, 3120],
      views: [62000, 68000, 77000, 82000, 93000, 104000, 118000],
      er: [3.9, 4.0, 4.2, 4.3, 4.4, 4.5, 4.7],
    },
    "App Store / Play": {
      reach: [28000, 31000, 35500, 38000, 43500, 48200, 54000],
      engagement: [1920, 2180, 2560, 2790, 3260, 3680, 4210],
      views: [24500, 27200, 31400, 33800, 38900, 43100, 48600],
      er: [31.2, 32.0, 33.4, 34.1, 35.0, 35.8, 36.6], // Store CVR %
    },
  };

  for (let i = 0; i < days.length; i++) {
    for (const [channel, series] of Object.entries(rpgMetrics)) {
      await prisma.analyticsMetric.create({
        data: {
          projectId: rpgGame.id,
          dateLabel: days[i],
          dayOrder: i + 1,
          channel,
          reach: series.reach[i],
          engagement: series.engagement[i],
          views: series.views[i],
          er: series.er[i],
        },
      });
    }
  }
  await syncProjectState(prisma, rpgGame.id);

  // =========================================================================
  // GAME 2: Block Blast Mania - Puzzle 3D (Rủi ro · Creative Fatigue cần duyệt Hook mới)
  // =========================================================================
  const puzzleGame = await prisma.project.create({
    data: {
      slug: "block-blast-mania-puzzle",
      name: "Block Blast Mania: Puzzle 3D",
      industry: "Hybrid-Casual Brain Puzzle (F2P · IAA + IAP)",
      campaignName: "Global UA Scale — Winter ASMR Brain Challenge",
      status: "AT_RISK",
      riskReason:
        "Bão hòa Creative (Creative Fatigue): CTR trên Meta Reels giảm 21% sau 5 ngày, CPI tăng lên $0.39 (vượt trần $0.28) và 3 video Fail-Hook mới đang chờ Sếp phê duyệt gấp tại Bàn Kiểm Duyệt!",
      progress: 48,
      healthScore: 63,
      brief:
        "Mở rộng quy mô cài đặt toàn cầu (US, SEA, JP) cho tựa game xếp gạch giải đố 3D ASMR Block Blast Mania. Tận dụng tâm lý 'ngứa mắt muốn chơi hộ' bằng các video Fail-at-99% trong 3 giây đầu kết hợp âm thanh vỡ khối gỗ giòn tan để kéo CPI dưới $0.28 và IPM > 28.",
      targetAudience:
        "Người chơi Casual mọi lứa tuổi (16 - 50 tuổi), thích giải đố rèn trí não ngắn 3 phút lúc rảnh rỗi, nhạy với hiệu ứng ASMR và thử thách IQ.",
      keyMessage:
        "Chỉ 1% người chơi vượt qua màn 50 mà không xoay sai khối — Thử thách IQ của bạn ngay!",
      budget: "$30,000 / tháng",
      timeline: "05/12/2026 - 15/01/2027",
    },
  });

  const puzzleAgents: Record<string, string> = {};
  for (const tpl of GAME_AGENT_TEMPLATES) {
    const created = await prisma.agent.create({
      data: {
        ...tpl,
        projectId: puzzleGame.id,
        creditsUsed: Math.round(tpl.creditsUsed * 0.8),
      },
    });
    puzzleAgents[tpl.code] = created.id;
  }

  const puzzleTasks = [
    {
      title: "Chiến lược Creative Testing Matrix: 12 biến thể Fail-Hook mỗi tuần",
      description:
        "Công thức 3x4: 3 góc tâm lý (IQ Test, ASMR Relax, Near-Miss Fail) x 4 màu bàn cờ.",
      contentDraft: "Đã chốt quy trình kill mẫu quảng cáo nếu IPM < 18 sau 2.000 hiển thị.",
      column: "PUBLISHED",
      channel: "TikTok Game Ads",
      priority: "HIGH",
      assigneeCode: "cmo",
      qaScore: 95,
      qaNote: "Khung test rõ ràng, tối ưu ngân sách học máy.",
      creditsCost: 35,
      scheduledAt: "2026-12-11",
      sortOrder: 1,
    },
    {
      title: "Video ASMR Đập Vỡ Combo 8 Hàng Gạch Cầu Vồng Liên Tiếp",
      description:
        "Không thoại, chỉ dùng tiếng gỗ lách cách & tiếng nổ combo giòn rụm.",
      contentDraft: "Đạt 410.000 lượt xem TikTok, IPM = 29.4 tại thị trường SEA.",
      column: "PUBLISHED",
      channel: "TikTok Game Ads",
      priority: "HIGH",
      assigneeCode: "publisher",
      qaScore: 96,
      qaNote: "Thuần gameplay thật 100%, chuyển đổi cực cao.",
      creditsCost: 30,
      scheduledAt: "2026-12-13",
      sortOrder: 2,
    },
    // 3 hồ sơ PENDING_APPROVAL đang đứng quanh Bàn Kiểm Duyệt Trung Tâm
    {
      title: "Fail-Hook 9:16: 'Còn đúng 1 ô trống mà người chơi lại đặt lệch!'",
      description:
        "Bàn tay con trỏ ngập ngừng kéo khối chữ L đặt sai chỗ khiến cả bàn cờ khóa cứng đỏ rực + còi báo Fail.",
      contentDraft:
        "[0-2s] Bàn cờ sắp nổ 6 hàng, con trỏ run rẩy kéo khối chữ L.\n[2-4s] Đặt lệch 1 ô! Đèn đỏ chớp + SFX buzzer 'IQ: 62 - THẤT BẠI!'.\n[5-15s] Chuyển cảnh thách thức: 'Bạn làm tốt hơn chứ? Chạm để xếp lại!'",
      imageUrl: "/generated/puzzle-block-fail.jpg",
      imageType: "HOOK_KEYFRAME",
      imagePrompt: "Tactile 3D wooden and glossy crystal blocks on dark walnut 8x8 board with luminous neon L-shaped block hovering above final gap",
      column: "PENDING_APPROVAL",
      channel: "Meta Reels",
      priority: "HIGH",
      assigneeCode: "copywriter",
      qaScore: 93,
      qaNote: "Hook cực gây ức chế tích cực, dự kiến kéo CTR Meta vượt 4.8%.",
      creditsCost: 30,
      scheduledAt: "2026-12-17",
      sortOrder: 1,
    },
    {
      title: "Playable Choice Ad: Xoay Khối Gỗ Cứu Chú Mèo Khỏi Dòng Dung Nham",
      description:
        "Mini-mode cứu pet có thật trong chế độ Sự Kiện Mùa Đông của bản cập nhật v2.4.",
      contentDraft:
        "Đã gắn nhãn 'Minigame Event Mode Level 15' ở góc dưới để tuân thủ 100% chính sách chống Misleading Ads của Google & Meta.",
      imageUrl: "/generated/puzzle-lava-rescue.jpg",
      imageType: "PLAYABLE_ENDCARD",
      imagePrompt: "Cute stylized 3D casual minigame scene where wooden puzzle blocks form bridge saving orange cat from glowing lava",
      column: "PENDING_APPROVAL",
      channel: "Google UAC",
      priority: "HIGH",
      assigneeCode: "designer",
      qaScore: 88,
      qaNote: "Cần Sếp xác nhận màn chơi này đã mở ngay từ Lv.5 trong bản build mới.",
      creditsCost: 40,
      scheduledAt: "2026-12-17",
      sortOrder: 2,
    },
    {
      title: "Bộ Screenshot Store Mùa Giáng Sinh: Bàn Cờ Tuyết & Khối Kẹo Gậy",
      description:
        "Cập nhật 5 tấm ảnh dọc App Store & Google Play đón đợt tải tự nhiên dịp lễ.",
      contentDraft: "Tăng độ tương phản khối gạch lên 25% trên nền gỗ thông ấm.",
      column: "PENDING_APPROVAL",
      channel: "App Store / Play",
      priority: "MEDIUM",
      assigneeCode: "seo",
      qaScore: 90,
      qaNote: "Đúng chuẩn kích thước 6.7 inch & 5.5 inch App Store.",
      creditsCost: 25,
      scheduledAt: "2026-12-18",
      sortOrder: 3,
    },
    // IN_PROGRESS
    {
      title: "Dựng 4 biến thể UGC Handcam quay ngón tay chơi thật trên tàu điện",
      description:
        "Chứng minh game chơi mượt Offline không cần Wifi, giải trí mọi lúc.",
      contentDraft: "Đang chèn caption nổi 'Không Wifi? Không thành vấn đề!'...",
      column: "IN_PROGRESS",
      channel: "TikTok Game Ads",
      priority: "HIGH",
      assigneeCode: "video",
      qaScore: null,
      qaNote: null,
      creditsCost: 30,
      scheduledAt: "2026-12-19",
      sortOrder: 1,
    },
    {
      title: "Hạ 40% ngân sách 3 Adset Meta cũ bị lặp Frequency > 3.4",
      description:
        "Dồn ngân sách sang chiến dịch App Promotion mới ngay khi Sếp duyệt lô Fail-Hook.",
      contentDraft: "Đang khóa trần CPI Bid tại $0.29 trên tệp Tier-1 & SEA...",
      column: "IN_PROGRESS",
      channel: "Meta Reels",
      priority: "HIGH",
      assigneeCode: "ads",
      qaScore: null,
      qaNote: null,
      creditsCost: 20,
      scheduledAt: "2026-12-18",
      sortOrder: 2,
    },
    // IDEA
    {
      title: "Thử thách TikTok Creator Filter: Chơi xếp gạch bằng chuyển động đầu",
      description:
        "Hợp tác 5 Casual Gaming Creator quay clip vui nhộn kéo viral tự nhiên.",
      contentDraft: null,
      column: "IDEA",
      channel: "YouTube / Streamer",
      priority: "MEDIUM",
      assigneeCode: "kol",
      qaScore: null,
      qaNote: null,
      creditsCost: 30,
      scheduledAt: "2026-12-23",
      sortOrder: 1,
    },
  ];

  for (const t of puzzleTasks) {
    const { assigneeCode, ...rest } = t;
    await prisma.kanbanTask.create({
      data: {
        ...rest,
        projectId: puzzleGame.id,
        assigneeId: puzzleAgents[assigneeCode],
      },
    });
  }

  const puzzleMetrics: Record<
    string,
    { reach: number[]; engagement: number[]; views: number[]; er: number[] }
  > = {
    "TikTok Game Ads": {
      reach: [190000, 210000, 245000, 260000, 252000, 278000, 295000],
      engagement: [5100, 5650, 6820, 7150, 6890, 7640, 8190],
      views: [132000, 148000, 176000, 188000, 181000, 201000, 216000],
      er: [5.1, 5.2, 5.5, 5.4, 5.3, 5.5, 5.6],
    },
    "Meta Reels": {
      reach: [165000, 158000, 149000, 138000, 124000, 115000, 108000],
      engagement: [3850, 3590, 3210, 2840, 2390, 2110, 1890],
      views: [104000, 98000, 91000, 82000, 71000, 65000, 59000],
      er: [4.2, 4.0, 3.8, 3.6, 3.4, 3.3, 3.1], // Phản ánh đúng cảnh báo Creative Fatigue!
    },
    "Google UAC": {
      reach: [140000, 146000, 152000, 155000, 151000, 159000, 164000],
      engagement: [3620, 3790, 3980, 4050, 3910, 4150, 4320],
      views: [91000, 96000, 101000, 103000, 99000, 106000, 110000],
      er: [4.0, 4.1, 4.1, 4.2, 4.1, 4.2, 4.3],
    },
    "App Store / Play": {
      reach: [34000, 35200, 36800, 36100, 34900, 35800, 37200],
      engagement: [2650, 2760, 2910, 2830, 2710, 2800, 2940],
      views: [30500, 31600, 33100, 32400, 31200, 32100, 33500],
      er: [38.5, 38.8, 39.2, 38.9, 38.4, 38.7, 39.4],
    },
  };

  for (let i = 0; i < days.length; i++) {
    for (const [channel, series] of Object.entries(puzzleMetrics)) {
      await prisma.analyticsMetric.create({
        data: {
          projectId: puzzleGame.id,
          dateLabel: days[i],
          dayOrder: i + 1,
          channel,
          reach: series.reach[i],
          engagement: series.engagement[i],
          views: series.views[i],
          er: series.er[i],
        },
      });
    }
  }
  await syncProjectState(prisma, puzzleGame.id);

  // Quét tự động dữ liệu & Screenshot thật của Game đối thủ từ Apple App Store & Steam ngay khi Seed!
  const [rpgAppStore, rpgSteam, puzzleAppStore] = await Promise.all([
    searchAppStoreGames("Diablo Immortal", 2),
    searchSteamGames("Naraka Bladepoint", 1),
    searchAppStoreGames("Royal Match", 2),
  ]);

  for (const comp of [...rpgAppStore, ...rpgSteam]) {
    await prisma.competitorGame.create({
      data: {
        projectId: rpgGame.id,
        store: comp.store,
        externalId: comp.externalId,
        title: comp.title,
        developer: comp.developer,
        iconUrl: comp.iconUrl,
        headerUrl: comp.headerUrl,
        screenshotsJson: JSON.stringify(comp.screenshots),
        rating: comp.rating,
        ratingCount: comp.ratingCount,
        genre: comp.genre,
        price: comp.price,
        storeUrl: comp.storeUrl,
        aiAnalysis: comp.aiAnalysis,
      },
    });
  }

  // Gắn thêm ảnh Screenshot ASO thật cho thẻ ASO Store của Thiên Kiếm Mobile nếu quét thành công
  if (rpgAppStore[0]?.screenshots?.[0]) {
    const asoTask = await prisma.kanbanTask.findFirst({
      where: { projectId: rpgGame.id, channel: "App Store / Play" },
    });
    if (asoTask) {
      await prisma.kanbanTask.update({
        where: { id: asoTask.id },
        data: {
          imageUrl: "/generated/rpg-lv1-lv99.jpg",
          imageType: "ASO_SCREENSHOT",
          imagePrompt: "App Store A/B Test Key Visual — Martial Arts Sword Awakening",
        },
      });
    }
  }

  for (const comp of puzzleAppStore) {
    await prisma.competitorGame.create({
      data: {
        projectId: puzzleGame.id,
        store: comp.store,
        externalId: comp.externalId,
        title: comp.title,
        developer: comp.developer,
        iconUrl: comp.iconUrl,
        headerUrl: comp.headerUrl,
        screenshotsJson: JSON.stringify(comp.screenshots),
        rating: comp.rating,
        ratingCount: comp.ratingCount,
        genre: comp.genre,
        price: comp.price,
        storeUrl: comp.storeUrl,
        aiAnalysis: comp.aiAnalysis,
      },
    });
  }

  console.log("✅ Seed thành công 2 chiến dịch Quảng bá Game, Hình Creative thật & Hồ sơ Screenshot Đối thủ thật từ App Store/Steam!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
