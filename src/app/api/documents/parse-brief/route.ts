import { NextResponse } from "next/server";
import {
  analyzeGameDocumentWithAI,
  extractDocumentText,
} from "@/lib/document-analyzer";

export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const clientExtractedText = String(
      formData.get("clientExtractedText") || ""
    ).trim();
    const clientFileName = String(formData.get("clientFileName") || "").trim();

    if (!file && !clientExtractedText) {
      return NextResponse.json(
        { error: "Chưa chọn file tài liệu." },
        { status: 400 }
      );
    }

    let fileName = clientFileName || file?.name || "Tai-lieu-Game.pdf";
    let extractedText = clientExtractedText;

    if (file && !extractedText) {
      const bytes = Buffer.from(await file.arrayBuffer());
      const parsed = await extractDocumentText({
        buffer: bytes,
        fileName: file.name,
        mimeType: file.type || "",
      });
      extractedText = parsed.extractedText;
    }

    const analysis = await analyzeGameDocumentWithAI({
      fileName,
      extractedText,
    });

    return NextResponse.json({
      extractedLength: extractedText.length,
      analysis,
    });
  } catch (error: any) {
    console.error("POST /api/documents/parse-brief error:", error);
    return NextResponse.json(
      { error: error?.message || "Không thể trích xuất Brief từ file." },
      { status: 500 }
    );
  }
}
