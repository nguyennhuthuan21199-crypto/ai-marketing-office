"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  CheckCircle2,
  DollarSign,
  Download,
  Eye,
  Globe,
  PlugZap,
  ShieldAlert,
  TrendingUp,
  Users,
} from "lucide-react";
import { AnalyticsMetricDTO } from "@/types/office";

interface AnalyticsTabProps {
  metrics: AnalyticsMetricDTO[];
  healthScore: number;
  projectName: string;
  dataSource?: string;
  onOpenRealConnections?: () => void;
}

type MetricType = "reach" | "views" | "engagement" | "er";

const UA_CHANNELS = [
  "TikTok Game Ads",
  "Meta Reels",
  "Google UAC",
  "App Store / Play",
] as const;

const CHANNEL_COLORS: Record<string, string> = {
  "TikTok Game Ads": "#06b6d4",
  "Meta Reels": "#2563eb",
  "Google UAC": "#ea580c",
  "App Store / Play": "#059669",
};

const METRIC_LABELS: Record<MetricType, string> = {
  reach: "Lượt Hiển Thị Quảng Cáo (Impressions)",
  views: "Lượt Xem Video Ads 3s+ (Video Views)",
  engagement: "Lượt Cài Đặt Game (Installs)",
  er: "Tỷ lệ CTR / Store CVR (%)",
};

export function AnalyticsTab({
  metrics,
  healthScore,
  projectName,
  dataSource = "DEMO",
  onOpenRealConnections,
}: AnalyticsTabProps) {
  const [mounted, setMounted] = useState(false);
  const [activeMetric, setActiveMetric] = useState<MetricType>("engagement");
  const [d7ArpuUsd, setD7ArpuUsd] = useState<number>(0.42);

  useEffect(() => {
    setMounted(true);
  }, []);

  const dailyChartData = useMemo(() => {
    const byDay = new Map<
      number,
      { dateLabel: string; dayOrder: number } & Record<string, number | string>
    >();

    for (const m of metrics) {
      if (!byDay.has(m.dayOrder)) {
        byDay.set(m.dayOrder, {
          dateLabel: m.dateLabel,
          dayOrder: m.dayOrder,
        });
      }
      const entry = byDay.get(m.dayOrder)!;
      entry[m.channel] = m[activeMetric];
    }

    return Array.from(byDay.values()).sort((a, b) => a.dayOrder - b.dayOrder);
  }, [metrics, activeMetric]);

  const channelSummaries = useMemo(() => {
    return UA_CHANNELS.map((ch) => {
      const items = metrics.filter((m) => m.channel === ch);
      const totalReach = items.reduce((s, i) => s + i.reach, 0);
      const totalViews = items.reduce((s, i) => s + i.views, 0);
      const totalInstalls = items.reduce((s, i) => s + i.engagement, 0);
      const totalSpend = items.reduce((s, i) => s + (i.spend || 0), 0);
      const avgCpi =
        totalSpend > 0 && totalInstalls > 0
          ? Number((totalSpend / totalInstalls).toFixed(2))
          : 0;
      const avgEr =
        items.length > 0
          ? Number(
              (
                items.reduce((s, i) => s + i.er, 0) / items.length
              ).toFixed(2)
            )
          : 0;

      const sorted = [...items].sort((a, b) => a.dayOrder - b.dayOrder);
      const first = sorted[0]?.engagement || 1;
      const last = sorted[sorted.length - 1]?.engagement || first;
      const deltaPct = Math.round(((last - first) / first) * 100);

      return {
        channel: ch,
        totalReach,
        totalViews,
        totalInstalls,
        totalSpend,
        avgCpi,
        avgEr,
        deltaPct,
      };
    });
  }, [metrics]);

  const grandImpressions = channelSummaries.reduce(
    (s, c) => s + c.totalReach,
    0
  );
  const grandViews = channelSummaries.reduce((s, c) => s + c.totalViews, 0);
  const grandInstalls = channelSummaries.reduce(
    (s, c) => s + c.totalInstalls,
    0
  );
  const grandSpend = channelSummaries.reduce((s, c) => s + c.totalSpend, 0);
  const grandCpi =
    grandSpend > 0 && grandInstalls > 0
      ? (grandSpend / grandInstalls).toFixed(2)
      : null;
  const estD7Revenue = grandInstalls * d7ArpuUsd;
  const realD7RoasPct =
    grandSpend > 0 ? ((estD7Revenue / grandSpend) * 100).toFixed(1) : null;
  const ipm =
    grandImpressions > 0
      ? ((grandInstalls / grandImpressions) * 1000).toFixed(1)
      : "0.0";
  const isDemo = !dataSource || dataSource === "DEMO";

  return (
    <div className="space-y-5">
      {/* Banner Minh bạch Nguồn Số liệu (Demo vs Thật 100%) */}
      <div
        className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 shadow-sm ${
          isDemo
            ? "border-amber-300 bg-amber-50 text-amber-950"
            : "border-emerald-300 bg-emerald-50 text-emerald-950"
        }`}
      >
        <div className="flex items-center gap-2.5 text-xs">
          {isDemo ? (
            <>
              <ShieldAlert className="h-5 w-5 shrink-0 text-amber-600" />
              <div>
                <div className="font-extrabold">
                  Đang hiển thị Số liệu Mẫu (Demo) để minh họa giao diện
                </div>
                <div className="text-amber-800">
                  Bạn có thể xóa sạch số giả, kết nối trực tiếp Meta/TikTok Marketing API hoặc nạp file .CSV báo cáo thật từ Ads Manager.
                </div>
              </div>
            </>
          ) : (
            <>
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
              <div>
                <div className="font-extrabold">
                  Chế độ 100% Số Liệu Thật — Nguồn: {dataSource}
                </div>
                <div className="text-emerald-800">
                  {metrics.length === 0
                    ? "Đã xóa sạch toàn bộ số liệu giả. Hãy kết nối API hoặc tải file .CSV báo cáo từ Ads Manager lên!"
                    : `Đang hiển thị ${metrics.length} bản ghi số liệu quảng cáo thực tế của bạn.`}
                </div>
              </div>
            </>
          )}
        </div>

        {onOpenRealConnections && (
          <button
            type="button"
            onClick={onOpenRealConnections}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white shadow hover:bg-indigo-600"
          >
            <PlugZap className="h-3.5 w-3.5" />
            {isDemo
              ? "Tắt Số Giả & Kết Nối Số Liệu Thật →"
              : "Quản Lý Nguồn API / Nạp Thêm CSV →"}
          </button>
        )}
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Tổng Lượt Cài Đặt (7 ngày)</span>
            <Download className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">
            {grandInstalls.toLocaleString("vi-VN")} Installs
          </div>
          <p className="mt-1 text-xs text-slate-500">
            IPM trung bình: <strong>{ipm}</strong> cài đặt / 1k hiển thị
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Tổng Impressions (7 ngày)</span>
            <Users className="h-4 w-4 text-blue-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">
            {grandImpressions.toLocaleString("vi-VN")}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Độ phủ UA 4 kênh của {projectName}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Lượt Xem Video Ads 3s+</span>
            <Eye className="h-4 w-4 text-indigo-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">
            {grandViews.toLocaleString("vi-VN")}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Thumbstop Hook 3s đa nền tảng
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>
              {grandSpend > 0
                ? "Tổng Chi Tiêu & CPI Thật"
                : "Điểm Sức Khỏe UA & ROAS"}
            </span>
            {grandSpend > 0 ? (
              <DollarSign className="h-4 w-4 text-emerald-600" />
            ) : (
              <TrendingUp className="h-4 w-4 text-emerald-600" />
            )}
          </div>
          {grandSpend > 0 ? (
            <>
              <div className="mt-2 text-2xl font-bold text-slate-900">
                ${grandSpend.toLocaleString("vi-VN")}
              </div>
              <p className="mt-1 text-xs text-slate-500">
                CPI thực tế: <strong className="text-emerald-700">${grandCpi}</strong> · Điểm UA: <strong>{healthScore}/100</strong>
              </p>
            </>
          ) : (
            <>
              <div className="mt-2 flex items-baseline gap-2">
                <span
                  className={`text-2xl font-bold ${
                    healthScore >= 75 ? "text-emerald-600" : "text-amber-600"
                  }`}
                >
                  {healthScore}/100
                </span>
                <span className="text-xs font-medium text-slate-500">
                  {healthScore >= 75
                    ? "CPI & ROAS vượt chuẩn"
                    : "Cảnh báo Creative Fatigue"}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Đo bởi Phòng Telemetry & ROAS
              </p>
            </>
          )}
        </div>

        <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold text-indigo-900">
            <span>ROAS D7 & Thu Hồi Vốn</span>
            <TrendingUp className="h-4 w-4 text-indigo-600" />
          </div>
          <div className="mt-1.5 text-2xl font-extrabold text-indigo-700">
            {realD7RoasPct ? `${realD7RoasPct}%` : "Chờ Spend thật"}
          </div>
          <div className="mt-1.5 flex items-center justify-between gap-1 text-[11px] text-slate-600">
            <span>ARPU D7 ($/user):</span>
            <input
              type="number"
              step="0.05"
              min="0"
              value={d7ArpuUsd}
              onChange={(e) => setD7ArpuUsd(Math.max(0, Number(e.target.value)))}
              className="w-16 rounded border border-indigo-300 bg-white px-1.5 py-0.5 text-right text-xs font-bold text-slate-900"
            />
          </div>
        </div>
      </div>

      {/* 4 Game UA Channel Cards */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        {channelSummaries.map((c) => (
          <div
            key={c.channel}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span
                  className="h-3 w-3 rounded-full"
                  style={{ backgroundColor: CHANNEL_COLORS[c.channel] }}
                />
                <h3 className="text-sm font-bold text-slate-900">
                  {c.channel}
                </h3>
              </div>
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                  c.deltaPct >= 0
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-rose-50 text-rose-700"
                }`}
              >
                {c.deltaPct >= 0 ? `+${c.deltaPct}%` : `${c.deltaPct}%`}
              </span>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-lg bg-slate-50 p-2">
                <div className="text-slate-500">Installs</div>
                <div className="font-bold text-emerald-700">
                  {c.totalInstalls.toLocaleString("vi-VN")}
                </div>
              </div>
              <div className="rounded-lg bg-slate-50 p-2">
                <div className="text-slate-500">
                  {c.channel === "App Store / Play" ? "CVR TB" : "CTR TB"}
                </div>
                <div className="font-bold text-indigo-600">{c.avgEr}%</div>
              </div>
              <div className="rounded-lg bg-slate-50 p-2">
                <div className="text-slate-500">Impressions</div>
                <div className="font-bold text-slate-900">
                  {c.totalReach.toLocaleString("vi-VN")}
                </div>
              </div>
              <div className="rounded-lg bg-slate-50 p-2">
                <div className="text-slate-500">Video Views</div>
                <div className="font-bold text-slate-900">
                  {c.totalViews.toLocaleString("vi-VN")}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Main Recharts */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Telemetry 7 Ngày Qua ({METRIC_LABELS[activeMetric]})
              </h3>
              <p className="text-xs text-slate-500">
                So sánh TikTok Game Ads, Meta Reels, Google UAC & App Store / Play
              </p>
            </div>
            <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1 text-xs">
              {(["engagement", "reach", "views", "er"] as MetricType[]).map(
                (mKey) => (
                  <button
                    key={mKey}
                    type="button"
                    onClick={() => setActiveMetric(mKey)}
                    className={`rounded-md px-2.5 py-1 font-semibold transition ${
                      activeMetric === mKey
                        ? "bg-white text-indigo-700 shadow-sm"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {mKey === "engagement"
                      ? "Installs"
                      : mKey === "reach"
                      ? "Impressions"
                      : mKey === "views"
                      ? "Video Views"
                      : "CTR / CVR %"}
                  </button>
                )
              )}
            </div>
          </div>

          <div className="h-80 w-full min-w-0">
            {mounted ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={dailyChartData}
                  margin={{ top: 10, right: 16, left: 0, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    dataKey="dateLabel"
                    tick={{ fontSize: 12, fill: "#64748b" }}
                  />
                  <YAxis tick={{ fontSize: 12, fill: "#64748b" }} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: "12px",
                      borderColor: "#e2e8f0",
                      fontSize: "12px",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                  {UA_CHANNELS.map((ch) => (
                    <Area
                      key={ch}
                      type="monotone"
                      dataKey={ch}
                      name={ch}
                      stroke={CHANNEL_COLORS[ch]}
                      fill={CHANNEL_COLORS[ch]}
                      fillOpacity={0.14}
                      strokeWidth={2.3}
                    />
                  ))}
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-slate-400">
                Đang tải biểu đồ Telemetry...
              </div>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-slate-900">
              Đối Chiếu Lượt Cài Đặt (Installs) Theo Nguồn UA
            </h3>
            <p className="text-xs text-slate-500">
              Tổng cài đặt 7 ngày qua theo từng kênh quảng bá Game
            </p>
          </div>

          <div className="h-80 w-full min-w-0">
            {mounted ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={channelSummaries}
                  margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    dataKey="channel"
                    tick={{ fontSize: 10, fill: "#64748b" }}
                  />
                  <YAxis tick={{ fontSize: 12, fill: "#64748b" }} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: "12px",
                      borderColor: "#e2e8f0",
                      fontSize: "12px",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                  <Bar
                    dataKey="totalInstalls"
                    name="Lượt Cài Đặt (Installs)"
                    fill="#10b981"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-slate-400">
                Đang tải biểu đồ cột...
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-3.5">
          <Globe className="h-4 w-4 text-indigo-600" />
          <h3 className="text-sm font-bold text-slate-900">
            Sổ Cái Telemetry UA Chi Tiết 7 Ngày
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Ngày</th>
                <th className="px-4 py-2.5 font-semibold">Kênh Game UA</th>
                <th className="px-4 py-2.5 text-right font-semibold">
                  Impressions
                </th>
                <th className="px-4 py-2.5 text-right font-semibold">
                  Video Views 3s+
                </th>
                <th className="px-4 py-2.5 text-right font-semibold">
                  Installs
                </th>
                <th className="px-4 py-2.5 text-right font-semibold">
                  CTR / Store CVR
                </th>
                <th className="px-4 py-2.5 text-right font-semibold">
                  Spend
                </th>
                <th className="px-4 py-2.5 text-right font-semibold">
                  CPI
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {metrics.map((m) => (
                <tr key={m.id} className="hover:bg-slate-50/80">
                  <td className="px-4 py-2 font-medium text-slate-700">
                    {m.dateLabel}
                  </td>
                  <td className="px-4 py-2 font-semibold text-slate-900">
                    {m.channel}
                  </td>
                  <td className="px-4 py-2 text-right text-slate-700">
                    {m.reach.toLocaleString("vi-VN")}
                  </td>
                  <td className="px-4 py-2 text-right text-slate-700">
                    {m.views.toLocaleString("vi-VN")}
                  </td>
                  <td className="px-4 py-2 text-right font-bold text-emerald-700">
                    {m.engagement.toLocaleString("vi-VN")}
                  </td>
                  <td className="px-4 py-2 text-right font-semibold text-indigo-600">
                    {m.er}%
                  </td>
                  <td className="px-4 py-2 text-right text-slate-700">
                    {m.spend > 0 ? `$${m.spend.toLocaleString("vi-VN")}` : "—"}
                  </td>
                  <td className="px-4 py-2 text-right font-semibold text-emerald-700">
                    {m.cpi > 0 ? `$${m.cpi}` : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
