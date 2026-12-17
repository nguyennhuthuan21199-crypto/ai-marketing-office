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

  if (ext === ".doc") {
    throw new Error(
      "Định dạng Word cũ (.doc 97-2003) không hỗ trợ đọc tự động. Vui lòng lưu sang .DOCX hoặc .PDF rồi tải lại."
    );
  }

  // 1. PDF (.pdf)
  if (ext === ".pdf" || params.mimeType === "application/pdf") {
    let txt = "";
    try {
      const res = await extractText(new Uint8Array(params.buffer), {
        mergePages: true,
      });
      txt = (
        Array.isArray(res.text) ? res.text.join("\n") : String(res.text || "")
      ).trim();
    } catch (e) {
      console.warn("unpdf text extract warning:", e);
    }

    // Nếu PDF là bản scan / slide xuất dạng ảnh (< 30 ký tự chữ) và đã có Gemini API Key -> dùng Gemini Multimodal OCR đọc thẳng PDF!
    if (txt.length < 30 && params.buffer.byteLength <= 15 * 1024 * 1024) {
      const settings = await loadAISettings();
      if (settings.geminiApiKey) {
        try {
          const ai = new GoogleGenAI({ apiKey: settings.geminiApiKey });
          const interaction: any = await ai.interactions.create({
            model: settings.geminiTextModel || "gemini-4-hydrogen",
            input: [
              {
                type: "text",
                text: "Hãy đọc toàn bộ chữ, slide và hình ảnh trong tài liệu PDF sản phẩm Game này bằng tiếng Việt: liệt kê đầy đủ tên game, thể loại, cốt truyện, hệ thống nhân vật/kỹ năng, cơ chế gameplay, monetization/gói nạp và tệp người chơi.",
              },
              {
                type: "document",
                data: params.buffer.toString("base64"),
                mime_type: "application/pdf",
              },
            ],
            store: false,
          } as any);
          if (interaction?.output_text) {
            txt = interaction.output_text.trim();
          }
        } catch (ocrErr) {
          console.warn("Gemini PDF OCR fallback:", ocrErr);
        }
      }
    }

    return {
      fileType: "pdf",
      extractedText:
        txt ||
        `[Tài liệu PDF dạng ảnh/scan: ${params.fileName} — File PDF này không có lớp văn bản chọn được. Bạn có thể gắn GEMINI_API_KEY trong Cài đặt AI để bật OCR đọc slide ảnh, hoặc tải bản Word (.DOCX) / dán tóm tắt vào ô Ghi chú.]`,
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
 * Quét sâu toàn bộ tài liệu GDD để rút trích từng nhóm thông tin thật (Gameplay, Nhân vật/Boss, Kinh tế/Phúc lợi, Đồ họa/Thế giới)
 * đảm bảo báo cáo phân tích luôn bám sát nội dung thật của file ngay cả khi chưa nhập GEMINI_API_KEY.
 */
function mineDocumentFactsLocally(
  text: string,
  fileName: string,
  fallbackGameName: string
): DocumentAnalysisResult {
  const rawLines = text
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, " ").replace(/^[#*\-\u2022\d.)\s]+/, "").trim())
    .filter((l) => l.length >= 10 && l.length <= 320);

  // Loại bỏ dòng trùng lặp
  const lines = Array.from(new Set(rawLines));

  const cleanFileTitle = fileName
    .replace(/\.[^.]+$/, "")
    .replace(/[_\-]+/g, " ")
    .trim();

  const isValidField = (val?: string) => {
    if (!val) return false;
    const s = val.trim();
    return (
      s.length >= 4 &&
      s.length <= 75 &&
      !s.endsWith(":") &&
      !/^[+#*\-\u2022]/.test(s)
    );
  };

  const matchedName = text
    .match(
      /(?:tên\s*game|tên\s*sản\s*phẩm|tên\s*dự\s*án|game\s*title|project\s*name)\s*[:\-]\s*([^\r\n]+)/i
    )?.[1]
    ?.trim();

  const nameLine = isValidField(matchedName)
    ? matchedName!
    : cleanFileTitle ||
      (lines[0] && lines[0].length <= 48 && !lines[0].endsWith(":")
        ? lines[0]
        : fallbackGameName);

  const matchedGenre = text
    .match(/(?:thể\s*loại|genre)\s*[:\-]\s*([^\r\n]+)/i)?.[1]
    ?.trim();

  const genreLine = isValidField(matchedGenre)
    ? matchedGenre!
    : /3q|tam quốc|danh tướng/i.test(text + " " + cleanFileTitle)
    ? "Đấu Tướng Chiến Thuật Tam Quốc 3Q"
    : /mmorpg|nhập vai|kiếm hiệp|tiên hiệp|tu tiên/i.test(text)
    ? "Action RPG / MMORPG 3D"
    : /idle|afk|thẻ tướng|card|turn[\s-]?based|đấu tướng/i.test(text)
    ? "Idle RPG / Đấu Tướng Chiến Thuật"
    : /puzzle|giải đố|xếp gạch|match|merge/i.test(text)
    ? "Hybrid-Casual / Brain Puzzle"
    : /slg|chiến thuật|xây thành|4x|tower defense|thủ thành/i.test(text)
    ? "Strategy / Tower Defense / SLG"
    : /bắn súng|shooter|fps|moba|sinh tồn|battle royale/i.test(text)
    ? "Action Shooter / MOBA"
    : /mô phỏng|simulation|tycoon|nông trại/i.test(text)
    ? "Simulation / Tycoon"
    : "Mobile Game";

  // Chỉ chọn các câu mô tả đầy đủ (>= 24 ký tự, không phải tiêu đề mục ngắn kết thúc bằng dấu :)
  const contentLines = lines.filter(
    (l) =>
      l.length >= 24 &&
      !l.endsWith(":") &&
      !/^(tên\s*game|dự\s*án|project|title|thể\s*loại|genre|khách\s*hàng|người\s*chơi|target|đối\s*tượng|mục\s*lục|table\s*of\s*contents|trang\s*\d+)\b/i.test(
        l
      )
  );

  const pickMatching = (regex: RegExp, maxItems = 4): string[] =>
    contentLines.filter((l) => regex.test(l)).slice(0, maxItems);

  const gameplayBullets = pickMatching(
    /gameplay|cơ chế|chiến đấu|combat|kỹ năng|skill|pk|pvp|pve|boss|vượt ải|phó bản|chơi|điều khiển|nâng cấp|tiến hóa|merge|match/i,
    5
  );
  const heroWorldBullets = pickMatching(
    /nhân vật|tướng|class|môn phái|hệ phái|trang bị|vũ khí|pet|thú cưỡi|skin|ssr|cốt truyện|thế giới|đồ họa|3d|2d|chibi|anime/i,
    4
  );
  const monetizeBullets = pickMatching(
    /nạp|vip|gacha|quay|rương|giftcode|quà|tân thủ|sự kiện|event|battle pass|iap|miễn phí|cày chay|giao dịch|chợ/i,
    4
  );

  const combinedHighlights = Array.from(
    new Set([
      ...gameplayBullets,
      ...heroWorldBullets,
      ...monetizeBullets,
      ...contentLines.slice(0, 8),
    ])
  ).slice(0, 8);

  const matchedAudience = text
    .match(
      /(?:khách\s*hàng\s*mục\s*tiêu|người\s*chơi\s*mục\s*tiêu|tệp\s*user|target\s*audience)\s*[:\-]\s*([^\r\n]+)/i
    )?.[1]
    ?.trim();

  const audienceMatch = isValidField(matchedAudience)
    ? matchedAudience!
    : `Game thủ ${genreLine} (18 - 35 tuổi tại VN & SEA) yêu thích trải nghiệm nhịp độ nhanh và sưu tầm tiến cấp.`;

  const f1 =
    gameplayBullets[0] ||
    combinedHighlights[0] ||
    `Lối chơi cốt lõi đặc trưng của ${nameLine}`;
  const f2 =
    heroWorldBullets[0] ||
    combinedHighlights[1] ||
    f1;
  const f3 =
    monetizeBullets[0] ||
    combinedHighlights[2] ||
    f2;
  const f4 = combinedHighlights[3] || f1;

  const aiSummary = `### 📊 BÁO CÁO PHÂN TÍCH TÀI LIỆU GDD: "${fileName}"
- **Sản phẩm nhận diện:** **${nameLine}** · Thể loại: **${genreLine}**
- **Khối lượng dữ liệu đã đọc:** ${text.length.toLocaleString(
    "vi-VN"
  )} ký tự (${rawLines.length.toLocaleString("vi-VN")} dòng nội dung trích xuất)

#### 1. USP & Cơ Chế Gameplay Đắt Giá Nhất Trong Tài Liệu
${combinedHighlights
  .slice(0, 6)
  .map((b) => `- ${b}`)
  .join("\n")}

#### 2. Hệ Thống Nhân Vật, Phúc Lợi & Động Lực Giữ Chân Người Chơi
${(heroWorldBullets.length + monetizeBullets.length > 0
  ? [...heroWorldBullets.slice(0, 2), ...monetizeBullets.slice(0, 2)]
  : combinedHighlights.slice(0, 3)
)
  .map((b) => `- ${b}`)
  .join("\n")}
- **Tệp game thủ mục tiêu:** ${audienceMatch}

#### 3. Đề Xuất 5 Góc Hook Quảng Cáo 3 Giây Bám Sát Tài Liệu Của Bạn
1. **Hook Gameplay Thật 60fps (0–3s):** Đưa thẳng phân cảnh *"${f1.slice(
    0,
    85
  )}"* lên 3 giây đầu kèm SFX dồn dập.
2. **Hook Nhân Vật / Tiến Hóa Cấp Độ:** So sánh Lv.1 vs Lv.99 xoay quanh *"${f2.slice(
    0,
    85
  )}"*.
3. **Hook Phúc Lợi / Đập Rương Mở Bán:** Khai thác trực tiếp *"${f3.slice(
    0,
    85
  )}"* kèm mã Giftcode Tân Thủ nổi bật.
4. **Hook UGC Streamer / Handcam Trải Nghiệm:** Quay tay thật chơi thử tính năng *"${f4.slice(
    0,
    85
  )}"* tạo độ tin cậy tự nhiên.
5. **Playable Endcard Tương Tác 9:16:** Cho người xem chạm chọn 1 quyết định chiến đấu trước khi chuyển sang App Store / Google Play.`;

  const suggestedTasks: SuggestedDocTask[] = [
    {
      title: `Kịch bản 3 Hook 3s khai thác "${f1.slice(0, 48)}" — ${nameLine}`,
      description: `Rút từ tài liệu ${fileName}: Viết 3 biến thể kịch bản TikTok/Reels xoay quanh "${f1}".`,
      channel: "TikTok Game Ads",
      agentCode: "copywriter",
    },
    {
      title: `Dựng Video Gameplay 9:16 trình diễn "${f2.slice(0, 48)}"`,
      description: `Quay dựng 60fps cảnh thực tế từ tài liệu: "${f2}" kèm hiệu ứng SFX & thanh máu UI.`,
      channel: "Meta Reels",
      agentCode: "video",
    },
    {
      title: `Thiết kế Key Art & Playable Endcard — ${nameLine}`,
      description: `Thiết kế Banner 9:16 & màn hình tương tác cuối video nhấn mạnh: "${f3}".`,
      channel: "Google UAC",
      agentCode: "designer",
    },
    {
      title: `Tối ưu Bộ Từ Khóa & 5 Screenshot ASO Store (${nameLine})`,
      description: `Chuyển hóa các USP trong ${fileName} thành tiêu đề 30 ký tự & bộ ảnh Store chuyển đổi cao.`,
      channel: "App Store / Play",
      agentCode: "seo",
    },
    {
      title: `Kịch bản Livestream KOL trải nghiệm "${f4.slice(0, 46)}"`,
      description: `Brief cho Gaming Streamer test trực tiếp tính năng "${f4}" và phát Giftcode mở bán.`,
      channel: "YouTube / Streamer",
      agentCode: "kol",
    },
  ];

  return {
    detectedGameName: nameLine.slice(0, 65),
    detectedGenre: genreLine,
    coreGameplay: combinedHighlights.slice(0, 4).join("; ").slice(0, 380),
    targetAudience: audienceMatch,
    keyMessage: `Trải nghiệm ${nameLine.slice(0, 36)} — ${f1
      .slice(0, 80)
      .replace(/[.!?]+$/, "")}!`,
    kpiSuggestion: "CPI < $0.65 · CTR Hook 3s > 4.5% · D7 ROAS > 42%",
    aiSummary,
    suggestedTasks,
    providerUsed: "GDD Deep Fact Analyzer",
  };
}

export async function analyzeGameDocumentWithAI(params: {
  fileName: string;
  extractedText: string;
  currentGameName?: string;
}): Promise<DocumentAnalysisResult> {
  const snippet = params.extractedText.slice(0, 18000);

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
    console.warn("LLM document analysis fallback sang GDD Deep Fact Analyzer:", err);
  }

  return mineDocumentFactsLocally(
    params.extractedText,
    params.fileName,
    params.currentGameName || "Game Mới"
  );
}
