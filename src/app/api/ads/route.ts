import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  fetchMetaAdsLiveInsights,
  fetchTikTokAdsLiveReport,
  NormalizedAdRow,
  parseAdsManagerCSV,
  saveRealMetricsToProject,
} from "@/lib/ads-data-ingestor";
import { getFullProject } from "@/lib/sync";

export async function POST(req: Request) {
  try {
    const contentType = req.headers.get("content-type") || "";

    // 1. Nạp File Báo Cáo .CSV / .TSV thật tải từ Meta / TikTok / Google Ads Manager
    if (contentType.includes("multipart/form-data")) {
      const fd = await req.formData();
      const projectId = String(fd.get("projectId") || "").trim();
      const defaultChannel = String(
        fd.get("defaultChannel") || "Meta Reels"
      ).trim();
      const wipeDemoFirst = fd.get("wipeDemoFirst") !== "false";
      const file = fd.get("file") as File | null;

      if (!projectId || !file) {
        return NextResponse.json(
          { error: "Vui lòng chọn file .CSV báo cáo quảng cáo." },
          { status: 400 }
        );
      }

      const csvText = await file.text();
      const rows = parseAdsManagerCSV(csvText, defaultChannel);
      if (rows.length === 0) {
        return NextResponse.json(
          {
            error:
              "Không tìm thấy dòng số liệu hợp lệ trong file CSV. Hãy kiểm tra lại cột Impressions / Clicks / Installs / Spend.",
          },
          { status: 400 }
        );
      }

      await saveRealMetricsToProject({
        db: prisma,
        projectId,
        rows,
        sourceTag: "CSV_IMPORT",
        wipeDemoFirst,
      });

      const project = await getFullProject(prisma, projectId);
      return NextResponse.json({
        ok: true,
        importedRows: rows.length,
        project,
      });
    }

    // 2. Xử lý các tác vụ JSON: Xóa số liệu giả | Lưu cấu hình & Đồng bộ Meta / TikTok / Google Sheet | Bắn Webhook
    const body = await req.json();
    const action = String(body.action || "");
    const projectId = String(body.projectId || "").trim();

    if (!projectId) {
      return NextResponse.json({ error: "Thiếu projectId." }, { status: 400 });
    }

    // 2A. Xóa sạch 100% số liệu giả / demo
    if (action === "clear_demo") {
      await prisma.analyticsMetric.deleteMany({ where: { projectId } });
      await prisma.project.update({
        where: { id: projectId },
        data: {
          dataSource: "CLEAN_EMPTY",
          riskReason: null,
        },
      });
      const project = await getFullProject(prisma, projectId);
      return NextResponse.json({ ok: true, project });
    }

    // 2B. Lưu link Store iOS / Android của dự án phục vụ gắn UTM Set Camp
    if (action === "save_store_urls") {
      await prisma.project.update({
        where: { id: projectId },
        data: {
          iosStoreUrl: body.iosStoreUrl ? String(body.iosStoreUrl).trim() : null,
          androidStoreUrl: body.androidStoreUrl
            ? String(body.androidStoreUrl).trim()
            : null,
        },
      });
      const project = await getFullProject(prisma, projectId);
      return NextResponse.json({ ok: true, project });
    }

    // 2C. Lưu & Đồng bộ Trực tiếp từ Meta Marketing API / TikTok Business API / Google Sheets CSV
    if (action === "connect_and_sync") {
      const platform = String(body.platform || "").toUpperCase(); // META | TIKTOK | GOOGLE_SHEET | WEBHOOK
      const accountId = String(body.accountId || "").trim();
      const rawToken = String(body.accessToken || "").trim();
      const syncUrl = String(body.syncUrl || "").trim();

      const existingConn = await prisma.adConnection.findUnique({
        where: { projectId_platform: { projectId, platform } },
      });
      const effectiveToken =
        rawToken && !rawToken.includes("••••")
          ? rawToken
          : existingConn?.accessToken || "";

      const upserted = await prisma.adConnection.upsert({
        where: { projectId_platform: { projectId, platform } },
        create: {
          projectId,
          platform,
          accountId,
          accessToken: effectiveToken,
          syncUrl,
          status: "CONNECTED",
        },
        update: {
          accountId,
          accessToken: effectiveToken,
          syncUrl,
        },
      });

      if (platform === "WEBHOOK") {
        await prisma.adConnection.update({
          where: { id: upserted.id },
          data: {
            status: syncUrl ? "CONNECTED" : "DISCONNECTED",
            lastSyncNote: "Đã lưu Webhook n8n / Make.com sẵn sàng đẩy gói Campaign.",
          },
        });
        const project = await getFullProject(prisma, projectId);
        return NextResponse.json({ ok: true, project });
      }

      try {
        let liveRows: NormalizedAdRow[] = [];
        if (platform === "META") {
          if (!accountId || !effectiveToken) {
            throw new Error("Vui lòng nhập đủ Ad Account ID (act_...) và Meta Access Token.");
          }
          liveRows = await fetchMetaAdsLiveInsights(accountId, effectiveToken);
        } else if (platform === "TIKTOK") {
          if (!accountId || !effectiveToken) {
            throw new Error("Vui lòng nhập đủ TikTok Advertiser ID và Access-Token.");
          }
          liveRows = await fetchTikTokAdsLiveReport(accountId, effectiveToken);
        } else if (platform === "GOOGLE_SHEET") {
          if (!syncUrl.startsWith("http")) {
            throw new Error("Vui lòng dán đường dẫn CSV công khai của Google Sheets (.../export?format=csv).");
          }
          const sheetRes = await fetch(syncUrl, {
            signal: AbortSignal.timeout(12000),
          });
          if (!sheetRes.ok) {
            throw new Error(`Không tải được Google Sheet CSV (HTTP ${sheetRes.status}).`);
          }
          const csvText = await sheetRes.text();
          liveRows = parseAdsManagerCSV(csvText, "Google UAC");
        }

        const nowLabel = new Date().toLocaleString("vi-VN");
        if (liveRows.length > 0) {
          await saveRealMetricsToProject({
            db: prisma,
            projectId,
            rows: liveRows,
            sourceTag:
              platform === "META"
                ? "META_API"
                : platform === "TIKTOK"
                ? "TIKTOK_API"
                : "GOOGLE_SHEET",
            wipeDemoFirst: true,
          });
        }

        await prisma.adConnection.update({
          where: { id: upserted.id },
          data: {
            status: "CONNECTED",
            lastSyncedAt: nowLabel,
            lastSyncNote:
              liveRows.length > 0
                ? `Đồng bộ thành công ${liveRows.length} dòng số liệu thật lúc ${nowLabel}.`
                : `Kết nối hợp lệ lúc ${nowLabel} (Tài khoản chưa có phát sinh hiển thị trong 7 ngày qua).`,
          },
        });

        const project = await getFullProject(prisma, projectId);
        return NextResponse.json({
          ok: true,
          syncedRows: liveRows.length,
          project,
        });
      } catch (syncErr: any) {
        await prisma.adConnection.update({
          where: { id: upserted.id },
          data: {
            status: "ERROR",
            lastSyncNote: syncErr?.message || "Lỗi đồng bộ API",
          },
        });
        return NextResponse.json(
          { error: syncErr?.message || "Lỗi kết nối API quảng cáo." },
          { status: 400 }
        );
      }
    }

    // 2D. Bắn gói Campaign đã dựng sang Webhook n8n / Make.com để tự động hóa
    if (action === "push_webhook") {
      const conn = await prisma.adConnection.findUnique({
        where: { projectId_platform: { projectId, platform: "WEBHOOK" } },
      });
      const webhookUrl = String(body.webhookUrl || conn?.syncUrl || "").trim();
      if (!webhookUrl.startsWith("http")) {
        return NextResponse.json(
          { error: "Vui lòng nhập URL Webhook (n8n / Make.com / Zapier)." },
          { status: 400 }
        );
      }

      const whRes = await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body.campaignPayload || {}),
        signal: AbortSignal.timeout(12000),
      });

      if (!whRes.ok) {
        return NextResponse.json(
          { error: `Webhook trả về mã HTTP ${whRes.status}.` },
          { status: 400 }
        );
      }

      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Action không hợp lệ." }, { status: 400 });
  } catch (error: any) {
    console.error("POST /api/ads error:", error);
    return NextResponse.json(
      { error: error?.message || "Lỗi xử lý dữ liệu quảng cáo." },
      { status: 500 }
    );
  }
}
