"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import {
  Check,
  ClipboardCheck,
  Cuboid,
  Eye,
  EyeOff,
  ExternalLink,
  Layers,
  Play,
  Rocket,
  Sparkles,
  X,
} from "lucide-react";
import {
  AGENT_STATUS_META,
  AgentDTO,
  KANBAN_COLUMNS,
  KanbanTaskDTO,
  ProjectDTO,
  ZONE_META,
} from "@/types/office";
import { OFFICE_ZONES_3D } from "../office3d/officeLayout";
import { OfficePreviewTab } from "./OfficePreviewTab";
import {
  OfficeCreativeGalleryShelf,
  QuickCreativeBar,
} from "../QuickCreativeBar";

const GameOffice3DCanvas = dynamic(
  () => import("../office3d/GameOffice3DCanvas"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[620px] w-full items-center justify-center rounded-2xl bg-slate-900 text-sm font-semibold text-cyan-300">
        Đang khởi tạo không gian Văn phòng Game Marketing 3D Isometric...
      </div>
    ),
  }
);

interface Office3DTabProps {
  project: ProjectDTO;
  executingAgentId: string | null;
  executingTaskId: string | null;
  regeneratingImageTaskId: string | null;
  onProjectUpdated: (project: ProjectDTO) => void;
  onExecuteAITask: (task: KanbanTaskDTO) => Promise<void>;
  onRegenerateImage: (taskId: string) => Promise<void>;
  onOpenApprovalModal: (taskId?: string) => void;
  onOpenLaunchBriefModal: () => void;
  onOpenCompetitorSpy: () => void;
  onOpenDocumentUpload: () => void;
  onOpenBannerEditorWithImage: (task: KanbanTaskDTO) => void;
  onOpenAdOpsTab: () => void;
  onApproveTaskQuick: (taskId: string) => Promise<void>;
  onShowToast: (msg: string) => void;
  onOpenCreateTaskForAgent: (agentId: string) => void;
  onJumpToAgentKanban: (agentId: string) => void;
}

export function Office3DTab({
  project,
  executingAgentId,
  executingTaskId,
  regeneratingImageTaskId,
  onProjectUpdated,
  onExecuteAITask,
  onRegenerateImage,
  onOpenApprovalModal,
  onOpenLaunchBriefModal,
  onOpenDocumentUpload,
  onOpenBannerEditorWithImage,
  onOpenAdOpsTab,
  onApproveTaskQuick,
  onShowToast,
  onOpenCreateTaskForAgent,
  onJumpToAgentKanban,
}: Office3DTabProps) {
  const [mode, setMode] = useState<"3D" | "2D">("3D");
  const [labelMode, setLabelMode] = useState<"COMPACT" | "FULL" | "HIDDEN">(
    "COMPACT"
  );
  const [cameraFocusZone, setCameraFocusZone] = useState<string | null>(null);
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null);
  const [selectedZoneKey, setSelectedZoneKey] = useState<string | null>(null);
  const [autoGeneratingShelf, setAutoGeneratingShelf] = useState(false);

  const handleShelfAutoGenerate = async () => {
    setAutoGeneratingShelf(true);
    onShowToast("🚀 AI đang tự động vẽ bộ 3 ảnh thật cho Game của bạn...");
    try {
      const res = await fetch("/api/ai/auto-creatives", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: project.id,
          mode: "AUTO_PACK_3",
          aspectRatio: "9:16",
        }),
      });
      const data = await res.json();
      if (res.ok && data.project) {
        onProjectUpdated(data.project);
        onShowToast(`✅ Đã vẽ xong ${data.createdCount} ảnh thật mới!`);
      }
    } finally {
      setAutoGeneratingShelf(false);
    }
  };

  const selectedAgent =
    project.agents.find((a) => a.id === selectedAgentId) || null;
  const pendingTasks = project.tasks.filter(
    (t) => t.column === "PENDING_APPROVAL"
  );
  const runnableTasks = project.tasks.filter(
    (t) => t.column === "IDEA" || t.column === "IN_PROGRESS"
  );

  const agentTasks = selectedAgent
    ? project.tasks.filter((t) => t.assigneeId === selectedAgent.id)
    : [];

  const zoneAgents = selectedZoneKey
    ? selectedZoneKey === "LOUNGE"
      ? project.agents.filter((a) => a.status === "IDLE")
      : project.agents.filter((a) => a.zone === selectedZoneKey)
    : [];

  return (
    <div className="space-y-3.5">
      {/* Thanh 3 Bước Dễ Hiểu & Ô Chat Tạo Ảnh Thực Tế Giống ChatGPT */}
      <QuickCreativeBar
        project={project}
        onProjectUpdated={onProjectUpdated}
        onOpenDocumentUpload={onOpenDocumentUpload}
        onOpenBannerEditorWithImage={onOpenBannerEditorWithImage}
        onOpenAdOpsTab={onOpenAdOpsTab}
        onApproveTaskQuick={onApproveTaskQuick}
        onShowToast={onShowToast}
      />

      {/* Thanh Điều Khiển Góc Nhìn Camera 3D Gọn Đẹp */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2 shadow-sm">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setCameraFocusZone(null);
              setSelectedZoneKey(null);
            }}
            className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
              cameraFocusZone === null
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            🏢 Toàn cảnh
          </button>
          {OFFICE_ZONES_3D.map((z) => (
            <button
              key={z.key}
              type="button"
              onClick={() => {
                setCameraFocusZone(z.key);
                setSelectedZoneKey(z.key);
                setSelectedAgentId(null);
              }}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                cameraFocusZone === z.key
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "bg-slate-50 text-slate-700 hover:bg-slate-100"
              }`}
            >
              {z.key === "STRATEGY"
                ? "🎯 Chiến lược"
                : z.key === "CREATIVE"
                ? "🎬 Studio Ads"
                : z.key === "APPROVAL"
                ? `✅ Bàn Duyệt (${pendingTasks.length})`
                : z.key === "PUBLISHING"
                ? "📡 Phát hành & KOL"
                : z.key === "OPTIMIZATION"
                ? "💠 Hologram UA"
                : z.key === "ANALYTICS"
                ? "📊 Telemetry"
                : "🕹️ Khu Arcade"}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {runnableTasks.length > 0 && (
            <button
              type="button"
              disabled={Boolean(executingAgentId)}
              onClick={() => onExecuteAITask(runnableTasks[0])}
              className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100 disabled:opacity-50"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {executingAgentId ? "Nhân viên đang làm..." : "Cho Nhân Viên Viết Bài"}
            </button>
          )}

          <button
            type="button"
            onClick={onOpenLaunchBriefModal}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
          >
            <Rocket className="h-3.5 w-3.5 text-indigo-600" />
            Tạo Game Mới
          </button>

          {mode === "3D" && (
            <button
              type="button"
              onClick={() =>
                setLabelMode((prev) =>
                  prev === "COMPACT"
                    ? "FULL"
                    : prev === "FULL"
                    ? "HIDDEN"
                    : "COMPACT"
                )
              }
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              title="Chuyển chế độ hiển thị tên nhân viên: Nhãn gọn / Chi tiết / Ẩn nhãn để ngắm nhân vật Chibi"
            >
              {labelMode === "HIDDEN" ? (
                <>
                  <Eye className="h-3.5 w-3.5" />
                  Hiện tên
                </>
              ) : labelMode === "COMPACT" ? (
                <>
                  <Eye className="h-3.5 w-3.5 text-indigo-600" />
                  Nhãn gọn
                </>
              ) : (
                <>
                  <EyeOff className="h-3.5 w-3.5" />
                  Ẩn nhãn
                </>
              )}
            </button>
          )}

          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs font-bold">
            <button
              type="button"
              onClick={() => setMode("3D")}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 transition ${
                mode === "3D"
                  ? "bg-white text-indigo-700 shadow-sm"
                  : "text-slate-600"
              }`}
            >
              <Cuboid className="h-3.5 w-3.5" />
              3D
            </button>
            <button
              type="button"
              onClick={() => setMode("2D")}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 transition ${
                mode === "2D"
                  ? "bg-white text-indigo-700 shadow-sm"
                  : "text-slate-600"
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              2D
            </button>
          </div>
        </div>
      </div>

      {/* Main 3D Viewport or 2D Floorplan */}
      {mode === "2D" ? (
        <OfficePreviewTab
          project={project}
          onJumpToAgentKanban={onJumpToAgentKanban}
        />
      ) : (
        <div className="relative h-[630px] w-full overflow-hidden rounded-2xl border border-slate-800 bg-slate-950 shadow-xl">
          <GameOffice3DCanvas
            project={project}
            selectedAgentId={selectedAgentId}
            selectedZoneKey={selectedZoneKey}
            cameraFocusZone={cameraFocusZone}
            executingAgentId={executingAgentId}
            labelMode={labelMode}
            onSelectAgent={(a: AgentDTO | null) =>
              setSelectedAgentId(a ? a.id : null)
            }
            onSelectZone={setSelectedZoneKey}
            onOpenApprovalQueue={() => onOpenApprovalModal()}
          />

          {/* Bottom-Left Live Status Legend Overlay */}
          <div className="pointer-events-none absolute bottom-3 left-3 z-30 flex flex-wrap items-center gap-2 rounded-xl border border-slate-700/80 bg-slate-900/85 px-3 py-2 text-[11px] text-slate-200 backdrop-blur">
            <span className="font-bold text-white">Chuột trái: Xoay · Chuột phải: Kéo · Lăn chuột: Zoom</span>
            <span className="text-slate-600">|</span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-blue-400" /> Ngồi bàn: Đang làm
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-amber-400" /> Quanh Bàn Duyệt: Chờ Sếp duyệt ({pendingTasks.length})
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-slate-400" /> Khu Arcade: Đang rảnh
            </span>
          </div>

          {/* Floating Approval Alert Button on Top-Left of 3D Canvas */}
          {pendingTasks.length > 0 && (
            <button
              type="button"
              onClick={() => onOpenApprovalModal()}
              className="absolute left-3 top-3 z-30 inline-flex items-center gap-2 rounded-xl border border-amber-400/80 bg-slate-950/90 px-3.5 py-2 text-xs font-bold text-amber-300 shadow-lg backdrop-blur transition hover:bg-slate-900"
            >
              <ClipboardCheck className="h-4 w-4 text-amber-400" />
              <span>
                Bàn Kiểm Duyệt có {pendingTasks.length} Creative chờ Sếp duyệt →
              </span>
            </button>
          )}

          {/* Inspector Popover when clicking a 3D Character */}
          {selectedAgent && (
            <div className="absolute bottom-3 right-3 top-3 z-30 flex w-80 flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900/95 text-white shadow-2xl backdrop-blur">
              <div className="flex items-start justify-between border-b border-slate-800 p-4">
                <div className="flex items-center gap-2.5">
                  <span
                    className="flex h-10 w-10 items-center justify-center rounded-xl text-sm font-bold text-white"
                    style={{ backgroundColor: selectedAgent.avatarColor }}
                  >
                    {selectedAgent.name[0]}
                  </span>
                  <div>
                    <h4 className="text-xs font-bold text-white">
                      {selectedAgent.role}
                    </h4>
                    <p className="text-[11px] text-slate-400">
                      {selectedAgent.name} · {selectedAgent.zoneName}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedAgentId(null)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto p-4 text-xs">
                <div className="flex items-center justify-between">
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                      (
                        AGENT_STATUS_META[selectedAgent.status] ??
                        AGENT_STATUS_META.IDLE
                      ).badgeClass
                    }`}
                  >
                    {
                      (
                        AGENT_STATUS_META[selectedAgent.status] ??
                        AGENT_STATUS_META.IDLE
                      ).label
                    }
                  </span>
                  <span className="text-[11px] font-semibold text-cyan-300">
                    ⚡ {selectedAgent.creditsUsed} Credits
                  </span>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-2.5 text-[11px] text-slate-300">
                  {selectedAgent.statusDetail}
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-[11px] font-bold uppercase text-slate-400">
                    Đầu việc Quảng bá Game ({agentTasks.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenCreateTaskForAgent(selectedAgent.id)}
                    className="text-[11px] font-bold text-cyan-400 hover:underline"
                  >
                    + Giao việc mới
                  </button>
                </div>

                {agentTasks.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-700 p-4 text-center text-[11px] text-slate-400">
                    Agent đang rảnh tại khu Arcade. Hãy bấm &ldquo;+ Giao việc mới&rdquo; để điều Agent về bàn!
                  </div>
                ) : (
                  <div className="space-y-2">
                    {agentTasks.map((t) => {
                      const colMeta = KANBAN_COLUMNS.find(
                        (c) => c.key === t.column
                      );
                      const isRunningThis = executingTaskId === t.id;
                      return (
                        <div
                          key={t.id}
                          className="rounded-xl border border-slate-800 bg-slate-950/80 p-3"
                        >
                          <div className="flex items-center justify-between text-[10px]">
                            <span className="font-bold text-cyan-300">
                              {t.channel}
                            </span>
                            <span className="rounded bg-slate-800 px-1.5 py-0.5 font-semibold text-slate-300">
                              {colMeta?.label}
                            </span>
                          </div>
                          <div className="mt-1 font-bold text-white">
                            {t.title}
                          </div>

                          {/* Hiển thị Hình Creative Thật ngay trong Drawer Nhân vật 3D */}
                          {t.imageUrl && (
                            <div className="relative mt-2 overflow-hidden rounded-lg border border-slate-700">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={t.imageUrl}
                                alt={t.title}
                                className="h-32 w-full object-cover"
                              />
                              <span className="absolute bottom-1 left-1 rounded bg-slate-950/85 px-1.5 py-0.5 text-[9px] font-bold text-amber-300">
                                {t.imageType === "PLAYABLE_ENDCARD"
                                  ? "⚡ Playable Endcard"
                                  : "🎨 Hình Creative Thật"}
                              </span>
                            </div>
                          )}

                          <div className="mt-2 flex items-center gap-1.5">
                            {(t.column === "IDEA" ||
                              t.column === "IN_PROGRESS") && (
                              <button
                                type="button"
                                disabled={Boolean(executingAgentId)}
                                onClick={() => onExecuteAITask(t)}
                                className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-indigo-500 disabled:opacity-50"
                              >
                                <Play className="h-3 w-3" />
                                {isRunningThis
                                  ? "Đang làm..."
                                  : "Thực thi AI thật"}
                              </button>
                            )}
                            {t.column === "PENDING_APPROVAL" && (
                              <button
                                type="button"
                                onClick={() => onOpenApprovalModal(t.id)}
                                className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-amber-500 px-2.5 py-1.5 text-[11px] font-bold text-slate-950 hover:bg-amber-400"
                              >
                                <Check className="h-3 w-3" />
                                Xem Hình & Duyệt
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={regeneratingImageTaskId === t.id}
                              onClick={() => onRegenerateImage(t.id)}
                              className="rounded-lg border border-slate-700 bg-slate-800 px-2 py-1.5 text-[10px] font-bold text-cyan-300 hover:bg-slate-700 disabled:opacity-50"
                              title="Nhờ AI vẽ hình Creative 9:16 mới cho thẻ này"
                            >
                              {regeneratingImageTaskId === t.id
                                ? "Đang vẽ..."
                                : "🎨 Vẽ AI"}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="border-t border-slate-800 p-3">
                <button
                  type="button"
                  onClick={() => onJumpToAgentKanban(selectedAgent.id)}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-800 py-2 text-xs font-bold text-white hover:bg-slate-700"
                >
                  Mở Kanban của {selectedAgent.name}
                  <ExternalLink className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Inspector Popover when clicking a 3D Department Zone */}
          {!selectedAgent && selectedZoneKey && (
            <div className="absolute right-3 top-3 z-30 w-72 rounded-2xl border border-slate-700 bg-slate-900/95 p-4 text-white shadow-2xl backdrop-blur">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="text-xs font-bold text-white">
                    {ZONE_META[selectedZoneKey]?.title ||
                      "Khu Giải Lao Arcade & Coffee"}
                  </h4>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    {ZONE_META[selectedZoneKey]?.subtitle ||
                      "Nơi các AI Agent nghỉ ngơi khi chưa có task Đang làm"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedZoneKey(null)}
                  className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-3 space-y-1.5">
                {zoneAgents.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => {
                      setSelectedZoneKey(null);
                      setSelectedAgentId(a.id);
                    }}
                    className="flex w-full items-center justify-between rounded-lg border border-slate-800 bg-slate-950/70 px-2.5 py-1.5 text-left text-xs hover:border-indigo-500"
                  >
                    <span className="font-semibold text-slate-200">
                      {a.role}
                    </span>
                    <span className="text-[10px] text-cyan-300">
                      {
                        (
                          AGENT_STATUS_META[a.status] ??
                          AGENT_STATUS_META.IDLE
                        ).shortLabel
                      }
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Kệ Trưng Bày & Tải Ảnh Thật 1-Chạm Ngay Dưới Văn Phòng 3D */}
      <OfficeCreativeGalleryShelf
        project={project}
        onOpenBannerEditorWithImage={onOpenBannerEditorWithImage}
        onApproveTaskQuick={onApproveTaskQuick}
        onAutoGeneratePack={handleShelfAutoGenerate}
        isGenerating={autoGeneratingShelf}
      />
    </div>
  );
}
