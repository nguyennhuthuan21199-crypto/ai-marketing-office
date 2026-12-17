import assert from "node:assert/strict";
import { PrismaClient } from "@prisma/client";
import { syncProjectState } from "../src/lib/sync";
import { generateGameDeliverable } from "../src/lib/game-ai-engine";
import {
  computeCorridorPath,
  resolveAgentTargets,
} from "../src/components/office3d/officeLayout";

const prisma = new PrismaClient();

async function verify() {
  const projects = await prisma.project.findMany({
    include: { agents: { orderBy: { sortOrder: "asc" } }, tasks: true, metrics: true },
  });

  assert.ok(projects.length >= 2, "Phải có ít nhất 2 chiến dịch Game mẫu");
  for (const p of projects) {
    assert.equal(p.agents.length, 14, `Game ${p.name} phải có đủ 14 AI Agents`);
    assert.equal(
      p.metrics.length,
      28,
      `Game ${p.name} phải có đủ 28 bản ghi Telemetry (7 ngày x 4 kênh UA)`
    );
  }

  // Kiểm tra điều phối vị trí 3D và Waypoint Pathfinding hành lang
  const p0 = projects[0];
  const targets0 = resolveAgentTargets(p0.agents as any);
  assert.equal(
    Object.keys(targets0).length,
    14,
    "Cả 14 nhân vật 3D đều phải có tọa độ đích hợp lệ"
  );

  const path = computeCorridorPath({ x: 9.2, z: 5.3 }, { x: -2.4, z: -5.8 });
  assert.ok(
    path.length >= 4,
    "Lộ trình từ Khu Arcade lên Studio Game Ads phải đi qua hành lang trung gian"
  );

  // Kiểm tra Engine sinh sản phẩm Quảng bá Game thực tế
  const deliverable = await generateGameDeliverable({
    gameName: p0.name,
    genre: p0.industry,
    campaignName: p0.campaignName,
    brief: p0.brief,
    keyMessage: p0.keyMessage,
    taskTitle: "Test Hook 3s Fail-at-99%",
    taskDescription: "Kiểm thử sinh kịch bản Hook 3s",
    channel: "TikTok Game Ads",
    agentCode: "copywriter",
    agentRole: "Biên kịch Hook 3s & UGC",
  });
  assert.ok(deliverable.contentDraft.length > 80, "Phải sinh nội dung Creative đầy đủ");
  assert.ok(deliverable.qaScore >= 75, "Phải có điểm QA Policy hợp lệ");

  // Kiểm tra luồng chuyển đổi trạng thái nhân vật 3D theo Kanban
  const idleAgent = p0.agents.find((a) => a.status === "IDLE");
  assert.ok(idleAgent, "Phải có Agent đang ở khu Arcade (IDLE)");

  const tempTask = await prisma.kanbanTask.create({
    data: {
      projectId: p0.id,
      assigneeId: idleAgent.id,
      title: "[Self-check] Dựng Hook Gameplay 3D",
      description: "Test nhân vật 3D đi từ khu Arcade về bàn làm việc",
      column: "IN_PROGRESS",
      channel: "TikTok Game Ads",
      priority: "HIGH",
      creditsCost: 20,
    },
  });

  try {
    await syncProjectState(prisma, p0.id);
    const workingAgent = await prisma.agent.findUniqueOrThrow({
      where: { id: idleAgent.id },
    });
    assert.equal(workingAgent.status, "WORKING");
    const workingTargets = resolveAgentTargets([workingAgent] as any);
    assert.equal(workingTargets[workingAgent.id].pose, "SIT");

    await prisma.kanbanTask.update({
      where: { id: tempTask.id },
      data: { column: "PENDING_APPROVAL" },
    });
    await syncProjectState(prisma, p0.id);
    const waitingAgent = await prisma.agent.findUniqueOrThrow({
      where: { id: idleAgent.id },
    });
    assert.equal(waitingAgent.status, "WAITING_APPROVAL");
    const waitingTargets = resolveAgentTargets([waitingAgent] as any);
    assert.equal(waitingTargets[waitingAgent.id].pose, "APPROVAL");
  } finally {
    await prisma.kanbanTask.delete({ where: { id: tempTask.id } });
    await syncProjectState(prisma, p0.id);
  }

  console.log("✅ Self-check 3D Game Marketing Office PASSED (14 3D Agents, Corridor Pathfinding, Game AI Deliverable & Kanban Sync)!");
}

verify()
  .catch((err) => {
    console.error("❌ Self-check FAILED:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
