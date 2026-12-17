import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  getFullProject,
  syncProjectState,
  VALID_CHANNELS,
  VALID_COLUMNS,
  VALID_PRIORITIES,
} from "@/lib/sync";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const existing = await prisma.kanbanTask.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: "Không tìm thấy thẻ công việc." },
        { status: 404 }
      );
    }

    const body = await req.json();
    const data: Record<string, unknown> = {};

    if (typeof body.title === "string" && body.title.trim()) {
      data.title = body.title.trim();
    }
    if (typeof body.description === "string") {
      data.description = body.description.trim();
    }
    if (body.contentDraft !== undefined) {
      data.contentDraft = body.contentDraft
        ? String(body.contentDraft).trim()
        : null;
    }
    if (body.imageUrl !== undefined) {
      data.imageUrl = body.imageUrl ? String(body.imageUrl).trim() : null;
    }
    if (body.imageType !== undefined) {
      data.imageType = body.imageType ? String(body.imageType).trim() : null;
    }
    if (body.imagePrompt !== undefined) {
      data.imagePrompt = body.imagePrompt
        ? String(body.imagePrompt).trim()
        : null;
    }
    if (body.column && VALID_COLUMNS.includes(body.column)) {
      data.column = body.column;
    }
    if (body.channel && VALID_CHANNELS.includes(body.channel)) {
      data.channel = body.channel;
    }
    if (body.priority && VALID_PRIORITIES.includes(body.priority)) {
      data.priority = body.priority;
    }
    if (body.assigneeId !== undefined) {
      data.assigneeId =
        typeof body.assigneeId === "string" && body.assigneeId.trim()
          ? body.assigneeId.trim()
          : null;
    }
    if (typeof body.creditsCost === "number" && body.creditsCost >= 0) {
      data.creditsCost = Math.round(body.creditsCost);
    }
    if (body.qaScore !== undefined) {
      data.qaScore =
        typeof body.qaScore === "number"
          ? Math.max(0, Math.min(100, Math.round(body.qaScore)))
          : null;
    }
    if (body.qaNote !== undefined) {
      data.qaNote = body.qaNote ? String(body.qaNote).trim() : null;
    }
    if (body.scheduledAt !== undefined) {
      data.scheduledAt = body.scheduledAt
        ? String(body.scheduledAt).trim()
        : null;
    }

    const updated = await prisma.kanbanTask.update({
      where: { id },
      data,
    });

    // Ghi nhận tiêu thụ Credit thực tế khi thẻ bắt đầu chuyển từ Ý tưởng sang thực thi
    if (
      existing.column === "IDEA" &&
      updated.column !== "IDEA" &&
      updated.assigneeId
    ) {
      await prisma.agent.update({
        where: { id: updated.assigneeId },
        data: { creditsUsed: { increment: updated.creditsCost } },
      });
    }

    const justFinished =
      existing.column !== updated.column &&
      (updated.column === "SCHEDULED" || updated.column === "PUBLISHED")
        ? updated.assigneeId
        : null;

    await syncProjectState(prisma, existing.projectId, justFinished);
    const project = await getFullProject(prisma, existing.projectId);

    return NextResponse.json({ task: updated, project });
  } catch (error) {
    console.error("PATCH /api/tasks/[id] error:", error);
    return NextResponse.json(
      { error: "Không thể cập nhật thẻ công việc." },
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
    const existing = await prisma.kanbanTask.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: "Không tìm thấy thẻ công việc." },
        { status: 404 }
      );
    }

    await prisma.kanbanTask.delete({ where: { id } });
    await syncProjectState(prisma, existing.projectId);
    const project = await getFullProject(prisma, existing.projectId);

    return NextResponse.json({ ok: true, project });
  } catch (error) {
    console.error("DELETE /api/tasks/[id] error:", error);
    return NextResponse.json(
      { error: "Không thể xóa thẻ công việc." },
      { status: 500 }
    );
  }
}
