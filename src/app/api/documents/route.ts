import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  analyzeGameDocumentWithAI,
  extractDocumentText,
} from "@/lib/document-analyzer";
import { getFullProject, syncProjectState, VALID_CHANNELS } from "@/lib/sync";

export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const projectId = String(formData.get("projectId") || "").trim();
    const file = formData.get("file") as File | null;
    const clientExtractedText = String(
      formData.get("clientExtractedText") || ""
    ).trim();
    const clientFileName = String(formData.get("clientFileName") || "").trim();
    const clientFileSize = Number(formData.get("clientFileSize") || 0);
    const clientFileType = String(formData.get("clientFileType") || "").trim();
    const pastedText = String(formData.get("pastedText") || "").trim();
    const docTitle = String(formData.get("docTitle") || "").trim();
    const autoUpdateBrief = formData.get("autoUpdateBrief") === "true";
    const autoSpawnTasks = formData.get("autoSpawnTasks") === "true";

    if (!projectId) {
      return NextResponse.json(
        { error: "Thiếu projectId dự án Game." },
        { status: 400 }
      );
    }

    if (!file && !clientExtractedText && !pastedText) {
      return NextResponse.json(
        {
          error:
            "Vui lòng chọn file tài liệu (.PDF, .DOCX, .MD, .TXT, .CSV, Ảnh) hoặc dán nội dung tài liệu.",
        },
        { status: 400 }
      );
    }

    const projectRecord = await prisma.project.findUnique({
      where: { id: projectId },
      include: { agents: true },
    });

    if (!projectRecord) {
      return NextResponse.json(
        { error: "Không tìm thấy dự án Game." },
        { status: 404 }
      );
    }

    let fileName = clientFileName || docTitle || "Tai-lieu-GDD-Game.md";
    let fileType = clientFileType || "md";
    let fileSize = clientFileSize || 0;
    let fileUrl = "#cloud-db";
    let extractedText = "";

    if (file) {
      fileName = clientFileName || file.name;
      fileSize = clientFileSize || file.size;
      const bytes = Buffer.from(await file.arrayBuffer());

      if (!process.env.VERCEL) {
        try {
          const docsDir = path.join(process.cwd(), "public", "uploads", "docs");
          await fs.mkdir(docsDir, { recursive: true });
          const safeBase = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
          const savedName = `${Date.now()}-${safeBase}`;
          await fs.writeFile(path.join(docsDir, savedName), bytes);
          fileUrl = `/uploads/docs/${savedName}`;
        } catch {
          fileUrl = "#cloud-db";
        }
      }

      const parsed = await extractDocumentText({
        buffer: bytes,
        fileName,
        mimeType: file.type || "",
      });
      fileType = parsed.fileType;
      extractedText = parsed.extractedText;
    } else if (clientExtractedText) {
      extractedText = clientExtractedText;
      if (!fileSize) {
        fileSize = Buffer.byteLength(clientExtractedText, "utf8");
      }
    } else {
      const buf = Buffer.from(pastedText, "utf8");
      fileSize = buf.byteLength;
      if (!process.env.VERCEL) {
        try {
          const docsDir = path.join(process.cwd(), "public", "uploads", "docs");
          await fs.mkdir(docsDir, { recursive: true });
          const savedName = `${Date.now()}-pasted-gdd.md`;
          await fs.writeFile(path.join(docsDir, savedName), buf);
          fileUrl = `/uploads/docs/${savedName}`;
        } catch {
          fileUrl = "#cloud-db";
        }
      }
      extractedText = pastedText;
    }

    if (pastedText && (file || clientExtractedText)) {
      extractedText = `${extractedText}\n\n[Ghi chú bổ sung]:\n${pastedText}`;
    }

    const analysis = await analyzeGameDocumentWithAI({
      fileName,
      extractedText,
      currentGameName: projectRecord.name,
    });

    const savedDoc = await prisma.gameDocument.create({
      data: {
        projectId,
        fileName,
        fileType,
        fileSize,
        fileUrl,
        extractedText: extractedText.slice(0, 60000),
        aiSummary: analysis.aiSummary,
        suggestedHooks: JSON.stringify(analysis.suggestedTasks),
      },
    });

    if (autoUpdateBrief) {
      await prisma.project.update({
        where: { id: projectId },
        data: {
          brief: `${analysis.coreGameplay}\n(Nguồn tài liệu: ${fileName})`,
          targetAudience: analysis.targetAudience,
          keyMessage: analysis.keyMessage,
        },
      });
    }

    if (autoSpawnTasks && analysis.suggestedTasks.length > 0) {
      for (const st of analysis.suggestedTasks.slice(0, 5)) {
        const agent =
          projectRecord.agents.find((a) => a.code === st.agentCode) ||
          projectRecord.agents.find((a) => a.code === "copywriter");
        const ch = (VALID_CHANNELS as readonly string[]).includes(st.channel)
          ? st.channel
          : "TikTok Game Ads";

        await prisma.kanbanTask.create({
          data: {
            projectId,
            title: String(st.title).slice(0, 140),
            description: String(st.description || ""),
            column: "IDEA",
            channel: ch,
            priority: "HIGH",
            assigneeId: agent?.id ?? null,
            creditsCost: 25,
            scheduledAt: "2026-12-20",
          },
        });
      }
    }

    const cmo = projectRecord.agents.find((a) => a.code === "cmo");
    if (cmo) {
      await prisma.agent.update({
        where: { id: cmo.id },
        data: {
          creditsUsed: { increment: 20 },
          statusDetail: `Vừa đọc & phân tích tài liệu: "${fileName}"`,
        },
      });
    }

    await syncProjectState(prisma, projectId);
    const project = await getFullProject(prisma, projectId);

    return NextResponse.json(
      {
        document: savedDoc,
        analysis,
        project,
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("POST /api/documents error:", error);
    return NextResponse.json(
      {
        error:
          error?.message ||
          "Không thể đọc file tài liệu. Hãy thử định dạng PDF, DOCX, TXT, MD hoặc CSV.",
      },
      { status: 500 }
    );
  }
}
