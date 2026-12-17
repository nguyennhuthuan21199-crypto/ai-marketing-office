export type SocialPlatformKey =
  | "FACEBOOK"
  | "TIKTOK"
  | "GOOGLE"
  | "HUABAN"
  | "BAIDU";

export interface SocialCreativeItem {
  id: string;
  platform: SocialPlatformKey;
  platformLabel: string;
  title: string;
  authorOrHost: string;
  imageUrl: string;
  rawImageUrl: string;
  sourceUrl: string;
  videoEmbedUrl?: string | null;
  metricsLabel?: string; // VD: "0:17 · 154K views" hoặc "658×1424 px · UI Key Art"
  aiHookInsight: string;
}

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

function proxyImg(url: string): string {
  if (!url) return "";
  if (
    url.includes("baidu.com") ||
    url.includes("bdimg.com") ||
    url.includes("bdstatic.com") ||
    url.includes("huaban")
  ) {
    return `/api/image-proxy?url=${encodeURIComponent(url)}`;
  }
  return url;
}

/**
 * Quét hình ảnh thật từ Baidu Image JSON API (dùng cho cả Baidu 买量素材, Huaban 花瓣网 & Douyin/TikTok 소재)
 */
async function fetchBaiduImages(
  searchWord: string,
  platform: SocialPlatformKey,
  platformLabel: string,
  limit = 6
): Promise<SocialCreativeItem[]> {
  try {
    const apiUrl = `https://image.baidu.com/search/acjson?tn=resultjson_com&ipn=rj&ct=201326592&fp=result&word=${encodeURIComponent(
      searchWord
    )}&pn=0&rn=${limit * 3}`;

    const res = await fetch(apiUrl, {
      headers: {
        "User-Agent": UA,
        Referer: "https://image.baidu.com/",
        Accept: "application/json, text/plain, */*",
      },
      signal: AbortSignal.timeout(8500),
    });

    if (!res.ok) return [];
    const text = await res.text();
    const json = JSON.parse(text);
    const list: any[] = Array.isArray(json.data) ? json.data : [];

    const valid = list.filter((x) => x && typeof x.thumbURL === "string" && x.thumbURL.startsWith("http"));

    // Nếu tìm Huaban, ưu tiên các kết quả có host hoặc title từ huaban.com / 花瓣 trước
    if (platform === "HUABAN") {
      valid.sort((a, b) => {
        const aHb =
          String(a.fromURLHost || "").includes("huaban") ||
          String(a.fromPageTitleEnc || "").includes("花瓣")
            ? 1
            : 0;
        const bHb =
          String(b.fromURLHost || "").includes("huaban") ||
          String(b.fromPageTitleEnc || "").includes("花瓣")
            ? 1
            : 0;
        return bHb - aHb;
      });
    }

    return valid.slice(0, limit).map((item, idx) => {
      // Ưu tiên thumbURL trên cụm CDN ổn định của Baidu thay vì middleURL hay hết hạn hotlink
      const rawThumb = String(item.thumbURL || item.middleURL);
      const cleanTitle =
        String(item.fromPageTitleEnc || item.fromPageTitle || "")
          .replace(/<\/?[^>]+(>|$)/g, "")
          .trim() || `${platformLabel} Game Art #${idx + 1}`;
      const host = String(
        item.fromURLHost ||
          (platform === "HUABAN" ? "huaban.com" : "image.baidu.com")
      );
      const w = Number(item.width || 658);
      const h = Number(item.height || 1170);

      const sourceUrl =
        platform === "HUABAN"
          ? `https://huaban.com/search?q=${encodeURIComponent(searchWord.replace("花瓣网", "").trim())}`
          : `https://image.baidu.com/search/index?tn=baiduimage&word=${encodeURIComponent(searchWord)}`;

      const aiHookInsight =
        platform === "HUABAN"
          ? `Moodboard 花瓣网 (${w}×${h}px): Bố cục UI/Key Art độ chi tiết cao, phân tầng ánh sáng nhân vật & nút CTA rất hợp làm Reference cho Designer dựng Banner/Endcard.`
          : `Baidu China UA (${w}×${h}px): Phong cách买量 (mua user) thị trường Á Đông — màu sắc rực, focal point nhân vật/vật phẩm SSR lớn chiếm 70% khung hình giúp kéo CTR cao.`;

      return {
        id: `${platform.toLowerCase()}-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        platform,
        platformLabel,
        title: cleanTitle,
        authorOrHost: host,
        imageUrl: proxyImg(rawThumb),
        rawImageUrl: rawThumb,
        sourceUrl,
        videoEmbedUrl: null,
        metricsLabel: `${w}×${h} px · ${host}`,
        aiHookInsight,
      };
    });
  } catch (err) {
    console.warn(`fetchBaiduImages (${platform}) warning:`, err);
    return [];
  }
}

/**
 * Quét Video Ads & Thumbnail quảng cáo thật từ YouTube / Shorts index (cho TikTok Ads, Facebook Video Ads & Google UAC)
 */
async function fetchVideoAdCreatives(
  searchQuery: string,
  platform: SocialPlatformKey,
  platformLabel: string,
  limit = 4
): Promise<SocialCreativeItem[]> {
  try {
    const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(
      searchQuery
    )}`;
    const res = await fetch(url, {
      headers: {
        "User-Agent": UA,
        "Accept-Language": "vi-VN,vi;q=0.9,en-US;q=0.8,en;q=0.7",
      },
      signal: AbortSignal.timeout(8500),
    });

    if (!res.ok) return [];
    const html = await res.text();
    const match = html.match(/var ytInitialData = (\{.*?\});<\/script>/);
    if (!match) return [];

    const data = JSON.parse(match[1]);
    const sections =
      data?.contents?.twoColumnSearchResultsRenderer?.primaryContents
        ?.sectionListRenderer?.contents || [];

    const results: SocialCreativeItem[] = [];
    for (const sec of sections) {
      const items = sec?.itemSectionRenderer?.contents || [];
      for (const c of items) {
        const v = c.videoRenderer || c.reelItemRenderer;
        if (!v?.videoId) continue;

        const videoId = String(v.videoId);
        const title =
          v.title?.runs?.[0]?.text ||
          v.headline?.simpleText ||
          `${platformLabel} Game Ad`;
        const author =
          v.ownerText?.runs?.[0]?.text ||
          v.shortBylineText?.runs?.[0]?.text ||
          "Game UA Channel";
        const views =
          v.viewCountText?.simpleText ||
          v.viewCountText?.runs?.[0]?.text ||
          "Viral Ad";
        const duration = v.lengthText?.simpleText || "Shorts 9:16";
        const thumb = `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

        const externalLibraryUrl =
          platform === "FACEBOOK"
            ? `https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=ALL&q=${encodeURIComponent(
                searchQuery.replace(/facebook|mobile game ad|gameplay/gi, "").trim()
              )}`
            : platform === "TIKTOK"
            ? `https://www.tiktok.com/search?q=${encodeURIComponent(
                searchQuery.replace(/tiktok|game ad|shorts/gi, "").trim()
              )}`
            : `https://www.youtube.com/watch?v=${videoId}`;

        const aiHookInsight =
          platform === "TIKTOK"
            ? `TikTok Hook (${duration}): Nhịp cắt nhanh 1.5s/cảnh, dùng hiệu ứng âm thanh & tình huống Fail/Progression gây tò mò ngay 3s đầu. Bấm vào ảnh để xem trực tiếp video!`
            : platform === "FACEBOOK"
            ? `Meta/FB Video Ad (${duration}): Tập trung show Core Gameplay & so sánh cấp độ trực diện trên Newsfeed/Reels. Có thể đối chiếu thêm trên Meta Ad Library.`
            : `Google UAC / YouTube Ad (${duration} · ${views}): Mẫu video chuẩn chạy Google App Campaigns (UAC) kết hợp Endcard kêu gọi cài đặt trên Google Play.`;

        results.push({
          id: `${platform.toLowerCase()}-${videoId}`,
          platform,
          platformLabel,
          title,
          authorOrHost: author,
          imageUrl: thumb,
          rawImageUrl: thumb,
          sourceUrl: externalLibraryUrl,
          videoEmbedUrl: `https://www.youtube.com/embed/${videoId}?autoplay=1`,
          metricsLabel: `${duration} · ${views}`,
          aiHookInsight,
        });

        if (results.length >= limit) break;
      }
      if (results.length >= limit) break;
    }

    return results;
  } catch (err) {
    console.warn(`fetchVideoAdCreatives (${platform}) warning:`, err);
    return [];
  }
}

export async function searchMultiPlatformCreatives(
  query: string,
  platform: "ALL" | SocialPlatformKey = "ALL"
): Promise<SocialCreativeItem[]> {
  const q = query.trim();
  if (!q) return [];

  const tasks: Promise<SocialCreativeItem[]>[] = [];

  if (platform === "ALL" || platform === "FACEBOOK") {
    tasks.push(
      fetchVideoAdCreatives(
        `${q} Facebook mobile game ad gameplay`,
        "FACEBOOK",
        "Facebook / Meta Ads",
        platform === "FACEBOOK" ? 8 : 3
      )
    );
  }

  if (platform === "ALL" || platform === "TIKTOK") {
    tasks.push(
      fetchVideoAdCreatives(
        `${q} TikTok game ad gameplay shorts`,
        "TIKTOK",
        "TikTok Game Ads",
        platform === "TIKTOK" ? 6 : 3
      )
    );
    if (platform === "TIKTOK") {
      tasks.push(
        fetchBaiduImages(
          `${q} 抖音 游戏 买量 广告画面`,
          "TIKTOK",
          "TikTok / Douyin Ads",
          4
        )
      );
    }
  }

  if (platform === "ALL" || platform === "GOOGLE") {
    tasks.push(
      fetchVideoAdCreatives(
        `${q} Google Play official trailer mobile ad`,
        "GOOGLE",
        "Google UAC & Play",
        platform === "GOOGLE" ? 8 : 3
      )
    );
  }

  if (platform === "ALL" || platform === "HUABAN") {
    tasks.push(
      fetchBaiduImages(
        `${q} 花瓣网 游戏UI 宣传海报 设计`,
        "HUABAN",
        "Huaban (花瓣网)",
        platform === "HUABAN" ? 8 : 4
      )
    );
  }

  if (platform === "ALL" || platform === "BAIDU") {
    tasks.push(
      fetchBaiduImages(
        `${q} 手游 买量 宣传海报 原画`,
        "BAIDU",
        "Baidu (百度买量)",
        platform === "BAIDU" ? 8 : 4
      )
    );
  }

  const groups = await Promise.all(tasks);
  return groups.flat();
}
