"use client";

import React, { useState } from "react";
import {
  Check,
  Copy,
  Download,
  Expand,
  FileUp,
  ImagePlus,
  Palette,
  Rocket,
  Send,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from "lucide-react";
import { AspectRatioKey, KanbanTaskDTO, ProjectDTO } from "@/types/office";
import { copyToClipboard } from "@/lib/export-utils";

interface QuickCreativeBarProps {
  project: ProjectDTO;
  onProjectUpdated: (project: ProjectDTO) => void;
  onOpenDocumentUpload: () => void;
  onOpenAdOpsTab: () => void;
  onShowToast: (msg: string) => void;
}

const STYLE_OPTIONS = [
  { key: "REAL_PHOTO", label: "📸 Ảnh Thật (Người chơi)" },
  { key: "CINEMATIC_3D", label: "⚔️ 3D Điện Ảnh" },
  { key: "ANIME_2D", label: "🌸 Anime 2D" },
  { key: "CASUAL_3D", label: "🧩 Casual 3D" },
];

/** Lọc đúng các thẻ Creative Quảng cáo có hình ảnh thật (loại bỏ thẻ nội bộ Telemetry/ASO/Discord hoặc ảnh proxy đối thủ) */
export function isTrueVisualCreativeTask(t: KanbanTaskDTO): boolean {
  if (!t.imageUrl) return false;
  if (t.imageUrl.startsWith("/api/image-proxy")) return false;
  if (t.imageType === "COMPETITOR_REF") return false;
  if (/báo cáo telemetry|cohort d1\/d7|lộ trình liveops|khung phân bổ ngân sách/i.test(t.title)) {
    return false;
  }
  return true;
}

/** Rút trích Ad Copy Tiếng Việt sạch sẽ (loại bỏ dòng Prompt tiếng Anh nếu thẻ cũ từng lưu) */
export function getCleanAdCopyFromTask(
  task: KanbanTaskDTO,
  project: ProjectDTO
): string {
  const raw = (task.contentDraft || "").trim();
  const cleanLines = raw
    .split(/\r?\n/)
    .filter(
      (l) =>
        !/prompt nhiếp ảnh|prompt ai|prompt gốc|photorealistic real-life/i.test(
          l
        )
    )
    .map((l) => l.replace(/^•\s*/, "").trim())
    .filter(Boolean);

  if (cleanLines.length > 0) {
    return cleanLines.join("\n");
  }
  return `Headline: ${project.name} — ${task.title.replace(/^\[.*?\]\s*/, "")}\nNội dung: ${project.keyMessage}\nCTA: Tải Game Miễn Phí`;
}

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
  onOpenAdOpsTab,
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

  const quickChips = [
    {
      short: "📸 Người thật chơi game",
      full: `Ảnh chụp thật bạn nữ ngồi quán cafe cầm điện thoại chơi ${project.name} phấn khích`,
    },
    {
      short: "📱 Tay cầm máy POV",
      full: `Góc chụp tay thật cầm điện thoại (POV Handcam) đang chiến Boss rực lửa trong ${project.name}`,
    },
    {
      short: "⚔️ Chiến Boss 3D",
      full: `Cảnh điện ảnh 3D nhân vật chính tung chiêu cuối đối đầu Rồng Boss khổng lồ trong ${project.name}`,
    },
    {
      short: "🎁 Nổ rương SSR",
      full: `Mở rương kho báu hoàng kim nổ ánh sáng vàng và vật phẩm thần thoại SSR trong ${project.name}`,
    },
  ];

  const handleCreateSingleImage = async (overrideText?: string) => {
    const finalPrompt = (overrideText ?? prompt).trim();
    if (!finalPrompt) {
      setStatusBanner({
        type: "error",
        text: "Hãy gõ ý tưởng ảnh vào ô bên dưới hoặc bấm nút 'Tự Động Vẽ 3 Ảnh' nhé!",
      });
      return;
    }

    setGeneratingSingle(true);
    setStatusBanner({
      type: "info",
      text: `🎨 AI đang vẽ ảnh thật: "${finalPrompt.slice(0, 70)}" (~4–8 giây)...`,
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
      if (!res.ok) throw new Error(data.error || "Không thể vẽ ảnh lúc này.");
      if (data.project) onProjectUpdated(data.project);
      if (!overrideText) setPrompt("");
      setStatusBanner({
        type: "success",
        text: "✅ Đã vẽ xong ảnh mới & viết sẵn Caption Tiếng Việt ở Kệ Ảnh bên phải!",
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
      text: `🚀 Đang tự động vẽ 3 mẫu Ảnh Quảng Cáo Thật + viết Ad Copy riêng cho "${project.name}" (~8–15 giây)...`,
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
      if (!res.ok) throw new Error(data.error || "Không thể tạo bộ 3 ảnh.");
      if (data.project) onProjectUpdated(data.project);
      setStatusBanner({
        type: "success",
        text: `✅ Đã tự động tạo xong ${data.createdCount} ảnh thật + Ad Copy cho "${project.name}"!`,
      });
      onShowToast(`✅ Đã vẽ xong ${data.createdCount} ảnh thật!`);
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
    <div className="rounded-2xl border border-indigo-200/90 bg-gradient-to-r from-indigo-50/80 via-white to-fuchsia-50/70 px-3.5 py-2.5 shadow-sm">
      <div className="flex flex-col gap-2 xl:flex-row xl:items-center">
        {/* Cụm Nút 1-2-3 Gọn Trên 1 Hàng */}
        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenDocumentUpload}
            className="inline-flex items-center gap-1 rounded-xl border border-emerald-300 bg-white px-2.5 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-50"
          >
            <FileUp className="h-3.5 w-3.5" />
            1. Nạp GDD ({project.documents?.length || 0})
          </button>

          <button
            type="button"
            disabled={isBusy}
            onClick={handleAutoPack3}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-fuchsia-600 px-3 py-2 text-xs font-extrabold text-white shadow-sm hover:opacity-95 disabled:opacity-50"
          >
            <Wand2 className="h-3.5 w-3.5" />
            {generatingPack ? "Đang vẽ 3 ảnh..." : "2. Tự Động Vẽ 3 Ảnh"}
          </button>

          <button
            type="button"
            onClick={onOpenAdOpsTab}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50"
          >
            <Rocket className="h-3.5 w-3.5 text-indigo-600" />
            3. Xuất Set Camp
          </button>
        </div>

        {/* Ô Chat Tạo Ảnh Giống ChatGPT Trên Cùng Hàng */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleCreateSingleImage();
          }}
          className="flex flex-1 flex-wrap items-center gap-1.5"
        >
          <input
            type="text"
            value={prompt}
            disabled={isBusy}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={`Gõ tiếng Việt tạo ảnh cho "${project.name}" (VD: Ảnh thật bạn nữ cầm điện thoại chơi game)...`}
            className="min-w-[210px] flex-1 rounded-xl border border-indigo-200 bg-white px-3 py-2 text-xs font-medium text-slate-900 outline-none focus:border-indigo-500"
          />

          <select
            value={styleKey}
            onChange={(e) => setStyleKey(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-2 py-2 text-xs font-bold text-slate-800"
          >
            {STYLE_OPTIONS.map((s) => (
              <option key={s.key} value={s.key}>
                {s.label}
              </option>
            ))}
          </select>

          <select
            value={aspectRatio}
            onChange={(e) => setAspectRatio(e.target.value as AspectRatioKey)}
            className="rounded-xl border border-slate-300 bg-white px-2 py-2 text-xs font-bold text-slate-800"
          >
            <option value="9:16">9:16 Dọc</option>
            <option value="1:1">1:1 Vuông</option>
            <option value="16:9">16:9 Ngang</option>
          </select>

          <button
            type="submit"
            disabled={isBusy}
            className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
            {generatingSingle ? "Đang vẽ..." : "Tạo Ảnh"}
          </button>
        </form>
      </div>

      {/* Hàng Chip Gợi Ý 1-Chạm Mỏng Gọn */}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold text-slate-500">Mẫu 1 chạm:</span>
          {quickChips.map((chip) => (
            <button
              key={chip.short}
              type="button"
              disabled={isBusy}
              onClick={() => {
                setPrompt(chip.full);
                void handleCreateSingleImage(chip.full);
              }}
              className="rounded-full border border-indigo-200/80 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 transition hover:border-indigo-400 hover:bg-indigo-50 hover:text-indigo-800 disabled:opacity-50"
            >
              {chip.short}
            </button>
          ))}
        </div>

        {statusBanner && (
          <span
            className={`rounded-lg px-2.5 py-0.5 text-[11px] font-bold ${
              statusBanner.type === "error"
                ? "bg-rose-100 text-rose-700"
                : statusBanner.type === "success"
                ? "bg-emerald-100 text-emerald-800"
                : "bg-indigo-100 text-indigo-800"
            }`}
          >
            {statusBanner.text}
          </span>
        )}
      </div>
    </div>
  );
}

export function OfficeCreativeGalleryShelf({
  project,
  compactSidePanel = false,
  onOpenBannerEditorWithImage,
  onApproveTaskQuick,
  onDeleteTaskQuick,
  onAutoGeneratePack,
  isGenerating,
  onShowToast,
}: {
  project: ProjectDTO;
  compactSidePanel?: boolean;
  onOpenBannerEditorWithImage: (task: KanbanTaskDTO) => void;
  onApproveTaskQuick: (taskId: string) => Promise<void>;
  onDeleteTaskQuick: (taskId: string) => Promise<void>;
  onAutoGeneratePack: () => void;
  isGenerating?: boolean;
  onShowToast: (msg: string) => void;
}) {
  const [approvingId, setApprovingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [lightboxTask, setLightboxTask] = useState<KanbanTaskDTO | null>(null);

  const visualTasks = project.tasks.filter(isTrueVisualCreativeTask);

  const handleCopyAdText = async (task: KanbanTaskDTO) => {
    const cleanCopy = getCleanAdCopyFromTask(task, project);
    const ok = await copyToClipboard(cleanCopy);
    if (ok) {
      setCopiedId(task.id);
      onShowToast("📋 Đã copy Headline & Nội dung quảng cáo!");
      setTimeout(() => setCopiedId((c) => (c === task.id ? null : c)), 1800);
    }
  };

  return (
    <>
      <div
        className={`flex flex-col rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm ${
          compactSidePanel ? "h-[520px]" : ""
        }`}
      >
        <div className="mb-2.5 flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-fuchsia-100 text-fuchsia-700">
              <ImagePlus className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-xs font-extrabold text-slate-900">
                🖼️ Kệ Ảnh & Ad Copy Thật ({visualTasks.length} mẫu)
              </h3>
              <p className="text-[10px] text-slate-500">
                Bấm vào ảnh để phóng to + xem/copy chữ quảng cáo
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isGenerating}
            onClick={onAutoGeneratePack}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-[11px] font-extrabold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
          >
            <Sparkles className="h-3 w-3" />
            {isGenerating ? "Đang vẽ..." : "+ Vẽ 3 Ảnh"}
          </button>
        </div>

        {visualTasks.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-xs text-slate-500">
            <p>
              Dự án <strong>{project.name}</strong> chưa có ảnh quảng cáo nào.
            </p>
            <button
              type="button"
              disabled={isGenerating}
              onClick={onAutoGeneratePack}
              className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-extrabold text-white shadow hover:bg-indigo-700 disabled:opacity-50"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Tự Động Vẽ Ngay 3 Ảnh Quảng Cáo
            </button>
          </div>
        ) : (
          <div className="min-h-0 flex-1 overflow-y-auto pr-1">
            <div
              className={`grid gap-2.5 ${
                compactSidePanel
                  ? "grid-cols-2"
                  : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
              }`}
            >
            {visualTasks.map((task) => {
              const isApproved =
                task.column === "SCHEDULED" || task.column === "PUBLISHED";
              return (
                <div
                  key={task.id}
                  className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-slate-50 shadow-sm transition hover:border-indigo-400"
                >
                  {/* Thumbnail bấm mở Lightbox Fullsize + Nút Xóa Góc Phải */}
                  <div className="relative h-44 w-full shrink-0 overflow-hidden bg-slate-900">
                    <button
                      type="button"
                      onClick={() => setLightboxTask(task)}
                      className="block h-full w-full text-left"
                      title="Bấm để phóng to ảnh & xem trọn bộ Chữ Quảng Cáo"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={task.imageUrl!}
                        alt={task.title}
                        className="h-full w-full object-cover object-top transition duration-300 group-hover:scale-[1.03]"
                      />
                    </button>

                    <div className="pointer-events-none absolute left-1.5 top-1.5 flex flex-wrap items-center gap-1">
                      <span className="rounded bg-slate-950/80 px-1.5 py-0.5 text-[9px] font-bold text-white backdrop-blur">
                        {task.channel}
                      </span>
                      {isApproved && (
                        <span className="rounded bg-emerald-500/95 px-1.5 py-0.5 text-[9px] font-bold text-white">
                          ✓ Đã duyệt
                        </span>
                      )}
                    </div>

                    <div className="absolute right-1.5 top-1.5 flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setLightboxTask(task)}
                        title="Phóng to ảnh & đọc Ad Copy"
                        className="rounded-md bg-slate-950/75 p-1 text-white opacity-90 transition hover:bg-indigo-600"
                      >
                        <Expand className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        disabled={deletingId === task.id}
                        onClick={async () => {
                          setDeletingId(task.id);
                          try {
                            await onDeleteTaskQuick(task.id);
                          } finally {
                            setDeletingId(null);
                          }
                        }}
                        title="Xóa mẫu ảnh này khỏi kệ"
                        className="rounded-md bg-slate-950/75 p-1 text-rose-300 opacity-90 transition hover:bg-rose-600 hover:text-white"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>

                  {/* Card Footer Actions */}
                  <div className="flex flex-1 flex-col justify-between p-2.5">
                    <div
                      onClick={() => setLightboxTask(task)}
                      className="mb-2 line-clamp-2 cursor-pointer text-[11px] font-bold text-slate-900 hover:text-indigo-700"
                    >
                      {task.title.replace(/^\[.*?\]\s*/, "")}
                    </div>

                    <div className="space-y-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          void downloadCleanRealImage(task.imageUrl!, task.title)
                        }
                        className="inline-flex w-full items-center justify-center gap-1 rounded-lg bg-indigo-600 px-2 py-1.5 text-[11px] font-extrabold text-white transition hover:bg-indigo-700"
                      >
                        <Download className="h-3 w-3" />
                        Tải Ảnh Gốc
                      </button>

                      <div className="grid grid-cols-3 gap-1">
                        <button
                          type="button"
                          onClick={() => void handleCopyAdText(task)}
                          title="Copy Headline & Nội dung quảng cáo"
                          className="inline-flex items-center justify-center gap-0.5 rounded-md border border-slate-300 bg-white px-1 py-1 text-[10px] font-bold text-slate-700 hover:bg-slate-100"
                        >
                          <Copy className="h-2.5 w-2.5 text-indigo-600" />
                          {copiedId === task.id ? "Đã chép" : "Copy chữ"}
                        </button>

                        <button
                          type="button"
                          onClick={() => onOpenBannerEditorWithImage(task)}
                          title="Mở sang Xưởng Đóng Chữ Tiếng Việt lên ảnh"
                          className="inline-flex items-center justify-center gap-0.5 rounded-md border border-slate-300 bg-white px-1 py-1 text-[10px] font-bold text-slate-700 hover:bg-slate-100"
                        >
                          <Palette className="h-2.5 w-2.5 text-fuchsia-600" />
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
                          className={`inline-flex items-center justify-center gap-0.5 rounded-md px-1 py-1 text-[10px] font-bold transition ${
                            isApproved
                              ? "bg-emerald-50 text-emerald-700"
                              : "border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                          }`}
                        >
                          <Check className="h-2.5 w-2.5" />
                          {isApproved ? "Xong" : "Duyệt"}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
            </div>
          </div>
        )}
      </div>

      {/* LIGHTBOX XEM ẢNH FULLSIZE + TRỌN BỘ AD COPY TIẾNG VIỆT */}
      {lightboxTask && (
        <div
          onClick={() => setLightboxTask(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-white shadow-2xl md:flex-row"
          >
            <div className="flex items-center justify-center bg-slate-950 p-4 md:w-1/2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={lightboxTask.imageUrl!}
                alt={lightboxTask.title}
                className="max-h-[78vh] w-auto rounded-xl object-contain"
              />
            </div>

            <div className="flex flex-1 flex-col justify-between p-5">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="rounded-md bg-indigo-100 px-2 py-0.5 text-[11px] font-bold text-indigo-800">
                      {lightboxTask.channel}
                    </span>
                    <h4 className="mt-1.5 text-base font-extrabold text-slate-900">
                      {lightboxTask.title}
                    </h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => setLightboxTask(null)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700">
                      Nội dung Quảng cáo & Kịch bản đi kèm:
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopyAdText(lightboxTask)}
                      className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700 hover:bg-indigo-100"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      {copiedId === lightboxTask.id
                        ? "Đã Copy!"
                        : "Copy Toàn Bộ Chữ"}
                    </button>
                  </div>
                  <pre className="max-h-60 overflow-y-auto whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50 p-3 font-sans text-xs leading-relaxed text-slate-800">
                    {getCleanAdCopyFromTask(lightboxTask, project)}
                  </pre>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-2 border-t border-slate-100 pt-4 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() =>
                    void downloadCleanRealImage(
                      lightboxTask.imageUrl!,
                      lightboxTask.title
                    )
                  }
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-extrabold text-white shadow hover:bg-indigo-700"
                >
                  <Download className="h-4 w-4" />
                  Tải Ảnh Thật (Không Chữ)
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const t = lightboxTask;
                    setLightboxTask(null);
                    onOpenBannerEditorWithImage(t);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-fuchsia-600 px-4 py-2.5 text-xs font-extrabold text-white shadow hover:bg-fuchsia-700"
                >
                  <Palette className="h-4 w-4" />
                  Đóng Chữ Tiếng Việt Lên Ảnh
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
