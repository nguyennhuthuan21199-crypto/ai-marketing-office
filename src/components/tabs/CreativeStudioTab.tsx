"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Check,
  Clapperboard,
  Download,
  FolderArchive,
  FolderOpen,
  ImagePlus,
  Layers,
  Palette,
  PlusCircle,
  Smartphone,
  Sparkles,
  Trash2,
  Type,
  Upload,
  Wand2,
} from "lucide-react";
import {
  ASPECT_DIMENSIONS,
  AspectRatioKey,
  CURATED_DEMO_ASSETS,
  GameAssetDTO,
  KanbanTaskDTO,
  ProjectDTO,
  VIETNAMESE_AD_FONTS,
} from "@/types/office";
import { downloadCleanRealImage } from "../QuickCreativeBar";
import { renderMultiSizeBannerSuite } from "@/lib/ad-pack-renderer";
import { buildZipBlob, triggerBlobDownload } from "@/lib/zip-builder";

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
  onOpenStoryboardWithAsset?: (imageUrl: string, title: string) => void;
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

async function compressImageFileToDataUrl(
  file: File,
  maxEdge = 1440
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Không đọc được file ảnh."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Định dạng ảnh không hợp lệ."));
      img.onload = () => {
        const scale = Math.min(1, maxEdge / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        const ctx = c.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const isPng = file.type === "image/png" && file.size < 1.2 * 1024 * 1024;
        resolve(c.toDataURL(isPng ? "image/png" : "image/jpeg", 0.88));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Ghép ảnh chụp Gameplay THẬT 100% của người dùng lên đúng màn hình chiếc điện thoại
 * người thật đang cầm tại quán cafe (/generated/demo-ugc-cafe.webp) — không bóp méo gameplay thật!
 */
async function compositeRealGameOntoHandcamPhone(
  realGameUrl: string
): Promise<string> {
  const loadImg = (src: string) =>
    new Promise<HTMLImageElement>((resolve, reject) => {
      const im = new Image();
      im.crossOrigin = "anonymous";
      im.onload = () => resolve(im);
      im.onerror = () => reject(new Error(`Không tải được ảnh ${src}`));
      im.src = src;
    });

  const [handcamBg, gameImg] = await Promise.all([
    loadImg("/generated/demo-ugc-cafe.webp"),
    loadImg(realGameUrl),
  ]);

  const W = handcamBg.width || 768;
  const H = handcamBg.height || 1344;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("Không khởi tạo được Canvas.");

  ctx.drawImage(handcamBg, 0, 0, W, H);

  // Vùng màn hình chiếc điện thoại nằm ngang trong tay game thủ
  const cx = W * 0.484;
  const cy = H * 0.569;
  const sw = W * 0.486;
  const sh = H * 0.127;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((-1.8 * Math.PI) / 180);

  drawRoundedRect(ctx, -sw / 2, -sh / 2, sw, sh, W * 0.02);
  ctx.clip();

  ctx.fillStyle = "#020617";
  ctx.fillRect(-sw / 2, -sh / 2, sw, sh);

  // Cover-fit ảnh thật game vào khung màn hình ngang
  const gRatio = gameImg.width / gameImg.height;
  const sRatio = sw / sh;
  let dw = sw;
  let dh = sh;
  if (gRatio > sRatio) {
    dh = sh;
    dw = sh * gRatio;
  } else {
    dw = sw;
    dh = sw / gRatio;
  }
  ctx.drawImage(gameImg, -dw / 2, -dh / 2, dw, dh);

  // Lớp phản chiếu kính điện thoại nhẹ tự nhiên
  const glass = ctx.createLinearGradient(-sw / 2, -sh / 2, sw * 0.3, sh / 2);
  glass.addColorStop(0, "rgba(255,255,255,0.16)");
  glass.addColorStop(0.38, "rgba(255,255,255,0.03)");
  glass.addColorStop(1, "rgba(2,6,23,0.12)");
  ctx.fillStyle = glass;
  ctx.fillRect(-sw / 2, -sh / 2, sw, sh);

  ctx.restore();
  return c.toDataURL("image/jpeg", 0.92);
}

export function CreativeStudioTab({
  project,
  initialTask,
  onProjectUpdated,
  onShowToast,
  onOpenStoryboardWithAsset,
}: CreativeStudioTabProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Kho Ảnh Thật Game & Ảnh Demo Mẫu
  const [vaultTab, setVaultTab] = useState<"REAL_GAME" | "DEMO_UA">("REAL_GAME");
  const [uploadingRealAsset, setUploadingRealAsset] = useState(false);
  const [selectedRefSource, setSelectedRefSource] = useState<{
    title: string;
    imageUrl: string;
    defaultHint: string;
    artStyle?: string;
  } | null>(null);
  const [refCustomHint, setRefCustomHint] = useState("");
  const [refSaveToShelf, setRefSaveToShelf] = useState(true);
  const [generatingFromRef, setGeneratingFromRef] = useState(false);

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
    project.gameAssets?.[0]?.imageUrl ||
      project.tasks.find((t) => t.imageUrl)?.imageUrl ||
      "/generated/rpg-boss-playable.jpg"
  );
  const [logoImageUrl, setLogoImageUrl] = useState<string>("");
  const [galleryFiles, setGalleryFiles] = useState<
    Array<{ name: string; url: string }>
  >([]);

  // Bước 2: Đóng chữ Tiếng Việt Đa Font (7 Fonts) & UI Quảng cáo lên Canvas
  const [template, setTemplate] = useState<LayoutTemplate>("BOTTOM_CLEAN");
  const [selectedFontId, setSelectedFontId] = useState<string>(
    VIETNAMESE_AD_FONTS[0].id
  );
  const [fontScale, setFontScale] = useState<number>(100);
  const [headlineColor, setHeadlineColor] = useState<string>("#ffffff");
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

  const realGameAssets: GameAssetDTO[] = project.gameAssets || [];
  const activeFont =
    VIETNAMESE_AD_FONTS.find((f) => f.id === selectedFontId) ||
    VIETNAMESE_AD_FONTS[0];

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
    const cleanGame = (
      project.name.split(/\s+[-–—|:]\s+/)[0]?.trim() || project.name
    ).toUpperCase();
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
    setSelectedRefSource(null);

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
    if (project.gameAssets && project.gameAssets.length > 0) {
      setBgImageUrl(project.gameAssets[0].imageUrl);
      return;
    }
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
    project.gameAssets,
    initialTask,
    buildSmartBannerCopyVariants,
  ]);

  // Vẽ trực tiếp lên HTML5 Canvas ở đúng độ phân giải chuẩn chạy Ads với 7 Phông chữ Tiếng Việt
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

    if (typeof document !== "undefined" && document.fonts?.load) {
      await Promise.all([
        document.fonts.load(
          `${activeFont.weight} 64px "${activeFont.cssName}"`
        ),
        document.fonts.load(`700 36px "${activeFont.cssName}"`),
      ]).catch(() => {});
    }

    const scaleMul = fontScale / 100;
    const fontFamily = activeFont.family;
    const fontWeight = activeFont.weight;

    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 0, W, H);

    await new Promise<void>((resolve) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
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

    if (template === "PLAYABLE_BOSS") {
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

      ctx.font = `${fontWeight} ${Math.round(W * 0.036 * scaleMul)}px ${fontFamily}`;
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(
        topTag || "⚡ BOSS CÒN 5% MÁU — CHẠM KẾT LIỄU!",
        W / 2,
        pad + Math.round(H * 0.0325)
      );
    } else if (template === "ASO_STORE") {
      ctx.fillStyle = "#10b981";
      drawRoundedRect(
        ctx,
        pad,
        pad,
        Math.round(W * 0.5),
        Math.round(W * 0.072),
        999
      );
      ctx.fill();
      ctx.font = `${fontWeight} ${Math.round(W * 0.031)}px ${fontFamily}`;
      ctx.fillStyle = "#022c22";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(
        "★ 4.9 · TOP GAME FEATURED",
        pad + Math.round(W * 0.25),
        pad + Math.round(W * 0.036)
      );
    } else if (template !== "BOTTOM_CLEAN" && topTag.trim()) {
      const tagFontSize = Math.round(W * 0.041 * scaleMul);
      ctx.font = `${fontWeight} ${tagFontSize}px ${fontFamily}`;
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

    let bottomCursorY = H - pad;

    if (ctaText.trim()) {
      const ctaH = Math.round(W * 0.125);
      const ctaY = bottomCursorY - ctaH;

      ctx.fillStyle = "#10b981";
      drawRoundedRect(ctx, pad, ctaY, W - pad * 2, ctaH, 28);
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.strokeStyle = "#a7f3d0";
      ctx.stroke();

      ctx.font = `${fontWeight} ${Math.round(W * 0.046 * scaleMul)}px ${fontFamily}`;
      ctx.fillStyle = "#022c22";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`${ctaText.toUpperCase()}  ➔`, W / 2, ctaY + ctaH / 2);

      bottomCursorY = ctaY - 26;
    }

    if (subtext.trim()) {
      const subH = Math.round(W * 0.082);
      const subY = bottomCursorY - subH;

      ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
      drawRoundedRect(ctx, pad, subY, W - pad * 2, subH, 20);
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#fbbf24";
      ctx.stroke();

      let subFontPx = Math.round(W * 0.034 * scaleMul);
      while (subFontPx > 16) {
        ctx.font = `${fontWeight} ${subFontPx}px ${fontFamily}`;
        if (ctx.measureText(subtext).width <= W - pad * 2 - 36) break;
        subFontPx -= 2;
      }
      ctx.fillStyle = "#fde047";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(subtext, W / 2, subY + subH / 2);

      bottomCursorY = subY - 26;
    }

    if (headline.trim()) {
      const headSize = Math.round(W * 0.066 * scaleMul);
      ctx.font = `${fontWeight} ${headSize}px ${fontFamily}`;
      const lines = wrapCanvasText(ctx, headline, W - pad * 2);
      const lineStep = headSize * 1.18;
      const startY =
        bottomCursorY - (lines.length - 1) * lineStep - headSize * 0.4;

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineWidth = Math.max(8, Math.round(W * 0.013));
      ctx.strokeStyle = "#020617";
      ctx.lineJoin = "round";

      lines.forEach((line, idx) => {
        const y = startY + idx * lineStep;
        let linePx = headSize;
        while (linePx > 32) {
          ctx.font = `${fontWeight} ${linePx}px ${fontFamily}`;
          if (ctx.measureText(line).width <= W - pad * 2) break;
          linePx -= 2;
        }
        ctx.strokeText(line, W / 2, y);
        ctx.fillStyle = headlineColor;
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
    activeFont,
    fontScale,
    headlineColor,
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

  const handleUploadRealGameImages = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadingRealAsset(true);
    try {
      let latestProject: ProjectDTO | null = null;
      let firstUploadedUrl = "";
      for (const file of Array.from(files)) {
        const compressedDataUrl = await compressImageFileToDataUrl(file, 1440);
        const cleanTitle = file.name.replace(/\.[^.]+$/, "");
        const res = await fetch("/api/game-assets", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "save_data_url",
            projectId: project.id,
            kind: "REAL_GAME",
            title: cleanTitle || "Ảnh Gameplay Thật",
            dataUrl: compressedDataUrl,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Lỗi lưu ảnh thật game");
        if (data.project) latestProject = data.project;
        if (!firstUploadedUrl && data.asset?.imageUrl) {
          firstUploadedUrl = data.asset.imageUrl;
        }
      }
      if (latestProject) {
        onProjectUpdated(latestProject);
      }
      if (firstUploadedUrl) {
        setBgImageUrl(firstUploadedUrl);
      }
      setVaultTab("REAL_GAME");
      onShowToast(
        `📸 Đã lưu ${files.length} Ảnh Thật Trong Game vào kho dự án "${project.name}"!`
      );
    } catch (err: any) {
      onShowToast(err?.message || "Không thể tải ảnh thật game lên kho.");
    } finally {
      setUploadingRealAsset(false);
    }
  };

  const handleDeleteGameAsset = async (assetId: string) => {
    try {
      const res = await fetch(
        `/api/game-assets?id=${encodeURIComponent(assetId)}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (res.ok && data.project) {
        onProjectUpdated(data.project);
        onShowToast("🗑️ Đã xóa ảnh khỏi Kho Ảnh Thật Game.");
      }
    } catch {
      onShowToast("Không thể xóa ảnh.");
    }
  };

  const handleCompositeToHandcam = async (
    assetUrl: string,
    assetTitle: string
  ) => {
    try {
      const compositeDataUrl = await compositeRealGameOntoHandcamPhone(assetUrl);
      setBgImageUrl(compositeDataUrl);
      setAspectRatio("9:16");
      setLastGeneratorSource(`Ghép Ảnh Thật "${assetTitle}" lên Điện Thoại Người Thật`);
      onShowToast(
        `📱 Đã ghép ảnh thật "${assetTitle}" vào đúng màn hình điện thoại người thật cầm! Bạn có thể đóng chữ hoặc tải PNG ngay.`
      );
    } catch (err: any) {
      onShowToast(err?.message || "Không thể ghép màn hình lúc này.");
    }
  };

  const handleGenerateFromReferenceAsset = async (overrideHint?: string) => {
    if (!selectedRefSource) return;
    const finalHint = (
      overrideHint ??
      (refCustomHint.trim() || selectedRefSource.defaultHint)
    ).trim();

    setGeneratingFromRef(true);
    onShowToast(
      `✨ AI đang phân tích ảnh "${selectedRefSource.title}" và vẽ biến thể mới...`
    );
    try {
      const res = await fetch("/api/game-assets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: project.id,
          sourceImageUrl: selectedRefSource.imageUrl,
          sourceTitle: selectedRefSource.title,
          promptHint: finalHint,
          artStyle: selectedRefSource.artStyle || artStyle,
          aspectRatio,
          saveToKanban: refSaveToShelf,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Lỗi tạo biến thể từ ảnh gốc");
      if (data.image?.imageUrl) {
        setBgImageUrl(data.image.imageUrl);
        setLastGeneratorSource(
          `${data.image.source} (từ ảnh "${selectedRefSource.title}")`
        );
      }
      if (data.project) {
        onProjectUpdated(data.project);
      }
      refreshGallery();
      onShowToast(
        `✅ Đã tạo xong biến thể AI mới từ ảnh "${selectedRefSource.title}"${
          refSaveToShelf ? " và lưu lên Kệ Ảnh & Ad Copy!" : "!"
        }`
      );
    } catch (err: any) {
      onShowToast(err?.message || "Không thể tạo biến thể từ ảnh này.");
    } finally {
      setGeneratingFromRef(false);
    }
  };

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
          `✅ Đã vẽ xong ảnh thật bằng ${data.image.source}! Bạn có thể tải ảnh gốc sạch hoặc đóng chữ Đa Font PNG ngay.`
        );
      }
    } catch (err: any) {
      onShowToast(err?.message || "Không thể vẽ ảnh AI lúc này.");
    } finally {
      setGeneratingAI(false);
    }
  };

  const handleDownloadHighResPNG = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dims = ASPECT_DIMENSIONS[aspectRatio];
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `ad-${project.slug}-${selectedFontId}-${dims.exportW}x${dims.exportH}-${Date.now()}.png`;
      a.click();
      URL.revokeObjectURL(url);
      onShowToast(
        `⬇️ Đã xuất file .PNG (${dims.exportW}×${dims.exportH}px · Font ${activeFont.shortName}) sẵn sàng chạy Ads!`
      );
    }, "image/png");
  };

  const [exporting3Sizes, setExporting3Sizes] = useState(false);

  const handleExportAll3SizesZip = async () => {
    setExporting3Sizes(true);
    try {
      const banners = await renderMultiSizeBannerSuite({
        slug: project.slug,
        imageUrls: [bgImageUrl],
        logoUrl: logoImageUrl || undefined,
        font: activeFont,
        topTag,
        headline,
        subtext,
        ctaText,
        accentColor,
        headlineColor,
      });
      const zipBlob = buildZipBlob(
        banners.map((b) => ({
          path: b.filename,
          data: b.bytes,
        }))
      );
      const fname = `Bo_3_Banner_9x16_1x1_16x9_${project.slug}_${Date.now()}.zip`;
      triggerBlobDownload(zipBlob, fname);
      onShowToast(
        `📦 Đã xuất gói .ZIP đủ 3 khổ Banner (1080×1920, 1080×1080, 1920×1080) bằng Font ${activeFont.shortName}!`
      );
    } catch (err: any) {
      onShowToast(err?.message || "Không thể xuất bộ 3 khổ Banner.");
    } finally {
      setExporting3Sizes(false);
    }
  };

  // Dán nhanh ảnh chụp màn hình game từ Clipboard (Ctrl+V) thẳng vào Kho Ảnh Thật & Bàn Đóng Chữ
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      const files: File[] = [];
      for (const item of Array.from(items)) {
        if (item.type.startsWith("image/")) {
          const f = item.getAsFile();
          if (f) {
            files.push(
              new File([f], `paste-studio-${Date.now()}.png`, { type: f.type })
            );
          }
        }
      }
      if (files.length > 0) {
        const dt = new DataTransfer();
        files.forEach((f) => dt.items.add(f));
        void handleUploadRealGameImages(dt.files);
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project.id]);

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
              title: `[Banner ${aspectRatio} · ${activeFont.shortName}] ${
                headline || topTag
              }`,
              description: `Thiết kế từ Xưởng Đa Font & Kho Ảnh Game (${ASPECT_DIMENSIONS[aspectRatio].label}).`,
              contentDraft: `🔥 ${headline}\n⚡ ${subtext}\n👉 ${ctaText} ngay hôm nay!`,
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
              qaScore: 96,
              qaNote: `Banner đóng chữ Font ${activeFont.shortName} chuẩn kích thước chạy Ads.`,
              creditsCost: 30,
              scheduledAt: "2026-12-19",
            }),
          });
          const taskData = await taskRes.json();
          if (taskRes.ok && taskData.project) {
            onProjectUpdated(taskData.project);
            refreshGallery();
            onShowToast(
              "✅ Đã tạo thẻ Creative mới kèm Banner .PNG đưa lên Kệ Ảnh & Bàn Kiểm Duyệt!"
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
    <div className="space-y-4">
      {/* KHO ẢNH THẬT TRONG GAME & ẢNH DEMO MẪU — TẠO ẤN PHẨM MỚI TỪ ẢNH GỐC */}
      <section className="rounded-2xl border border-indigo-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm">
              <FolderOpen className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">
                Kho Ảnh Thật Game Của Bạn & Ảnh Demo Mẫu Chuẩn UA
              </h2>
              <p className="text-[11px] text-slate-500">
                Tải ảnh chụp thật trong game lên để đóng chữ Đa Font, ghép vào màn hình người thật cầm máy, hoặc bấm AI tạo biến thể mới từ chính ảnh đó
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-0.5">
              <button
                type="button"
                onClick={() => setVaultTab("REAL_GAME")}
                className={`rounded-lg px-3 py-1.5 text-xs font-extrabold transition ${
                  vaultTab === "REAL_GAME"
                    ? "bg-white text-indigo-700 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                📸 Ảnh Thật Trong Game ({realGameAssets.length})
              </button>
              <button
                type="button"
                onClick={() => setVaultTab("DEMO_UA")}
                className={`rounded-lg px-3 py-1.5 text-xs font-extrabold transition ${
                  vaultTab === "DEMO_UA"
                    ? "bg-white text-indigo-700 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                🎯 Ảnh Demo Mẫu UA ({CURATED_DEMO_ASSETS.length})
              </button>
            </div>

            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-indigo-500">
              <Upload className="h-3.5 w-3.5" />
              {uploadingRealAsset
                ? "Đang lưu vào kho..."
                : "+ Tải Ảnh Thật Game Lên Kho"}
              <input
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                disabled={uploadingRealAsset}
                onChange={(e) => {
                  void handleUploadRealGameImages(e.target.files);
                  e.target.value = "";
                }}
              />
            </label>
          </div>
        </div>

        {/* Thanh tạo biến thể AI mới khi người dùng chọn 1 Ảnh Thật Game hoặc Ảnh Demo */}
        {selectedRefSource && (
          <div className="mt-3 rounded-xl border border-violet-300 bg-gradient-to-r from-violet-50 via-indigo-50 to-cyan-50 p-3">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
              <div className="flex items-center gap-2.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={selectedRefSource.imageUrl}
                  alt={selectedRefSource.title}
                  className="h-14 w-14 shrink-0 rounded-lg border border-indigo-300 object-cover shadow-sm"
                />
                <div>
                  <span className="inline-block rounded-full bg-violet-600 px-2 py-0.5 text-[10px] font-extrabold text-white">
                    ✨ TẠO ẤN PHẨM AI MỚI TỪ ẢNH NÀY
                  </span>
                  <div className="mt-0.5 text-xs font-extrabold text-slate-900">
                    Ảnh gốc: {selectedRefSource.title}
                  </div>
                  <div className="flex flex-wrap gap-1 pt-1">
                    {[
                      {
                        label: "📸 Người thật cầm máy chơi màn này",
                        hint: `Ảnh chụp thật game thủ hào hứng cầm điện thoại chơi đúng màn "${selectedRefSource.title}" của game ${project.name}`,
                      },
                      {
                        label: "⚔️ Biến thể 3D Điện ảnh bùng nổ",
                        hint: `Dựng cảnh 3D điện ảnh hoành tráng nâng cấp từ "${selectedRefSource.title}" trong game ${project.name}`,
                      },
                      {
                        label: "🎁 Biến thể Nổ rương quà SSR",
                        hint: `Cảnh mở rương thần binh SSR phát sáng vàng rực kết hợp bối cảnh "${selectedRefSource.title}" của ${project.name}`,
                      },
                    ].map((q) => (
                      <button
                        key={q.label}
                        type="button"
                        disabled={generatingFromRef}
                        onClick={() => {
                          setRefCustomHint(q.hint);
                          void handleGenerateFromReferenceAsset(q.hint);
                        }}
                        className="rounded-lg border border-violet-300 bg-white px-2 py-1 text-[10px] font-bold text-violet-800 transition hover:bg-violet-100 disabled:opacity-50"
                      >
                        {q.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
                <input
                  type="text"
                  value={refCustomHint}
                  onChange={(e) => setRefCustomHint(e.target.value)}
                  placeholder="Hoặc gõ ý tưởng biến thể muốn tạo từ ảnh này..."
                  className="min-w-0 flex-1 rounded-xl border border-indigo-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
                />
                <label className="inline-flex shrink-0 items-center gap-1.5 text-[11px] font-bold text-slate-700">
                  <input
                    type="checkbox"
                    checked={refSaveToShelf}
                    onChange={(e) => setRefSaveToShelf(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600"
                  />
                  Lưu lên Kệ Ảnh
                </label>
                <button
                  type="button"
                  disabled={generatingFromRef}
                  onClick={() => void handleGenerateFromReferenceAsset()}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-violet-600 px-3.5 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-violet-500 disabled:opacity-50"
                >
                  <Wand2 className="h-3.5 w-3.5" />
                  {generatingFromRef ? "Đang vẽ biến thể..." : "Vẽ Biến Thể Mới"}
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedRefSource(null)}
                  className="rounded-lg px-2 py-1 text-xs font-bold text-slate-500 hover:bg-slate-200/70"
                >
                  Đóng
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Danh sách Ảnh Thật Trong Game hoặc Ảnh Demo Mẫu */}
        {vaultTab === "REAL_GAME" ? (
          realGameAssets.length === 0 ? (
            <div className="mt-3 flex flex-col items-center justify-center rounded-xl border border-dashed border-indigo-200 bg-indigo-50/40 px-4 py-5 text-center">
              <p className="text-xs font-bold text-slate-800">
                Chưa có Ảnh Thật Trong Game nào của dự án &ldquo;{project.name}&rdquo;
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Hãy bấm <b>+ Tải Ảnh Thật Game Lên Kho</b> (ảnh chụp màn hình trận đánh, tướng, UI nâng cấp...) để ghép vào điện thoại người thật, đóng chữ 7 Font, gài vào Storyboard hoặc tạo biến thể AI mới!
              </p>
              <button
                type="button"
                onClick={() => setVaultTab("DEMO_UA")}
                className="mt-2.5 rounded-lg border border-indigo-300 bg-white px-3 py-1.5 text-[11px] font-extrabold text-indigo-700 hover:bg-indigo-50"
              >
                👉 Xem ngay 6 Ảnh Demo Mẫu Chuẩn UA có sẵn
              </button>
            </div>
          ) : (
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {realGameAssets.map((asset) => (
                <div
                  key={asset.id}
                  className={`group flex flex-col overflow-hidden rounded-xl border bg-slate-50 transition ${
                    bgImageUrl === asset.imageUrl
                      ? "border-indigo-600 ring-2 ring-indigo-500/25"
                      : "border-slate-200 hover:border-indigo-300"
                  }`}
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-900">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={asset.imageUrl}
                      alt={asset.title}
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute left-1.5 top-1.5 rounded bg-emerald-600/95 px-1.5 py-0.5 text-[9px] font-extrabold text-white">
                      ẢNH THẬT GAME
                    </span>
                    <button
                      type="button"
                      title="Xóa ảnh khỏi kho"
                      onClick={() => void handleDeleteGameAsset(asset.id)}
                      className="absolute right-1.5 top-1.5 rounded-md bg-slate-950/75 p-1 text-white opacity-80 hover:bg-rose-600 hover:opacity-100"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-2">
                    <div className="truncate text-[11px] font-extrabold text-slate-800">
                      {asset.title}
                    </div>
                    <div className="mt-1.5 grid grid-cols-2 gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setBgImageUrl(asset.imageUrl);
                          onShowToast(
                            `🎨 Đã đưa ảnh thật "${asset.title}" xuống Bàn Đóng Chữ Đa Font!`
                          );
                        }}
                        className="rounded-md bg-slate-900 px-1.5 py-1 text-[10px] font-bold text-white hover:bg-slate-700"
                      >
                        🎨 Đóng Chữ
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void handleCompositeToHandcam(
                            asset.imageUrl,
                            asset.title
                          )
                        }
                        title="Ghép ảnh gameplay thật này lên màn hình điện thoại người thật cầm"
                        className="inline-flex items-center justify-center gap-0.5 rounded-md bg-cyan-600 px-1.5 py-1 text-[10px] font-bold text-white hover:bg-cyan-500"
                      >
                        <Smartphone className="h-2.5 w-2.5" />
                        Ghép Máy
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const defaultHint = `Tạo biến thể quảng cáo điện ảnh mới dựa trên cảnh thật "${asset.title}" của game ${project.name}`;
                          setSelectedRefSource({
                            title: asset.title,
                            imageUrl: asset.imageUrl,
                            defaultHint,
                          });
                          setRefCustomHint(defaultHint);
                        }}
                        className="col-span-2 inline-flex items-center justify-center gap-1 rounded-md bg-violet-600 px-1.5 py-1 text-[10px] font-extrabold text-white hover:bg-violet-500"
                      >
                        <Wand2 className="h-2.5 w-2.5" />
                        AI Tạo Mới Từ Ảnh Này
                      </button>
                      {onOpenStoryboardWithAsset && (
                        <button
                          type="button"
                          onClick={() =>
                            onOpenStoryboardWithAsset(
                              asset.imageUrl,
                              asset.title
                            )
                          }
                          className="col-span-2 inline-flex items-center justify-center gap-1 rounded-md border border-indigo-200 bg-white px-1.5 py-1 text-[10px] font-bold text-indigo-700 hover:bg-indigo-50"
                        >
                          <Clapperboard className="h-2.5 w-2.5" />
                          Đưa Vào Storyboard 4 Cảnh
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : (
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {CURATED_DEMO_ASSETS.map((demo) => (
              <div
                key={demo.id}
                className={`flex flex-col overflow-hidden rounded-xl border bg-slate-50 transition ${
                  bgImageUrl === demo.imageUrl
                    ? "border-indigo-600 ring-2 ring-indigo-500/25"
                    : "border-slate-200 hover:border-indigo-300"
                }`}
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-900">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={demo.imageUrl}
                    alt={demo.title}
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute left-1.5 top-1.5 rounded bg-amber-500 px-1.5 py-0.5 text-[9px] font-extrabold text-slate-950">
                    {demo.badge}
                  </span>
                </div>
                <div className="flex flex-1 flex-col justify-between p-2">
                  <div className="line-clamp-1 text-[11px] font-extrabold text-slate-800">
                    {demo.title}
                  </div>
                  <div className="mt-1.5 grid grid-cols-1 gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setBgImageUrl(demo.imageUrl);
                        onShowToast(
                          `🎯 Đã nạp "${demo.title}" vào Bàn Đóng Chữ Đa Font!`
                        );
                      }}
                      className="rounded-md border border-slate-300 bg-white px-2 py-1 text-[10px] font-bold text-slate-800 hover:bg-slate-100"
                    >
                      🎨 Dùng Làm Nền Đóng Chữ
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const hint = `${demo.promptTemplate} dành riêng cho game ${project.name} (${project.industry})`;
                        setSelectedRefSource({
                          title: demo.title,
                          imageUrl: demo.imageUrl,
                          defaultHint: hint,
                          artStyle: demo.artStyleHint,
                        });
                        setRefCustomHint(hint);
                      }}
                      className="inline-flex items-center justify-center gap-1 rounded-md bg-indigo-600 px-2 py-1 text-[10px] font-extrabold text-white hover:bg-indigo-500"
                    >
                      <Sparkles className="h-2.5 w-2.5" />
                      Tạo Theo Demo Này
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* BÀN LÀM VIỆC 3 CỘT: VẼ ẢNH AI — PREVIEW CANVAS — ĐÓNG CHỮ 7 FONT TIẾNG VIỆT */}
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
                Vẽ ảnh mới bằng Nano Banana / Flux AI hoặc chọn từ Kho Ảnh phía trên
              </p>
            </div>
          </div>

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
                {(Object.keys(ASPECT_DIMENSIONS) as AspectRatioKey[]).map(
                  (k) => (
                    <option key={k} value={k}>
                      {ASPECT_DIMENSIONS[k].label}
                    </option>
                  )
                )}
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
              ✓ Nguồn ảnh hiện tại: {lastGeneratorSource}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2 pt-1">
            <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 py-2 text-[11px] font-bold text-slate-700 hover:bg-slate-100">
              <Upload className="h-3.5 w-3.5" />
              Tải & Lưu Ảnh Game
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  void handleUploadRealGameImages(e.target.files);
                  e.target.value = "";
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
                  const dataUrl = await compressImageFileToDataUrl(f, 512);
                  setLogoImageUrl(dataUrl);
                  e.target.value = "";
                }}
              />
            </label>
          </div>

          <div className="border-t border-slate-100 pt-3">
            <div className="mb-2 text-[11px] font-bold text-slate-600">
              Ảnh Creative đã tạo của dự án ({galleryFiles.length} file)
            </div>
            <div className="grid max-h-36 grid-cols-4 gap-2 overflow-y-auto pr-1">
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
              🖼️ Bản Dựng ({dims.exportW}×{dims.exportH}px · {activeFont.shortName})
            </span>
            <span className="rounded-md bg-slate-800 px-2 py-0.5 text-[10px] text-slate-300">
              Vector Đa Font 100%
            </span>
          </div>

          <div className="flex flex-1 items-center justify-center py-2">
            <canvas
              ref={canvasRef}
              className="max-h-[490px] w-auto max-w-full rounded-xl border border-slate-700 shadow-2xl"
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
              2. TẢI BANNER ĐANG XEM (.PNG {dims.exportW}×{dims.exportH})
            </button>

            <button
              type="button"
              disabled={exporting3Sizes}
              onClick={() => void handleExportAll3SizesZip()}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-300 to-cyan-300 py-2.5 text-xs font-black text-slate-950 shadow-lg transition hover:brightness-105 disabled:opacity-55"
            >
              <FolderArchive className="h-4 w-4" />
              {exporting3Sizes
                ? "Đang đóng gói 3 khổ..."
                : "3. TẢI BỘ 3 KHỔ (9:16 + 1:1 + 16:9) .ZIP UP ADS"}
            </button>
          </div>
        </div>

        {/* CỘT PHẢI (4 cols): ĐÓNG CHỮ 7 PHÔNG TIẾNG VIỆT, CỠ CHỮ & XUẤT SANG KANBAN */}
        <div className="space-y-3.5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-4">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-pink-600 text-white">
                <Palette className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-slate-900">
                  Bước 2: Đóng Chữ Đa Font & CTA
                </h2>
                <p className="text-[11px] text-slate-500">
                  7 phông chữ Tiếng Việt đầy đủ dấu, đổi trực tiếp trên ảnh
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
                  `✨ AI đã đổi sang bộ chữ Quảng cáo #${nextIdx + 1}!`
                );
              }}
              className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-gradient-to-r from-fuchsia-600 to-indigo-600 px-3 py-1.5 text-[11px] font-extrabold text-white shadow-sm hover:opacity-95"
            >
              <Sparkles className="h-3.5 w-3.5" />
              AI Đổi Bộ Chữ
            </button>
          </div>

          {/* BỘ CHỌN 7 PHÔNG CHỮ TIẾNG VIỆT TRỰC QUAN */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="inline-flex items-center gap-1 text-xs font-extrabold text-slate-800">
                <Type className="h-3.5 w-3.5 text-pink-600" />
                Chọn Phông Chữ Tiếng Việt (7 Fonts):
              </label>
              <span className="text-[10px] font-bold text-indigo-600">
                Đang dùng: {activeFont.shortName}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 xl:grid-cols-2">
              {VIETNAMESE_AD_FONTS.map((f) => {
                const active = f.id === selectedFontId;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setSelectedFontId(f.id)}
                    className={`rounded-xl border px-2.5 py-1.5 text-left transition ${
                      active
                        ? "border-pink-600 bg-pink-50 text-pink-950 ring-2 ring-pink-500/20"
                        : "border-slate-200 bg-slate-50/70 text-slate-800 hover:border-pink-300 hover:bg-white"
                    }`}
                  >
                    <div
                      className="truncate text-xs leading-tight"
                      style={{
                        fontFamily: f.family,
                        fontWeight: f.weight,
                      }}
                    >
                      {f.shortName} — ĐẠI CHIẾN
                    </div>
                    <div className="truncate text-[9px] text-slate-500">
                      {f.label.replace(/^.*?\(/, "(")}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Cỡ chữ & Màu chữ tiêu đề */}
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2">
            <div>
              <label className="mb-1 flex items-center justify-between text-[11px] font-bold text-slate-700">
                <span>Cỡ chữ</span>
                <span className="text-indigo-700">{fontScale}%</span>
              </label>
              <input
                type="range"
                min={80}
                max={130}
                step={5}
                value={fontScale}
                onChange={(e) => setFontScale(Number(e.target.value))}
                className="w-full accent-pink-600"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-700">
                Màu chữ Tiêu đề
              </label>
              <div className="flex items-center gap-1.5 pt-0.5">
                {[
                  { c: "#ffffff", label: "Trắng" },
                  { c: "#fde047", label: "Vàng Kim" },
                  { c: "#67e8f9", label: "Xanh Cyan" },
                  { c: "#fda4af", label: "Hồng Sáng" },
                ].map((item) => (
                  <button
                    key={item.c}
                    type="button"
                    title={item.label}
                    onClick={() => setHeadlineColor(item.c)}
                    className={`h-6 w-6 rounded-full border-2 shadow-sm ${
                      headlineColor === item.c
                        ? "scale-110 border-indigo-600 ring-2 ring-indigo-400/40"
                        : "border-slate-400"
                    }`}
                    style={{ backgroundColor: item.c }}
                  />
                ))}
              </div>
            </div>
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
              {template !== "BOTTOM_CLEAN" && (
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Dòng Hook thu hút trên cùng
                  </label>
                  <input
                    type="text"
                    value={topTag}
                    onChange={(e) => setTopTag(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-900"
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Tiêu đề chính (Headline lớn)
                </label>
                <input
                  type="text"
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-bold text-slate-900"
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
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900"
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
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-bold text-slate-900"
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

          <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
              <Layers className="h-3.5 w-3.5 text-indigo-600" />
              Đưa Banner này vào Kệ Ảnh & Bàn Kiểm Duyệt:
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
    </div>
  );
}
