"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Check,
  Download,
  ImagePlus,
  Layers,
  Palette,
  PlusCircle,
  Sparkles,
  Upload,
} from "lucide-react";
import {
  ASPECT_DIMENSIONS,
  AspectRatioKey,
  KanbanTaskDTO,
  ProjectDTO,
} from "@/types/office";
import { downloadCleanRealImage } from "../QuickCreativeBar";

type LayoutTemplate =
  | "BOTTOM_CLEAN"
  | "VIRAL_HOOK"
  | "PLAYABLE_BOSS"
  | "GIFTCODE_EVENT"
  | "ASO_STORE"
  | "CLEAN_RAW";

interface CreativeStudioTabProps {
  project: ProjectDTO;
  initialTask?: KanbanTaskDTO | null;
  onProjectUpdated: (project: ProjectDTO) => void;
  onShowToast: (msg: string) => void;
}

const ART_STYLES = [
  {
    label: "📸 Ảnh Chụp Thực Tế (Người thật / Đời thực như ChatGPT)",
    value:
      "Photorealistic real-life photograph shot on Sony A7R V 35mm f/1.4 lens, authentic natural lighting, realistic human skin and hands, shallow depth of field",
  },
  {
    label: "⚔️ 3D Unreal Engine 5 RPG / Điện Ảnh Chân Thực",
    value:
      "AAA 3D mobile game Unreal Engine 5 key art, dramatic volumetric lighting, glowing weapon VFX, ultra detailed",
  },
  {
    label: "🌸 2D Anime Gacha / Cel-Shading Sắc Nét",
    value:
      "High-budget 2D anime mobile gacha splash art, vibrant cel-shaded character illustration, dynamic aura particles",
  },
  {
    label: "🧩 3D Casual / Puzzle Khối Gỗ & Pha Lê",
    value:
      "Bright colorful 3D tactile casual mobile puzzle game render, glossy blocks and gems, satisfying high contrast lighting",
  },
  {
    label: "🏰 Chiến Thuật SLG / Công Thành Chiến",
    value:
      "Epic isometric 4X strategy mobile war game key art, massive castle siege battle, cinematic golden hour lighting",
  },
  {
    label: "🔫 Bắn Súng Sci-Fi / Cyberpunk Shooter",
    value:
      "Futuristic tactical hero shooter mobile game art, neon rim lighting, intense combat pose, crisp depth of field",
  },
];

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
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
  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.closePath();
}

export function CreativeStudioTab({
  project,
  initialTask,
  onProjectUpdated,
  onShowToast,
}: CreativeStudioTabProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Bước 1: Sinh ảnh AI gốc hoặc tải ảnh lên
  const [prompt, setPrompt] = useState(
    project.industry.toLowerCase().includes("puzzle")
      ? "Colorful 3D wooden and glowing crystal blocks exploding in a rainbow combo on a dark wood puzzle board"
      : "Legendary martial arts swordsman unleashing a giant glowing blue dragon slash against a shadow demon boss"
  );
  const [aspectRatio, setAspectRatio] = useState<AspectRatioKey>("9:16");
  const [artStyle, setArtStyle] = useState(ART_STYLES[0].value);
  const [generatingAI, setGeneratingAI] = useState(false);
  const [lastGeneratorSource, setLastGeneratorSource] = useState<string>("");

  // Nguồn ảnh hiện tại đang đưa lên bàn dựng Canvas
  const [bgImageUrl, setBgImageUrl] = useState<string>(
    project.tasks.find((t) => t.imageUrl)?.imageUrl ||
      "/generated/rpg-boss-playable.jpg"
  );
  const [logoImageUrl, setLogoImageUrl] = useState<string>("");
  const [galleryFiles, setGalleryFiles] = useState<
    Array<{ name: string; url: string }>
  >([]);

  // Bước 2: Đóng chữ Tiếng Việt & UI Quảng cáo lên Canvas độ phân giải thực (Mặc định BOTTOM_CLEAN không che mặt nhân vật!)
  const [template, setTemplate] = useState<LayoutTemplate>("BOTTOM_CLEAN");
  const [topTag, setTopTag] = useState("");
  const [headline, setHeadline] = useState(project.name.toUpperCase());
  const [subtext, setSubtext] = useState(
    project.keyMessage.slice(0, 52).toUpperCase()
  );
  const [ctaText, setCtaText] = useState("TẢI GAME MIỄN PHÍ");
  const [accentColor, setAccentColor] = useState("#ef4444");
  const [copyVariantIdx, setCopyVariantIdx] = useState(0);
  const [attachTaskId, setAttachTaskId] = useState<string>(
    project.tasks[0]?.id || ""
  );
  const [savingToTask, setSavingToTask] = useState(false);

  const refreshGallery = useCallback(() => {
    fetch(`/api/ai/generate-image?projectId=${encodeURIComponent(project.id)}`)
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.files)) setGalleryFiles(d.files);
      })
      .catch(() => {});
  }, [project.id]);

  useEffect(() => {
    refreshGallery();
  }, [refreshGallery]);

  const buildSmartBannerCopyVariants = useCallback(() => {
    const cleanGame = project.name.toUpperCase();
    const msgClean = project.keyMessage
      .replace(/\s+/g, " ")
      .replace(/\.+!/g, "!")
      .trim();
    const parts = msgClean
      .split(/[—\-|!.]/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 8);
    const offer1 = (parts[0] || "CÀY CHAY LÊN VIP · SĂN ĐỒ HIẾM")
      .slice(0, 48)
      .toUpperCase();
    const offer2 = (parts[1] || "ĐĂNG NHẬP NHẬN QUÀ TÂN THỦ SSR")
      .slice(0, 48)
      .toUpperCase();

    return [
      {
        tag: "SIÊU PHẨM ĐÁNG CHƠI NHẤT NĂM",
        hl: cleanGame,
        sub: offer1,
        cta: "TẢI GAME MIỄN PHÍ",
      },
      {
        tag: "PHÚC LỢI MỞ SERVER MỚI",
        hl: cleanGame,
        sub: offer2,
        cta: "NHẬN QUÀ TÂN THỦ",
      },
      {
        tag: "ĐỒ HỌA ĐỈNH CAO · CHIẾN ĐÃ TAY",
        hl: cleanGame,
        sub: `${offer1.slice(0, 26)} · FREE VIP`,
        cta: "VÀO CHIẾN NGAY",
      },
      {
        tag: "★ 4.9 · CỘNG ĐỒNG ĐÔNG VUI",
        hl: cleanGame,
        sub: offer2,
        cta: "CHƠI THỬ NGAY",
      },
    ];
  }, [project.name, project.keyMessage]);

  useEffect(() => {
    const variants = buildSmartBannerCopyVariants();
    const v0 = variants[0];
    setTemplate("BOTTOM_CLEAN");
    setTopTag(v0.tag);
    setHeadline(v0.hl);
    setSubtext(v0.sub);
    setCtaText(v0.cta);
    setCopyVariantIdx(0);

    if (initialTask && initialTask.imageUrl) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      setBgImageUrl(initialTask.imageUrl);
      setAttachTaskId(initialTask.id);
      setPrompt(
        initialTask.title.replace(/^\[.*?\]\s*/, "") || project.name
      );
      return;
    }
    setAttachTaskId(project.tasks[0]?.id || "");
    const firstWithImg = project.tasks.find(
      (t) => t.imageUrl && !t.imageUrl.startsWith("/api/image-proxy")
    );
    if (firstWithImg?.imageUrl) {
      setBgImageUrl(firstWithImg.imageUrl);
    }
  }, [
    project.id,
    project.name,
    project.tasks,
    initialTask,
    buildSmartBannerCopyVariants,
  ]);

  // Vẽ trực tiếp lên HTML5 Canvas ở đúng độ phân giải chuẩn chạy Ads (1080x1920 / 1080x1080 / 1920x1080)
  const renderAdCanvas = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dims = ASPECT_DIMENSIONS[aspectRatio];
    canvas.width = dims.exportW;
    canvas.height = dims.exportH;
    const W = dims.exportW;
    const H = dims.exportH;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Nền mặc định trong lúc tải ảnh
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 0, W, H);

    // Nạp ảnh nền thật
    await new Promise<void>((resolve) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        // Cover-fit không méo tỷ lệ
        const imgRatio = img.width / img.height;
        const canvasRatio = W / H;
        let drawW = W;
        let drawH = H;
        let offsetX = 0;
        let offsetY = 0;

        if (imgRatio > canvasRatio) {
          drawH = H;
          drawW = H * imgRatio;
          offsetX = (W - drawW) / 2;
        } else {
          drawW = W;
          drawH = W / imgRatio;
          offsetY = (H - drawH) / 2;
        }
        ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
        resolve();
      };
      img.onerror = () => resolve();
      img.src = bgImageUrl;
    });

    if (template === "CLEAN_RAW") {
      return;
    }

    // Phủ lớp Gradient: ở chế độ BOTTOM_CLEAN thì không phủ đen phần đầu/mặt nhân vật!
    if (template !== "BOTTOM_CLEAN") {
      const topGrad = ctx.createLinearGradient(0, 0, 0, H * 0.32);
      topGrad.addColorStop(0, "rgba(2, 6, 23, 0.85)");
      topGrad.addColorStop(1, "rgba(2, 6, 23, 0)");
      ctx.fillStyle = topGrad;
      ctx.fillRect(0, 0, W, H * 0.32);
    }

    const botGrad = ctx.createLinearGradient(0, H * 0.54, 0, H);
    botGrad.addColorStop(0, "rgba(2, 6, 23, 0)");
    botGrad.addColorStop(0.62, "rgba(2, 6, 23, 0.84)");
    botGrad.addColorStop(1, "rgba(2, 6, 23, 0.96)");
    ctx.fillStyle = botGrad;
    ctx.fillRect(0, H * 0.54, W, H * 0.46);

    const pad = Math.round(W * 0.055);

    // 1. Vẽ Top Banner tùy theo Layout (chế độ BOTTOM_CLEAN giữ trống phần trên để không che mặt!)
    if (template === "PLAYABLE_BOSS") {
      // Thanh máu Boss Playable
      ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
      drawRoundedRect(ctx, pad, pad, W - pad * 2, Math.round(H * 0.065), 24);
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#f43f5e";
      ctx.stroke();

      ctx.fillStyle = "#e11d48";
      drawRoundedRect(
        ctx,
        pad + 8,
        pad + 8,
        Math.round((W - pad * 2 - 16) * 0.22),
        Math.round(H * 0.065) - 16,
        18
      );
      ctx.fill();

      ctx.font = `900 ${Math.round(W * 0.036)}px system-ui, -apple-system, sans-serif`;
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(
        topTag || "⚡ BOSS CÒN 5% MÁU — CHẠM KẾT LIỄU!",
        W / 2,
        pad + Math.round(H * 0.0325)
      );
    } else if (template === "ASO_STORE") {
      // Huy hiệu App Store Featured
      ctx.fillStyle = "#10b981";
      drawRoundedRect(ctx, pad, pad, Math.round(W * 0.48), Math.round(W * 0.072), 999);
      ctx.fill();
      ctx.font = `800 ${Math.round(W * 0.032)}px system-ui, sans-serif`;
      ctx.fillStyle = "#022c22";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("★ 4.9 · TOP GAME FEATURED", pad + Math.round(W * 0.24), pad + Math.round(W * 0.036));
    } else if (template !== "BOTTOM_CLEAN" && topTag.trim()) {
      // Băng rôn Viral Hook trên cùng
      const tagFontSize = Math.round(W * 0.042);
      ctx.font = `900 ${tagFontSize}px system-ui, -apple-system, sans-serif`;
      const tagLines = wrapCanvasText(ctx, topTag.toUpperCase(), W - pad * 3);
      const boxH = tagLines.length * (tagFontSize * 1.28) + 36;

      ctx.fillStyle = accentColor;
      drawRoundedRect(ctx, pad, pad, W - pad * 2, boxH, 24);
      ctx.fill();

      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      tagLines.forEach((line, i) => {
        ctx.fillText(
          line,
          W / 2,
          pad + 22 + tagFontSize * 0.55 + i * (tagFontSize * 1.28)
        );
      });
    }

    // 2. Vẽ Logo / Icon Game nếu người dùng tải lên
    let bottomCursorY = H - pad;

    // Nút CTA lớn ở đáy
    if (ctaText.trim()) {
      const ctaH = Math.round(W * 0.125);
      const ctaY = bottomCursorY - ctaH;

      ctx.fillStyle = "#10b981";
      drawRoundedRect(ctx, pad, ctaY, W - pad * 2, ctaH, 28);
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.strokeStyle = "#a7f3d0";
      ctx.stroke();

      ctx.font = `900 ${Math.round(W * 0.048)}px system-ui, -apple-system, sans-serif`;
      ctx.fillStyle = "#022c22";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`${ctaText.toUpperCase()}  ➔`, W / 2, ctaY + ctaH / 2);

      bottomCursorY = ctaY - 26;
    }

    // Hộp Giftcode / Subtext
    if (subtext.trim()) {
      const subH = Math.round(W * 0.082);
      const subY = bottomCursorY - subH;

      ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
      drawRoundedRect(ctx, pad, subY, W - pad * 2, subH, 20);
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#fbbf24";
      ctx.stroke();

      ctx.font = `800 ${Math.round(W * 0.035)}px system-ui, -apple-system, sans-serif`;
      ctx.fillStyle = "#fde047";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(subtext, W / 2, subY + subH / 2);

      bottomCursorY = subY - 26;
    }

    // Tiêu đề chính (Headline Tiếng Việt có viền đen nổi bật)
    if (headline.trim()) {
      const headSize = Math.round(W * 0.068);
      ctx.font = `900 ${headSize}px system-ui, -apple-system, sans-serif`;
      const lines = wrapCanvasText(ctx, headline, W - pad * 2);
      const lineStep = headSize * 1.18;
      const startY = bottomCursorY - (lines.length - 1) * lineStep - headSize * 0.4;

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineWidth = Math.max(8, Math.round(W * 0.012));
      ctx.strokeStyle = "#020617";
      ctx.lineJoin = "round";

      lines.forEach((line, idx) => {
        const y = startY + idx * lineStep;
        ctx.strokeText(line, W / 2, y);
        ctx.fillStyle = "#ffffff";
        ctx.fillText(line, W / 2, y);
      });

      bottomCursorY = startY - headSize * 0.8;
    }

    if (logoImageUrl) {
      await new Promise<void>((resolve) => {
        const logo = new Image();
        logo.crossOrigin = "anonymous";
        logo.onload = () => {
          const size = Math.round(W * 0.16);
          const lx = W / 2 - size / 2;
          const ly = bottomCursorY - size - 10;
          ctx.save();
          drawRoundedRect(ctx, lx, ly, size, size, 28);
          ctx.clip();
          ctx.drawImage(logo, lx, ly, size, size);
          ctx.restore();
          resolve();
        };
        logo.onerror = () => resolve();
        logo.src = logoImageUrl;
      });
    }
  }, [
    aspectRatio,
    bgImageUrl,
    template,
    topTag,
    headline,
    subtext,
    ctaText,
    accentColor,
    logoImageUrl,
  ]);

  useEffect(() => {
    renderAdCanvas();
  }, [renderAdCanvas]);

  // Gọi AI vẽ ảnh nền thật mới 100%
  const handleGenerateNewAIArtwork = async (
    overridePrompt?: string,
    overrideStyle?: string
  ) => {
    const finalPrompt = (overridePrompt ?? prompt).trim();
    const finalStyle = overrideStyle ?? artStyle;
    if (!finalPrompt) return;
    setGeneratingAI(true);
    onShowToast(
      "🎨 AI đang vẽ ảnh thật sắc nét cho bạn (khoảng 4-10 giây)..."
    );
    try {
      const res = await fetch("/api/ai/generate-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gameName: project.name,
          genre: project.industry,
          customPrompt: finalPrompt,
          artStyle: finalStyle,
          aspectRatio,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Lỗi tạo ảnh AI");
      if (data.image?.imageUrl) {
        setBgImageUrl(data.image.imageUrl);
        setLastGeneratorSource(data.image.source || "AI Generator");
        refreshGallery();
        onShowToast(
          `✅ Đã vẽ xong ảnh thật bằng ${data.image.source}! Bạn có thể tải ảnh gốc sạch hoặc đóng chữ PNG ngay.`
        );
      }
    } catch (err: any) {
      onShowToast(err?.message || "Không thể vẽ ảnh AI lúc này.");
    } finally {
      setGeneratingAI(false);
    }
  };

  // Tải file .PNG chuẩn kích thước pixel thật về máy tính để chạy Ads
  const handleDownloadHighResPNG = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dims = ASPECT_DIMENSIONS[aspectRatio];
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `ad-${project.slug}-${dims.exportW}x${dims.exportH}-${Date.now()}.png`;
      a.click();
      URL.revokeObjectURL(url);
      onShowToast(
        `⬇️ Đã xuất file .PNG (${dims.exportW}×${dims.exportH}px) sắc nét sẵn sàng chạy Ads!`
      );
    }, "image/png");
  };

  // Lưu file .PNG đã đóng chữ vào thẻ công việc Kanban hoặc tạo thẻ mới
  const handleSaveBannerToKanban = async (createNewTask: boolean) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setSavingToTask(true);
    try {
      const exportedDataUrl = canvas.toDataURL("image/png");
      if (!createNewTask && attachTaskId) {
        const res = await fetch("/api/ai/generate-image", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            exportedDataUrl,
            taskId: attachTaskId,
            imageType:
              template === "PLAYABLE_BOSS"
                ? "PLAYABLE_ENDCARD"
                : template === "ASO_STORE"
                ? "ASO_SCREENSHOT"
                : "HOOK_KEYFRAME",
          }),
        });
        const d = await res.json();
        if (res.ok && d.project) {
          onProjectUpdated(d.project);
          refreshGallery();
          onShowToast("📌 Đã gắn file Banner .PNG hoàn chỉnh vào thẻ Kanban!");
        }
      } else {
        // Lưu file ảnh lên server rồi tạo thẻ mới ở cột Chờ duyệt Creative
        const upRes = await fetch("/api/ai/generate-image", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ exportedDataUrl }),
        });
        const upData = await upRes.json();
        if (upRes.ok && upData.imageUrl) {
          const designer = project.agents.find((a) => a.code === "designer");
          const taskRes = await fetch("/api/tasks", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              projectId: project.id,
              title: `[Banner ${aspectRatio}] ${topTag || headline}`,
              description: `Thiết kế từ Xưởng Creative Studio (${ASPECT_DIMENSIONS[aspectRatio].label}).`,
              contentDraft: `• Headline: ${headline}\n• Hook Tag: ${topTag}\n• Ưu đãi/Code: ${subtext}\n• CTA: ${ctaText}\n• Prompt gốc: ${prompt}`,
              imageUrl: upData.imageUrl,
              imageType: "HOOK_KEYFRAME",
              imagePrompt: prompt,
              column: "PENDING_APPROVAL",
              channel:
                aspectRatio === "9:16"
                  ? "TikTok Game Ads"
                  : aspectRatio === "16:9"
                  ? "Google UAC"
                  : "Meta Reels",
              priority: "HIGH",
              assigneeId: designer?.id || "",
              qaScore: 95,
              qaNote: "Banner xuất trực tiếp từ Xưởng Thiết Kế đúng chuẩn kích thước chạy Ads.",
              creditsCost: 30,
              scheduledAt: "2026-12-19",
            }),
          });
          const taskData = await taskRes.json();
          if (taskRes.ok && taskData.project) {
            onProjectUpdated(taskData.project);
            refreshGallery();
            onShowToast(
              "✅ Đã tạo thẻ Creative mới kèm Banner .PNG và đưa sang Bàn Kiểm Duyệt!"
            );
          }
        }
      }
    } finally {
      setSavingToTask(false);
    }
  };

  const dims = ASPECT_DIMENSIONS[aspectRatio];

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
      {/* CỘT TRÁI (4 cols): SINH ẢNH AI THẬT HOẶC UPLOAD ẢNH GAMEPLAY */}
      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-4">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-600 text-white">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-slate-900">
              Bước 1: Tạo Hình Nền Game AI Thật
            </h2>
            <p className="text-[11px] text-slate-500">
              Vẽ ảnh mới bằng Nano Banana / Flux AI hoặc tải ảnh chụp trong game của bạn
            </p>
          </div>
        </div>

        {/* 6 Nút Mẫu Ảnh Thực Tế 1-Chạm (Bấm là vẽ ngay không cần nghĩ câu lệnh!) */}
        <div>
          <label className="mb-1.5 block text-xs font-bold text-indigo-800">
            ⚡ Chọn Mẫu Tự Động 1-Chạm (Giống ChatGPT):
          </label>
          <div className="grid grid-cols-2 gap-1.5">
            {[
              {
                label: "📸 Người thật chơi game",
                text: `Ảnh chụp thật bạn trẻ hào hứng cầm điện thoại chơi ${project.name} trong phòng gaming ánh đèn ấm áp`,
                style: ART_STYLES[0].value,
              },
              {
                label: "📱 Tay thật cầm máy POV",
                text: `Góc chụp tay thật cầm điện thoại (POV Handcam) trên bàn gỗ quán cafe đang chiến game ${project.name}`,
                style: ART_STYLES[0].value,
              },
              {
                label: "⚔️ Đại chiến Boss 3D",
                text: `Cảnh điện ảnh 3D nhân vật chính tung chiêu cuối đối đầu Rồng Boss khổng lồ trong ${project.name}`,
                style: ART_STYLES[1].value,
              },
              {
                label: "🎁 Mở rương nổ quà SSR",
                text: `Mở rương kho báu hoàng kim bùng nổ ánh sáng vàng và thần binh SSR bay lơ lửng`,
                style: ART_STYLES[1].value,
              },
              {
                label: "🧩 Thử thách giải đố 99%",
                text: `Màn chơi giải đố 3D kịch tính đầy vàng và bẫy dung nham kích thích tò mò`,
                style: ART_STYLES[3].value,
              },
              {
                label: "🌸 Nhân vật Anime SSR",
                text: `Nhân vật tướng SSR phong cách Anime tuyệt đẹp tung kỹ năng ánh sáng rực rỡ`,
                style: ART_STYLES[2].value,
              },
            ].map((preset) => (
              <button
                key={preset.label}
                type="button"
                disabled={generatingAI}
                onClick={() => {
                  setPrompt(preset.text);
                  setArtStyle(preset.style);
                  void handleGenerateNewAIArtwork(preset.text, preset.style);
                }}
                className="rounded-xl border border-indigo-200 bg-indigo-50/60 px-2.5 py-2 text-left text-[11px] font-bold text-slate-800 transition hover:border-indigo-500 hover:bg-indigo-100 disabled:opacity-50"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-slate-700">
            Hoặc tự gõ Tiếng Việt yêu cầu bất kỳ
          </label>
          <textarea
            rows={3}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="VD: Ảnh chụp thật bạn nữ ngồi quán cafe cầm điện thoại chơi game kiếm hiệp nổ rương vàng..."
            className="w-full rounded-xl border border-slate-300 bg-slate-50 p-2.5 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-3">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              Kích thước chuẩn chạy Quảng cáo
            </label>
            <select
              value={aspectRatio}
              onChange={(e) =>
                setAspectRatio(e.target.value as AspectRatioKey)
              }
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900"
            >
              {(Object.keys(ASPECT_DIMENSIONS) as AspectRatioKey[]).map((k) => (
                <option key={k} value={k}>
                  {ASPECT_DIMENSIONS[k].label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              Phong cách đồ họa Game (Art Style)
            </label>
            <select
              value={artStyle}
              onChange={(e) => setArtStyle(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900"
            >
              {ART_STYLES.map((s) => (
                <option key={s.label} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          type="button"
          disabled={generatingAI}
          onClick={() => void handleGenerateNewAIArtwork()}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 py-2.5 text-xs font-extrabold text-white shadow-md transition hover:from-indigo-500 hover:to-cyan-500 disabled:opacity-50"
        >
          <ImagePlus className="h-4 w-4" />
          {generatingAI
            ? "AI đang vẽ ảnh thật (4-10s)..."
            : "Vẽ Ảnh Thật Mới Theo Mô Tả"}
        </button>

        {lastGeneratorSource && (
          <div className="rounded-lg bg-emerald-50 px-3 py-1.5 text-[11px] font-semibold text-emerald-800">
            ✓ Vừa kết xuất bởi: {lastGeneratorSource}
          </div>
        )}

        {/* Upload ảnh Gameplay hoặc Logo riêng của người dùng */}
        <div className="grid grid-cols-2 gap-2 pt-1">
          <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 py-2 text-[11px] font-bold text-slate-700 hover:bg-slate-100">
            <Upload className="h-3.5 w-3.5" />
            Tải ảnh Gameplay
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                const fd = new FormData();
                fd.append("file", f);
                const r = await fetch("/api/ai/upload-image", {
                  method: "POST",
                  body: fd,
                });
                const d = await r.json();
                if (r.ok && d.imageUrl) {
                  setBgImageUrl(d.imageUrl);
                  refreshGallery();
                }
              }}
            />
          </label>

          <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 py-2 text-[11px] font-bold text-slate-700 hover:bg-slate-100">
            <Upload className="h-3.5 w-3.5" />
            Chèn Icon / Logo
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                const fd = new FormData();
                fd.append("file", f);
                const r = await fetch("/api/ai/upload-image", {
                  method: "POST",
                  body: fd,
                });
                const d = await r.json();
                if (r.ok && d.imageUrl) {
                  setLogoImageUrl(d.imageUrl);
                }
              }}
            />
          </label>
        </div>

        {/* Thư viện các ảnh đã vẽ trong máy */}
        <div className="border-t border-slate-100 pt-3">
          <div className="mb-2 text-[11px] font-bold text-slate-600">
            Thư viện ảnh đã tạo trên máy ({galleryFiles.length} file)
          </div>
          <div className="grid max-h-44 grid-cols-4 gap-2 overflow-y-auto pr-1">
            {galleryFiles.map((f) => (
              <button
                key={f.url}
                type="button"
                onClick={() => setBgImageUrl(f.url)}
                className={`overflow-hidden rounded-lg border-2 transition ${
                  bgImageUrl === f.url
                    ? "border-indigo-600 ring-2 ring-indigo-500/30"
                    : "border-slate-200 hover:border-indigo-300"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={f.url}
                  alt={f.name}
                  className="aspect-square w-full object-cover"
                />
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* CỘT GIỮA (4 cols): BÀN PREVIEW CANVAS THẬT */}
      <div className="flex flex-col items-center justify-between rounded-2xl border border-slate-800 bg-slate-950 p-5 text-white shadow-xl xl:col-span-4">
        <div className="mb-3 flex w-full items-center justify-between text-xs">
          <span className="font-bold text-cyan-300">
            🖼️ Bản Dựng Thật ({dims.exportW}×{dims.exportH} px)
          </span>
          <span className="rounded-md bg-slate-800 px-2 py-0.5 text-[10px] text-slate-300">
            Sẵn sàng xuất PNG không vỡ nét
          </span>
        </div>

        <div className="flex flex-1 items-center justify-center py-2">
          <canvas
            ref={canvasRef}
            className="max-h-[470px] w-auto max-w-full rounded-xl border border-slate-700 shadow-2xl"
          />
        </div>

        <div className="mt-4 w-full space-y-2">
          <button
            type="button"
            onClick={() =>
              void downloadCleanRealImage(bgImageUrl, `${project.slug}-raw`)
            }
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-500 py-2.5 text-xs font-black text-white shadow-lg transition hover:bg-indigo-400"
          >
            <Download className="h-4 w-4" />
            1. TẢI ẢNH THẬT GỐC (KHÔNG CHỮ — GIỐNG CHATGPT)
          </button>

          <button
            type="button"
            onClick={handleDownloadHighResPNG}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 py-2.5 text-xs font-black text-slate-950 shadow-lg transition hover:bg-emerald-400"
          >
            <Download className="h-4 w-4" />
            2. TẢI BANNER ĐÃ ĐÓNG CHỮ (.PNG {dims.exportW}×{dims.exportH})
          </button>
        </div>
      </div>

      {/* CỘT PHẢI (4 cols): ĐÓNG CHỮ TIẾNG VIỆT, GIFTCODE & XUẤT SANG KANBAN */}
      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-4">
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-pink-600 text-white">
              <Palette className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">
                Bước 2: Đóng Chữ Tiếng Việt & CTA
              </h2>
              <p className="text-[11px] text-slate-500">
                Chữ Vector sắc nét 100%, không bao giờ lỗi dấu
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              const variants = buildSmartBannerCopyVariants();
              const nextIdx = (copyVariantIdx + 1) % variants.length;
              const v = variants[nextIdx];
              setCopyVariantIdx(nextIdx);
              setTopTag(v.tag);
              setHeadline(v.hl);
              setSubtext(v.sub);
              setCtaText(v.cta);
              onShowToast(
                `✨ AI đã đổi sang bộ chữ Quảng cáo #${nextIdx + 1} (giữ nguyên bố cục không che mặt)!`
              );
            }}
            className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-gradient-to-r from-fuchsia-600 to-indigo-600 px-3 py-1.5 text-[11px] font-extrabold text-white shadow-sm hover:opacity-95"
          >
            <Sparkles className="h-3.5 w-3.5" />
            AI Đổi Bộ Chữ Khác
          </button>
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-slate-700">
            Bố cục khung Quảng cáo (Ad Layout)
          </label>
          <select
            value={template}
            onChange={(e) => setTemplate(e.target.value as LayoutTemplate)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-900"
          >
            <option value="BOTTOM_CLEAN">
              ✨ Chữ Dưới Chân Ảnh — Không Che Mặt Nhân Vật (Khuyên dùng)
            </option>
            <option value="VIRAL_HOOK">
              🔥 Viral Hook Băng Rôn Trên + Ưu Đãi + CTA
            </option>
            <option value="PLAYABLE_BOSS">
              ⚔️ Playable Boss HP 5% + CTA Kết Liễu
            </option>
            <option value="ASO_STORE">
              📱 Ảnh Screenshot Chuẩn App Store / Google Play
            </option>
            <option value="CLEAN_RAW">
              🖼️ Xuất Ảnh Gốc Sạch Không Đè Chữ (Raw Art)
            </option>
          </select>
        </div>

        {template !== "CLEAN_RAW" && (
          <>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Dòng Hook thu hút trên cùng
              </label>
              <input
                type="text"
                value={topTag}
                onChange={(e) => setTopTag(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-900"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Tiêu đề chính (Headline lớn)
              </label>
              <input
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold text-slate-900"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Dòng Mã Giftcode / Ưu đãi Tân Thủ
              </label>
              <input
                type="text"
                value={subtext}
                onChange={(e) => setSubtext(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Chữ trên nút CTA
                </label>
                <input
                  type="text"
                  value={ctaText}
                  onChange={(e) => setCtaText(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold text-slate-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Màu Băng Rôn
                </label>
                <div className="flex items-center gap-1.5 pt-1">
                  {["#ef4444", "#d97706", "#2563eb", "#db2777"].map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setAccentColor(c)}
                      className={`h-6 w-6 rounded-full border-2 ${
                        accentColor === c
                          ? "scale-110 border-slate-900"
                          : "border-transparent"
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </>
        )}

        {/* Xuất sang quy trình làm việc Kanban & Bàn Kiểm Duyệt */}
        <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
            <Layers className="h-3.5 w-3.5 text-indigo-600" />
            Đưa Banner này vào quy trình làm việc:
          </div>

          <select
            value={attachTaskId}
            onChange={(e) => setAttachTaskId(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800"
          >
            {project.tasks.map((t: KanbanTaskDTO) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </select>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              disabled={savingToTask || !attachTaskId}
              onClick={() => handleSaveBannerToKanban(false)}
              className="inline-flex items-center justify-center gap-1 rounded-lg border border-indigo-300 bg-white px-3 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-50 disabled:opacity-50"
            >
              <Check className="h-3.5 w-3.5" />
              Gắn vào thẻ đã chọn
            </button>

            <button
              type="button"
              disabled={savingToTask}
              onClick={() => handleSaveBannerToKanban(true)}
              className="inline-flex items-center justify-center gap-1 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              Tạo thẻ Chờ duyệt mới
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
