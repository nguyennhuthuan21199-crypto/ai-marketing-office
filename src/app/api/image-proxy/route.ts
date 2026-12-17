import { NextResponse } from "next/server";

const ALLOWED_HOST_SUFFIXES = [
  "baidu.com",
  "bdimg.com",
  "bdstatic.com",
  "bcebos.com",
  "huaban.com",
  "huabanimg.com",
  "upaiyun.com",
  "alicdn.com",
  "byteimg.com",
  "hdslb.com",
  "googleusercontent.com",
  "ytimg.com",
  "mzstatic.com",
  "steamstatic.com",
  "bing.net",
];

function isAllowedHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  return ALLOWED_HOST_SUFFIXES.some(
    (suffix) => h === suffix || h.endsWith(`.${suffix}`)
  );
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const rawUrl = String(searchParams.get("url") || "").trim();
    if (!rawUrl) {
      return new NextResponse("Missing url", { status: 400 });
    }

    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return new NextResponse("Invalid protocol", { status: 400 });
    }
    if (!isAllowedHost(parsed.hostname)) {
      return new NextResponse("Host not allowed", { status: 400 });
    }

    const referer = parsed.hostname.includes("huaban")
      ? "https://huaban.com/"
      : parsed.hostname.includes("baidu") || parsed.hostname.includes("bdimg")
      ? "https://image.baidu.com/"
      : `${parsed.protocol}//${parsed.hostname}/`;

    const upstream = await fetch(parsed.toString(), {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        Referer: referer,
        Accept: "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
      },
      redirect: "follow",
      signal: AbortSignal.timeout(7000),
    });

    if (!upstream.ok) {
      return new NextResponse("Image unavailable", { status: 404 });
    }

    const contentType = upstream.headers.get("content-type") || "image/jpeg";
    if (!contentType.startsWith("image/")) {
      return new NextResponse("Not an image", { status: 404 });
    }
    const buffer = await upstream.arrayBuffer();
    if (buffer.byteLength < 800) {
      return new NextResponse("Empty image", { status: 404 });
    }

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=86400",
      },
    });
  } catch {
    return new NextResponse("Image unreachable", { status: 404 });
  }
}
