"use client";

import React, { useState } from "react";
import { Bot, Coins, ExternalLink, Zap } from "lucide-react";
import { AGENT_STATUS_META, AgentDTO } from "@/types/office";

interface AutopilotSidebarProps {
  agents: AgentDTO[];
  onToggleAutopilot: (agentId: string, nextVal: boolean) => void;
  onJumpToAgentTasks: (agentId: string) => void;
}

export function AutopilotSidebar({
  agents,
  onToggleAutopilot,
  onJumpToAgentTasks,
}: AutopilotSidebarProps) {
  const [filterStatus, setFilterStatus] = useState<string>("ALL");

  const totalCredits = agents.reduce((sum, a) => sum + a.creditsUsed, 0);
  const workingCount = agents.filter((a) => a.status === "WORKING").length;
  const waitingCount = agents.filter(
    (a) => a.status === "WAITING_APPROVAL"
  ).length;
  const finishedCount = agents.filter(
    (a) => a.status === "JUST_FINISHED"
  ).length;
  const idleCount = agents.filter((a) => a.status === "IDLE").length;

  const filteredAgents =
    filterStatus === "ALL"
      ? agents
      : agents.filter((a) => a.status === filterStatus);

  return (
    <aside className="flex h-[calc(100vh-65px)] w-full shrink-0 flex-col border-l border-slate-200 bg-white lg:w-80 xl:w-96">
      {/* Sidebar Header */}
      <div className="border-b border-slate-200 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <Bot className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Đội Autopilot ({agents.length} AI Agents)
              </h2>
              <p className="text-[11px] text-slate-500">
                Đồng bộ 100% từ trạng thái bảng Kanban
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700">
            <Coins className="h-3.5 w-3.5" />
            {totalCredits.toLocaleString("vi-VN")} cr
          </div>
        </div>

        {/* Status Pills Filter */}
        <div className="mt-3 grid grid-cols-5 gap-1 text-center text-[11px]">
          <button
            type="button"
            onClick={() => setFilterStatus("ALL")}
            className={`rounded-md px-1.5 py-1 font-semibold transition ${
              filterStatus === "ALL"
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            Tất cả ({agents.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterStatus("WORKING")}
            title="Đang viết nháp"
            className={`rounded-md px-1.5 py-1 font-semibold transition ${
              filterStatus === "WORKING"
                ? "bg-blue-600 text-white"
                : "bg-blue-50 text-blue-700 hover:bg-blue-100"
            }`}
          >
            Làm ({workingCount})
          </button>
          <button
            type="button"
            onClick={() => setFilterStatus("WAITING_APPROVAL")}
            title="Chờ phê duyệt"
            className={`rounded-md px-1.5 py-1 font-semibold transition ${
              filterStatus === "WAITING_APPROVAL"
                ? "bg-amber-500 text-white"
                : "bg-amber-50 text-amber-700 hover:bg-amber-100"
            }`}
          >
            Duyệt ({waitingCount})
          </button>
          <button
            type="button"
            onClick={() => setFilterStatus("JUST_FINISHED")}
            title="Vừa xong một việc"
            className={`rounded-md px-1.5 py-1 font-semibold transition ${
              filterStatus === "JUST_FINISHED"
                ? "bg-emerald-600 text-white"
                : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
            }`}
          >
            Xong ({finishedCount})
          </button>
          <button
            type="button"
            onClick={() => setFilterStatus("IDLE")}
            title="Đang rảnh"
            className={`rounded-md px-1.5 py-1 font-semibold transition ${
              filterStatus === "IDLE"
                ? "bg-slate-600 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            Rảnh ({idleCount})
          </button>
        </div>
      </div>

      {/* Agents Scrollable List */}
      <div className="flex-1 space-y-2.5 overflow-y-auto p-3">
        {filteredAgents.map((agent) => {
          const st =
            AGENT_STATUS_META[agent.status] ?? AGENT_STATUS_META.IDLE;
          return (
            <div
              key={agent.id}
              className="group rounded-xl border border-slate-200 bg-slate-50/60 p-3 transition hover:border-indigo-300 hover:bg-white hover:shadow-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white shadow-sm"
                    style={{ backgroundColor: agent.avatarColor }}
                  >
                    {agent.name
                      .split(" ")
                      .map((w) => w[0])
                      .join("")
                      .slice(0, 2)}
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-slate-900">
                        {agent.role}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {agent.name} · {agent.zoneName}
                    </div>
                  </div>
                </div>

                {/* Status Badge */}
                <span
                  className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${st.badgeClass}`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${st.dotClass}`} />
                  {st.label}
                </span>
              </div>

              {/* Speech Bubble / Real Task Status */}
              <div className="mt-2 rounded-lg border border-slate-200/80 bg-white px-2.5 py-1.5 text-[11px] text-slate-600">
                {agent.statusDetail}
              </div>

              {/* Bottom Meta: Credits + Autopilot Toggle + View Kanban */}
              <div className="mt-2 flex items-center justify-between text-[11px]">
                <span className="font-semibold text-slate-600">
                  ⚡ {agent.creditsUsed} credits
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onToggleAutopilot(agent.id, !agent.autopilotEnabled)
                    }
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-medium transition ${
                      agent.autopilotEnabled
                        ? "border-indigo-200 bg-indigo-50 text-indigo-700"
                        : "border-slate-200 bg-white text-slate-500 hover:bg-slate-100"
                    }`}
                    title="Bật/tắt chế độ Autopilot cho khâu này"
                  >
                    <Zap className="h-3 w-3" />
                    {agent.autopilotEnabled ? "Autopilot: Bật" : "Thủ công"}
                  </button>

                  <button
                    type="button"
                    onClick={() => onJumpToAgentTasks(agent.id)}
                    className="inline-flex items-center gap-0.5 text-indigo-600 hover:underline"
                    title="Xem thẻ việc của Agent này trên Kanban"
                  >
                    Việc
                    <ExternalLink className="h-3 w-3" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
}
