"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  CheckCircle2,
  Copy,
  Download,
  Eraser,
  FileSpreadsheet,
  FileUp,
  ImagePlus,
  Link2,
  PlugZap,
  RefreshCw,
  Rocket,
  Send,
  ShieldAlert,
} from "lucide-react";
import { ProjectDTO } from "@/types/office";
import { isTrueVisualCreativeTask } from "../QuickCreativeBar";
import { AnalyticsTab } from "./AnalyticsTab";
import {
  AdPlatformExport,
  buildAdCampaignPlan,
  CampaignObjectiveKey,
  downloadSampleAdsReportCSV,
  exportGoogleUACBulkCSV,
  exportMetaAdsBulkCSV,
  exportTikTokAdsBulkCSV,
} from "@/lib/ad-campaign-exporter";
import { copyToClipboard } from "@/lib/export-utils";

interface AdOpsCenterTabProps {
  project: ProjectDTO;
  onProjectUpdated: (project: ProjectDTO) => void;
  onShowToast: (msg: string) => void;
  onJumpToAnalytics?: () => void;
  onJumpToCreateVisuals?: () => void;
}

export function AdOpsCenterTab({
  project,
  onProjectUpdated,
  onShowToast,
  onJumpToCreateVisuals,
}: AdOpsCenterTabProps) {
  const [subTab, setSubTab] = useState<
    "CAMPAIGN_BUILDER" | "REAL_CONNECTIONS" | "ROAS_CHARTS"
  >("CAMPAIGN_BUILDER");

  // =========================================================================
  // STATE 1: KẾT NỐI API THẬT & NẠP FILE CSV SỐ LIỆU ADS MANAGER
  // =========================================================================
  const metaConn = project.adConnections?.find((c) => c.platform === "META");
  const tiktokConn = project.adConnections?.find(
    (c) => c.platform === "TIKTOK"
  );
  const sheetConn = project.adConnections?.find(
    (c) => c.platform === "GOOGLE_SHEET"
  );
  const webhookConn = project.adConnections?.find(
    (c) => c.platform === "WEBHOOK"
  );

  const [metaActId, setMetaActId] = useState(metaConn?.accountId || "");
  const [metaToken, setMetaToken] = useState(
    metaConn?.hasToken ? "••••••••••••" : ""
  );
  const [ttAdvId, setTtAdvId] = useState(tiktokConn?.accountId || "");
  const [ttToken, setTtToken] = useState(
    tiktokConn?.hasToken ? "••••••••••••" : ""
  );
  const [sheetUrl, setSheetUrl] = useState(sheetConn?.syncUrl || "");
  const [webhookUrl, setWebhookUrl] = useState(webhookConn?.syncUrl || "");

  const [csvChannel, setCsvChannel] = useState("Meta Reels");
  const [wipeDemoOnImport, setWipeDemoOnImport] = useState(true);
  const [importingCsv, setImportingCsv] = useState(false);
  const [syncingPlatform, setSyncingPlatform] = useState<string | null>(null);
  const [clearingDemo, setClearingDemo] = useState(false);

  // =========================================================================
  // STATE 2: TRÌNH DỰNG & XUẤT GÓI SET CAMPAIGN ADS (META / TIKTOK / GOOGLE)
  // =========================================================================
  const [platform, setPlatform] = useState<AdPlatformExport>("META");
  const [objective, setObjective] =
    useState<CampaignObjectiveKey>("APP_INSTALLS");
  const [dailyBudget, setDailyBudget] = useState<number>(200);
  const [currency, setCurrency] = useState<"USD" | "VND">("USD");
  const [targetCpi, setTargetCpi] = useState<number>(0.68);
  const [countries, setCountries] = useState("VN,TH,ID,PH");
  const [ageMin, setAgeMin] = useState(18);
  const [ageMax, setAgeMax] = useState(38);
  const [os, setOs] = useState<"ALL" | "ANDROID" | "IOS">("ALL");
  const [storeUrl, setStoreUrl] = useState(
    project.androidStoreUrl ||
      project.iosStoreUrl ||
      `https://play.google.com/store/apps/details?id=com.studio.${project.slug.replace(
        /-/g,
        ""
      )}`
  );

  // CHỈ LẤY ĐÚNG CÁC MẪU CREATIVE CÓ HÌNH ẢNH THẬT CỦA GAME NÀY (Loại bỏ 100% việc nội bộ không ảnh & ảnh proxy đối thủ!)
  const visualCreativeTasks = useMemo(
    () => project.tasks.filter(isTrueVisualCreativeTask),
    [project.tasks]
  );

  const defaultTaskIds = useMemo(() => {
    const approvedFirst = [
      ...visualCreativeTasks.filter(
        (t) => t.column === "SCHEDULED" || t.column === "PUBLISHED"
      ),
      ...visualCreativeTasks.filter(
        (t) => t.column !== "SCHEDULED" && t.column !== "PUBLISHED"
      ),
    ];
    return approvedFirst.slice(0, 4).map((t) => t.id);
  }, [visualCreativeTasks]);

  const [selectedTaskIds, setSelectedTaskIds] =
    useState<string[]>(defaultTaskIds);

  useEffect(() => {
    setSelectedTaskIds(defaultTaskIds);
  }, [project.id, defaultTaskIds]);

  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [pushingWebhook, setPushingWebhook] = useState(false);

  const selectedTasks = visualCreativeTasks.filter((t) =>
    selectedTaskIds.includes(t.id)
  );

  const campaignPlan = useMemo(
    () =>
      buildAdCampaignPlan(project, selectedTasks, {
        platform,
        objective,
        dailyBudget,
        currency,
        targetCpi,
        countries,
        ageMin,
        ageMax,
        os,
        storeUrl,
      }),
    [
      project,
      selectedTasks,
      platform,
      objective,
      dailyBudget,
      currency,
      targetCpi,
      countries,
      ageMin,
      ageMax,
      os,
      storeUrl,
    ]
  );

  const handleCopyField = async (key: string, val: string) => {
    const ok = await copyToClipboard(val);
    if (ok) {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((c) => (c === key ? null : c)), 1800);
    }
  };

  // Xóa sạch 100% số liệu giả/demo
  const handleClearDemoData = async () => {
    setClearingDemo(true);
    try {
      const res = await fetch("/api/ads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "clear_demo",
          projectId: project.id,
        }),
      });
      const d = await res.json();
      if (res.ok && d.project) {
        onProjectUpdated(d.project);
        onShowToast(
          "🧹 Đã xóa sạch 100% số liệu mẫu! Dự án hiện chỉ nhận số liệu thật từ bạn."
        );
      }
    } finally {
      setClearingDemo(false);
    }
  };

  // Nạp file CSV báo cáo thật từ Meta / TikTok / Google Ads Manager
  const handleUploadRealCSV = async (file: File) => {
    setImportingCsv(true);
    try {
      const fd = new FormData();
      fd.append("projectId", project.id);
      fd.append("defaultChannel", csvChannel);
      fd.append("wipeDemoFirst", String(wipeDemoOnImport));
      fd.append("file", file);

      const res = await fetch("/api/ads", {
        method: "POST",
        body: fd,
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Lỗi đọc file CSV");

      if (d.project) {
        onProjectUpdated(d.project);
        onShowToast(
          `✅ Đã nạp thành công ${d.importedRows} dòng số liệu THẬT vào Telemetry & ROAS!`
        );
      }
    } catch (err: any) {
      onShowToast(err?.message || "Không thể đọc file CSV.");
    } finally {
      setImportingCsv(false);
    }
  };

  // Đồng bộ API trực tiếp (Meta / TikTok / Google Sheet / Webhook)
  const handleSyncPlatform = async (
    plat: "META" | "TIKTOK" | "GOOGLE_SHEET" | "WEBHOOK"
  ) => {
    setSyncingPlatform(plat);
    try {
      const payload =
        plat === "META"
          ? { accountId: metaActId, accessToken: metaToken }
          : plat === "TIKTOK"
          ? { accountId: ttAdvId, accessToken: ttToken }
          : plat === "GOOGLE_SHEET"
          ? { syncUrl: sheetUrl }
          : { syncUrl: webhookUrl };

      const res = await fetch("/api/ads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "connect_and_sync",
          projectId: project.id,
          platform: plat,
          ...payload,
        }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Lỗi đồng bộ API");
      if (d.project) {
        onProjectUpdated(d.project);
        onShowToast(
          plat === "WEBHOOK"
            ? "✅ Đã lưu cấu hình Webhook n8n / Make.com!"
            : `✅ Đã kết nối & đồng bộ ${d.syncedRows ?? 0} dòng số liệu thật từ ${plat}!`
        );
      }
    } catch (err: any) {
      onShowToast(err?.message || "Kết nối thất bại.");
    } finally {
      setSyncingPlatform(null);
    }
  };

  const handlePushCampaignWebhook = async () => {
    setPushingWebhook(true);
    try {
      const res = await fetch("/api/ads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "push_webhook",
          projectId: project.id,
          webhookUrl,
          campaignPayload: campaignPlan,
        }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Lỗi bắn Webhook");
      onShowToast("🚀 Đã bắn toàn bộ cấu trúc Campaign sang Webhook thành công!");
    } catch (err: any) {
      onShowToast(err?.message || "Chưa kết nối được Webhook.");
    } finally {
      setPushingWebhook(false);
    }
  };

  const isDemoData = !project.dataSource || project.dataSource === "DEMO";

  return (
    <div className="space-y-5">
      {/* Top Mode Switcher & Data Authenticity Status Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab("CAMPAIGN_BUILDER")}
            className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
              subTab === "CAMPAIGN_BUILDER"
                ? "bg-indigo-600 text-white shadow-sm"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            <Rocket className="h-4 w-4" />
            1. Dựng & Xuất Gói Đi Set Camp
          </button>

          <button
            type="button"
            onClick={() => setSubTab("REAL_CONNECTIONS")}
            className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
              subTab === "REAL_CONNECTIONS"
                ? "bg-emerald-600 text-white shadow-sm"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            <PlugZap className="h-4 w-4" />
            2. Kết Nối API & Nạp CSV Thật
          </button>

          <button
            type="button"
            onClick={() => setSubTab("ROAS_CHARTS")}
            className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
              subTab === "ROAS_CHARTS"
                ? "bg-violet-600 text-white shadow-sm"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            <BarChart3 className="h-4 w-4" />
            3. Biểu Đồ Chi Tiêu, CPI & ROAS D7
          </button>
        </div>

        {/* Badge Nguồn Dữ Liệu Hiện Tại */}
        <div className="flex flex-wrap items-center gap-2">
          {isDemoData ? (
            <>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
                <ShieldAlert className="h-3.5 w-3.5 text-amber-600" />
                Đang hiển thị Số liệu Mẫu (Demo)
              </span>
              <button
                type="button"
                disabled={clearingDemo}
                onClick={handleClearDemoData}
                className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
              >
                <Eraser className="h-3.5 w-3.5" />
                {clearingDemo ? "Đang xóa..." : "Xóa sạch số liệu giả"}
              </button>
            </>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              Chế độ 100% Dữ Liệu Thật ({project.dataSource})
            </span>
          )}
        </div>
      </div>

      {/* =================================================================== */}
      {/* TAB CON 1: TRÌNH DỰNG & XUẤT GÓI ĐI SET CAMPAIGN ADS THẬT            */}
      {/* =================================================================== */}
      {subTab === "CAMPAIGN_BUILDER" && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          {/* Cột trái (4 cols): Cấu hình thông số Set Camp */}
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-4">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                🎯 Cấu Hình Chiến Dịch Quảng Cáo Thực Tế
              </h3>
              <p className="text-xs text-slate-500">
                Chọn kênh, ngân sách, giá thầu CPI & các bài Creative để xuất file Bulk Import hoặc Copy từng ô đi set tay.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1 text-xs font-bold">
              {(
                [
                  { k: "META", label: "📘 Meta Ads" },
                  { k: "TIKTOK", label: "🎵 TikTok Ads" },
                  { k: "GOOGLE_UAC", label: "🔍 Google UAC" },
                ] as { k: AdPlatformExport; label: string }[]
              ).map((p) => (
                <button
                  key={p.k}
                  type="button"
                  onClick={() => setPlatform(p.k)}
                  className={`rounded-lg py-2 transition ${
                    platform === p.k
                      ? "bg-white text-indigo-700 shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Link Tải Game (App Store / Google Play / Landing Page)
              </label>
              <input
                type="text"
                value={storeUrl}
                onChange={(e) => setStoreUrl(e.target.value)}
                placeholder="https://play.google.com/store/apps/details?id=..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Mục tiêu Tối ưu Thuật toán (Optimization Goal)
              </label>
              <select
                value={objective}
                onChange={(e) =>
                  setObjective(e.target.value as CampaignObjectiveKey)
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900"
              >
                <option value="APP_INSTALLS">
                  App Installs — Tối ưu lượt cài đặt (MAI / CPI thấp nhất)
                </option>
                <option value="AEO_PURCHASE">
                  App Event (AEO) — Tối ưu người chơi Nạp tiền IAP
                </option>
                <option value="VALUE_ROAS">
                  Value Optimization — Tối ưu hoàn vốn tROAS D7
                </option>
              </select>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Ngân sách/ngày
                </label>
                <input
                  type="number"
                  min={1}
                  value={dailyBudget}
                  onChange={(e) => setDailyBudget(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-bold text-slate-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Đơn vị tiền
                </label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as "USD" | "VND")}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-900"
                >
                  <option value="USD">USD ($)</option>
                  <option value="VND">VNĐ (₫)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Trần Bid CPI/CPA
                </label>
                <input
                  type="number"
                  step="0.05"
                  min={0.05}
                  value={targetCpi}
                  onChange={(e) => setTargetCpi(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-bold text-slate-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Mã Quốc gia
                </label>
                <input
                  type="text"
                  value={countries}
                  onChange={(e) => setCountries(e.target.value.toUpperCase())}
                  placeholder="VN,TH,ID"
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Độ tuổi
                </label>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    value={ageMin}
                    onChange={(e) => setAgeMin(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs text-slate-900"
                  />
                  <span>-</span>
                  <input
                    type="number"
                    value={ageMax}
                    onChange={(e) => setAgeMax(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs text-slate-900"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Hệ điều hành
                </label>
                <select
                  value={os}
                  onChange={(e) => setOs(e.target.value as any)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-semibold text-slate-900"
                >
                  <option value="ALL">Android + iOS</option>
                  <option value="ANDROID">Chỉ Android</option>
                  <option value="IOS">Chỉ iOS</option>
                </select>
              </div>
            </div>

            {/* Chọn các mẫu Creative CÓ ẢNH THẬT đưa vào Camp */}
            <div className="border-t border-slate-100 pt-3">
              <div className="mb-2 flex items-center justify-between text-xs font-bold text-slate-700">
                <span>
                  Chọn Ảnh Creative đưa vào Camp ({selectedTasks.length}/
                  {visualCreativeTasks.length} ảnh):
                </span>
                {onJumpToCreateVisuals && (
                  <button
                    type="button"
                    onClick={onJumpToCreateVisuals}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 hover:underline"
                  >
                    <ImagePlus className="h-3 w-3" />+ Tạo thêm ảnh
                  </button>
                )}
              </div>

              {visualCreativeTasks.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-center text-xs text-slate-500">
                  Dự án chưa có mẫu Ảnh Creative nào. Hãy bấm{" "}
                  <strong>+ Tạo thêm ảnh</strong> để vẽ bộ 3 ảnh trước khi xuất Camp!
                </div>
              ) : (
                <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                  {visualCreativeTasks.map((t) => {
                    const checked = selectedTaskIds.includes(t.id);
                    const isApproved =
                      t.column === "SCHEDULED" || t.column === "PUBLISHED";
                    return (
                      <label
                        key={t.id}
                        className={`flex cursor-pointer items-center gap-2.5 rounded-xl border p-2 text-xs transition ${
                          checked
                            ? "border-indigo-400 bg-indigo-50/70 shadow-sm"
                            : "border-slate-200 bg-slate-50/50 hover:bg-white"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedTaskIds((prev) => [...prev, t.id]);
                            } else {
                              setSelectedTaskIds((prev) =>
                                prev.filter((id) => id !== t.id)
                              );
                            }
                          }}
                          className="h-4 w-4 shrink-0 rounded border-slate-300 text-indigo-600"
                        />
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={t.imageUrl!}
                          alt={t.title}
                          className="h-14 w-10 shrink-0 rounded-lg border border-slate-200 object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1 text-[10px]">
                            <span className="font-bold text-indigo-600">
                              {t.channel}
                            </span>
                            {isApproved && (
                              <span className="rounded bg-emerald-100 px-1.5 py-0.2 font-bold text-emerald-800">
                                ✓ Đã duyệt
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 line-clamp-2 font-semibold text-slate-900">
                            {t.title.replace(/^\[.*?\]\s*/, "")}
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Cột phải (8 cols): Xuất File Bulk Import CSV & Bảng Copy-Paste Đi Set Camp Tay */}
          <div className="space-y-4 xl:col-span-8">
            {/* Thanh Xuất File Bulk Import 1 Chạm */}
            <div className="rounded-2xl border border-indigo-200 bg-slate-900 p-5 text-white shadow-lg">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-cyan-300">
                    Sẵn Sàng Xuất Ra Trình Quản Lý Quảng Cáo
                  </div>
                  <h3 className="mt-0.5 font-mono text-sm font-extrabold text-white">
                    {campaignPlan.campaignName}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-300">
                    3 Nhóm Quảng Cáo (Ad Sets) × {selectedTasks.length || 3} Mẫu Creative · Ngân sách:{" "}
                    <strong>
                      {campaignPlan.totalDailyBudget.toLocaleString("vi-VN")}{" "}
                      {campaignPlan.currency}/ngày
                    </strong>{" "}
                    · Trần Bid: <strong>{campaignPlan.targetCpi} {campaignPlan.currency}</strong>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    handleCopyField("camp_name", campaignPlan.campaignName)
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-bold text-cyan-300 hover:bg-slate-700"
                >
                  <Copy className="h-3.5 w-3.5" />
                  {copiedKey === "camp_name" ? "Đã Copy!" : "Copy Tên Camp"}
                </button>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2.5 border-t border-slate-800 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    exportMetaAdsBulkCSV(campaignPlan, {
                      platform: "META",
                      objective,
                      dailyBudget,
                      currency,
                      targetCpi,
                      countries,
                      ageMin,
                      ageMax,
                      os,
                      storeUrl,
                    });
                    onShowToast(
                      "📘 Đã tải File CSV Bulk Import chuẩn Meta Ads Manager (Vào Ads Manager -> Import Ads -> Chọn file)!"
                    );
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-extrabold text-white shadow hover:bg-blue-500"
                >
                  <FileSpreadsheet className="h-4 w-4" />
                  Tải CSV Import Meta Ads
                </button>

                <button
                  type="button"
                  onClick={() => {
                    exportTikTokAdsBulkCSV(campaignPlan, {
                      platform: "TIKTOK",
                      objective,
                      dailyBudget,
                      currency,
                      targetCpi,
                      countries,
                      ageMin,
                      ageMax,
                      os,
                      storeUrl,
                    });
                    onShowToast(
                      "🎵 Đã tải File CSV Bulk Import chuẩn TikTok Ads Manager!"
                    );
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/50 bg-slate-950 px-4 py-2.5 text-xs font-extrabold text-cyan-300 shadow hover:bg-slate-800"
                >
                  <FileSpreadsheet className="h-4 w-4" />
                  Tải CSV Import TikTok Ads
                </button>

                <button
                  type="button"
                  onClick={() => {
                    exportGoogleUACBulkCSV(campaignPlan, {
                      platform: "GOOGLE_UAC",
                      objective,
                      dailyBudget,
                      currency,
                      targetCpi,
                      countries,
                      ageMin,
                      ageMax,
                      os,
                      storeUrl,
                    });
                    onShowToast(
                      "🔍 Đã tải File CSV Import chuẩn Google Ads Editor (App Campaigns)!"
                    );
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-extrabold text-white shadow hover:bg-emerald-500"
                >
                  <FileSpreadsheet className="h-4 w-4" />
                  Tải CSV Google Ads Editor (UAC)
                </button>

                {webhookUrl && (
                  <button
                    type="button"
                    disabled={pushingWebhook}
                    onClick={handlePushCampaignWebhook}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2.5 text-xs font-extrabold text-slate-950 hover:bg-amber-400 disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Bắn qua Webhook
                  </button>
                )}
              </div>
            </div>

            {/* Bảng Cheat-Sheet Copy-Paste Đi Set Camp Tay Siêu Nhanh */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-extrabold text-slate-900">
                  📋 Bảng Copy Nhanh Từng Ô Để Tự Tay Đi Set Campaign (Đã kiểm tra giới hạn ký tự & gắn UTM)
                </h4>
              </div>

              {campaignPlan.adSets.map((as, asIdx) => (
                <div
                  key={as.adSetName}
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-md bg-indigo-100 px-2 py-0.5 text-[10px] font-black text-indigo-800">
                          NHÓM AD SET #{asIdx + 1}
                        </span>
                        <span className="font-mono text-xs font-extrabold text-slate-900">
                          {as.adSetName}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">
                        Targeting: <strong>{as.targetingSummary}</strong> · Ngân sách nhóm:{" "}
                        <strong className="text-emerald-700">
                          {as.dailyBudgetShare.toLocaleString("vi-VN")}{" "}
                          {campaignPlan.currency}/ngày
                        </strong>
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleCopyField(as.adSetName, as.adSetName)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100"
                    >
                      <Copy className="h-3 w-3" />
                      {copiedKey === as.adSetName ? "Đã Copy!" : "Copy Tên Nhóm"}
                    </button>
                  </div>

                  {/* Danh sách từng Ad bên trong Ad Set */}
                  <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                    {as.ads.map((ad) => {
                      const uKey = `${as.adSetName}_${ad.adName}`;
                      return (
                        <div
                          key={uKey}
                          className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate font-mono font-bold text-indigo-700">
                              {ad.adName}
                            </span>
                            <div className="flex items-center gap-1">
                              {ad.imageUrl && (
                                <a
                                  href={ad.imageUrl}
                                  download={ad.imageFileName}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 hover:bg-emerald-200"
                                >
                                  <Download className="h-3 w-3" />
                                  Ảnh
                                </a>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  handleCopyField(`${uKey}_name`, ad.adName)
                                }
                                className="rounded border border-slate-300 bg-white px-2 py-0.5 text-[10px] font-bold text-slate-700 hover:bg-slate-100"
                              >
                                {copiedKey === `${uKey}_name`
                                  ? "Copied"
                                  : "Tên Ad"}
                              </button>
                            </div>
                          </div>

                          {/* Headline */}
                          <div className="rounded-lg border border-slate-200 bg-white p-2">
                            <div className="flex items-center justify-between text-[10px] text-slate-500">
                              <span>
                                Tiêu đề (Headline · {ad.headline.length} ký tự)
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  handleCopyField(`${uKey}_hl`, ad.headline)
                                }
                                className="font-bold text-indigo-600 hover:underline"
                              >
                                {copiedKey === `${uKey}_hl`
                                  ? "✓ Đã Copy"
                                  : "Copy"}
                              </button>
                            </div>
                            <div className="mt-0.5 font-bold text-slate-900">
                              {ad.headline}
                            </div>
                          </div>

                          {/* Primary Text */}
                          <div className="rounded-lg border border-slate-200 bg-white p-2">
                            <div className="flex items-center justify-between text-[10px] text-slate-500">
                              <span>
                                Nội dung chính (Body · {ad.primaryText.length} ký tự)
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  handleCopyField(`${uKey}_body`, ad.primaryText)
                                }
                                className="font-bold text-indigo-600 hover:underline"
                              >
                                {copiedKey === `${uKey}_body`
                                  ? "✓ Đã Copy"
                                  : "Copy"}
                              </button>
                            </div>
                            <div className="mt-0.5 line-clamp-2 text-slate-700">
                              {ad.primaryText}
                            </div>
                          </div>

                          {/* Tracking URL with UTM */}
                          <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-2 py-1.5">
                            <span className="truncate font-mono text-[10px] text-slate-500">
                              <Link2 className="mr-1 inline h-3 w-3 text-indigo-500" />
                              {ad.finalTrackingUrl}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                handleCopyField(
                                  `${uKey}_url`,
                                  ad.finalTrackingUrl
                                )
                              }
                              className="shrink-0 text-[10px] font-bold text-indigo-600 hover:underline"
                            >
                              {copiedKey === `${uKey}_url`
                                ? "✓ Đã Copy"
                                : "Copy UTM"}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB CON 2: KẾT NỐI API THẬT & NẠP FILE CSV SỐ LIỆU THẬT             */}
      {/* =================================================================== */}
      {subTab === "REAL_CONNECTIONS" && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* KHỐI A: NẠP FILE BÁO CÁO .CSV THẬT TẢI TỪ ADS MANAGER (NHANH NHẤT!) */}
          <div className="space-y-4 rounded-2xl border-2 border-emerald-300 bg-white p-5 shadow-sm lg:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">
                  📂 Cách 1 (Nhanh nhất · Không cần xin Token): Nạp File Báo Cáo .CSV Tải Từ Ads Manager
                </h3>
                <p className="text-xs text-slate-500">
                  Xuất báo cáo theo ngày (`.csv`) từ <strong>Meta Ads Manager</strong>, <strong>TikTok Ads Manager</strong>, <strong>Google Ads</strong> hoặc <strong>AppsFlyer</strong> rồi chọn file vào đây — hệ thống tự nhận cột Impressions, Views, Installs, CTR, Spend & tính CPI thật!
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={downloadSampleAdsReportCSV}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
                >
                  <Download className="h-3.5 w-3.5" />
                  Tải File CSV Mẫu
                </button>
                <button
                  type="button"
                  onClick={() => setSubTab("ROAS_CHARTS")}
                  className="rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-slate-800"
                >
                  Xem Biểu Đồ CPI & ROAS →
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-700">
                  Kênh mặc định (nếu file không có cột Channel):
                </span>
                <select
                  value={csvChannel}
                  onChange={(e) => setCsvChannel(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-semibold text-slate-900"
                >
                  <option value="Meta Reels">Meta / Facebook Ads</option>
                  <option value="TikTok Game Ads">TikTok Game Ads</option>
                  <option value="Google UAC">Google Ads (UAC)</option>
                  <option value="App Store / Play">App Store / Google Play</option>
                </select>
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={wipeDemoOnImport}
                  onChange={(e) => setWipeDemoOnImport(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-emerald-600"
                />
                <span>Tự động xóa sạch toàn bộ số liệu mẫu (Demo) khi nạp file thật</span>
              </label>
            </div>

            <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-emerald-400 bg-emerald-50/40 py-6 text-center transition hover:bg-emerald-50">
              <FileUp className="h-8 w-8 text-emerald-600" />
              <div className="mt-2 text-sm font-extrabold text-slate-900">
                {importingCsv
                  ? "Đang phân tích & nạp số liệu thật vào hệ thống..."
                  : "Bấm chọn File Báo Cáo .CSV thật từ máy tính của bạn"}
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                Hỗ trợ tự động cộng gộp nhiều Campaign trong cùng 1 ngày và tính CPI thực tế
              </p>
              <input
                type="file"
                accept=".csv,.tsv,.txt"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleUploadRealCSV(f);
                }}
              />
            </label>
          </div>

          {/* KHỐI B: KẾT NỐI TRỰC TIẾP META / FACEBOOK MARKETING API */}
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-900">
                📘 Cách 2A: Kết nối Trực tiếp Meta Marketing API (Graph v21)
              </h3>
              {metaConn?.status === "CONNECTED" && (
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800">
                  Đã kết nối
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500">
              Nhập Ad Account ID và User/System Access Token (quyền <code>ads_read</code>) để kéo trực tiếp Impressions, Installs, CTR & Spend 7 ngày qua.
            </p>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Meta Ad Account ID (VD: act_1234567890)
              </label>
              <input
                type="text"
                value={metaActId}
                onChange={(e) => setMetaActId(e.target.value)}
                placeholder="act_..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Meta Access Token (Lưu cục bộ bảo mật trong SQLite)
              </label>
              <input
                type="password"
                value={metaToken}
                onChange={(e) => setMetaToken(e.target.value)}
                placeholder="EAAB..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900"
              />
            </div>
            {metaConn?.lastSyncNote && (
              <p className="text-[11px] text-slate-500">
                {metaConn.lastSyncNote}
              </p>
            )}
            <button
              type="button"
              disabled={syncingPlatform === "META"}
              onClick={() => handleSyncPlatform("META")}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-blue-600 py-2.5 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${
                  syncingPlatform === "META" ? "animate-spin" : ""
                }`}
              />
              Lưu & Đồng Bộ Số Liệu Meta Thật
            </button>
          </div>

          {/* KHỐI C: KẾT NỐI TRỰC TIẾP TIKTOK BUSINESS API */}
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-900">
                🎵 Cách 2B: Kết nối Trực tiếp TikTok Business API (v1.3)
              </h3>
              {tiktokConn?.status === "CONNECTED" && (
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800">
                  Đã kết nối
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500">
              Nhập Advertiser ID và Access-Token từ TikTok For Business Developer Portal để kéo trực tiếp báo cáo Integrated Report 7 ngày.
            </p>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                TikTok Advertiser ID (VD: 719283746510293)
              </label>
              <input
                type="text"
                value={ttAdvId}
                onChange={(e) => setTtAdvId(e.target.value)}
                placeholder="719..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                TikTok Access-Token
              </label>
              <input
                type="password"
                value={ttToken}
                onChange={(e) => setTtToken(e.target.value)}
                placeholder="Access-Token..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900"
              />
            </div>
            {tiktokConn?.lastSyncNote && (
              <p className="text-[11px] text-slate-500">
                {tiktokConn.lastSyncNote}
              </p>
            )}
            <button
              type="button"
              disabled={syncingPlatform === "TIKTOK"}
              onClick={() => handleSyncPlatform("TIKTOK")}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 py-2.5 text-xs font-bold text-cyan-300 hover:bg-slate-800 disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${
                  syncingPlatform === "TIKTOK" ? "animate-spin" : ""
                }`}
              />
              Lưu & Đồng Bộ Số Liệu TikTok Thật
            </button>
          </div>

          {/* KHỐI D: GOOGLE SHEETS LIVE CSV (CHO GOOGLE ADS / APPSFLYER) & WEBHOOK */}
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
            <h3 className="text-sm font-extrabold text-slate-900">
              📊 Cách 3: Đồng Bộ Live Từ Link Google Sheets CSV (Google Ads / AppsFlyer) & Webhook n8n / Make.com
            </h3>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700">
                  Link Google Sheets Xuất CSV (`.../export?format=csv`)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={sheetUrl}
                    onChange={(e) => setSheetUrl(e.target.value)}
                    placeholder="https://docs.google.com/spreadsheets/d/.../export?format=csv"
                    className="flex-1 rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900"
                  />
                  <button
                    type="button"
                    disabled={syncingPlatform === "GOOGLE_SHEET"}
                    onClick={() => handleSyncPlatform("GOOGLE_SHEET")}
                    className="shrink-0 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    Đồng bộ Sheet
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700">
                  Webhook URL (n8n / Make.com) nhận gói Campaign tự động
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={webhookUrl}
                    onChange={(e) => setWebhookUrl(e.target.value)}
                    placeholder="https://hook.eu1.make.com/... hoặc http://localhost:5678/webhook/..."
                    className="flex-1 rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900"
                  />
                  <button
                    type="button"
                    disabled={syncingPlatform === "WEBHOOK"}
                    onClick={() => handleSyncPlatform("WEBHOOK")}
                    className="shrink-0 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
                  >
                    Lưu Webhook
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB CON 3: BIỂU ĐỒ CHI TIÊU, CPI & ROAS D7 NGAY TRONG ADOPS         */}
      {/* =================================================================== */}
      {subTab === "ROAS_CHARTS" && (
        <AnalyticsTab
          metrics={project.metrics}
          healthScore={project.healthScore}
          projectName={project.name}
          dataSource={project.dataSource}
          onOpenRealConnections={() => setSubTab("REAL_CONNECTIONS")}
        />
      )}
    </div>
  );
}
