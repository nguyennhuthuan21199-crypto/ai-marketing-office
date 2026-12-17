import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getFullProject } from "@/lib/sync";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const existing = await prisma.agent.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: "Không tìm thấy AI Agent." },
        { status: 404 }
      );
    }

    const body = await req.json();
    const autopilotEnabled =
      typeof body.autopilotEnabled === "boolean"
        ? body.autopilotEnabled
        : !existing.autopilotEnabled;

    const agent = await prisma.agent.update({
      where: { id },
      data: { autopilotEnabled },
    });

    const project = await getFullProject(prisma, existing.projectId);
    return NextResponse.json({ agent, project });
  } catch (error) {
    console.error("PATCH /api/agents/[id] error:", error);
    return NextResponse.json(
      { error: "Không thể cập nhật cấu hình AI Agent." },
      { status: 500 }
    );
  }
}
