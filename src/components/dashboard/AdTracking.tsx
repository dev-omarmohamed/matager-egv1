"use client";

import React, { useEffect, useState } from "react";
import { onValue, ref as rtdbRef } from "firebase/database";
import { rtdb } from "@/lib/firebase";
import {
  resolveRealStoreOwnerUid,
  createLiveTrackingPixel,
  updateLiveTrackingPixel,
  deleteLiveTrackingPixel,
  type LiveAdPixel,
} from "@/lib/storeowner-service";
import { useDashboardModal } from "@/components/dashboard/DashboardModalContext";
import { StatusPill } from "@/components/ui/StatusPill";
import { useDash } from "@/lib/useDash";
import { Panel } from "./ui/Panel";
import { EmptyState } from "./ui/EmptyState";
import { AD_PLATFORMS, AdTrackingModal } from "./AdTrackingModal";
import { btnPrimary, btnGhost, btnIconDanger, divider } from "./ui/styles";

export const AdTracking: React.FC = () => {
  const { t, tr } = useDash();
  const { openCrudModal, closeCrudModal } = useDashboardModal();
  const [pixels, setPixels] = useState<LiveAdPixel[]>([]);

  const ownerUid = resolveRealStoreOwnerUid(undefined, "peacock_store");

  useEffect(() => {
    if (!ownerUid) return;
    const trackingRef = rtdbRef(rtdb, `stores/${ownerUid}/tracking`);
    const unsub = onValue(trackingRef, (snap) => {
      if (!snap.exists()) {
        setPixels([]);
        return;
      }
      const val = snap.val() as Record<string, LiveAdPixel>;
      const list = Object.entries(val).map(([key, item]) => ({
        ...item,
        id: item.id || key,
      }));
      setPixels(list);
    });
    return () => unsub();
  }, [ownerUid]);

  const openAddPixel = (presetPlatform?: LiveAdPixel["platform"]) =>
    openCrudModal({
      mode: "create",
      entity: "tracking",
      title: tr("Add Tracking Pixel", "إضافة بيكسل تتبع"),
      description: tr(
        "Configure ad channel, events, data layer parameters & CAPI.",
        "إعداد منصة الإعلانات والأحداث والمعاملات والتتبع عبر الخادم."
      ),
      hideFooter: true,
      children: (
        <AdTrackingModal
          initialData={presetPlatform ? { platform: presetPlatform } : undefined}
          onCancel={closeCrudModal}
          onSave={async (payload) => {
            await createLiveTrackingPixel(ownerUid, payload);
          }}
        />
      ),
    });

  const openEditPixel = (pixel: LiveAdPixel) =>
    openCrudModal({
      mode: "edit",
      entity: "tracking",
      title: tr(`Edit ${pixel.name}`, `تعديل ${pixel.name}`),
      description: pixel.pixelId,
      hideFooter: true,
      children: (
        <AdTrackingModal
          initialData={pixel}
          onCancel={closeCrudModal}
          onSave={async (payload) => {
            await updateLiveTrackingPixel(ownerUid, pixel.id, payload);
          }}
        />
      ),
    });

  const openDeletePixel = (pixel: LiveAdPixel) =>
    openCrudModal({
      mode: "delete",
      entity: "tracking",
      title: tr(`Remove ${pixel.name}`, `حذف ${pixel.name}`),
      initialData: {
        id: pixel.pixelId || pixel.id,
        name: pixel.name,
      },
      onDelete: async () => {
        await deleteLiveTrackingPixel(ownerUid, pixel.id);
      },
    });

  const liveCount = pixels.filter((p) => p.enabled).length;

  return (
    <Panel
      title={t.adTracking.title}
      subtitle={t.adTracking.subtitle}
      icon="bi-bullseye"
      badge={pixels.length}
      toggleLabel={t.adTracking.showDetails}
      defaultOpen={false}

      actions={
        <button
          type="button"
          onClick={() => openAddPixel()}
          className={btnPrimary}
          aria-label={tr("Add Tracking", "إضافة تتبع")}
        >
          <i className="bi bi-plus-lg" aria-hidden="true" />
          <span className="hidden sm:inline">
            {tr("Add Tracking", "إضافة تتبع")}
          </span>
        </button>
      }
    >
      <div className="p-3 sm:p-4 space-y-3">


        {pixels.length === 0 ? (
          <div className={`rounded-[10px] border ${divider} p-4 space-y-3`}>
            <EmptyState
              icon="bi-bullseye"
              title={tr(
                "No ad tracking pixels configured yet.",
                "لم تتم إضافة أي بيكسل تتبع بعد."
              )}
            />
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {AD_PLATFORMS.slice(0, 4).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => openAddPixel(p.id)}
                  className={btnGhost}
                >
                  <i className={`bi ${p.icon}`} aria-hidden="true" />
                  <span>{tr(p.label, p.arLabel)}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <ul
            className={`rounded-[10px] border ${divider} divide-y ${divider} overflow-hidden`}
          >
            {pixels.map((px) => {
              const meta =
                AD_PLATFORMS.find((p) => p.id === px.platform) ||
                AD_PLATFORMS[0];
              return (
                <li
                  key={px.id}
                  className="flex flex-wrap sm:flex-nowrap items-center gap-3 px-3 sm:px-4 py-2.5 bg-[var(--color-surface)]"
                >
                  <span className="w-8 h-8 rounded-lg shrink-0 flex items-center justify-center bg-[var(--color-surface-elevated)] border border-[var(--color-border-subtle)] text-[var(--color-primary-light)]">
                    <i className={`bi ${meta.icon}`} aria-hidden="true" />
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-xs font-bold text-[var(--color-text-primary)] truncate">
                        {px.name}
                      </p>
                      {px.serverSideEnabled && (
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-[var(--color-primary-light)]/10 text-[var(--color-primary-light)] border border-[var(--color-primary-light)]/25">
                          CAPI
                        </span>
                      )}
                    </div>
                    <p
                      dir="ltr"
                      className="text-[10px] font-mono text-[var(--color-text-muted)] truncate text-start"
                    >
                      {px.pixelId} · {px.events?.length || 0} events ·{" "}
                      {px.parameters?.length || 0} params
                    </p>
                  </div>

                  <StatusPill variant={px.enabled ? "success" : "neutral"}>
                    {px.enabled
                      ? t.adTracking.connected
                      : tr("Paused", "متوقف")}
                  </StatusPill>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditPixel(px)}
                      className={btnGhost}
                    >
                      <i className="bi bi-pencil" aria-hidden="true" />
                      <span>{t.adTracking.editBtn}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openDeletePixel(px)}
                      className={btnIconDanger}
                      aria-label={tr("Delete", "حذف")}
                    >
                      <i className="bi bi-trash3" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Panel>
  );
};