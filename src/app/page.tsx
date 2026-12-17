import React from "react";
import { prisma } from "@/lib/prisma";
import { ensureStudioBootstrapped } from "@/lib/bootstrap-db";
import { MarketingOfficeApp } from "@/components/MarketingOfficeApp";
import { ProjectDTO } from "@/types/office";

export const dynamic = "force-dynamic";

export default async function HomePage() {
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

    const serialized: ProjectDTO[] = JSON.parse(JSON.stringify(safeProjects));

    return <MarketingOfficeApp initialProjects={serialized} />;
  } catch (err: any) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 p-6 text-slate-100">
        <div className="w-full max-w-xl rounded-2xl border border-indigo-500/30 bg-slate-900 p-6 shadow-2xl">
          <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-300">
            Cần kết nối Database Cloud (PostgreSQL)
          </div>
          <h1 className="text-xl font-bold text-white">
            Văn Phòng AI Quảng Bá Game 3D — Chưa cấu hình DATABASE_URL
          </h1>
          <p className="mt-2 text-sm text-slate-300">
            Ứng dụng đã chạy trên Web nhưng chưa đọc được biến môi trường{" "}
            <code className="rounded bg-slate-800 px-1.5 py-0.5 text-indigo-300">
              DATABASE_URL
            </code>{" "}
            (Supabase hoặc Neon PostgreSQL).
          </p>
          <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-slate-300">
            <li>
              Tạo project PostgreSQL miễn phí trên <b>Supabase</b> hoặc{" "}
              <b>Neon</b>, copy chuỗi kết nối URI (
              <code className="text-xs text-indigo-300">postgresql://...</code>
              ).
            </li>
            <li>
              Vào <b>Vercel Project → Settings → Environment Variables</b>, thêm{" "}
              <code className="text-xs text-indigo-300">DATABASE_URL</code> và{" "}
              <code className="text-xs text-emerald-300">
                STUDIO_ACCESS_PASSWORD
              </code>{" "}
              rồi bấm <b>Redeploy</b>.
            </li>
          </ol>
          <p className="mt-4 rounded-lg bg-slate-950 p-3 font-mono text-xs text-rose-300">
            Chi tiết kỹ thuật: {String(err?.message || err).slice(0, 240)}
          </p>
        </div>
      </main>
    );
  }
}
