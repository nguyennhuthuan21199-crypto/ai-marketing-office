"use client";

import React, { useEffect, useState } from "react";
import { Copy, FileDown, ImagePlus, Sparkles, Trash2, Upload, X } from "lucide-react";
import { copyToClipboard, downloadTaskMarkdown } from "@/lib/export-utils";
import {
  AgentDTO,
  GAME_CHANNELS,
  KANBAN_COLUMNS,
  KanbanColumnKey,
  KanbanTaskDTO,
} from "@/types/office";

interface TaskModalProps {
  open: boolean;
  task: KanbanTaskDTO | null;
  defaultColumn?: KanbanColumnKey;
  defaultDate?: string;
  defaultAssigneeId?: string;
  agents: AgentDTO[];
  saving: boolean;
  onClose: () => void;
  onSave: (payload: {
    id?: string;
    title: string;
    description: string;
    contentDraft: string;
    imageUrl?: string | null;
    imageType?: string | null;
    column: string;
    channel: string;
    priority: string;
    assigneeId: string;
    creditsCost: number;
    scheduledAt: string;
    qaScore: number | null;
    qaNote: string;
  }) => Promise<void>;
  onDelete?: (taskId: string) => Promise<void>;
  onRegenerateImage?: (taskId: string) => Promise<void>;
  onRunAIText?: (task: KanbanTaskDTO) => Promise<void>;
  gameName?: string;
  regeneratingImage?: boolean;
  runningAIText?: boolean;
}

export function TaskModal({
  open,
  task,
  defaultColumn = "IDEA",
  defaultDate = "",
  defaultAssigneeId = "",
  agents,
  saving,
  onClose,
  onSave,
  onDelete,
  onRegenerateImage,
  onRunAIText,
  gameName = "Game UA",
  regeneratingImage = false,
  runningAIText = false,
}: TaskModalProps) {
  const [copied, setCopied] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [contentDraft, setContentDraft] = useState("");
  const [imageUrl, setImageUrl] = useState<string>("");
  const [imageType, setImageType] = useState<string>("HOOK_KEYFRAME");
  const [uploadingImg, setUploadingImg] = useState(false);
  const [column, setColumn] = useState<string>(defaultColumn);
  const [channel, setChannel] = useState<string>("TikTok Game Ads");
  const [priority, setPriority] = useState<string>("HIGH");
  const [assigneeId, setAssigneeId] = useState<string>("");
  const [creditsCost, setCreditsCost] = useState<number>(25);
  const [scheduledAt, setScheduledAt] = useState<string>("");
  const [qaScore, setQaScore] = useState<string>("");
  const [qaNote, setQaNote] = useState<string>("");

  useEffect(() => {
    if (task) {
      setTitle(task.title);
      setDescription(task.description);
      setContentDraft(task.contentDraft || "");
      setImageUrl(task.imageUrl || "");
      setImageType(task.imageType || "HOOK_KEYFRAME");
      setColumn(task.column);
      setChannel(task.channel);
      setPriority(task.priority);
      setAssigneeId(task.assigneeId || "");
      setCreditsCost(task.creditsCost);
      setScheduledAt(task.scheduledAt || "");
      setQaScore(task.qaScore !== null ? String(task.qaScore) : "");
      setQaNote(task.qaNote || "");
    } else {
      setTitle("");
      setDescription("");
      setContentDraft("");
      setImageUrl("");
      setImageType("HOOK_KEYFRAME");
      setColumn(defaultColumn);
      setChannel("TikTok Game Ads");
      setPriority("HIGH");
      setAssigneeId(
        defaultAssigneeId || agents[2]?.id || agents[0]?.id || ""
      );
      setCreditsCost(25);
      setScheduledAt(defaultDate || "2026-12-20");
      setQaScore("");
      setQaNote("");
    }
  }, [task, defaultColumn, defaultDate, defaultAssigneeId, agents, open]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await onSave({
      id: task?.id,
      title: title.trim(),
      description: description.trim(),
      contentDraft: contentDraft.trim(),
      imageUrl: imageUrl.trim() || null,
      imageType,
      column,
      channel,
      priority,
      assigneeId,
      creditsCost: Number(creditsCost) || 20,
      scheduledAt: scheduledAt.trim(),
      qaScore: qaScore !== "" ? Number(qaScore) : null,
      qaNote: qaNote.trim(),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              {task
                ? "Chi tiết & Chỉnh sửa Thẻ Việc Quảng Bá Game"
                : "Giao Nhiệm Vụ Game Marketing Mới Cho AI Agent"}
            </h3>
            <p className="text-xs text-slate-500">
              Nhân vật 3D trong văn phòng sẽ di chuyển tức thì theo bộ phận và cột trạng thái bạn chọn.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex-1 space-y-4 overflow-y-auto p-6"
        >
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Tiêu đề nhiệm vụ Game UA / Creative *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="VD: Kịch bản Hook 3s Lv.1 vs Lv.99 mở rương Thần Binh..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Cột Kanban
              </label>
              <select
                value={column}
                onChange={(e) => setColumn(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              >
                {KANBAN_COLUMNS.map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Kênh Game UA
              </label>
              <select
                value={channel}
                onChange={(e) => setChannel(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              >
                {GAME_CHANNELS.map((ch) => (
                  <option key={ch} value={ch}>
                    {ch}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Mức độ ưu tiên
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              >
                <option value="HIGH">Ưu tiên cao</option>
                <option value="MEDIUM">Trung bình</option>
                <option value="LOW">Thấp</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                AI Agent phụ trách
              </label>
              <select
                value={assigneeId}
                onChange={(e) => setAssigneeId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              >
                <option value="">-- Chưa phân công --</option>
                {agents.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.role} ({a.name})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Ngày lên Camp dự kiến
              </label>
              <input
                type="date"
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Định mức Credit AI
              </label>
              <input
                type="number"
                min={0}
                max={500}
                value={creditsCost}
                onChange={(e) => setCreditsCost(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Mô tả Gameplay / Cơ chế Hook yêu cầu
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Mô tả góc Hook 3s, cảnh gameplay cần bắt, mã Giftcode, KPI mục tiêu..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Hình Ảnh Creative Thật / Ảnh Gameplay / Ảnh Đối Thủ Tham Chiếu
            </label>
            <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:flex-row sm:items-center">
              {imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={imageUrl}
                  alt="Preview"
                  className="h-28 w-24 shrink-0 rounded-lg border border-slate-300 object-cover"
                />
              ) : (
                <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-lg border border-dashed border-slate-300 bg-white text-[10px] text-slate-400">
                  Chưa có ảnh
                </div>
              )}

              <div className="flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100">
                    <Upload className="h-3.5 w-3.5" />
                    {uploadingImg ? "Đang tải lên..." : "Tải ảnh Gameplay thật"}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        setUploadingImg(true);
                        try {
                          const fd = new FormData();
                          fd.append("file", f);
                          const res = await fetch("/api/ai/upload-image", {
                            method: "POST",
                            body: fd,
                          });
                          const d = await res.json();
                          if (res.ok && d.imageUrl) {
                            setImageUrl(d.imageUrl);
                          }
                        } finally {
                          setUploadingImg(false);
                        }
                      }}
                    />
                  </label>

                  {task && onRegenerateImage && (
                    <button
                      type="button"
                      disabled={regeneratingImage}
                      onClick={() => onRegenerateImage(task.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
                    >
                      <ImagePlus className="h-3.5 w-3.5" />
                      {regeneratingImage
                        ? "AI đang vẽ..."
                        : "AI Vẽ Hình Creative"}
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <input
                    type="text"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="Hoặc dán link ảnh thật..."
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none"
                  />
                  <select
                    value={imageType}
                    onChange={(e) => setImageType(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="HOOK_KEYFRAME">🎬 Hook Keyframe 9:16</option>
                    <option value="PLAYABLE_ENDCARD">
                      ⚡ Playable Endcard Tương Tác
                    </option>
                    <option value="ASO_SCREENSHOT">
                      📱 ASO App Store Screenshot
                    </option>
                    <option value="COMPETITOR_REF">
                      🔍 Ảnh Đối Thủ Tham Chiếu
                    </option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <label className="block text-xs font-semibold text-slate-700">
                Sản phẩm Công việc Thực tế (Kịch bản / Ad Copy / ASO / Kế hoạch)
              </label>
              <div className="flex flex-wrap items-center gap-1.5">
                {task && onRunAIText && (
                  <button
                    type="button"
                    disabled={runningAIText}
                    onClick={() =>
                      onRunAIText({
                        ...task,
                        title: title.trim() || task.title,
                        description: description.trim(),
                        channel,
                        assigneeId: assigneeId || task.assigneeId,
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
                  >
                    <Sparkles className="h-3 w-3" />
                    {runningAIText ? "AI đang viết..." : "AI Viết Nội Dung Thật"}
                  </button>
                )}
                {contentDraft.trim() && (
                  <>
                    <button
                      type="button"
                      onClick={async () => {
                        const ok = await copyToClipboard(contentDraft);
                        if (ok) {
                          setCopied(true);
                          setTimeout(() => setCopied(false), 2000);
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
                    >
                      <Copy className="h-3 w-3" />
                      {copied ? "Đã Copy!" : "Copy"}
                    </button>
                    {task && (
                      <button
                        type="button"
                        onClick={() =>
                          downloadTaskMarkdown(
                            { ...task, title, description, contentDraft },
                            gameName
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2 py-1 text-[11px] font-bold text-indigo-700 hover:bg-indigo-100"
                      >
                        <FileDown className="h-3 w-3" />
                        Tải .MD
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
            <textarea
              rows={7}
              value={contentDraft}
              onChange={(e) => setContentDraft(e.target.value)}
              placeholder="Giao tiêu đề + mô tả phía trên, lưu thẻ rồi bấm 'AI Làm' (hoặc 'AI Viết Nội Dung Thật') để LLM viết trọn bộ kịch bản & Ad Copy..."
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-xs leading-relaxed text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 rounded-xl border border-amber-200 bg-amber-50/50 p-3.5 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-amber-900">
                Điểm QA Policy (0 - 100)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={qaScore}
                onChange={(e) => setQaScore(e.target.value)}
                placeholder="VD: 94"
                className="w-full rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-amber-500 focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-amber-900">
                Nhận xét Kiểm duyệt Quảng cáo & Store Policy
              </label>
              <input
                type="text"
                value={qaNote}
                onChange={(e) => setQaNote(e.target.value)}
                placeholder="VD: Không vi phạm Misleading Gameplay, chuẩn Safe-zone 9:16..."
                className="w-full rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-amber-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-slate-200 pt-4">
            <div>
              {task && onDelete && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => onDelete(task.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                >
                  <Trash2 className="h-4 w-4" />
                  Xóa thẻ việc
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
              >
                {saving
                  ? "Đang lưu..."
                  : task
                  ? "Lưu cập nhật"
                  : "Giao cho AI Agent"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
