import { NextResponse } from "next/server";
import { callRealLLM, loadAISettings } from "@/lib/ai-config";

export const maxDuration = 45;

function clamp(str: string, maxLen: number): string {
  const clean = String(str || "").replace(/\s+/g, " ").trim();
  if (clean.length <= maxLen) return clean;
  return clean.slice(0, maxLen).trim();
}

export async function POST(req: Request) {
  try {
    const settings = await loadAISettings();
    // Chỉ xử lý trên Server nếu có Key thật (để nhanh, còn không có Key thì nhường Puter Browser AI chạy 0ms!)
    if (!settings.geminiApiKey && !settings.openaiApiKey) {
      return NextResponse.json({ skipServer: true }, { status: 200 });
    }

    const body = await req.json();
    const gameName = String(body.gameName || "Game Mobile").trim();
    const genre = String(body.genre || "Action RPG").trim();
    const userBrief = String(body.userBrief || "").trim();
    const giftcode = String(body.giftcode || "TANTHU999").trim();
    const keyMessage = String(body.keyMessage || "").trim();
    const storeUrl = String(body.storeUrl || "").trim();

    const llm = await callRealLLM({
      systemPrompt:
        'Bạn là Giám đốc UA Game Mobile thực chiến 10 năm kinh nghiệm. Viết nội dung quảng cáo sắc bén, bám 100% vào tính năng thật trong Brief, tuyệt đối không viết văn mẫu sáo rỗng. Trả về DUY NHẤT 1 JSON hợp lệ: {"bannerTopTag":"<=30 ký tự","bannerHeadline":"<=26 ký tự","bannerSubtext":"<=42 ký tự","hooks3s":["hook A","hook B","hook C"],"hookOverlay":"<=32 ký tự","gameplayOverlay":"<=32 ký tự","climaxOverlay":"<=32 ký tự","voiceoverScript":"lời thoại 15s","metaPrimaryText":"bài chạy FB/Reels","tiktokCaption":"caption TikTok","uacHeadlines30":["5 câu <=30 ký tự"],"uacDescriptions90":["5 câu <=90 ký tự"]}',
      userPrompt: `Game: ${gameName} (${genre})\nBrief thực tế: ${
        userBrief || keyMessage
      }\nGiftcode: ${giftcode}`,
    });

    const m = llm.text.match(/\{[\s\S]*\}/);
    if (!m) {
      return NextResponse.json({ skipServer: true }, { status: 200 });
    }

    const p = JSON.parse(m[0]);
    const slug = gameName
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_|_$/g, "");
    const dateTag = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const baseUrl =
      storeUrl || `https://play.google.com/store/apps/details?id=com.${slug}.vn`;

    return NextResponse.json({
      pack: {
        providerUsed: llm.providerUsed,
        campaignAngleTitle: clamp(`${gameName} — ${p.bannerHeadline || userBrief}`, 58),
        bannerTopTag: clamp(p.bannerTopTag || userBrief, 32).toUpperCase(),
        bannerHeadline: clamp(p.bannerHeadline || gameName, 28).toUpperCase(),
        bannerSubtext: clamp(
          p.bannerSubtext || `CODE: ${giftcode.toUpperCase()}`,
          44
        ).toUpperCase(),
        ctaText: "TẢI CHIẾN NGAY",
        hooks3s: [
          String(p.hooks3s?.[0] || ""),
          String(p.hooks3s?.[1] || ""),
          String(p.hooks3s?.[2] || ""),
        ],
        videoScenes: {
          hookOverlay: clamp(p.hookOverlay || p.bannerTopTag, 34).toUpperCase(),
          gameplayOverlay: clamp(
            p.gameplayOverlay || "GAMEPLAY THẬT MƯỢT 60FPS",
            34
          ).toUpperCase(),
          climaxOverlay: clamp(
            p.climaxOverlay || `NHẬP CODE: ${giftcode}`,
            34
          ).toUpperCase(),
          endcardCta: `TẢI ${clamp(gameName.toUpperCase(), 18)} MIỄN PHÍ`,
          damageCallout: /puzzle|giải đố|casual/i.test(genre)
            ? "COMBO x25 PERFECT!"
            : "CRIT -99,999 HP!",
          voiceoverScript: String(p.voiceoverScript || ""),
        },
        metaAdCopy: {
          primaryText: String(p.metaPrimaryText || ""),
          headline: clamp(`${gameName} · Code ${giftcode}`, 40),
          description: "Tải miễn phí iOS & Android",
        },
        tiktokAdCopy: String(p.tiktokCaption || ""),
        googleUac: {
          headlines30: (p.uacHeadlines30 || [])
            .slice(0, 5)
            .map((x: any) => clamp(x, 30)),
          descriptions90: (p.uacDescriptions90 || [])
            .slice(0, 5)
            .map((x: any) => clamp(x, 90)),
        },
        utmNaming: {
          campaignName: `VN_UA_${slug.toUpperCase()}_AEO_${dateTag}`,
          adSetName: `VN_ALL_18-40_PACK_${dateTag}`,
          utmUrl: `${baseUrl}${baseUrl.includes("?") ? "&" : "?"}utm_source=paid_social&utm_medium=cpc&utm_campaign=vn_ua_${slug}_${dateTag}`,
        },
      },
    });
  } catch {
    return NextResponse.json({ skipServer: true }, { status: 200 });
  }
}
