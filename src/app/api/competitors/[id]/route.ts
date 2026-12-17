import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getFullProject } from "@/lib/sync";

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const existing = await prisma.competitorGame.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: "Không tìm thấy hồ sơ đối thủ." },
        { status: 404 }
      );
    }

    await prisma.competitorGame.delete({ where: { id } });
    const project = await getFullProject(prisma, existing.projectId);
    return NextResponse.json({ ok: true, project });
  } catch (error) {
    console.error("DELETE /api/competitors/[id] error:", error);
    return NextResponse.json(
      { error: "Không thể xóa hồ sơ đối thủ." },
      { status: 500 }
    );
  }
}
