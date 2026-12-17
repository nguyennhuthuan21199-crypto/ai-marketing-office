import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  getFullProject,
  syncProjectState,
  VALID_CHANNELS,
  VALID_COLUMNS,
  VALID_PRIORITIES,
} from "@/lib/sync";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const projectId = String(body.projectId || "").trim();
    const title = String(body.title || "").trim();

    if (!projectId || !title) {
      return NextResponse.json(
        { error: "Vui lòng nhập tiêu đề công việc và dự án." },
        { status: 400 }
      );
    }

    const column = VALID_COLUMNS.includes(body.column) ? body.column : "IDEA";
    const channel = VALID_CHANNELS.includes(body.channel)
      ? body.channel
      : "Facebook";
    const priority = VALID_PRIORITIES.includes(body.priority)
      ? body.priority
      : "MEDIUM";
    const creditsCost =
      typeof body.creditsCost === "number" && body.creditsCost >= 0
        ? Math.round(body.creditsCost)
        : 15;

    const assigneeId =
      typeof body.assigneeId === "string" && body.assigneeId.trim()
        ? body.assigneeId.trim()
        : null;

    const task = await prisma.kanbanTask.create({
      data: {
        projectId,
        title,
        description: String(body.description || "").trim(),
        contentDraft: body.contentDraft
          ? String(body.contentDraft).trim()
          : null,
        imageUrl: body.imageUrl ? String(body.imageUrl).trim() : null,
        imageType: body.imageType ? String(body.imageType).trim() : null,
        imagePrompt: body.imagePrompt ? String(body.imagePrompt).trim() : null,
        column,
        channel,
        priority,
        assigneeId,
        creditsCost,
        qaScore:
          typeof body.qaScore === "number"
            ? Math.max(0, Math.min(100, Math.round(body.qaScore)))
            : null,
        qaNote: body.qaNote ? String(body.qaNote).trim() : null,
        scheduledAt: body.scheduledAt ? String(body.scheduledAt).trim() : null,
      },
    });

    if (assigneeId && column !== "IDEA") {
      await prisma.agent.update({
        where: { id: assigneeId },
        data: { creditsUsed: { increment: creditsCost } },
      });
    }

    await syncProjectState(
      prisma,
      projectId,
      column === "SCHEDULED" || column === "PUBLISHED" ? assigneeId : null
    );

    const project = await getFullProject(prisma, projectId);
    return NextResponse.json({ task, project }, { status: 201 });
  } catch (error) {
    console.error("POST /api/tasks error:", error);
    return NextResponse.json(
      { error: "Không thể tạo thẻ công việc mới." },
      { status: 500 }
    );
  }
}
