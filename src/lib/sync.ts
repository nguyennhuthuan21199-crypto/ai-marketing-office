import { PrismaClient } from "@prisma/client";

export const VALID_COLUMNS = [
  "IDEA",
  "IN_PROGRESS",
  "PENDING_APPROVAL",
  "SCHEDULED",
  "PUBLISHED",
] as const;

export const VALID_CHANNELS = [
  "TikTok Game Ads",
  "Meta Reels",
  "Google UAC",
  "App Store / Play",
  "YouTube / Streamer",
] as const;

export const VALID_PRIORITIES = ["HIGH", "MEDIUM", "LOW"] as const;

export async function getFullProject(db: PrismaClient, projectId: string) {
  const proj = await db.project.findUnique({
    where: { id: projectId },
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
  if (!proj) return null;
  return {
    ...proj,
    adConnections: proj.adConnections.map((c) => ({
      ...c,
      hasToken: Boolean(c.accessToken),
      accessToken: "",
    })),
  };
}

/**
 * Đồng bộ 100% vị trí & trạng thái của 14 AI Agents chuyên Game Marketing
 * dựa trên bảng Kanban thực tế.
 */
export async function syncProjectState(
  db: PrismaClient,
  projectId: string,
  justCompletedAgentId?: string | null
) {
  const [agents, tasks] = await Promise.all([
    db.agent.findMany({ where: { projectId }, orderBy: { sortOrder: "asc" } }),
    db.kanbanTask.findMany({
      where: { projectId },
      orderBy: { updatedAt: "desc" },
    }),
  ]);

  const weights: Record<string, number> = {
    IDEA: 0.1,
    IN_PROGRESS: 0.35,
    PENDING_APPROVAL: 0.65,
    SCHEDULED: 0.85,
    PUBLISHED: 1.0,
  };

  let progress = 0;
  if (tasks.length > 0) {
    const sum = tasks.reduce((acc, t) => acc + (weights[t.column] ?? 0), 0);
    progress = Math.round((sum / tasks.length) * 100);
  }

  const pendingApprovalTasks = tasks.filter(
    (t) => t.column === "PENDING_APPROVAL"
  );

  for (const agent of agents) {
    const agentTasks = tasks.filter((t) => t.assigneeId === agent.id);
    const inProgress = agentTasks.filter((t) => t.column === "IN_PROGRESS");
    const waitingApproval = agentTasks.filter(
      (t) => t.column === "PENDING_APPROVAL"
    );
    const finished = agentTasks.filter(
      (t) => t.column === "SCHEDULED" || t.column === "PUBLISHED"
    );

    let nextStatus = "IDLE";
    let nextDetail = "Đang giải lao tại khu Arcade & Coffee Lounge";

    if (
      agent.code === "qa" &&
      pendingApprovalTasks.length > 0 &&
      inProgress.length === 0
    ) {
      nextStatus = "WAITING_APPROVAL";
      nextDetail = `Đang kiểm duyệt ${pendingApprovalTasks.length} mẫu Game Creative tại Bàn Duyệt`;
    } else if (inProgress.length > 0) {
      nextStatus = "WORKING";
      nextDetail = `Đang thực thi: "${inProgress[0].title}"`;
    } else if (waitingApproval.length > 0) {
      nextStatus = "WAITING_APPROVAL";
      nextDetail = `Đứng tại Bàn Duyệt: "${waitingApproval[0].title}"`;
    } else if (justCompletedAgentId === agent.id || finished.length > 0) {
      nextStatus = "JUST_FINISHED";
      nextDetail = finished[0]
        ? `Đã đẩy Live: "${finished[0].title}"`
        : "Vừa hoàn tất chiến dịch UA";
    }

    const taskCredits = agentTasks
      .filter((t) => t.column !== "IDEA")
      .reduce((acc, t) => acc + t.creditsCost, 0);
    const nextCredits = Math.max(agent.creditsUsed, taskCredits);

    if (
      agent.status !== nextStatus ||
      agent.statusDetail !== nextDetail ||
      agent.creditsUsed !== nextCredits
    ) {
      await db.agent.update({
        where: { id: agent.id },
        data: {
          status: nextStatus,
          statusDetail: nextDetail,
          creditsUsed: nextCredits,
        },
      });
    }
  }

  await db.project.update({
    where: { id: projectId },
    data: { progress },
  });
}
