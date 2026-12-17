import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { callRealLLM } from "@/lib/ai-config";
import { generateRealCreativeImage } from "@/lib/creative-image-engine";
import { getFullProject, syncProjectState } from "@/lib/sync";

export const maxDuration = 60;

const AGENT_BLUEPRINT = [
  {
    code: "cmo",
    name: "Minh Quân",
    role: "Giám đốc UA & Game CMO",
    zone: "STRATEGY",
    zoneName: "Phòng Chiến Lược UA",
    avatarColor: "#6366f1",
    sortOrder: 1,
  },
  {
    code: "planner",
    name: "Khánh Vy",
    role: "Kế hoạch LiveOps & Launch",
    zone: "STRATEGY",
    zoneName: "Phòng Chiến Lược UA",
    avatarColor: "#8b5cf6",
    sortOrder: 2,
  },
  {
    code: "copywriter",
    name: "Bảo Ngọc",
    role: "Biên kịch Hook 3s & UGC",
    zone: "CREATIVE",
    zoneName: "Studio Game Ads",
    avatarColor: "#ec4899",
    sortOrder: 3,
  },
  {
    code: "seo",
    name: "Hoàng Nam",
    role: "Chuyên viên ASO Store",
    zone: "CREATIVE",
    zoneName: "Studio Game Ads",
    avatarColor: "#14b8a6",
    sortOrder: 4,
  },
  {
    code: "designer",
    name: "Thanh Tùng",
    role: "Thiết kế Key Art & Endcard",
    zone: "CREATIVE",
    zoneName: "Studio Game Ads",
    avatarColor: "#f59e0b",
    sortOrder: 5,
  },
  {
    code: "video",
    name: "Phương Thảo",
    role: "Dựng Gameplay & VFX Ads",
    zone: "CREATIVE",
    zoneName: "Studio Game Ads",
    avatarColor: "#f43f5e",
    sortOrder: 6,
  },
  {
    code: "qa",
    name: "Thiên Ân",
    role: "Kiểm duyệt Ads & Policy",
    zone: "APPROVAL",
    zoneName: "Bàn Kiểm Duyệt Trung Tâm",
    avatarColor: "#10b981",
    sortOrder: 7,
  },
  {
    code: "publisher",
    name: "Gia Huy",
    role: "Điều phối Phát hành Ads",
    zone: "PUBLISHING",
    zoneName: "Trạm Phát Hành & KOL",
    avatarColor: "#3b82f6",
    sortOrder: 8,
  },
  {
    code: "email",
    name: "Thu Hà",
    role: "CRM Pre-reg & Giftcode",
    zone: "PUBLISHING",
    zoneName: "Trạm Phát Hành & KOL",
    avatarColor: "#06b6d4",
    sortOrder: 9,
  },
  {
    code: "kol",
    name: "Quỳnh Anh",
    role: "Booking Streamer & KOL",
    zone: "PUBLISHING",
    zoneName: "Trạm Phát Hành & KOL",
    avatarColor: "#d946ef",
    sortOrder: 10,
  },
  {
    code: "community",
    name: "Đức Minh",
    role: "Quản trị Discord & Fanpage",
    zone: "PUBLISHING",
    zoneName: "Trạm Phát Hành & KOL",
    avatarColor: "#22c55e",
    sortOrder: 11,
  },
  {
    code: "ads",
    name: "Tuấn Kiệt",
    role: "Chuyên viên Chạy UA Ads",
    zone: "OPTIMIZATION",
    zoneName: "Hologram UA Core",
    avatarColor: "#0ea5e9",
    sortOrder: 12,
  },
  {
    code: "cro",
    name: "Lan Chi",
    role: "Tối ưu Playable & IPM",
    zone: "OPTIMIZATION",
    zoneName: "Hologram UA Core",
    avatarColor: "#64748b",
    sortOrder: 13,
  },
  {
    code: "analyst",
    name: "Hải Đăng",
    role: "Phân tích CPI & ROAS",
    zone: "ANALYTICS",
    zoneName: "Phòng Telemetry & ROAS",
    avatarColor: "#a855f7",
    sortOrder: 14,
  },
];

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const gameName = String(body.gameName || "").trim();
    const genre = String(body.genre || "Mobile RPG / Action Game").trim();
    const campaignName = String(
      body.campaignName || `UA Launch — ${gameName}`
    ).trim();
    const coreGameplay = String(
      body.coreGameplay ||
        "Lối chơi cuốn hút, đồ họa bắt mắt, nhịp độ nhanh và nhiều phần thưởng đăng nhập."
    ).trim();
    const targetAudience = String(
      body.targetAudience || "Game thủ di động 18 - 35 tuổi tại VN & SEA"
    ).trim();
    const kpiGoal = String(
      body.kpiGoal || "CPI < $0.65 · CTR > 4.5% · D7 ROAS > 40%"
    ).trim();
    const budget = String(body.budget || "$25,000 / tháng").trim();

    if (!gameName) {
      return NextResponse.json(
        { error: "Vui lòng nhập tên sản phẩm Game cần quảng bá." },
        { status: 400 }
      );
    }

    const slug =
      gameName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") +
      "-" +
      Date.now().toString().slice(-4);

    const project = await prisma.project.create({
      data: {
        slug,
        name: gameName,
        industry: genre,
        campaignName,
        status: "RUNNING",
        progress: 35,
        healthScore: 89,
        brief: `Quảng bá tựa game ${gameName} (${genre}). Điểm nhấn gameplay: ${coreGameplay}. Mục tiêu KPI: ${kpiGoal}.`,
        targetAudience,
        keyMessage: `Trải nghiệm ngay ${gameName} — Nhận gói quà Tân Thủ SSR & Giftcode giới hạn! (${kpiGoal})`,
        budget,
        timeline: "16/12/2026 - 16/01/2027",
      },
    });

    const agentMap: Record<string, string> = {};
    for (const tpl of AGENT_BLUEPRINT) {
      const a = await prisma.agent.create({
        data: {
          ...tpl,
          projectId: project.id,
          creditsUsed: 30,
          autopilotEnabled: ["planner", "copywriter", "seo", "qa"].includes(
            tpl.code
          ),
        },
      });
      agentMap[tpl.code] = a.id;
    }

    // CMO & Planner gọi LLM thật để lập chiến lược & sinh danh sách việc sát 100% cơ chế Game của người dùng
    let aiTasks: Array<{
      title: string;
      description: string;
      contentDraft: string | null;
      column: string;
      channel: string;
      priority: string;
      agentCode: string;
    }> | null = null;

    try {
      const llmPlan = await callRealLLM({
        systemPrompt:
          "Bạn là Giám đốc Marketing & UA Game (CMO). Hãy phân rã Brief Game của người dùng thành đúng 6 thẻ công việc Marketing/UA cụ thể, thực chiến, bám sát cơ chế gameplay riêng của tựa game đó.",
        userPrompt: `Tên Game: ${gameName}
Thể loại: ${genre}
Chiến dịch: ${campaignName}
Điểm nhấn Gameplay cốt lõi: ${coreGameplay}
Tệp người chơi: ${targetAudience}
Mục tiêu KPI: ${kpiGoal} | Ngân sách: ${budget}

Trả về JSON thuần theo cấu trúc:
{
  "tasks": [
    {
      "title": "Tiêu đề công việc cụ thể riêng cho ${gameName}",
      "description": "Mô tả hướng triển khai thực tế",
      "contentDraft": "Bản kế hoạch / kịch bản sơ bộ chi tiết (3-5 dòng)",
      "column": "PUBLISHED | IN_PROGRESS | PENDING_APPROVAL | IDEA",
      "channel": "TikTok Game Ads | Meta Reels | Google UAC | App Store / Play | YouTube / Streamer",
      "priority": "HIGH | MEDIUM",
      "agentCode": "cmo | copywriter | video | designer | seo | ads | kol"
    }
  ]
}`,
      });

      const first = llmPlan.text.indexOf("{");
      const last = llmPlan.text.lastIndexOf("}");
      if (first >= 0 && last > first) {
        const parsed = JSON.parse(llmPlan.text.slice(first, last + 1));
        if (Array.isArray(parsed.tasks) && parsed.tasks.length >= 4) {
          aiTasks = parsed.tasks;
        }
      }
    } catch (e) {
      console.warn("LLM launch-brief fallback:", e);
    }

    // Sinh luôn 1 bức ảnh Key Art 9:16 thật mới tinh cho tựa game vừa nhập!
    let heroArtUrl: string | null = null;
    let heroPrompt: string | null = null;
    try {
      const genImg = await generateRealCreativeImage({
        gameName,
        genre,
        taskTitle: coreGameplay,
        channel: "TikTok Game Ads",
        agentCode: "designer",
        customPrompt: `Epic mobile game marketing key art for "${gameName}" (${genre}), showcasing ${coreGameplay}`,
        aspectRatio: "9:16",
      });
      heroArtUrl = genImg.imageUrl;
      heroPrompt = genImg.imagePrompt;
    } catch (e) {
      console.warn("Hero image generation warning:", e);
    }

    const validCols = ["IDEA", "IN_PROGRESS", "PENDING_APPROVAL", "SCHEDULED", "PUBLISHED"];
    const validChs = [
      "TikTok Game Ads",
      "Meta Reels",
      "Google UAC",
      "App Store / Play",
      "YouTube / Streamer",
    ];

    const initialTasks = aiTasks
      ? aiTasks.map((t, idx) => {
          const code = agentMap[t.agentCode] ? t.agentCode : "copywriter";
          const col = validCols.includes(t.column)
            ? t.column
            : idx === 0
            ? "PUBLISHED"
            : idx <= 2
            ? "IN_PROGRESS"
            : idx === 3
            ? "PENDING_APPROVAL"
            : "IDEA";
          const ch = validChs.includes(t.channel)
            ? t.channel
            : "TikTok Game Ads";
          const isVisual = code === "designer" || idx === 3;
          return {
            title: String(t.title || `Hạng mục UA #${idx + 1} — ${gameName}`),
            description: String(t.description || coreGameplay),
            contentDraft: t.contentDraft ? String(t.contentDraft) : null,
            imageUrl: isVisual ? heroArtUrl : null,
            imageType: isVisual ? "PLAYABLE_ENDCARD" : null,
            imagePrompt: isVisual ? heroPrompt : null,
            column: col,
            channel: ch,
            priority: t.priority === "MEDIUM" ? "MEDIUM" : "HIGH",
            assigneeId: agentMap[code],
            qaScore:
              col === "PENDING_APPROVAL" || col === "PUBLISHED" ? 93 : null,
            qaNote:
              col === "PENDING_APPROVAL"
                ? "AI đã tạo xong kịch bản & Key Art thật, chờ Sếp phê duyệt."
                : null,
            creditsCost: 30,
            scheduledAt: `2026-12-${17 + (idx % 7)}`,
          };
        })
      : [
      {
        title: `Chiến lược Phân bổ Ngân sách UA & KPI Launch cho ${gameName}`,
        description: `Thiết lập ma trận test Creative & mục tiêu ${kpiGoal} với ngân sách ${budget}.`,
        contentDraft: `Phân bổ: 45% TikTok Game Ads, 30% Google UAC, 15% Meta Reels, 10% Streamer. Trọng tâm khai thác: ${coreGameplay}`,
        column: "PUBLISHED",
        channel: "Google UAC",
        priority: "HIGH",
        assigneeId: agentMap.cmo,
        qaScore: 96,
        qaNote: "Kế hoạch UA rõ ràng, tracking MMP sẵn sàng.",
        creditsCost: 35,
        scheduledAt: "2026-12-16",
      },
      {
        title: `Kịch bản 3 Biến thể Hook 3s (Fail-Hook & Lv.1 vs Lv.99) — ${gameName}`,
        description: `Viết kịch bản chặn ngón tay 3 giây đầu khai thác trực tiếp cơ chế: ${coreGameplay}`,
        contentDraft: `Đang soạn 3 góc tiếp cận: (1) Pha xử lý lỗi ở 99%, (2) Nâng cấp tiến hóa nhân vật siêu tốc, (3) Mở rương SSR may mắn...`,
        column: "IN_PROGRESS",
        channel: "TikTok Game Ads",
        priority: "HIGH",
        assigneeId: agentMap.copywriter,
        creditsCost: 30,
        scheduledAt: "2026-12-18",
      },
      {
        title: `Dựng Video Gameplay 9:16 60fps + SFX Chiến Đấu — ${gameName}`,
        description: `Quay bắt khoảnh khắc đắt giá nhất của ${gameName} kèm hiệu ứng âm thanh nổi.`,
        contentDraft: `Đang cắt cảnh highlight 25 giây và gắn thanh máu / con trỏ hướng dẫn...`,
        column: "IN_PROGRESS",
        channel: "Meta Reels",
        priority: "HIGH",
        assigneeId: agentMap.video,
        creditsCost: 35,
        scheduledAt: "2026-12-19",
      },
      {
        title: `Thiết kế Playable Endcard Tương Tác & Key Art Mở Bán — ${gameName}`,
        description: `Màn hình Endcard cho người xem chạm thử 1 thao tác gameplay trước khi tải trên Store.`,
        contentDraft: `Bố cục 9:16 độ tương phản cao + nút CTA "Chơi Thử & Tải Ngay" kèm Giftcode Tân Thủ.`,
        imageUrl: heroArtUrl,
        imageType: "PLAYABLE_ENDCARD",
        imagePrompt: heroPrompt || `Vertical 9:16 Playable Endcard Key Art for ${gameName} (${genre})`,
        column: "PENDING_APPROVAL",
        channel: "Google UAC",
        priority: "HIGH",
        assigneeId: agentMap.designer,
        qaScore: 92,
        qaNote: "Đúng chuẩn chính sách Store, chờ Sếp duyệt thiết kế nút CTA.",
        creditsCost: 40,
        scheduledAt: "2026-12-18",
      },
      {
        title: `Tối ưu ASO App Store & Google Play (Icon + 5 Screenshot dọc)`,
        description: `Tối ưu bộ từ khóa thể loại ${genre} tăng tỷ lệ chuyển đổi tải tự nhiên.`,
        contentDraft: `Đang phân tích bộ từ khóa chuyển đổi cao và thiết lập A/B test Icon...`,
        column: "IN_PROGRESS",
        channel: "App Store / Play",
        priority: "MEDIUM",
        assigneeId: agentMap.seo,
        creditsCost: 25,
        scheduledAt: "2026-12-20",
      },
      {
        title: `Cấu hình Chiến dịch Test CPI & tROAS D7 đợt 1 — ${gameName}`,
        description: `Khởi chạy 3 nhóm quảng cáo đối chiếu hiệu quả các góc Hook.`,
        contentDraft: null,
        column: "IDEA",
        channel: "TikTok Game Ads",
        priority: "HIGH",
        assigneeId: agentMap.ads,
        creditsCost: 25,
        scheduledAt: "2026-12-21",
      },
      {
        title: `Booking 4 Gaming Streamer trải nghiệm Live & phát Giftcode ${gameName}`,
        description: `Tổ chức buổi livestream chơi thử cùng cộng đồng game thủ tối cuối tuần.`,
        contentDraft: null,
        column: "IDEA",
        channel: "YouTube / Streamer",
        priority: "MEDIUM",
        assigneeId: agentMap.kol,
        creditsCost: 30,
        scheduledAt: "2026-12-22",
      },
    ];

    for (const t of initialTasks) {
      await prisma.kanbanTask.create({
        data: {
          ...t,
          projectId: project.id,
        },
      });
    }

    const days = ["10/12", "11/12", "12/12", "13/12", "14/12", "15/12", "16/12"];
    const baseChannels = [
      { ch: "TikTok Game Ads", mult: 1.4, er: 4.9 },
      { ch: "Meta Reels", mult: 0.9, er: 3.9 },
      { ch: "Google UAC", mult: 1.1, er: 4.3 },
      { ch: "App Store / Play", mult: 0.4, er: 34.5 },
    ];

    for (let i = 0; i < days.length; i++) {
      for (const c of baseChannels) {
        const reach = Math.round((45000 + i * 12000) * c.mult);
        const views = Math.round(reach * 0.68);
        const engagement = Math.round(reach * 0.022);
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
          },
        });
      }
    }

    await syncProjectState(prisma, project.id);
    const fullProject = await getFullProject(prisma, project.id);

    return NextResponse.json({ project: fullProject }, { status: 201 });
  } catch (error) {
    console.error("POST /api/ai/launch-brief error:", error);
    return NextResponse.json(
      { error: "Không thể khởi chạy chiến dịch Game mới." },
      { status: 500 }
    );
  }
}
