import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getFullProject } from "@/lib/sync";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const project = await getFullProject(prisma, id);
    if (!project) {
      return NextResponse.json(
        { error: "Không tìm thấy dự án." },
        { status: 404 }
      );
    }
    return NextResponse.json({ project });
  } catch (error) {
    console.error("GET /api/projects/[id] error:", error);
    return NextResponse.json(
      { error: "Lỗi tải thông tin dự án." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();

    const allowedStatuses = ["RUNNING", "AT_RISK"];
    const data: Record<string, unknown> = {};

    if (typeof body.name === "string" && body.name.trim()) {
      data.name = body.name.trim();
    }
    if (typeof body.industry === "string" && body.industry.trim()) {
      data.industry = body.industry.trim();
    }
    if (typeof body.campaignName === "string" && body.campaignName.trim()) {
      data.campaignName = body.campaignName.trim();
    }
    if (
      typeof body.status === "string" &&
      allowedStatuses.includes(body.status)
    ) {
      data.status = body.status;
    }
    if (body.riskReason !== undefined) {
      data.riskReason = body.riskReason ? String(body.riskReason).trim() : null;
    }
    if (typeof body.brief === "string") data.brief = body.brief.trim();
    if (typeof body.targetAudience === "string")
      data.targetAudience = body.targetAudience.trim();
    if (typeof body.keyMessage === "string")
      data.keyMessage = body.keyMessage.trim();
    if (typeof body.budget === "string") data.budget = body.budget.trim();
    if (typeof body.timeline === "string") data.timeline = body.timeline.trim();
    if (typeof body.healthScore === "number") {
      data.healthScore = Math.max(
        0,
        Math.min(100, Math.round(body.healthScore))
      );
    }

    await prisma.project.update({
      where: { id },
      data,
    });

    const project = await getFullProject(prisma, id);
    return NextResponse.json({ project });
  } catch (error) {
    console.error("PATCH /api/projects/[id] error:", error);
    return NextResponse.json(
      { error: "Không thể cập nhật thông tin dự án." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const total = await prisma.project.count();
    if (total <= 1) {
      return NextResponse.json(
        {
          error:
            "Cần giữ lại ít nhất 1 dự án Game trong Văn phòng. Bạn có thể bấm nút Đổi tên (✏️) hoặc tạo Game Mới trước khi xóa dự án cũ.",
        },
        { status: 400 }
      );
    }

    await prisma.project.delete({ where: { id } });
    return NextResponse.json({ ok: true, deletedId: id });
  } catch (error) {
    console.error("DELETE /api/projects/[id] error:", error);
    return NextResponse.json(
      { error: "Không thể xóa dự án Game này." },
      { status: 500 }
    );
  }
}
