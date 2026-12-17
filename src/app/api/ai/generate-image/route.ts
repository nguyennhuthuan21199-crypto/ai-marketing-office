import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  AspectRatioKey,
  generateRealCreativeImage,
  persistGeneratedImage,
} from "@/lib/creative-image-engine";
import { getFullProject } from "@/lib/sync";

export const maxDuration = 60;

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const projectId = String(searchParams.get("projectId") || "").trim();

  const results: Array<{
    name: string;
    url: string;
    sizeBytes: number;
    createdAt: number;
  }> = [];
  const seenUrls = new Set<string>();

  // Cách ly tuyệt đối thư viện ảnh theo đúng projectId (không bị lẫn ảnh của Game khác!)
  try {
    const tasksWithImg = await prisma.kanbanTask.findMany({
      where: {
        ...(projectId ? { projectId } : {}),
        imageUrl: { not: null },
      },
      orderBy: { updatedAt: "desc" },
      take: 30,
      select: {
        id: true,
        title: true,
        imageUrl: true,
        imageType: true,
        updatedAt: true,
      },
    });
    for (const t of tasksWithImg) {
      if (
        !t.imageUrl ||
        t.imageUrl.startsWith("/api/image-proxy") ||
        t.imageType === "COMPETITOR_REF" ||
        seenUrls.has(t.imageUrl)
      ) {
        continue;
      }
      seenUrls.add(t.imageUrl);
      results.push({
        name: `${t.title.slice(0, 36)}.jpg`,
        url: t.imageUrl,
        sizeBytes: t.imageUrl.startsWith("data:")
          ? Math.round((t.imageUrl.length * 3) / 4)
          : 150000,
        createdAt: new Date(t.updatedAt).getTime(),
      });
    }
  } catch {
    // Bỏ qua nếu DB chưa kết nối
  }

  // Chỉ quét public/generated khi không truyền projectId
  if (!projectId) {
    try {
      const dir = path.join(process.cwd(), "public", "generated");
      const entries = await fs.readdir(dir);
      for (const f of entries) {
        if (!/\.(png|jpg|jpeg|webp)$/i.test(f)) continue;
        const url = `/generated/${f}`;
        if (seenUrls.has(url)) continue;
        const stat = await fs.stat(path.join(dir, f));
        seenUrls.add(url);
        results.push({
          name: f,
          url,
          sizeBytes: stat.size,
          createdAt: stat.mtimeMs,
        });
      }
    } catch {
      // Bỏ qua nếu thư mục không tồn tại trên Serverless
    }
  }

  results.sort((a, b) => b.createdAt - a.createdAt);
  return NextResponse.json({ files: results });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();

    // Lưu ảnh Banner đã đóng chữ quảng cáo từ Canvas Studio (dùng indexOf thay vì Regex để không tràn stack với PNG >4MB!)
    if (body.exportedDataUrl && typeof body.exportedDataUrl === "string") {
      const markerIdx = body.exportedDataUrl.indexOf(";base64,");
      const headerPart =
        markerIdx > 0 ? body.exportedDataUrl.slice(0, markerIdx) : "";
      const subtypeMatch = headerPart.match(/^data:image\/(png|jpeg|webp)$/);
      if (!subtypeMatch || markerIdx < 0) {
        return NextResponse.json(
          { error: "Định dạng ảnh xuất không hợp lệ." },
          { status: 400 }
        );
      }
      const subtype = subtypeMatch[1];
      const b64Payload = body.exportedDataUrl.slice(markerIdx + 8);
      const ext = subtype === "jpeg" ? "jpg" : subtype;
      const filename = `ad-banner-${Date.now()}.${ext}`;
      const savedUrl = await persistGeneratedImage({
        buffer: Buffer.from(b64Payload, "base64"),
        mimeType: `image/${subtype}`,
        filename,
      });

      if (body.taskId) {
        const t = await prisma.kanbanTask.update({
          where: { id: String(body.taskId) },
          data: {
            imageUrl: savedUrl,
            imageType: body.imageType || "HOOK_KEYFRAME",
          },
        });
        const project = await getFullProject(prisma, t.projectId);
        return NextResponse.json({ imageUrl: savedUrl, task: t, project });
      }
      return NextResponse.json({ imageUrl: savedUrl });
    }

    const taskId = body.taskId ? String(body.taskId).trim() : "";
    const customPrompt = body.customPrompt
      ? String(body.customPrompt).trim()
      : undefined;
    const artStyle = body.artStyle ? String(body.artStyle).trim() : undefined;
    const aspectRatio = (body.aspectRatio || "9:16") as AspectRatioKey;

    if (!taskId) {
      const gameName = String(body.gameName || "Mobile Game").trim();
      const genre = String(body.genre || "Action RPG").trim();
      const img = await generateRealCreativeImage({
        gameName,
        genre,
        taskTitle: customPrompt || gameName,
        channel: "TikTok Game Ads",
        agentCode: "designer",
        customPrompt,
        artStyle,
        aspectRatio,
      });
      return NextResponse.json({ image: img });
    }

    const task = await prisma.kanbanTask.findUnique({
      where: { id: taskId },
      include: { project: true, assignee: true },
    });

    if (!task) {
      return NextResponse.json(
        { error: "Không tìm thấy thẻ công việc." },
        { status: 404 }
      );
    }

    const img = await generateRealCreativeImage({
      gameName: task.project.name,
      genre: task.project.industry,
      taskTitle: task.title,
      channel: task.channel,
      agentCode: task.assignee?.code || "designer",
      customPrompt,
      artStyle,
      aspectRatio,
    });

    const updated = await prisma.kanbanTask.update({
      where: { id: task.id },
      data: {
        imageUrl: img.imageUrl,
        imageType: img.imageType,
        imagePrompt: img.imagePrompt,
      },
    });

    const project = await getFullProject(prisma, task.projectId);
    return NextResponse.json({
      task: updated,
      image: img,
      project,
    });
  } catch (error: any) {
    console.error("POST /api/ai/generate-image error:", error);
    return NextResponse.json(
      {
        error:
          error?.message ||
          "Không thể tạo hình ảnh Creative. Vui lòng thử lại.",
      },
      { status: 500 }
    );
  }
}
