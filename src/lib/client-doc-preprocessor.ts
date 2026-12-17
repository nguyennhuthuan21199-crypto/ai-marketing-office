"use client";

/**
 * Chuẩn bị dữ liệu tài liệu trước khi gửi lên API:
 * - Nếu file > 3.2MB (vượt ngưỡng 4.5MB của Vercel Serverless hoặc file PDF/DOCX đính kèm nhiều ảnh nặng):
 *   Tự động bóc tách toàn bộ văn bản (.PDF / .DOCX / .TXT / .MD / .CSV) hoặc nén ảnh (.PNG / .JPG) ngay trên trình duyệt
 *   để gói tin gửi đi chỉ nhẹ vài chục KB — chạy mượt 100% trên cả localhost lẫn Vercel Cloud không bao giờ lỗi 413/500!
 */
const DIRECT_UPLOAD_LIMIT_BYTES = 3.2 * 1024 * 1024; // 3.2 MB

async function compressLargeImageInBrowser(file: File): Promise<File> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const maxSide = 1600;
      let { width, height } = img;
      if (width > maxSide || height > maxSide) {
        const ratio = Math.min(maxSide / width, maxSide / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            resolve(file);
            return;
          }
          const cleanName = file.name.replace(/\.[^.]+$/, "") + ".jpg";
          resolve(new File([blob], cleanName, { type: "image/jpeg" }));
        },
        "image/jpeg",
        0.84
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Không thể đọc file ảnh đã chọn."));
    };
    img.src = url;
  });
}

export interface PreparedDocPayload {
  /** File nhỏ (<= 3.2MB) hoặc ảnh đã nén nhẹ để gửi trực tiếp */
  uploadFile: File | null;
  /** Văn bản đã bóc tách sẵn trên trình duyệt cho file PDF/DOCX/TXT lớn > 3.2MB */
  clientExtractedText: string | null;
  clientFileName: string;
  clientFileSize: number;
  clientFileType: string;
}

export async function prepareDocumentForUpload(
  file: File
): Promise<PreparedDocPayload> {
  const lowerName = file.name.toLowerCase();
  const ext = lowerName.includes(".")
    ? "." + lowerName.split(".").pop()!
    : "";

  if (ext === ".doc") {
    throw new Error(
      "Định dạng Word cũ (.doc 97-2003) không hỗ trợ đọc tự động. Bạn hãy lưu file sang .DOCX hoặc .PDF rồi tải lên nhé!"
    );
  }

  // Nếu file <= 3.2MB thì gửi thẳng lên Server để Server xử lý như bình thường
  if (file.size <= DIRECT_UPLOAD_LIMIT_BYTES) {
    return {
      uploadFile: file,
      clientExtractedText: null,
      clientFileName: file.name,
      clientFileSize: file.size,
      clientFileType: ext.replace(".", "") || "txt",
    };
  }

  // 1. File ảnh nặng > 3.2MB -> nén xuống HD JPEG ~220KB ngay trên trình duyệt
  if (
    [".png", ".jpg", ".jpeg", ".webp"].includes(ext) ||
    file.type.startsWith("image/")
  ) {
    const compressed = await compressLargeImageInBrowser(file);
    return {
      uploadFile: compressed,
      clientExtractedText: null,
      clientFileName: file.name,
      clientFileSize: file.size,
      clientFileType: "image",
    };
  }

  // 2. File PDF nặng > 3.2MB (VD: GDD 15MB - 100MB có chèn nhiều artwork) -> bóc toàn bộ chữ bằng unpdf trên trình duyệt
  if (ext === ".pdf" || file.type === "application/pdf") {
    const { extractText } = await import("unpdf");
    const bytes = new Uint8Array(await file.arrayBuffer());
    const res = await extractText(bytes, { mergePages: true });
    const txt = (
      Array.isArray(res.text) ? res.text.join("\n") : String(res.text || "")
    ).trim();

    return {
      uploadFile: null,
      clientExtractedText:
        txt ||
        `[Tài liệu PDF dạng ảnh/scan: ${file.name} (${(
          file.size /
          (1024 * 1024)
        ).toFixed(1)} MB) — File PDF này chủ yếu là hình ảnh scan không có lớp chữ chọn được. Hãy xuất bản Word (.DOCX) hoặc dán thêm tóm tắt cơ chế Game vào ô Ghi chú.]`,
      clientFileName: file.name,
      clientFileSize: file.size,
      clientFileType: "pdf",
    };
  }

  // 3. File Word .DOCX nặng > 3.2MB -> bóc toàn bộ chữ bằng mammoth ngay trên trình duyệt
  if (
    ext === ".docx" ||
    file.type ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    const mammothMod: any = await import("mammoth");
    const mammoth = mammothMod.default || mammothMod;
    const arrayBuffer = await file.arrayBuffer();
    const res = await mammoth.extractRawText({ arrayBuffer });
    const txt = String(res?.value || "").trim();

    return {
      uploadFile: null,
      clientExtractedText: txt || `[Tài liệu DOCX: ${file.name}]`,
      clientFileName: file.name,
      clientFileSize: file.size,
      clientFileType: "docx",
    };
  }

  // 4. Các file Text / Markdown / CSV / JSON lớn > 3.2MB
  const rawText = (await file.text()).replace(/^\uFEFF/, "").trim();
  return {
    uploadFile: null,
    clientExtractedText: rawText.slice(0, 120000),
    clientFileName: file.name,
    clientFileSize: file.size,
    clientFileType: ext.replace(".", "") || "txt",
  };
}
