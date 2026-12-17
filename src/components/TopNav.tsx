"use client";

import React from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Coins,
  Gamepad2,
  KeyRound,
  PanelRightClose,
  PanelRightOpen,
  Plus,
  Rocket,
} from "lucide-react";
import { ProjectDTO } from "@/types/office";

interface TopNavProps {
  projects: ProjectDTO[];
  activeProject: ProjectDTO;
  onSelectProject: (projectId: string) => void;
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
  onOpenNewTask,
  onOpenLaunchGameModal,
  onOpenAISettings,
  hasCustomAIKey,
  sidebarOpen,
  onToggleSidebar,
}: TopNavProps) {
  const totalCredits = activeProject.agents.reduce(
    (sum, a) => sum + a.creditsUsed,
    0
  );
  const isAtRisk = activeProject.status === "AT_RISK";

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 lg:px-6">
        {/* Left: Game Marketing Studio Brand & Game Selector */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-cyan-500 text-white shadow-sm">
              <Gamepad2 className="h-5 w-5" />
            </div>
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
                3D Game UA & Marketing Agency
              </div>
              <div className="text-sm font-extrabold text-slate-900">
                Văn Phòng AI Quảng Bá Game
              </div>
            </div>
          </div>

          <div className="hidden h-7 w-px bg-slate-200 sm:block" />

          {/* Game Project Switcher */}
          <div className="flex items-center gap-2">
            <select
              aria-label="Chọn sản phẩm Game"
              value={activeProject.id}
              onChange={(e) => onSelectProject(e.target.value)}
              className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-sm font-bold text-slate-900 shadow-sm transition hover:border-indigo-400 focus:border-indigo-500 focus:outline-none"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  🎮 {p.name}
                </option>
              ))}
            </select>
          </div>

          {/* Game Campaign Status Badge */}
          {isAtRisk ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
              <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
              Bão hòa Creative (Rủi ro)
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              UA Đang chạy
            </span>
          )}
        </div>

        {/* Right: Campaign Progress %, ROAS Health, Credit Counter & Actions */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="min-w-[175px]">
            <div className="mb-1 flex items-center justify-between text-xs">
              <span
                className="max-w-[140px] truncate font-medium text-slate-500"
                title={activeProject.campaignName}
              >
                {activeProject.campaignName}
              </span>
              <span className="font-bold text-indigo-600">
                {activeProject.progress}%
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  isAtRisk ? "bg-amber-500" : "bg-indigo-600"
                }`}
                style={{ width: `${activeProject.progress}%` }}
              />
            </div>
          </div>

          <div className="hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 xl:flex">
            <Activity className="h-3.5 w-3.5 text-indigo-500" />
            Điểm UA:
            <strong
              className={
                activeProject.healthScore >= 75
                  ? "text-emerald-600"
                  : "text-amber-600"
              }
            >
              {activeProject.healthScore}/100
            </strong>
          </div>

          <div className="flex items-center gap-1.5 rounded-lg border border-indigo-100 bg-indigo-50/70 px-2.5 py-1.5 text-xs font-bold text-indigo-700">
            <Coins className="h-3.5 w-3.5 text-indigo-600" />
            <span>{totalCredits.toLocaleString("vi-VN")} cr</span>
          </div>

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
            <span className="hidden sm:inline">
              {hasCustomAIKey ? "AI Key: Đã nối" : "Cài đặt AI"}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenLaunchGameModal}
            className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100"
          >
            <Rocket className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Game Mới</span>
          </button>

          <button
            type="button"
            onClick={onOpenNewTask}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Giao việc
          </button>

          <button
            type="button"
            onClick={onToggleSidebar}
            title={sidebarOpen ? "Thu gọn Đội 14 Agents" : "Mở Đội 14 Agents"}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            {sidebarOpen ? (
              <PanelRightClose className="h-4 w-4 text-slate-600" />
            ) : (
              <PanelRightOpen className="h-4 w-4 text-indigo-600" />
            )}
            <span className="hidden sm:inline">14 Agents</span>
          </button>
        </div>
      </div>
    </header>
  );
}
