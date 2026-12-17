import { NextResponse } from "next/server";
import {
  callRealLLM,
  loadAISettings,
  saveAISettings,
} from "@/lib/ai-config";

function maskKey(k: string): string {
  if (!k) return "";
  if (k.length <= 8) return "••••••••";
  return `${k.slice(0, 4)}••••••••${k.slice(-4)}`;
}

export async function GET() {
  try {
    const s = await loadAISettings();
    return NextResponse.json({
      provider: s.provider,
      hasGeminiKey: Boolean(s.geminiApiKey),
      geminiKeyMasked: maskKey(s.geminiApiKey),
      geminiTextModel: s.geminiTextModel,
      geminiImageModel: s.geminiImageModel,
      openaiBaseUrl: s.openaiBaseUrl,
      hasOpenaiKey: Boolean(s.openaiApiKey),
      openaiKeyMasked: maskKey(s.openaiApiKey),
      openaiTextModel: s.openaiTextModel,
    });
  } catch {
    return NextResponse.json(
      { error: "Không thể đọc cấu hình AI." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();

    if (body.action === "test") {
      const current = await loadAISettings();
      try {
        const res = await callRealLLM({
          systemPrompt:
            "Bạn là Giám đốc Marketing Game. Trả lời đúng 1 câu tiếng Việt ngắn gọn xác nhận kết nối thành công.",
          userPrompt:
            "Hãy viết 1 câu Hook 3 giây mẫu cho game nhập vai kiếm hiệp để kiểm tra kết nối AI thật.",
        });
        return NextResponse.json({
          ok: true,
          sampleOutput: res.text,
          providerUsed: res.providerUsed,
        });
      } catch (testErr: any) {
        const msg = String(testErr?.message || "");
        // Nếu người dùng chưa nhập Key riêng và Free Cloud đang trong 45s cooldown, báo trạng thái rõ ràng không lỗi 500
        if (!current.geminiApiKey && !current.openaiApiKey && msg.includes("402")) {
          return NextResponse.json({
            ok: true,
            providerUsed: "Cloud Free Tier (Đang chờ nhịp 45s / Smart Fallback Sẵn Sàng)",
            sampleOutput:
              "Hệ thống tạo ảnh Flux AI & bộ tổng hợp kịch bản Game UA đang sẵn sàng! (Mẹo: Dán Gemini Key hoặc Groq Key miễn phí ở trên để gọi LLM không giới hạn 45 giây).",
          });
        }
        throw testErr;
      }
    }

    const patch: Record<string, string> = {};
    if (typeof body.provider === "string") patch.provider = body.provider;
    if (typeof body.geminiTextModel === "string")
      patch.geminiTextModel = body.geminiTextModel;
    if (typeof body.geminiImageModel === "string")
      patch.geminiImageModel = body.geminiImageModel;
    if (typeof body.openaiBaseUrl === "string")
      patch.openaiBaseUrl = body.openaiBaseUrl.trim();
    if (typeof body.openaiTextModel === "string")
      patch.openaiTextModel = body.openaiTextModel.trim();

    if (typeof body.geminiApiKey === "string" && !body.geminiApiKey.includes("••••")) {
      patch.geminiApiKey = body.geminiApiKey.trim();
    }
    if (typeof body.openaiApiKey === "string" && !body.openaiApiKey.includes("••••")) {
      patch.openaiApiKey = body.openaiApiKey.trim();
    }

    const updated = await saveAISettings(patch);
    return NextResponse.json({
      ok: true,
      hasGeminiKey: Boolean(updated.geminiApiKey),
      geminiKeyMasked: maskKey(updated.geminiApiKey),
      hasOpenaiKey: Boolean(updated.openaiApiKey),
      openaiKeyMasked: maskKey(updated.openaiApiKey),
      provider: updated.provider,
      geminiTextModel: updated.geminiTextModel,
      geminiImageModel: updated.geminiImageModel,
      openaiBaseUrl: updated.openaiBaseUrl,
      openaiTextModel: updated.openaiTextModel,
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        error:
          error?.message || "Kết nối thử nghiệm thất bại. Hãy kiểm tra lại API Key.",
      },
      { status: 500 }
    );
  }
}
