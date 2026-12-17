"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  FlaskConical,
  KeyRound,
  Save,
  X,
} from "lucide-react";

interface AISettingsModalProps {
  open: boolean;
  onClose: () => void;
  onUpdated: (hasCustomKey: boolean) => void;
}

export function AISettingsModal({
  open,
  onClose,
  onUpdated,
}: AISettingsModalProps) {
  const [provider, setProvider] = useState("auto");
  const [geminiApiKey, setGeminiApiKey] = useState("");
  const [hasGeminiKey, setHasGeminiKey] = useState(false);
  const [geminiTextModel, setGeminiTextModel] = useState("gemini-2.5-flash");
  const [geminiImageModel, setGeminiImageModel] = useState(
    "gemini-nano-banana-2.1"
  );

  const [openaiBaseUrl, setOpenaiBaseUrl] = useState(
    "https://api.groq.com/openai/v1"
  );
  const [openaiApiKey, setOpenaiApiKey] = useState("");
  const [hasOpenaiKey, setHasOpenaiKey] = useState(false);
  const [openaiTextModel, setOpenaiTextModel] = useState(
    "llama-3.3-70b-versatile"
  );

  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    msg: string;
  } | null>(null);

  useEffect(() => {
    if (!open) return;
    setTestResult(null);
    fetch("/api/ai/settings")
      .then((r) => r.json())
      .then((d) => {
        if (d.provider) setProvider(d.provider);
        setHasGeminiKey(Boolean(d.hasGeminiKey));
        setGeminiApiKey(d.geminiKeyMasked || "");
        if (d.geminiTextModel) setGeminiTextModel(d.geminiTextModel);
        if (d.geminiImageModel) setGeminiImageModel(d.geminiImageModel);
        if (d.openaiBaseUrl) setOpenaiBaseUrl(d.openaiBaseUrl);
        setHasOpenaiKey(Boolean(d.hasOpenaiKey));
        setOpenaiApiKey(d.openaiKeyMasked || "");
        if (d.openaiTextModel) setOpenaiTextModel(d.openaiTextModel);
      })
      .catch(() => {});
  }, [open]);

  if (!open) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setTestResult(null);
    try {
      const res = await fetch("/api/ai/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider,
          geminiApiKey,
          geminiTextModel,
          geminiImageModel,
          openaiBaseUrl,
          openaiApiKey,
          openaiTextModel,
        }),
      });
      const d = await res.json();
      if (res.ok) {
        setHasGeminiKey(Boolean(d.hasGeminiKey));
        setHasOpenaiKey(Boolean(d.hasOpenaiKey));
        onUpdated(Boolean(d.hasGeminiKey || d.hasOpenaiKey));
        setTestResult({
          ok: true,
          msg: "Đã lưu cấu hình AI Engine thành công! Bấm 'Test Sinh Thử' để kiểm tra phản hồi thực tế.",
        });
      } else {
        setTestResult({ ok: false, msg: d.error || "Lỗi lưu cấu hình." });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleTestLive = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      // Lưu trước nếu người dùng vừa dán key mới chưa bấm lưu
      await fetch("/api/ai/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider,
          geminiApiKey,
          geminiTextModel,
          geminiImageModel,
          openaiBaseUrl,
          openaiApiKey,
          openaiTextModel,
        }),
      });

      const res = await fetch("/api/ai/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "test" }),
      });
      const d = await res.json();
      if (res.ok && d.ok) {
        onUpdated(Boolean(hasGeminiKey || hasOpenaiKey || !geminiApiKey.includes("••••") && geminiApiKey.trim()));
        setTestResult({
          ok: true,
          msg: `[${d.providerUsed}] Phản hồi thật: "${d.sampleOutput}"`,
        });
      } else {
        setTestResult({
          ok: false,
          msg: d.error || "Không thể gọi AI. Kiểm tra lại API Key.",
        });
      }
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-900 px-6 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold">
                Cấu Hình AI Engine Thực Chiến (Text LLM & Tạo Ảnh Thật)
              </h3>
              <p className="text-[11px] text-slate-300">
                Mặc định chạy sẵn Cloud AI miễn phí (Flux + GPT-5.4-Nano). Gắn thêm Gemini hoặc Groq Key để chạy tốc độ cao không giới hạn!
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

        <form
          onSubmit={handleSave}
          className="flex-1 space-y-4 overflow-y-auto p-6"
        >
          {/* HƯỚNG DẪN 30 GIÂY LẤY GEMINI KEY MIỄN PHÍ + CHẾ ĐỘ BROWSER AI */}
          <div className="rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50 via-teal-50 to-cyan-50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-extrabold text-white">
                ✓ ĐANG BẬT SẴN: AI Phân Tích Brief Thực Chiến (Không cần Key)
              </span>
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-extrabold text-white shadow-sm hover:bg-indigo-500"
              >
                ⚡ Mở Google AI Studio Lấy Key Miễn Phí (30 giây)
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
            <ol className="mt-2.5 grid grid-cols-1 gap-2 text-[11px] text-slate-700 sm:grid-cols-3">
              <li className="rounded-xl bg-white/85 p-2.5 shadow-sm">
                <b className="text-indigo-700">Bước 1:</b> Bấm nút mở{" "}
                <b>Google AI Studio</b> ở góc phải và đăng nhập Gmail của bạn.
              </li>
              <li className="rounded-xl bg-white/85 p-2.5 shadow-sm">
                <b className="text-indigo-700">Bước 2:</b> Bấm{" "}
                <b>Create API Key</b> (Miễn phí 100%, không cần thẻ Visa).
              </li>
              <li className="rounded-xl bg-white/85 p-2.5 shadow-sm">
                <b className="text-indigo-700">Bước 3:</b> Copy mã{" "}
                <code>AIzaSy...</code> dán vào ô bên dưới → Mở khóa AI đọc ảnh thật & vẽ không giới hạn!
              </li>
            </ol>
          </div>

          {/* Google Gemini 2.5 Flash + Nano Banana */}
          <div className="space-y-3 rounded-2xl border border-indigo-200 bg-indigo-50/40 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-extrabold text-indigo-950">
                  1. Google Gemini 4 & Nano Banana Image (Khuyên dùng)
                </span>
                {hasGeminiKey && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                    <CheckCircle2 className="h-3 w-3" />
                    Đã gắn Key
                  </span>
                )}
              </div>
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:underline"
              >
                Lấy Gemini API Key miễn phí
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                GEMINI_API_KEY (Chỉ lưu cục bộ trên máy tính của bạn)
              </label>
              <input
                type="password"
                value={geminiApiKey}
                onChange={(e) => setGeminiApiKey(e.target.value)}
                placeholder="AIzaSy..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Model Sinh Nội Dung / Kịch Bản
                </label>
                <select
                  value={geminiTextModel}
                  onChange={(e) => setGeminiTextModel(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900"
                >
                  <option value="gemini-2.5-flash">
                    gemini-2.5-flash (Chuẩn Google AI Studio Miễn Phí · Đọc ảnh & Viết cực nhanh)
                  </option>
                  <option value="gemini-4-hydrogen">
                    gemini-4-hydrogen (Cân bằng & Nhanh)
                  </option>
                  <option value="gemini-4-neon">
                    gemini-4-neon (Thông minh cao cấp)
                  </option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Model Vẽ Ảnh Creative
                </label>
                <select
                  value={geminiImageModel}
                  onChange={(e) => setGeminiImageModel(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900"
                >
                  <option value="gemini-nano-banana-2.1">
                    gemini-nano-banana-2.1 (Nano Banana 2.1)
                  </option>
                  <option value="gemini-3.1-flash-lite-image">
                    gemini-3.1-flash-lite-image (Nhanh & Nhẹ)
                  </option>
                  <option value="gemini-nano-banana-3">
                    gemini-nano-banana-3 (Paid Tier · 2K/4K)
                  </option>
                </select>
              </div>
            </div>
          </div>

          {/* OpenAI Compatible: Groq / OpenRouter / Ollama */}
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-slate-900">
                2. Tùy chọn thêm: Groq / OpenAI / OpenRouter / Ollama Local
              </span>
              <a
                href="https://console.groq.com/keys"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:underline"
              >
                Lấy Groq Key miễn phí
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Base URL
                </label>
                <input
                  type="text"
                  value={openaiBaseUrl}
                  onChange={(e) => setOpenaiBaseUrl(e.target.value)}
                  placeholder="https://api.groq.com/openai/v1"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Tên Model
                </label>
                <input
                  type="text"
                  value={openaiTextModel}
                  onChange={(e) => setOpenaiTextModel(e.target.value)}
                  placeholder="llama-3.3-70b-versatile"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                API Key (Để trống nếu dùng Ollama Local `http://127.0.0.1:11434/v1`)
              </label>
              <input
                type="password"
                value={openaiApiKey}
                onChange={(e) => setOpenaiApiKey(e.target.value)}
                placeholder="gsk_... hoặc sk-..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-900"
              />
            </div>
          </div>

          {testResult && (
            <div
              className={`rounded-xl border p-3 text-xs font-medium ${
                testResult.ok
                  ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                  : "border-rose-300 bg-rose-50 text-rose-900"
              }`}
            >
              {testResult.msg}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4">
            <button
              type="button"
              disabled={testing}
              onClick={handleTestLive}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
            >
              <FlaskConical className="h-4 w-4" />
              {testing ? "Đang gọi AI thật..." : "Test Sinh Thử AI Ngay"}
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Đóng
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
              >
                <Save className="h-4 w-4" />
                {saving ? "Đang lưu..." : "Lưu Cấu Hình AI"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
