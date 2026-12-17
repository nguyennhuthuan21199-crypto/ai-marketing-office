"use client";

import { AdFontOption, VIETNAMESE_AD_FONTS } from "@/types/office";
import { CampaignProductionCopyPack } from "./browser-free-ai";

export interface RenderedBannerItem {
  ratio: "9:16" | "1:1" | "16:9";
  width: number;
  height: number;
  filename: string;
  dataUrl: string;
  bytes: Uint8Array;
}

export interface RenderedVideoAdResult {
  blob: Blob;
  objectUrl: string;
  mimeType: string;
  ext: "mp4" | "webm";
  filename: string;
  bytes: Uint8Array;
  durationSec: number;
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 3
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let curr = "";
  for (const w of words) {
    const test = curr ? `${curr} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && curr) {
      lines.push(curr);
      curr = w;
    } else {
      curr = test;
    }
  }
  if (curr) lines.push(curr);
  return lines.slice(0, maxLines);
}

function roundRectPath(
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

function fitFontSizeToWidth(
  ctx: CanvasRenderingContext2D,
  text: string,
  fontWeight: number,
  fontFamily: string,
  maxSize: number,
  minSize: number,
  maxWidth: number
): number {
  let size = maxSize;
  while (size > minSize) {
    ctx.font = `${fontWeight} ${size}px ${fontFamily}`;
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 2;
  }
  ctx.font = `${fontWeight} ${size}px ${fontFamily}`;
  return size;
}

function dataUrlToBytes(dataUrl: string): Uint8Array {
  const b64 = dataUrl.split(",")[1] || "";
  const bin = atob(b64);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    arr[i] = bin.charCodeAt(i);
  }
  return arr;
}

async function loadImageSafe(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const im = new Image();
    im.crossOrigin = "anonymous";
    im.onload = () => resolve(im);
    im.onerror = () => resolve(null);
    im.src = src;
  });
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  im: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  zoom = 1,
  panX = 0,
  panY = 0
) {
  const ir = im.width / im.height;
  const cr = w / h;
  let dw = w;
  let dh = h;
  if (ir > cr) {
    dh = h;
    dw = h * ir;
  } else {
    dw = w;
    dh = w / ir;
  }
  dw *= zoom;
  dh *= zoom;
  const ox = x + (w - dw) / 2 + panX;
  const oy = y + (h - dh) / 2 + panY;
  ctx.drawImage(im, ox, oy, dw, dh);
}

/**
 * Kết xuất đồng loạt Bộ 3 Khổ Banner Chuẩn Chạy Ads Đa Kênh:
 * 1) 9:16 (1080×1920 — TikTok / FB Reels / Shorts)
 * 2) 1:1  (1080×1080 — Facebook / IG Feed)
 * 3) 16:9 (1920×1080 — Google UAC / YouTube / PC Banner với bố cục Split Trái-Phải chuyên nghiệp!)
 */
export async function renderMultiSizeBannerSuite(params: {
  slug: string;
  imageUrls: string[];
  logoUrl?: string;
  font?: AdFontOption;
  topTag: string;
  headline: string;
  subtext: string;
  ctaText: string;
  accentColor?: string;
  headlineColor?: string;
}): Promise<RenderedBannerItem[]> {
  const font = params.font || VIETNAMESE_AD_FONTS[0];
  const accent = params.accentColor || "#ef4444";
  const headColor = params.headlineColor || "#ffffff";

  if (typeof document !== "undefined" && document.fonts?.load) {
    await Promise.all([
      document.fonts.load(`${font.weight} 72px "${font.cssName}"`),
      document.fonts.load(`700 36px "${font.cssName}"`),
    ]).catch(() => {});
  }

  const validSources =
    params.imageUrls.length > 0
      ? params.imageUrls
      : ["/generated/demo-fire-dragon.webp"];
  const loadedImgs = (
    await Promise.all(validSources.slice(0, 3).map(loadImageSafe))
  ).filter(Boolean) as HTMLImageElement[];
  const logoImg = params.logoUrl ? await loadImageSafe(params.logoUrl) : null;

  const specs: Array<{
    ratio: "9:16" | "1:1" | "16:9";
    w: number;
    h: number;
    filename: string;
    imgIdx: number;
  }> = [
    {
      ratio: "9:16",
      w: 1080,
      h: 1920,
      filename: `Banner_9x16_TikTok_Reels_1080x1920.png`,
      imgIdx: 0,
    },
    {
      ratio: "1:1",
      w: 1080,
      h: 1080,
      filename: `Banner_1x1_Facebook_Feed_1080x1080.png`,
      imgIdx: loadedImgs.length > 1 ? 1 : 0,
    },
    {
      ratio: "16:9",
      w: 1920,
      h: 1080,
      filename: `Banner_16x9_Google_UAC_1920x1080.png`,
      imgIdx: loadedImgs.length > 2 ? 2 : 0,
    },
  ];

  const results: RenderedBannerItem[] = [];

  for (const sp of specs) {
    const c = document.createElement("canvas");
    c.width = sp.w;
    c.height = sp.h;
    const ctx = c.getContext("2d")!;
    const W = sp.w;
    const H = sp.h;

    ctx.fillStyle = "#090d16";
    ctx.fillRect(0, 0, W, H);

    const bg = loadedImgs[sp.imgIdx] || loadedImgs[0];
    if (bg) {
      // Với khổ ngang 16:9 mà ảnh gốc là dọc, dịch nhẹ ảnh sang bên phải để nhường không gian chữ bên trái
      const panX = sp.ratio === "16:9" && bg.height > bg.width ? W * 0.14 : 0;
      drawCoverImage(ctx, bg, 0, 0, W, H, 1.02, panX, 0);
    }

    if (sp.ratio === "16:9") {
      // BỐ CỤC CINEMA NGANG 16:9 (Google UAC / YouTube): Chữ bên trái, Nhân vật/Gameplay thoáng bên phải
      const leftGrad = ctx.createLinearGradient(0, 0, W * 0.72, 0);
      leftGrad.addColorStop(0, "rgba(2, 6, 23, 0.96)");
      leftGrad.addColorStop(0.62, "rgba(2, 6, 23, 0.82)");
      leftGrad.addColorStop(1, "rgba(2, 6, 23, 0)");
      ctx.fillStyle = leftGrad;
      ctx.fillRect(0, 0, W * 0.74, H);

      const padX = 88;
      const colW = Math.round(W * 0.52);
      let cy = 128;

      if (logoImg) {
        ctx.save();
        roundRectPath(ctx, padX, cy, 112, 112, 24);
        ctx.clip();
        ctx.drawImage(logoImg, padX, cy, 112, 112);
        ctx.restore();
        cy += 136;
      }

      if (params.topTag.trim()) {
        const tagUpper = params.topTag.toUpperCase();
        fitFontSizeToWidth(
          ctx,
          tagUpper,
          font.weight,
          font.family,
          28,
          16,
          colW - 48
        );
        const tagW = Math.min(colW, ctx.measureText(tagUpper).width + 48);
        ctx.fillStyle = accent;
        roundRectPath(ctx, padX, cy, tagW, 54, 14);
        ctx.fill();

        ctx.fillStyle = "#ffffff";
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillText(tagUpper, padX + 24, cy + 28);
        cy += 84;
      }

      if (params.headline.trim()) {
        const hSize = 72;
        ctx.font = `${font.weight} ${hSize}px ${font.family}`;
        const hLines = wrapTextLines(ctx, params.headline, colW, 2);
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.lineWidth = 14;
        ctx.strokeStyle = "#020617";
        ctx.lineJoin = "round";
        for (const ln of hLines) {
          fitFontSizeToWidth(ctx, ln, font.weight, font.family, hSize, 38, colW);
          ctx.strokeText(ln, padX, cy);
          ctx.fillStyle = headColor;
          ctx.fillText(ln, padX, cy);
          cy += hSize * 1.14;
        }
        cy += 24;
      }

      if (params.subtext.trim()) {
        ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
        roundRectPath(ctx, padX, cy, colW, 74, 16);
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = "#fbbf24";
        ctx.stroke();

        fitFontSizeToWidth(
          ctx,
          params.subtext,
          font.weight,
          font.family,
          29,
          16,
          colW - 48
        );
        ctx.fillStyle = "#fde047";
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillText(params.subtext, padX + 24, cy + 38);
        cy += 106;
      }

      if (params.ctaText.trim()) {
        const ctaW = Math.min(colW, 520);
        ctx.fillStyle = "#10b981";
        roundRectPath(ctx, padX, cy, ctaW, 96, 22);
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = "#a7f3d0";
        ctx.stroke();

        ctx.font = `${font.weight} 38px ${font.family}`;
        ctx.fillStyle = "#022c22";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(
          `${params.ctaText.toUpperCase()}  ➔`,
          padX + ctaW / 2,
          cy + 49
        );
        cy += 120;
      }

      // Store Badges
      ctx.font = `700 22px "Be Vietnam Pro", system-ui, sans-serif`;
      ctx.fillStyle = "#cbd5e1";
      ctx.textAlign = "left";
      ctx.fillText(" App Store   ·   ▶ Google Play   ·   Miễn Phí Tải Về", padX, Math.min(H - 52, cy + 12));
    } else {
      // BỐ CỤC DỌC 9:16 & VUÔNG 1:1: Không che mặt nhân vật ở giữa-trên, dồn trọng tâm sắc nét dưới đáy
      const botStart = sp.ratio === "1:1" ? H * 0.48 : H * 0.55;
      const botGrad = ctx.createLinearGradient(0, botStart, 0, H);
      botGrad.addColorStop(0, "rgba(2, 6, 23, 0)");
      botGrad.addColorStop(0.55, "rgba(2, 6, 23, 0.84)");
      botGrad.addColorStop(1, "rgba(2, 6, 23, 0.97)");
      ctx.fillStyle = botGrad;
      ctx.fillRect(0, botStart, W, H - botStart);

      const pad = Math.round(W * 0.055);

      // Pill Top-Left nhỏ gọn không che mặt nhân vật trung tâm
      if (params.topTag.trim()) {
        const pillText = `⚡ ${params.topTag.toUpperCase()}`;
        const tSize = fitFontSizeToWidth(
          ctx,
          pillText,
          font.weight,
          font.family,
          Math.round(W * 0.028),
          16,
          W - pad * 2 - 44
        );
        const pillH = Math.max(44, Math.round(tSize * 2));
        const pillW = Math.min(
          W - pad * 2,
          ctx.measureText(pillText).width + 44
        );
        ctx.fillStyle = accent;
        roundRectPath(ctx, pad, pad, pillW, pillH, 999);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillText(pillText, pad + 22, pad + pillH / 2);
      }

      let bottomY = H - Math.round(pad * 0.85);

      // Dòng Store nhỏ dưới đáy
      ctx.font = `700 ${Math.round(W * 0.022)}px "Be Vietnam Pro", sans-serif`;
      ctx.fillStyle = "#94a3b8";
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      ctx.fillText(" App Store  ·  ▶ Google Play  ·  Tải Miễn Phí 100%", W / 2, bottomY);
      bottomY -= Math.round(W * 0.038);

      // CTA Button
      if (params.ctaText.trim()) {
        const ctaH = Math.round(W * (sp.ratio === "1:1" ? 0.105 : 0.12));
        const ctaY = bottomY - ctaH;
        ctx.fillStyle = "#10b981";
        roundRectPath(ctx, pad, ctaY, W - pad * 2, ctaH, 26);
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = "#a7f3d0";
        ctx.stroke();

        ctx.font = `${font.weight} ${Math.round(W * 0.044)}px ${font.family}`;
        ctx.fillStyle = "#022c22";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(
          `${params.ctaText.toUpperCase()}  ➔`,
          W / 2,
          ctaY + ctaH / 2
        );
        bottomY = ctaY - 20;
      }

      // Giftcode / Subtext Box (Tự co cỡ chữ vừa khít 100% khung viền vàng!)
      if (params.subtext.trim()) {
        const subH = Math.round(W * 0.074);
        const subY = bottomY - subH;
        ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
        roundRectPath(ctx, pad, subY, W - pad * 2, subH, 18);
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = "#fbbf24";
        ctx.stroke();

        fitFontSizeToWidth(
          ctx,
          params.subtext,
          font.weight,
          font.family,
          Math.round(W * 0.032),
          18,
          W - pad * 2 - 36
        );
        ctx.fillStyle = "#fde047";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(params.subtext, W / 2, subY + subH / 2);
        bottomY = subY - 22;
      }

      // Headline lớn (Tự co cỡ chữ mỗi dòng để không bao giờ bị tràn khung)
      if (params.headline.trim()) {
        const headSize = Math.round(
          W * (sp.ratio === "1:1" ? 0.06 : 0.066)
        );
        ctx.font = `${font.weight} ${headSize}px ${font.family}`;
        const lines = wrapTextLines(ctx, params.headline, W - pad * 2, 2);
        const step = headSize * 1.16;
        const startY =
          bottomY - (lines.length - 1) * step - headSize * 0.42;

        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.lineWidth = Math.max(8, Math.round(W * 0.013));
        ctx.strokeStyle = "#020617";
        ctx.lineJoin = "round";

        lines.forEach((ln, idx) => {
          const y = startY + idx * step;
          fitFontSizeToWidth(
            ctx,
            ln,
            font.weight,
            font.family,
            headSize,
            34,
            W - pad * 2
          );
          ctx.strokeText(ln, W / 2, y);
          ctx.fillStyle = headColor;
          ctx.fillText(ln, W / 2, y);
        });
        bottomY = startY - headSize * 0.75;
      }

      if (logoImg) {
        const lSize = Math.round(W * 0.14);
        const lx = W / 2 - lSize / 2;
        const ly = bottomY - lSize - 8;
        ctx.save();
        roundRectPath(ctx, lx, ly, lSize, lSize, 24);
        ctx.clip();
        ctx.drawImage(logoImg, lx, ly, lSize, lSize);
        ctx.restore();
      }
    }

    const dataUrl = c.toDataURL("image/png");
    results.push({
      ratio: sp.ratio,
      width: W,
      height: H,
      filename: sp.filename,
      dataUrl,
      bytes: dataUrlToBytes(dataUrl),
    });
  }

  return results;
}

/**
 * Tự động tạo nhạc nền điện tử nhịp 128 BPM + hiệu ứng âm thanh (Bass Drop, Chém Combo, Nổ Rương Vàng, CTA Chime)
 * hòa trộn trực tiếp vào luồng MediaStream của Video Quảng Cáo!
 */
function setupSynthesizedAdAudioTrack(durationSec: number): {
  stream: MediaStream | null;
  cleanup: () => void;
} {
  try {
    const AudioCtx =
      window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return { stream: null, cleanup: () => {} };

    const actx = new AudioCtx();
    if (actx.state === "suspended") {
      void actx.resume().catch(() => {});
    }
    const dest = actx.createMediaStreamDestination();
    const now = actx.currentTime + 0.05;

    const playTone = (
      freqStart: number,
      freqEnd: number,
      startOffset: number,
      dur: number,
      type: OscillatorType,
      peakGain: number
    ) => {
      const osc = actx.createOscillator();
      const g = actx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now + startOffset);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(
          Math.max(20, freqEnd),
          now + startOffset + dur
        );
      }
      g.gain.setValueAtTime(0.001, now + startOffset);
      g.gain.linearRampToValueAtTime(peakGain, now + startOffset + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0008, now + startOffset + dur);
      osc.connect(g);
      g.connect(dest);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + dur + 0.02);
    };

    // 1. Hook Bass Impact ở 0.05s
    playTone(150, 38, 0.02, 0.55, "sawtooth", 0.28);
    playTone(480, 120, 0.02, 0.22, "triangle", 0.18);

    // 2. Nhịp trống điện tử 128 BPM xuyên suốt video
    const beatStep = 60 / 128;
    const minorScale = [110, 110, 130.81, 146.83, 164.81, 146.83, 130.81, 98];
    let beatIdx = 0;
    for (let t = 0; t < durationSec - 0.3; t += beatStep) {
      // Kick nhẹ mỗi phách
      playTone(95, 36, t, 0.16, "sine", 0.16);
      // Bassline synth
      const note = minorScale[beatIdx % minorScale.length];
      playTone(note, note, t + beatStep * 0.5, 0.18, "triangle", 0.08);
      beatIdx++;
    }

    // 3. Tiếng chém / nổ sát thương ở Cảnh 2 (28%, 40%, 50% thời lượng)
    for (const hitFrac of [0.28, 0.4, 0.5]) {
      const ht = durationSec * hitFrac;
      playTone(720, 140, ht, 0.18, "sawtooth", 0.2);
      playTone(1200, 320, ht + 0.03, 0.14, "square", 0.09);
    }

    // 4. Tiếng Nổ Rương Hoàng Kim Arpeggio ở Cảnh 3 (58% thời lượng)
    const chestT = durationSec * 0.58;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      playTone(freq, freq * 1.01, chestT + i * 0.08, 0.45, "triangle", 0.16);
    });

    // 5. Tiếng Chuông CTA Chiến Thắng ở Cảnh 4 (80% thời lượng)
    const ctaT = durationSec * 0.8;
    [587.33, 880, 1174.66].forEach((freq, i) => {
      playTone(freq, freq, ctaT + i * 0.1, 0.55, "sine", 0.15);
    });

    return {
      stream: dest.stream,
      cleanup: () => {
        void actx.close().catch(() => {});
      },
    };
  } catch {
    return { stream: null, cleanup: () => {} };
  }
}

/**
 * Kết xuất VIDEO QUẢNG CÁO CHUYỂN ĐỘNG THẬT (.MP4 hoặc .WebM 720×1280 30FPS kèm Âm Thanh)
 * từ Ảnh Thật Game / Clip Gameplay (.mp4) + 4 Phân Cảnh UA (Hook -> Boss HP/Crit Gameplay -> Nổ Code Quà -> Endcard CTA)!
 */
export async function renderMotionVideoAd(params: {
  slug: string;
  gameName: string;
  imageUrls: string[];
  gameplayVideoUrl?: string | null;
  font?: AdFontOption;
  hookOverlay: string;
  gameplayOverlay: string;
  climaxOverlay: string;
  endcardCta: string;
  damageCallout: string;
  giftcode: string;
  durationSec?: number;
  onProgress?: (percent: number, stageText: string) => void;
}): Promise<RenderedVideoAdResult> {
  const durationSec = params.durationSec || 12;
  const font = params.font || VIETNAMESE_AD_FONTS[0];
  const W = 720;
  const H = 1280;

  if (typeof document !== "undefined" && document.fonts?.load) {
    await Promise.all([
      document.fonts.load(`${font.weight} 56px "${font.cssName}"`),
      document.fonts.load(`700 32px "${font.cssName}"`),
    ]).catch(() => {});
  }

  const fallbackPool = [
    "/generated/demo-ugc-cafe.webp",
    "/generated/demo-fire-dragon.webp",
    "/generated/demo-gacha-chest.webp",
    "/generated/demo-ugc-room.webp",
  ];
  const rawList =
    params.imageUrls.length > 0 ? [...params.imageUrls] : [...fallbackPool];
  while (rawList.length < 4) {
    rawList.push(
      rawList[rawList.length % params.imageUrls.length] ||
        fallbackPool[rawList.length % fallbackPool.length]
    );
  }

  const imgs = (
    await Promise.all(rawList.slice(0, 4).map(loadImageSafe))
  ).map((im) => im || null);
  const firstValidImg = imgs.find(Boolean) || null;

  // Nếu người dùng có tải lên clip quay màn hình gameplay thật (.mp4 / .webm)
  let videoEl: HTMLVideoElement | null = null;
  if (params.gameplayVideoUrl) {
    videoEl = await new Promise<HTMLVideoElement | null>((resolve) => {
      const v = document.createElement("video");
      v.crossOrigin = "anonymous";
      v.muted = true;
      v.loop = true;
      v.playsInline = true;
      const timer = setTimeout(() => resolve(null), 4000);
      v.onloadeddata = () => {
        clearTimeout(timer);
        void v.play().catch(() => {});
        resolve(v);
      };
      v.onerror = () => {
        clearTimeout(timer);
        resolve(null);
      };
      v.src = params.gameplayVideoUrl!;
    });
  }

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  // Chọn định dạng .MP4 (H.264) ưu tiên số 1 trên Chrome/Edge/Safari hiện đại để up thẳng lên Meta/TikTok Ads!
  const mimeCandidates: Array<{ mime: string; ext: "mp4" | "webm" }> = [
    { mime: "video/mp4;codecs=avc1.42E01E,mp4a.40.2", ext: "mp4" },
    { mime: "video/mp4;codecs=avc1", ext: "mp4" },
    { mime: "video/mp4", ext: "mp4" },
    { mime: "video/webm;codecs=vp9,opus", ext: "webm" },
    { mime: "video/webm;codecs=vp8,opus", ext: "webm" },
    { mime: "video/webm", ext: "webm" },
  ];

  const chosenMime =
    mimeCandidates.find(
      (c) =>
        typeof MediaRecorder !== "undefined" &&
        MediaRecorder.isTypeSupported(c.mime)
    ) || { mime: "video/webm", ext: "webm" as const };

  const canvasStream = canvas.captureStream(30);
  const audioSetup = setupSynthesizedAdAudioTrack(durationSec);
  const combinedTracks = [
    ...canvasStream.getVideoTracks(),
    ...(audioSetup.stream ? audioSetup.stream.getAudioTracks() : []),
  ];
  const mixedStream = new MediaStream(combinedTracks);

  const chunks: BlobPart[] = [];
  const recorder = new MediaRecorder(mixedStream, {
    mimeType: chosenMime.mime,
    videoBitsPerSecond: 4_500_000,
  });

  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const stoppedPromise = new Promise<Blob>((resolve) => {
    recorder.onstop = () => {
      resolve(new Blob(chunks, { type: chosenMime.mime.split(";")[0] }));
    };
  });

  // Hạt ánh sáng hoàng kim bay lên cho Cảnh 3 & Cảnh 4
  const particles = Array.from({ length: 26 }, (_, i) => ({
    x: ((i * 97) % 100) / 100,
    y: ((i * 53) % 100) / 100,
    speed: 0.18 + (i % 5) * 0.06,
    r: 3 + (i % 4) * 2,
  }));

  const drawFrameAt = (elapsedSec: number) => {
    const p = Math.min(1, Math.max(0, elapsedSec / durationSec));
    ctx.fillStyle = "#060913";
    ctx.fillRect(0, 0, W, H);

    // PHÂN CẢNH 1 (0% -> 24%): HOOK DỪNG NGÓN TAY + ZOOM ĐẬP MẮT + RUNG NHẸ
    if (p < 0.24) {
      const lp = p / 0.24;
      const img = imgs[0] || firstValidImg;
      const shake =
        lp < 0.18 ? Math.sin(lp * 90) * (1 - lp / 0.18) * 14 : 0;
      const zoom = 1.18 - lp * 0.12;
      if (img) {
        drawCoverImage(ctx, img, 0, 0, W, H, zoom, shake, shake * 0.5);
      }

      // Viền cảnh báo đỏ/vàng kích thích dừng ngón tay
      const topGrad = ctx.createLinearGradient(0, 0, 0, 290);
      topGrad.addColorStop(0, "rgba(2,6,23,0.9)");
      topGrad.addColorStop(1, "rgba(2,6,23,0)");
      ctx.fillStyle = topGrad;
      ctx.fillRect(0, 0, W, 290);

      const popScale = Math.min(1, 0.7 + lp * 2.2);
      ctx.save();
      ctx.translate(W / 2, 118);
      ctx.scale(popScale, popScale);

      ctx.fillStyle = "#dc2626";
      roundRectPath(ctx, -W * 0.44, -52, W * 0.88, 104, 22);
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#fde047";
      ctx.stroke();

      ctx.font = `${font.weight} 34px ${font.family}`;
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const hLines = wrapTextLines(ctx, params.hookOverlay, W * 0.8, 2);
      hLines.forEach((ln, idx) => {
        ctx.fillText(
          ln,
          0,
          (idx - (hLines.length - 1) / 2) * 38
        );
      });
      ctx.restore();
    }
    // PHÂN CẢNH 2 (24% -> 58%): GAMEPLAY THẬT + THANH MÁU BOSS TỤT + SÁT THƯƠNG CHÍ MẠNG!
    else if (p < 0.58) {
      const lp = (p - 0.24) / 0.34;
      const panX = Math.sin(lp * Math.PI * 2) * 22;

      // Hit shake tại 3 nhịp đánh
      const hitDist = Math.min(
        Math.abs(lp - 0.18),
        Math.abs(lp - 0.5),
        Math.abs(lp - 0.8)
      );
      const hitShake = hitDist < 0.06 ? Math.sin(lp * 180) * 12 : 0;

      if (videoEl && videoEl.readyState >= 2) {
        const vr = (videoEl.videoWidth || 720) / (videoEl.videoHeight || 1280);
        const cr = W / H;
        let dw = W;
        let dh = H;
        if (vr > cr) {
          dh = H;
          dw = H * vr;
        } else {
          dw = W;
          dh = W / vr;
        }
        ctx.drawImage(
          videoEl,
          (W - dw) / 2 + hitShake,
          (H - dh) / 2,
          dw,
          dh
        );
      } else {
        const img = imgs[1] || firstValidImg;
        if (img) {
          drawCoverImage(ctx, img, 0, 0, W, H, 1.08 + lp * 0.06, panX + hitShake, 0);
        }
      }

      // Chớp sáng nhẹ khi nổ đòn chí mạng
      if (hitDist < 0.04) {
        ctx.fillStyle = "rgba(253, 224, 71, 0.22)";
        ctx.fillRect(0, 0, W, H);
      }

      // Thanh Máu Boss / Tiến Độ Màn Chơi đang tụt kịch tính trên đỉnh
      const hpRatio = Math.max(0.04, 0.78 - lp * 0.72);
      ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
      roundRectPath(ctx, 40, 52, W - 80, 62, 18);
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#f43f5e";
      ctx.stroke();

      ctx.fillStyle = "#e11d48";
      roundRectPath(
        ctx,
        48,
        60,
        Math.round((W - 96) * hpRatio),
        46,
        12
      );
      ctx.fill();

      ctx.font = `${font.weight} 23px ${font.family}`;
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(
        `⚡ MỤC TIÊU CÒN ${Math.round(hpRatio * 100)}% — DỒN COMBO!`,
        W / 2,
        83
      );

      // Số sát thương / Combo bay bổng lên
      const floatCycle = (lp * 3) % 1;
      const floatY = H * 0.44 - floatCycle * 95;
      ctx.save();
      ctx.globalAlpha = Math.sin(floatCycle * Math.PI);
      ctx.font = `${font.weight} 48px ${font.family}`;
      ctx.textAlign = "center";
      ctx.lineWidth = 10;
      ctx.strokeStyle = "#450a0a";
      ctx.strokeText(params.damageCallout, W / 2, floatY);
      ctx.fillStyle = "#fde047";
      ctx.fillText(params.damageCallout, W / 2, floatY);
      ctx.restore();

      // Phụ đề chân trang Cảnh 2
      const subGrad = ctx.createLinearGradient(0, H - 280, 0, H);
      subGrad.addColorStop(0, "rgba(2,6,23,0)");
      subGrad.addColorStop(1, "rgba(2,6,23,0.92)");
      ctx.fillStyle = subGrad;
      ctx.fillRect(0, H - 280, W, 280);

      ctx.font = `${font.weight} 34px ${font.family}`;
      ctx.textAlign = "center";
      ctx.lineWidth = 8;
      ctx.strokeStyle = "#020617";
      ctx.strokeText(params.gameplayOverlay, W / 2, H - 122);
      ctx.fillStyle = "#38bdf8";
      ctx.fillText(params.gameplayOverlay, W / 2, H - 122);
    }
    // PHÂN CẢNH 3 (58% -> 80%): NỔ QUÀ PHÚC LỢI & MÃ GIFTCODE HOÀNG KIM
    else if (p < 0.8) {
      const lp = (p - 0.58) / 0.22;
      const img = imgs[2] || firstValidImg;
      if (img) {
        drawCoverImage(ctx, img, 0, 0, W, H, 1.04 + lp * 0.1, 0, 0);
      }

      // Flash vàng mở rương ở 0.08s đầu cảnh 3
      if (lp < 0.14) {
        ctx.fillStyle = `rgba(254, 240, 138, ${(1 - lp / 0.14) * 0.55})`;
        ctx.fillRect(0, 0, W, H);
      }

      // Hạt kim tuyến vàng bay lên
      ctx.fillStyle = "#fde047";
      for (const pt of particles) {
        const py = ((pt.y - lp * pt.speed * 2 + 2) % 1) * H;
        const px = pt.x * W + Math.sin(lp * 8 + pt.x * 10) * 18;
        ctx.beginPath();
        ctx.arc(px, py, pt.r, 0, Math.PI * 2);
        ctx.fill();
      }

      const botGrad = ctx.createLinearGradient(0, H * 0.55, 0, H);
      botGrad.addColorStop(0, "rgba(2,6,23,0)");
      botGrad.addColorStop(1, "rgba(2,6,23,0.95)");
      ctx.fillStyle = botGrad;
      ctx.fillRect(0, H * 0.55, W, H * 0.45);

      const pulse = 1 + Math.sin(lp * Math.PI * 5) * 0.035;
      ctx.save();
      ctx.translate(W / 2, H - 175);
      ctx.scale(pulse, pulse);

      ctx.fillStyle = "rgba(15, 23, 42, 0.95)";
      roundRectPath(ctx, -W * 0.43, -58, W * 0.86, 116, 24);
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#fbbf24";
      ctx.stroke();

      ctx.font = `800 20px "Be Vietnam Pro", sans-serif`;
      ctx.fillStyle = "#cbd5e1";
      ctx.textAlign = "center";
      ctx.fillText("🎁 QUÀ TÂN THỦ MỞ SERVER MỚI", 0, -20);

      ctx.font = `${font.weight} 36px ${font.family}`;
      ctx.fillStyle = "#fde047";
      ctx.fillText(params.climaxOverlay, 0, 24);
      ctx.restore();
    }
    // PHÂN CẢNH 4 (80% -> 100%): ENDCARD CHỐT TẢI GAME + NÚT CTA NHỊP ĐẬP
    else {
      const lp = (p - 0.8) / 0.2;
      const img = imgs[3] || imgs[0] || firstValidImg;
      if (img) {
        drawCoverImage(ctx, img, 0, 0, W, H, 1.15, 0, 0);
      }

      ctx.fillStyle = "rgba(2, 6, 23, 0.78)";
      ctx.fillRect(0, 0, W, H);

      // Khung thẻ Game nổi ở giữa
      if (img) {
        const cardW = 470;
        const cardH = 540;
        const cx = (W - cardW) / 2;
        const cy = 120;
        ctx.save();
        roundRectPath(ctx, cx, cy, cardW, cardH, 32);
        ctx.clip();
        drawCoverImage(ctx, img, cx, cy, cardW, cardH, 1.04, 0, 0);
        ctx.restore();

        ctx.lineWidth = 4;
        ctx.strokeStyle = "rgba(56, 189, 248, 0.75)";
        roundRectPath(ctx, cx, cy, cardW, cardH, 32);
        ctx.stroke();
      }

      // Tên Game lớn
      ctx.font = `${font.weight} 48px ${font.family}`;
      ctx.textAlign = "center";
      ctx.fillStyle = "#ffffff";
      const titleLines = wrapTextLines(
        ctx,
        params.gameName.toUpperCase(),
        W - 80,
        2
      );
      titleLines.forEach((ln, idx) => {
        ctx.fillText(ln, W / 2, 735 + idx * 54);
      });

      // Hộp Giftcode nhắc lại
      ctx.font = `${font.weight} 26px ${font.family}`;
      ctx.fillStyle = "#fde047";
      ctx.fillText(
        `NHẬP CODE: ${(params.giftcode || "TANTHU999").toUpperCase()}`,
        W / 2,
        875
      );

      // Nút CTA Nhịp Đập
      const btnPulse = 1 + Math.sin(lp * Math.PI * 6) * 0.045;
      ctx.save();
      ctx.translate(W / 2, 995);
      ctx.scale(btnPulse, btnPulse);
      ctx.fillStyle = "#10b981";
      roundRectPath(ctx, -280, -52, 560, 104, 28);
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#a7f3d0";
      ctx.stroke();

      ctx.font = `${font.weight} 34px ${font.family}`;
      ctx.fillStyle = "#022c22";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`TẢI GAME MIỄN PHÍ  ➔`, 0, 0);
      ctx.restore();

      ctx.font = `700 22px "Be Vietnam Pro", sans-serif`;
      ctx.fillStyle = "#cbd5e1";
      ctx.textAlign = "center";
      ctx.fillText(" App Store   ·   ▶ Google Play", W / 2, 1130);
    }

    // Thanh tiến trình mảnh dưới đáy chuẩn TikTok / Reels
    ctx.fillStyle = "rgba(255,255,255,0.22)";
    ctx.fillRect(0, H - 8, W, 8);
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(0, H - 8, W * p, 8);
  };

  drawFrameAt(0);
  recorder.start(200);

  const startMs = performance.now();
  await new Promise<void>((resolve) => {
    const interval = setInterval(() => {
      const elapsedSec = (performance.now() - startMs) / 1000;
      if (elapsedSec >= durationSec) {
        drawFrameAt(durationSec);
        clearInterval(interval);
        resolve();
        return;
      }
      drawFrameAt(elapsedSec);
      const pct = Math.min(99, Math.round((elapsedSec / durationSec) * 100));
      const stage =
        pct < 25
          ? "Đang dựng Cảnh 1: Hook 3s & Bass Drop..."
          : pct < 58
          ? "Đang dựng Cảnh 2: Gameplay, Thanh máu & Sát thương..."
          : pct < 80
          ? "Đang dựng Cảnh 3: Hiệu ứng Nổ Quà & Giftcode..."
          : "Đang dựng Cảnh 4: Màn hình chốt CTA Tải Game...";
      params.onProgress?.(pct, stage);
    }, 33);
  });

  recorder.stop();
  const blob = await stoppedPromise;
  audioSetup.cleanup();
  if (videoEl) {
    videoEl.pause();
    videoEl.src = "";
  }

  const arrBuf = await blob.arrayBuffer();
  const bytes = new Uint8Array(arrBuf);
  const objectUrl = URL.createObjectURL(blob);
  const filename = `Video_Quang_Cao_${durationSec}s_9x16.${chosenMime.ext}`;

  params.onProgress?.(100, "Đã kết xuất hoàn chỉnh Video Quảng Cáo!");

  return {
    blob,
    objectUrl,
    mimeType: chosenMime.mime.split(";")[0],
    ext: chosenMime.ext,
    filename,
    bytes,
    durationSec,
  };
}

/**
 * Sinh bộ file CSV (UTF-8 BOM mở thẳng bằng Excel không lỗi tiếng Việt!) & TXT chuẩn kích thước Google UAC 30/90
 * để Media Buyer import thẳng lên Meta Ads Manager, TikTok Ads Manager và Google Ads!
 */
export function buildAdsManagerImportFiles(params: {
  gameName: string;
  copyPack: CampaignProductionCopyPack;
  videoFilename: string;
  banners: RenderedBannerItem[];
  dailyBudgetUsd?: number;
}): Array<{ path: string; data: string }> {
  const { copyPack, videoFilename, banners } = params;
  const budget = params.dailyBudgetUsd || 50;
  const esc = (s: string) => `"${String(s || "").replace(/"/g, '""')}"`;

  const metaRows = [
    [
      "Campaign Name",
      "Campaign Objective",
      "Ad Set Name",
      "Optimization Goal",
      "Daily Budget (USD)",
      "Countries",
      "Ad Name",
      "Format",
      "Media File Name",
      "Primary Text",
      "Headline",
      "Description",
      "Call To Action",
      "Website URL",
    ].join(","),
    [
      esc(copyPack.utmNaming.campaignName),
      "APP_INSTALLS",
      esc(copyPack.utmNaming.adSetName),
      "APP_INSTALLS",
      String(budget),
      "VN",
      esc(`Ad_01_Video_9x16_${params.gameName}`),
      "9:16 Motion Video",
      esc(videoFilename),
      esc(copyPack.metaAdCopy.primaryText),
      esc(copyPack.metaAdCopy.headline),
      esc(copyPack.metaAdCopy.description),
      "INSTALL_MOBILE_APP",
      esc(copyPack.utmNaming.utmUrl),
    ].join(","),
    ...banners.map((b, i) =>
      [
        esc(copyPack.utmNaming.campaignName),
        "APP_INSTALLS",
        esc(copyPack.utmNaming.adSetName),
        "APP_INSTALLS",
        String(budget),
        "VN",
        esc(`Ad_0${i + 2}_Banner_${b.ratio.replace(":", "x")}`),
        `Static ${b.ratio} (${b.width}x${b.height})`,
        esc(b.filename),
        esc(copyPack.metaAdCopy.primaryText),
        esc(copyPack.metaAdCopy.headline),
        esc(copyPack.metaAdCopy.description),
        "INSTALL_MOBILE_APP",
        esc(copyPack.utmNaming.utmUrl),
      ].join(",")
    ),
  ];

  const tiktokRows = [
    [
      "Campaign Name",
      "Advertising Objective",
      "Ad Group Name",
      "Placements",
      "Daily Budget (USD)",
      "Ad Name",
      "Video File Name",
      "Ad Text (<=100 chars)",
      "Call To Action",
      "Tracking URL",
    ].join(","),
    ...copyPack.hooks3s.map((hk, idx) =>
      [
        esc(`${copyPack.utmNaming.campaignName}_TIKTOK`),
        "APP_PROMOTION",
        esc(copyPack.utmNaming.adSetName),
        "TikTok In-Feed",
        String(budget),
        esc(`TT_Video_Hook_${String.fromCharCode(65 + idx)}`),
        esc(videoFilename),
        esc(hk.slice(0, 100)),
        "INSTALL_NOW",
        esc(`${copyPack.utmNaming.utmUrl}_hook_${String.fromCharCode(97 + idx)}`),
      ].join(",")
    ),
  ];

  const uacGuide = [
    `====================================================================`,
    `GÓI COPY & CẤU HÌNH SET CAMP THỰC CHIẾN — ${params.gameName.toUpperCase()}`,
    `(Sinh bởi: ${copyPack.providerUsed})`,
    `====================================================================`,
    ``,
    `1. ĐẶT TÊN CHIẾN DỊCH & LINK TRACKING UTM`,
    `- Campaign Name : ${copyPack.utmNaming.campaignName}`,
    `- Ad Set Name   : ${copyPack.utmNaming.adSetName}`,
    `- UTM Store URL : ${copyPack.utmNaming.utmUrl}`,
    ``,
    `2. GOOGLE APP CAMPAIGNS (UAC) — ĐÚNG CHUẨN GIỚI HẠN 30 / 90 KÝ TỰ`,
    `[5 Tiêu đề Headlines <= 30 ký tự]:`,
    ...copyPack.googleUac.headlines30.map(
      (h, i) => `  H${i + 1} [${h.length}/30]: ${h}`
    ),
    ``,
    `[5 Mô tả Descriptions <= 90 ký tự]:`,
    ...copyPack.googleUac.descriptions90.map(
      (d, i) => `  D${i + 1} [${d.length}/90]: ${d}`
    ),
    ``,
    `3. BA GÓC HOOK A/B/C TEST 3 GIÂY ĐẦU (TIKTOK / REELS)`,
    ...copyPack.hooks3s.map(
      (h, i) => `  Hook ${String.fromCharCode(65 + i)}: ${h}`
    ),
    ``,
    `4. LỜI THOẠI VOICEOVER (VO) CHO VIDEO 15 GIÂY`,
    `  ${copyPack.videoScenes.voiceoverScript}`,
    ``,
    `5. BÀI CHẠY FACEBOOK / INSTAGRAM REELS (PRIMARY TEXT)`,
    copyPack.metaAdCopy.primaryText,
    ``,
    `6. HƯỚNG DẪN UPLOAD NHANH GÓI .ZIP NÀY LÊN TRÌNH QUẢN LÝ QUẢNG CÁO`,
    `- Bước 1: Up file "01_Video_Ads_9x16/${videoFilename}" vào vị trí Reels / TikTok / YouTube Shorts.`,
    `- Bước 2: Up đủ 3 file trong "02_Bo_Banner_3_Kich_Thuoc/" (9:16, 1:1, 16:9) vào cùng 1 Ad của Meta Advantage+ hoặc Asset Group của Google UAC để ăn trọn 100% vị trí hiển thị giá rẻ.`,
    `- Bước 3: Mở file CSV trong "04_Import_Ads_Manager/" bằng Excel để copy/import hàng loạt.`,
  ].join("\r\n");

  return [
    {
      path: "04_Import_Ads_Manager/Meta_Ads_Bulk_Import.csv",
      data: "\uFEFF" + metaRows.join("\r\n"),
    },
    {
      path: "04_Import_Ads_Manager/TikTok_Ads_Bulk_Import.csv",
      data: "\uFEFF" + tiktokRows.join("\r\n"),
    },
    {
      path: "04_Import_Ads_Manager/Google_UAC_30_90_Va_UTM.txt",
      data: uacGuide,
    },
  ];
}
