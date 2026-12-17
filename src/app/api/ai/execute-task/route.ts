import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateGameDeliverable } from "@/lib/game-ai-engine";
import { generateRealCreativeImage } from "@/lib/creative-image-engine";
import { getFullProject, syncProjectState } from "@/lib/sync";

export const maxDuration = 60;

const VISUAL_AGENT_CODES = ["designer", "video", "copywriter", "seo", "cro"];

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const taskId = String(body.taskId || "").trim();
    const feedbackNote = body.feedbackNote
      ? String(body.feedbackNote).trim()
      : undefined;

    if (!taskId) {
      return NextResponse.json(
        { error: "Thiếu taskId cần thực thi." },
        { status: 400 }
      );
    }

    const task = await prisma.kanbanTask.findUnique({
      where: { id: taskId },
      include: {
        project: {
          include: {
            documents: { orderBy: { createdAt: "desc" }, take: 4 },
          },
        },
        assignee: true,
      },
    });

    if (!task) {
      return NextResponse.json(
        { error: "Không tìm thấy thẻ công việc." },
        { status: 404 }
      );
    }

    let assignee = task.assignee;
    if (!assignee) {
      assignee = await prisma.agent.findFirst({
        where: { projectId: task.projectId, code: "copywriter" },
      });
    }

    const agentCode = assignee?.code || "copywriter";
    const shouldGenerateVisual =
      VISUAL_AGENT_CODES.includes(agentCode) &&
      (!task.imageUrl || Boolean(feedbackNote));

    // Tập hợp tri thức từ các Tài liệu GDD / Mô tả Game người dùng đã tải lên
    const knowledgeBaseContext =
      task.project.documents && task.project.documents.length > 0
        ? task.project.documents
            .map(
              (d) =>
                `[Tài liệu: ${d.fileName}]\n${d.extractedText.slice(0, 3000)}`
            )
            .join("\n---\n")
        : undefined;

    // Bước 1: Gọi LLM thật sinh nội dung công việc + Visual Prompt sát 100% nội dung vừa viết & tài liệu GDD
    const result = await generateGameDeliverable({
      gameName: task.project.name,
      genre: task.project.industry,
      campaignName: task.project.campaignName,
      brief: task.project.brief,
      keyMessage: task.project.keyMessage,
      taskTitle: task.title,
      taskDescription: task.description,
      channel: task.channel,
      agentCode,
      agentRole: assignee?.role || "Biên kịch Hook 3s & UGC",
      feedbackNote,
      knowledgeBaseContext,
    });

    // Bước 2: Nếu là nhóm Creative/Visual, vẽ ảnh AI thật khớp với Visual Prompt do LLM vừa nghĩ ra
    let generatedVisual = null;
    if (shouldGenerateVisual) {
      try {
        generatedVisual = await generateRealCreativeImage({
          gameName: task.project.name,
          genre: task.project.industry,
          taskTitle: task.title,
          channel: task.channel,
          agentCode,
          customPrompt: result.visualPrompt,
        });
      } catch (imgErr) {
        console.warn("Visual generation skipped on execute-task:", imgErr);
      }
    }

    const updatedTask = await prisma.kanbanTask.update({
      where: { id: task.id },
      data: {
        assigneeId: assignee?.id ?? null,
        column: "PENDING_APPROVAL",
        contentDraft: result.contentDraft,
        qaScore: result.qaScore,
        qaNote: result.qaNote,
        ...(generatedVisual
          ? {
              imageUrl: generatedVisual.imageUrl,
              imageType: generatedVisual.imageType,
              imagePrompt: generatedVisual.imagePrompt,
            }
          : {}),
      },
    });

    const creditDelta = Math.max(15, task.creditsCost);
    if (assignee) {
      await prisma.agent.update({
        where: { id: assignee.id },
        data: { creditsUsed: { increment: creditDelta } },
      });
    }
    const qaAgent = await prisma.agent.findFirst({
      where: { projectId: task.projectId, code: "qa" },
    });
    if (qaAgent) {
      await prisma.agent.update({
        where: { id: qaAgent.id },
        data: { creditsUsed: { increment: 8 } },
      });
    }

    await syncProjectState(prisma, task.projectId);
    const project = await getFullProject(prisma, task.projectId);

    return NextResponse.json({
      task: updatedTask,
      project,
      providerUsed: result.providerUsed,
    });
  } catch (error) {
    console.error("POST /api/ai/execute-task error:", error);
    return NextResponse.json(
      { error: "Không thể thực thi tác vụ AI." },
      { status: 500 }
    );
  }
}
