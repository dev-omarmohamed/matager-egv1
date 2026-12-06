"use client";

import React, { useState, useMemo } from "react";
import { useDash } from "@/lib/useDash";
import { useStoreOwnerData } from "@/lib/useStoreOwnerData";
import { Collapse } from "./ui/Collapse";
import { surface, divider, eyebrow, btnPrimary, btnGhost, focusRing } from "./ui/styles";

/* Strip leading numbers from translation strings (e.g. "14 Pending Orders" -> "Pending Orders") */
const stripLeadingNumber = (s: string) => s.replace(/^\s*\d+\s*/, "");

/* Format byte sizes cleanly into KB / MB / GB */
const formatStorageBytes = (bytes: number): string => {
  if (bytes <= 0) return "0 MB";
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
};

/* Estimate exact byte footprint of uploaded data URLs, remote images, and attached PDF manuals */
const estimateAssetBytes = (urlOrData: unknown): number => {
  if (typeof urlOrData !== "string" || !urlOrData.trim()) return 0;
  const val = urlOrData.trim();

  if (val.startsWith("data:")) {
    const base64Part = val.split(",")[1] || "";
    return Math.ceil((base64Part.length * 3) / 4);
  }
  if (/\.pdf($|\?)/i.test(val)) return 450 * 1024;
  if (/^(https?:\/\/|\/)/i.test(val)) return 240 * 1024;

  return 0;
};

interface HubKpiTileProps {
  title: string;
  value: string | number;
  subtitle: string;
  icon: string;
  index: number;
  badge?: string;
  livePulse?: boolean;
  isExpanded?: boolean;
  onClick?: () => void;
}

const HubKpiTile: React.FC<HubKpiTileProps> = ({
  title,
  value,
  subtitle,
  icon,
  index,
  badge,
  livePulse,
  isExpanded,
  onClick,
}) => {
  const marginClasses =
    index === 1
      ? "-ms-px"
      : index === 2
        ? "-mt-px sm:mt-0 sm:-ms-px"
        : index === 3
          ? "-ms-px -mt-px sm:mt-0"
          : "";

  const baseClasses = `glass-panel bg-[var(--color-glass-card-bg)] border border-[var(--color-glass-card-border)] transition-colors duration-200 ease-out p-3.5 sm:p-4 min-w-0 flex flex-col justify-between group rounded-none text-start ${marginClasses} ${onClick
    ? `cursor-pointer hover:bg-[var(--color-surface-elevated)]/70 ${focusRing} ${isExpanded ? "bg-[var(--color-surface-elevated)]/80" : ""
    }`
    : ""
    }`;

  const content = (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 min-w-0">
          {livePulse && (
            <span className="w-2 h-2 rounded-full shrink-0 bg-[var(--color-status-green)] animate-pulse" />
          )}
          <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-text-muted)] font-subtitle truncate">
            {title}
          </span>
        </span>
        <span
          className={`w-7 h-7 rounded-lg flex items-center justify-center bg-[var(--color-surface-elevated)] border border-[var(--color-border-subtle)] transition-colors shrink-0 ${livePulse
            ? "text-[var(--color-status-green)]"
            : "text-[var(--color-text-muted)] group-hover:text-[var(--color-primary-light)]"
            }`}
        >
          <i className={`bi ${icon} text-xs`} aria-hidden="true" />
        </span>
      </div>

      <div className="mt-3 flex items-end justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xl sm:text-2xl font-bold font-heading leading-none text-[var(--color-text-primary)] truncate">
            {value}
          </p>
          <p className="text-[10px] font-subtitle text-[var(--color-text-muted)] mt-1.5 truncate">
            {subtitle}
          </p>
        </div>

        {badge && (
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold font-ui bg-[var(--color-status-green-bg)] text-[var(--color-status-green)] border border-[var(--color-status-green-border)] shrink-0">
            <span>{badge}</span>
            {onClick && (
              <i
                className={`bi bi-chevron-down text-[9px] transition-transform duration-300 ${isExpanded ? "rotate-180" : ""
                  }`}
              />
            )}
          </span>
        )}
      </div>
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-expanded={isExpanded}
        className={baseClasses}
      >
        {content}
      </button>
    );
  }

  return <div className={baseClasses}>{content}</div>;
};

const CompactBreakdownRow: React.FC<{
  dot?: string;
  icon?: string;
  iconClass?: string;
  label: string;
  value: string;
  last?: boolean;
}> = ({ dot, icon, iconClass = "", label, value, last }) => (
  <div
    className={`flex items-center justify-between gap-2 py-1 text-[11px] ${last ? "" : `border-b ${divider}`
      }`}
  >
    <span className="flex items-center gap-1.5 min-w-0 text-[var(--color-text-secondary)]">
      {dot && <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dot}`} />}
      {icon && (
        <i className={`bi ${icon} text-[11px] shrink-0 ${iconClass}`} aria-hidden="true" />
      )}
      <span className="truncate">{label}</span>
    </span>
    <span className="font-bold font-ui text-[var(--color-text-primary)] shrink-0">{value}</span>
  </div>
);

/** Combined Immediate Action Hub (with Live Visitors & Domain), Plan & Storage Counter. */
export const OverviewPanel: React.FC = () => {
  const { t, tr } = useDash();
  const { orders, storeConfig, subscription, products } = useStoreOwnerData();
  const [liveOpen, setLiveOpen] = useState(false);

  const pendingOrdersCount = orders.filter((o) => o.status === "Pending").length;
  const refundRequestsCount = orders.filter((o) => o.status === "Cancelled").length;
  const stuckCartsCount = 0;
  const liveVisitorsCount = 0;
  const currentDomain = storeConfig?.subdomain || t.actionHub.domainValue;

  const planId = (subscription?.plan_id || "pro").toLowerCase();
  const planName = subscription?.plan_id
    ? subscription.plan_id.toUpperCase()
    : t.plan.planName;
  const endsDate = subscription?.end_date
    ? new Date(subscription.end_date).toLocaleDateString()
    : t.plan.endsDate;

  const usageCount = products.length;
  const maxCapacity = planId === "enterprise" ? 5000 : planId === "pro" ? 500 : 100;
  const usagePct = Math.min(100, Math.round((usageCount / maxCapacity) * 100));

  const storageStats = useMemo(() => {
    const uniqueAssets = new Set<string>();
    let imageCount = 0;
    let pdfCount = 0;
    let totalBytes = 0;

    (products || []).forEach((prod: any) => {
      const candidates: string[] = [];
      if (prod?.image) candidates.push(prod.image);
      if (Array.isArray(prod?.images)) candidates.push(...prod.images);
      if (prod?.attachedManual) candidates.push(prod.attachedManual);

      if (Array.isArray(prod?.variants)) {
        prod.variants.forEach((v: any) => {
          if (v?.mainImage) candidates.push(v.mainImage);
          if (v?.imageUrl) candidates.push(v.imageUrl);
          if (v?.colorRefImage) candidates.push(v.colorRefImage);
          if (Array.isArray(v?.imageUrls)) candidates.push(...v.imageUrls);
        });
      }

      candidates.forEach((asset) => {
        if (typeof asset !== "string" || !asset.trim()) return;
        const clean = asset.trim();
        if (uniqueAssets.has(clean)) return;
        uniqueAssets.add(clean);

        const bytes = estimateAssetBytes(clean);
        if (bytes > 0) {
          totalBytes += bytes;
          if (/\.pdf($|\?)/i.test(clean) || clean.startsWith("data:application/pdf")) {
            pdfCount += 1;
          } else {
            imageCount += 1;
          }
        }
      });
    });

    const maxStorageBytes =
      planId === "enterprise"
        ? 10 * 1024 * 1024 * 1024
        : planId === "pro"
          ? 2 * 1024 * 1024 * 1024
          : 500 * 1024 * 1024;

    const storagePct = Math.min(
      100,
      Math.max(totalBytes > 0 ? 1 : 0, Math.round((totalBytes / maxStorageBytes) * 100))
    );

    return {
      totalBytes,
      maxStorageBytes,
      formattedUsed: formatStorageBytes(totalBytes),
      formattedMax: formatStorageBytes(maxStorageBytes),
      storagePct,
      imageCount,
      pdfCount,
    };
  }, [products, planId]);

  const hubTiles: HubKpiTileProps[] = [
    {
      index: 0,
      title: stripLeadingNumber(t.actionHub.pendingOrders),
      value: pendingOrdersCount,
      subtitle: t.actionHub.pendingDesc,
      icon: "bi-clock-history",
    },
    {
      index: 1,
      title: stripLeadingNumber(t.actionHub.stuckCarts),
      value: stuckCartsCount,
      subtitle: t.actionHub.stuckDesc,
      icon: "bi-cart-x",
    },
    {
      index: 2,
      title: stripLeadingNumber(t.actionHub.refundRequests),
      value: refundRequestsCount,
      subtitle: t.actionHub.refundDesc,
      icon: "bi-arrow-return-left",
    },
    {
      index: 3,
      title: t.liveVisitors.title,
      value: liveVisitorsCount,
      subtitle: t.liveVisitors.onlineNow,
      icon: "bi-broadcast",
      badge: t.liveVisitors.badge,
      livePulse: true,
      isExpanded: liveOpen,
      onClick: () => setLiveOpen((v) => !v),
    },
  ];



  return (
    <section className={`${surface} overflow-hidden`}>
      {/* Main Grid: Immediate Action Hub (KPI Strip + Domain) & Current Plan / Storage */}
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,3.2fr)_minmax(0,2fr)]">
        {/* Left: Immediate Action Hub (4 KPI Tiles + Default Domain) */}
        <div className="p-4 sm:p-5 lg:p-6 flex flex-col justify-between gap-3.5">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <h3 className={eyebrow}>{t.actionHub.title}</h3>

            </div>

            <div className="rounded-[16px] overflow-hidden w-full border border-[var(--color-glass-card-border)]">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-0 w-full">
                {hubTiles.map((tile) => (
                  <HubKpiTile key={tile.title} {...tile} />
                ))}
              </div>
            </div>
          </div>

          {/* Integrated Domain Bar inside Immediate Action Hub */}
          <div className="px-3.5 py-2.5 rounded-xl bg-[var(--color-surface-elevated)] border border-[var(--color-border-subtle)] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-7 h-7 rounded-lg flex items-center justify-center bg-[var(--color-primary-light)]/10 text-[var(--color-primary-light)] shrink-0">
                <i className="bi bi-globe2 text-sm" aria-hidden="true" />
              </span>
              <div className="min-w-0 leading-tight">
                <p className="text-[9px] font-bold uppercase tracking-wider text-[var(--color-text-muted)] font-subtitle">
                  {t.actionHub.defaultDomain}
                </p>
                <p
                  dir="ltr"
                  className="text-xs sm:text-sm font-medium text-[var(--color-text-primary)] select-all truncate text-start mt-0.5"
                >
                  {currentDomain}
                </p>
              </div>
            </div>
            <button type="button" className={`${btnPrimary} !py-1.5 !px-3 !text-xs shrink-0`}>
              {t.actionHub.requestDomain}
            </button>
          </div>
        </div>

        {/* Right: Current Plan, Product Quota & Live Media Storage Counter */}
        <div
          className={`p-4 sm:p-5 lg:p-6 border-t xl:border-t-0 xl:border-s ${divider} flex flex-col justify-between gap-3.5`}
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className={eyebrow}>{t.plan.currentPlan}</span>
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wide uppercase bg-[var(--color-primary-light)]/10 text-[var(--color-primary-light)] border border-[var(--color-primary-light)]/20">
                  {subscription?.status || t.plan.statusActive}
                </span>
              </div>
              <span
                dir="ltr"
                className="text-[10px] font-mono text-[var(--color-text-muted)] shrink-0"
              >
                {endsDate}
              </span>
            </div>

            <div className="mt-1.5 flex items-center justify-between gap-3">
              <h4 className="text-base sm:text-xl font-bold font-heading text-[var(--color-text-primary)] truncate">
                {planName}
              </h4>
              <button type="button" className={btnGhost}>
                {t.plan.upgradeButton}
              </button>
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <div className="flex items-center justify-between text-[11px] font-subtitle mb-1">
                <span className="text-[var(--color-text-secondary)]">
                  {usageCount} / {maxCapacity} {tr("products connected", "منتج متصل")}
                </span>
                <span className="font-mono font-bold text-[var(--color-text-primary)]">
                  {usagePct}%
                </span>
              </div>
              <div
                className={`h-1.5 w-full rounded-full overflow-hidden bg-[var(--color-surface-elevated)] border ${divider}`}
                role="progressbar"
                aria-valuenow={usagePct}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className="h-full rounded-full bg-[var(--color-primary-light)] transition-[width] duration-500"
                  style={{ width: `${usagePct}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 text-[11px] font-subtitle mb-1">
                <span className="flex items-center gap-1.5 text-[var(--color-text-secondary)] truncate">
                  <i className="bi bi-hdd text-[var(--color-primary-light)] text-xs" />
                  <span>
                    {tr("Storage Used:", "المساحة المستخدمة:")}{" "}
                    <strong dir="ltr" className="text-[var(--color-text-primary)] font-mono">
                      {storageStats.formattedUsed}
                    </strong>{" "}
                    / <span dir="ltr">{storageStats.formattedMax}</span>
                  </span>
                </span>
                <span className="text-[10px] font-mono text-[var(--color-text-muted)] shrink-0">
                  {storageStats.imageCount} {tr("img", "صورة")} · {storageStats.pdfCount}{" "}
                  {tr("PDF", "ملف")} ({storageStats.storagePct}%)
                </span>
              </div>
              <div
                className={`h-1.5 w-full rounded-full overflow-hidden bg-[var(--color-surface-elevated)] border ${divider}`}
                role="progressbar"
                aria-valuenow={storageStats.storagePct}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className={`h-full rounded-full transition-[width] duration-500 ${storageStats.storagePct > 85
                    ? "bg-[var(--color-status-red)]"
                    : "bg-[var(--color-status-green)]"
                    }`}
                  style={{ width: `${storageStats.storagePct}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Compact Combined Live Storefront Telemetry Drawer */}
      <Collapse open={liveOpen}>
        <div className={`px-4 sm:px-5 py-3 border-t ${divider} bg-[var(--color-surface-elevated)]/30`}>
          <div className="max-w-4xl mx-auto space-y-2">
            <div className="flex items-center justify-between">

              <button
                type="button"
                onClick={() => setLiveOpen(false)}
                className="text-[10px] font-bold text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] flex items-center gap-1"
              >
                <span>{tr("Collapse", "إغلاق")}</span>
                <i className="bi bi-chevron-up text-[9px]" />
              </button>
            </div>

            {/* Single Unified Card Combining All 4 Metrics + Traffic + Devices */}
            <div className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface)] overflow-hidden">
              {/* Top Strip: 4 Compact Inline Metrics */}

              {/* Bottom Strip: Traffic Sources & Devices Side-by-Side */}
              <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x rtl:sm:divide-x-reverse divide-[var(--color-border-subtle)]">
                <div className="px-3 py-2">
                  <p className="text-[9px] font-bold uppercase tracking-wider text-[var(--color-text-muted)] mb-1">
                    {t.liveVisitors.trafficSources}
                  </p>
                  <CompactBreakdownRow
                    dot="bg-[var(--color-status-green)]"
                    label={t.liveVisitors.organic}
                    value="62%"
                  />
                  <CompactBreakdownRow
                    dot="bg-[var(--color-primary-light)]"
                    label={t.liveVisitors.direct}
                    value="24%"
                  />
                  <CompactBreakdownRow
                    dot="bg-[var(--color-status-purple)]"
                    label={t.liveVisitors.social}
                    value="14%"
                    last
                  />
                </div>

                <div className="px-3 py-2">
                  <p className="text-[9px] font-bold uppercase tracking-wider text-[var(--color-text-muted)] mb-1">
                    {t.liveVisitors.devices}
                  </p>
                  <CompactBreakdownRow
                    icon="bi-phone"
                    iconClass="text-[var(--color-primary-light)]"
                    label={t.liveVisitors.mobile}
                    value="68%"
                  />
                  <CompactBreakdownRow
                    icon="bi-laptop"
                    iconClass="text-[var(--color-primary-light)]"
                    label={t.liveVisitors.desktop}
                    value="26%"
                  />
                  <CompactBreakdownRow
                    icon="bi-tablet"
                    iconClass="text-[var(--color-status-purple)]"
                    label={t.liveVisitors.tablet}
                    value="6%"
                    last
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </Collapse>
    </section>
  );
};