import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getFullProject, syncProjectState, VALID_CHANNELS } from "@/lib/sync";
import { SuggestedDocTask } from "@/lib/document-analyzer";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const doc = await prisma.gameDocument.findUnique({
      where: { id },
      include: { project: { include: { agents: true } } },
    });

    if (!doc) {
      return NextResponse.json(
        { error: "Không tìm thấy tài liệu." },
        { status: 404 }
      );
    }

    const body = await req.json();

    if (body.action === "spawn_tasks") {
      let suggested: SuggestedDocTask[] = [];
      try {
        suggested = JSON.parse(doc.suggestedHooks || "[]");
      } catch {
        suggested = [];
      }

      let createdCount = 0;
      for (const st of suggested.slice(0, 5)) {
        const agent =
          doc.project.agents.find((a) => a.code === st.agentCode) ||
          doc.project.agents.find((a) => a.code === "copywriter");
        const ch = (VALID_CHANNELS as readonly string[]).includes(st.channel)
          ? st.channel
          : "TikTok Game Ads";

        await prisma.kanbanTask.create({
          data: {
            projectId: doc.projectId,
            title: String(st.title).slice(0, 140),
            description: String(st.description || ""),
            column: "IN_PROGRESS",
            channel: ch,
            priority: "HIGH",
            assigneeId: agent?.id ?? null,
            creditsCost: 25,
            scheduledAt: "2026-12-20",
          },
        });
        createdCount++;
      }

      await syncProjectState(prisma, doc.projectId);
      const project = await getFullProject(prisma, doc.projectId);
      return NextResponse.json({ createdCount, project });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("POST /api/documents/[id] error:", error);
    return NextResponse.json(
      { error: "Không thể tạo đầu việc từ tài liệu." },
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
    const existing = await prisma.gameDocument.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: "Không tìm thấy tài liệu." },
        { status: 404 }
      );
    }

    await prisma.gameDocument.delete({ where: { id } });
    const project = await getFullProject(prisma, existing.projectId);
    return NextResponse.json({ ok: true, project });
  } catch (error) {
    console.error("DELETE /api/documents/[id] error:", error);
    return NextResponse.json(
      { error: "Không thể xóa tài liệu." },
      { status: 500 }
    );
  }
}
