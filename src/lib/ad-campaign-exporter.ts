import { KanbanTaskDTO, ProjectDTO } from "@/types/office";

export type AdPlatformExport = "META" | "TIKTOK" | "GOOGLE_UAC";
export type CampaignObjectiveKey =
  | "APP_INSTALLS"
  | "AEO_PURCHASE"
  | "VALUE_ROAS";

export interface CampaignSetupConfig {
  platform: AdPlatformExport;
  objective: CampaignObjectiveKey;
  dailyBudget: number;
  currency: "USD" | "VND";
  targetCpi: number;
  countries: string;
  ageMin: number;
  ageMax: number;
  os: "ALL" | "ANDROID" | "IOS";
  storeUrl: string;
}

export interface BuiltAdItem {
  taskId: string;
  adName: string;
  headline: string;
  primaryText: string;
  shortDesc: string;
  cta: string;
  finalTrackingUrl: string;
  imageUrl: string | null;
  imageFileName: string;
}

export interface BuiltAdSet {
  adSetName: string;
  targetingSummary: string;
  dailyBudgetShare: number;
  optimizationGoal: string;
  ads: BuiltAdItem[];
}

export interface BuiltCampaignPlan {
  campaignName: string;
  platform: AdPlatformExport;
  objectiveLabel: string;
  totalDailyBudget: number;
  currency: "USD" | "VND";
  targetCpi: number;
  adSets: BuiltAdSet[];
}

function slugifyAscii(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 36);
}

function extractCleanAdCopy(
  task: KanbanTaskDTO,
  project: ProjectDTO,
  platform: AdPlatformExport
): { headline: string; primaryText: string; shortDesc: string } {
  // Loại bỏ mọi dòng Prompt tiếng Anh hoặc ký tự rác trong contentDraft
  const cleanDraft = (task.contentDraft || "")
    .split(/\r?\n/)
    .filter(
      (l) =>
        !/prompt nhiếp ảnh|prompt ai|prompt gốc|photorealistic real-life/i.test(
          l
        )
    )
    .join("\n")
    .trim();

  const hlMatch = cleanDraft.match(/headline[^:\n]*:\s*\*?([^\n*]+)/i);
  const ptMatch = cleanDraft.match(
    /(?:primary text|nội dung|caption)[^:\n]*:\s*\*?([^\n]+)/i
  );

  // Làm sạch tiêu đề thẻ việc (bỏ tiền tố [Ảnh AI 9:16] hoặc ký tự tiếng Trung nếu có)
  const cleanTaskTitle = (task.title || "")
    .replace(/^\[.*?\]\s*/, "")
    .replace(/[\u4e00-\u9fff]+/g, "")
    .trim();

  const rawHeadline = (
    hlMatch?.[1] ||
    (cleanTaskTitle ? `${project.name} — ${cleanTaskTitle}` : project.name)
  )
    .replace(/["#*`]/g, "")
    .replace(/\s+/g, " ")
    .trim();

  const rawBody = (
    ptMatch?.[1] ||
    project.keyMessage ||
    `Trải nghiệm ngay ${project.name} (${project.industry}) — Tải miễn phí nhận gói quà Tân thủ!`
  )
    .replace(/["#*`]/g, "")
    .replace(/\.+!/g, "!")
    .replace(/\s+/g, " ")
    .trim();

  const maxHl = platform === "GOOGLE_UAC" ? 30 : 40;
  const maxBody =
    platform === "TIKTOK" ? 100 : platform === "GOOGLE_UAC" ? 90 : 280;

  const headline =
    rawHeadline.length > maxHl
      ? rawHeadline.slice(0, maxHl - 1).trim() + "…"
      : rawHeadline;
  const primaryText =
    rawBody.length > maxBody
      ? rawBody.slice(0, maxBody - 1).trim() + "…"
      : rawBody;
  const shortDesc = project.keyMessage
    .replace(/\.+!/g, "!")
    .slice(0, 29)
    .trim();

  return { headline, primaryText, shortDesc };
}

export function buildAdCampaignPlan(
  project: ProjectDTO,
  selectedTasks: KanbanTaskDTO[],
  cfg: CampaignSetupConfig
): BuiltCampaignPlan {
  const dateTag = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const gameCode = slugifyAscii(project.name).toUpperCase().slice(0, 16);
  const objShort =
    cfg.objective === "APP_INSTALLS"
      ? "MAI_CPI"
      : cfg.objective === "AEO_PURCHASE"
      ? "AEO_IAP"
      : "VO_tROAS";

  const campaignName = `${cfg.platform}_${gameCode}_${cfg.countries.replace(
    /[^A-Z]/gi,
    ""
  )}_${cfg.os}_${objShort}_${dateTag}`;

  const baseStore =
    cfg.storeUrl.trim() ||
    project.androidStoreUrl ||
    project.iosStoreUrl ||
    `https://play.google.com/store/apps/details?id=com.game.${slugifyAscii(
      project.slug
    ).toLowerCase()}`;

  const utmSource =
    cfg.platform === "META"
      ? "facebook_ads"
      : cfg.platform === "TIKTOK"
      ? "tiktok_ads"
      : "google_uac";

  const adSetTemplates = [
    {
      code: "AS01_Broad_AutoML",
      share: 0.5,
      targeting: `${cfg.countries} · Tuổi ${cfg.ageMin}-${cfg.ageMax} · OS: ${cfg.os} · Mở rộng Broad (Thuật toán tự tối ưu)`,
    },
    {
      code: "AS02_CoreGamers_Genre",
      share: 0.3,
      targeting: `${cfg.countries} · Tuổi ${cfg.ageMin}-${cfg.ageMax} · Sở thích: Mobile Gaming, ${project.industry.slice(
        0,
        28
      )}`,
    },
    {
      code: "AS03_LAL2Pct_WhalePayers",
      share: 0.2,
      targeting: `${cfg.countries} · Lookalike 2% Tệp Nạp IAP & Giữ chân D7 cao`,
    },
  ];

  const optLabel =
    cfg.objective === "APP_INSTALLS"
      ? "Tối ưu Cài đặt Game (App Installs - CPI)"
      : cfg.objective === "AEO_PURCHASE"
      ? "Tối ưu Sự kiện Nạp trong Game (In-App Purchase AEO)"
      : "Tối ưu Giá trị Hoàn vốn D7 (Value / tROAS)";

  const tasksToUse =
    selectedTasks.length > 0 ? selectedTasks : project.tasks.slice(0, 3);

  const adSets: BuiltAdSet[] = adSetTemplates.map((tpl) => {
    const adSetName = `${tpl.code}_${cfg.countries.replace(/,/g, "-")}_${cfg.os}`;
    const budgetShare = Math.round(cfg.dailyBudget * tpl.share * 100) / 100;

    const ads: BuiltAdItem[] = tasksToUse.map((t, idx) => {
      const adName = `AD0${idx + 1}_${slugifyAscii(t.title).slice(0, 26)}`;
      const { headline, primaryText, shortDesc } = extractCleanAdCopy(
        t,
        project,
        cfg.platform
      );
      const sep = baseStore.includes("?") ? "&" : "?";
      const finalTrackingUrl = `${baseStore}${sep}utm_source=${utmSource}&utm_medium=paid_ua&utm_campaign=${encodeURIComponent(
        campaignName
      )}&utm_term=${encodeURIComponent(adSetName)}&utm_content=${encodeURIComponent(
        adName
      )}`;

      const imageFileName = t.imageUrl
        ? t.imageUrl.split("/").pop()?.split("?")[0] || `${adName}.png`
        : `${adName}.mp4`;

      return {
        taskId: t.id,
        adName,
        headline,
        primaryText,
        shortDesc,
        cta:
          cfg.platform === "TIKTOK"
            ? "Play Game"
            : cfg.platform === "META"
            ? "INSTALL_MOBILE_APP"
            : "Install",
        finalTrackingUrl,
        imageUrl: t.imageUrl,
        imageFileName,
      };
    });

    return {
      adSetName,
      targetingSummary: tpl.targeting,
      dailyBudgetShare: budgetShare,
      optimizationGoal: optLabel,
      ads,
    };
  });

  return {
    campaignName,
    platform: cfg.platform,
    objectiveLabel: optLabel,
    totalDailyBudget: cfg.dailyBudget,
    currency: cfg.currency,
    targetCpi: cfg.targetCpi,
    adSets,
  };
}

function csvCell(v: string | number): string {
  const s = String(v ?? "");
  return `"${s.replace(/"/g, '""')}"`;
}

function triggerCsvDownload(filename: string, headers: string[], rows: (string | number)[][]) {
  const content =
    "\uFEFF" +
    [headers.map(csvCell).join(","), ...rows.map((r) => r.map(csvCell).join(","))].join(
      "\r\n"
    );
  const blob = new Blob([content], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/** Xuất file CSV mẫu báo cáo số liệu để người dùng điền hoặc đối chiếu cấu trúc */
export function downloadSampleAdsReportCSV() {
  const headers = [
    "Date",
    "Channel",
    "Impressions",
    "Video Views",
    "Installs",
    "CTR",
    "Spend",
  ];
  const rows = [
    ["2026-12-11", "TikTok Game Ads", 84500, 56200, 1690, 4.85, 912.6],
    ["2026-12-11", "Meta Reels", 62000, 39400, 1085, 3.72, 694.4],
    ["2026-12-11", "Google UAC", 71000, 46800, 1340, 4.15, 777.2],
    ["2026-12-12", "TikTok Game Ads", 96200, 65400, 1980, 5.12, 1029.6],
    ["2026-12-12", "Meta Reels", 68400, 44100, 1210, 3.94, 750.2],
    ["2026-12-12", "Google UAC", 79500, 52900, 1520, 4.32, 851.2],
  ];
  triggerCsvDownload("mau-bao-cao-so-lieu-ads-that.csv", headers, rows);
}

/** Xuất file Bulk Import chuẩn Meta / Facebook Ads Manager */
export function exportMetaAdsBulkCSV(
  plan: BuiltCampaignPlan,
  cfg: CampaignSetupConfig
) {
  const headers = [
    "Campaign Name",
    "Campaign Status",
    "Campaign Objective",
    "Campaign Daily Budget",
    "Ad Set Name",
    "Ad Set Run Status",
    "Optimization Goal",
    "Billing Event",
    "Bid Amount",
    "Countries",
    "Age Min",
    "Age Max",
    "User OS",
    "Ad Name",
    "Ad Status",
    "Title",
    "Body",
    "Link Description",
    "Website URL",
    "Call to Action",
    "Image File Name",
  ];

  const rows: (string | number)[][] = [];
  for (const as of plan.adSets) {
    for (const ad of as.ads) {
      rows.push([
        plan.campaignName,
        "PAUSED",
        "OUTCOME_APP_PROMOTION",
        plan.totalDailyBudget,
        as.adSetName,
        "PAUSED",
        cfg.objective === "APP_INSTALLS" ? "APP_INSTALLS" : "OFFSITE_CONVERSIONS",
        "IMPRESSIONS",
        cfg.targetCpi,
        cfg.countries,
        cfg.ageMin,
        cfg.ageMax,
        cfg.os === "ALL" ? "iOS,Android" : cfg.os,
        ad.adName,
        "PAUSED",
        ad.headline,
        ad.primaryText,
        ad.shortDesc,
        ad.finalTrackingUrl,
        ad.cta,
        ad.imageFileName,
      ]);
    }
  }
  triggerCsvDownload(`meta-ads-bulk-import-${plan.campaignName}.csv`, headers, rows);
}

/** Xuất file Bulk Import chuẩn TikTok Ads Manager */
export function exportTikTokAdsBulkCSV(
  plan: BuiltCampaignPlan,
  cfg: CampaignSetupConfig
) {
  const headers = [
    "Campaign Name",
    "Campaign Status",
    "Advertising Objective",
    "Campaign Budget Mode",
    "Campaign Budget",
    "Ad Group Name",
    "Placement Type",
    "Location",
    "Age",
    "Operating System",
    "Optimization Goal",
    "Bid Strategy",
    "Bid",
    "Ad Name",
    "Ad Text",
    "Call to Action",
    "Landing Page URL",
    "Media File Name",
  ];

  const rows: (string | number)[][] = [];
  for (const as of plan.adSets) {
    for (const ad of as.ads) {
      rows.push([
        plan.campaignName,
        "Disable",
        "App Promotion",
        "Daily Budget",
        plan.totalDailyBudget,
        as.adSetName,
        "Automatic",
        cfg.countries,
        `${cfg.ageMin}-${cfg.ageMax}`,
        cfg.os === "ALL" ? "Android,iOS" : cfg.os,
        cfg.objective === "APP_INSTALLS" ? "Install" : "In-App Event",
        "Cost Cap",
        cfg.targetCpi,
        ad.adName,
        ad.primaryText.slice(0, 100),
        "Play Game",
        ad.finalTrackingUrl,
        ad.imageFileName,
      ]);
    }
  }
  triggerCsvDownload(`tiktok-ads-bulk-import-${plan.campaignName}.csv`, headers, rows);
}

/** Xuất file Bulk Import chuẩn Google Ads Editor (App Campaigns - UAC) */
export function exportGoogleUACBulkCSV(
  plan: BuiltCampaignPlan,
  cfg: CampaignSetupConfig
) {
  const headers = [
    "Campaign",
    "Campaign Status",
    "Campaign Type",
    "Campaign Subtype",
    "Budget",
    "Bid Strategy Type",
    "Target CPA",
    "Location",
    "Ad Group",
    "Ad Group Status",
    "Headline 1",
    "Headline 2",
    "Headline 3",
    "Description 1",
    "Description 2",
    "Final URL",
  ];

  const rows: (string | number)[][] = [];
  for (const as of plan.adSets) {
    const h1 = as.ads[0]?.headline.slice(0, 30) || "Tải Game Miễn Phí";
    const h2 = as.ads[1]?.headline.slice(0, 30) || "Nhận Ngay 100 Vé Quay SSR";
    const h3 = as.ads[2]?.headline.slice(0, 30) || "Đồ Họa 3D Đỉnh Cao";
    const d1 = as.ads[0]?.primaryText.slice(0, 90) || plan.objectiveLabel;
    const d2 = as.ads[1]?.primaryText.slice(0, 90) || "Nhập Giftcode Tân Thủ chiến ngay!";
    const url = as.ads[0]?.finalTrackingUrl || cfg.storeUrl;

    rows.push([
      plan.campaignName,
      "Paused",
      "App",
      "App install",
      as.dailyBudgetShare,
      "Target CPA",
      cfg.targetCpi,
      cfg.countries,
      as.adSetName,
      "Enabled",
      h1,
      h2,
      h3,
      d1,
      d2,
      url,
    ]);
  }
  triggerCsvDownload(`google-uac-editor-import-${plan.campaignName}.csv`, headers, rows);
}
