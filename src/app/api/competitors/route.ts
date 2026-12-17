import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getFullProject } from "@/lib/sync";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const projectId = String(body.projectId || "").trim();
    const title = String(body.title || "").trim();

    if (!projectId || !title) {
      return NextResponse.json(
        { error: "Thiếu thông tin dự án hoặc tên game đối thủ." },
        { status: 400 }
      );
    }

    const screenshots = Array.isArray(body.screenshots)
      ? body.screenshots.map(String)
      : [];

    const competitor = await prisma.competitorGame.create({
      data: {
        projectId,
        store: String(body.store || "App Store"),
        externalId: String(body.externalId || Date.now()),
        title,
        developer: String(body.developer || "Game Studio"),
        iconUrl: String(body.iconUrl || ""),
        headerUrl: body.headerUrl ? String(body.headerUrl) : null,
        screenshotsJson: JSON.stringify(screenshots),
        rating: Number(body.rating) || 4.7,
        ratingCount: Number(body.ratingCount) || 1000,
        genre: String(body.genre || "Mobile Game"),
        price: String(body.price || "Free"),
        storeUrl: String(body.storeUrl || ""),
        aiAnalysis: String(
          body.aiAnalysis ||
            "Đã lưu bộ Screenshot thật của đối thủ để đối chiếu ASO & Hook 3s."
        ),
      },
    });

    // Ghi nhận công việc cho Chuyên viên ASO Store / Research
    const asoAgent = await prisma.agent.findFirst({
      where: { projectId, code: "seo" },
    });
    if (asoAgent) {
      await prisma.agent.update({
        where: { id: asoAgent.id },
        data: {
          statusDetail: `Vừa quét Store đối thủ: "${title}" (${screenshots.length} ảnh thật)`,
        },
      });
    }

    const project = await getFullProject(prisma, projectId);
    return NextResponse.json({ competitor, project }, { status: 201 });
  } catch (error) {
    console.error("POST /api/competitors error:", error);
    return NextResponse.json(
      { error: "Không thể lưu hồ sơ đối thủ." },
      { status: 500 }
    );
  }
}
