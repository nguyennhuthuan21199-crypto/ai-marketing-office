"use client";

import React from "react";
import { CalendarDays, Plus } from "lucide-react";
import {
  CHANNEL_META,
  KANBAN_COLUMNS,
  KanbanTaskDTO,
} from "@/types/office";

interface CalendarTabProps {
  tasks: KanbanTaskDTO[];
  onOpenTask: (task: KanbanTaskDTO) => void;
  onCreateOnDate: (dateStr: string) => void;
}

// Tháng 12/2026 bắt đầu vào Thứ Ba (2026-12-01 là Thứ Ba)
const DAYS_IN_DEC_2026 = Array.from({ length: 31 }, (_, idx) => {
  const day = idx + 1;
  const dateStr = `2026-12-${String(day).padStart(2, "0")}`;
  return { day, dateStr };
});

const WEEKDAYS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

export function CalendarTab({
  tasks,
  onOpenTask,
  onCreateOnDate,
}: CalendarTabProps) {
  const unscheduled = tasks.filter((t) => !t.scheduledAt);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <CalendarDays className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Lịch Nội Dung Đa Kênh — Tháng 12 / 2026
            </h2>
            <p className="text-xs text-slate-500">
              Đồng bộ trực tiếp với trường Ngày đăng dự kiến trên bảng Kanban. Bấm vào từng bài để sửa hoặc bấm + để lên lịch mới.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {Object.entries(CHANNEL_META).map(([ch, meta]) => (
            <span
              key={ch}
              className={`rounded-md border px-2 py-0.5 font-semibold ${meta.badgeClass}`}
            >
              {ch}
            </span>
          ))}
        </div>
      </div>

      {/* Calendar Month Grid */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50 text-center text-xs font-bold text-slate-600">
          {WEEKDAYS.map((wd) => (
            <div key={wd} className="py-2.5">
              {wd}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7">
          {/* 1 ô trống đầu tháng vì 01/12/2026 là Thứ Ba */}
          <div className="hidden min-h-[120px] border-b border-r border-slate-100 bg-slate-50/40 lg:block" />

          {DAYS_IN_DEC_2026.map(({ day, dateStr }) => {
            const dayTasks = tasks.filter((t) => t.scheduledAt === dateStr);
            const isToday = dateStr === "2026-12-16";

            return (
              <div
                key={dateStr}
                className={`group flex min-h-[125px] flex-col border-b border-r border-slate-100 p-2 transition hover:bg-slate-50/70 ${
                  isToday ? "bg-indigo-50/30" : ""
                }`}
              >
                <div className="mb-1.5 flex items-center justify-between">
                  <span
                    className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                      isToday
                        ? "bg-indigo-600 text-white"
                        : "text-slate-700"
                    }`}
                  >
                    {day}
                  </span>
                  <button
                    type="button"
                    onClick={() => onCreateOnDate(dateStr)}
                    title={`Lên lịch bài mới ngày ${day}/12`}
                    className="rounded p-0.5 text-slate-400 opacity-0 transition hover:bg-indigo-50 hover:text-indigo-600 group-hover:opacity-100"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="space-y-1.5">
                  {dayTasks.map((task) => {
                    const chMeta =
                      CHANNEL_META[task.channel] ??
                      CHANNEL_META["TikTok Game Ads"];
                    const colMeta = KANBAN_COLUMNS.find(
                      (c) => c.key === task.column
                    );
                    return (
                      <button
                        key={task.id}
                        type="button"
                        onClick={() => onOpenTask(task)}
                        className="block w-full rounded-lg border border-slate-200 bg-white p-1.5 text-left shadow-sm transition hover:border-indigo-400"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span
                            className={`rounded px-1.5 py-0.2 text-[9px] font-bold ${chMeta.badgeClass}`}
                          >
                            {task.channel}
                          </span>
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{
                              backgroundColor: colMeta?.accent || "#64748b",
                            }}
                            title={colMeta?.label}
                          />
                        </div>
                        <div className="mt-1 line-clamp-2 text-[11px] font-semibold leading-tight text-slate-800">
                          {task.title}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {unscheduled.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
            Thẻ việc chưa ấn định ngày đăng ({unscheduled.length})
          </h3>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {unscheduled.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => onOpenTask(t)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-indigo-300 hover:bg-white"
              >
                [{t.channel}] {t.title}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
