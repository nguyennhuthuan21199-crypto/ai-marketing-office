"use client";

import React, { useState } from "react";
import {
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Coins,
  FileSpreadsheet,
  Filter,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import {
  AgentDTO,
  CHANNEL_META,
  GAME_CHANNELS,
  KANBAN_COLUMNS,
  KanbanColumnKey,
  KanbanTaskDTO,
  PRIORITY_META,
} from "@/types/office";

interface KanbanTabProps {
  tasks: KanbanTaskDTO[];
  agents: AgentDTO[];
  selectedAgentFilter: string;
  executingTaskId: string | null;
  onChangeAgentFilter: (agentId: string) => void;
  onOpenCreate: (column: KanbanColumnKey) => void;
  onOpenEdit: (task: KanbanTaskDTO) => void;
  onMoveColumn: (taskId: string, nextColumn: KanbanColumnKey) => Promise<void>;
  onDeleteTask: (taskId: string) => Promise<void>;
  onExecuteAITask: (task: KanbanTaskDTO) => Promise<void>;
  onOpenApprovalModal: (taskId: string) => void;
  onExportExcelCSV: () => void;
}

export function KanbanTab({
  tasks,
  agents,
  selectedAgentFilter,
  executingTaskId,
  onChangeAgentFilter,
  onOpenCreate,
  onOpenEdit,
  onMoveColumn,
  onDeleteTask,
  onExecuteAITask,
  onOpenApprovalModal,
  onExportExcelCSV,
}: KanbanTabProps) {
  const [search, setSearch] = useState("");
  const [channelFilter, setChannelFilter] = useState("ALL");
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<string | null>(null);

  const filteredTasks = tasks.filter((t) => {
    if (channelFilter !== "ALL" && t.channel !== channelFilter) return false;
    if (selectedAgentFilter !== "ALL" && t.assigneeId !== selectedAgentFilter)
      return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const matchTitle = t.title.toLowerCase().includes(q);
      const matchDesc = t.description.toLowerCase().includes(q);
      if (!matchTitle && !matchDesc) return false;
    }
    return true;
  });

  const handleDrop = async (targetColumn: KanbanColumnKey) => {
    setDragOverCol(null);
    if (!draggedTaskId) return;
    const task = tasks.find((t) => t.id === draggedTaskId);
    setDraggedTaskId(null);
    if (!task || task.column === targetColumn) return;
    await onMoveColumn(task.id, targetColumn);
  };

  const hasActiveFilters =
    search.trim() !== "" ||
    channelFilter !== "ALL" ||
    selectedAgentFilter !== "ALL";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative min-w-[210px] flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm Hook 3s, Playable, ASO, Streamer..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-9 pr-3 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1.5">
            <Filter className="h-3.5 w-3.5 text-slate-400" />
            <select
              aria-label="Lọc theo kênh UA"
              value={channelFilter}
              onChange={(e) => setChannelFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
            >
              <option value="ALL">Tất cả kênh Game UA</option>
              {GAME_CHANNELS.map((ch) => (
                <option key={ch} value={ch}>
                  {ch}
                </option>
              ))}
            </select>
          </div>

          <select
            aria-label="Lọc theo AI Agent"
            value={selectedAgentFilter}
            onChange={(e) => onChangeAgentFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="ALL">Tất cả 14 AI Agents</option>
            {agents.map((a) => (
              <option key={a.id} value={a.id}>
                {a.role} ({a.name})
              </option>
            ))}
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setChannelFilter("ALL");
                onChangeAgentFilter("ALL");
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
            >
              <X className="h-3.5 w-3.5" />
              Xóa lọc
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onExportExcelCSV}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100"
            title="Xuất toàn bộ kế hoạch, kịch bản và link ảnh ra file Excel CSV (chuẩn tiếng Việt)"
          >
            <FileSpreadsheet className="h-4 w-4" />
            Xuất Excel (.CSV)
          </button>

          <button
            type="button"
            onClick={() => onOpenCreate("IDEA")}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Thêm thẻ Kanban
          </button>
        </div>
      </div>

      {/* 5-Column Kanban Board */}
      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-5">
        {KANBAN_COLUMNS.map((col, colIdx) => {
          const colTasks = filteredTasks.filter((t) => t.column === col.key);
          const isDropTarget = dragOverCol === col.key;

          return (
            <div
              key={col.key}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverCol(col.key);
              }}
              onDragLeave={() => setDragOverCol(null)}
              onDrop={() => handleDrop(col.key)}
              className={`flex min-h-[540px] flex-col rounded-2xl border bg-slate-100/70 transition ${
                isDropTarget
                  ? "border-indigo-500 bg-indigo-50/50 ring-2 ring-indigo-500/20"
                  : "border-slate-200/90"
              }`}
            >
              <div
                className={`flex items-center justify-between rounded-t-2xl border-b px-3.5 py-3 ${col.headerBg}`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: col.accent }}
                  />
                  <h3 className="text-xs font-bold uppercase tracking-wide text-slate-800">
                    {col.label}
                  </h3>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-slate-700 shadow-sm">
                    {colTasks.length}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenCreate(col.key)}
                  title={`Thêm thẻ vào cột ${col.label}`}
                  className="rounded-md p-1 text-slate-500 transition hover:bg-white hover:text-indigo-600"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 space-y-2.5 p-2.5">
                {colTasks.length === 0 ? (
                  <div className="flex h-28 items-center justify-center rounded-xl border border-dashed border-slate-300/80 p-3 text-center text-xs text-slate-400">
                    Kéo thẻ vào đây hoặc bấm + để tạo mới
                  </div>
                ) : (
                  colTasks.map((task) => {
                    const chMeta =
                      CHANNEL_META[task.channel] ??
                      CHANNEL_META["TikTok Game Ads"];
                    const priMeta =
                      PRIORITY_META[task.priority] ?? PRIORITY_META.MEDIUM;
                    const prevCol =
                      colIdx > 0 ? KANBAN_COLUMNS[colIdx - 1].key : null;
                    const nextCol =
                      colIdx < KANBAN_COLUMNS.length - 1
                        ? KANBAN_COLUMNS[colIdx + 1].key
                        : null;
                    const isRunning = executingTaskId === task.id;

                    return (
                      <div
                        key={task.id}
                        draggable
                        onDragStart={() => setDraggedTaskId(task.id)}
                        onDragEnd={() => {
                          setDraggedTaskId(null);
                          setDragOverCol(null);
                        }}
                        className="group cursor-grab rounded-xl border border-slate-200 bg-white p-3 shadow-sm transition hover:border-indigo-300 hover:shadow-md active:cursor-grabbing"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span
                            className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${chMeta.badgeClass}`}
                          >
                            {task.channel}
                          </span>
                          <span
                            className={`rounded-md border px-2 py-0.5 text-[10px] font-medium ${priMeta.badgeClass}`}
                          >
                            {priMeta.label}
                          </span>
                        </div>

                        {/* Hiển thị Hình Creative Thật ngay trên thẻ Kanban */}
                        {task.imageUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              task.column === "PENDING_APPROVAL"
                                ? onOpenApprovalModal(task.id)
                                : onOpenEdit(task)
                            }
                            className="relative mt-2 block aspect-[16/10] w-full overflow-hidden rounded-lg border border-slate-200 bg-slate-900"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={task.imageUrl}
                              alt={task.title}
                              className="h-full w-full object-cover transition group-hover:scale-105"
                              loading="lazy"
                            />
                            <span className="absolute bottom-1.5 left-1.5 rounded bg-slate-950/85 px-1.5 py-0.5 text-[9px] font-bold text-amber-300 backdrop-blur">
                              {task.imageType === "PLAYABLE_ENDCARD"
                                ? "⚡ Playable Endcard"
                                : task.imageType === "COMPETITOR_REF"
                                ? "🔍 Ảnh Đối Thủ Thật"
                                : task.imageType === "ASO_SCREENSHOT"
                                ? "📱 ASO Store Art"
                                : "🎬 Keyframe 9:16"}
                            </span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => onOpenEdit(task)}
                          className="mt-2 block w-full text-left"
                        >
                          <h4 className="text-xs font-bold leading-snug text-slate-900 group-hover:text-indigo-600">
                            {task.title}
                          </h4>
                          {task.description && (
                            <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-500">
                              {task.description}
                            </p>
                          )}
                        </button>

                        {task.qaScore !== null && (
                          <div className="mt-2 flex items-center gap-1.5 rounded-lg border border-emerald-100 bg-emerald-50/70 px-2 py-1 text-[10px] font-semibold text-emerald-800">
                            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                            <span>QA: {task.qaScore}/100</span>
                            {task.qaNote && (
                              <span className="truncate font-normal text-emerald-700">
                                · {task.qaNote}
                              </span>
                            )}
                          </div>
                        )}

                        <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2 text-[11px] text-slate-500">
                          {task.assignee ? (
                            <div className="flex items-center gap-1.5 truncate">
                              <span
                                className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[9px] font-bold text-white"
                                style={{
                                  backgroundColor: task.assignee.avatarColor,
                                }}
                              >
                                {task.assignee.name[0]}
                              </span>
                              <span className="truncate font-medium text-slate-700">
                                {task.assignee.role}
                              </span>
                            </div>
                          ) : (
                            <span className="italic text-slate-400">
                              Chưa gán Agent
                            </span>
                          )}

                          <div className="flex shrink-0 items-center gap-2">
                            {task.scheduledAt && (
                              <span className="inline-flex items-center gap-0.5 text-[10px] text-slate-500">
                                <Calendar className="h-3 w-3" />
                                {task.scheduledAt.slice(5)}
                              </span>
                            )}
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-indigo-600">
                              <Coins className="h-3 w-3" />
                              {task.creditsCost}
                            </span>
                          </div>
                        </div>

                        <div className="mt-2 flex items-center justify-between gap-1 border-t border-slate-100 pt-2">
                          <div className="flex items-center gap-1">
                            {prevCol && (
                              <button
                                type="button"
                                onClick={() => onMoveColumn(task.id, prevCol)}
                                title="Lùi về cột trước"
                                className="rounded border border-slate-200 p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                              >
                                <ChevronLeft className="h-3.5 w-3.5" />
                              </button>
                            )}

                            {task.column === "IDEA" ||
                            task.column === "IN_PROGRESS" ? (
                              <button
                                type="button"
                                disabled={Boolean(executingTaskId)}
                                onClick={() => onExecuteAITask(task)}
                                className="inline-flex items-center gap-1 rounded-md bg-indigo-600 px-2 py-1 text-[10px] font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                              >
                                <Sparkles className="h-3 w-3" />
                                {isRunning ? "Đang tạo..." : "AI Làm"}
                              </button>
                            ) : task.column === "PENDING_APPROVAL" ? (
                              <button
                                type="button"
                                onClick={() => onOpenApprovalModal(task.id)}
                                className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2 py-1 text-[10px] font-semibold text-white shadow-sm hover:bg-emerald-700"
                              >
                                <Check className="h-3 w-3" />
                                Duyệt bài
                              </button>
                            ) : (
                              nextCol && (
                                <button
                                  type="button"
                                  onClick={() => onMoveColumn(task.id, nextCol)}
                                  className="inline-flex items-center gap-0.5 rounded border border-slate-200 px-1.5 py-1 text-[10px] font-medium text-slate-600 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                                >
                                  Tiếp
                                  <ChevronRight className="h-3 w-3" />
                                </button>
                              )
                            )}
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onOpenEdit(task)}
                              title="Chỉnh sửa chi tiết"
                              className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-indigo-600"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteTask(task.id)}
                              title="Xóa thẻ việc"
                              className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
