import fs from "node:fs/promises";
import path from "node:path";
import { GoogleGenAI } from "@google/genai";
import { prisma } from "@/lib/prisma";

export interface AISettings {
  provider: "auto" | "gemini" | "openai_compat";
  geminiApiKey: string;
  geminiTextModel: string; // gemini-4-hydrogen | gemini-4-neon | gemini-3.5-flash-lite
  geminiImageModel: string; // gemini-nano-banana-2.1 | gemini-3.1-flash-lite-image | gemini-nano-banana-3
  openaiBaseUrl: string; // VD: https://api.groq.com/openai/v1 hoặc http://127.0.0.1:11434/v1
  openaiApiKey: string;
  openaiTextModel: string;
}

const CONFIG_PATH = path.join(process.cwd(), "prisma", "ai-settings.json");
const DB_SETTING_KEY = "ai_settings";

const DEFAULT_SETTINGS: AISettings = {
  provider: "auto",
  geminiApiKey: "",
  geminiTextModel: "gemini-2.5-flash",
  geminiImageModel: "gemini-nano-banana-2.1",
  openaiBaseUrl: "https://api.groq.com/openai/v1",
  openaiApiKey: "",
  openaiTextModel: "llama-3.3-70b-versatile",
};

export async function loadAISettings(): Promise<AISettings> {
  let saved: Partial<AISettings> = {};

  // 1. Ưu tiên đọc từ Database (hoạt động bền vững trên Vercel + Supabase/Neon lẫn SQLite Local)
  try {
    const row = await prisma.appSetting.findUnique({
      where: { key: DB_SETTING_KEY },
    });
    if (row?.value) {
      saved = JSON.parse(row.value);
    }
  } catch {
    // Fallback sang file JSON cục bộ nếu bảng chưa migrate xong ở local
  }

  // 2. Fallback file cục bộ nếu DB chưa có bản ghi
  if (Object.keys(saved).length === 0) {
    try {
      const raw = await fs.readFile(CONFIG_PATH, "utf8");
      saved = JSON.parse(raw);
    } catch {
      saved = {};
    }
  }

  return {
    ...DEFAULT_SETTINGS,
    ...saved,
    geminiApiKey:
      saved.geminiApiKey?.trim() ||
      process.env.GEMINI_API_KEY?.trim() ||
      process.env.GOOGLE_API_KEY?.trim() ||
      "",
    openaiApiKey:
      saved.openaiApiKey?.trim() ||
      process.env.OPENAI_API_KEY?.trim() ||
      process.env.GROQ_API_KEY?.trim() ||
      "",
  };
}

export async function saveAISettings(
  partial: Partial<AISettings>
): Promise<AISettings> {
  const current = await loadAISettings();
  const next: AISettings = {
    ...current,
    ...partial,
  };

  const payload = JSON.stringify(next, null, 2);

  // Lưu vào Database (an toàn 100% trên Vercel Serverless)
  await prisma.appSetting.upsert({
    where: { key: DB_SETTING_KEY },
    create: { key: DB_SETTING_KEY, value: payload },
    update: { value: payload },
  });

  // Nếu chạy ở máy cá nhân không phải Vercel, đồng bộ thêm bản local
  if (!process.env.VERCEL) {
    try {
      await fs.mkdir(path.dirname(CONFIG_PATH), { recursive: true });
      await fs.writeFile(CONFIG_PATH, payload, "utf8");
    } catch {
      // Bỏ qua nếu môi trường chỉ đọc
    }
  }

  return next;
}

export interface LiveLLMResult {
  text: string;
  providerUsed: string;
}

/**
 * Gọi LLM thật để sinh văn bản chuyên môn thực chiến:
 * 1) Google Gemini 4 (Interactions API qua @google/genai >= 3.8) nếu có Gemini API Key
 * 2) OpenAI-compatible API (Groq / OpenAI / OpenRouter / DeepSeek / Ollama Local) nếu người dùng cấu hình
 * 3) Free Cloud LLM (Pollinations) không cần API Key
 */
export async function callRealLLM(params: {
  systemPrompt: string;
  userPrompt: string;
  jsonSchema?: Record<string, unknown>;
}): Promise<LiveLLMResult> {
  const settings = await loadAISettings();
  const errors: string[] = [];

  // 1. Google Gemini API (Tương thích 100% mọi Key miễn phí từ Google AI Studio!)
  if (
    settings.geminiApiKey &&
    (settings.provider === "auto" || settings.provider === "gemini")
  ) {
    const ai = new GoogleGenAI({ apiKey: settings.geminiApiKey });
    const preferredModel = settings.geminiTextModel || "gemini-2.5-flash";

    // 1A. Ưu tiên gọi generateContent chuẩn với gemini-2.5-flash (chạy mượt 100% với Free Tier Key AIzaSy...)
    const candidateModels = Array.from(
      new Set([preferredModel, "gemini-2.5-flash", "gemini-2.0-flash"])
    );
    for (const mdl of candidateModels) {
      try {
        if (mdl.startsWith("gemini-4") || mdl.startsWith("gemini-3.5")) {
          const reqPayload: Record<string, unknown> = {
            model: mdl,
            system_instruction: params.systemPrompt,
            input: params.userPrompt,
            store: false,
          };
          if (params.jsonSchema) {
            reqPayload.response_format = {
              type: "text",
              mime_type: "application/json",
              schema: params.jsonSchema,
            };
          }
          const interaction: any = await ai.interactions.create(
            reqPayload as any
          );
          const outText = String(interaction?.output_text || "").trim();
          if (outText) {
            return { text: outText, providerUsed: `Gemini (${mdl})` };
          }
        } else {
          const resp = await ai.models.generateContent({
            model: mdl,
            contents: params.userPrompt,
            config: {
              systemInstruction: params.systemPrompt,
              ...(params.jsonSchema
                ? { responseMimeType: "application/json" }
                : {}),
            },
          });
          const outText = String(resp.text || "").trim();
          if (outText) {
            return { text: outText, providerUsed: `Gemini (${mdl})` };
          }
        }
      } catch (err: any) {
        errors.push(`Gemini(${mdl}): ${err?.message || String(err)}`);
      }
    }
  }

  // 2. OpenAI-Compatible Endpoint (Groq / OpenAI / OpenRouter / Ollama)
  const hasOpenAICompat =
    Boolean(settings.openaiBaseUrl?.trim()) &&
    (Boolean(settings.openaiApiKey?.trim()) ||
      settings.openaiBaseUrl.includes("127.0.0.1") ||
      settings.openaiBaseUrl.includes("localhost"));

  if (
    hasOpenAICompat &&
    (settings.provider === "auto" || settings.provider === "openai_compat")
  ) {
    try {
      const base = settings.openaiBaseUrl.replace(/\/+$/, "");
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (settings.openaiApiKey) {
        headers.Authorization = `Bearer ${settings.openaiApiKey}`;
      }
      const res = await fetch(`${base}/chat/completions`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          model: settings.openaiTextModel,
          messages: [
            { role: "system", content: params.systemPrompt },
            { role: "user", content: params.userPrompt },
          ],
          temperature: 0.75,
        }),
        signal: AbortSignal.timeout(25000),
      });
      if (res.ok) {
        const data = await res.json();
        const content = String(
          data?.choices?.[0]?.message?.content || ""
        ).trim();
        if (content) {
          return {
            text: content,
            providerUsed: `OpenAI-Compat (${settings.openaiTextModel})`,
          };
        }
      } else {
        errors.push(`OpenAI-Compat HTTP ${res.status}`);
      }
    } catch (err: any) {
      errors.push(`OpenAI-Compat: ${err?.message || String(err)}`);
    }
  }

  // 3. Free Cloud Anonymous LLM (POST https://text.pollinations.ai/openai — không chỉ định alias cũ bị lỗi)
  try {
    const res = await fetch("https://text.pollinations.ai/openai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        messages: [
          { role: "system", content: params.systemPrompt },
          { role: "user", content: params.userPrompt },
        ],
        seed: Math.floor(Math.random() * 100000),
      }),
      signal: AbortSignal.timeout(10000),
    });

    if (res.ok) {
      const data: any = await res.json().catch(() => null);
      const content = String(
        data?.choices?.[0]?.message?.content || ""
      ).trim();
      if (content) {
        return {
          text: content,
          providerUsed: "Live Cloud AI (Free Tier)",
        };
      }
    } else {
      const errBody = await res.text();
      errors.push(`FreeCloud HTTP ${res.status}: ${errBody.slice(0, 120)}`);
    }
  } catch (err: any) {
    errors.push(`FreeCloud: ${err?.message || String(err)}`);
  }

  throw new Error(errors.join(" | ") || "Không thể kết nối tới LLM.");
}
