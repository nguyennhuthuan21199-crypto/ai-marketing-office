"use client";

import React, { useEffect, useState } from "react";
import {
  Check,
  Compass,
  Copy,
  ExternalLink,
  FileText,
  FileUp,
  ImagePlus,
  ListPlus,
  Rocket,
  Save,
  Sparkles,
  Target,
  Trash2,
} from "lucide-react";
import { GameDocumentDTO, ProjectDTO } from "@/types/office";
import { copyToClipboard } from "@/lib/export-utils";
import { prepareDocumentForUpload } from "@/lib/client-doc-preprocessor";

interface StrategyTabProps {
  project: ProjectDTO;
  onSaveProject: (
    projectId: string,
    payload: Partial<ProjectDTO>
  ) => Promise<void>;
  onProjectReplaced: (project: ProjectDTO) => void;
  onNewProjectCreated?: (project: ProjectDTO) => void;
  onJumpToOfficeShelf?: () => void;
  onShowToast: (msg: string) => void;
}

function FormattedMarkdownReport({ markdown }: { markdown: string }) {
  const lines = markdown.split(/\r?\n/);
  const renderBold = (txt: string) => {
    const parts = txt.split(/(\*\*[^*]+\*\*)/g);
    return parts.map((p, idx) =>
      p.startsWith("**") && p.endsWith("**") ? (
        <strong key={idx} className="font-extrabold text-slate-900">
          {p.slice(2, -2)}
        </strong>
      ) : (
        <React.Fragment key={idx}>{p}</React.Fragment>
      )
    );
  };

  return (
    <div className="space-y-1.5 text-xs leading-relaxed text-slate-700">
      {lines.map((raw, i) => {
        const line = raw.trim();
        if (!line) return <div key={i} className="h-1" />;
        if (line.startsWith("### ")) {
          return (
            <h4
              key={i}
              className="border-b border-indigo-100 pb-1 text-sm font-extrabold text-indigo-950"
            >
              {renderBold(line.slice(4))}
            </h4>
          );
        }
        if (line.startsWith("#### ")) {
          return (
            <h5
              key={i}
              className="pt-2 text-xs font-extrabold uppercase tracking-wide text-indigo-700"
            >
              {renderBold(line.slice(5))}
            </h5>
          );
        }
        if (line.startsWith("- ") || line.startsWith("* ")) {
          return (
            <div key={i} className="flex items-start gap-2 pl-1">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
              <span>{renderBold(line.slice(2))}</span>
            </div>
          );
        }
        if (/^\d+\.\s+/.test(line)) {
          return (
            <div key={i} className="pl-1 font-medium text-slate-800">
              {renderBold(line)}
            </div>
          );
        }
        return <p key={i}>{renderBold(line)}</p>;
      })}
    </div>
  );
}

export function StrategyTab({
  project,
  onSaveProject,
  onProjectReplaced,
  onNewProjectCreated,
  onJumpToOfficeShelf,
  onShowToast,
}: StrategyTabProps) {
  // Upload & Analyze Document state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [docTitle, setDocTitle] = useState("");
  const [pastedText, setPastedText] = useState("");
  // Mặc định KHÔNG tự ý ghi đè Brief game hiện tại để tránh rò rỉ dữ liệu khi người dùng tải thử GDD của game khác!
  const [uploadTargetMode, setUploadTargetMode] = useState<
    "CURRENT_GAME" | "NEW_GAME_PROJECT"
  >("CURRENT_GAME");
  const [autoUpdateBrief, setAutoUpdateBrief] = useState(false);
  const [autoSpawnTasks, setAutoSpawnTasks] = useState(false);
  const [generatingVisualsDocId, setGeneratingVisualsDocId] = useState<
    string | null
  >(null);
  const [analyzingDoc, setAnalyzingDoc] = useState(false);
  const [uploadFeedback, setUploadFeedback] = useState<{
    type: "info" | "success" | "error";
    message: string;
  } | null>(null);
  const [spawningDocId, setSpawningDocId] = useState<string | null>(null);
  const [copiedDocId, setCopiedDocId] = useState<string | null>(null);
  const [expandedRawId, setExpandedRawId] = useState<string | null>(null);

  // Strategy form state
  const [campaignName, setCampaignName] = useState(project.campaignName);
  const [status, setStatus] = useState(project.status);
  const [riskReason, setRiskReason] = useState(project.riskReason || "");
  const [brief, setBrief] = useState(project.brief);
  const [targetAudience, setTargetAudience] = useState(project.targetAudience);
  const [keyMessage, setKeyMessage] = useState(project.keyMessage);
  const [budget, setBudget] = useState(project.budget);
  const [timeline, setTimeline] = useState(project.timeline);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setCampaignName(project.campaignName);
    setStatus(project.status);
    setRiskReason(project.riskReason || "");
    setBrief(project.brief);
    setTargetAudience(project.targetAudience);
    setKeyMessage(project.keyMessage);
    setBudget(project.budget);
    setTimeline(project.timeline);
  }, [project]);

  const runDocumentAnalysis = async (fileOverride?: File | null) => {
    const targetFile =
      fileOverride !== undefined ? fileOverride : selectedFile;
    if (!targetFile && !pastedText.trim()) {
      setUploadFeedback({
        type: "error",
        message:
          "Vui lòng chọn file tài liệu (.PDF, .DOCX, .TXT, .MD, .CSV, Ảnh) hoặc dán nội dung GDD.",
      });
      onShowToast("Vui lòng chọn file tài liệu hoặc dán nội dung GDD/Mô tả Game.");
      return;
    }

    setAnalyzingDoc(true);
    setUploadFeedback({
      type: "info",
      message:
        targetFile && targetFile.size > 3.2 * 1024 * 1024
          ? `📄 Đang bóc tách nhanh văn bản từ file lớn "${targetFile.name}" (${(
              targetFile.size /
              (1024 * 1024)
            ).toFixed(1)} MB) ngay trên trình duyệt...`
          : `🧠 AI đang tự động đọc & phân tích "${targetFile?.name || "tài liệu"}"...`,
    });
    onShowToast("🧠 AI đang đọc tài liệu & phân tích cơ chế Game của bạn...");
    try {
      let targetProjectId = project.id;

      // Nếu người dùng chọn "Tạo hẳn thành Dự Án Game Mới riêng từ file GDD này" -> cách ly 100% không trộn với game cũ!
      if (uploadTargetMode === "NEW_GAME_PROJECT" && targetFile) {
        const preparedPreview = await prepareDocumentForUpload(targetFile);
        const fdBrief = new FormData();
        fdBrief.append("clientFileName", preparedPreview.clientFileName);
        if (preparedPreview.uploadFile) {
          fdBrief.append("file", preparedPreview.uploadFile);
        }
        if (preparedPreview.clientExtractedText) {
          fdBrief.append(
            "clientExtractedText",
            preparedPreview.clientExtractedText
          );
        }
        const briefRes = await fetch("/api/documents/parse-brief", {
          method: "POST",
          body: fdBrief,
        });
        const briefData = await briefRes.json();
        const detectedName =
          briefData?.analysis?.detectedGameName ||
          targetFile.name.replace(/\.[^.]+$/, "");
        const launchRes = await fetch("/api/ai/launch-brief", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            gameName: detectedName,
            genre: briefData?.analysis?.detectedGenre || "Mobile Game",
            campaignName: `UA Launch — ${detectedName}`,
            coreGameplay:
              briefData?.analysis?.coreGameplay ||
              `Tài liệu GDD ${targetFile.name}`,
            targetAudience:
              briefData?.analysis?.targetAudience ||
              "Game thủ Mobile 18 - 35 tuổi tại VN & SEA",
            kpiGoal:
              briefData?.analysis?.kpiSuggestion ||
              "CPI < $0.65 · CTR > 4.5% · D7 ROAS > 42%",
            budget: "$25,000 / tháng",
          }),
        });
        const launchData = await launchRes.json();
        if (launchRes.ok && launchData.project) {
          targetProjectId = launchData.project.id;
          if (onNewProjectCreated) {
            onNewProjectCreated(launchData.project);
          }
        }
      }

      const fd = new FormData();
      fd.append("projectId", targetProjectId);

      if (targetFile) {
        const prepared = await prepareDocumentForUpload(targetFile);
        fd.append("clientFileName", prepared.clientFileName);
        fd.append("clientFileSize", String(prepared.clientFileSize));
        fd.append("clientFileType", prepared.clientFileType);
        if (prepared.uploadFile) {
          fd.append("file", prepared.uploadFile);
        }
        if (prepared.clientExtractedText) {
          fd.append("clientExtractedText", prepared.clientExtractedText);
          setUploadFeedback({
            type: "info",
            message: `🧠 Đã bóc tách ${prepared.clientExtractedText.length.toLocaleString(
              "vi-VN"
            )} ký tự từ "${prepared.clientFileName}" — AI đang lập chiến lược & tạo thẻ việc...`,
          });
        }
      }

      if (pastedText.trim()) fd.append("pastedText", pastedText.trim());
      if (docTitle.trim()) fd.append("docTitle", docTitle.trim());
      fd.append("autoUpdateBrief", String(autoUpdateBrief));
      fd.append("autoSpawnTasks", String(autoSpawnTasks));

      const res = await fetch("/api/documents", {
        method: "POST",
        body: fd,
      });
      const rawBody = await res.text();
      let data: any = {};
      try {
        data = JSON.parse(rawBody);
      } catch {
        throw new Error(
          `Máy chủ từ chối gói tải lên (HTTP ${res.status}). Hãy thử lại hoặc dán văn bản vào ô Ghi chú.`
        );
      }
      if (!res.ok) {
        throw new Error(
          data.error || `Lỗi phân tích tài liệu (HTTP ${res.status})`
        );
      }

      if (data.project) {
        onProjectReplaced(data.project);
      }
      setSelectedFile(null);
      setPastedText("");
      setDocTitle("");
      const successMsg = autoSpawnTasks
        ? `✅ Đã phân tích "${data.document?.fileName || "tài liệu"}", cập nhật Kho Tri Thức & tự tạo thẻ việc mới trên Kanban!`
        : `✅ Đã phân tích "${data.document?.fileName || "tài liệu"}" & nạp vào Kho Tri Thức cho 14 AI Agents!`;
      setUploadFeedback({ type: "success", message: successMsg });
      onShowToast(successMsg);
    } catch (err: any) {
      const msg = err?.message || "Không thể đọc tài liệu.";
      setUploadFeedback({ type: "error", message: `❌ ${msg}` });
      onShowToast(msg);
    } finally {
      setAnalyzingDoc(false);
    }
  };

  const handleUploadAndAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    await runDocumentAnalysis();
  };

  const handleSpawnTasksFromDoc = async (docId: string) => {
    setSpawningDocId(docId);
    try {
      const res = await fetch(`/api/documents/${docId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "spawn_tasks" }),
      });
      const data = await res.json();
      if (res.ok && data.project) {
        onProjectReplaced(data.project);
        onShowToast(
          `⚡ Đã đẩy ${data.createdCount} đầu việc từ tài liệu cho các nhân vật 3D bắt tay thực hiện!`
        );
      }
    } finally {
      setSpawningDocId(null);
    }
  };

  const handleDeleteDoc = async (docId: string) => {
    const res = await fetch(`/api/documents/${docId}`, { method: "DELETE" });
    const data = await res.json();
    if (res.ok && data.project) {
      onProjectReplaced(data.project);
      onShowToast("Đã xóa tài liệu khỏi Kho Tri Thức");
    }
  };

  const handleSubmitStrategy = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveProject(project.id, {
        campaignName,
        status,
        riskReason: status === "AT_RISK" ? riskReason : null,
        brief,
        targetAudience,
        keyMessage,
        budget,
        timeline,
      });
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2500);
    } finally {
      setSaving(false);
    }
  };

  const documents: GameDocumentDTO[] = project.documents || [];
  const strategyAgents = project.agents.filter((a) => a.zone === "STRATEGY");

  return (
    <div className="space-y-6">
      {/* =================================================================== */}
      {/* KHỐI 1: TẢI TÀI LIỆU GAME LÊN ĐỂ AI PHÂN TÍCH & NẠP KHO TRI THỨC    */}
      {/* =================================================================== */}
      <div className="rounded-2xl border-2 border-indigo-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <FileUp className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                📄 Tải Tài Liệu Game Lên Để AI Phân Tích (GDD · Pitch Deck · Patch Notes · Bảng Tướng)
              </h2>
              <p className="text-xs text-slate-500">
                Hỗ trợ <strong>.PDF, Word (.DOCX), .MD, .TXT, .CSV, .JSON và Ảnh chụp Gameplay</strong>. Toàn bộ 14 AI Agents sẽ dùng trực tiếp dữ liệu trong tài liệu này khi viết Hook 3s, ASO & dựng Quảng cáo!
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowPasteBox((v) => !v)}
            className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
          >
            {showPasteBox
              ? "Thu gọn ô dán văn bản"
              : "📋 Hoặc dán chữ từ Google Docs / Notion"}
          </button>
        </div>

        <form onSubmit={handleUploadAndAnalyze} className="mt-4 space-y-4">
          {/* Chế độ cách ly Dự án Game rõ ràng — chống ghi đè nhầm sang Game khác */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setUploadTargetMode("CURRENT_GAME")}
              className={`flex items-center gap-2 rounded-xl border p-3 text-left text-xs transition ${
                uploadTargetMode === "CURRENT_GAME"
                  ? "border-indigo-500 bg-indigo-50 font-bold text-indigo-950"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              <span>📎</span>
              <div>
                <div className="font-extrabold">
                  Bổ sung tài liệu cho &ldquo;{project.name}&rdquo;
                </div>
                <div className="text-[11px] font-normal text-slate-500">
                  Giữ nguyên tên & chiến lược của dự án hiện tại
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setUploadTargetMode("NEW_GAME_PROJECT")}
              className={`flex items-center gap-2 rounded-xl border p-3 text-left text-xs transition ${
                uploadTargetMode === "NEW_GAME_PROJECT"
                  ? "border-emerald-500 bg-emerald-50 font-bold text-emerald-950"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              <Rocket className="h-4 w-4 shrink-0 text-emerald-600" />
              <div>
                <div className="font-extrabold">
                  Tạo hẳn Dự Án Game Mới riêng từ File này
                </div>
                <div className="text-[11px] font-normal text-slate-500">
                  Khuyên dùng khi tải GDD của một tựa game mới khác!
                </div>
              </div>
            </button>
          </div>

          {/* File Drop / Picker Box */}
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-indigo-300 bg-indigo-50/40 px-6 py-6 text-center transition hover:border-indigo-500 hover:bg-indigo-50/80">
            <FileUp className="h-8 w-8 text-indigo-600" />
            <div className="mt-2 text-sm font-bold text-slate-900">
              {selectedFile
                ? `Đã chọn file: ${selectedFile.name} (${Math.max(
                    1,
                    Math.round(selectedFile.size / 1024)
                  )} KB)`
                : "Bấm để chọn File Tài Liệu Game từ máy tính của bạn"}
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Định dạng: PDF (.pdf), Word (.docx), Markdown (.md), Text (.txt), Excel/CSV (.csv), Ảnh Gameplay (.png, .jpg)
            </p>
            <input
              type="file"
              accept=".pdf,.docx,.txt,.md,.csv,.json,.png,.jpg,.jpeg,.webp"
              className="hidden"
              disabled={analyzingDoc}
              onChange={(e) => {
                const f = e.target.files?.[0] || null;
                e.target.value = "";
                if (!f) return;
                setSelectedFile(f);
                void runDocumentAnalysis(f);
              }}
            />
          </label>

          {uploadFeedback && (
            <div
              className={`rounded-xl border px-4 py-3 text-xs font-semibold ${
                uploadFeedback.type === "error"
                  ? "border-rose-200 bg-rose-50 text-rose-700"
                  : uploadFeedback.type === "success"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-indigo-200 bg-indigo-50 text-indigo-800"
              }`}
            >
              {uploadFeedback.message}
            </div>
          )}

          {/* Optional Paste Text Area */}
          {showPasteBox && (
            <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <input
                type="text"
                value={docTitle}
                onChange={(e) => setDocTitle(e.target.value)}
                placeholder="Tên tài liệu (VD: GDD Phiên bản Mùa Đông v2.5)..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-900"
              />
              <textarea
                rows={5}
                value={pastedText}
                onChange={(e) => setPastedText(e.target.value)}
                placeholder="Dán trực tiếp nội dung mô tả game, danh sách môn phái/tướng, kỹ năng, cốt truyện, sự kiện mở server hoặc bảng gói nạp IAP vào đây..."
                className="w-full rounded-lg border border-slate-300 bg-white p-3 text-xs leading-relaxed text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          )}

          {/* Automation Options & Submit */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-700">
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={autoUpdateBrief}
                  onChange={(e) => setAutoUpdateBrief(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                />
                <span>Tự cập nhật Brief & Key Message từ tài liệu</span>
              </label>

              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={autoSpawnTasks}
                  onChange={(e) => setAutoSpawnTasks(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                />
                <span>Tự sinh luôn thẻ việc Quảng cáo sang bảng Kanban</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={analyzingDoc}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-extrabold text-white shadow-md transition hover:bg-indigo-700 disabled:opacity-50"
            >
              <Sparkles className="h-4 w-4" />
              {analyzingDoc
                ? "AI đang đọc & phân tích tài liệu..."
                : "Phân Tích Tài Liệu Game Ngay"}
            </button>
          </div>
        </form>

        {/* Danh sách Tài liệu đã phân tích trong Kho Tri Thức */}
        {documents.length > 0 && (
          <div className="mt-6 space-y-4 border-t border-slate-200 pt-5">
            <h3 className="text-sm font-extrabold text-slate-900">
              📚 Kho Tri Thức Game Đã Nạp Cho 14 AI Agents ({documents.length} tài liệu)
            </h3>

            <div className="space-y-4">
              {documents.map((doc) => (
                <div
                  key={doc.id}
                  className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-3">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-100 text-xs font-black uppercase text-indigo-700">
                        {doc.fileType}
                      </span>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-bold text-slate-900">
                            {doc.fileName}
                          </h4>
                          {doc.fileUrl && (
                            <a
                              href={doc.fileUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-indigo-600 hover:underline"
                            >
                              File gốc
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500">
                          Đã trích xuất{" "}
                          <strong>
                            {doc.extractedText.length.toLocaleString("vi-VN")}
                          </strong>{" "}
                          ký tự · Đang cấp dữ liệu trực tiếp cho các Agent viết bài
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={async () => {
                          const ok = await copyToClipboard(doc.aiSummary);
                          if (ok) {
                            setCopiedDocId(doc.id);
                            setTimeout(() => setCopiedDocId(null), 2000);
                          }
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        {copiedDocId === doc.id ? "Đã Copy!" : "Copy Phân Tích"}
                      </button>

                      <button
                        type="button"
                        disabled={generatingVisualsDocId === doc.id}
                        onClick={async () => {
                          setGeneratingVisualsDocId(doc.id);
                          onShowToast(
                            "🎨 AI đang vẽ bộ 3 Ảnh Quảng Cáo Thật bám sát tài liệu GDD này..."
                          );
                          try {
                            const r = await fetch("/api/ai/auto-creatives", {
                              method: "POST",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({
                                projectId: project.id,
                                mode: "AUTO_PACK_3",
                                prompt: doc.extractedText.slice(0, 180),
                                aspectRatio: "9:16",
                              }),
                            });
                            const d = await r.json();
                            if (r.ok && d.project) {
                              onProjectReplaced(d.project);
                              onShowToast(
                                `✅ Đã vẽ xong ${d.createdCount} Ảnh Quảng Cáo Thật từ tài liệu "${doc.fileName}"!`
                              );
                              if (onJumpToOfficeShelf) onJumpToOfficeShelf();
                            }
                          } finally {
                            setGeneratingVisualsDocId(null);
                          }
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-indigo-600 to-fuchsia-600 px-3 py-1.5 text-xs font-extrabold text-white shadow-sm hover:opacity-95 disabled:opacity-50"
                      >
                        <ImagePlus className="h-3.5 w-3.5" />
                        {generatingVisualsDocId === doc.id
                          ? "Đang vẽ 3 ảnh..."
                          : "Vẽ Ngay 3 Ảnh Quảng Cáo Từ File Này"}
                      </button>

                      <button
                        type="button"
                        disabled={spawningDocId === doc.id}
                        onClick={() => handleSpawnTasksFromDoc(doc.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
                      >
                        <ListPlus className="h-3.5 w-3.5" />
                        {spawningDocId === doc.id
                          ? "Đang tạo..."
                          : "+ Sinh Việc Kanban"}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setExpandedRawId(
                            expandedRawId === doc.id ? null : doc.id
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        {expandedRawId === doc.id ? "Ẩn bản gốc" : "Xem chữ trích xuất"}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteDoc(doc.id)}
                        title="Xóa tài liệu"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Báo cáo Phân tích Marketing Game của AI (Hiển thị định dạng đẹp thay vì dấu ### thô) */}
                  <div className="mt-3 rounded-xl border border-indigo-100 bg-white p-4">
                    <FormattedMarkdownReport markdown={doc.aiSummary} />
                  </div>

                  {/* Văn bản gốc trích xuất từ PDF / DOCX */}
                  {expandedRawId === doc.id && (
                    <div className="mt-3 max-h-56 overflow-y-auto whitespace-pre-wrap rounded-xl bg-slate-900 p-3.5 font-mono text-[11px] text-slate-200">
                      {doc.extractedText}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* =================================================================== */}
      {/* KHỐI 2: FORM CHIẾN LƯỢC & BRIEF TỔNG THỂ CỦA DỰ ÁN                  */}
      {/* =================================================================== */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <form
          onSubmit={handleSubmitStrategy}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm xl:col-span-2"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <Compass className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Hồ Sơ Chiến Lược Quảng Bá — {project.name}
                </h2>
                <p className="text-xs text-slate-500">
                  Có thể chỉnh sửa thủ công hoặc tự động điền từ file tài liệu tải lên ở trên
                </p>
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-50"
            >
              {savedNotice ? (
                <>
                  <Check className="h-4 w-4" />
                  Đã lưu chiến lược
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  {saving ? "Đang lưu..." : "Lưu Chiến Lược"}
                </>
              )}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Tên đợt Chiến dịch Launch / LiveOps
              </label>
              <input
                type="text"
                required
                value={campaignName}
                onChange={(e) => setCampaignName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Trạng thái chiến dịch UA
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              >
                <option value="RUNNING">UA Đang chạy ổn định</option>
                <option value="AT_RISK">
                  Bão hòa Creative / Rủi ro (Cần can thiệp)
                </option>
              </select>
            </div>
          </div>

          {status === "AT_RISK" && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-amber-800">
                Ghi chú cảnh báo rủi ro hiển thị trên Trạm Hologram 3D
              </label>
              <input
                type="text"
                value={riskReason}
                onChange={(e) => setRiskReason(e.target.value)}
                className="w-full rounded-lg border border-amber-300 bg-amber-50/50 px-3 py-2 text-sm text-slate-900 focus:border-amber-500 focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Brief Tổng Thể & Điểm Nhấn Gameplay Cốt Lõi
            </label>
            <textarea
              rows={3}
              value={brief}
              onChange={(e) => setBrief(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Chân Dung Tệp Game Thủ Mục Tiêu
            </label>
            <textarea
              rows={2}
              value={targetAudience}
              onChange={(e) => setTargetAudience(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Thông Điệp Quảng Bá Chủ Đạo (Key Message)
            </label>
            <input
              type="text"
              value={keyMessage}
              onChange={(e) => setKeyMessage(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Khung thời gian triển khai
              </label>
              <input
                type="text"
                value={timeline}
                onChange={(e) => setTimeline(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>
        </form>

        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-indigo-600" />
              <h3 className="text-sm font-bold text-slate-900">
                Nhân Sự Phòng Chiến Lược UA
              </h3>
            </div>
            <div className="mt-3 space-y-3">
              {strategyAgents.map((a) => (
                <div
                  key={a.id}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-3"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold text-white"
                      style={{ backgroundColor: a.avatarColor }}
                    >
                      {a.name[0]}
                    </span>
                    <div>
                      <div className="text-xs font-bold text-slate-900">
                        {a.role}
                      </div>
                      <div className="text-[11px] text-slate-500">{a.name}</div>
                    </div>
                  </div>
                  <p className="mt-2 text-xs text-slate-600">
                    {a.statusDetail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
