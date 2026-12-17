import path from "node:path";
import { NextResponse } from "next/server";
import { persistGeneratedImage } from "@/lib/creative-image-engine";

const EXT_TO_MIME: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
};

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    if (!file) {
      return NextResponse.json(
        { error: "Chưa chọn file hình ảnh." },
        { status: 400 }
      );
    }

    if (file.size > 4 * 1024 * 1024) {
      return NextResponse.json(
        { error: "Ảnh tải lên vượt quá giới hạn 4MB của Cloud Serverless. Vui lòng nén nhẹ ảnh trước khi tải." },
        { status: 400 }
      );
    }

    const ext =
      path.extname(file.name).toLowerCase().replace(/[^.a-z0-9]/g, "") ||
      ".png";
    const mimeType = EXT_TO_MIME[ext];
    if (!mimeType) {
      return NextResponse.json(
        { error: "Chỉ hỗ trợ định dạng ảnh PNG, JPG, WEBP, GIF." },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const filename = `upload-${Date.now()}-${Math.floor(
      Math.random() * 9000 + 1000
    )}${ext}`;
    const imageUrl = await persistGeneratedImage({
      buffer: Buffer.from(bytes),
      mimeType,
      filename,
    });

    return NextResponse.json({ imageUrl });
  } catch (error) {
    console.error("POST /api/ai/upload-image error:", error);
    return NextResponse.json(
      { error: "Không thể tải ảnh lên." },
      { status: 500 }
    );
  }
}
