"use client";

import React from "react";
import { Box, Coffee, Cuboid, ExternalLink, ShieldAlert } from "lucide-react";
import {
  AGENT_STATUS_META,
  AgentDTO,
  ProjectDTO,
  ZONE_META,
} from "@/types/office";

interface OfficePreviewTabProps {
  project: ProjectDTO;
  onJumpToAgentKanban: (agentId: string) => void;
}

const ZONE_ORDER = [
  "STRATEGY",
  "CREATIVE",
  "APPROVAL",
  "PUBLISHING",
  "OPTIMIZATION",
  "ANALYTICS",
];

export function OfficePreviewTab({
  project,
  onJumpToAgentKanban,
}: OfficePreviewTabProps) {
  const pendingCount = project.tasks.filter(
    (t) => t.column === "PENDING_APPROVAL"
  ).length;
  const approvedCount = project.tasks.filter(
    (t) => t.column === "SCHEDULED" || t.column === "PUBLISHED"
  ).length;

  // Vị trí nhân vật phản ánh 100% trạng thái thật theo Blueprint Phần 1 & Giai đoạn 2:
  // - WORKING / JUST_FINISHED -> Ngồi tại bàn chuyên môn của bộ phận mình
  // - WAITING_APPROVAL -> Di chuyển sang đứng cạnh Bàn Kiểm Duyệt Trung Tâm
  // - IDLE -> Di chuyển ra khu Sofa / Pantry uống cà phê
  const getAgentsCurrentlyInZone = (zoneKey: string): AgentDTO[] => {
    if (zoneKey === "APPROVAL") {
      return project.agents.filter(
        (a) =>
          a.status === "WAITING_APPROVAL" ||
          (a.zone === "APPROVAL" && a.status !== "IDLE")
      );
    }
    return project.agents.filter(
      (a) =>
        a.zone === zoneKey &&
        (a.status === "WORKING" || a.status === "JUST_FINISHED")
    );
  };

  const pantryIdleAgents = project.agents.filter((a) => a.status === "IDLE");

  return (
    <div className="space-y-5">
      {/* Phase 2 Readiness Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50 via-white to-cyan-50 p-4 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
            <Cuboid className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900">
                Sơ Đồ Mặt Bằng Văn Phòng 6 Khu Vực (Chế độ 2D Data-Driven)
              </h2>
              <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[10px] font-bold text-indigo-700">
                Sẵn sàng nâng cấp Isometric 3D ở Giai đoạn 2
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-600">
              Vị trí của 14 AI Agents dưới đây phản ánh <strong>100% dữ liệu thật từ bảng Kanban</strong>: Agent có việc <em>Đang làm</em> ngồi tại bàn bộ phận; việc sang <em>Chờ duyệt</em> tự động đi tới Bàn Kiểm Duyệt; khi <em>Đang rảnh</em> ra khu Sofa/Pantry nghỉ ngơi.
            </p>
          </div>
        </div>
      </div>

      {/* 6 Zones Isometric-style Floor Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {ZONE_ORDER.map((zoneKey) => {
          const meta = ZONE_META[zoneKey];
          const presentAgents = getAgentsCurrentlyInZone(zoneKey);

          return (
            <div
              key={zoneKey}
              className={`flex flex-col justify-between rounded-2xl border-2 p-4 shadow-sm transition ${meta.borderClass} ${meta.bgClass}`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      {meta.title}
                    </h3>
                    <p className="mt-0.5 text-[11px] text-slate-600">
                      {meta.subtitle}
                    </p>
                  </div>
                  <Box className="h-4 w-4 shrink-0 text-slate-400" />
                </div>

                {/* Live Counter Screen on Approval Desk */}
                {zoneKey === "APPROVAL" && (
                  <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl border border-amber-300 bg-slate-900 p-3 text-white shadow-inner">
                    <div>
                      <div className="text-[10px] uppercase tracking-wider text-amber-300">
                        Chờ Phê Duyệt
                      </div>
                      <div className="text-xl font-extrabold text-amber-400">
                        {pendingCount} bài
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] uppercase tracking-wider text-emerald-300">
                        Đã Duyệt & Đăng
                      </div>
                      <div className="text-xl font-extrabold text-emerald-400">
                        {approvedCount} bài
                      </div>
                    </div>
                  </div>
                )}

                {/* Hologram Status on Optimization Core */}
                {zoneKey === "OPTIMIZATION" && (
                  <div className="mt-3 flex items-center gap-2 rounded-xl border border-cyan-300 bg-cyan-950/90 px-3 py-2 text-xs text-cyan-100">
                    <ShieldAlert className="h-4 w-4 shrink-0 text-cyan-400" />
                    <span>
                      Hologram AI:{" "}
                      {project.status === "AT_RISK"
                        ? "Đang phát cảnh báo rủi ro tương tác!"
                        : "Toàn bộ chỉ số chiến dịch ổn định."}
                    </span>
                  </div>
                )}

                {/* Present Agents in this Zone */}
                <div className="mt-3 space-y-2">
                  {presentAgents.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-300/80 bg-white/60 px-3 py-4 text-center text-xs text-slate-400">
                      Hiện không có Agent nào đang ngồi tại trạm này
                    </div>
                  ) : (
                    presentAgents.map((agent) => {
                      const st =
                        AGENT_STATUS_META[agent.status] ??
                        AGENT_STATUS_META.IDLE;
                      return (
                        <button
                          key={agent.id}
                          type="button"
                          onClick={() => onJumpToAgentKanban(agent.id)}
                          className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-2.5 text-left shadow-sm transition hover:border-indigo-400"
                        >
                          <div className="flex items-center gap-2.5 overflow-hidden">
                            <span
                              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-white"
                              style={{ backgroundColor: agent.avatarColor }}
                            >
                              {agent.name[0]}
                            </span>
                            <div className="truncate">
                              <div className="truncate text-xs font-bold text-slate-900">
                                {agent.role}{" "}
                                <span className="font-normal text-slate-500">
                                  ({agent.name})
                                </span>
                              </div>
                              <div className="truncate text-[11px] text-slate-500">
                                {agent.statusDetail}
                              </div>
                            </div>
                          </div>
                          <span
                            className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${st.badgeClass}`}
                          >
                            {st.label}
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              <div className="mt-3 border-t border-slate-200/60 pt-2 text-right text-[11px] text-slate-500">
                Đang có mặt: <strong>{presentAgents.length}</strong> Agent
              </div>
            </div>
          );
        })}
      </div>

      {/* Sofa & Pantry Lounge for IDLE Agents */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <Coffee className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Khu Vực Sofa & Quầy Pantry Nghỉ Ngơi ({pantryIdleAgents.length} Agents đang rảnh)
              </h3>
              <p className="text-xs text-slate-500">
                Khi bạn chuyển thẻ việc của các Agent này sang cột &ldquo;Đang làm&rdquo; trên Kanban, họ sẽ lập tức quay về bàn làm việc!
              </p>
            </div>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-2.5">
          {pantryIdleAgents.length === 0 ? (
            <span className="text-xs text-slate-500">
              Toàn bộ 14 AI Agents đang bận làm việc tại các trạm!
            </span>
          ) : (
            pantryIdleAgents.map((agent) => (
              <button
                key={agent.id}
                type="button"
                onClick={() => onJumpToAgentKanban(agent.id)}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs transition hover:border-indigo-300 hover:bg-white"
              >
                <span
                  className="flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold text-white"
                  style={{ backgroundColor: agent.avatarColor }}
                >
                  {agent.name[0]}
                </span>
                <div className="text-left">
                  <div className="font-semibold text-slate-800">
                    {agent.role}
                  </div>
                  <div className="text-[10px] text-slate-500">
                    {agent.name} · Đang rảnh
                  </div>
                </div>
                <ExternalLink className="h-3 w-3 text-slate-400" />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
