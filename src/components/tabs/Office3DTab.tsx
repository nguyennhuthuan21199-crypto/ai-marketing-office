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
  Maximize2,
  Minimize2,
  Play,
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
  isTrueVisualCreativeTask,
  OfficeCreativeGalleryShelf,
  QuickCreativeBar,
} from "../QuickCreativeBar";
import { LivePipelineDirector } from "../office3d/LivePipelineDirector";

const GameOffice3DCanvas = dynamic(
  () => import("../office3d/GameOffice3DCanvas"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[520px] w-full items-center justify-center rounded-2xl bg-slate-900 text-sm font-semibold text-cyan-300">
        Đang khởi tạo không gian Văn phòng Game Marketing 3D...
      </div>
    ),
  }
);

interface Office3DTabProps {
  project: ProjectDTO;
  hasCustomAIKey?: boolean;
  onOpenAISettings?: () => void;
  executingAgentId: string | null;
  executingTaskId: string | null;
  regeneratingImageTaskId: string | null;
  onProjectUpdated: (project: ProjectDTO) => void;
  onExecuteAITask: (task: KanbanTaskDTO) => Promise<void>;
  onRegenerateImage: (taskId: string) => Promise<void>;
  onOpenApprovalModal: (taskId?: string) => void;
  onOpenDocumentUpload: () => void;
  onOpenBannerEditorWithImage: (task: KanbanTaskDTO) => void;
  onOpenAdOpsTab: () => void;
  onApproveTaskQuick: (taskId: string) => Promise<void>;
  onDeleteTaskQuick: (taskId: string) => Promise<void>;
  onShowToast: (msg: string) => void;
  onOpenCreateTaskForAgent: (agentId: string) => void;
  onJumpToAgentKanban: (agentId: string) => void;
}

export function Office3DTab({
  project,
  hasCustomAIKey,
  onOpenAISettings,
  executingAgentId,
  executingTaskId,
  regeneratingImageTaskId,
  onProjectUpdated,
  onExecuteAITask,
  onRegenerateImage,
  onOpenApprovalModal,
  onOpenDocumentUpload,
  onOpenBannerEditorWithImage,
  onOpenAdOpsTab,
  onApproveTaskQuick,
  onDeleteTaskQuick,
  onShowToast,
  onOpenCreateTaskForAgent,
  onJumpToAgentKanban,
}: Office3DTabProps) {
  const [mode, setMode] = useState<"3D" | "2D">("3D");
  const [fullWidth3D, setFullWidth3D] = useState(false);
  const [labelMode, setLabelMode] = useState<"COMPACT" | "FULL" | "HIDDEN">(
    "COMPACT"
  );
  const [cameraFocusZone, setCameraFocusZone] = useState<string | null>(null);
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null);
  const [selectedZoneKey, setSelectedZoneKey] = useState<string | null>(null);
  const [pipelineAgentId, setPipelineAgentId] = useState<string | null>(null);
  const [autoGeneratingShelf, setAutoGeneratingShelf] = useState(false);

  const selectedAgent =
    project.agents.find((a) => a.id === selectedAgentId) || null;
  const pendingVisualCount = project.tasks.filter(
    (t) => t.column === "PENDING_APPROVAL" && isTrueVisualCreativeTask(t)
  ).length;
  const pendingAllCount = project.tasks.filter(
    (t) => t.column === "PENDING_APPROVAL"
  ).length;

  const agentTasks = selectedAgent
    ? project.tasks.filter((t) => t.assigneeId === selectedAgent.id)
    : [];

  const zoneAgents = selectedZoneKey
    ? selectedZoneKey === "LOUNGE"
      ? project.agents.filter((a) => a.status === "IDLE")
      : project.agents.filter((a) => a.zone === selectedZoneKey)
    : [];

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

  return (
    <div className="space-y-3">
      {/* DÂY CHUYỀN SẢN XUẤT TỰ ĐỘNG 5 PHÒNG BAN -> ĐIỀU KHIỂN CAMERA/NHÂN VẬT 3D & XUẤT GÓI .ZIP CHẠY ADS THẬT */}
      <LivePipelineDirector
        project={project}
        hasCustomAIKey={hasCustomAIKey}
        onOpenAISettings={onOpenAISettings}
        onProjectUpdated={onProjectUpdated}
        onFocus3DZone={(z) => {
          setCameraFocusZone(z);
          setSelectedZoneKey(z);
        }}
        onHighlightAgentId={(aId) => setPipelineAgentId(aId)}
        onShowToast={onShowToast}
      />

      {/* Thanh Tạo Nhanh Ảnh Lẻ 1-Chạm */}
      <QuickCreativeBar
        project={project}
        onProjectUpdated={onProjectUpdated}
        onOpenDocumentUpload={onOpenDocumentUpload}
        onOpenAdOpsTab={onOpenAdOpsTab}
        onShowToast={onShowToast}
      />

      {/* BỐ CỤC TRÊN CÙNG 1 MÀN HÌNH (ABOVE-THE-FOLD): Trái = Văn phòng 3D Sống Động | Phải = Kệ Ảnh & Ad Copy Thật */}
      <div
        className={`grid grid-cols-1 gap-3.5 ${
          fullWidth3D || mode === "2D" ? "" : "md:grid-cols-12"
        }`}
      >
        <div
          className={
            fullWidth3D || mode === "2D" ? "w-full" : "md:col-span-7"
          }
        >
          {mode === "2D" ? (
            <div className="space-y-2">
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setMode("3D")}
                  className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white"
                >
                  Quay lại Văn phòng 3D
                </button>
              </div>
              <OfficePreviewTab
                project={project}
                onJumpToAgentKanban={onJumpToAgentKanban}
              />
            </div>
          ) : (
            <div className="relative h-[520px] w-full overflow-hidden rounded-2xl border border-slate-800 bg-slate-950 shadow-lg">
              <GameOffice3DCanvas
                project={project}
                selectedAgentId={selectedAgentId}
                selectedZoneKey={selectedZoneKey}
                cameraFocusZone={cameraFocusZone}
                executingAgentId={pipelineAgentId || executingAgentId}
                labelMode={labelMode}
                onSelectAgent={(a: AgentDTO | null) =>
                  setSelectedAgentId(a ? a.id : null)
                }
                onSelectZone={setSelectedZoneKey}
                onOpenApprovalQueue={() => onOpenApprovalModal()}
              />

              {/* Top Floating Camera Bar Inside 3D Canvas (Tiết kiệm 56px chiều dọc, z-20 dưới TopNav z-40!) */}
              <div className="absolute left-2.5 right-2.5 top-2.5 z-20 flex flex-wrap items-center justify-between gap-1.5">
                <div className="flex flex-wrap items-center gap-1 rounded-xl border border-white/15 bg-slate-950/75 p-1 backdrop-blur">
                  <button
                    type="button"
                    onClick={() => {
                      setCameraFocusZone(null);
                      setSelectedZoneKey(null);
                    }}
                    className={`rounded-lg px-2 py-1 text-[11px] font-bold transition ${
                      cameraFocusZone === null
                        ? "bg-white text-slate-950"
                        : "text-slate-200 hover:bg-white/10"
                    }`}
                  >
                    Toàn cảnh
                  </button>
                  {OFFICE_ZONES_3D.filter((z) =>
                    ["CREATIVE", "APPROVAL", "LOUNGE"].includes(z.key)
                  ).map((z) => (
                    <button
                      key={z.key}
                      type="button"
                      onClick={() => {
                        if (z.key === "APPROVAL") {
                          onOpenApprovalModal();
                          return;
                        }
                        setCameraFocusZone(z.key);
                        setSelectedZoneKey(z.key);
                        setSelectedAgentId(null);
                      }}
                      className={`rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
                        z.key === "APPROVAL" && pendingAllCount > 0
                          ? "bg-amber-400 font-extrabold text-slate-950 hover:bg-amber-300"
                          : cameraFocusZone === z.key
                          ? "bg-indigo-500 text-white"
                          : "text-slate-200 hover:bg-white/10"
                      }`}
                    >
                      {z.key === "CREATIVE"
                        ? "🎬 Studio"
                        : z.key === "APPROVAL"
                        ? `✅ Bàn Duyệt (${
                            pendingVisualCount || pendingAllCount
                          })`
                        : "🕹️ Arcade"}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1 rounded-xl border border-white/15 bg-slate-950/75 p-1 backdrop-blur">
                  <button
                    type="button"
                    onClick={() =>
                      setLabelMode((prev) =>
                        prev === "COMPACT"
                          ? "HIDDEN"
                          : prev === "HIDDEN"
                          ? "FULL"
                          : "COMPACT"
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-slate-200 hover:bg-white/10"
                  >
                    {labelMode === "HIDDEN" ? (
                      <>
                        <Eye className="h-3 w-3" /> Hiện tên
                      </>
                    ) : (
                      <>
                        <EyeOff className="h-3 w-3" />{" "}
                        {labelMode === "COMPACT" ? "Nhãn gọn" : "Ẩn tên"}
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setMode("2D")}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-slate-200 hover:bg-white/10"
                    title="Chuyển sang Sơ đồ 2D"
                  >
                    <Layers className="h-3 w-3" /> 2D
                  </button>

                  <button
                    type="button"
                    onClick={() => setFullWidth3D((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-cyan-300 hover:bg-white/10"
                    title="Mở rộng / Thu gọn khung 3D"
                  >
                    {fullWidth3D ? (
                      <Minimize2 className="h-3 w-3" />
                    ) : (
                      <Maximize2 className="h-3 w-3" />
                    )}
                  </button>
                </div>
              </div>

              {/* Bottom Legend z-20 (không bao giờ đè lên TopNav z-40 khi cuộn!) */}
              <div className="pointer-events-none absolute bottom-2.5 left-2.5 z-20 flex flex-wrap items-center gap-2 rounded-xl border border-slate-700/80 bg-slate-900/85 px-2.5 py-1.5 text-[10px] text-slate-200 backdrop-blur">
                <span className="font-bold text-white">
                  Xoay: Chuột trái · Zoom: Con lăn
                </span>
                {pendingAllCount > 0 && (
                  <button
                    type="button"
                    onClick={() => onOpenApprovalModal()}
                    className="pointer-events-auto inline-flex items-center gap-1 rounded-md bg-amber-400 px-2 py-0.5 text-[10px] font-extrabold text-slate-950 hover:bg-amber-300"
                  >
                    <ClipboardCheck className="h-3 w-3" />
                    Mở Bàn Duyệt ({pendingVisualCount || pendingAllCount})
                  </button>
                )}
              </div>

              {/* Inspector Popover when clicking a 3D Character */}
              {selectedAgent && (
                <div className="absolute bottom-2.5 right-2.5 top-12 z-20 flex w-72 flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900/95 text-white shadow-2xl backdrop-blur">
                  <div className="flex items-start justify-between border-b border-slate-800 p-3">
                    <div className="flex items-center gap-2">
                      <span
                        className="flex h-8 w-8 items-center justify-center rounded-xl text-xs font-bold text-white"
                        style={{ backgroundColor: selectedAgent.avatarColor }}
                      >
                        {selectedAgent.name[0]}
                      </span>
                      <div>
                        <h4 className="text-xs font-bold text-white">
                          {selectedAgent.role}
                        </h4>
                        <p className="text-[10px] text-slate-400">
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

                  <div className="flex-1 space-y-2.5 overflow-y-auto p-3 text-xs">
                    <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-2 text-[11px] text-slate-300">
                      {selectedAgent.statusDetail}
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase text-slate-400">
                        Nhiệm vụ ({agentTasks.length})
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onOpenCreateTaskForAgent(selectedAgent.id)
                        }
                        className="text-[11px] font-bold text-cyan-400 hover:underline"
                      >
                        + Giao việc
                      </button>
                    </div>

                    {agentTasks.map((t) => {
                      const colMeta = KANBAN_COLUMNS.find(
                        (c) => c.key === t.column
                      );
                      const isRunningThis = executingTaskId === t.id;
                      return (
                        <div
                          key={t.id}
                          className="rounded-xl border border-slate-800 bg-slate-950/80 p-2.5"
                        >
                          <div className="flex items-center justify-between text-[10px]">
                            <span className="font-bold text-cyan-300">
                              {t.channel}
                            </span>
                            <span className="rounded bg-slate-800 px-1.5 py-0.5 text-slate-300">
                              {colMeta?.label}
                            </span>
                          </div>
                          <div className="mt-1 text-[11px] font-bold text-white">
                            {t.title}
                          </div>
                          <div className="mt-2 flex items-center gap-1.5">
                            {(t.column === "IDEA" ||
                              t.column === "IN_PROGRESS") && (
                              <button
                                type="button"
                                disabled={Boolean(executingAgentId)}
                                onClick={() => onExecuteAITask(t)}
                                className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-indigo-600 px-2 py-1 text-[10px] font-bold text-white hover:bg-indigo-500 disabled:opacity-50"
                              >
                                <Play className="h-3 w-3" />
                                {isRunningThis ? "Đang làm..." : "AI Làm"}
                              </button>
                            )}
                            {t.column === "PENDING_APPROVAL" && (
                              <button
                                type="button"
                                onClick={() => onOpenApprovalModal(t.id)}
                                className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-amber-500 px-2 py-1 text-[10px] font-bold text-slate-950 hover:bg-amber-400"
                              >
                                <Check className="h-3 w-3" />
                                Duyệt
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={regeneratingImageTaskId === t.id}
                              onClick={() => onRegenerateImage(t.id)}
                              className="rounded-lg border border-slate-700 bg-slate-800 px-2 py-1 text-[10px] font-bold text-cyan-300 hover:bg-slate-700 disabled:opacity-50"
                            >
                              {regeneratingImageTaskId === t.id
                                ? "..."
                                : "🎨 Vẽ"}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="border-t border-slate-800 p-2.5">
                    <button
                      type="button"
                      onClick={() => onJumpToAgentKanban(selectedAgent.id)}
                      className="inline-flex w-full items-center justify-center gap-1 rounded-lg bg-slate-800 py-1.5 text-[11px] font-bold text-white hover:bg-slate-700"
                    >
                      Mở Bảng Kanban <ExternalLink className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              )}

              {/* Zone Popover */}
              {!selectedAgent && selectedZoneKey && (
                <div className="absolute right-2.5 top-12 z-20 w-64 rounded-2xl border border-slate-700 bg-slate-900/95 p-3 text-white shadow-2xl backdrop-blur">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="text-xs font-bold text-white">
                      {ZONE_META[selectedZoneKey]?.title ||
                        "Khu Giải Lao Arcade"}
                    </h4>
                    <button
                      type="button"
                      onClick={() => setSelectedZoneKey(null)}
                      className="rounded p-0.5 text-slate-400 hover:text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="mt-2 space-y-1">
                    {zoneAgents.map((a) => (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => {
                          setSelectedZoneKey(null);
                          setSelectedAgentId(a.id);
                        }}
                        className="flex w-full items-center justify-between rounded-lg border border-slate-800 bg-slate-950/70 px-2 py-1 text-left text-[11px] hover:border-indigo-500"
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
        </div>

        {/* CỘT PHẢI (5 cols — HIỂN THỊ NGAY TRÊN MÀN HÌNH KHÔNG CẦN CUỘN!): KỆ ẢNH & AD COPY THẬT */}
        <div
          className={
            fullWidth3D || mode === "2D" ? "w-full" : "md:col-span-5"
          }
        >
          <OfficeCreativeGalleryShelf
            project={project}
            compactSidePanel={!fullWidth3D && mode === "3D"}
            onOpenBannerEditorWithImage={onOpenBannerEditorWithImage}
            onApproveTaskQuick={onApproveTaskQuick}
            onDeleteTaskQuick={onDeleteTaskQuick}
            onAutoGeneratePack={handleShelfAutoGenerate}
            isGenerating={autoGeneratingShelf}
            onShowToast={onShowToast}
          />
        </div>
      </div>
    </div>
  );
}
