"use client";

import React, { useState } from "react";
import {
  Check,
  Gamepad2,
  KeyRound,
  PanelRightClose,
  PanelRightOpen,
  Pencil,
  Plus,
  Rocket,
  Trash2,
  X,
} from "lucide-react";
import { ProjectDTO } from "@/types/office";

interface TopNavProps {
  projects: ProjectDTO[];
  activeProject: ProjectDTO;
  onSelectProject: (projectId: string) => void;
  onRenameProject: (projectId: string, newName: string) => Promise<void>;
  onDeleteProject: (projectId: string) => Promise<void>;
  onOpenNewTask: () => void;
  onOpenLaunchGameModal: () => void;
  onOpenAISettings: () => void;
  hasCustomAIKey: boolean;
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
}

export function TopNav({
  projects,
  activeProject,
  onSelectProject,
  onRenameProject,
  onDeleteProject,
  onOpenNewTask,
  onOpenLaunchGameModal,
  onOpenAISettings,
  hasCustomAIKey,
  sidebarOpen,
  onToggleSidebar,
}: TopNavProps) {
  const [renaming, setRenaming] = useState(false);
  const [draftName, setDraftName] = useState(activeProject.name);
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex items-center justify-between gap-2 px-4 py-2 lg:px-5">
        {/* Left: Compact Brand + Game Switcher + Rename/Delete/New Game */}
        <div className="flex min-w-0 items-center gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-cyan-500 text-white shadow-sm">
              <Gamepad2 className="h-4 w-4" />
            </div>
            <span className="hidden text-sm font-extrabold text-slate-900 xl:inline">
              Game Marketing Studio
            </span>
          </div>

          <div className="hidden h-5 w-px bg-slate-200 xl:block" />

          {renaming ? (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (draftName.trim()) {
                  await onRenameProject(activeProject.id, draftName.trim());
                }
                setRenaming(false);
              }}
              className="flex items-center gap-1"
            >
              <input
                type="text"
                autoFocus
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                className="w-48 rounded-lg border border-indigo-400 bg-white px-2.5 py-1 text-xs font-bold text-slate-900 outline-none"
              />
              <button
                type="submit"
                className="rounded-lg bg-emerald-600 p-1.5 text-white hover:bg-emerald-700"
                title="Lưu tên mới"
              >
                <Check className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setRenaming(false)}
                className="rounded-lg bg-slate-100 p-1.5 text-slate-600 hover:bg-slate-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </form>
          ) : (
            <div className="flex items-center gap-1">
              <select
                aria-label="Chọn sản phẩm Game"
                value={activeProject.id}
                onChange={(e) => {
                  setConfirmDelete(false);
                  onSelectProject(e.target.value);
                }}
                className="max-w-[230px] truncate rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-extrabold text-slate-900 transition hover:border-indigo-400 focus:border-indigo-500 focus:outline-none sm:max-w-[280px]"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    🎮 {p.name}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => {
                  setDraftName(activeProject.name);
                  setRenaming(true);
                }}
                title="Đổi tên dự án Game hiện tại"
                className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 hover:text-indigo-600"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>

              {projects.length > 1 &&
                (confirmDelete ? (
                  <div className="flex items-center gap-1 rounded-lg border border-rose-300 bg-rose-50 px-2 py-1 text-[11px] font-bold text-rose-700">
                    <span>Xóa game này?</span>
                    <button
                      type="button"
                      onClick={async () => {
                        setConfirmDelete(false);
                        await onDeleteProject(activeProject.id);
                      }}
                      className="rounded bg-rose-600 px-1.5 py-0.5 text-white hover:bg-rose-700"
                    >
                      Xóa
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="rounded bg-white px-1.5 py-0.5 text-slate-600"
                    >
                      Hủy
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    title="Xóa dự án Game này"
                    className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                ))}

              <button
                type="button"
                onClick={onOpenLaunchGameModal}
                className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100"
              >
                <Rocket className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">+ Game Mới</span>
              </button>
            </div>
          )}
        </div>

        {/* Right: Clean Functional Controls Only (Zero Fake Credits) */}
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenAISettings}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${
              hasCustomAIKey
                ? "border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
            }`}
            title="Cấu hình Gemini 4 / Nano Banana / Groq / OpenAI API Key"
          >
            <KeyRound className="h-3.5 w-3.5" />
            <span className="hidden md:inline">
              {hasCustomAIKey ? "AI Key: Đã nối" : "Cài đặt AI"}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenNewTask}
            className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-600"
          >
            <Plus className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Thêm Việc</span>
          </button>

          <button
            type="button"
            onClick={onToggleSidebar}
            title={sidebarOpen ? "Ẩn danh sách 14 Nhân viên AI" : "Xem 14 Nhân viên AI"}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            {sidebarOpen ? (
              <PanelRightClose className="h-3.5 w-3.5 text-slate-600" />
            ) : (
              <PanelRightOpen className="h-3.5 w-3.5 text-indigo-600" />
            )}
            <span className="hidden md:inline">14 NV</span>
          </button>
        </div>
      </div>
    </header>
  );
}
