"use client";

import React from "react";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Coins,
  Layers,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import {
  CHANNEL_META,
  KANBAN_COLUMNS,
  KanbanColumnKey,
  KanbanTaskDTO,
  ProjectDTO,
  TabKey,
} from "@/types/office";

interface OverviewTabProps {
  project: ProjectDTO;
  onSelectTab: (tab: TabKey) => void;
  onApproveTask: (taskId: string) => Promise<void>;
  onEditTask: (task: KanbanTaskDTO) => void;
  onCreateTaskInCol: (col: KanbanColumnKey) => void;
}

export function OverviewTab({
  project,
  onSelectTab,
  onApproveTask,
  onEditTask,
  onCreateTaskInCol,
}: OverviewTabProps) {
  const pendingTasks = project.tasks.filter(
    (t) => t.column === "PENDING_APPROVAL"
  );
  const inProgressTasks = project.tasks.filter(
    (t) => t.column === "IN_PROGRESS"
  );
  const completedCount = project.tasks.filter(
    (t) => t.column === "SCHEDULED" || t.column === "PUBLISHED"
  ).length;
  const totalReach = project.metrics.reduce((s, m) => s + m.reach, 0);
  const totalCredits = project.agents.reduce((s, a) => s + a.creditsUsed, 0);

  return (
    <div className="space-y-5">
      {/* Risk Alert Banner if AT_RISK */}
      {project.status === "AT_RISK" && project.riskReason && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-amber-950 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-amber-100 p-2 text-amber-700">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold">
                Cảnh báo Rủi ro Chiến dịch — Trung Tâm Tối Ưu AI phát hiện
              </h3>
              <p className="mt-0.5 text-xs text-amber-900">
                {project.riskReason}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onSelectTab("kanban")}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-amber-700"
          >
            Mở Bàn Kiểm Duyệt ({pendingTasks.length})
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Tiến Độ Chiến Dịch</span>
            <Layers className="h-4 w-4 text-indigo-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">
            {project.progress}%
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {completedCount}/{project.tasks.length} hạng mục đã lên lịch & đăng
          </p>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-amber-800">
            <span>Bàn Kiểm Duyệt Trung Tâm</span>
            <ClipboardCheck className="h-4 w-4 text-amber-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-amber-900">
            {pendingTasks.length} hồ sơ
          </div>
          <p className="mt-1 text-xs text-amber-800/80">
            Đang chờ phê duyệt (Human-in-the-loop)
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Tổng Tiếp Cận 7 Ngày</span>
            <TrendingUp className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">
            {totalReach.toLocaleString("vi-VN")}
          </div>
          <button
            type="button"
            onClick={() => onSelectTab("analytics")}
            className="mt-1 text-xs font-semibold text-indigo-600 hover:underline"
          >
            Xem biểu đồ 4 kênh →
          </button>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Tài Nguyên AI Đã Dùng</span>
            <Coins className="h-4 w-4 text-indigo-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">
            {totalCredits.toLocaleString("vi-VN")}{" "}
            <span className="text-sm font-medium text-slate-500">Credits</span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {inProgressTasks.length} tác vụ đang được AI viết nháp
          </p>
        </div>
      </div>

      {/* Main 2-column dashboard */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        {/* Approval Desk Queue */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Bàn Kiểm Duyệt Trung Tâm — Hồ sơ chờ Sếp duyệt ({pendingTasks.length})
              </h3>
              <p className="text-xs text-slate-500">
                QA Agent đã chấm điểm theo Brand Guideline. AI chỉ lên lịch đăng sau khi bạn phê duyệt.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSelectTab("kanban")}
              className="text-xs font-semibold text-indigo-600 hover:underline"
            >
              Mở toàn bộ Kanban →
            </button>
          </div>

          {pendingTasks.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-emerald-200 bg-emerald-50/50 py-10 text-center">
              <CheckCircle2 className="h-8 w-8 text-emerald-600" />
              <div className="mt-2 text-sm font-semibold text-emerald-900">
                Tuyệt vời! Bàn Kiểm Duyệt đã sạch hồ sơ tồn đọng.
              </div>
              <p className="mt-0.5 text-xs text-emerald-700">
                Tất cả bài nháp đều đã được phê duyệt và chuyển sang Trạm Phân Phối.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {pendingTasks.map((task) => {
                const chMeta =
                  CHANNEL_META[task.channel] ??
                  CHANNEL_META["TikTok Game Ads"];
                return (
                  <div
                    key={task.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-amber-200/80 bg-amber-50/30 p-3.5 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${chMeta.badgeClass}`}
                        >
                          {task.channel}
                        </span>
                        {task.qaScore !== null && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                            <ShieldCheck className="h-3 w-3" />
                            QA: {task.qaScore}/100
                          </span>
                        )}
                        {task.assignee && (
                          <span className="text-[11px] font-medium text-slate-600">
                            Phụ trách: <strong>{task.assignee.role}</strong> (
                            {task.assignee.name})
                          </span>
                        )}
                      </div>
                      <h4 className="text-sm font-bold text-slate-900">
                        {task.title}
                      </h4>
                      {task.qaNote && (
                        <p className="text-xs text-slate-600">
                          Nhận xét QA: <em>{task.qaNote}</em>
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onEditTask(task)}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        Xem & Sửa
                      </button>
                      <button
                        type="button"
                        onClick={() => onApproveTask(task.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Phê duyệt
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Kanban Pipeline Breakdown & Brief Summary */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900">
              Phân Bổ Luồng Việc Kanban
            </h3>
            <p className="text-xs text-slate-500">
              Trạng thái thời gian thực của {project.tasks.length} thẻ việc
            </p>

            <div className="mt-4 space-y-2.5">
              {KANBAN_COLUMNS.map((col) => {
                const count = project.tasks.filter(
                  (t) => t.column === col.key
                ).length;
                const pct =
                  project.tasks.length > 0
                    ? Math.round((count / project.tasks.length) * 100)
                    : 0;
                return (
                  <div key={col.key}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-700">
                        {col.label}
                      </span>
                      <span className="font-bold text-slate-900">
                        {count} thẻ ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: col.accent,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => onCreateTaskInCol("IDEA")}
              className="mt-4 w-full rounded-xl border border-indigo-200 bg-indigo-50 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
            >
              + Giao thêm ý tưởng mới
            </button>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                Thông Điệp Chủ Đạo Chiến Dịch
              </h3>
              <button
                type="button"
                onClick={() => onSelectTab("strategy")}
                className="text-xs font-semibold text-indigo-600 hover:underline"
              >
                Chỉnh sửa
              </button>
            </div>
            <p className="mt-2 rounded-xl bg-slate-50 p-3 text-xs font-medium italic text-slate-700">
              &ldquo;{project.keyMessage}&rdquo;
            </p>
            <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
              <span>Ngân sách: {project.budget}</span>
              <span>{project.timeline}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
