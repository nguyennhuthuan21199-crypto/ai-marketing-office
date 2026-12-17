import fs from "node:fs/promises";
import path from "node:path";
import { GoogleGenAI } from "@google/genai";
import { loadAISettings } from "./ai-config";
import { ASPECT_DIMENSIONS, AspectRatioKey } from "@/types/office";

export { ASPECT_DIMENSIONS };
export type { AspectRatioKey };

export type CreativeImageType =
  | "PLAYABLE_ENDCARD"
  | "HOOK_KEYFRAME"
  | "ASO_SCREENSHOT"
  | "COMPETITOR_REF";

export interface GeneratedCreativeImage {
  imageUrl: string;
  imageType: CreativeImageType;
  imagePrompt: string;
  aspectRatio: AspectRatioKey;
  source: string;
}

/**
 * Lưu ảnh tương thích cả Local Disk (public/generated) lẫn Cloud Serverless (Vercel Read-Only FS -> Data URI vào Postgres).
 */
export async function persistGeneratedImage(params: {
  buffer: Buffer;
  mimeType: string;
  filename: string;
}): Promise<string> {
  if (!process.env.VERCEL) {
    try {
      const outDir = path.join(process.cwd(), "public", "generated");
      await fs.mkdir(outDir, { recursive: true });
      await fs.writeFile(path.join(outDir, params.filename), params.buffer);
      return `/generated/${params.filename}`;
    } catch {
      // Nếu ổ đĩa chỉ-đọc (Serverless / Container), tự chuyển sang Data URI lưu thẳng vào DB
    }
  }
  return `data:${params.mimeType};base64,${params.buffer.toString("base64")}`;
}

export function inferImageType(
  agentCode: string,
  taskTitle: string,
  channel: string
): CreativeImageType {
  const lower = taskTitle.toLowerCase();
  if (
    lower.includes("playable") ||
    lower.includes("endcard") ||
    agentCode === "cro"
  ) {
    return "PLAYABLE_ENDCARD";
  }
  if (channel === "App Store / Play" || agentCode === "seo") {
    return "ASO_SCREENSHOT";
  }
  return "HOOK_KEYFRAME";
}

export function buildVisualPrompt(params: {
  gameName: string;
  genre: string;
  taskTitle: string;
  artStyle?: string;
  customPrompt?: string;
}): string {
  const styleHint =
    params.artStyle ||
    (params.genre.toLowerCase().includes("puzzle")
      ? "3D glossy colorful casual mobile puzzle game render, high contrast lighting"
      : "AAA 3D mobile RPG Unreal Engine 5 game key art, dramatic action lighting, vibrant VFX particles");

  if (params.customPrompt?.trim()) {
    return `${params.customPrompt.trim()}, ${styleHint}, clean composition without text, no watermark`;
  }

  return `Mobile game marketing artwork for "${params.gameName}" (${params.genre}), scene concept: ${params.taskTitle}, ${styleHint}, clean composition without text, ultra detailed`;
}

export async function generateRealCreativeImage(params: {
  gameName: string;
  genre: string;
  taskTitle: string;
  channel: string;
  agentCode: string;
  customPrompt?: string;
  artStyle?: string;
  aspectRatio?: AspectRatioKey;
}): Promise<GeneratedCreativeImage> {
  const aspectRatio: AspectRatioKey =
    params.aspectRatio && ASPECT_DIMENSIONS[params.aspectRatio]
      ? params.aspectRatio
      : "9:16";
  const rawDims = ASPECT_DIMENSIONS[aspectRatio];
  // shortcut: dùng độ phân giải HD gọn (720p) trên Vercel Serverless để Data URI trong Postgres nhẹ ~110KB và phản hồi nhanh; Canvas Studio phía trình duyệt vẫn xuất PNG 1080x1920 sắc nét.
  const scale = process.env.VERCEL ? 0.67 : 1;
  const width = Math.round((rawDims.width * scale) / 8) * 8;
  const height = Math.round((rawDims.height * scale) / 8) * 8;

  const imageType = inferImageType(
    params.agentCode,
    params.taskTitle,
    params.channel
  );
  const imagePrompt = buildVisualPrompt({
    gameName: params.gameName,
    genre: params.genre,
    taskTitle: params.taskTitle,
    artStyle: params.artStyle,
    customPrompt: params.customPrompt,
  });

  const stamp = `${Date.now()}-${Math.floor(Math.random() * 9000 + 1000)}`;

  // 1. Google Gemini Nano Banana (Interactions API chuẩn SDK >= 3.8)
  const settings = await loadAISettings();
  if (settings.geminiApiKey) {
    try {
      const ai = new GoogleGenAI({ apiKey: settings.geminiApiKey });
      const imgModel = settings.geminiImageModel || "gemini-nano-banana-2.1";
      const interaction: any = await ai.interactions.create({
        model: imgModel,
        response_modalities: ["image"],
        input: `${imagePrompt}. Aspect ratio ${aspectRatio}.`,
        store: false,
      } as any);

      let b64Data: string | null = interaction?.output_image?.data || null;
      let mime: string =
        interaction?.output_image?.mime_type || "image/jpeg";

      if (!b64Data && Array.isArray(interaction?.steps)) {
        for (const step of interaction.steps) {
          if (step.type === "model_output" && Array.isArray(step.content)) {
            for (const part of step.content) {
              if (part.type === "image" && part.data) {
                b64Data = part.data;
                mime = part.mime_type || mime;
              }
            }
          }
        }
      }

      if (b64Data) {
        const ext = mime.includes("png") ? "png" : "jpg";
        const filename = `nanobanana-${stamp}.${ext}`;
        const savedUrl = await persistGeneratedImage({
          buffer: Buffer.from(b64Data, "base64"),
          mimeType: mime,
          filename,
        });
        return {
          imageUrl: savedUrl,
          imageType,
          imagePrompt,
          aspectRatio,
          source: `Gemini (${imgModel})`,
        };
      }
    } catch (err) {
      console.warn("Nano Banana image generation fallback sang Flux AI:", err);
    }
  }

  // 2. Flux AI Image Generator (0 API Key · Timeout 28s + 1 Retry)
  let lastErr = "";
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const seed = Math.floor(Math.random() * 9999999);
      const fluxUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(
        imagePrompt
      )}?width=${width}&height=${height}&seed=${seed}&model=flux&nologo=true`;

      const res = await fetch(fluxUrl, {
        signal: AbortSignal.timeout(28000),
      });
      const ct = res.headers.get("content-type") || "";
      if (res.ok && ct.startsWith("image/")) {
        const arr = await res.arrayBuffer();
        if (arr.byteLength > 5000) {
          const filename = `flux-${aspectRatio.replace(":", "x")}-${stamp}.jpg`;
          const savedUrl = await persistGeneratedImage({
            buffer: Buffer.from(arr),
            mimeType: ct.split(";")[0] || "image/jpeg",
            filename,
          });
          return {
            imageUrl: savedUrl,
            imageType,
            imagePrompt,
            aspectRatio,
            source: "Flux AI Live Generator",
          };
        }
      }
      lastErr = `HTTP ${res.status}`;
    } catch (err: any) {
      lastErr = err?.message || "timeout";
    }
  }

  throw new Error(
    `Không thể sinh ảnh AI lúc này (${lastErr}). Vui lòng thử lại hoặc gắn GEMINI_API_KEY trong Cài đặt AI.`
  );
}
