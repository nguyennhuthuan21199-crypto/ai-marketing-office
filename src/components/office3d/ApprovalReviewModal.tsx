"use client";

import React, { useEffect, useState } from "react";
import {
  Check,
  Copy,
  FileDown,
  ImagePlus,
  RefreshCw,
  ShieldCheck,
  X,
} from "lucide-react";
import { CHANNEL_META, KanbanTaskDTO } from "@/types/office";
import { CreativeMockupPreview } from "../CreativeMockupPreview";
import { copyToClipboard, downloadTaskMarkdown } from "@/lib/export-utils";

interface ApprovalReviewModalProps {
  open: boolean;
  gameName: string;
  pendingTasks: KanbanTaskDTO[];
  initialTaskId?: string | null;
  processing: boolean;
  regeneratingImageTaskId: string | null;
  onClose: () => void;
  onApproveAndSchedule: (taskId: string, editedDraft: string) => Promise<void>;
  onRequestAIRevision: (taskId: string, feedbackNote: string) => Promise<void>;
  onRegenerateImage: (taskId: string) => Promise<void>;
}

export function ApprovalReviewModal({
  open,
  gameName,
  pendingTasks,
  initialTaskId,
  processing,
  regeneratingImageTaskId,
  onClose,
  onApproveAndSchedule,
  onRequestAIRevision,
  onRegenerateImage,
}: ApprovalReviewModalProps) {
  const [selectedId, setSelectedId] = useState<string>("");
  const [draftText, setDraftText] = useState<string>("");
  const [feedbackNote, setFeedbackNote] = useState<string>("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    const target =
      pendingTasks.find((t) => t.id === initialTaskId) || pendingTasks[0];
    if (target) {
      setSelectedId(target.id);
      setDraftText(target.contentDraft || "");
      setFeedbackNote("");
    }
  }, [open, initialTaskId, pendingTasks]);

  if (!open) return null;

  const currentTask =
    pendingTasks.find((t) => t.id === selectedId) || pendingTasks[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm">
      <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-amber-400/50 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-900 px-6 py-4 text-white">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
              Trạm 3 · Bàn Kiểm Duyệt Creative Trung Tâm (Hình Thật & Kịch Bản)
            </div>
            <h3 className="text-base font-bold">
              Phê Duyệt Sản Phẩm Quảng Cáo Game ({pendingTasks.length} hồ sơ chờ)
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!currentTask ? (
          <div className="p-10 text-center text-sm text-slate-600">
            Tất cả mẫu quảng cáo Game đã được Sếp phê duyệt và đẩy sang Trạm Phát Hành!
          </div>
        ) : (
          <div className="flex flex-1 flex-col overflow-y-auto lg:flex-row">
            {/* Left Queue List */}
            <div className="w-full shrink-0 border-b border-slate-200 bg-slate-50 p-3 lg:w-64 lg:border-b-0 lg:border-r">
              <div className="mb-2 text-[11px] font-bold uppercase text-slate-500">
                Danh sách chờ duyệt
              </div>
              <div className="space-y-2">
                {pendingTasks.map((t) => {
                  const active = t.id === currentTask.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setSelectedId(t.id);
                        setDraftText(t.contentDraft || "");
                        setFeedbackNote("");
                      }}
                      className={`block w-full rounded-xl border p-2.5 text-left transition ${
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
                          className="mb-2 h-20 w-full rounded-lg object-cover"
                        />
                      )}
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="font-bold text-indigo-600">
                          {t.channel}
                        </span>
                        {t.qaScore !== null && (
                          <span className="font-bold text-emerald-700">
                            QA {t.qaScore}/100
                          </span>
                        )}
                      </div>
                      <div className="mt-1 line-clamp-2 text-xs font-bold text-slate-900">
                        {t.title}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Center Visual Creative Mockup Column */}
            <div className="flex w-full shrink-0 flex-col items-center justify-start border-b border-slate-200 bg-slate-50/60 p-4 lg:w-80 lg:border-b-0 lg:border-r">
              {currentTask.imageUrl ? (
                <div className="w-full">
                  <CreativeMockupPreview
                    imageUrl={currentTask.imageUrl}
                    imageType={currentTask.imageType}
                    imagePrompt={currentTask.imagePrompt}
                    gameName={gameName}
                    taskTitle={currentTask.title}
                    regenerating={regeneratingImageTaskId === currentTask.id}
                    onRegenerate={() => onRegenerateImage(currentTask.id)}
                  />
                </div>
              ) : (
                <div className="flex h-full min-h-[260px] w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-white p-5 text-center">
                  <ImagePlus className="h-8 w-8 text-indigo-500" />
                  <div className="mt-2 text-xs font-bold text-slate-800">
                    Chưa có hình minh họa Creative
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Bấm nút dưới để Designer Agent vẽ hình Key Art / Endcard 9:16 thật cho thẻ này.
                  </p>
                  <button
                    type="button"
                    disabled={regeneratingImageTaskId === currentTask.id}
                    onClick={() => onRegenerateImage(currentTask.id)}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow hover:bg-indigo-700 disabled:opacity-50"
                  >
                    <ImagePlus className="h-3.5 w-3.5" />
                    {regeneratingImageTaskId === currentTask.id
                      ? "Đang vẽ ảnh AI thật..."
                      : "Vẽ Hình Creative 9:16 Thật"}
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
                    Điểm QA Policy: {currentTask.qaScore}/100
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

              {currentTask.qaNote && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-900">
                  <strong>Nhận xét Kiểm duyệt viên (QA Agent):</strong>{" "}
                  {currentTask.qaNote}
                </div>
              )}

              <div>
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                  <label className="block text-xs font-bold text-slate-700">
                    Kịch bản Hook 3s / Ad Copy / Hồ sơ Công việc (Sửa & Copy dùng ngay)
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
                      {copied ? "Đã Copy!" : "Copy Text"}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        downloadTaskMarkdown(
                          { ...currentTask, contentDraft: draftText },
                          gameName
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-700 hover:bg-indigo-100"
                    >
                      <FileDown className="h-3 w-3" />
                      Tải File .MD
                    </button>
                  </div>
                </div>
                <textarea
                  rows={9}
                  value={draftText}
                  onChange={(e) => setDraftText(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 p-3 font-mono text-xs leading-relaxed text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                  Hoặc yêu cầu AI Agent quay về bàn Studio làm lại kịch bản & hình ảnh:
                </label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={feedbackNote}
                    onChange={(e) => setFeedbackNote(e.target.value)}
                    placeholder="VD: Đổi sang cảnh Boss Rồng Lửa & tăng nhịp Hook 3s..."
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
                    Yêu cầu AI làm lại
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
                  Phê Duyệt & Đẩy Sang Trạm Phát Hành
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
