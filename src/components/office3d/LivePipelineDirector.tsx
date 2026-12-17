"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  ClipboardPaste,
  Copy,
  Download,
  Film,
  FolderArchive,
  KeyRound,
  Layers,
  Loader2,
  Play,
  Rocket,
  Sparkles,
  Upload,
  Video,
} from "lucide-react";
import {
  CURATED_DEMO_ASSETS,
  ProjectDTO,
  VIETNAMESE_AD_FONTS,
} from "@/types/office";
import {
  CampaignProductionCopyPack,
  generateLiveCampaignCopyPack,
} from "@/lib/browser-free-ai";
import {
  buildAdsManagerImportFiles,
  RenderedBannerItem,
  RenderedVideoAdResult,
  renderMotionVideoAd,
  renderMultiSizeBannerSuite,
} from "@/lib/ad-pack-renderer";
import { buildZipBlob, triggerBlobDownload } from "@/lib/zip-builder";
import { copyToClipboard } from "@/lib/export-utils";

interface LivePipelineDirectorProps {
  project: ProjectDTO;
  hasCustomAIKey?: boolean;
  onOpenAISettings?: () => void;
  onProjectUpdated: (project: ProjectDTO) => void;
  onFocus3DZone: (zoneKey: string | null) => void;
  onHighlightAgentId: (agentId: string | null) => void;
  onShowToast: (msg: string) => void;
}

interface PipelineStation {
  step: number;
  zone: string;
  agentCode: string;
  deptName: string;
  taskLabel: string;
}

const PIPELINE_STATIONS: PipelineStation[] = [
  {
    step: 1,
    zone: "STRATEGY",
    agentCode: "cmo",
    deptName: "1. Phòng Chiến Lược UA",
    taskLabel: "Phân tích Brief, Góc Hook & UTM",
  },
  {
    step: 2,
    zone: "CREATIVE",
    agentCode: "copywriter",
    deptName: "2. Phòng Copywriting",
    taskLabel: "Viết Copy FB/TikTok & UAC 30/90",
  },
  {
    step: 3,
    zone: "CREATIVE",
    agentCode: "designer",
    deptName: "3. Xưởng Banner 3 Khổ",
    taskLabel: "Dựng 9:16 + 1:1 + 16:9 đồng loạt",
  },
  {
    step: 4,
    zone: "CREATIVE",
    agentCode: "video",
    deptName: "4. Xưởng Dựng Video .MP4",
    taskLabel: "Kết xuất Video chuyển động + SFX",
  },
  {
    step: 5,
    zone: "PUBLISHING",
    agentCode: "media",
    deptName: "5. Trạm Đóng Gói .ZIP",
    taskLabel: "Xuất ZIP + CSV Import Ads Manager",
  },
];

async function compressFileToDataUrl(
  file: File,
  maxEdge = 1440
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Không đọc được file ảnh."));
    reader.onload = () => {
      const im = new Image();
      im.onerror = () => reject(new Error("Định dạng ảnh không hợp lệ."));
      im.onload = () => {
        const scale = Math.min(1, maxEdge / Math.max(im.width, im.height));
        const c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(im.width * scale));
        c.height = Math.max(1, Math.round(im.height * scale));
        c.getContext("2d")?.drawImage(im, 0, 0, c.width, c.height);
        resolve(c.toDataURL("image/jpeg", 0.88));
      };
      im.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

const PIPELINE_SESSION_CACHE = new Map<
  string,
  {
    briefInput: string;
    giftcode: string;
    fontId: string;
    gameplayClipUrl: string | null;
    gameplayClipName: string;
    finishedPack: {
      zipBlob: Blob;
      zipFilename: string;
      zipSizeMB: string;
      video: RenderedVideoAdResult;
      banners: RenderedBannerItem[];
      copyPack: CampaignProductionCopyPack;
    } | null;
  }
>();

export function LivePipelineDirector({
  project,
  hasCustomAIKey,
  onOpenAISettings,
  onProjectUpdated,
  onFocus3DZone,
  onHighlightAgentId,
  onShowToast,
}: LivePipelineDirectorProps) {
  const cached = PIPELINE_SESSION_CACHE.get(project.id);

  const [briefInput, setBriefInput] = useState<string>(
    cached?.briefInput ??
      (project.keyMessage ||
        "Mở Server mới tặng VIP 8, săn Boss rớt trang bị hiếm giao dịch tự do, chiến mượt 60FPS")
  );
  const [giftcode, setGiftcode] = useState<string>(
    cached?.giftcode ?? "TANTHU999"
  );
  const [fontId, setFontId] = useState<string>(
    cached?.fontId ?? VIETNAMESE_AD_FONTS[0].id
  );
  const [gameplayClipUrl, setGameplayClipUrl] = useState<string | null>(
    cached?.gameplayClipUrl ?? null
  );
  const [gameplayClipName, setGameplayClipName] = useState<string>(
    cached?.gameplayClipName ?? ""
  );
  const [uploadingMedia, setUploadingMedia] = useState(false);

  // Trạng thái chạy dây chuyền 5 phòng ban
  const [running, setRunning] = useState(false);
  const [activeStationStep, setActiveStationStep] = useState<number>(
    cached?.finishedPack ? 5 : 0
  );
  const [stationProgressText, setStationProgressText] = useState<string>("");
  const [videoRenderPct, setVideoRenderPct] = useState<number>(0);

  // Kết quả gói chiến dịch hoàn chỉnh (giữ nguyên khi người dùng chuyển qua lại các Tab 1-6!)
  const [finishedPack, setFinishedPack] = useState<{
    zipBlob: Blob;
    zipFilename: string;
    zipSizeMB: string;
    video: RenderedVideoAdResult;
    banners: RenderedBannerItem[];
    copyPack: CampaignProductionCopyPack;
  } | null>(cached?.finishedPack ?? null);

  useEffect(() => {
    const c = PIPELINE_SESSION_CACHE.get(project.id);
    setBriefInput(c?.briefInput ?? (project.keyMessage || ""));
    setGiftcode(c?.giftcode ?? "TANTHU999");
    setFontId(c?.fontId ?? VIETNAMESE_AD_FONTS[0].id);
    setGameplayClipUrl(c?.gameplayClipUrl ?? null);
    setGameplayClipName(c?.gameplayClipName ?? "");
    setFinishedPack(c?.finishedPack ?? null);
    setActiveStationStep(c?.finishedPack ? 5 : 0);
  }, [project.id, project.keyMessage]);

  useEffect(() => {
    PIPELINE_SESSION_CACHE.set(project.id, {
      briefInput,
      giftcode,
      fontId,
      gameplayClipUrl,
      gameplayClipName,
      finishedPack,
    });
  }, [
    project.id,
    briefInput,
    giftcode,
    fontId,
    gameplayClipUrl,
    gameplayClipName,
    finishedPack,
  ]);

  const handleUploadFilesOrClip = useCallback(
    async (files: FileList | File[]) => {
      const arr = Array.from(files);
      if (arr.length === 0) return;

      const videoFile = arr.find((f) => f.type.startsWith("video/"));
      const imageFiles = arr.filter((f) => f.type.startsWith("image/"));

      if (videoFile) {
        const objUrl = URL.createObjectURL(videoFile);
        setGameplayClipUrl(objUrl);
        setGameplayClipName(videoFile.name);
        onShowToast(
          `🎬 Đã nạp clip gameplay thật "${videoFile.name}" để lồng vào Cảnh 2 Video Quảng Cáo!`
        );
      }

      if (imageFiles.length > 0) {
        setUploadingMedia(true);
        try {
          let latestProj: ProjectDTO | null = null;
          for (const imgFile of imageFiles) {
            const dataUrl = await compressFileToDataUrl(imgFile, 1440);
            const res = await fetch("/api/game-assets", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                action: "save_data_url",
                projectId: project.id,
                kind: "REAL_GAME",
                title:
                  imgFile.name.replace(/\.[^.]+$/, "") || "Ảnh Gameplay Thật",
                dataUrl,
              }),
            });
            const d = await res.json();
            if (res.ok && d.project) latestProj = d.project;
          }
          if (latestProj) onProjectUpdated(latestProj);
          onShowToast(
            `📸 Đã nạp ${imageFiles.length} Ảnh Thật Game vào Dây chuyền sản xuất!`
          );
        } catch (err: any) {
          onShowToast(err?.message || "Không thể nạp ảnh.");
        } finally {
          setUploadingMedia(false);
        }
      }
    },
    [project.id, onProjectUpdated, onShowToast]
  );

  // Hỗ trợ bấm Ctrl+V dán thẳng ảnh chụp màn hình game từ Clipboard ở bất kỳ đâu trên màn hình Văn phòng 3D!
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const tag = (document.activeElement?.tagName || "").toLowerCase();
      const items = e.clipboardData?.items;
      if (!items) return;
      const imageFiles: File[] = [];
      for (const item of Array.from(items)) {
        if (item.type.startsWith("image/")) {
          const f = item.getAsFile();
          if (f) {
            imageFiles.push(
              new File([f], `paste-gameplay-${Date.now()}.png`, {
                type: f.type,
              })
            );
          }
        }
      }
      if (imageFiles.length > 0) {
        if (tag !== "input" && tag !== "textarea") {
          e.preventDefault();
        }
        void handleUploadFilesOrClip(imageFiles);
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [handleUploadFilesOrClip]);

  const handleRunFull5DepartmentPipeline = async () => {
    if (running) return;
    setRunning(true);
    setVideoRenderPct(0);

    const findAgentId = (code: string) =>
      project.agents.find((a) => a.code === code)?.id || null;
    const chosenFont =
      VIETNAMESE_AD_FONTS.find((f) => f.id === fontId) ||
      VIETNAMESE_AD_FONTS[0];

    try {
      // =========================================================================
      // TRẠM 1: PHÒNG CHIẾN LƯỢC UA (Camera 3D bay tới STRATEGY, Giám đốc UA làm việc)
      // =========================================================================
      setActiveStationStep(1);
      setStationProgressText(
        "Phòng Chiến Lược UA đang mổ xẻ Brief, đặt tên Camp & tạo 3 Góc Hook..."
      );
      onFocus3DZone("STRATEGY");
      onHighlightAgentId(findAgentId("cmo"));

      const copyPack = await generateLiveCampaignCopyPack({
        projectId: project.id,
        gameName: project.name,
        genre: project.industry,
        userBrief: briefInput.trim() || project.keyMessage,
        giftcode: giftcode.trim() || "TANTHU999",
        keyMessage: project.keyMessage,
        storeUrl: project.androidStoreUrl || project.iosStoreUrl,
      });

      // Chuẩn bị danh sách hình ảnh đầu vào: cách ly tuyệt đối theo thể loại game (KHÔNG BAO GIỜ trộn ảnh mèo Puzzle vào game RPG!)
      const isPuzzleGenre = /puzzle|giải đố|casual|match|xếp gạch|merge/i.test(
        project.industry
      );
      const isGenreCompatibleUrl = (u: string) =>
        isPuzzleGenre
          ? !/rpg-boss|rpg-lv1|demo-fire-dragon/i.test(u)
          : !/puzzle-/i.test(u);

      const realUrls = (project.gameAssets || []).map((a) => a.imageUrl);
      const taskUrls = project.tasks
        .filter(
          (t) =>
            t.imageUrl &&
            !t.imageUrl.startsWith("/api/image-proxy") &&
            t.imageType !== "COMPETITOR_REF" &&
            isGenreCompatibleUrl(t.imageUrl)
        )
        .map((t) => t.imageUrl!);
      const demoUrls = CURATED_DEMO_ASSETS.map((d) => d.imageUrl).filter(
        isGenreCompatibleUrl
      );

      // Bộ 3 khổ Banner CHỈ dùng Ảnh Thật Game của bạn nếu bạn đã tải ảnh lên (không pha ảnh mẫu ngoài vào Banner!)
      const bannerSourceUrls =
        realUrls.length > 0
          ? realUrls
          : Array.from(new Set([...taskUrls, ...demoUrls])).slice(0, 3);

      // Video 4 cảnh ưu tiên Ảnh Thật Game trước, thiếu cảnh nào mới bù ảnh cùng thể loại (UGC / Rương vàng)
      const combinedVisuals = Array.from(
        new Set([...realUrls, ...taskUrls, ...demoUrls])
      ).slice(0, 4);

      // =========================================================================
      // TRẠM 2: PHÒNG COPYWRITING & KỊCH BẢN (Camera 3D bay sang STUDIO CREATIVE)
      // =========================================================================
      setActiveStationStep(2);
      setStationProgressText(
        `Copywriter đã viết xong bộ Copy (${copyPack.providerUsed}) & lưu Kịch bản 4 cảnh...`
      );
      onFocus3DZone("CREATIVE");
      onHighlightAgentId(findAgentId("copywriter"));

      await new Promise((r) => setTimeout(r, 650));

      // =========================================================================
      // TRẠM 3: XƯỞNG THIẾT KẾ ĐA KHỔ (Kết xuất đồng loạt 9:16 + 1:1 + 16:9 Vector PNG)
      // =========================================================================
      setActiveStationStep(3);
      setStationProgressText(
        `Art Director đang dựng đồng loạt 3 khổ Banner (1080×1920, 1080×1080, 1920×1080) bằng Font ${chosenFont.shortName}...`
      );
      onHighlightAgentId(findAgentId("designer"));

      const banners = await renderMultiSizeBannerSuite({
        slug: project.slug,
        imageUrls: bannerSourceUrls,
        font: chosenFont,
        topTag: copyPack.bannerTopTag,
        headline: copyPack.bannerHeadline,
        subtext: copyPack.bannerSubtext,
        ctaText: copyPack.ctaText,
      });

      // Đẩy mẫu Banner 9:16 vừa dựng xong lên Kệ Ảnh & DB để đồng bộ toàn Văn phòng
      try {
        const upRes = await fetch("/api/ai/generate-image", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ exportedDataUrl: banners[0].dataUrl }),
        });
        const upData = await upRes.json();
        if (upRes.ok && upData.imageUrl) {
          const taskRes = await fetch("/api/tasks", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              projectId: project.id,
              title: `[Gói Tự Động 3 Khổ + Video] ${copyPack.campaignAngleTitle}`,
              description: `Sản xuất từ Dây chuyền 5 Phòng Ban (Video 9:16 + Bộ Banner 9:16, 1:1, 16:9 · Font ${chosenFont.shortName}).`,
              contentDraft: copyPack.metaAdCopy.primaryText,
              imageUrl: upData.imageUrl,
              imageType: "HOOK_KEYFRAME",
              imagePrompt: briefInput,
              column: "SCHEDULED",
              channel: "TikTok Game Ads",
              priority: "HIGH",
              assigneeId: findAgentId("designer") || "",
              qaScore: 98,
              qaNote: `Trọn gói Video + 3 khổ Banner + CSV Import sẵn sàng chạy Ads.`,
              creditsCost: 40,
            }),
          });
          const taskData = await taskRes.json();
          if (taskRes.ok && taskData.project) {
            onProjectUpdated(taskData.project);
          }
        }
      } catch {
        // Không chặn tiến trình xuất ZIP nếu lưu phụ trợ gặp lỗi
      }

      // =========================================================================
      // TRẠM 4: PHÒNG DỰNG VIDEO CHUYỂN ĐỘNG THẬT (.MP4 / .WEBM + SFX + BOSS HP)
      // =========================================================================
      setActiveStationStep(4);
      onHighlightAgentId(findAgentId("video"));

      const videoResult = await renderMotionVideoAd({
        slug: project.slug,
        gameName: project.name,
        imageUrls: combinedVisuals,
        gameplayVideoUrl: gameplayClipUrl,
        font: chosenFont,
        hookOverlay: copyPack.videoScenes.hookOverlay,
        gameplayOverlay: copyPack.videoScenes.gameplayOverlay,
        climaxOverlay: copyPack.videoScenes.climaxOverlay,
        endcardCta: copyPack.videoScenes.endcardCta,
        damageCallout: copyPack.videoScenes.damageCallout,
        giftcode: giftcode.trim() || "TANTHU999",
        durationSec: 12,
        onProgress: (pct, stageText) => {
          setVideoRenderPct(pct);
          setStationProgressText(`${stageText} (${pct}%)`);
        },
      });

      // =========================================================================
      // TRẠM 5: TRẠM ĐÓNG GÓI .ZIP & CSV IMPORT ADS MANAGER (Camera 3D bay tới PUBLISHING)
      // =========================================================================
      setActiveStationStep(5);
      setStationProgressText(
        "Trạm Phát Hành đang đóng gói file .ZIP (Video + 3 Khổ Banner + CSV Meta/TikTok + Google UAC 30/90)..."
      );
      onFocus3DZone("PUBLISHING");
      onHighlightAgentId(findAgentId("media"));

      const importFiles = buildAdsManagerImportFiles({
        gameName: project.name,
        copyPack,
        videoFilename: videoResult.filename,
        banners,
        dailyBudgetUsd: 50,
      });

      const zipEntries = [
        {
          path: `01_Video_Ads_9x16/${videoResult.filename}`,
          data: videoResult.bytes,
        },
        ...banners.map((b) => ({
          path: `02_Bo_Banner_3_Kich_Thuoc/${b.filename}`,
          data: b.bytes,
        })),
        ...importFiles,
      ];

      const zipBlob = buildZipBlob(zipEntries);
      const zipFilename = `Goi_Chay_Ads_${project.slug}_${Date.now()}.zip`;
      const zipSizeMB = (zipBlob.size / (1024 * 1024)).toFixed(2);

      triggerBlobDownload(zipBlob, zipFilename);

      setFinishedPack({
        zipBlob,
        zipFilename,
        zipSizeMB,
        video: videoResult,
        banners,
        copyPack,
      });

      setStationProgressText(
        `✅ Hoàn tất dây chuyền 5 phòng ban! Đã xuất "${zipFilename}" (${zipSizeMB} MB).`
      );
      onShowToast(
        `🎉 Đã xuất trọn gói .ZIP chạy Ads (${zipSizeMB} MB): gồm Video .${videoResult.ext.toUpperCase()} + 3 khổ Banner + CSV Import Camp!`
      );
    } catch (err: any) {
      onShowToast(
        err?.message || "Không thể hoàn tất dây chuyền sản xuất lúc này."
      );
    } finally {
      setRunning(false);
      onHighlightAgentId(null);
      setTimeout(() => onFocus3DZone(null), 1500);
    }
  };

  const realAssetCount = project.gameAssets?.length || 0;

  return (
    <div className="space-y-3">
      {/* BẢNG ĐIỀU PHỐI DÂY CHUYỀN 5 PHÒNG BAN TỰ ĐỘNG -> XUẤT TRỌN GÓI .ZIP */}
      <div className="rounded-2xl border border-indigo-200 bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 p-4 text-white shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 text-slate-950 shadow">
              <FolderArchive className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-black tracking-tight text-white">
                  🏭 DÂY CHUYỀN 5 PHÒNG BAN TỰ ĐỘNG → XUẤT TRỌN GÓI .ZIP CHẠY ADS
                </h2>
                <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-300 ring-1 ring-emerald-400/30">
                  1 Video .{finishedPack?.video.ext.toUpperCase() || "MP4"} + 3 Banner (9:16, 1:1, 16:9) + CSV Meta/TikTok/UAC
                </span>
              </div>
              <p className="text-[11px] text-slate-300">
                Nạp vài ảnh/clip thật của game (hoặc bấm <b>Ctrl+V</b> dán ảnh chụp màn hình) + gõ 1 dòng điểm ăn tiền → 5 phòng ban 3D tự phối hợp sản xuất và tải gói <code>.ZIP</code> up thẳng lên trình quản lý Ads!
              </p>
            </div>
          </div>

          {!hasCustomAIKey && onOpenAISettings && (
            <button
              type="button"
              onClick={onOpenAISettings}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/50 bg-amber-400/15 px-3 py-1.5 text-[11px] font-extrabold text-amber-200 transition hover:bg-amber-400/25"
            >
              <KeyRound className="h-3.5 w-3.5" />
              Mở khóa Gemini Key Miễn Phí (30s)
            </button>
          )}
        </div>

        {/* Hàng Nhập Liệu Thực Chiến: Tài nguyên thật + Brief 1 dòng + Code + Font + Nút Chạy Dây Chuyền */}
        <div className="mt-3 grid grid-cols-1 gap-2.5 lg:grid-cols-12">
          {/* Ô 1: Nạp Ảnh Thật / Clip .MP4 hoặc Ctrl+V */}
          <div className="flex flex-col justify-between rounded-xl border border-white/15 bg-white/5 p-2.5 lg:col-span-3">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-bold text-cyan-300">
                1. Ảnh / Clip Game Thật ({realAssetCount} ảnh
                {gameplayClipUrl ? " + 1 clip" : ""})
              </span>
              <span className="inline-flex items-center gap-0.5 text-[10px] text-slate-300">
                <ClipboardPaste className="h-3 w-3" /> Hỗ trợ Ctrl+V
              </span>
            </div>

            <div className="mt-1.5 flex items-center gap-1.5">
              <label className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-white/15 px-2.5 py-2 text-xs font-extrabold text-white transition hover:bg-white/25">
                <Upload className="h-3.5 w-3.5 text-cyan-300" />
                {uploadingMedia
                  ? "Đang nạp..."
                  : "+ Chọn Ảnh / Clip .MP4"}
                <input
                  type="file"
                  accept="image/*,video/mp4,video/webm"
                  multiple
                  className="hidden"
                  disabled={uploadingMedia || running}
                  onChange={(e) => {
                    if (e.target.files) {
                      void handleUploadFilesOrClip(e.target.files);
                    }
                    e.target.value = "";
                  }}
                />
              </label>
            </div>

            {gameplayClipName && (
              <div className="mt-1 truncate text-[10px] font-semibold text-emerald-300">
                🎬 Clip gắn Cảnh 2: {gameplayClipName}
              </div>
            )}
          </div>

          {/* Ô 2: Brief Thực Chiến */}
          <div className="lg:col-span-4">
            <label className="mb-1 block text-[11px] font-bold text-cyan-300">
              2. Điểm ăn tiền / Sự kiện cần chạy Ads (AI viết sát 100% ý này):
            </label>
            <input
              type="text"
              disabled={running}
              value={briefInput}
              onChange={(e) => setBriefInput(e.target.value)}
              placeholder="VD: Mở Server S99 tặng VIP 8, PK Bang Hội 50vs50 mượt 60FPS, săn Boss rớt đồ giao dịch tự do..."
              className="w-full rounded-xl border border-white/20 bg-slate-900/90 px-3 py-2.5 text-xs font-medium text-white placeholder:text-slate-400 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          {/* Ô 3: Mã Giftcode + Phông chữ */}
          <div className="grid grid-cols-2 gap-2 lg:col-span-2">
            <div>
              <label className="mb-1 block text-[11px] font-bold text-cyan-300">
                Mã Code / Offer
              </label>
              <input
                type="text"
                disabled={running}
                value={giftcode}
                onChange={(e) => setGiftcode(e.target.value)}
                placeholder="TANTHU999"
                className="w-full rounded-xl border border-white/20 bg-slate-900/90 px-2.5 py-2.5 text-xs font-extrabold uppercase text-amber-300 focus:border-cyan-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold text-cyan-300">
                Font Tiếng Việt
              </label>
              <select
                disabled={running}
                value={fontId}
                onChange={(e) => setFontId(e.target.value)}
                className="w-full rounded-xl border border-white/20 bg-slate-900/90 px-2 py-2.5 text-xs font-bold text-white focus:border-cyan-400 focus:outline-none"
              >
                {VIETNAMESE_AD_FONTS.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.shortName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Ô 4: Nút Kích Hoạt Dây Chuyền 5 Phòng Ban */}
          <div className="flex items-end lg:col-span-3">
            <button
              type="button"
              disabled={running}
              onClick={() => void handleRunFull5DepartmentPipeline()}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400 px-4 py-2.5 text-xs font-black text-slate-950 shadow-lg transition hover:brightness-105 disabled:opacity-60"
            >
              {running ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Đang chạy Trạm {activeStationStep}/5...
                </>
              ) : (
                <>
                  <Rocket className="h-4 w-4" />
                  CHẠY 5 PHÒNG BAN & XUẤT .ZIP
                </>
              )}
            </button>
          </div>
        </div>

        {/* THANH TIẾN TRÌNH TRỰC QUAN 5 PHÒNG BAN TRONG VĂN PHÒNG 3D */}
        {(running || activeStationStep > 0) && (
          <div className="mt-3 space-y-2 rounded-xl border border-white/10 bg-slate-950/75 p-3">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {PIPELINE_STATIONS.map((st) => {
                const isDone =
                  !running && finishedPack
                    ? true
                    : activeStationStep > st.step;
                const isCurrent = running && activeStationStep === st.step;
                return (
                  <div
                    key={st.step}
                    className={`rounded-xl border px-2.5 py-2 transition ${
                      isCurrent
                        ? "border-cyan-400 bg-cyan-500/20 text-white shadow"
                        : isDone
                        ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-200"
                        : "border-white/10 bg-white/5 text-slate-400"
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] font-extrabold">
                      <span>{st.deptName}</span>
                      {isDone && (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                      )}
                      {isCurrent && (
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-cyan-300" />
                      )}
                    </div>
                    <div className="mt-0.5 truncate text-[10px] opacity-85">
                      {st.step === 4 && isCurrent
                        ? `Render Video ${videoRenderPct}%`
                        : st.taskLabel}
                    </div>
                  </div>
                );
              })}
            </div>
            {stationProgressText && (
              <div className="flex items-center justify-between text-[11px] font-semibold text-cyan-200">
                <span>⚡ {stationProgressText}</span>
                {running && activeStationStep === 4 && (
                  <span className="font-mono font-black text-emerald-300">
                    {videoRenderPct}%
                  </span>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* BÀN NGHIỆM THU GÓI SẢN PHẨM THỰC CHIẾN VỪA XUẤT (VIDEO CHUYỂN ĐỘNG + BỘ 3 KHỔ BANNER + UAC 30/90 + TẢI LẠI .ZIP) */}
      {finishedPack && (
        <div className="rounded-2xl border-2 border-emerald-400 bg-white p-4 shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-black text-emerald-800">
                ✅ GÓI SẢN PHẨM ĐÃ SẴN SÀNG UP LÊN META / TIKTOK / GOOGLE UAC
              </span>
              <h3 className="mt-1 text-sm font-extrabold text-slate-900">
                {finishedPack.copyPack.campaignAngleTitle} ·{" "}
                <span className="text-indigo-600">
                  ({finishedPack.copyPack.providerUsed})
                </span>
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  triggerBlobDownload(
                    finishedPack.video.blob,
                    finishedPack.video.filename
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-indigo-500"
              >
                <Video className="h-3.5 w-3.5" />
                Tải Lẻ Video .{finishedPack.video.ext.toUpperCase()}
              </button>

              <button
                type="button"
                onClick={() =>
                  triggerBlobDownload(
                    finishedPack.zipBlob,
                    finishedPack.zipFilename
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-black text-white shadow-md hover:bg-emerald-500"
              >
                <Download className="h-4 w-4" />
                TẢI TRỌN GÓI .ZIP ({finishedPack.zipSizeMB} MB)
              </button>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Cột 1 (3 cols): Trình Phát Video Quảng Cáo Chuyển Động + Âm Thanh Vừa Render */}
            <div className="flex flex-col items-center rounded-xl border border-slate-200 bg-slate-950 p-3 text-white lg:col-span-3">
              <div className="mb-2 flex w-full items-center justify-between text-[11px] font-bold text-cyan-300">
                <span className="inline-flex items-center gap-1">
                  <Film className="h-3.5 w-3.5" /> Video Ads 9:16 (
                  {finishedPack.video.durationSec}s · Có Nhạc/SFX)
                </span>
                <span className="uppercase text-emerald-300">
                  .{finishedPack.video.ext}
                </span>
              </div>
              <video
                src={finishedPack.video.objectUrl}
                controls
                autoPlay
                loop
                muted
                playsInline
                className="max-h-72 w-auto rounded-lg border border-slate-800 shadow-lg"
              />
              <p className="mt-1.5 text-center text-[10px] text-slate-400">
                Bấm biểu tượng Loa trên video để nghe nhạc nền 128 BPM &amp; SFX nổ đòn
              </p>
            </div>

            {/* Cột 2 (5 cols): Bộ 3 Khổ Banner Đủ Placement (9:16, 1:1, 16:9) */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 lg:col-span-5">
              <div className="mb-2 flex items-center justify-between">
                <span className="inline-flex items-center gap-1 text-xs font-extrabold text-slate-900">
                  <Layers className="h-3.5 w-3.5 text-indigo-600" /> Bộ 3 Khổ
                  Banner Chuẩn Placement (Có sẵn trong .ZIP)
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {finishedPack.banners.map((b) => (
                  <div
                    key={b.ratio}
                    className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-2 shadow-sm"
                  >
                    <div className="flex h-36 items-center justify-center overflow-hidden rounded bg-slate-900 p-1">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={b.dataUrl}
                        alt={b.filename}
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>
                    <div className="mt-1.5">
                      <div className="text-[11px] font-extrabold text-slate-800">
                        Khổ {b.ratio}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {b.width}×{b.height}px
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const a = document.createElement("a");
                          a.href = b.dataUrl;
                          a.download = b.filename;
                          a.click();
                        }}
                        className="mt-1 inline-flex w-full items-center justify-center gap-1 rounded-md bg-slate-900 py-1 text-[10px] font-bold text-white hover:bg-indigo-600"
                      >
                        <Download className="h-2.5 w-2.5" /> Tải .PNG
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Cột 3 (4 cols): Bài Chạy Meta/TikTok + Google UAC 30/90 + UTM */}
            <div className="flex flex-col justify-between space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3 lg:col-span-4">
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <span className="text-xs font-extrabold text-slate-900">
                    📋 Copy Thực Chiến &amp; Google UAC (30/90 ký tự):
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      await copyToClipboard(
                        finishedPack.copyPack.metaAdCopy.primaryText
                      );
                      onShowToast("📋 Đã copy bài quảng cáo Meta/Reels!");
                    }}
                    className="inline-flex items-center gap-1 rounded-md bg-indigo-100 px-2 py-0.5 text-[10px] font-extrabold text-indigo-800 hover:bg-indigo-200"
                  >
                    <Copy className="h-3 w-3" /> Copy Bài FB
                  </button>
                </div>
                <pre className="max-h-28 overflow-y-auto whitespace-pre-wrap rounded-lg border border-slate-200 bg-white p-2 font-sans text-[11px] text-slate-800">
                  {finishedPack.copyPack.metaAdCopy.primaryText}
                </pre>
              </div>

              <div className="rounded-lg border border-slate-200 bg-white p-2">
                <div className="mb-1 flex items-center justify-between text-[10px] font-extrabold text-slate-700">
                  <span>GOOGLE UAC HEADLINES (&le;30 KÝ TỰ):</span>
                  <button
                    type="button"
                    onClick={async () => {
                      const uacBlock = [
                        ...finishedPack.copyPack.googleUac.headlines30,
                        "",
                        ...finishedPack.copyPack.googleUac.descriptions90,
                      ].join("\n");
                      await copyToClipboard(uacBlock);
                      onShowToast("📋 Đã copy trọn bộ 5 Headline + 5 Description UAC!");
                    }}
                    className="text-indigo-600 hover:underline"
                  >
                    Copy UAC
                  </button>
                </div>
                <div className="flex flex-wrap gap-1">
                  {finishedPack.copyPack.googleUac.headlines30.map((h, i) => (
                    <span
                      key={i}
                      className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-800"
                    >
                      {h}{" "}
                      <b className="text-emerald-700">[{h.length}/30]</b>
                    </span>
                  ))}
                </div>
              </div>

              <div className="truncate rounded-lg bg-slate-900 px-2.5 py-1.5 font-mono text-[10px] text-cyan-300">
                Camp: {finishedPack.copyPack.utmNaming.campaignName}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
