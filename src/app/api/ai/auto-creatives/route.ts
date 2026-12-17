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

function buildCleanVietnameseAdCopy(params: {
  gameName: string;
  genre: string;
  angleTitle: string;
  keyMessage: string;
}): string {
  const cleanMsg = params.keyMessage
    .replace(/\s+/g, " ")
    .replace(/\.+!/g, "!")
    .trim();
  return [
    `Headline: ${params.gameName} — ${params.angleTitle.slice(0, 48)}`,
    `Primary Text: ${cleanMsg || `Trải nghiệm ngay siêu phẩm ${params.genre} ${params.gameName}! Đồ họa mãn nhãn, phúc lợi tân thủ ngập tràn.`}`,
    `Hook Video 3s: Bắt trọn khoảnh khắc "${params.angleTitle}" ngay 3 giây đầu kèm âm thanh SFX dồn dập.`,
    `CTA: Tải Game Miễn Phí`,
  ].join("\n");
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const projectId = String(body.projectId || "").trim();
    const mode: "SINGLE_PROMPT" | "AUTO_PACK_3" =
      body.mode === "AUTO_PACK_3" ? "AUTO_PACK_3" : "SINGLE_PROMPT";
    const userPrompt = String(body.prompt || "").trim();
    const customTitle = String(body.customTitle || "").trim();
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
      ? projectRecord.documents[0].extractedText.slice(0, 260)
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

      const cleanTitle =
        customTitle || `${projectRecord.name} — ${userPrompt.slice(0, 56)}`;

      const createdTask = await prisma.kanbanTask.create({
        data: {
          projectId: projectRecord.id,
          assigneeId: designer?.id ?? null,
          title: cleanTitle,
          description: `Mẫu Creative ${aspectRatio} cho ${projectRecord.name}: ${userPrompt.slice(
            0,
            120
          )}`,
          contentDraft: buildCleanVietnameseAdCopy({
            gameName: projectRecord.name,
            genre: projectRecord.industry,
            angleTitle: userPrompt.slice(0, 56),
            keyMessage: projectRecord.keyMessage,
          }),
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
            statusDetail: `Vừa vẽ xong ảnh mới cho ${projectRecord.name}`,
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

    // CHẾ ĐỘ AUTO_PACK_3: Vẽ song song 3 mẫu ảnh thật + Ad Copy Tiếng Việt sạch sẽ 100%
    const blueprints = [
      {
        angle: "Trải nghiệm thực tế cuốn hút ngay từ ván đầu",
        title: `${projectRecord.name} — Ảnh Thật Game Thủ Trải Nghiệm`,
        prompt: `Ảnh chụp thật người thật: game thủ trẻ hào hứng cầm điện thoại chơi ${projectRecord.name} (${projectRecord.industry}) trong phòng ngủ đèn LED ấm áp, màn hình sáng rực cảnh chiến đấu ${docContext.slice(
          0,
          80
        )}`,
        style: STYLE_MAP.REAL_PHOTO,
        agent: copyAgent,
        channel: "TikTok Game Ads",
      },
      {
        angle: "Đồ họa mãn nhãn & Đại chiến Boss đỉnh cao",
        title: `${projectRecord.name} — Cảnh Đỉnh Cao Săn Boss`,
        prompt:
          userPrompt ||
          `Cảnh chiến đấu đỉnh cao mãn nhãn nhất của game ${projectRecord.name} (${projectRecord.industry}): rồng boss khổng lồ và nhân vật tung kỹ năng ánh sáng rực rỡ`,
        style: projectRecord.industry.toLowerCase().includes("puzzle")
          ? STYLE_MAP.CASUAL_3D
          : STYLE_MAP.CINEMATIC_3D,
        agent: designer,
        channel: channelForRatio,
      },
      {
        angle: "Mở rương Tân thủ nổ quà hiếm SSR miễn phí",
        title: `${projectRecord.name} — Nổ Rương Quà Tân Thủ SSR`,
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
          description: `${bp.angle} — thiết kế riêng cho ${projectRecord.name}.`,
          contentDraft: buildCleanVietnameseAdCopy({
            gameName: projectRecord.name,
            genre: projectRecord.industry,
            angleTitle: bp.angle,
            keyMessage: projectRecord.keyMessage,
          }),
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
