import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { prisma } from "@/lib/prisma";
import { loadAISettings } from "@/lib/ai-config";
import {
  AspectRatioKey,
  generateRealCreativeImage,
  persistGeneratedImage,
} from "@/lib/creative-image-engine";
import { getFullProject, syncProjectState } from "@/lib/sync";

export const maxDuration = 60;

const EXT_TO_MIME: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
};

async function describeReferenceImageIfPossible(
  sourceImageUrl: string,
  gameName: string,
  genre: string
): Promise<string> {
  const settings = await loadAISettings();
  if (!settings.geminiApiKey) return "";

  try {
    let base64Data = "";
    let mimeType = "image/jpeg";

    if (sourceImageUrl.startsWith("data:image/")) {
      const m = sourceImageUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
      if (m) {
        mimeType = m[1];
        base64Data = m[2];
      }
    } else if (sourceImageUrl.startsWith("/")) {
      const diskPath = path.join(
        process.cwd(),
        "public",
        sourceImageUrl.replace(/^\/+/, "")
      );
      const buf = await fs.readFile(diskPath);
      base64Data = buf.toString("base64");
      if (sourceImageUrl.endsWith(".png")) mimeType = "image/png";
      else if (sourceImageUrl.endsWith(".webp")) mimeType = "image/webp";
    }

    if (!base64Data) return "";

    const ai = new GoogleGenAI({ apiKey: settings.geminiApiKey });
    const res = await ai.models.generateContent({
      model: settings.geminiTextModel || "gemini-2.5-flash",
      contents: [
        {
          role: "user",
          parts: [
            { inlineData: { mimeType, data: base64Data } },
            {
              text: `Analyze this reference image from the mobile game "${gameName}" (${genre}). Describe its main character/subject, color palette, environment, camera angle, and visual VFX in 35 concise English words so an AI image generator can create a matching new ad variation without any text.`,
            },
          ],
        },
      ],
    });
    return (res.text || "").trim();
  } catch {
    return "";
  }
}

export async function POST(req: Request) {
  try {
    const contentType = req.headers.get("content-type") || "";

    // 1. Upload 1 hoặc nhiều Ảnh Thật Trong Game (FormData)
    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const projectId = String(formData.get("projectId") || "").trim();
      const kind = String(formData.get("kind") || "REAL_GAME").trim();
      const customTitle = String(formData.get("title") || "").trim();
      const notes = String(formData.get("notes") || "").trim();

      if (!projectId) {
        return NextResponse.json(
          { error: "Thiếu projectId của dự án Game." },
          { status: 400 }
        );
      }

      const rawFiles = formData.getAll("files") as File[];
      const singleFile = formData.get("file") as File | null;
      const files =
        rawFiles.length > 0 ? rawFiles : singleFile ? [singleFile] : [];

      if (files.length === 0) {
        return NextResponse.json(
          { error: "Chưa chọn file ảnh thật game nào." },
          { status: 400 }
        );
      }

      const createdAssets = [];
      for (const file of files) {
        if (file.size > 4.2 * 1024 * 1024) {
          return NextResponse.json(
            {
              error: `Ảnh "${file.name}" vượt quá 4MB sau khi nén. Vui lòng chọn ảnh nhẹ hơn.`,
            },
            { status: 400 }
          );
        }
        const ext =
          path.extname(file.name).toLowerCase().replace(/[^.a-z0-9]/g, "") ||
          ".jpg";
        const mimeType = EXT_TO_MIME[ext] || "image/jpeg";
        const bytes = await file.arrayBuffer();
        const filename = `game-asset-${Date.now()}-${Math.floor(
          Math.random() * 9000 + 1000
        )}${ext}`;

        const imageUrl = await persistGeneratedImage({
          buffer: Buffer.from(bytes),
          mimeType,
          filename,
        });

        const baseName = file.name.replace(/\.[^.]+$/, "").slice(0, 60);
        const asset = await prisma.gameAsset.create({
          data: {
            projectId,
            kind,
            title: customTitle || baseName || "Ảnh Gameplay Thật",
            imageUrl,
            notes,
          },
        });
        createdAssets.push(asset);
      }

      const project = await getFullProject(prisma, projectId);
      return NextResponse.json({ assets: createdAssets, project });
    }

    // 2. JSON: Lưu ảnh ghép Canvas vào Kho Ảnh hoặc Tạo Biến Thể AI Mới Từ Ảnh Gốc / Ảnh Demo
    const body = await req.json();
    const projectId = String(body.projectId || "").trim();
    if (!projectId) {
      return NextResponse.json(
        { error: "Thiếu projectId." },
        { status: 400 }
      );
    }

    const proj = await prisma.project.findUnique({
      where: { id: projectId },
      include: { agents: true, documents: { take: 1, orderBy: { createdAt: "desc" } } },
    });
    if (!proj) {
      return NextResponse.json(
        { error: "Không tìm thấy dự án Game." },
        { status: 404 }
      );
    }

    // 2A. Lưu một ảnh DataURL (ví dụ ảnh đã nén ở trình duyệt) thẳng vào Kho Ảnh Thật Game (dùng indexOf tránh tràn stack)
    if (body.action === "save_data_url" && typeof body.dataUrl === "string") {
      const markerIdx = body.dataUrl.indexOf(";base64,");
      const headerPart = markerIdx > 0 ? body.dataUrl.slice(0, markerIdx) : "";
      const subtypeMatch = headerPart.match(/^data:image\/(png|jpeg|webp)$/);
      if (!subtypeMatch || markerIdx < 0) {
        return NextResponse.json(
          { error: "Định dạng ảnh DataURL không hợp lệ." },
          { status: 400 }
        );
      }
      const subtype = subtypeMatch[1];
      const b64Payload = body.dataUrl.slice(markerIdx + 8);
      const ext = subtype === "jpeg" ? "jpg" : subtype;
      const filename = `game-real-${Date.now()}-${Math.floor(
        Math.random() * 9000 + 1000
      )}.${ext}`;
      const imageUrl = await persistGeneratedImage({
        buffer: Buffer.from(b64Payload, "base64"),
        mimeType: `image/${subtype}`,
        filename,
      });

      const asset = await prisma.gameAsset.create({
        data: {
          projectId,
          kind: String(body.kind || "REAL_GAME"),
          title: String(body.title || "Ảnh Thật Trong Game").slice(0, 80),
          imageUrl,
          notes: String(body.notes || "").slice(0, 240),
        },
      });
      const project = await getFullProject(prisma, projectId);
      return NextResponse.json({ asset, project });
    }

    // 2B. Tạo Biến Thể Creative AI Mới TỪ Ảnh Thật Game hoặc Ảnh Demo Mẫu
    const sourceImageUrl = String(body.sourceImageUrl || "").trim();
    const sourceTitle = String(body.sourceTitle || proj.name).trim();
    const promptHint = String(body.promptHint || "").trim();
    const artStyle = body.artStyle ? String(body.artStyle).trim() : undefined;
    const aspectRatio = (body.aspectRatio || "9:16") as AspectRatioKey;
    const saveToKanban = Boolean(body.saveToKanban);

    const visionDesc = sourceImageUrl
      ? await describeReferenceImageIfPossible(
          sourceImageUrl,
          proj.name,
          proj.industry
        )
      : "";

    const docContext = proj.documents[0]?.aiSummary
      ? proj.documents[0].aiSummary.slice(0, 180)
      : proj.brief.slice(0, 160);

    const synthesizedIdea = [
      promptHint || `Biến thể quảng cáo mới lấy cảm hứng từ "${sourceTitle}" cho game ${proj.name}`,
      visionDesc ? `Reference visual details: ${visionDesc}` : `Bối cảnh game: ${docContext}`,
    ]
      .filter(Boolean)
      .join(". ");

    const img = await generateRealCreativeImage({
      gameName: proj.name,
      genre: proj.industry,
      taskTitle: promptHint || `Biến thể từ ${sourceTitle}`,
      channel: "TikTok Game Ads",
      agentCode: "designer",
      customPrompt: synthesizedIdea,
      artStyle,
      aspectRatio,
      excludeImageUrl: sourceImageUrl || undefined,
    });

    let createdTask = null;
    if (saveToKanban) {
      const designer = proj.agents.find((a) => a.code === "designer");
      createdTask = await prisma.kanbanTask.create({
        data: {
          projectId: proj.id,
          assigneeId: designer?.id || null,
          title: `[Từ ảnh "${sourceTitle.slice(0, 28)}"] ${
            promptHint ? promptHint.slice(0, 48) : `Biến thể Creative ${proj.name}`
          }`,
          description: `Tạo biến thể AI mới dựa trên ảnh gốc "${sourceTitle}".`,
          contentDraft: `🔥 ${proj.name.toUpperCase()} — TRẢI NGHIỆM ĐỈNH CAO!\n⚡ ${proj.keyMessage}\n🎁 Đăng nhập nhận ngay gói quà Tân Thủ giới hạn hôm nay!\n👉 Tải game miễn phí tại link bên dưới!`,
          imageUrl: img.imageUrl,
          imageType: "HOOK_KEYFRAME",
          imagePrompt: img.imagePrompt,
          column: "PENDING_APPROVAL",
          channel: aspectRatio === "16:9" ? "Google UAC" : "TikTok Game Ads",
          priority: "HIGH",
          qaScore: 94,
          qaNote: `Biến thể sinh từ kho ảnh tham chiếu "${sourceTitle}".`,
          creditsCost: 25,
        },
      });
      await syncProjectState(prisma, proj.id, designer?.id);
    }

    const project = await getFullProject(prisma, projectId);
    return NextResponse.json({
      image: img,
      task: createdTask,
      project,
    });
  } catch (error: any) {
    console.error("POST /api/game-assets error:", error);
    return NextResponse.json(
      { error: error?.message || "Không thể xử lý ảnh Game lúc này." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = String(searchParams.get("id") || "").trim();
    if (!id) {
      return NextResponse.json({ error: "Thiếu ID ảnh." }, { status: 400 });
    }

    const existing = await prisma.gameAsset.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: "Không tìm thấy ảnh trong kho." },
        { status: 404 }
      );
    }

    await prisma.gameAsset.delete({ where: { id } });
    const project = await getFullProject(prisma, existing.projectId);
    return NextResponse.json({ ok: true, project });
  } catch (error: any) {
    console.error("DELETE /api/game-assets error:", error);
    return NextResponse.json(
      { error: error?.message || "Không thể xóa ảnh." },
      { status: 500 }
    );
  }
}
