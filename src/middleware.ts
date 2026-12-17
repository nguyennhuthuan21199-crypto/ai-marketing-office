import { NextRequest, NextResponse } from "next/server";
import {
  computeStudioAuthToken,
  getConfiguredStudioPassword,
  safeEqualHex,
  STUDIO_AUTH_COOKIE,
} from "@/lib/studio-auth";

export async function middleware(req: NextRequest) {
  const password = getConfiguredStudioPassword();
  // Ở localhost khi chưa đặt STUDIO_ACCESS_PASSWORD thì mở thẳng không làm phiền
  if (!password) {
    return NextResponse.next();
  }

  const { pathname } = req.nextUrl;
  if (pathname === "/login" || pathname.startsWith("/api/auth/")) {
    return NextResponse.next();
  }

  const expectedToken = await computeStudioAuthToken(password);
  const cookieToken = req.cookies.get(STUDIO_AUTH_COOKIE)?.value || "";

  // Cho phép gọi qua Bearer Token nếu tích hợp n8n / Make.com
  const authHeader = req.headers.get("authorization") || "";
  const bearerPass = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";
  const bearerToken = bearerPass
    ? await computeStudioAuthToken(bearerPass)
    : "";

  if (
    safeEqualHex(cookieToken, expectedToken) ||
    safeEqualHex(bearerToken, expectedToken)
  ) {
    return NextResponse.next();
  }

  if (pathname.startsWith("/api/")) {
    return NextResponse.json(
      {
        error:
          "Văn phòng đã bật khóa bảo mật Cloud. Vui lòng nhập mật khẩu quản trị.",
      },
      { status: 401 }
    );
  }

  const loginUrl = req.nextUrl.clone();
  loginUrl.pathname = "/login";
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|generated/|uploads/).*)",
  ],
};
