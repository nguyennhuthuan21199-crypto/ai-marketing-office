"use client";

import React, { useEffect, useState } from "react";
import {
  BookmarkPlus,
  ExternalLink,
  Play,
  Search,
  Sparkles,
  Star,
  Swords,
  Trash2,
  X,
} from "lucide-react";
import { ProjectDTO } from "@/types/office";
import type { LiveCompetitorResult } from "@/lib/competitor-spy";
import type {
  SocialCreativeItem,
  SocialPlatformKey,
} from "@/lib/social-creative-spy";

type ResearchChannelTab =
  | "ALL_SOCIAL"
  | "FACEBOOK"
  | "TIKTOK"
  | "GOOGLE"
  | "HUABAN"
  | "BAIDU"
  | "STORES";

interface CompetitorSpyTabProps {
  project: ProjectDTO;
  onSaveCompetitor: (comp: LiveCompetitorResult) => Promise<void>;
  onDeleteCompetitor: (compId: string) => Promise<void>;
  onProjectUpdated: (project: ProjectDTO) => void;
  onJumpToOfficeShelf: () => void;
  onShowToast: (msg: string) => void;
}

const CHANNEL_TABS: {
  key: ResearchChannelTab;
  label: string;
  badgeColor: string;
}[] = [
  {
    key: "ALL_SOCIAL",
    label: "🌐 Tất cả MXH & Art",
    badgeColor: "bg-indigo-600 text-white",
  },
  {
    key: "FACEBOOK",
    label: "📘 Facebook / Meta Ads",
    badgeColor: "bg-blue-600 text-white",
  },
  {
    key: "TIKTOK",
    label: "🎵 TikTok / Douyin Ads",
    badgeColor: "bg-slate-900 text-cyan-300",
  },
  {
    key: "GOOGLE",
    label: "🔍 Google (UAC & Play)",
    badgeColor: "bg-emerald-600 text-white",
  },
  {
    key: "HUABAN",
    label: "🌸 Huaban (花瓣网 UI/Art)",
    badgeColor: "bg-rose-500 text-white",
  },
  {
    key: "BAIDU",
    label: "🐾 Baidu (百度买量)",
    badgeColor: "bg-sky-600 text-white",
  },
  {
    key: "STORES",
    label: "📱 App Store & Steam",
    badgeColor: "bg-violet-600 text-white",
  },
];

const PLATFORM_BADGE_STYLE: Record<string, string> = {
  FACEBOOK: "bg-blue-600 text-white",
  TIKTOK: "bg-slate-950 text-cyan-300 border border-cyan-500/40",
  GOOGLE: "bg-emerald-600 text-white",
  HUABAN: "bg-rose-500 text-white",
  BAIDU: "bg-sky-600 text-white",
};

const QUICK_PRESETS = [
  { label: "Genshin Impact", q: "Genshin Impact" },
  { label: "Royal Match", q: "Royal Match" },
  { label: "Block Blast", q: "Block Blast" },
  { label: "🌸 Tiên Hiệp UI (Huaban)", q: "仙侠 手游 界面 UI", tab: "HUABAN" as ResearchChannelTab },
  { label: "🌸 Gacha Banner (Huaban)", q: "二次元 抽卡 宣传图", tab: "HUABAN" as ResearchChannelTab },
  { label: "🐾 SLG 买量海报 (Baidu)", q: "SLG 策略手游 买量海报", tab: "BAIDU" as ResearchChannelTab },
  { label: "Whiteout Survival", q: "Whiteout Survival" },
];

function inferCompetitorSearchFromGame(project: ProjectDTO): string {
  const txt = `${project.name} ${project.industry}`.toLowerCase();
  if (/3q|tam quốc|danh tướng/.test(txt)) return "Tam Quốc 3Q Mobile RPG";
  if (/kiếm hiệp|tiên hiệp|mmorpg|thiên kiếm/.test(txt))
    return "Kiếm Hiệp MMORPG Mobile";
  if (/puzzle|giải đố|xếp gạch|block/.test(txt)) return "Block Blast gameplay ad";
  if (/slg|chiến thuật|xây thành/.test(txt)) return "Whiteout Survival ad";
  if (/bắn súng|shooter|fps/.test(txt)) return "Mobile FPS Shooter gameplay ad";
  return `${project.industry.split(/[/(]/)[0].trim()} mobile game ad`;
}

export function CompetitorSpyTab({
  project,
  onSaveCompetitor,
  onDeleteCompetitor,
  onProjectUpdated,
  onJumpToOfficeShelf,
  onShowToast,
}: CompetitorSpyTabProps) {
  const defaultQuery = inferCompetitorSearchFromGame(project);

  const [activeChannel, setActiveChannel] =
    useState<ResearchChannelTab>("ALL_SOCIAL");
  const [query, setQuery] = useState(defaultQuery);
  const [searching, setSearching] = useState(false);
  const [socialItems, setSocialItems] = useState<SocialCreativeItem[]>([]);
  const [brokenIds, setBrokenIds] = useState<Record<string, boolean>>({});
  const [cloningItemId, setCloningItemId] = useState<string | null>(null);
  const [storeResults, setStoreResults] = useState<LiveCompetitorResult[]>([]);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const [activeVideoEmbed, setActiveVideoEmbed] = useState<{
    title: string;
    embedUrl: string;
  } | null>(null);

  useEffect(() => {
    const nextQ = inferCompetitorSearchFromGame(project);
    setQuery(nextQ);
    setBrokenIds({});
    void runSearch(nextQ, activeChannel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project.id]);

  const handleGenerateRealInspiredCreative = async (
    refTitle: string,
    platformLabel: string
  ) => {
    setCloningItemId(refTitle);
    onShowToast(
      `🎨 AI đang vẽ Ảnh Quảng Cáo Thật mới cho "${project.name}" học theo bố cục ${platformLabel}...`
    );
    try {
      const res = await fetch("/api/ai/auto-creatives", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: project.id,
          mode: "SINGLE_PROMPT",
          customTitle: `${project.name} — Phản công mẫu ${platformLabel}`,
          prompt: `Cảnh quảng cáo game mobile ${project.name} (${project.industry}) bố cục trung tâm bắt mắt lấy cảm hứng từ ${refTitle.slice(
            0,
            60
          )}, hiệu ứng ánh sáng điện ảnh tương phản cao`,
          styleKey: "CINEMATIC_3D",
          aspectRatio: "9:16",
        }),
      });
      const data = await res.json();
      if (res.ok && data.project) {
        onProjectUpdated(data.project);
        onShowToast(
          `✅ Đã vẽ xong Ảnh Thật mới cho "${project.name}"! Chuyển về Kệ Ảnh để bạn tải hoặc đóng chữ.`
        );
        onJumpToOfficeShelf();
      } else {
        onShowToast(data.error || "Không thể vẽ ảnh lúc này.");
      }
    } finally {
      setCloningItemId(null);
    }
  };

  const runSearch = async (
    qOverride?: string,
    tabOverride?: ResearchChannelTab
  ) => {
    const q = (qOverride ?? query).trim();
    const targetTab = tabOverride ?? activeChannel;
    if (!q) return;
    if (qOverride !== undefined) setQuery(qOverride);
    if (tabOverride !== undefined) setActiveChannel(tabOverride);

    setSearching(true);
    try {
      if (targetTab === "STORES") {
        const res = await fetch(
          `/api/competitors/search?q=${encodeURIComponent(q)}&store=ALL`
        );
        const data = await res.json();
        if (res.ok && Array.isArray(data.results)) {
          setStoreResults(data.results);
        }
      } else {
        const platformParam: "ALL" | SocialPlatformKey =
          targetTab === "ALL_SOCIAL" ? "ALL" : targetTab;
        const res = await fetch(
          `/api/competitors/social-search?q=${encodeURIComponent(
            q
          )}&platform=${platformParam}`
        );
        const data = await res.json();
        if (res.ok && Array.isArray(data.items)) {
          setSocialItems(data.items);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSearching(false);
    }
  };

  const handleTabSwitch = (nextTab: ResearchChannelTab) => {
    setActiveChannel(nextTab);
    runSearch(query, nextTab);
  };

  const handleSaveSocialItemToBoard = async (item: SocialCreativeItem) => {
    await onSaveCompetitor({
      store: item.platformLabel as any,
      externalId: item.id,
      title: item.title.slice(0, 90),
      developer: item.authorOrHost,
      iconUrl: item.imageUrl,
      headerUrl: item.imageUrl,
      screenshots: [item.imageUrl],
      rating: 4.8,
      ratingCount: 1000,
      genre: item.metricsLabel || item.platformLabel,
      price: item.platform,
      storeUrl: item.sourceUrl,
      aiAnalysis: item.aiHookInsight,
    });
  };

  const cleanKeyword = query.trim() || "mobile game";

  return (
    <div className="space-y-5">
      {/* Header & Multi-Platform Search Box */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              🕵️ Trung Tâm Research Đa Nền Tảng (Facebook · TikTok · Google · Huaban · Baidu · Store)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Quét trực tiếp Video Ads, Key Art买量, Game UI Moodboard (花瓣网 / 百度) và Screenshot Store thật (tốn 0 Token).
            </p>
          </div>

          {/* Direct External Ad Library Deep-Links */}
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <a
              href={`https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=ALL&q=${encodeURIComponent(
                cleanKeyword
              )}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 font-bold text-blue-700 hover:bg-blue-100"
            >
              Meta Ad Library
              <ExternalLink className="h-3 w-3" />
            </a>
            <a
              href={`https://www.tiktok.com/search?q=${encodeURIComponent(
                cleanKeyword + " game"
              )}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-900 px-2.5 py-1 font-bold text-cyan-300 hover:bg-slate-800"
            >
              TikTok Ads/Search
              <ExternalLink className="h-3 w-3" />
            </a>
            <a
              href={`https://adstransparency.google.com/?region=anywhere`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-bold text-emerald-700 hover:bg-emerald-100"
            >
              Google Ads Center
              <ExternalLink className="h-3 w-3" />
            </a>
            <a
              href={`https://huaban.com/search?q=${encodeURIComponent(
                cleanKeyword
              )}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 font-bold text-rose-700 hover:bg-rose-100"
            >
              Huaban 花瓣网
              <ExternalLink className="h-3 w-3" />
            </a>
            <a
              href={`https://image.baidu.com/search/index?tn=baiduimage&word=${encodeURIComponent(
                cleanKeyword + " 手游 宣传图"
              )}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 font-bold text-sky-700 hover:bg-sky-100"
            >
              Baidu 百度图片
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>

        {/* 7 Platform Selector Pills */}
        <div className="mt-4 flex flex-wrap items-center gap-1.5 border-b border-slate-100 pb-3.5">
          {CHANNEL_TABS.map((tab) => {
            const active = activeChannel === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => handleTabSwitch(tab.key)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  active
                    ? `${tab.badgeColor} shadow-sm`
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Search Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runSearch();
          }}
          className="mt-3.5 flex flex-col gap-2.5 sm:flex-row"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Nhập tên Game, thể loại hoặc từ khóa tiếng Trung/Anh/Việt (VD: Genshin Impact, 仙侠 UI, Royal Match...)"
              className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={searching}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-50"
          >
            <Search className="h-4 w-4" />
            {searching ? "Đang quét hình thật..." : "Quét Đa Nền Tảng"}
          </button>
        </form>

        {/* Quick Presets */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
          <span className="font-semibold text-slate-500">Gợi ý chuyên ngành:</span>
          {QUICK_PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => runSearch(p.q, p.tab ?? activeChannel)}
              className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* ===================================================================== */}
      {/* SOCIAL & ART PLATFORMS RESULTS (FB, TikTok, Google, Huaban, Baidu)     */}
      {/* ===================================================================== */}
      {activeChannel !== "STORES" && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">
              {searching
                ? "Đang tải hình ảnh & video quảng cáo thật từ các nền tảng..."
                : `Kết Quả Creative & Moodboard Thật (${socialItems.length} mẫu tìm thấy)`}
            </h3>
          </div>

          {socialItems.length === 0 && !searching ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
              Không tìm thấy mẫu nào cho từ khóa này. Hãy thử từ khóa tiếng Anh hoặc gợi ý phía trên.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {socialItems
                .filter((item) => !brokenIds[item.id])
                .map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:border-indigo-300 hover:shadow-md"
                >
                  <div>
                    {/* Thumbnail / Image Preview (tự ẩn thẻ nếu CDN ảnh gốc Trung Quốc bị chặn hotlink) */}
                    <button
                      type="button"
                      onClick={() =>
                        item.videoEmbedUrl
                          ? setActiveVideoEmbed({
                              title: item.title,
                              embedUrl: item.videoEmbedUrl,
                            })
                          : setLightboxImage(item.imageUrl)
                      }
                      className="group relative block aspect-[16/10] w-full overflow-hidden bg-slate-900"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setBrokenIds((prev) => ({ ...prev, [item.id]: true }))
                        }
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                        loading="lazy"
                      />

                      {/* Platform Badge */}
                      <span
                        className={`absolute left-2 top-2 rounded-md px-2 py-0.5 text-[10px] font-extrabold shadow ${
                          PLATFORM_BADGE_STYLE[item.platform] ||
                          "bg-slate-900 text-white"
                        }`}
                      >
                        {item.platformLabel}
                      </span>

                      {/* Play Icon Overlay if Video Ad */}
                      {item.videoEmbedUrl && (
                        <span className="absolute inset-0 flex items-center justify-center bg-slate-950/25 transition group-hover:bg-slate-950/40">
                          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-slate-900 shadow-lg">
                            <Play className="ml-0.5 h-4 w-4 fill-current" />
                          </span>
                        </span>
                      )}

                      {item.metricsLabel && (
                        <span className="absolute bottom-1.5 right-1.5 rounded bg-slate-950/85 px-1.5 py-0.5 text-[9px] font-semibold text-white">
                          {item.metricsLabel}
                        </span>
                      )}
                    </button>

                    {/* Info & AI Insight */}
                    <div className="p-3.5">
                      <h4 className="line-clamp-2 text-xs font-extrabold leading-snug text-slate-900">
                        {item.title}
                      </h4>
                      <div className="mt-1 flex items-center justify-between text-[10px] text-slate-500">
                        <span className="truncate">{item.authorOrHost}</span>
                        <a
                          href={item.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex shrink-0 items-center gap-0.5 font-semibold text-indigo-600 hover:underline"
                        >
                          Nguồn gốc
                          <ExternalLink className="h-2.5 w-2.5" />
                        </a>
                      </div>

                      <p className="mt-2 line-clamp-3 rounded-lg bg-slate-50 p-2 text-[10.5px] leading-relaxed text-slate-600">
                        {item.aiHookInsight}
                      </p>
                    </div>
                  </div>

                  {/* Card Actions */}
                  <div className="flex items-center gap-1.5 border-t border-slate-100 px-3.5 py-2.5">
                    <button
                      type="button"
                      onClick={() => handleSaveSocialItemToBoard(item)}
                      className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
                      title="Lưu mẫu này vào hồ sơ dự án"
                    >
                      <BookmarkPlus className="h-3.5 w-3.5" />
                      Lưu
                    </button>
                    <button
                      type="button"
                      disabled={cloningItemId === item.title}
                      onClick={() =>
                        void handleGenerateRealInspiredCreative(
                          item.title,
                          item.platformLabel
                        )
                      }
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-[11px] font-bold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
                    >
                      <Swords className="h-3.5 w-3.5" />
                      {cloningItemId === item.title
                        ? "Đang vẽ ảnh thật..."
                        : "Vẽ Ảnh Game Mình Theo Mẫu"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* APP STORE & STEAM OFFICIAL SCREENSHOTS RESULTS                        */}
      {/* ===================================================================== */}
      {activeChannel === "STORES" && storeResults.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-indigo-950">
            Kết Quả Store Chính Thức ({storeResults.length} game tìm thấy)
          </h3>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {storeResults.map((item) => (
              <div
                key={`${item.store}-${item.externalId}`}
                className="rounded-2xl border-2 border-indigo-200 bg-white p-4 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.iconUrl}
                      alt={item.title}
                      className="h-14 w-14 shrink-0 rounded-2xl border border-slate-200 object-cover shadow-sm"
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                            item.store === "App Store"
                              ? "bg-blue-50 text-blue-700"
                              : "bg-slate-900 text-cyan-300"
                          }`}
                        >
                          {item.store}
                        </span>
                        <span className="inline-flex items-center gap-0.5 text-xs font-bold text-amber-600">
                          <Star className="h-3.5 w-3.5 fill-current" />
                          {item.rating}
                        </span>
                      </div>
                      <h4 className="mt-0.5 text-sm font-extrabold text-slate-900">
                        {item.title}
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        {item.developer} · {item.genre}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSaveCompetitor(item)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-indigo-700"
                  >
                    <BookmarkPlus className="h-3.5 w-3.5" />
                    Lưu vào Hồ sơ
                  </button>
                </div>

                <div className="mt-3 flex gap-2 overflow-x-auto pb-2">
                  {item.screenshots.map((shotUrl, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setLightboxImage(shotUrl)}
                      className="group shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={shotUrl}
                        alt={`${item.title} screenshot ${idx + 1}`}
                        className="h-36 w-auto object-cover transition group-hover:scale-105"
                        loading="lazy"
                      />
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* SAVED SWIPE FILE / COMPETITOR BOARD                                   */}
      {/* ===================================================================== */}
      <div className="space-y-3 border-t border-slate-200 pt-4">
        <h3 className="text-sm font-bold text-slate-900">
          📌 Kho Tư Liệu & Đối Thủ Đã Lưu Của &ldquo;{project.name}&rdquo; (
          {project.competitors.length} hồ sơ)
        </h3>

        {project.competitors.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
            Chưa lưu mẫu nào. Hãy bấm &ldquo;Lưu&rdquo; trên các thẻ Facebook, TikTok, Google, Huaban hoặc Baidu phía trên!
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {project.competitors.map((comp) => {
              let shots: string[] = [];
              try {
                shots = JSON.parse(comp.screenshotsJson);
              } catch {
                shots = [];
              }

              return (
                <div
                  key={comp.id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={comp.iconUrl}
                        alt={comp.title}
                        referrerPolicy="no-referrer"
                        className="h-14 w-14 shrink-0 rounded-2xl border border-slate-200 object-cover shadow-sm"
                      />
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                            {comp.store}
                          </span>
                          <span className="inline-flex items-center gap-0.5 text-xs font-bold text-amber-600">
                            <Star className="h-3.5 w-3.5 fill-current" />
                            {comp.rating}
                          </span>
                        </div>
                        <h4 className="mt-0.5 line-clamp-1 text-sm font-extrabold text-slate-900">
                          {comp.title}
                        </h4>
                        <p className="text-[11px] text-slate-500">
                          {comp.developer} · {comp.genre}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onDeleteCompetitor(comp.id)}
                      title="Xóa khỏi kho lưu trữ"
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  {shots.length > 0 && (
                    <div className="mt-3 flex gap-2 overflow-x-auto pb-2">
                      {shots.map((url, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setLightboxImage(url)}
                          className="group shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={url}
                            alt={`${comp.title} ${idx + 1}`}
                            referrerPolicy="no-referrer"
                            className="h-36 w-auto object-cover transition group-hover:scale-105"
                            loading="lazy"
                          />
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="mt-2 whitespace-pre-line rounded-xl border border-indigo-100 bg-indigo-50/50 p-3 text-[11px] leading-relaxed text-slate-700">
                    <div className="mb-1 flex items-center gap-1 font-bold text-indigo-800">
                      <Sparkles className="h-3.5 w-3.5" />
                      Phân tích Creative & ASO:
                    </div>
                    {comp.aiAnalysis}
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    {comp.storeUrl && (
                      <a
                        href={comp.storeUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
                      >
                        Mở nguồn {comp.store}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}

                    {shots[0] && (
                      <button
                        type="button"
                        disabled={cloningItemId === comp.title}
                        onClick={() =>
                          void handleGenerateRealInspiredCreative(
                            comp.title,
                            comp.store
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-600 disabled:opacity-50"
                      >
                        <Swords className="h-3.5 w-3.5" />
                        {cloningItemId === comp.title
                          ? "Đang vẽ ảnh thật..."
                          : "Vẽ Ảnh Game Mình Theo Mẫu"}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Image Lightbox Modal */}
      {lightboxImage && (
        <div
          onClick={() => setLightboxImage(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm"
        >
          <div
            className="relative max-h-[92vh] max-w-4xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxImage(null)}
              className="absolute -top-10 right-0 inline-flex items-center gap-1 rounded-lg bg-white/15 px-3 py-1 text-xs font-bold text-white hover:bg-white/25"
            >
              <X className="h-4 w-4" />
              Đóng ảnh
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={lightboxImage}
              alt="Creative Zoom"
              referrerPolicy="no-referrer"
              className="max-h-[85vh] w-auto rounded-2xl border border-slate-700 object-contain shadow-2xl"
            />
          </div>
        </div>
      )}

      {/* Playable Video Ad Modal (for FB / TikTok / Google Video Ads) */}
      {activeVideoEmbed && (
        <div
          onClick={() => setActiveVideoEmbed(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3 text-white">
              <h4 className="truncate pr-4 text-xs font-bold">
                🎬 Xem Trực Tiếp Video Quảng Cáo: {activeVideoEmbed.title}
              </h4>
              <button
                type="button"
                onClick={() => setActiveVideoEmbed(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="aspect-video w-full bg-black">
              <iframe
                src={activeVideoEmbed.embedUrl}
                title={activeVideoEmbed.title}
                className="h-full w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
