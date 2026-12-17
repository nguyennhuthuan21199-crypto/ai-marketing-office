"use client";

import React, { useState } from "react";
import {
  Check,
  Download,
  FileUp,
  ImagePlus,
  Palette,
  Rocket,
  Send,
  Sparkles,
  Wand2,
} from "lucide-react";
import { AspectRatioKey, KanbanTaskDTO, ProjectDTO } from "@/types/office";

interface QuickCreativeBarProps {
  project: ProjectDTO;
  onProjectUpdated: (project: ProjectDTO) => void;
  onOpenDocumentUpload: () => void;
  onOpenBannerEditorWithImage: (task: KanbanTaskDTO) => void;
  onOpenAdOpsTab: () => void;
  onApproveTaskQuick: (taskId: string) => Promise<void>;
  onShowToast: (msg: string) => void;
}

const STYLE_OPTIONS = [
  { key: "REAL_PHOTO", label: "📸 Ảnh Chụp Thật (Người thật)" },
  { key: "CINEMATIC_3D", label: "⚔️ 3D Điện Ảnh Game" },
  { key: "ANIME_2D", label: "🌸 Anime 2D" },
  { key: "CASUAL_3D", label: "🧩 Casual 3D Tươi Sáng" },
];

export async function downloadCleanRealImage(
  imageUrl: string,
  titleHint: string
) {
  const safeSlug =
    titleHint
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 36) || "game-creative";

  try {
    const res = await fetch(imageUrl);
    const blob = await res.blob();
    const ext = blob.type.includes("png")
      ? "png"
      : blob.type.includes("webp")
      ? "webp"
      : "jpg";
    const objUrl = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = objUrl;
    a.download = `${safeSlug}-${Date.now()}.${ext}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(objUrl);
  } catch {
    const a = document.createElement("a");
    a.href = imageUrl;
    a.download = `${safeSlug}-${Date.now()}.jpg`;
    a.target = "_blank";
    a.click();
  }
}

export function QuickCreativeBar({
  project,
  onProjectUpdated,
  onOpenDocumentUpload,
  onOpenBannerEditorWithImage,
  onOpenAdOpsTab,
  onApproveTaskQuick,
  onShowToast,
}: QuickCreativeBarProps) {
  const [prompt, setPrompt] = useState("");
  const [styleKey, setStyleKey] = useState("REAL_PHOTO");
  const [aspectRatio, setAspectRatio] = useState<AspectRatioKey>("9:16");
  const [generatingSingle, setGeneratingSingle] = useState(false);
  const [generatingPack, setGeneratingPack] = useState(false);
  const [statusBanner, setStatusBanner] = useState<{
    type: "info" | "success" | "error";
    text: string;
  } | null>(null);
  const [approvingId, setApprovingId] = useState<string | null>(null);

  const visualTasks = project.tasks.filter((t) => Boolean(t.imageUrl));

  const quickChips = [
    `Ảnh chụp thật bạn nữ ngồi quán cafe cầm điện thoại chơi ${project.name} phấn khích`,
    `Góc chụp tay thật cầm điện thoại (POV Handcam) đang chiến Boss rực lửa trong ${project.name}`,
    `Cảnh điện ảnh 3D nhân vật chính tung chiêu cuối đối đầu Rồng Boss khổng lồ`,
    `Mở rương kho báu hoàng kim nổ ánh sáng vàng và vật phẩm thần thoại SSR`,
  ];

  const handleCreateSingleImage = async (overrideText?: string) => {
    const finalPrompt = (overrideText ?? prompt).trim();
    if (!finalPrompt) {
      setStatusBanner({
        type: "error",
        text: "Bạn hãy gõ mô tả ảnh muốn tạo vào ô bên dưới (hoặc bấm nút 'Tự Động Vẽ Bộ 3 Ảnh') nhé!",
      });
      return;
    }

    setGeneratingSingle(true);
    setStatusBanner({
      type: "info",
      text: `🎨 AI đang vẽ ảnh thật cho yêu cầu: "${finalPrompt}" (khoảng 4–8 giây)...`,
    });

    try {
      const res = await fetch("/api/ai/auto-creatives", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: project.id,
          mode: "SINGLE_PROMPT",
          prompt: finalPrompt,
          styleKey,
          aspectRatio,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Không thể vẽ ảnh lúc này.");
      }
      if (data.project) {
        onProjectUpdated(data.project);
      }
      if (!overrideText) setPrompt("");
      setStatusBanner({
        type: "success",
        text: "✅ Đã vẽ xong ảnh thật mới! Bạn có thể bấm 'Tải Ảnh Thật' ngay ở kệ ảnh bên dưới Văn phòng 3D.",
      });
      onShowToast("✅ Đã vẽ xong ảnh thật mới!");
    } catch (err: any) {
      setStatusBanner({
        type: "error",
        text: `❌ ${err?.message || "Lỗi kết nối máy chủ vẽ ảnh."}`,
      });
    } finally {
      setGeneratingSingle(false);
    }
  };

  const handleAutoPack3 = async () => {
    setGeneratingPack(true);
    setStatusBanner({
      type: "info",
      text: `🚀 Đội Thiết kế 3D đang tự động đọc hồ sơ "${project.name}" và vẽ cùng lúc 3 mẫu Ảnh Quảng Cáo Thật (Ảnh người thật UGC + Cảnh đỉnh cao + Nổ rương quà SSR, khoảng 8–15 giây)...`,
    });

    try {
      const res = await fetch("/api/ai/auto-creatives", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: project.id,
          mode: "AUTO_PACK_3",
          prompt: prompt.trim(),
          aspectRatio,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Không thể tạo bộ 3 ảnh lúc này.");
      }
      if (data.project) {
        onProjectUpdated(data.project);
      }
      setStatusBanner({
        type: "success",
        text: `✅ Đã tự động thiết kế xong ${data.createdCount} mẫu Ảnh Quảng Cáo Thật cho "${project.name}"! Kéo nhẹ xuống kệ ảnh ngay dưới để tải về máy.`,
      });
      onShowToast(`✅ Đã tự động vẽ xong ${data.createdCount} ảnh thật!`);
    } catch (err: any) {
      setStatusBanner({
        type: "error",
        text: `❌ ${err?.message || "Không thể tạo tự động bộ ảnh."}`,
      });
    } finally {
      setGeneratingPack(false);
    }
  };

  const isBusy = generatingSingle || generatingPack;

  return (
    <div className="space-y-3">
      {/* KHUNG TRÊN: QUY TRÌNH 3 BƯỚC DỄ HIỂU + Ô CHAT TẠO ẢNH NHƯ CHATGPT */}
      <div className="rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50/90 via-white to-fuchsia-50/80 p-4 shadow-sm">
        {/* Thanh chỉ dẫn 3 bước trực quan */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-indigo-100 pb-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={onOpenDocumentUpload}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-3 py-1.5 font-bold text-emerald-800 shadow-sm transition hover:bg-emerald-50"
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-[11px] font-black text-white">
                1
              </span>
              <FileUp className="h-3.5 w-3.5" />
              Nạp File Game / GDD ({project.documents?.length || 0})
            </button>

            <span className="font-bold text-slate-400">→</span>

            <button
              type="button"
              disabled={isBusy}
              onClick={handleAutoPack3}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 px-3.5 py-1.5 font-extrabold text-white shadow-md transition hover:opacity-95 disabled:opacity-50"
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/25 text-[11px] font-black text-white">
                2
              </span>
              <Wand2 className="h-3.5 w-3.5" />
              {generatingPack
                ? "Đang tự động vẽ 3 ảnh thật..."
                : "Tự Động Vẽ Bộ 3 Ảnh Quảng Cáo Đẹp"}
            </button>

            <span className="font-bold text-slate-400">→</span>

            <button
              type="button"
              onClick={onOpenAdOpsTab}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 font-bold text-slate-800 shadow-sm transition hover:bg-slate-50"
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-800 text-[11px] font-black text-white">
                3
              </span>
              <Rocket className="h-3.5 w-3.5 text-indigo-600" />
              Xuất Gói Đi Set Camp Ads
            </button>
          </div>

          <span className="text-[11px] font-semibold text-indigo-700">
            ✨ Gõ tiếng Việt tự nhiên như ChatGPT — AI tự tạo ảnh thật sắc nét
          </span>
        </div>

        {/* Ô Chat Tạo Ảnh Trực Tiếp Như ChatGPT */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleCreateSingleImage();
          }}
          className="flex flex-col gap-2.5 lg:flex-row lg:items-center"
        >
          <div className="relative flex-1">
            <input
              type="text"
              value={prompt}
              disabled={isBusy}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={`Mô tả ảnh bạn muốn vẽ cho "${project.name}" (VD: Ảnh chụp thật bạn nữ cầm điện thoại chơi game nổ rương vàng)...`}
              className="w-full rounded-xl border border-indigo-200 bg-white py-2.5 pl-3.5 pr-4 text-xs font-medium text-slate-900 shadow-inner outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={styleKey}
              onChange={(e) => setStyleKey(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-2.5 py-2.5 text-xs font-bold text-slate-800"
            >
              {STYLE_OPTIONS.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label}
                </option>
              ))}
            </select>

            <select
              value={aspectRatio}
              onChange={(e) =>
                setAspectRatio(e.target.value as AspectRatioKey)
              }
              className="rounded-xl border border-slate-300 bg-white px-2.5 py-2.5 text-xs font-bold text-slate-800"
            >
              <option value="9:16">📱 Dọc 9:16 (TikTok/Reels)</option>
              <option value="1:1">🟦 Vuông 1:1 (Facebook)</option>
              <option value="16:9">🖥️ Ngang 16:9 (YouTube/UAC)</option>
            </select>

            <button
              type="submit"
              disabled={isBusy}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-extrabold text-white shadow transition hover:bg-indigo-700 disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              {generatingSingle ? "Đang vẽ ảnh..." : "Tạo Ảnh Ngay"}
            </button>
          </div>
        </form>

        {/* Gợi ý 1 chạm (không cần gõ chữ!) */}
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold text-slate-500">
            Bấm tạo thử 1 chạm:
          </span>
          {quickChips.map((chip, idx) => (
            <button
              key={idx}
              type="button"
              disabled={isBusy}
              onClick={() => {
                setPrompt(chip);
                void handleCreateSingleImage(chip);
              }}
              className="rounded-full border border-indigo-200/80 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 transition hover:border-indigo-400 hover:bg-indigo-50 hover:text-indigo-800 disabled:opacity-50"
            >
              {idx === 0
                ? "📸 Ảnh thật người chơi"
                : idx === 1
                ? "📱 Tay cầm máy POV"
                : idx === 2
                ? "⚔️ Đại chiến Boss 3D"
                : "🎁 Mở rương nổ SSR"}
            </button>
          ))}
        </div>

        {statusBanner && (
          <div
            className={`mt-3 rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
              statusBanner.type === "error"
                ? "border-rose-200 bg-rose-50 text-rose-700"
                : statusBanner.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-indigo-200 bg-indigo-50 text-indigo-800"
            }`}
          >
            {statusBanner.text}
          </div>
        )}
      </div>
    </div>
  );
}

export function OfficeCreativeGalleryShelf({
  project,
  onOpenBannerEditorWithImage,
  onApproveTaskQuick,
  onAutoGeneratePack,
  isGenerating,
}: {
  project: ProjectDTO;
  onOpenBannerEditorWithImage: (task: KanbanTaskDTO) => void;
  onApproveTaskQuick: (taskId: string) => Promise<void>;
  onAutoGeneratePack: () => void;
  isGenerating?: boolean;
}) {
  const [approvingId, setApprovingId] = useState<string | null>(null);
  const visualTasks = project.tasks.filter((t) => Boolean(t.imageUrl));

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-fuchsia-100 text-fuchsia-700">
            <ImagePlus className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">
              🖼️ Kệ Ảnh Quảng Cáo Thật Của &ldquo;{project.name}&rdquo; ({visualTasks.length} ảnh sẵn sàng tải về)
            </h3>
            <p className="text-[11px] text-slate-500">
              Tải thẳng ảnh gốc sạch không chữ (giống ChatGPT) hoặc bấm &ldquo;Đóng Chữ Banner&rdquo; để ghép tiêu đề Tiếng Việt & nút Tải Game
            </p>
          </div>
        </div>

        {visualTasks.length === 0 && (
          <button
            type="button"
            disabled={isGenerating}
            onClick={onAutoGeneratePack}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-extrabold text-white shadow hover:bg-indigo-700 disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Tự Động Vẽ Ngay 3 Ảnh Đầu Tiên
          </button>
        )}
      </div>

      {visualTasks.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-xs text-slate-500">
          Chưa có ảnh nào cho dự án này. Hãy bấm nút{" "}
          <strong className="text-indigo-700">
            &ldquo;2. Tự Động Vẽ Bộ 3 Ảnh Quảng Cáo Đẹp&rdquo;
          </strong>{" "}
          hoặc gõ mô tả vào ô Chat phía trên để AI tạo ảnh thật ngay nhé!
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {visualTasks.slice(0, 8).map((task) => {
            const isApproved =
              task.column === "SCHEDULED" || task.column === "PUBLISHED";
            return (
              <div
                key={task.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 shadow-sm transition hover:border-indigo-300 hover:shadow-md"
              >
                <div className="relative aspect-[9/13] w-full overflow-hidden bg-slate-900">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={task.imageUrl!}
                    alt={task.title}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                  />
                  <div className="absolute left-2 top-2 flex items-center gap-1">
                    <span className="rounded-md bg-slate-950/80 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur">
                      {task.channel}
                    </span>
                    {isApproved && (
                      <span className="rounded-md bg-emerald-500/90 px-2 py-0.5 text-[10px] font-bold text-white">
                        ✓ Đã duyệt
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between p-3">
                  <div className="mb-2.5 line-clamp-2 text-xs font-bold text-slate-900">
                    {task.title}
                  </div>

                  <div className="space-y-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        void downloadCleanRealImage(task.imageUrl!, task.title)
                      }
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-indigo-700"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Tải Ảnh Thật (Gốc)
                    </button>

                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => onOpenBannerEditorWithImage(task)}
                        className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
                      >
                        <Palette className="h-3 w-3 text-fuchsia-600" />
                        Đóng chữ
                      </button>

                      <button
                        type="button"
                        disabled={isApproved || approvingId === task.id}
                        onClick={async () => {
                          setApprovingId(task.id);
                          try {
                            await onApproveTaskQuick(task.id);
                          } finally {
                            setApprovingId(null);
                          }
                        }}
                        className={`inline-flex items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-bold transition ${
                          isApproved
                            ? "bg-emerald-50 text-emerald-700"
                            : "border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                        }`}
                      >
                        <Check className="h-3 w-3" />
                        {isApproved ? "Đã duyệt" : "Duyệt Ads"}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
