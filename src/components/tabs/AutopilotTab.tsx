"use client";

import React from "react";
import { Bot, Coins, ExternalLink, ShieldCheck, Zap } from "lucide-react";
import {
  AGENT_STATUS_META,
  AgentDTO,
  KanbanTaskDTO,
  ZONE_META,
} from "@/types/office";

interface AutopilotTabProps {
  agents: AgentDTO[];
  tasks: KanbanTaskDTO[];
  onToggleAutopilot: (agentId: string, nextVal: boolean) => void;
  onJumpToAgentTasks: (agentId: string) => void;
}

const ZONES = [
  "STRATEGY",
  "CREATIVE",
  "APPROVAL",
  "PUBLISHING",
  "OPTIMIZATION",
  "ANALYTICS",
];

export function AutopilotTab({
  agents,
  tasks,
  onToggleAutopilot,
  onJumpToAgentTasks,
}: AutopilotTabProps) {
  const totalCredits = agents.reduce((s, a) => s + a.creditsUsed, 0);
  const autopilotCount = agents.filter((a) => a.autopilotEnabled).length;

  return (
    <div className="space-y-5">
      {/* Header Summary */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white">
            <Bot className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Đội Ngũ 14 AI Agents & Cơ Chế Human-in-the-loop
            </h2>
            <p className="text-xs text-slate-500">
              Quản lý phân quyền Autopilot cho từng vị trí và theo dõi minh bạch lượng Credit/Token tiêu thụ tại 6 khu vực.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 font-semibold text-emerald-800">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            Autopilot đang bật: {autopilotCount}/{agents.length} Agents
          </div>
          <div className="flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 font-bold text-indigo-800">
            <Coins className="h-4 w-4 text-indigo-600" />
            Tổng tiêu thụ: {totalCredits.toLocaleString("vi-VN")} Credits
          </div>
        </div>
      </div>

      {/* 6 Zones Breakdown */}
      <div className="space-y-4">
        {ZONES.map((zoneKey) => {
          const meta = ZONE_META[zoneKey];
          const zoneAgents = agents.filter((a) => a.zone === zoneKey);

          return (
            <div
              key={zoneKey}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    {meta.title}
                  </h3>
                  <p className="text-xs text-slate-500">{meta.subtitle}</p>
                </div>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                  {zoneAgents.length} AI Agents
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
                {zoneAgents.map((agent) => {
                  const st =
                    AGENT_STATUS_META[agent.status] ?? AGENT_STATUS_META.IDLE;
                  const agentTaskCount = tasks.filter(
                    (t) => t.assigneeId === agent.id
                  ).length;

                  return (
                    <div
                      key={agent.id}
                      className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 transition hover:border-indigo-300 hover:bg-white"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <span
                              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white shadow-sm"
                              style={{ backgroundColor: agent.avatarColor }}
                            >
                              {agent.name
                                .split(" ")
                                .map((w) => w[0])
                                .join("")
                                .slice(0, 2)}
                            </span>
                            <div>
                              <div className="text-xs font-bold text-slate-900">
                                {agent.role}
                              </div>
                              <div className="text-[11px] text-slate-500">
                                {agent.name}
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="mt-2.5">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${st.badgeClass}`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${st.dotClass}`}
                            />
                            {st.label}
                          </span>
                        </div>

                        <p className="mt-2 rounded-lg border border-slate-200/80 bg-white p-2 text-[11px] text-slate-600">
                          {agent.statusDetail}
                        </p>
                      </div>

                      <div className="mt-3 flex items-center justify-between border-t border-slate-200/70 pt-2.5 text-[11px]">
                        <div className="text-slate-600">
                          <strong>{agent.creditsUsed}</strong> cr ·{" "}
                          <strong>{agentTaskCount}</strong> thẻ
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              onToggleAutopilot(
                                agent.id,
                                !agent.autopilotEnabled
                              )
                            }
                            className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 font-semibold transition ${
                              agent.autopilotEnabled
                                ? "border-indigo-200 bg-indigo-600 text-white"
                                : "border-slate-300 bg-white text-slate-600 hover:bg-slate-100"
                            }`}
                          >
                            <Zap className="h-3 w-3" />
                            {agent.autopilotEnabled ? "Autopilot" : "Duyệt tay"}
                          </button>

                          <button
                            type="button"
                            onClick={() => onJumpToAgentTasks(agent.id)}
                            title="Lọc thẻ Kanban của Agent"
                            className="rounded-md border border-slate-200 bg-white p-1 text-indigo-600 hover:bg-indigo-50"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
