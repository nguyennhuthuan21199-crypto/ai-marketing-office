import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  AspectRatioKey,
  generateRealCreativeImage,
} from "@/lib/creative-image-engine";
import { getFullProject, syncProjectState } from "@/lib/sync";

export const maxDuration = 60;

const STYLE_MAP: Record<string, string> = {
  REAL_PHOTO:
    "Photorealistic real-life photograph shot on Sony A7R V 35mm f/1.4 lens, authentic natural lighting, realistic human skin and hands, shallow depth of field",
  CINEMATIC_3D:
    "AAA Unreal Engine 5 path-traced cinematic game key art, dramatic volumetric lighting, glowing particles, hyper-detailed 8k textures",
  ANIME_2D:
    "High-budget 2D anime gacha splash illustration, vibrant cel-shading, dynamic glowing elemental aura",
  CASUAL_3D:
    "Glossy colorful 3D tactile mobile game render, Pixar-style warm studio lighting, crisp high-contrast materials",
};

/**
 * API Tạo Ảnh Tự Động 1-Chạm (Giống ChatGPT!):
 * - Chế độ "SINGLE_PROMPT": Người dùng gõ 1 câu tiếng Việt bất kỳ -> vẽ ngay 1 tấm ảnh thật + lưu thành thẻ Creative để tải về ngay!
 * - Chế độ "AUTO_PACK_3": Người dùng bấm 1 nút "Tự Động Tạo Bộ 3 Ảnh Quảng Cáo" -> AI tự đọc Game/GDD của dự án và vẽ song song 3 tấm ảnh thật:
 *     (1) Ảnh Chụp Người Thật Cầm Điện Thoại Chơi Game (Realistic UGC)
 *     (2) Ảnh Điện Ảnh Cảnh Chiến Đấu / Gameplay Đỉnh Cao (Cinematic Core Gameplay)
 *     (3) Ảnh Mở Rương Nổ Quà / Vật Phẩm SSR (FOMO Reward)
 */
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const projectId = String(body.projectId || "").trim();
    const mode: "SINGLE_PROMPT" | "AUTO_PACK_3" =
      body.mode === "AUTO_PACK_3" ? "AUTO_PACK_3" : "SINGLE_PROMPT";
    const userPrompt = String(body.prompt || "").trim();
    const styleKey = String(body.styleKey || "REAL_PHOTO");
    const aspectRatio = (body.aspectRatio || "9:16") as AspectRatioKey;

    if (!projectId) {
      return NextResponse.json(
        { error: "Thiếu projectId dự án." },
        { status: 400 }
      );
    }

    const projectRecord = await prisma.project.findUnique({
      where: { id: projectId },
      include: {
        agents: true,
        documents: { orderBy: { createdAt: "desc" }, take: 2 },
      },
    });

    if (!projectRecord) {
      return NextResponse.json(
        { error: "Không tìm thấy dự án Game." },
        { status: 404 }
      );
    }

    const designer =
      projectRecord.agents.find((a) => a.code === "designer") ||
      projectRecord.agents[0];
    const videoAgent =
      projectRecord.agents.find((a) => a.code === "video") || designer;
    const copyAgent =
      projectRecord.agents.find((a) => a.code === "copywriter") || designer;

    const docContext = projectRecord.documents?.[0]?.extractedText
      ? projectRecord.documents[0].extractedText.slice(0, 300)
      : projectRecord.brief;

    const channelForRatio =
      aspectRatio === "9:16"
        ? "TikTok Game Ads"
        : aspectRatio === "16:9"
        ? "Google UAC"
        : "Meta Reels";

    if (mode === "SINGLE_PROMPT") {
      if (!userPrompt) {
        return NextResponse.json(
          { error: "Bạn hãy nhập câu mô tả ảnh muốn tạo nhé!" },
          { status: 400 }
        );
      }

      const artStyle = STYLE_MAP[styleKey] || STYLE_MAP.REAL_PHOTO;
      const generated = await generateRealCreativeImage({
        gameName: projectRecord.name,
        genre: projectRecord.industry,
        taskTitle: userPrompt,
        channel: channelForRatio,
        agentCode: "designer",
        customPrompt: userPrompt,
        artStyle,
        aspectRatio,
      });

      const createdTask = await prisma.kanbanTask.create({
        data: {
          projectId: projectRecord.id,
          assigneeId: designer?.id ?? null,
          title: `[Ảnh AI ${aspectRatio}] ${userPrompt.slice(0, 80)}`,
          description: `Tạo trực tiếp từ câu lệnh: "${userPrompt}"`,
          contentDraft: `• Yêu cầu gốc: ${userPrompt}\n• Thông điệp gợi ý: ${projectRecord.keyMessage}\n• Prompt nhiếp ảnh AI: ${generated.imagePrompt}`,
          imageUrl: generated.imageUrl,
          imageType: "HOOK_KEYFRAME",
          imagePrompt: generated.imagePrompt,
          column: "PENDING_APPROVAL",
          channel: channelForRatio,
          priority: "HIGH",
          qaScore: 95,
          qaNote: `Ảnh thật sinh bởi ${generated.source} — sẵn sàng tải về hoặc đóng chữ Banner.`,
          creditsCost: 25,
          scheduledAt: "2026-12-19",
        },
      });

      if (designer) {
        await prisma.agent.update({
          where: { id: designer.id },
          data: {
            creditsUsed: { increment: 25 },
            statusDetail: `Vừa vẽ xong ảnh mới: "${userPrompt.slice(0, 42)}"`,
          },
        });
      }

      await syncProjectState(prisma, projectRecord.id);
      const project = await getFullProject(prisma, projectRecord.id);

      return NextResponse.json({
        createdCount: 1,
        tasks: [createdTask],
        project,
      });
    }

    // CHẾ ĐỘ AUTO_PACK_3: Tự động thiết kế song song 3 mẫu ảnh thật ăn khách nhất cho Game!
    const blueprints = [
      {
        title: `[Ảnh Chụp Thật UGC] Game thủ cầm điện thoại chiến ${projectRecord.name}`,
        prompt: `Ảnh chụp thật người thật: game thủ trẻ hào hứng cầm điện thoại chơi ${projectRecord.name} (${projectRecord.industry}) trong phòng ngủ đèn LED ấm áp, màn hình sáng rực cảnh chiến đấu ${docContext.slice(
          0,
          90
        )}`,
        style: STYLE_MAP.REAL_PHOTO,
        agent: copyAgent,
        channel: "TikTok Game Ads",
      },
      {
        title: `[Cảnh Đỉnh Cao 3D] Khoảnh khắc Gameplay & Săn Boss — ${projectRecord.name}`,
        prompt: `${
          userPrompt ||
          `Cảnh chiến đấu đỉnh cao mãn nhãn nhất của game ${projectRecord.name} (${projectRecord.industry}): rồng boss khổng lồ và nhân vật tung kỹ năng ánh sáng rực rỡ`
        }`,
        style: projectRecord.industry.toLowerCase().includes("puzzle")
          ? STYLE_MAP.CASUAL_3D
          : STYLE_MAP.CINEMATIC_3D,
        agent: designer,
        channel: channelForRatio,
      },
      {
        title: `[Khoảnh Khắc Nổ Quà SSR] Mở rương hoàng kim Tân thủ — ${projectRecord.name}`,
        prompt: `Mở rương kho báu hoàng kim bùng nổ ánh sáng vàng rực rỡ và vũ khí thần thoại SSR bay lơ lửng cho game ${projectRecord.name}`,
        style: STYLE_MAP.CINEMATIC_3D,
        agent: videoAgent,
        channel: "Meta Reels",
      },
    ];

    const settled = await Promise.allSettled(
      blueprints.map(async (bp) => {
        const img = await generateRealCreativeImage({
          gameName: projectRecord.name,
          genre: projectRecord.industry,
          taskTitle: bp.title,
          channel: bp.channel,
          agentCode: bp.agent?.code || "designer",
          customPrompt: bp.prompt,
          artStyle: bp.style,
          aspectRatio,
        });
        return { bp, img };
      })
    );

    const createdTasks = [];
    for (const item of settled) {
      if (item.status !== "fulfilled") continue;
      const { bp, img } = item.value;
      const t = await prisma.kanbanTask.create({
        data: {
          projectId: projectRecord.id,
          assigneeId: bp.agent?.id ?? null,
          title: bp.title,
          description: `AI tự động thiết kế theo hồ sơ Game "${projectRecord.name}".`,
          contentDraft: `• Góc tiếp cận: ${bp.title}\n• Thông điệp đề xuất: ${projectRecord.keyMessage}\n• Prompt AI: ${img.imagePrompt}`,
          imageUrl: img.imageUrl,
          imageType: "HOOK_KEYFRAME",
          imagePrompt: img.imagePrompt,
          column: "PENDING_APPROVAL",
          channel: bp.channel,
          priority: "HIGH",
          qaScore: 96,
          qaNote: `Tự động kết xuất bởi ${img.source}`,
          creditsCost: 25,
          scheduledAt: "2026-12-19",
        },
      });
      createdTasks.push(t);
    }

    if (createdTasks.length === 0) {
      return NextResponse.json(
        {
          error:
            "Cụm máy chủ vẽ ảnh đang bận tạm thời. Bạn hãy thử bấm lại sau vài giây nhé!",
        },
        { status: 503 }
      );
    }

    await syncProjectState(prisma, projectRecord.id);
    const project = await getFullProject(prisma, projectRecord.id);

    return NextResponse.json({
      createdCount: createdTasks.length,
      tasks: createdTasks,
      project,
    });
  } catch (error: any) {
    console.error("POST /api/ai/auto-creatives error:", error);
    return NextResponse.json(
      {
        error:
          error?.message ||
          "Không thể tạo bộ ảnh tự động lúc này. Vui lòng thử lại.",
      },
      { status: 500 }
    );
  }
}
