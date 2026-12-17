"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Check,
  Clapperboard,
  Copy,
  Download,
  FileDown,
  Film,
  Image as ImageIcon,
  Layers,
  Loader2,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import {
  AspectRatioKey,
  CURATED_DEMO_ASSETS,
  GAME_CHANNELS,
  ProjectDTO,
  StoryboardDTO,
  StoryboardFrameDTO,
  VIETNAMESE_AD_FONTS,
} from "@/types/office";
import { downloadCleanRealImage } from "../QuickCreativeBar";
import {
  RenderedVideoAdResult,
  renderMotionVideoAd,
} from "@/lib/ad-pack-renderer";
import { triggerBlobDownload } from "@/lib/zip-builder";

type StoryboardFormulaKey =
  | "UGC_HANDCAM"
  | "FAIL_99_HOOK"
  | "LV1_VS_LV99"
  | "BOSS_CLIMAX"
  | "GACHA_GIFTCODE";

interface StoryboardTabProps {
  project: ProjectDTO;
  initialAsset?: { imageUrl: string; title: string } | null;
  onProjectUpdated: (project: ProjectDTO) => void;
  onShowToast: (msg: string) => void;
}

const VIDEO_FORMULAS: {
  key: StoryboardFormulaKey;
  badge: string;
  title: string;
  desc: string;
}[] = [
  {
    key: "UGC_HANDCAM",
    badge: "CTR Bền Vững #1",
    title: "📸 UGC Người Thật Cầm Máy",
    desc: "Người thật review quán cafe → Zoom gameplay thật → Nổ quà → CTA",
  },
  {
    key: "FAIL_99_HOOK",
    badge: "Kéo Tò Mò 3s",
    title: "😱 99% Người Chơi Thua Giây Cuối",
    desc: "Tình huống sinh tử → Xử lý sai → Lật kèo nổ rương → Thách tải",
  },
  {
    key: "LV1_VS_LV99",
    badge: "Progression RPG",
    title: "⚡ Lột Xác Lv.1 → Chiến Thần Lv.99",
    desc: "Tân thủ tay trắng → Cày ải rớt đồ → Tiến hóa Chiến Thần → Quà mở SV",
  },
  {
    key: "BOSS_CLIMAX",
    badge: "Khoe Đồ Họa",
    title: "🐉 Đại Chiến Săn Boss Nổ Đồ Hiếm",
    desc: "Boss gầm choáng ngợp → Né đòn 60FPS → Rớt thần binh SSR → Lập đội",
  },
  {
    key: "GACHA_GIFTCODE",
    badge: "FOMO Tân Thủ",
    title: "🎁 Phúc Lợi & Quay Nổ SSR",
    desc: "Rương hoàng kim rung lắc → Nổ tướng/vũ khí SSR → Quét sạch ải → Tải ngay",
  },
];

function wrapSheetText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 4
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const w of words) {
    const test = current ? `${current} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = w;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  if (lines.length > maxLines) {
    const sliced = lines.slice(0, maxLines);
    sliced[maxLines - 1] = `${sliced[maxLines - 1].slice(0, -3)}...`;
    return sliced;
  }
  return lines;
}

async function exportStoryboardCompositePNG(params: {
  projectSlug: string;
  projectName: string;
  storyboardTitle: string;
  channel: string;
  aspectRatio: string;
  hooks: string[];
  frames: StoryboardFrameDTO[];
}) {
  if (typeof document !== "undefined" && document.fonts?.load) {
    await Promise.all([
      document.fonts.load('800 32px "Be Vietnam Pro"'),
      document.fonts.load('600 18px "Be Vietnam Pro"'),
    ]).catch(() => {});
  }

  const W = 1920;
  const H = 1380;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Không khởi tạo được Canvas xuất Storyboard.");

  const fontFam = '"Be Vietnam Pro", system-ui, sans-serif';

  // Nền tổng thể
  ctx.fillStyle = "#0b1120";
  ctx.fillRect(0, 0, W, H);

  // Header
  const headerGrad = ctx.createLinearGradient(0, 0, W, 0);
  headerGrad.addColorStop(0, "#1e1b4b");
  headerGrad.addColorStop(0.6, "#0f172a");
  headerGrad.addColorStop(1, "#164e63");
  ctx.fillStyle = headerGrad;
  ctx.fillRect(0, 0, W, 195);

  ctx.fillStyle = "#38bdf8";
  ctx.font = `800 16px ${fontFam}`;
  ctx.fillText(
    `BẢNG STORYBOARD SẢN XUẤT VIDEO UA · ${params.channel.toUpperCase()} · TỶ LỆ ${params.aspectRatio}`,
    48,
    44
  );

  ctx.fillStyle = "#ffffff";
  ctx.font = `900 32px ${fontFam}`;
  ctx.fillText(
    `${params.projectName} — ${params.storyboardTitle}`.slice(0, 74),
    48,
    86
  );

  // 3 Hook A/B/C trên Header
  const hookGap = 20;
  const hookW = Math.floor((W - 96 - hookGap * 2) / 3);
  params.hooks.slice(0, 3).forEach((hk, i) => {
    const hx = 48 + i * (hookW + hookGap);
    const hy = 106;
    ctx.fillStyle = "rgba(15, 23, 42, 0.82)";
    ctx.beginPath();
    ctx.roundRect(hx, hy, hookW, 72, 12);
    ctx.fill();
    ctx.strokeStyle = "rgba(99, 102, 241, 0.5)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = "#fbbf24";
    ctx.font = `800 13px ${fontFam}`;
    ctx.fillText(`HOOK 3 GIÂY #${String.fromCharCode(65 + i)}:`, hx + 14, hy + 22);

    ctx.fillStyle = "#e2e8f0";
    ctx.font = `600 14px ${fontFam}`;
    const hLines = wrapSheetText(ctx, hk, hookW - 28, 2);
    hLines.forEach((ln, li) => {
      ctx.fillText(ln, hx + 14, hy + 43 + li * 18);
    });
  });

  // 4 Cột Khung Cảnh
  const colGap = 24;
  const colW = Math.floor((W - 96 - colGap * 3) / 4);
  const topY = 220;
  const cardH = H - topY - 40;

  const loadedImages = await Promise.all(
    params.frames.slice(0, 4).map(
      (f) =>
        new Promise<HTMLImageElement | null>((resolve) => {
          const im = new Image();
          im.crossOrigin = "anonymous";
          im.onload = () => resolve(im);
          im.onerror = () => resolve(null);
          im.src = f.imageUrl;
        })
    )
  );

  params.frames.slice(0, 4).forEach((frame, idx) => {
    const x = 48 + idx * (colW + colGap);
    const y = topY;

    // Khung thẻ
    ctx.fillStyle = "#111827";
    ctx.beginPath();
    ctx.roundRect(x, y, colW, cardH, 20);
    ctx.fill();
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Thanh tiêu đề cảnh
    ctx.fillStyle = "#4f46e5";
    ctx.beginPath();
    ctx.roundRect(x + 16, y + 16, 128, 30, 8);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = `800 13px ${fontFam}`;
    ctx.fillText(frame.timeRange, x + 28, y + 36);

    ctx.fillStyle = "#f8fafc";
    ctx.font = `800 15px ${fontFam}`;
    ctx.fillText(
      frame.phaseTitle.replace(/^CẢNH \d+\s*·\s*/, "").slice(0, 26),
      x + 154,
      y + 36
    );

    // Khung Ảnh Minh Họa
    const imgX = x + 16;
    const imgY = y + 60;
    const imgW = colW - 32;
    const imgH = 520;

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(imgX, imgY, imgW, imgH, 14);
    ctx.clip();
    ctx.fillStyle = "#020617";
    ctx.fillRect(imgX, imgY, imgW, imgH);

    const im = loadedImages[idx];
    if (im && im.width > 0 && im.height > 0) {
      const ir = im.width / im.height;
      const cr = imgW / imgH;
      let dw = imgW;
      let dh = imgH;
      let ox = imgX;
      let oy = imgY;
      if (ir > cr) {
        dh = imgH;
        dw = imgH * ir;
        ox = imgX + (imgW - dw) / 2;
      } else {
        dw = imgW;
        dh = imgW / ir;
        oy = imgY + (imgH - dh) / 2;
      }
      ctx.drawImage(im, ox, oy, dw, dh);
    }

    // Băng chữ Overlay trực quan ngay dưới chân khung hình
    if (frame.overlayText) {
      const ovGrad = ctx.createLinearGradient(0, imgY + imgH - 120, 0, imgY + imgH);
      ovGrad.addColorStop(0, "rgba(2,6,23,0)");
      ovGrad.addColorStop(1, "rgba(2,6,23,0.92)");
      ctx.fillStyle = ovGrad;
      ctx.fillRect(imgX, imgY + imgH - 120, imgW, 120);

      ctx.fillStyle = "#fde047";
      ctx.font = `900 17px ${fontFam}`;
      const ovLines = wrapSheetText(ctx, frame.overlayText.toUpperCase(), imgW - 28, 2);
      ovLines.forEach((ln, li) => {
        ctx.fillText(ln, imgX + 14, imgY + imgH - 42 + li * 22);
      });
    }
    ctx.restore();

    // Khối Kịch Bản Chi Tiết bên dưới ảnh
    let cursorY = imgY + imgH + 30;
    const drawBlock = (label: string, labelColor: string, content: string, maxL: number) => {
      ctx.fillStyle = labelColor;
      ctx.font = `800 13px ${fontFam}`;
      ctx.fillText(label, imgX, cursorY);
      cursorY += 22;

      ctx.fillStyle = "#cbd5e1";
      ctx.font = `600 15px ${fontFam}`;
      const lines = wrapSheetText(ctx, content || "—", imgW, maxL);
      lines.forEach((ln) => {
        ctx.fillText(ln, imgX, cursorY);
        cursorY += 22;
      });
      cursorY += 16;
    };

    drawBlock("🏷️ CHỮ NỔI MÀN HÌNH (TEXT OVERLAY):", "#38bdf8", frame.overlayText, 3);
    drawBlock("🎙️ LỜI THOẠI / VOICEOVER (VO):", "#a78bfa", frame.voiceover, 5);
    drawBlock("🔊 ÂM THANH & HIỆU ỨNG (SFX):", "#34d399", frame.sfx, 3);
  });

  await new Promise<void>((resolve) => {
    canvas.toBlob((blob) => {
      if (blob) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `storyboard-${params.projectSlug}-${Date.now()}.png`;
        a.click();
        URL.revokeObjectURL(url);
      }
      resolve();
    }, "image/png");
  });
}

export function StoryboardTab({
  project,
  initialAsset,
  onProjectUpdated,
  onShowToast,
}: StoryboardTabProps) {
  const storyboards: StoryboardDTO[] = useMemo(
    () => project.storyboards || [],
    [project.storyboards]
  );

  const [selectedFormula, setSelectedFormula] =
    useState<StoryboardFormulaKey>("UGC_HANDCAM");
  const [customIdea, setCustomIdea] = useState("");
  const [channel, setChannel] = useState<string>("TikTok Game Ads");
  const [aspectRatio, setAspectRatio] = useState<AspectRatioKey>("9:16");
  const [selectedRefKey, setSelectedRefKey] = useState<string>("");
  const [referenceMode, setReferenceMode] = useState<
    "EMBED_IN_GAMEPLAY" | "INSPIRE_ALL"
  >("EMBED_IN_GAMEPLAY");
  const [generating, setGenerating] = useState(false);
  const [uploadingQuickAsset, setUploadingQuickAsset] = useState(false);

  const [activeStoryboardId, setActiveStoryboardId] = useState<string>(
    storyboards[0]?.id || ""
  );
  const [editHooks, setEditHooks] = useState<string[]>([]);
  const [editFrames, setEditFrames] = useState<StoryboardFrameDTO[]>([]);
  const [isDirty, setIsDirty] = useState(false);
  const [savingEdits, setSavingEdits] = useState(false);
  const [regeneratingFrameIdx, setRegeneratingFrameIdx] = useState<
    number | null
  >(null);
  const [exportingPNG, setExportingPNG] = useState(false);
  const [pushingKanban, setPushingKanban] = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [renderingVideo, setRenderingVideo] = useState(false);
  const [videoPct, setVideoPct] = useState(0);
  const [renderedVideo, setRenderedVideo] =
    useState<RenderedVideoAdResult | null>(null);

  // Danh sách hợp nhất Ảnh Thật Game + Ảnh Demo Mẫu để gài vào Storyboard
  const availableAssets = useMemo(() => {
    const real = (project.gameAssets || []).map((a) => ({
      key: `real:${a.id}`,
      label: `📸 Ảnh Thật: ${a.title}`,
      title: a.title,
      imageUrl: a.imageUrl,
      isReal: true,
    }));
    const demos = CURATED_DEMO_ASSETS.map((d) => ({
      key: `demo:${d.id}`,
      label: `🎯 Demo: ${d.title}`,
      title: d.title,
      imageUrl: d.imageUrl,
      isReal: false,
    }));
    return [...real, ...demos];
  }, [project.gameAssets]);

  // Nếu nhảy từ Kho Ảnh Thật sang với initialAsset thì tự động chọn sẵn
  useEffect(() => {
    if (!initialAsset) return;
    const found = availableAssets.find(
      (a) => a.imageUrl === initialAsset.imageUrl
    );
    if (found) {
      setSelectedRefKey(found.key);
      setReferenceMode("EMBED_IN_GAMEPLAY");
    }
  }, [initialAsset, availableAssets]);

  // Khi chuyển dự án hoặc danh sách storyboard thay đổi
  useEffect(() => {
    if (storyboards.length === 0) {
      setActiveStoryboardId("");
      setEditHooks([]);
      setEditFrames([]);
      setIsDirty(false);
      return;
    }
    const exists = storyboards.some((s) => s.id === activeStoryboardId);
    if (!exists) {
      setActiveStoryboardId(storyboards[0].id);
    }
  }, [project.id, storyboards, activeStoryboardId]);

  const activeStoryboard = useMemo(
    () =>
      storyboards.find((s) => s.id === activeStoryboardId) ||
      storyboards[0] ||
      null,
    [storyboards, activeStoryboardId]
  );

  useEffect(() => {
    if (!activeStoryboard) return;
    try {
      setEditHooks(JSON.parse(activeStoryboard.hooksJson || "[]"));
      setEditFrames(JSON.parse(activeStoryboard.framesJson || "[]"));
      setIsDirty(false);
      setRenderedVideo(null);
    } catch {
      setEditHooks([]);
      setEditFrames([]);
    }
  }, [activeStoryboard]);

  const selectedRefObj = availableAssets.find((a) => a.key === selectedRefKey);

  const handleQuickUploadRealImage = async (file: File | undefined) => {
    if (!file) return;
    setUploadingQuickAsset(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error("Lỗi đọc ảnh"));
        reader.onload = () => {
          const im = new Image();
          im.onerror = () => reject(new Error("Ảnh không hợp lệ"));
          im.onload = () => {
            const scale = Math.min(1, 1440 / Math.max(im.width, im.height));
            const c = document.createElement("canvas");
            c.width = Math.round(im.width * scale);
            c.height = Math.round(im.height * scale);
            c.getContext("2d")?.drawImage(im, 0, 0, c.width, c.height);
            resolve(c.toDataURL("image/jpeg", 0.88));
          };
          im.src = String(reader.result);
        };
        reader.readAsDataURL(file);
      });

      const res = await fetch("/api/game-assets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save_data_url",
          projectId: project.id,
          kind: "REAL_GAME",
          title: file.name.replace(/\.[^.]+$/, "") || "Ảnh Gameplay Thật",
          dataUrl,
        }),
      });
      const data = await res.json();
      if (res.ok && data.project && data.asset) {
        onProjectUpdated(data.project);
        setSelectedRefKey(`real:${data.asset.id}`);
        setReferenceMode("EMBED_IN_GAMEPLAY");
        onShowToast(
          `📸 Đã tải ảnh thật "${data.asset.title}" và chọn gài vào Storyboard!`
        );
      }
    } catch (err: any) {
      onShowToast(err?.message || "Không thể tải ảnh lên.");
    } finally {
      setUploadingQuickAsset(false);
    }
  };

  const handleGenerateStoryboard = async () => {
    setGenerating(true);
    onShowToast(
      "🎬 Đạo diễn AI đang viết 3 Hook A/B/C và vẽ song song 4 khung hình thật (khoảng 6-12s)..."
    );
    try {
      const res = await fetch("/api/ai/storyboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: project.id,
          formula: selectedFormula,
          customIdea,
          channel,
          aspectRatio,
          referenceImageUrl: selectedRefObj?.imageUrl || "",
          referenceTitle: selectedRefObj?.title || "",
          referenceMode,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Lỗi tạo Storyboard");
      if (data.project) {
        onProjectUpdated(data.project);
      }
      if (data.storyboard?.id) {
        setActiveStoryboardId(data.storyboard.id);
      }
      onShowToast(
        "✅ Đã dựng xong Kịch bản & 4 Khung Hình Storyboard Thật! Bạn có thể sửa lời thoại hoặc xuất file .PNG ngay."
      );
    } catch (err: any) {
      onShowToast(err?.message || "Không thể tạo Storyboard lúc này.");
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveEdits = async (
    overrideFrames?: StoryboardFrameDTO[],
    overrideHooks?: string[]
  ) => {
    if (!activeStoryboard) return;
    setSavingEdits(true);
    try {
      const res = await fetch("/api/ai/storyboard", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storyboardId: activeStoryboard.id,
          action: "update_content",
          hooks: overrideHooks ?? editHooks,
          frames: overrideFrames ?? editFrames,
        }),
      });
      const data = await res.json();
      if (res.ok && data.project) {
        onProjectUpdated(data.project);
        setIsDirty(false);
        onShowToast("💾 Đã lưu cập nhật Kịch bản & Storyboard!");
      }
    } finally {
      setSavingEdits(false);
    }
  };

  const handleRegenerateSingleFrame = async (frameIdx: number) => {
    if (!activeStoryboard) return;
    setRegeneratingFrameIdx(frameIdx);
    onShowToast(`🎨 AI đang vẽ lại hình mới cho Cảnh ${frameIdx + 1}...`);
    try {
      if (isDirty) {
        await handleSaveEdits();
      }
      const f = editFrames[frameIdx];
      const res = await fetch("/api/ai/storyboard", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storyboardId: activeStoryboard.id,
          action: "regenerate_frame",
          frameIndex: frameIdx,
          customPrompt: `${f?.visualDescription || ""} ${
            f?.overlayText || ""
          } cho game ${project.name}`,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Lỗi vẽ lại cảnh");
      if (data.project) {
        onProjectUpdated(data.project);
      }
      onShowToast(`✅ Đã vẽ xong hình mới cho Cảnh ${frameIdx + 1}!`);
    } catch (err: any) {
      onShowToast(err?.message || "Không thể vẽ lại cảnh này.");
    } finally {
      setRegeneratingFrameIdx(null);
    }
  };

  const handleSwapFrameWithAsset = async (
    frameIdx: number,
    assetUrl: string,
    assetLabel: string
  ) => {
    if (!assetUrl) return;
    const next = editFrames.map((f, idx) =>
      idx === frameIdx
        ? { ...f, imageUrl: assetUrl, imageSource: assetLabel }
        : f
    );
    setEditFrames(next);
    await handleSaveEdits(next);
  };

  const handleDeleteStoryboard = async (id: string) => {
    const res = await fetch(
      `/api/ai/storyboard?id=${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );
    const data = await res.json();
    if (res.ok && data.project) {
      onProjectUpdated(data.project);
      onShowToast("🗑️ Đã xóa kịch bản Storyboard.");
    }
  };

  const buildFullScriptMarkdown = () => {
    if (!activeStoryboard) return "";
    return [
      `# 🎬 KỊCH BẢN & STORYBOARD VIDEO UA: ${activeStoryboard.title}`,
      `- **Dự án Game:** ${project.name} (${project.industry})`,
      `- **Kênh triển khai:** ${activeStoryboard.channel} · **Tỷ lệ khung hình:** ${activeStoryboard.aspectRatio}`,
      "",
      "## 🔥 3 PHƯƠNG ÁN HOOK 3 GIÂY ĐẦU (A/B/C TEST)",
      ...editHooks.map(
        (h, i) => `- **Hook ${String.fromCharCode(65 + i)}:** ${h}`
      ),
      "",
      "## 🎞️ CHI TIẾT 4 PHÂN CẢNH QUAY / DỰNG",
      ...editFrames.map(
        (f) =>
          `### [${f.timeRange}] ${f.phaseTitle}\n- **Cảnh quay / Visual:** ${f.visualDescription}\n- **Chữ nổi màn hình (Overlay):** ${f.overlayText}\n- **Lời thoại (VO):** ${f.voiceover}\n- **Âm thanh (SFX):** ${f.sfx}`
      ),
    ].join("\n");
  };

  const handleCopyFullScript = async () => {
    const md = buildFullScriptMarkdown();
    if (!md) return;
    await navigator.clipboard.writeText(md);
    onShowToast("📋 Đã copy trọn bộ Kịch bản 4 cảnh sẵn sàng gửi đội dựng Video!");
  };

  const handleDownloadMarkdown = () => {
    const md = buildFullScriptMarkdown();
    if (!md) return;
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `kich-ban-${project.slug}-${Date.now()}.md`;
    a.click();
    URL.revokeObjectURL(url);
    onShowToast("📄 Đã tải file Kịch bản chi tiết (.MD)!");
  };

  const handleExportSheetPNG = async () => {
    if (!activeStoryboard || editFrames.length === 0) return;
    setExportingPNG(true);
    try {
      await exportStoryboardCompositePNG({
        projectSlug: project.slug,
        projectName: project.name,
        storyboardTitle: activeStoryboard.title,
        channel: activeStoryboard.channel,
        aspectRatio: activeStoryboard.aspectRatio,
        hooks: editHooks,
        frames: editFrames,
      });
      onShowToast(
        "🖼️ Đã xuất Bảng Storyboard Tổng Hợp (.PNG 1920×1380) gồm cả 4 khung hình + lời thoại!"
      );
    } catch (err: any) {
      onShowToast(err?.message || "Không thể xuất file PNG Storyboard.");
    } finally {
      setExportingPNG(false);
    }
  };

  const handleRenderRealVideoFromStoryboard = async () => {
    if (!activeStoryboard || editFrames.length === 0) return;
    setRenderingVideo(true);
    setVideoPct(0);
    onShowToast(
      "🎥 Đang kết xuất Video Quảng Cáo chuyển động thật (12s · 720×1280 · Có Nhạc & SFX)..."
    );
    try {
      const vid = await renderMotionVideoAd({
        slug: project.slug,
        gameName: project.name,
        imageUrls: editFrames.map((f) => f.imageUrl),
        font: VIETNAMESE_AD_FONTS[0],
        hookOverlay:
          editFrames[0]?.overlayText || "SIÊU PHẨM ĐÁNG CHƠI NHẤT NĂM!",
        gameplayOverlay:
          editFrames[1]?.overlayText || "GAMEPLAY THẬT MƯỢT 60FPS",
        climaxOverlay:
          editFrames[2]?.overlayText || "NHẬN QUÀ TÂN THỦ SSR",
        endcardCta:
          editFrames[3]?.overlayText || `TẢI ${project.name.toUpperCase()}`,
        damageCallout: /puzzle|giải đố|casual/i.test(project.industry)
          ? "COMBO x25 PERFECT!"
          : "CRIT -99,999 HP!",
        giftcode: "TANTHU999",
        durationSec: 12,
        onProgress: (pct) => setVideoPct(pct),
      });
      setRenderedVideo(vid);
      triggerBlobDownload(vid.blob, vid.filename);
      onShowToast(
        `🎉 Đã kết xuất & tải xuống Video Quảng Cáo (.${vid.ext.toUpperCase()}) từ 4 cảnh Storyboard!`
      );
    } catch (err: any) {
      onShowToast(err?.message || "Không thể kết xuất Video lúc này.");
    } finally {
      setRenderingVideo(false);
    }
  };

  const handlePushToKanban = async () => {
    if (!activeStoryboard) return;
    setPushingKanban(true);
    try {
      if (isDirty) await handleSaveEdits();
      const res = await fetch("/api/ai/storyboard", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storyboardId: activeStoryboard.id,
          action: "push_to_kanban",
        }),
      });
      const data = await res.json();
      if (res.ok && data.project) {
        onProjectUpdated(data.project);
        onShowToast(
          "📌 Đã đẩy Storyboard 4 cảnh lên Kệ Ảnh & Bàn Kiểm Duyệt để nghiệm thu Set Camp!"
        );
      }
    } finally {
      setPushingKanban(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* KHỐI 1: BÀN ĐẠO DIỄN TỰ ĐỘNG — CHỌN CÔNG THỨC VIDEO + GÀI ẢNH THẬT GAME */}
      <section className="rounded-2xl border border-indigo-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-rose-600 to-indigo-600 text-white shadow-sm">
              <Clapperboard className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">
                Xưởng Đạo Diễn Kịch Bản Video & Storyboard 4 Cảnh Thật
              </h2>
              <p className="text-[11px] text-slate-500">
                Chọn 1 trong 5 công thức Video UA thắng CTR → Gài Ảnh Thật Game (tùy chọn) → AI tự viết 3 Hook A/B/C, lời thoại VO, SFX và vẽ đủ 4 khung hình thật
              </p>
            </div>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-indigo-300 bg-indigo-50 px-3 py-1.5 text-xs font-extrabold text-indigo-800 hover:bg-indigo-100">
            <Upload className="h-3.5 w-3.5" />
            {uploadingQuickAsset
              ? "Đang tải ảnh thật..."
              : "+ Tải Ảnh Thật Game Để Gài Vào Cảnh"}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              disabled={uploadingQuickAsset}
              onChange={(e) => {
                void handleQuickUploadRealImage(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </label>
        </div>

        {/* 5 Công thức Video UA 1-chạm */}
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
          {VIDEO_FORMULAS.map((f) => {
            const active = selectedFormula === f.key;
            return (
              <button
                key={f.key}
                type="button"
                onClick={() => setSelectedFormula(f.key)}
                className={`flex flex-col justify-between rounded-xl border p-2.5 text-left transition ${
                  active
                    ? "border-indigo-600 bg-indigo-50/90 ring-2 ring-indigo-500/20"
                    : "border-slate-200 bg-slate-50/60 hover:border-indigo-300 hover:bg-white"
                }`}
              >
                <div>
                  <span
                    className={`inline-block rounded-full px-2 py-0.5 text-[9px] font-extrabold ${
                      active
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    {f.badge}
                  </span>
                  <div className="mt-1 text-xs font-extrabold text-slate-900">
                    {f.title}
                  </div>
                </div>
                <p className="mt-1 text-[10px] leading-snug text-slate-600">
                  {f.desc}
                </p>
              </button>
            );
          })}
        </div>

        {/* Thanh cấu hình Ảnh Thật Game + Ý tưởng tùy chọn + Nút Tạo */}
        <div className="mt-3 grid grid-cols-1 gap-2.5 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <label className="mb-1 block text-[11px] font-bold text-slate-700">
              📸 Gài Ảnh Thật Game / Ảnh Demo Vào Storyboard:
            </label>
            <div className="flex gap-1.5">
              <select
                value={selectedRefKey}
                onChange={(e) => setSelectedRefKey(e.target.value)}
                className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-900"
              >
                <option value="">✨ Để AI tự vẽ mới toàn bộ 4 cảnh</option>
                {availableAssets.map((a) => (
                  <option key={a.key} value={a.key}>
                    {a.label}
                  </option>
                ))}
              </select>
              {selectedRefObj && (
                <select
                  value={referenceMode}
                  onChange={(e) =>
                    setReferenceMode(
                      e.target.value as "EMBED_IN_GAMEPLAY" | "INSPIRE_ALL"
                    )
                  }
                  className="w-40 rounded-xl border border-indigo-300 bg-indigo-50 px-2 py-2 text-[11px] font-bold text-indigo-900"
                >
                  <option value="EMBED_IN_GAMEPLAY">Gài vào Cảnh 2</option>
                  <option value="INSPIRE_ALL">Vẽ mới cả 4 cảnh</option>
                </select>
              )}
            </div>
          </div>

          <div className="lg:col-span-3">
            <label className="mb-1 block text-[11px] font-bold text-slate-700">
              Điểm nhấn muốn đưa vào kịch bản (Tùy chọn):
            </label>
            <input
              type="text"
              value={customIdea}
              onChange={(e) => setCustomIdea(e.target.value)}
              placeholder="VD: Nhấn mạnh săn Boss bang hội & tặng 100 vé quay..."
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-2 lg:col-span-2">
            <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-700">
                Kênh Ads
              </label>
              <select
                value={channel}
                onChange={(e) => setChannel(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-2 py-2 text-xs font-semibold text-slate-900"
              >
                {GAME_CHANNELS.map((ch) => (
                  <option key={ch} value={ch}>
                    {ch}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-700">
                Khung hình
              </label>
              <select
                value={aspectRatio}
                onChange={(e) =>
                  setAspectRatio(e.target.value as AspectRatioKey)
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-2 py-2 text-xs font-semibold text-slate-900"
              >
                <option value="9:16">9:16 Dọc</option>
                <option value="16:9">16:9 Ngang</option>
                <option value="1:1">1:1 Vuông</option>
              </select>
            </div>
          </div>

          <div className="flex items-end lg:col-span-3">
            <button
              type="button"
              disabled={generating}
              onClick={() => void handleGenerateStoryboard()}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-rose-600 via-indigo-600 to-cyan-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-md transition hover:opacity-95 disabled:opacity-55"
            >
              <Sparkles className="h-4 w-4" />
              {generating
                ? "Đang viết & vẽ 4 cảnh (6-12s)..."
                : "🎬 Viết Kịch Bản & Vẽ 4 Cảnh"}
            </button>
          </div>
        </div>
      </section>

      {/* KHỐI 2: DANH SÁCH STORYBOARD ĐÃ LƯU & BÀN DỰNG 4 KHUNG HÌNH */}
      {!activeStoryboard ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center shadow-sm">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            <Clapperboard className="h-6 w-6" />
          </div>
          <h3 className="mt-3 text-sm font-extrabold text-slate-900">
            Dự án &ldquo;{project.name}&rdquo; chưa có Bảng Storyboard nào
          </h3>
          <p className="mt-1 max-w-lg text-xs text-slate-500">
            Chọn công thức Video UA ở trên rồi bấm <b>🎬 Viết Kịch Bản &amp; Vẽ 4 Cảnh</b>. AI sẽ tự động viết 3 phương án Hook 3 giây đầu, chia timeline 25 giây, vẽ ảnh thật cho từng phân cảnh và cho phép xuất nguyên Bảng Storyboard `.PNG` gửi đội Editor!
          </p>
          <button
            type="button"
            disabled={generating}
            onClick={() => void handleGenerateStoryboard()}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-extrabold text-white shadow-md hover:bg-indigo-500 disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4" />
            {generating
              ? "Đang khởi tạo 4 cảnh Storyboard..."
              : `Tạo ngay Storyboard đầu tiên cho "${project.name}"`}
          </button>
        </div>
      ) : (
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          {/* Thanh chuyển đổi giữa các Storyboard của dự án + Thanh Xuất File 1-Chạm */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {storyboards.map((sb, idx) => {
                const isCurr = sb.id === activeStoryboard.id;
                return (
                  <div key={sb.id} className="inline-flex items-center">
                    <button
                      type="button"
                      onClick={() => setActiveStoryboardId(sb.id)}
                      className={`rounded-l-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                        isCurr
                          ? "border-indigo-600 bg-indigo-600 text-white"
                          : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      #{storyboards.length - idx} · {sb.title.slice(0, 34)}
                    </button>
                    <button
                      type="button"
                      title="Xóa kịch bản này"
                      onClick={() => void handleDeleteStoryboard(sb.id)}
                      className={`rounded-r-xl border border-l-0 px-2 py-1.5 text-xs transition ${
                        isCurr
                          ? "border-indigo-600 bg-indigo-700 text-indigo-100 hover:bg-rose-600 hover:text-white"
                          : "border-slate-200 bg-slate-50 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      }`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isDirty && (
                <button
                  type="button"
                  disabled={savingEdits}
                  onClick={() => void handleSaveEdits()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3 py-2 text-xs font-extrabold text-slate-950 shadow-sm hover:bg-amber-400"
                >
                  <Save className="h-3.5 w-3.5" />
                  {savingEdits ? "Đang lưu..." : "Lưu Chỉnh Sửa"}
                </button>
              )}

              <button
                type="button"
                disabled={renderingVideo}
                onClick={() => void handleRenderRealVideoFromStoryboard()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-rose-600 to-fuchsia-600 px-3.5 py-2 text-xs font-black text-white shadow-sm hover:opacity-95 disabled:opacity-55"
              >
                {renderingVideo ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Đang dựng Video {videoPct}%...
                  </>
                ) : (
                  <>
                    <Film className="h-3.5 w-3.5" />
                    Dựng &amp; Tải Video Ads (.MP4/.WebM 12s)
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={exportingPNG}
                onClick={() => void handleExportSheetPNG()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-emerald-500 disabled:opacity-50"
              >
                <ImageIcon className="h-3.5 w-3.5" />
                {exportingPNG
                  ? "Đang kết xuất..."
                  : "Xuất Ảnh Storyboard (.PNG)"}
              </button>

              <button
                type="button"
                onClick={() => void handleCopyFullScript()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50"
              >
                <Copy className="h-3.5 w-3.5" />
                Copy Kịch Bản
              </button>

              <button
                type="button"
                onClick={handleDownloadMarkdown}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50"
              >
                <FileDown className="h-3.5 w-3.5" />
                Tải .MD
              </button>

              <button
                type="button"
                disabled={pushingKanban}
                onClick={() => void handlePushToKanban()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-indigo-500 disabled:opacity-50"
              >
                <Layers className="h-3.5 w-3.5" />
                Đưa Lên Kệ Duyệt Camp
              </button>
            </div>
          </div>

          {/* TRÌNH XEM TRƯỚC VIDEO QUẢNG CÁO CHUYỂN ĐỘNG VỪA KẾT XUẤT TỪ 4 KHUNG STORYBOARD */}
          {renderedVideo && (
            <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border-2 border-fuchsia-400 bg-slate-950 p-4 text-white sm:flex-row">
              <div className="space-y-1.5">
                <span className="inline-block rounded-full bg-fuchsia-600 px-2.5 py-0.5 text-[10px] font-black text-white">
                  🎬 VIDEO QUẢNG CÁO CHUYỂN ĐỘNG 9:16 ĐÃ DỰNG XONG
                </span>
                <h4 className="text-sm font-extrabold text-white">
                  {renderedVideo.filename} (720×1280 · 30FPS · Có Nhạc 128 BPM &amp; SFX)
                </h4>
                <p className="max-w-xl text-xs text-slate-300">
                  Video đã tự động lồng chuyển động Zoom/Pan, Thanh máu mục tiêu, Số sát thương chí mạng, Phụ đề 4 cảnh Tiếng Việt và Màn hình chốt CTA. Bạn có thể up trực tiếp lên TikTok Ads / Facebook Reels!
                </p>
                <button
                  type="button"
                  onClick={() =>
                    triggerBlobDownload(
                      renderedVideo.blob,
                      renderedVideo.filename
                    )
                  }
                  className="mt-1 inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-black text-slate-950 hover:bg-emerald-400"
                >
                  <Download className="h-4 w-4" />
                  Tải Lại File Video (.{renderedVideo.ext.toUpperCase()})
                </button>
              </div>
              <video
                src={renderedVideo.objectUrl}
                controls
                autoPlay
                loop
                muted
                playsInline
                className="max-h-72 w-auto rounded-xl border border-slate-700 shadow-2xl"
              />
            </div>
          )}

          {/* 3 BIẾN THỂ HOOK 3 GIÂY ĐẦU (A / B / C TEST) */}
          <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-extrabold text-amber-950">
                🔥 3 Phương Án Hook 3 Giây Đầu (A/B/C Test Dừng Ngón Tay):
              </span>
              <span className="text-[11px] text-amber-800">
                Bấm vào ô để sửa trực tiếp hoặc Copy từng Hook
              </span>
            </div>
            <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
              {editHooks.map((hk, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-2 rounded-xl border border-amber-200 bg-white p-2.5 shadow-sm"
                >
                  <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-amber-500 text-[11px] font-black text-slate-950">
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <textarea
                    rows={2}
                    value={hk}
                    onChange={(e) => {
                      const next = [...editHooks];
                      next[idx] = e.target.value;
                      setEditHooks(next);
                      setIsDirty(true);
                    }}
                    className="min-w-0 flex-1 resize-none border-0 bg-transparent p-0 text-xs font-semibold text-slate-900 focus:outline-none"
                  />
                  <button
                    type="button"
                    title="Copy Hook này"
                    onClick={() => {
                      void navigator.clipboard.writeText(hk);
                      onShowToast(
                        `📋 Đã copy Hook ${String.fromCharCode(65 + idx)}!`
                      );
                    }}
                    className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* 4 KHUNG STORYBOARD HÌNH THẬT SONG SONG */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            {editFrames.map((frame, idx) => {
              const isRegen = regeneratingFrameIdx === idx;
              return (
                <div
                  key={idx}
                  className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 shadow-sm"
                >
                  {/* Header cảnh */}
                  <div className="flex items-center justify-between bg-slate-900 px-3 py-2 text-white">
                    <span className="rounded-md bg-indigo-500 px-2 py-0.5 text-[10px] font-black">
                      {frame.timeRange}
                    </span>
                    <span className="truncate pl-2 text-[11px] font-extrabold text-cyan-300">
                      {frame.phaseTitle}
                    </span>
                  </div>

                  {/* Khung Hình Thật */}
                  <div className="relative flex h-64 w-full items-center justify-center overflow-hidden bg-slate-950">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={frame.imageUrl}
                      alt={frame.phaseTitle}
                      onClick={() => setLightboxUrl(frame.imageUrl)}
                      className="h-full w-full cursor-zoom-in object-cover transition hover:scale-[1.02]"
                    />

                    {frame.imageSource && (
                      <span className="pointer-events-none absolute left-2 top-2 max-w-[75%] truncate rounded bg-slate-950/80 px-2 py-0.5 text-[9px] font-bold text-emerald-300">
                        {frame.imageSource}
                      </span>
                    )}

                    <button
                      type="button"
                      title="Tải ảnh lẻ của cảnh này"
                      onClick={() =>
                        void downloadCleanRealImage(
                          frame.imageUrl,
                          `${project.slug}-canh-${idx + 1}`
                        )
                      }
                      className="absolute right-2 top-2 rounded-lg bg-slate-950/80 p-1.5 text-white hover:bg-indigo-600"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </button>

                    {/* Băng chữ Overlay mô phỏng ngay trên chân khung hình */}
                    {frame.overlayText && (
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950 via-slate-950/80 to-transparent px-3 pb-2 pt-6 text-center">
                        <span className="text-[11px] font-black uppercase tracking-wide text-yellow-300 drop-shadow">
                          {frame.overlayText}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Thanh Đổi Ảnh Thật / Vẽ Lại Cảnh */}
                  <div className="flex items-center gap-1.5 border-b border-slate-200 bg-white px-2.5 py-2">
                    <button
                      type="button"
                      disabled={isRegen}
                      onClick={() => void handleRegenerateSingleFrame(idx)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-[10px] font-extrabold text-white hover:bg-indigo-500 disabled:opacity-50"
                    >
                      <RefreshCw
                        className={`h-3 w-3 ${isRegen ? "animate-spin" : ""}`}
                      />
                      {isRegen ? "Đang vẽ..." : "AI Vẽ Lại"}
                    </button>

                    <select
                      aria-label={`Đổi ảnh Cảnh ${idx + 1} bằng Ảnh Thật Game hoặc Demo`}
                      value=""
                      onChange={(e) => {
                        const chosen = availableAssets.find(
                          (a) => a.key === e.target.value
                        );
                        if (chosen) {
                          void handleSwapFrameWithAsset(
                            idx,
                            chosen.imageUrl,
                            chosen.label
                          );
                        }
                      }}
                      className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-slate-50 px-2 py-1 text-[10px] font-bold text-slate-700"
                    >
                      <option value="">📸 Đổi bằng Ảnh Thật / Demo...</option>
                      {availableAssets.map((a) => (
                        <option key={a.key} value={a.key}>
                          {a.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Các ô sửa trực tiếp Chữ màn hình / VO / SFX */}
                  <div className="flex flex-1 flex-col gap-2.5 p-3">
                    <div>
                      <label className="mb-0.5 block text-[10px] font-extrabold uppercase text-sky-700">
                        🏷️ Chữ nổi màn hình (Overlay):
                      </label>
                      <input
                        type="text"
                        value={frame.overlayText}
                        onChange={(e) => {
                          const next = editFrames.map((f, i) =>
                            i === idx
                              ? { ...f, overlayText: e.target.value }
                              : f
                          );
                          setEditFrames(next);
                          setIsDirty(true);
                        }}
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-900"
                      />
                    </div>

                    <div>
                      <label className="mb-0.5 block text-[10px] font-extrabold uppercase text-violet-700">
                        🎙️ Lời thoại / Voiceover (VO):
                      </label>
                      <textarea
                        rows={3}
                        value={frame.voiceover}
                        onChange={(e) => {
                          const next = editFrames.map((f, i) =>
                            i === idx
                              ? { ...f, voiceover: e.target.value }
                              : f
                          );
                          setEditFrames(next);
                          setIsDirty(true);
                        }}
                        className="w-full rounded-lg border border-slate-300 bg-white p-2 text-xs text-slate-800"
                      />
                    </div>

                    <div>
                      <label className="mb-0.5 block text-[10px] font-extrabold uppercase text-emerald-700">
                        🔊 Âm thanh & Nhạc (SFX):
                      </label>
                      <input
                        type="text"
                        value={frame.sfx}
                        onChange={(e) => {
                          const next = editFrames.map((f, i) =>
                            i === idx ? { ...f, sfx: e.target.value } : f
                          );
                          setEditFrames(next);
                          setIsDirty(true);
                        }}
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] text-slate-700"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Lightbox phóng to khung hình Storyboard */}
      {lightboxUrl && (
        <div
          onClick={() => setLightboxUrl(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[90vh] max-w-2xl overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 p-3 shadow-2xl"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={lightboxUrl}
              alt="Storyboard Frame Full"
              className="max-h-[78vh] w-auto rounded-xl object-contain"
            />
            <div className="mt-2 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() =>
                  void downloadCleanRealImage(
                    lightboxUrl,
                    `${project.slug}-storyboard-frame`
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-1.5 text-xs font-black text-slate-950"
              >
                <Download className="h-3.5 w-3.5" />
                Tải Ảnh Gốc Khung Cảnh Này
              </button>
              <button
                type="button"
                onClick={() => setLightboxUrl(null)}
                className="rounded-xl bg-slate-800 px-3.5 py-1.5 text-xs font-bold text-slate-200 hover:bg-slate-700"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
