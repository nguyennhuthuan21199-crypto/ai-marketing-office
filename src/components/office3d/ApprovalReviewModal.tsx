"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Check,
  CheckCheck,
  Copy,
  Download,
  FileDown,
  ImagePlus,
  Palette,
  RefreshCw,
  ShieldCheck,
  X,
} from "lucide-react";
import { CHANNEL_META, KanbanTaskDTO, ProjectDTO } from "@/types/office";
import { CreativeMockupPreview } from "../CreativeMockupPreview";
import { copyToClipboard, downloadTaskMarkdown } from "@/lib/export-utils";
import {
  downloadCleanRealImage,
  getCleanAdCopyFromTask,
} from "../QuickCreativeBar";

interface ApprovalReviewModalProps {
  open: boolean;
  project: ProjectDTO;
  pendingTasks: KanbanTaskDTO[];
  initialTaskId?: string | null;
  processing: boolean;
  regeneratingImageTaskId: string | null;
  onClose: () => void;
  onApproveAndSchedule: (taskId: string, editedDraft: string) => Promise<void>;
  onBulkApproveAll: (taskIds: string[]) => Promise<void>;
  onOpenInBannerStudio: (task: KanbanTaskDTO) => void;
  onRequestAIRevision: (taskId: string, feedbackNote: string) => Promise<void>;
  onRegenerateImage: (taskId: string) => Promise<void>;
}

export function ApprovalReviewModal({
  open,
  project,
  pendingTasks,
  initialTaskId,
  processing,
  regeneratingImageTaskId,
  onClose,
  onApproveAndSchedule,
  onBulkApproveAll,
  onOpenInBannerStudio,
  onRequestAIRevision,
  onRegenerateImage,
}: ApprovalReviewModalProps) {
  const [showInternalTasks, setShowInternalTasks] = useState(false);
  const [selectedId, setSelectedId] = useState<string>("");
  const [draftText, setDraftText] = useState<string>("");
  const [feedbackNote, setFeedbackNote] = useState<string>("");
  const [copied, setCopied] = useState(false);

  const visualPending = useMemo(
    () => pendingTasks.filter((t) => Boolean(t.imageUrl)),
    [pendingTasks]
  );
  const visibleQueue =
    showInternalTasks || visualPending.length === 0
      ? pendingTasks
      : visualPending;
  const hiddenInternalCount = pendingTasks.length - visualPending.length;

  useEffect(() => {
    if (!open) return;
    const target =
      visibleQueue.find((t) => t.id === initialTaskId) || visibleQueue[0];
    if (target) {
      setSelectedId(target.id);
      setDraftText(getCleanAdCopyFromTask(target, project));
      setFeedbackNote("");
    }
  }, [open, initialTaskId, visibleQueue, project]);

  if (!open) return null;

  const currentTask =
    visibleQueue.find((t) => t.id === selectedId) || visibleQueue[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm">
      <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-amber-400/50 bg-white shadow-2xl">
        {/* Header with Bulk Approve All */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-900 px-5 py-3.5 text-white">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
              Bàn Kiểm Duyệt Creative · {project.name}
            </div>
            <h3 className="text-sm font-bold sm:text-base">
              Duyệt Mẫu Quảng Cáo ({visibleQueue.length} mẫu Creative
              {hiddenInternalCount > 0 && !showInternalTasks
                ? ` · Đang ẩn ${hiddenInternalCount} việc nội bộ không ảnh`
                : ""}
              )
            </h3>
          </div>

          <div className="flex items-center gap-2">
            {hiddenInternalCount > 0 && (
              <button
                type="button"
                onClick={() => setShowInternalTasks((v) => !v)}
                className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700"
              >
                {showInternalTasks
                  ? "Chỉ hiện mẫu có Ảnh"
                  : `Hiện cả việc nội bộ (+${hiddenInternalCount})`}
              </button>
            )}

            {visibleQueue.length > 1 && (
              <button
                type="button"
                disabled={processing}
                onClick={() =>
                  onBulkApproveAll(visibleQueue.map((t) => t.id))
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-1.5 text-xs font-extrabold text-slate-950 shadow transition hover:bg-emerald-400 disabled:opacity-50"
              >
                <CheckCheck className="h-4 w-4" />
                Duyệt Tất Cả ({visibleQueue.length} mẫu)
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {!currentTask ? (
          <div className="p-10 text-center text-sm text-slate-600">
            Tất cả mẫu quảng cáo Game đã được phê duyệt và sẵn sàng bên mục{" "}
            <strong>5. Đi Set Camp & ROAS</strong>!
          </div>
        ) : (
          <div className="flex flex-1 flex-col overflow-y-auto lg:flex-row">
            {/* Left Queue List */}
            <div className="w-full shrink-0 border-b border-slate-200 bg-slate-50 p-3 lg:w-60 lg:border-b-0 lg:border-r">
              <div className="space-y-2">
                {visibleQueue.map((t) => {
                  const active = t.id === currentTask.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setSelectedId(t.id);
                        setDraftText(getCleanAdCopyFromTask(t, project));
                        setFeedbackNote("");
                      }}
                      className={`block w-full rounded-xl border p-2 text-left transition ${
                        active
                          ? "border-amber-400 bg-white shadow-sm"
                          : "border-slate-200 bg-white/60 hover:bg-white"
                      }`}
                    >
                      {t.imageUrl && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={t.imageUrl}
                          alt={t.title}
                          className="mb-1.5 h-20 w-full rounded-lg object-cover"
                        />
                      )}
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="font-bold text-indigo-600">
                          {t.channel}
                        </span>
                        {t.qaScore !== null && (
                          <span className="font-bold text-emerald-700">
                            QA {t.qaScore}
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 line-clamp-2 text-xs font-bold text-slate-900">
                        {t.title}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Center Visual Creative Mockup Column + Direct Image Download */}
            <div className="flex w-full shrink-0 flex-col items-center justify-start border-b border-slate-200 bg-slate-50/60 p-4 lg:w-80 lg:border-b-0 lg:border-r">
              {currentTask.imageUrl ? (
                <div className="w-full space-y-2.5">
                  <CreativeMockupPreview
                    imageUrl={currentTask.imageUrl}
                    imageType={currentTask.imageType}
                    imagePrompt={currentTask.imagePrompt}
                    gameName={project.name}
                    taskTitle={currentTask.title}
                    regenerating={regeneratingImageTaskId === currentTask.id}
                    onRegenerate={() => onRegenerateImage(currentTask.id)}
                  />
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        void downloadCleanRealImage(
                          currentTask.imageUrl!,
                          currentTask.title
                        )
                      }
                      className="inline-flex items-center justify-center gap-1 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-extrabold text-white shadow hover:bg-indigo-700"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Tải Ảnh Gốc
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenInBannerStudio(currentTask);
                      }}
                      className="inline-flex items-center justify-center gap-1 rounded-xl border border-fuchsia-300 bg-fuchsia-50 px-3 py-2 text-xs font-extrabold text-fuchsia-800 hover:bg-fuchsia-100"
                    >
                      <Palette className="h-3.5 w-3.5" />
                      Đóng Chữ PNG
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex h-full min-h-[260px] w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-white p-5 text-center">
                  <ImagePlus className="h-8 w-8 text-indigo-500" />
                  <div className="mt-2 text-xs font-bold text-slate-800">
                    Thẻ công việc chưa có ảnh
                  </div>
                  <button
                    type="button"
                    disabled={regeneratingImageTaskId === currentTask.id}
                    onClick={() => onRegenerateImage(currentTask.id)}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow hover:bg-indigo-700 disabled:opacity-50"
                  >
                    <ImagePlus className="h-3.5 w-3.5" />
                    {regeneratingImageTaskId === currentTask.id
                      ? "Đang vẽ ảnh AI thật..."
                      : "Vẽ Ảnh AI Thật Ngay"}
                  </button>
                </div>
              )}
            </div>

            {/* Right Script & Decision Pane */}
            <div className="flex-1 space-y-3.5 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`rounded-md border px-2.5 py-0.5 text-xs font-semibold ${
                    (
                      CHANNEL_META[currentTask.channel] ??
                      CHANNEL_META["TikTok Game Ads"]
                    ).badgeClass
                  }`}
                >
                  {currentTask.channel}
                </span>
                {currentTask.qaScore !== null && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                    <ShieldCheck className="h-4 w-4 text-emerald-600" />
                    QA Policy: {currentTask.qaScore}/100
                  </span>
                )}
              </div>

              <div>
                <h4 className="text-sm font-bold text-slate-900">
                  {currentTask.title}
                </h4>
                <p className="mt-0.5 text-xs text-slate-500">
                  {currentTask.description}
                </p>
              </div>

              <div>
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                  <label className="block text-xs font-bold text-slate-700">
                    Nội dung Quảng cáo Tiếng Việt Sạch (Headline · Primary Text · Hook 3s)
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={async () => {
                        const ok = await copyToClipboard(draftText);
                        if (ok) {
                          setCopied(true);
                          setTimeout(() => setCopied(false), 2000);
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
                    >
                      <Copy className="h-3 w-3" />
                      {copied ? "Đã Copy!" : "Copy Ad Copy"}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        downloadTaskMarkdown(
                          { ...currentTask, contentDraft: draftText },
                          project.name
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-700 hover:bg-indigo-100"
                    >
                      <FileDown className="h-3 w-3" />
                      Tải .MD
                    </button>
                  </div>
                </div>
                <textarea
                  rows={8}
                  value={draftText}
                  onChange={(e) => setDraftText(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 p-3 text-xs leading-relaxed text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                  Yêu cầu AI chỉnh lại góc tiếp cận / vẽ biến thể mới:
                </label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={feedbackNote}
                    onChange={(e) => setFeedbackNote(e.target.value)}
                    placeholder="VD: Đổi sang tông màu hoàng kim, nhấn mạnh miễn phí VIP10..."
                    className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={processing}
                    onClick={() =>
                      onRequestAIRevision(
                        currentTask.id,
                        feedbackNote.trim() ||
                          "Tăng kịch tính Hook 3s đầu và vẽ biến thể Key Art mới"
                      )
                    }
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-amber-300 bg-amber-100 px-3 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-200 disabled:opacity-50"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    AI Làm Lại
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-slate-200 pt-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Đóng
                </button>
                <button
                  type="button"
                  disabled={processing}
                  onClick={() =>
                    onApproveAndSchedule(currentTask.id, draftText)
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
                >
                  <Check className="h-4 w-4" />
                  Phê Duyệt Đưa Vào Gói Set Ads
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
