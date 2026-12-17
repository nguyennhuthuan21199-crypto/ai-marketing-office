import { NextResponse } from "next/server";
import {
  computeStudioAuthToken,
  getConfiguredStudioPassword,
  safeEqualHex,
  STUDIO_AUTH_COOKIE,
} from "@/lib/studio-auth";

export async function POST(req: Request) {
  try {
    const configured = getConfiguredStudioPassword();
    if (!configured) {
      return NextResponse.json({ ok: true });
    }

    const body = await req.json();
    const inputPass = String(body?.password || "").trim();
    const [expectedHash, inputHash] = await Promise.all([
      computeStudioAuthToken(configured),
      computeStudioAuthToken(inputPass),
    ]);

    if (!inputPass || !safeEqualHex(inputHash, expectedHash)) {
      return NextResponse.json(
        { error: "Mật khẩu không đúng. Vui lòng kiểm tra lại STUDIO_ACCESS_PASSWORD." },
        { status: 401 }
      );
    }

    const res = NextResponse.json({ ok: true });
    res.cookies.set(STUDIO_AUTH_COOKIE, expectedHash, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30, // Ghi nhớ đăng nhập 30 ngày trên máy/điện thoại của bạn
    });
    return res;
  } catch {
    return NextResponse.json(
      { error: "Không thể xác thực đăng nhập." },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(STUDIO_AUTH_COOKIE);
  return res;
}
