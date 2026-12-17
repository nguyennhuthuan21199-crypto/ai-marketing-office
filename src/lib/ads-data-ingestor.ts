import { PrismaClient } from "@prisma/client";

export interface NormalizedAdRow {
  dateLabel: string; // VD: "11/12" hoặc "2026-12-11" -> rút gọn "11/12"
  rawDateSort: string;
  channel: string;
  reach: number; // Impressions
  views: number; // Video Views 3s+
  engagement: number; // Installs / Conversions / Results
  er: number; // CTR %
  spend: number; // Chi tiêu
  cpi: number; // Spend / Engagement
}

function splitCsvLine(line: string, delimiter: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      out.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

function parseNumberClean(val: string | undefined): number {
  if (!val) return 0;
  // Loại bỏ ký hiệu tiền tệ ($, ₫, VND, USD, %) và dấu phân cách hàng nghìn
  const cleaned = val
    .replace(/[$₫%A-Za-z\s]/g, "")
    .replace(/,(?=\d{3}(\D|$))/g, "")
    .replace(/,/g, ".");
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
}

function formatShortDate(raw: string, fallbackIndex: number): {
  label: string;
  sortKey: string;
} {
  const s = raw.trim();
  // YYYY-MM-DD
  const iso = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (iso) {
    const m = iso[2].padStart(2, "0");
    const d = iso[3].padStart(2, "0");
    return { label: `${d}/${m}`, sortKey: `${iso[1]}-${m}-${d}` };
  }
  // DD/MM/YYYY hoặc DD/MM
  const dmy = s.match(/^(\d{1,2})[-/](\d{1,2})(?:[-/](\d{2,4}))?/);
  if (dmy) {
    const d = dmy[1].padStart(2, "0");
    const m = dmy[2].padStart(2, "0");
    const y = dmy[3] ? (dmy[3].length === 2 ? `20${dmy[3]}` : dmy[3]) : "2026";
    return { label: `${d}/${m}`, sortKey: `${y}-${m}-${d}` };
  }
  return {
    label: s.slice(0, 8) || `D${fallbackIndex + 1}`,
    sortKey: `9999-${String(fallbackIndex).padStart(3, "0")}`,
  };
}

export function normalizeChannelName(raw: string, fallback: string): string {
  const l = raw.toLowerCase();
  if (l.includes("tiktok") || l.includes("douyin")) return "TikTok Game Ads";
  if (
    l.includes("meta") ||
    l.includes("facebook") ||
    l.includes("fb") ||
    l.includes("instagram") ||
    l.includes("reels")
  )
    return "Meta Reels";
  if (l.includes("google") || l.includes("uac") || l.includes("youtube") || l.includes("adwords"))
    return "Google UAC";
  if (l.includes("store") || l.includes("apple") || l.includes("play") || l.includes("aso") || l.includes("organic"))
    return "App Store / Play";
  return fallback;
}

/**
 * Đọc file .CSV / .TSV xuất trực tiếp từ Meta Ads Manager, TikTok Ads Manager, Google Ads, AppsFlyer hoặc file CSV chuẩn
 */
export function parseAdsManagerCSV(
  rawText: string,
  defaultChannel = "Meta Reels"
): NormalizedAdRow[] {
  const cleanText = rawText.replace(/^\uFEFF/, "").trim();
  const lines = cleanText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    throw new Error("File CSV cần có ít nhất 1 dòng tiêu đề cột và 1 dòng số liệu.");
  }

  // Bỏ qua các dòng tiêu đề tóm tắt đầu file của Google Ads nếu chưa tới header bảng
  let headerIdx = 0;
  for (let i = 0; i < Math.min(8, lines.length); i++) {
    if (
      /impressions|reach|hiển thị|tiếp cận|spend|cost|chi tiêu|installs|clicks|date|ngày|day/i.test(
        lines[i]
      )
    ) {
      headerIdx = i;
      break;
    }
  }

  const headerLine = lines[headerIdx];
  const delimiter = headerLine.includes("\t")
    ? "\t"
    : headerLine.split(";").length > headerLine.split(",").length
    ? ";"
    : ",";

  const headers = splitCsvLine(headerLine, delimiter).map((h) =>
    h.toLowerCase().trim()
  );

  const findCol = (patterns: RegExp[]): number => {
    for (const pat of patterns) {
      const idx = headers.findIndex((h) => pat.test(h));
      if (idx !== -1) return idx;
    }
    return -1;
  };

  const colDate = findCol([
    /reporting starts|by day|^date$|^day$|ngày|stat_time_day|time/,
  ]);
  const colChannel = findCol([
    /^channel$|^platform$|kênh|media source|publisher platform|network/,
  ]);
  const colImpressions = findCol([
    /impressions|hiển thị|^reach$|tiếp cận/,
  ]);
  const colViews = findCol([
    /video|views|3-second|2-second|lượt xem|lượt phát/,
  ]);
  const colInstalls = findCol([
    /install|cài đặt|conversions|chuyển đổi|^results$|kết quả|engagement/,
  ]);
  const colClicks = findCol([/link clicks|^clicks$|lượt nhấp/]);
  const colCtr = findCol([/^ctr|interaction rate|^er|cvr|tỷ lệ/]);
  const colSpend = findCol([/amount spent|^spend$|^cost$|total cost|chi tiêu|số tiền/]);

  // Cộng gộp theo (dateSortKey + channel) để hỗ trợ file xuất nhiều Campaign trong cùng 1 ngày
  const grouped = new Map<
    string,
    {
      dateLabel: string;
      rawDateSort: string;
      channel: string;
      reach: number;
      views: number;
      engagement: number;
      clicks: number;
      ctrWeightedSum: number;
      spend: number;
    }
  >();

  const dataLines = lines.slice(headerIdx + 1);
  dataLines.forEach((line, idx) => {
    // Bỏ qua dòng Tổng cộng (Total) cuối bảng của Meta/Google Ads
    if (/^(total|tổng cộng|all)\b/i.test(line)) return;

    const cells = splitCsvLine(line, delimiter);
    if (cells.length < 2) return;

    const rawDate = colDate >= 0 ? cells[colDate] || "" : "";
    const { label: dateLabel, sortKey } = formatShortDate(rawDate, idx);
    const channel =
      colChannel >= 0 && cells[colChannel]
        ? normalizeChannelName(cells[colChannel], defaultChannel)
        : defaultChannel;

    const reach = Math.round(
      parseNumberClean(colImpressions >= 0 ? cells[colImpressions] : "0")
    );
    const clicks = Math.round(
      parseNumberClean(colClicks >= 0 ? cells[colClicks] : "0")
    );
    const rawInstalls = Math.round(
      parseNumberClean(colInstalls >= 0 ? cells[colInstalls] : "0")
    );
    const engagement = rawInstalls > 0 ? rawInstalls : clicks;
    const rawViews = Math.round(
      parseNumberClean(colViews >= 0 ? cells[colViews] : "0")
    );
    const views = rawViews > 0 ? rawViews : Math.round(reach * 0.55);
    const spend = parseNumberClean(colSpend >= 0 ? cells[colSpend] : "0");
    const rowCtr = parseNumberClean(colCtr >= 0 ? cells[colCtr] : "0");

    if (reach === 0 && engagement === 0 && spend === 0) return;

    const key = `${sortKey}__${channel}`;
    const existing = grouped.get(key) || {
      dateLabel,
      rawDateSort: sortKey,
      channel,
      reach: 0,
      views: 0,
      engagement: 0,
      clicks: 0,
      ctrWeightedSum: 0,
      spend: 0,
    };

    existing.reach += reach;
    existing.views += views;
    existing.engagement += engagement;
    existing.clicks += clicks;
    existing.spend += spend;
    existing.ctrWeightedSum += rowCtr * (reach || 1);
    grouped.set(key, existing);
  });

  const result: NormalizedAdRow[] = Array.from(grouped.values()).map((g) => {
    let er = 0;
    if (g.ctrWeightedSum > 0 && g.reach > 0) {
      er = Number((g.ctrWeightedSum / g.reach).toFixed(2));
    } else if (g.clicks > 0 && g.reach > 0) {
      er = Number(((g.clicks / g.reach) * 100).toFixed(2));
    } else if (g.engagement > 0 && g.reach > 0) {
      er = Number(((g.engagement / g.reach) * 100).toFixed(2));
    }

    const cpi =
      g.spend > 0 && g.engagement > 0
        ? Number((g.spend / g.engagement).toFixed(2))
        : 0;

    return {
      dateLabel: g.dateLabel,
      rawDateSort: g.rawDateSort,
      channel: g.channel,
      reach: g.reach,
      views: g.views,
      engagement: g.engagement,
      er,
      spend: Number(g.spend.toFixed(2)),
      cpi,
    };
  });

  result.sort((a, b) => a.rawDateSort.localeCompare(b.rawDateSort));
  return result;
}

/**
 * Kết nối trực tiếp Meta / Facebook Marketing API (Graph v21.0) kéo số liệu 7 ngày thật
 */
export async function fetchMetaAdsLiveInsights(
  rawAccountId: string,
  accessToken: string
): Promise<NormalizedAdRow[]> {
  const cleanAct = rawAccountId.trim().startsWith("act_")
    ? rawAccountId.trim()
    : `act_${rawAccountId.trim()}`;

  const url = `https://graph.facebook.com/v21.0/${encodeURIComponent(
    cleanAct
  )}/insights?fields=date_start,impressions,clicks,ctr,spend,actions,video_p25_watched_actions&time_increment=1&date_preset=last_7d&limit=30&access_token=${encodeURIComponent(
    accessToken.trim()
  )}`;

  const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
  const json = await res.json();

  if (!res.ok || json.error) {
    throw new Error(
      `Meta Graph API từ chối: ${
        json?.error?.message || `HTTP ${res.status}`
      } (Hãy kiểm tra lại Ad Account ID dạng act_... và quyền ads_read của Access Token).`
    );
  }

  const rows: any[] = Array.isArray(json.data) ? json.data : [];
  return rows.map((r, idx) => {
    const { label, sortKey } = formatShortDate(String(r.date_start || ""), idx);
    const reach = Number(r.impressions || 0);
    const clicks = Number(r.clicks || 0);
    const er = Number(Number(r.ctr || 0).toFixed(2));
    const spend = Number(Number(r.spend || 0).toFixed(2));

    const actions: any[] = Array.isArray(r.actions) ? r.actions : [];
    const installAction = actions.find((a) =>
      /mobile_app_install|omni_app_install|app_install/i.test(
        String(a.action_type || "")
      )
    );
    const engagement = installAction ? Number(installAction.value || 0) : clicks;

    const vidArr: any[] = Array.isArray(r.video_p25_watched_actions)
      ? r.video_p25_watched_actions
      : [];
    const views = vidArr[0]?.value ? Number(vidArr[0].value) : clicks;
    const cpi =
      spend > 0 && engagement > 0
        ? Number((spend / engagement).toFixed(2))
        : 0;

    return {
      dateLabel: label,
      rawDateSort: sortKey,
      channel: "Meta Reels",
      reach,
      views,
      engagement,
      er,
      spend,
      cpi,
    };
  });
}

/**
 * Kết nối trực tiếp TikTok Business Marketing API (v1.3) kéo số liệu 7 ngày thật
 */
export async function fetchTikTokAdsLiveReport(
  advertiserId: string,
  accessToken: string
): Promise<NormalizedAdRow[]> {
  const end = new Date();
  const start = new Date(end.getTime() - 6 * 86400000);
  const fmt = (d: Date) => d.toISOString().slice(0, 10);

  const qs = new URLSearchParams({
    advertiser_id: advertiserId.trim(),
    report_type: "BASIC",
    data_level: "AUCTION_ADVERTISER",
    dimensions: JSON.stringify(["stat_time_day"]),
    metrics: JSON.stringify([
      "impressions",
      "clicks",
      "ctr",
      "spend",
      "conversion",
      "video_watched_2s",
    ]),
    start_date: fmt(start),
    end_date: fmt(end),
    page_size: "30",
  });

  const res = await fetch(
    `https://business-api.tiktok.com/open_api/v1.3/report/integrated/get/?${qs.toString()}`,
    {
      headers: {
        "Access-Token": accessToken.trim(),
      },
      signal: AbortSignal.timeout(15000),
    }
  );
  const json = await res.json();

  if (!res.ok || json.code !== 0) {
    throw new Error(
      `TikTok Business API phản hồi: ${
        json?.message || `HTTP ${res.status}`
      } (Kiểm tra lại Advertiser ID và Access-Token).`
    );
  }

  const list: any[] = json?.data?.list || [];
  return list.map((item, idx) => {
    const rawDay = String(item?.dimensions?.stat_time_day || "");
    const { label, sortKey } = formatShortDate(rawDay, idx);
    const m = item?.metrics || {};
    const reach = Number(m.impressions || 0);
    const clicks = Number(m.clicks || 0);
    const conv = Number(m.conversion || 0);
    const engagement = conv > 0 ? conv : clicks;
    const views = Number(m.video_watched_2s || clicks);
    const er = Number(Number(m.ctr || 0).toFixed(2));
    const spend = Number(Number(m.spend || 0).toFixed(2));
    const cpi =
      spend > 0 && engagement > 0
        ? Number((spend / engagement).toFixed(2))
        : 0;

    return {
      dateLabel: label,
      rawDateSort: sortKey,
      channel: "TikTok Game Ads",
      reach,
      views,
      engagement,
      er,
      spend,
      cpi,
    };
  });
}

/**
 * Lưu dãy số liệu thật vào SQLite và để Data Analyst Agent tự động chấm lại Điểm UA & Cảnh báo Hologram 3D
 */
export async function saveRealMetricsToProject(params: {
  db: PrismaClient;
  projectId: string;
  rows: NormalizedAdRow[];
  sourceTag: string;
  wipeDemoFirst: boolean;
}) {
  const { db, projectId, rows, sourceTag, wipeDemoFirst } = params;

  if (wipeDemoFirst) {
    await db.analyticsMetric.deleteMany({
      where: { projectId, isRealData: false },
    });
  }

  // Đánh số thứ tự ngày (dayOrder) nhất quán theo tất cả ngày hiện có
  const uniqueDates = Array.from(new Set(rows.map((r) => r.dateLabel)));

  for (const row of rows) {
    const dayIdx = uniqueDates.indexOf(row.dateLabel) + 1;
    // Xóa bản ghi trùng (projectId, dayOrder, channel) hoặc trùng ngày+kênh trước khi ghi đè
    await db.analyticsMetric.deleteMany({
      where: {
        projectId,
        channel: row.channel,
        OR: [{ dayOrder: dayIdx }, { dateLabel: row.dateLabel }],
      },
    });

    await db.analyticsMetric.create({
      data: {
        projectId,
        dateLabel: row.dateLabel,
        dayOrder: dayIdx,
        channel: row.channel,
        reach: row.reach,
        views: row.views,
        engagement: row.engagement,
        er: row.er,
        spend: row.spend,
        cpi: row.cpi,
        isRealData: true,
      },
    });
  }

  // Data Analyst Agent tính toán lại Điểm Sức Khỏe UA thực tế từ toàn bộ số liệu thật hiện có
  const allReal = await db.analyticsMetric.findMany({
    where: { projectId },
    orderBy: { dayOrder: "asc" },
  });

  let avgCtr = 0;
  let totalInstalls = 0;
  let totalSpend = 0;
  if (allReal.length > 0) {
    avgCtr =
      allReal.reduce((s, r) => s + r.er, 0) / allReal.length;
    totalInstalls = allReal.reduce((s, r) => s + r.engagement, 0);
    totalSpend = allReal.reduce((s, r) => s + r.spend, 0);
  }

  const avgCpi = totalInstalls > 0 ? totalSpend / totalInstalls : 0;
  const healthScore = Math.max(
    45,
    Math.min(98, Math.round(62 + Math.min(28, avgCtr * 5.2)))
  );

  const isLowCtr = allReal.length >= 2 && avgCtr < 1.5;

  await db.project.update({
    where: { id: projectId },
    data: {
      dataSource: sourceTag,
      healthScore,
      status: isLowCtr ? "AT_RISK" : "RUNNING",
      riskReason: isLowCtr
        ? `Cảnh báo từ Số liệu Thật (${sourceTag}): CTR trung bình đang ở mức thấp (${avgCtr.toFixed(
            2
          )}%), CPI trung bình $${avgCpi.toFixed(
            2
          )} — cần thay mới mẫu Hook 3s ngay!`
        : null,
    },
  });

  const analyst = await db.agent.findFirst({
    where: { projectId, code: "analyst" },
  });
  if (analyst) {
    await db.agent.update({
      where: { id: analyst.id },
      data: {
        statusDetail: `Đã đồng bộ ${rows.length} dòng số liệu THẬT (${sourceTag}) · ${totalInstalls.toLocaleString(
          "vi-VN"
        )} Installs`,
        creditsUsed: { increment: 15 },
      },
    });
  }
}
