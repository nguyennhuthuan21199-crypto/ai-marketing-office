"use client";

import React, { useState } from "react";
import { FileUp, Gamepad2, Rocket, X } from "lucide-react";
import { prepareDocumentForUpload } from "@/lib/client-doc-preprocessor";

interface LaunchGameBriefModalProps {
  open: boolean;
  launching: boolean;
  onClose: () => void;
  onLaunch: (payload: {
    gameName: string;
    genre: string;
    campaignName: string;
    coreGameplay: string;
    targetAudience: string;
    kpiGoal: string;
    budget: string;
  }) => Promise<void>;
}

export function LaunchGameBriefModal({
  open,
  launching,
  onClose,
  onLaunch,
}: LaunchGameBriefModalProps) {
  const [gameName, setGameName] = useState("");
  const [genre, setGenre] = useState("Action RPG / MMORPG 3D");
  const [campaignName, setCampaignName] = useState(
    "Open Beta Launch & UA Creative Scale"
  );
  const [coreGameplay, setCoreGameplay] = useState(
    "Đồ họa 3D mãn nhãn, săn Boss rơi trang bị tự do giao dịch, tặng 100 vé quay SSR tân thủ."
  );
  const [targetAudience, setTargetAudience] = useState(
    "Game thủ Mobile 18 - 36 tuổi tại Việt Nam & SEA"
  );
  const [kpiGoal, setKpiGoal] = useState(
    "CPI < $0.65 · CTR Hook 3s > 4.5% · D7 ROAS > 42%"
  );
  const [budget, setBudget] = useState("$35,000 / tháng");
  const [parsingFile, setParsingFile] = useState(false);
  const [parsedDocNotice, setParsedDocNotice] = useState<string | null>(null);
  const [parsedDocError, setParsedDocError] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gameName.trim()) return;
    await onLaunch({
      gameName: gameName.trim(),
      genre,
      campaignName,
      coreGameplay,
      targetAudience,
      kpiGoal,
      budget,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm">
      <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-indigo-500/30 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-900 px-6 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600">
              <Gamepad2 className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold">
                Giao Brief Sản Phẩm Game Mới Cho Văn Phòng 3D
              </h3>
              <p className="text-[11px] text-slate-300">
                CMO & Planner sẽ lập chiến lược UA và điều động toàn bộ 14 Agents vào vị trí làm việc
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 p-6">
          {/* Tải Tài Liệu GDD / Giới Thiệu Game để AI Tự Điền Brief */}
          <div className="rounded-xl border border-dashed border-indigo-300 bg-indigo-50/50 p-3">
            <label className="flex cursor-pointer items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <FileUp className="h-4 w-4 shrink-0 text-indigo-600" />
                <span className="font-bold text-indigo-950">
                  {parsingFile
                    ? "🧠 AI đang đọc tài liệu để tự điền thông tin Game..."
                    : "Có sẵn tài liệu GDD / Mô tả Game (.PDF, .DOCX, .MD, .TXT)? Tải lên để AI tự điền!"}
                </span>
              </div>
              <span className="shrink-0 rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-indigo-700">
                Chọn file
              </span>
              <input
                type="file"
                accept=".pdf,.docx,.txt,.md,.csv,.json,.png,.jpg,.jpeg,.webp"
                className="hidden"
                disabled={parsingFile}
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (!f) return;
                  setParsingFile(true);
                  setParsedDocNotice(null);
                  setParsedDocError(null);
                  try {
                    const prepared = await prepareDocumentForUpload(f);
                    const fd = new FormData();
                    fd.append("clientFileName", prepared.clientFileName);
                    if (prepared.uploadFile) {
                      fd.append("file", prepared.uploadFile);
                    }
                    if (prepared.clientExtractedText) {
                      fd.append(
                        "clientExtractedText",
                        prepared.clientExtractedText
                      );
                    }
                    const r = await fetch("/api/documents/parse-brief", {
                      method: "POST",
                      body: fd,
                    });
                    const rawBody = await r.text();
                    let d: any = {};
                    try {
                      d = JSON.parse(rawBody);
                    } catch {
                      throw new Error(
                        `Không thể gửi file (HTTP ${r.status}). Vui lòng thử lại.`
                      );
                    }
                    if (!r.ok) {
                      throw new Error(
                        d?.error || `Lỗi đọc tài liệu (HTTP ${r.status})`
                      );
                    }
                    if (d.analysis) {
                      if (d.analysis.detectedGameName)
                        setGameName(d.analysis.detectedGameName);
                      if (d.analysis.detectedGenre)
                        setGenre(d.analysis.detectedGenre);
                      if (d.analysis.coreGameplay)
                        setCoreGameplay(d.analysis.coreGameplay);
                      if (d.analysis.targetAudience)
                        setTargetAudience(d.analysis.targetAudience);
                      if (d.analysis.kpiSuggestion)
                        setKpiGoal(d.analysis.kpiSuggestion);
                      setParsedDocNotice(
                        `✓ Đã đọc ${Number(
                          d.extractedLength || 0
                        ).toLocaleString("vi-VN")} ký tự từ "${
                          f.name
                        }" và tự động điền Brief!`
                      );
                    }
                  } catch (err: any) {
                    setParsedDocError(
                      err?.message || "Không thể đọc file tài liệu này."
                    );
                  } finally {
                    setParsingFile(false);
                  }
                }}
              />
            </label>
            {parsedDocNotice && (
              <p className="mt-1.5 text-[11px] font-semibold text-emerald-700">
                {parsedDocNotice}
              </p>
            )}
            {parsedDocError && (
              <p className="mt-1.5 text-[11px] font-semibold text-rose-600">
                ❌ {parsedDocError}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Tên Tựa Game cần quảng bá *
              </label>
              <input
                type="text"
                required
                value={gameName}
                onChange={(e) => setGameName(e.target.value)}
                placeholder="VD: Thần Long Truyền Kỳ 3D..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Thể loại Game (Genre)
              </label>
              <select
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              >
                <option value="Action RPG / MMORPG 3D">
                  Action RPG / MMORPG 3D
                </option>
                <option value="Hybrid-Casual / Brain Puzzle">
                  Hybrid-Casual / Brain Puzzle
                </option>
                <option value="Strategy 4X / SLG">Strategy 4X / SLG</option>
                <option value="Tactical Shooter / MOBA 5v5">
                  Tactical Shooter / MOBA 5v5
                </option>
                <option value="Idle Card / Gacha Anime">
                  Idle Card / Gacha Anime
                </option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Điểm nhấn Gameplay đắt giá nhất (để làm Hook 3s & Playable)
            </label>
            <textarea
              rows={2}
              value={coreGameplay}
              onChange={(e) => setCoreGameplay(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Tên đợt Chiến dịch Launch / LiveOps
              </label>
              <input
                type="text"
                value={campaignName}
                onChange={(e) => setCampaignName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Ngân sách UA dự kiến
              </label>
              <input
                type="text"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Tệp Game thủ mục tiêu
              </label>
              <input
                type="text"
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Mục tiêu KPI (CPI / CTR / ROAS)
              </label>
              <input
                type="text"
                value={kpiGoal}
                onChange={(e) => setKpiGoal(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Đóng
            </button>
            <button
              type="submit"
              disabled={launching}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
            >
              <Rocket className="h-4 w-4" />
              {launching
                ? "Đang điều phối 14 AI Agents..."
                : "Khởi Chạy Chiến Dịch Quảng Bá Game"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
