import fs from "node:fs/promises";
import path from "node:path";
import { GoogleGenAI } from "@google/genai";
import { callRealLLM, loadAISettings } from "./ai-config";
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

const FLUX_SPACES = [
  "https://black-forest-labs-flux-1-schnell.hf.space",
  "https://evalstate-flux1-schnell.hf.space",
];

const FLUX_DIMS: Record<AspectRatioKey, { w: number; h: number }> = {
  "9:16": { w: 768, h: 1344 },
  "1:1": { w: 1024, h: 1024 },
  "4:5": { w: 896, h: 1120 },
  "16:9": { w: 1344, h: 768 },
};

/**
 * Lưu ảnh tương thích cả Local Disk (public/generated) lẫn Cloud Serverless (Data URI vào Postgres).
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
      // Fallback sang Data URI nếu môi trường chỉ đọc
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

/**
 * Chuyển đổi mô tả tiếng Việt bình thường của người dùng (hoặc tiêu đề thẻ việc)
 * thành Prompt Nhiếp ảnh thực tế / Điện ảnh tiếng Anh chuẩn ChatGPT Image.
 */
function buildFallbackEnglishDirectorPrompt(params: {
  rawIdea: string;
  gameName: string;
  genre: string;
  artStyle?: string;
}): string {
  const raw = params.rawIdea.trim();
  const lower = raw.toLowerCase();
  const genreLower = params.genre.toLowerCase();

  // Nếu người dùng đã viết sẵn tiếng Anh đầy đủ (không có dấu tiếng Việt)
  const hasVietnamese =
    /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(
      raw
    );
  if (!hasVietnamese && raw.split(/\s+/).length >= 7) {
    const style =
      params.artStyle ||
      "ultra realistic photography and cinematic lighting, sharp focus, 8k detail, no text, no watermark";
    return `${raw}, ${style}`;
  }

  // Đoán bối cảnh game gốc để lồng lên màn hình điện thoại hoặc khung cảnh
  const gameVisualTheme = /puzzle|giải đố|kẹo|xếp gạch|match|merge/i.test(
    genreLower + " " + lower
  )
    ? "colorful glowing 3D crystal puzzle blocks and rainbow combo explosion"
    : /bắn súng|shooter|fps|sinh tồn|cyberpunk/i.test(genreLower + " " + lower)
    ? "intense futuristic tactical sci-fi firefight with neon laser effects"
    : /chiến thuật|slg|xây thành|thủ thành|tam quốc/i.test(
        genreLower + " " + lower
      )
    ? "massive medieval castle siege war with hundreds of armored troops and catapults"
    : /anime|gacha|thẻ tướng|waifu/i.test(genreLower + " " + lower)
    ? "vibrant anime fantasy heroes unleashing glowing elemental ultimate skills"
    : "epic Eastern fantasy 3D action RPG swordsman fighting a giant glowing fire dragon boss";

  const traits: string[] = [];

  // 1. Nhóm Ảnh Chụp Người Thật / Đời Thực / UGC / Handcam (giống ảnh thật ChatGPT!)
  const wantsRealPhoto =
    /ảnh thật|chụp thật|người thật|thực tế|ugc|handcam|cầm điện thoại|chơi game|quán cafe|phòng ngủ|ghế gaming|streamer|bạn nữ|cô gái|chàng trai|game thủ/i.test(
      lower
    ) ||
    (params.artStyle && /photorealistic|candid|dslr|sony/i.test(params.artStyle));

  if (wantsRealPhoto) {
    const subject = /nữ|cô gái|bạn gái/i.test(lower)
      ? "an expressive, attractive young Asian female gamer in casual trendy hoodie"
      : /tay cầm|pov|handcam|góc nhìn tay/i.test(lower)
      ? "first-person POV close-up of real human hands holding a sleek bezel-less smartphone horizontally"
      : "an excited young Asian gamer with genuine joyful reaction";

    const location = /cafe|quán cà phê/i.test(lower)
      ? "at a sunlit wooden cafe table with an iced coffee cup nearby, warm natural window bokeh"
      : /ngoài trời|công viên|phố/i.test(lower)
      ? "outdoors in a vibrant modern city evening with neon street bokeh lights"
      : "in a cozy modern gaming room with warm ambient LED strip lights and soft depth of field";

    return `Photorealistic real-life photograph shot on Sony A7R V 35mm f/1.4 lens: ${subject} holding a smartphone ${location}, the bright phone screen clearly showing ${gameVisualTheme} with crisp mobile game UI controls, natural skin texture, authentic candid lifestyle photography, ultra sharp focus, clean frame with no floating text or watermarks`;
  }

  // 2. Nhóm Mở Rương / Nổ Quà / SSR / Giftcode
  if (/rương|nổ quà|ssr|quay|gacha|vàng|kho báu|vip|phần thưởng/i.test(lower)) {
    traits.push(
      "ornate golden fantasy treasure chest bursting open with blinding legendary golden light beams, floating glowing mythic swords, gems, and holographic crystals"
    );
  }
  // 3. Nhóm Rồng / Boss / Chiến đấu
  else if (/rồng|boss|quái vật|chiến đấu|pk|kiếm|đại chiến/i.test(lower)) {
    const bossType = /băng|tuyết/i.test(lower)
      ? "colossal frost crystal dragon breathing freezing blue ice storm"
      : "colossal molten lava dragon boss roaring with glowing embers";
    const heroType = /nữ/i.test(lower)
      ? "heroic armored female swordmaster with flowing cape and glowing blade"
      : "heroic armored warrior wielding a blazing divine greatsword";
    traits.push(
      `dramatic low-angle cinematic shot of ${heroType} facing a ${bossType} on a shattered ancient cliff`
    );
  }
  // 4. Nhóm Giải đố / Thử thách 99%
  else if (/giải đố|puzzle|99%|cứu|kéo chốt|mê cung/i.test(lower)) {
    traits.push(
      "ultra-tactile 3D isometric mobile puzzle diorama with glossy colorful gems, glowing golden treasure room, dramatic lava trap, rich Pixar-level 3D materials"
    );
  } else {
    traits.push(`breathtaking centerpiece scene of ${gameVisualTheme}`);
  }

  if (/tuyết|băng|mùa đông/i.test(lower)) {
    traits.push("swirling snow particles and icy blue rim light");
  } else if (/vàng|hoàng kim|rực rỡ/i.test(lower)) {
    traits.push("radiant golden hour volumetric light and sparkling particles");
  } else if (/đêm|tối|mưa/i.test(lower)) {
    traits.push("moody cinematic night storm with dramatic lightning reflections");
  }

  const styleHint =
    params.artStyle ||
    "Unreal Engine 5 path-traced cinematic render, hyper-realistic textures, dramatic volumetric lighting, masterpiece composition";

  return `${traits.join(", ")}, ${styleHint}, clean visual artwork without any text, letters, or watermark`;
}

export async function buildSmartVisualPrompt(params: {
  gameName: string;
  genre: string;
  taskTitle: string;
  artStyle?: string;
  customPrompt?: string;
}): Promise<string> {
  const rawIdea = (params.customPrompt || params.taskTitle || params.gameName).trim();

  // Nếu người dùng đã gắn Gemini/OpenAI Key, nhờ LLM dịch & đạo diễn ánh sáng chuẩn DALL-E / ChatGPT
  const settings = await loadAISettings();
  if (settings.geminiApiKey || settings.openaiApiKey) {
    try {
      const llm = await callRealLLM({
        systemPrompt:
          "You are an elite commercial photography & game art director (like ChatGPT DALL-E prompt rewriter). Convert the user's Vietnamese or English request into ONE vivid, detailed 45-70 word English image generation prompt for FLUX.1 / Nano Banana. Focus purely on realistic visual subjects, lighting, camera lens, textures, and colors. NEVER include any text/letters/words to be written on the image. Output ONLY the raw English prompt.",
        userPrompt: `Game: "${params.gameName}" (${params.genre})\nUser visual request: "${rawIdea}"\nPreferred style: "${
          params.artStyle || "Photorealistic / AAA Game Art"
        }"`,
      });
      const cleaned = llm.text.replace(/^["']|["']$/g, "").trim();
      if (cleaned.length > 25) {
        return `${cleaned}, clean composition without text or watermark`;
      }
    } catch {
      // Fallback sang bộ đạo diễn cục bộ nhanh 0ms
    }
  }

  return buildFallbackEnglishDirectorPrompt({
    rawIdea,
    gameName: params.gameName,
    genre: params.genre,
    artStyle: params.artStyle,
  });
}

/**
 * Gọi cụm GPU FLUX.1-schnell chính hãng (HuggingFace Gradio API — 0 cần API Key, 0 lỗi HTTP 402, ~3.5 giây/ảnh).
 */
async function generateViaFluxSchnellSpaces(params: {
  prompt: string;
  aspectRatio: AspectRatioKey;
}): Promise<{ buffer: Buffer; mimeType: string; spaceUsed: string }> {
  const dims = FLUX_DIMS[params.aspectRatio] || FLUX_DIMS["9:16"];
  const errors: string[] = [];

  for (const spaceBase of FLUX_SPACES) {
    try {
      const hfHeaders: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (process.env.HF_TOKEN) {
        hfHeaders.Authorization = `Bearer ${process.env.HF_TOKEN}`;
      }
      const callRes = await fetch(`${spaceBase}/gradio_api/call/infer`, {
        method: "POST",
        headers: hfHeaders,
        body: JSON.stringify({
          data: [params.prompt, 0, true, dims.w, dims.h, 4],
        }),
        signal: AbortSignal.timeout(12000),
      });

      if (!callRes.ok) {
        errors.push(`${spaceBase}: HTTP ${callRes.status}`);
        continue;
      }

      const callJson: any = await callRes.json();
      const eventId = callJson?.event_id;
      if (!eventId) {
        errors.push(`${spaceBase}: missing event_id`);
        continue;
      }

      const sseRes = await fetch(
        `${spaceBase}/gradio_api/call/infer/${eventId}`,
        {
          signal: AbortSignal.timeout(30000),
        }
      );
      if (!sseRes.ok) {
        errors.push(`${spaceBase} stream: HTTP ${sseRes.status}`);
        continue;
      }

      const sseText = await sseRes.text();
      if (/event:\s*error/i.test(sseText)) {
        errors.push(`${spaceBase}: ZeroGPU IP quota busy`);
        continue;
      }
      // Tìm dòng data: [...] của event: complete (hỗ trợ cả EOF không có xuống dòng cuối)
      const completeMatch = sseText.match(
        /event:\s*complete\s+data:\s*(\[[\s\S]+?\])(?:\r?\n|$)/
      );
      if (!completeMatch) {
        errors.push(`${spaceBase}: incomplete stream`);
        continue;
      }

      const parsedData = JSON.parse(completeMatch[1]);
      const fileEntry = parsedData?.[0];
      const imgUrl: string =
        fileEntry?.url ||
        (fileEntry?.path
          ? `${spaceBase}/gradio_api/file=${fileEntry.path}`
          : "");

      if (!imgUrl) {
        errors.push(`${spaceBase}: empty image url`);
        continue;
      }

      const imgRes = await fetch(imgUrl, {
        signal: AbortSignal.timeout(15000),
      });
      if (!imgRes.ok) {
        errors.push(`${spaceBase} download: HTTP ${imgRes.status}`);
        continue;
      }

      const arr = await imgRes.arrayBuffer();
      if (arr.byteLength > 4000) {
        const mime =
          (imgRes.headers.get("content-type") || "").split(";")[0] ||
          "image/webp";
        return {
          buffer: Buffer.from(arr),
          mimeType: mime,
          spaceUsed: "FLUX.1-schnell Realistic Studio",
        };
      }
    } catch (err: any) {
      errors.push(`${spaceBase}: ${err?.message || "timeout"}`);
    }
  }

  throw new Error(errors.join(" | ") || "FLUX.1 GPU Spaces busy");
}

function selectSmartStudioAssetFallback(params: {
  rawText: string;
  genre: string;
  excludeImageUrl?: string;
}): string {
  const hay = `${params.rawText} ${params.genre}`.toLowerCase();
  const isPuzzle = /puzzle|giải đố|khối gỗ|pha lê|match|xếp gạch|kéo chốt/i.test(
    hay
  );

  const orderedCandidates: string[] = [];
  if (/cafe|quán cà phê|nữ|cô gái/i.test(hay)) {
    orderedCandidates.push(
      "/generated/demo-ugc-cafe.webp",
      "/generated/demo-ugc-room.webp"
    );
  } else if (
    /người thật|chụp thật|cầm điện thoại|cầm máy|pov|handcam|ugc|phòng gaming/i.test(
      hay
    )
  ) {
    orderedCandidates.push(
      "/generated/demo-ugc-room.webp",
      "/generated/demo-ugc-cafe.webp"
    );
  }

  if (/rương|nổ quà|ssr|gacha|kho báu|giftcode|phúc lợi/i.test(hay)) {
    orderedCandidates.push("/generated/demo-gacha-chest.webp");
  }
  if (/lv\.?1|lv\.?99|tiến hóa|lột xác|tân thủ/i.test(hay)) {
    orderedCandidates.push("/generated/rpg-lv1-lv99.jpg");
  }
  if (isPuzzle) {
    orderedCandidates.push(
      "/generated/puzzle-lava-rescue.jpg",
      "/generated/puzzle-block-fail.jpg"
    );
  }
  orderedCandidates.push(
    "/generated/demo-fire-dragon.webp",
    "/generated/rpg-boss-playable.jpg",
    "/generated/demo-ugc-room.webp",
    "/generated/demo-gacha-chest.webp",
    "/generated/demo-ugc-cafe.webp",
    "/generated/rpg-lv1-lv99.jpg"
  );

  const unique = Array.from(new Set(orderedCandidates));
  const filtered = params.excludeImageUrl
    ? unique.filter((u) => u !== params.excludeImageUrl)
    : unique;
  return filtered[0] || unique[0] || "/generated/demo-fire-dragon.webp";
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
  excludeImageUrl?: string;
}): Promise<GeneratedCreativeImage> {
  const aspectRatio: AspectRatioKey =
    params.aspectRatio && ASPECT_DIMENSIONS[params.aspectRatio]
      ? params.aspectRatio
      : "9:16";

  const imageType = inferImageType(
    params.agentCode,
    params.taskTitle,
    params.channel
  );

  const imagePrompt = await buildSmartVisualPrompt({
    gameName: params.gameName,
    genre: params.genre,
    taskTitle: params.taskTitle,
    artStyle: params.artStyle,
    customPrompt: params.customPrompt,
  });

  const stamp = `${Date.now()}-${Math.floor(Math.random() * 9000 + 1000)}`;

  // 1. Google Gemini Image (Tương thích cả Nano Banana lẫn Gemini 2.0 Flash Image / Imagen 3 trên mọi Key AI Studio!)
  const settings = await loadAISettings();
  if (settings.geminiApiKey) {
    const ai = new GoogleGenAI({ apiKey: settings.geminiApiKey });
    const imgModel = settings.geminiImageModel || "gemini-nano-banana-2.1";

    // 1A. Thử Interactions API (Nano Banana)
    try {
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
    } catch {
      // Thử tiếp chuẩn generateContent Image của Google AI Studio Free Tier
    }

    // 1B. Thử chuẩn Gemini Flash Image Generation miễn phí trên Google AI Studio
    for (const flashImgModel of [
      "gemini-2.0-flash-exp-image-generation",
      "gemini-2.5-flash-image-preview",
    ]) {
      try {
        const resp: any = await ai.models.generateContent({
          model: flashImgModel,
          contents: `Generate a high-resolution mobile game marketing image (${aspectRatio} aspect ratio): ${imagePrompt}`,
          config: {
            responseModalities: ["TEXT", "IMAGE"],
          } as any,
        });
        const parts = resp?.candidates?.[0]?.content?.parts || [];
        for (const p of parts) {
          if (p?.inlineData?.data) {
            const mime = p.inlineData.mimeType || "image/png";
            const ext = mime.includes("png") ? "png" : "jpg";
            const filename = `gemini-img-${stamp}.${ext}`;
            const savedUrl = await persistGeneratedImage({
              buffer: Buffer.from(p.inlineData.data, "base64"),
              mimeType: mime,
              filename,
            });
            return {
              imageUrl: savedUrl,
              imageType,
              imagePrompt,
              aspectRatio,
              source: `Gemini AI Studio (${flashImgModel})`,
            };
          }
        }
      } catch {
        // Thử tiếp FLUX.1-schnell
      }
    }
  }

  // 2. Cụm GPU FLUX.1-schnell chính hãng (Ảnh chụp thực tế & 3D sắc nét, 0 lỗi HTTP 402!)
  try {
    const fluxRes = await generateViaFluxSchnellSpaces({
      prompt: imagePrompt,
      aspectRatio,
    });
    const ext = fluxRes.mimeType.includes("png")
      ? "png"
      : fluxRes.mimeType.includes("jpeg")
      ? "jpg"
      : "webp";
    const filename = `flux-real-${aspectRatio.replace(":", "x")}-${stamp}.${ext}`;
    const savedUrl = await persistGeneratedImage({
      buffer: fluxRes.buffer,
      mimeType: fluxRes.mimeType,
      filename,
    });
    return {
      imageUrl: savedUrl,
      imageType,
      imagePrompt,
      aspectRatio,
      source: fluxRes.spaceUsed,
    };
  } catch (fluxErr: any) {
    console.warn("FLUX.1 Spaces fallback:", fluxErr?.message || fluxErr);
  }

  // 3. Dự phòng Pollinations
  try {
    const dims = FLUX_DIMS[aspectRatio];
    const seed = Math.floor(Math.random() * 9999999);
    const pollUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(
      imagePrompt
    )}?width=${dims.w}&height=${dims.h}&seed=${seed}&model=flux&nologo=true`;
    const res = await fetch(pollUrl, { signal: AbortSignal.timeout(12000) });
    const ct = res.headers.get("content-type") || "";
    if (res.ok && ct.startsWith("image/")) {
      const arr = await res.arrayBuffer();
      if (arr.byteLength > 5000) {
        const filename = `flux-backup-${stamp}.jpg`;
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
          source: "Flux Backup Generator",
        };
      }
    }
  } catch {
    // Chuyển sang Kho Ảnh Thật Studio HD khi GPU miễn phí hết lượt IP tạm thời
  }

  // 4. Dự phòng Studio HD Master Pack (Không bao giờ lỗi 500 kể cả khi hết quota IP miễn phí!)
  // shortcut: dùng bộ 8 ảnh thật Studio HD khớp chủ đề khi chưa gắn GEMINI_API_KEY & hết quota ZeroGPU theo IP; nâng cấp bằng cách nhập GEMINI_API_KEY hoặc HF_TOKEN
  const fallbackAssetUrl = selectSmartStudioAssetFallback({
    rawText: `${params.customPrompt || ""} ${params.taskTitle} ${
      params.artStyle || ""
    }`,
    genre: params.genre,
    excludeImageUrl: params.excludeImageUrl,
  });

  return {
    imageUrl: fallbackAssetUrl,
    imageType,
    imagePrompt,
    aspectRatio,
    source: "Studio HD Master (Thêm Gemini Key để vẽ không giới hạn)",
  };
}
