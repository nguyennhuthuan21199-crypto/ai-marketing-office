"use client";

import React, { useState } from "react";
import {
  Download,
  Hand,
  Image as ImageIcon,
  RefreshCw,
  Smartphone,
  Sparkles,
  Star,
} from "lucide-react";

interface CreativeMockupPreviewProps {
  imageUrl: string;
  imageType?: string | null;
  imagePrompt?: string | null;
  gameName?: string;
  taskTitle?: string;
  compact?: boolean;
  regenerating?: boolean;
  onRegenerate?: () => void;
}

export function CreativeMockupPreview({
  imageUrl,
  imageType = "HOOK_KEYFRAME",
  imagePrompt,
  gameName = "Game UA",
  taskTitle = "",
  compact = false,
  regenerating = false,
  onRegenerate,
}: CreativeMockupPreviewProps) {
  const [showOverlay, setShowOverlay] = useState(true);
  const [playableTriggered, setPlayableTriggered] = useState(false);

  const isPlayable = imageType === "PLAYABLE_ENDCARD";
  const isAso = imageType === "ASO_SCREENSHOT";
  const isCompetitor = imageType === "COMPETITOR_REF";

  return (
    <div className="space-y-2">
      {/* Toolbar chuyển đổi Xem Mockup Quảng Cáo <-> Ảnh Gốc + Vẽ lại AI */}
      {!compact && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-[11px] font-bold">
            <button
              type="button"
              onClick={() => setShowOverlay(true)}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 transition ${
                showOverlay
                  ? "bg-white text-indigo-700 shadow-sm"
                  : "text-slate-600"
              }`}
            >
              <Smartphone className="h-3 w-3" />
              Mockup Ads 9:16
            </button>
            <button
              type="button"
              onClick={() => setShowOverlay(false)}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 transition ${
                !showOverlay
                  ? "bg-white text-indigo-700 shadow-sm"
                  : "text-slate-600"
              }`}
            >
              <ImageIcon className="h-3 w-3" />
              Ảnh gốc
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            {onRegenerate && (
              <button
                type="button"
                disabled={regenerating}
                onClick={onRegenerate}
                className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-700 transition hover:bg-indigo-100 disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3 w-3 ${regenerating ? "animate-spin" : ""}`}
                />
                {regenerating ? "Đang vẽ AI..." : "Vẽ biến thể mới"}
              </button>
            )}
            <a
              href={imageUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
              title="Mở ảnh gốc kích thước đầy đủ"
            >
              <Download className="h-3 w-3" />
            </a>
          </div>
        </div>
      )}

      {/* Khung Hình Creative Thật */}
      <div
        className={`relative mx-auto overflow-hidden rounded-2xl border-2 border-slate-800 bg-slate-950 shadow-lg ${
          compact ? "aspect-[16/10] w-full" : "aspect-[9/15] max-w-[270px]"
        }`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageUrl}
          alt={taskTitle || gameName}
          className="h-full w-full object-cover"
          loading="lazy"
        />

        {/* Lớp phủ UI Quảng cáo Game / Playable Endcard trực quan */}
        {showOverlay && !isCompetitor && (
          <div className="pointer-events-none absolute inset-0 flex flex-col justify-between bg-gradient-to-b from-slate-950/65 via-transparent to-slate-950/85 p-2.5 text-white">
            {/* Top HUD */}
            <div>
              {isPlayable ? (
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[9px] font-extrabold uppercase tracking-wider text-amber-300">
                    <span>⚡ PLAYABLE ENDCARD</span>
                    <span>CHẠM ĐỂ THỬ!</span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full border border-rose-400/70 bg-slate-900">
                    <div
                      className={`h-full transition-all duration-300 ${
                        playableTriggered
                          ? "w-full bg-emerald-400"
                          : "w-[18%] animate-pulse bg-rose-500"
                      }`}
                    />
                  </div>
                </div>
              ) : isAso ? (
                <div className="inline-flex items-center gap-1 rounded-full bg-emerald-500/90 px-2 py-0.5 text-[9px] font-extrabold text-slate-950">
                  <Star className="h-2.5 w-2.5 fill-current" />
                  4.9 ★ · APP STORE FEATURED
                </div>
              ) : (
                <div className="rounded-lg bg-rose-600/95 px-2 py-1 text-center text-[10px] font-extrabold uppercase tracking-wide text-white shadow">
                  🔥 98% Người Chơi Thất Bại Ở Màn Này!
                </div>
              )}
            </div>

            {/* Center Playable Combo Feedback */}
            {isPlayable && playableTriggered && (
              <div className="mx-auto rounded-xl border border-amber-300 bg-amber-500/95 px-3 py-1.5 text-center text-xs font-black text-slate-950 shadow-xl">
                💥 COMBO CHÍ MẠNG +999K!
              </div>
            )}

            {/* Bottom Interactive Playable Choices + Store CTA */}
            <div className="space-y-1.5">
              {isPlayable && !compact && (
                <div className="pointer-events-auto grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPlayableTriggered((v) => !v);
                    }}
                    className="flex items-center justify-center gap-1 rounded-lg border border-cyan-300 bg-cyan-500/90 py-1.5 text-[10px] font-extrabold text-slate-950 shadow hover:bg-cyan-400"
                  >
                    <Sparkles className="h-3 w-3" />
                    Tuyệt Kỹ 1
                    <Hand className="h-3 w-3 animate-bounce" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPlayableTriggered((v) => !v);
                    }}
                    className="rounded-lg border border-amber-300 bg-amber-400/90 py-1.5 text-[10px] font-extrabold text-slate-950 shadow hover:bg-amber-300"
                  >
                    🔥 Mở Rương SSR
                  </button>
                </div>
              )}

              <div className="flex items-center justify-between rounded-xl bg-emerald-500 px-2.5 py-1.5 text-[10px] font-black text-slate-950 shadow">
                <span className="truncate">{gameName}</span>
                <span className="shrink-0 rounded bg-slate-950 px-1.5 py-0.5 text-[9px] text-emerald-300">
                  TẢI NGAY
                </span>
              </div>
            </div>
          </div>
        )}

        {isCompetitor && (
          <div className="absolute left-2 top-2 rounded-md bg-slate-900/90 px-2 py-0.5 text-[9px] font-bold text-cyan-300">
            🔍 Ảnh Đối Thủ Thật
          </div>
        )}
      </div>

      {!compact && imagePrompt && (
        <p className="line-clamp-2 text-[10px] italic text-slate-500">
          Prompt/Nguồn: {imagePrompt}
        </p>
      )}
    </div>
  );
}
