import { NextResponse } from "next/server";
import {
  searchMultiPlatformCreatives,
  SocialPlatformKey,
} from "@/lib/social-creative-spy";

const VALID_PLATFORMS = [
  "ALL",
  "FACEBOOK",
  "TIKTOK",
  "GOOGLE",
  "HUABAN",
  "BAIDU",
];

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const q = String(searchParams.get("q") || "").trim();
    const rawPlatform = String(
      searchParams.get("platform") || "ALL"
    ).toUpperCase();

    if (!q) {
      return NextResponse.json(
        { error: "Vui lòng nhập từ khóa Game hoặc phong cách UI/Creative cần quét." },
        { status: 400 }
      );
    }

    const platform = VALID_PLATFORMS.includes(rawPlatform)
      ? (rawPlatform as "ALL" | SocialPlatformKey)
      : "ALL";

    const items = await searchMultiPlatformCreatives(q, platform);
    return NextResponse.json({ items });
  } catch (error) {
    console.error("GET /api/competitors/social-search error:", error);
    return NextResponse.json(
      { error: "Không thể quét dữ liệu đa nền tảng." },
      { status: 500 }
    );
  }
}
