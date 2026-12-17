import { NextResponse } from "next/server";
import {
  searchAppStoreGames,
  searchSteamGames,
} from "@/lib/competitor-spy";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const q = String(searchParams.get("q") || "").trim();
    const store = String(searchParams.get("store") || "ALL").toUpperCase();

    if (!q) {
      return NextResponse.json(
        { error: "Vui lòng nhập tên game đối thủ cần quét." },
        { status: 400 }
      );
    }

    const [appStoreResults, steamResults] = await Promise.all([
      store === "ALL" || store === "APPSTORE"
        ? searchAppStoreGames(q, store === "APPSTORE" ? 6 : 4)
        : Promise.resolve([]),
      store === "ALL" || store === "STEAM"
        ? searchSteamGames(q, store === "STEAM" ? 4 : 2)
        : Promise.resolve([]),
    ]);

    return NextResponse.json({
      results: [...appStoreResults, ...steamResults],
    });
  } catch (error) {
    console.error("GET /api/competitors/search error:", error);
    return NextResponse.json(
      { error: "Không thể quét dữ liệu Store đối thủ." },
      { status: 500 }
    );
  }
}
