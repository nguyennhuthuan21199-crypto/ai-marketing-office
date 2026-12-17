import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureStudioBootstrapped } from "@/lib/bootstrap-db";

export async function GET() {
  try {
    await ensureStudioBootstrapped();

    const projects = await prisma.project.findMany({
      orderBy: { createdAt: "asc" },
      include: {
        agents: { orderBy: { sortOrder: "asc" } },
        tasks: {
          include: { assignee: true },
          orderBy: [{ sortOrder: "asc" }, { updatedAt: "desc" }],
        },
        metrics: { orderBy: [{ dayOrder: "asc" }, { channel: "asc" }] },
        competitors: { orderBy: { createdAt: "desc" } },
        documents: { orderBy: { createdAt: "desc" } },
        adConnections: true,
        gameAssets: { orderBy: { createdAt: "desc" } },
        storyboards: { orderBy: { updatedAt: "desc" } },
      },
    });
    const safeProjects = projects.map((p) => ({
      ...p,
      adConnections: p.adConnections.map((c) => ({
        ...c,
        hasToken: Boolean(c.accessToken),
        accessToken: "",
      })),
    }));
    return NextResponse.json({ projects: safeProjects });
  } catch (error) {
    console.error("GET /api/projects error:", error);
    return NextResponse.json(
      { error: "Không thể tải danh sách dự án." },
      { status: 500 }
    );
  }
}
