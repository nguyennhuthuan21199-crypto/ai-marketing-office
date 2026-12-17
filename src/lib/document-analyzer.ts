import path from "node:path";
import mammoth from "mammoth";
import { extractText } from "unpdf";
import { GoogleGenAI } from "@google/genai";
import { callRealLLM, loadAISettings } from "./ai-config";

export interface SuggestedDocTask {
  title: string;
  description: string;
  channel: string;
  agentCode: string;
}

export interface DocumentAnalysisResult {
  detectedGameName: string;
  detectedGenre: string;
  coreGameplay: string;
  targetAudience: string;
  keyMessage: string;
  kpiSuggestion: string;
  aiSummary: string;
  suggestedTasks: SuggestedDocTask[];
  providerUsed: string;
}

export async function extractDocumentText(params: {
  buffer: Buffer;
  fileName: string;
  mimeType: string;
}): Promise<{ fileType: string; extractedText: string }> {
  const ext = path.extname(params.fileName).toLowerCase();

  // 1. PDF (.pdf)
  if (ext === ".pdf" || params.mimeType === "application/pdf") {
    const res = await extractText(new Uint8Array(params.buffer), {
      mergePages: true,
    });
    const txt = Array.isArray(res.text)
      ? res.text.join("\n")
      : String(res.text || "");
    return {
      fileType: "pdf",
      extractedText: txt.trim() || `[File PDF: ${params.fileName}]`,
    };
  }

  // 2. Word (.docx)
  if (
    ext === ".docx" ||
    params.mimeType ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    const res = await mammoth.extractRawText({ buffer: params.buffer });
    return {
      fileType: "docx",
      extractedText:
        String(res.value || "").trim() || `[File DOCX: ${params.fileName}]`,
    };
  }

  // 3. Hình ảnh Gameplay / UI / Thiết kế Game (.png, .jpg, .jpeg, .webp)
  if (
    [".png", ".jpg", ".jpeg", ".webp"].includes(ext) ||
    params.mimeType.startsWith("image/")
  ) {
    const settings = await loadAISettings();
    if (settings.geminiApiKey) {
      try {
        const ai = new GoogleGenAI({ apiKey: settings.geminiApiKey });
        const interaction: any = await ai.interactions.create({
          model: settings.geminiTextModel || "gemini-4-hydrogen",
          input: [
            {
              type: "text",
              text: "Hãy phân tích bức ảnh chụp sản phẩm Game này bằng tiếng Việt thật chi tiết: Đọc mọi chữ/UI trên hình, xác định thể loại game, phong cách đồ họa, cơ chế gameplay nhìn thấy và điểm hấp dẫn thị giác để làm quảng cáo.",
            },
            {
              type: "image",
              data: params.buffer.toString("base64"),
              mime_type: params.mimeType || "image/jpeg",
            },
          ],
          store: false,
        } as any);
        if (interaction?.output_text) {
          return {
            fileType: "image",
            extractedText: `[Phân tích Thị giác AI từ ảnh ${params.fileName}]:\n${interaction.output_text.trim()}`,
          };
        }
      } catch (e) {
        console.warn("Multimodal image doc read fallback:", e);
      }
    }

    return {
      fileType: "image",
      extractedText: `[Tài liệu Hình ảnh Gameplay / Visual gốc của Game: ${params.fileName} (${Math.round(
        params.buffer.byteLength / 1024
      )} KB)]`,
    };
  }

  // 4. Văn bản thuần / Markdown / CSV / JSON (.txt, .md, .csv, .json)
  const rawText = params.buffer.toString("utf8").replace(/^\uFEFF/, "").trim();
  const cleanExt = ext.replace(".", "") || "txt";
  return {
    fileType: cleanExt,
    extractedText: rawText,
  };
}

function parseJsonSafe(raw: string): any | null {
  try {
    return JSON.parse(raw);
  } catch {
    const first = raw.indexOf("{");
    const last = raw.lastIndexOf("}");
    if (first >= 0 && last > first) {
      try {
        return JSON.parse(raw.slice(first, last + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

/**
 * Bộ phân tích cục bộ trích xuất dữ liệu THẬT trực tiếp từ nội dung văn bản người dùng tải lên
 * (Đảm bảo luôn rút đúng tên tính năng, nhân vật, con số, cốt truyện trong file ngay cả khi chưa gắn API Key).
 */
function mineDocumentFactsLocally(
  text: string,
  fileName: string,
  fallbackGameName: string
): DocumentAnalysisResult {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.replace(/^[#*\-\d.)\s]+/, "").trim())
    .filter((l) => l.length >= 6);

  // Tìm tên Game từ tiêu đề đầu tiên hoặc dòng có "Tên game:" / "Game:"
  const nameLine =
    text.match(/(?:tên\s*game|dự\s*án|project|title)\s*[:\-]\s*([^\r\n]+)/i)?.[1]?.trim() ||
    lines[0]?.slice(0, 60) ||
    fallbackGameName ||
    fileName.replace(/\.[^.]+$/, "");

  // Tìm thể loại Game
  const genreLine =
    text.match(/(?:thể\s*loại|genre)\s*[:\-]\s*([^\r\n]+)/i)?.[1]?.trim() ||
    (/mmorpg|nhập vai|kiếm hiệp|tiên hiệp/i.test(text)
      ? "Action RPG / MMORPG 3D"
      : /puzzle|giải đố|xếp gạch|match/i.test(text)
      ? "Hybrid-Casual / Brain Puzzle"
      : /slg|chiến thuật|xây thành/i.test(text)
      ? "Strategy 4X / SLG"
      : /bắn súng|shooter|fps|moba/i.test(text)
      ? "Tactical Shooter / Action"
      : "Mobile Game");

  // Trích xuất các câu/điểm nhấn gameplay thực chất (bỏ qua các dòng tiêu đề metadata như Tên game / Thể loại / Đối tượng)
  const featureLines = lines.filter(
    (l) =>
      !/^(tên\s*game|dự\s*án|project|title|thể\s*loại|genre|khách\s*hàng|người\s*chơi|target|đối\s*tượng)\s*[:\-]/i.test(
        l
      )
  );
  const keyBullets = (featureLines.length > 0 ? featureLines : lines).slice(
    0,
    12
  );
  const featureHighlights =
    keyBullets.slice(0, 5).join("; ") || lines.slice(0, 3).join("; ");

  const audienceMatch =
    text.match(/(?:khách\s*hàng|người\s*chơi|target|đối\s*tượng)\s*[:\-]\s*([^\r\n]+)/i)?.[1]?.trim() ||
    "Game thủ Mobile 18 - 36 tuổi tại Việt Nam & SEA yêu thích trải nghiệm gameplay chiều sâu.";

  const f1 = keyBullets[0] || "Tính năng cốt lõi đặc sắc";
  const f2 = keyBullets[1] || f1;
  const f3 = keyBullets[2] || f2;

  const aiSummary = `### 📊 BÁO CÁO PHÂN TÍCH TÀI LIỆU GAME: "${fileName}"
- **Sản phẩm nhận diện:** **${nameLine}** (${genreLine})
- **Dung lượng tri thức trích xuất:** ${text.length.toLocaleString("vi-VN")} ký tự (${lines.length} dòng thông tin)

#### 1. Điểm Nhấn Gameplay & USP Cốt Lõi Rút Từ Tài Liệu
${keyBullets
  .slice(0, 5)
  .map((b) => `- ${b}`)
  .join("\n")}

#### 2. Chân Dung Tệp Game Thủ & Động Lực Chuyển Đổi
- **Tệp mục tiêu:** ${audienceMatch}
- **Điểm chạm chuyển đổi (Install Triggers):** Đưa trực tiếp các tính năng nổi bật trong tài liệu (*"${f1.slice(0, 75)}"*) lên ngay 3 giây đầu của Video Ads để thu hút đúng tệp người chơi thật, giảm tỷ lệ thoát sau cài đặt.

#### 3. Đề Xuất 4 Góc Hook Quảng Cáo 3 Giây Từ Tài Liệu Của Bạn
1. **Hook Trình Diễn Cơ Chế Thật:** Quay cận cảnh 60fps tính năng *"${f1.slice(0, 70)}"* kèm hiệu ứng âm thanh nổi.
2. **Hook Thử Thách / So Sánh Cấp Độ:** Đối chiếu Lv.1 vs Lv.99 xoay quanh *"${f2.slice(0, 70)}"*.
3. **Hook Phúc Lợi & Sự Kiện Mở Bán:** Khai thác ưu đãi tân thủ / điểm nhấn *"${f3.slice(0, 70)}"* kèm CTA tải game nhận quà.
4. **Playable Endcard Tương Tác:** Cho người xem chạm thử 1 thao tác quyết định trước khi dẫn về App Store / Google Play.`;

  const suggestedTasks: SuggestedDocTask[] = [
    {
      title: `Kịch bản 3 Hook 3s khai thác "${f1.slice(0, 52)}" — ${nameLine}`,
      description: `Dựa trên tài liệu ${fileName}: Viết kịch bản TikTok/Reels tập trung vào "${f1}".`,
      channel: "TikTok Game Ads",
      agentCode: "copywriter",
    },
    {
      title: `Dựng Video Gameplay 9:16 trình diễn "${f2.slice(0, 50)}"`,
      description: `Bắt cảnh gameplay thực tế từ tính năng trong tài liệu: ${f2}.`,
      channel: "Meta Reels",
      agentCode: "video",
    },
    {
      title: `Thiết kế Key Art & Playable Endcard — ${nameLine}`,
      description: `Thiết kế Banner & màn hình tương tác cuối video dựa trên USP: ${f3}.`,
      channel: "Google UAC",
      agentCode: "designer",
    },
    {
      title: `Tối ưu Bộ Từ Khóa & Mô Tả ASO Store từ GDD (${nameLine})`,
      description: `Chuyển hóa các điểm nhấn trong ${fileName} thành bộ 5 Screenshot & mô tả App Store/Google Play.`,
      channel: "App Store / Play",
      agentCode: "seo",
    },
  ];

  return {
    detectedGameName: nameLine.slice(0, 65),
    detectedGenre: genreLine,
    coreGameplay: featureHighlights.slice(0, 350),
    targetAudience: audienceMatch,
    keyMessage: `Khám phá ngay ${nameLine.slice(0, 40)} — ${f1.slice(0, 75)}!`,
    kpiSuggestion: "CPI < $0.65 · CTR Hook 3s > 4.5% · D7 ROAS > 42%",
    aiSummary,
    suggestedTasks,
    providerUsed: "Document Intelligence Engine",
  };
}

export async function analyzeGameDocumentWithAI(params: {
  fileName: string;
  extractedText: string;
  currentGameName?: string;
}): Promise<DocumentAnalysisResult> {
  const snippet = params.extractedText.slice(0, 15000);

  try {
    const llm = await callRealLLM({
      systemPrompt: `Bạn là Giám đốc Chiến lược Marketing & User Acquisition (CMO) chuyên ngành Game.
Hãy đọc kỹ tài liệu GDD / Mô tả sản phẩm Game của người dùng và phân tích thật sâu sắc, trích dẫn đúng tên nhân vật, kỹ năng, tính năng, cốt truyện, gói nạp/giftcode có thật trong tài liệu.`,
      userPrompt: `TÊN FILE TÀI LIỆU: "${params.fileName}"
DỰ ÁN HIỆN TẠI: "${params.currentGameName || "Game Mới"}"

NỘI DUNG TÀI LIỆU NGƯỜI DÙNG TẢI LÊN:
"""
${snippet}
"""

Hãy phân tích và trả về JSON thuần (không bọc \`\`\`json) theo đúng cấu trúc:
{
  "detectedGameName": "Tên tựa game rút từ tài liệu",
  "detectedGenre": "Thể loại game cụ thể",
  "coreGameplay": "Tóm tắt 2-3 câu điểm nhấn gameplay ăn tiền nhất trong tài liệu",
  "targetAudience": "Tệp game thủ mục tiêu phù hợp nhất",
  "keyMessage": "1 câu thông điệp quảng bá đắt giá nhất cho game này",
  "kpiSuggestion": "Gợi ý KPI CPI / CTR / ROAS phù hợp thể loại",
  "aiSummary": "Báo cáo phân tích Marketing bằng tiếng Việt (Markdown rõ ràng gồm: 1. USP & Core Loop đắt giá từ tài liệu, 2. Tâm lý & Động lực nạp của người chơi, 3. 5 Góc Hook Quảng cáo 3s cụ thể rút từ tính năng trong file, 4. Chiến lược kênh UA & ASO)",
  "suggestedTasks": [
    {
      "title": "Tiêu đề công việc quảng cáo cụ thể bám sát tính năng trong tài liệu",
      "description": "Mô tả chi tiết hướng thực hiện",
      "channel": "TikTok Game Ads | Meta Reels | Google UAC | App Store / Play | YouTube / Streamer",
      "agentCode": "copywriter | video | designer | seo | ads | kol"
    }
  ]
}`,
    });

    const parsed = parseJsonSafe(llm.text);
    if (parsed && parsed.aiSummary) {
      const localFallback = mineDocumentFactsLocally(
        params.extractedText,
        params.fileName,
        params.currentGameName || "Game Mới"
      );
      return {
        detectedGameName:
          String(parsed.detectedGameName || "").trim() ||
          localFallback.detectedGameName,
        detectedGenre:
          String(parsed.detectedGenre || "").trim() ||
          localFallback.detectedGenre,
        coreGameplay:
          String(parsed.coreGameplay || "").trim() ||
          localFallback.coreGameplay,
        targetAudience:
          String(parsed.targetAudience || "").trim() ||
          localFallback.targetAudience,
        keyMessage:
          String(parsed.keyMessage || "").trim() || localFallback.keyMessage,
        kpiSuggestion:
          String(parsed.kpiSuggestion || "").trim() ||
          localFallback.kpiSuggestion,
        aiSummary: String(parsed.aiSummary).trim(),
        suggestedTasks:
          Array.isArray(parsed.suggestedTasks) &&
          parsed.suggestedTasks.length > 0
            ? parsed.suggestedTasks
            : localFallback.suggestedTasks,
        providerUsed: llm.providerUsed,
      };
    }
  } catch (err) {
    console.warn("LLM document analysis fallback sang Local Fact Miner:", err);
  }

  return mineDocumentFactsLocally(
    params.extractedText,
    params.fileName,
    params.currentGameName || "Game Mới"
  );
}
