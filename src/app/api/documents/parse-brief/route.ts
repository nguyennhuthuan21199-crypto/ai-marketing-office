import { NextResponse } from "next/server";
import {
  analyzeGameDocumentWithAI,
  extractDocumentText,
} from "@/lib/document-analyzer";

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    if (!file) {
      return NextResponse.json(
        { error: "Chưa chọn file tài liệu." },
        { status: 400 }
      );
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    const { extractedText } = await extractDocumentText({
      buffer: bytes,
      fileName: file.name,
      mimeType: file.type || "",
    });

    const analysis = await analyzeGameDocumentWithAI({
      fileName: file.name,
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
