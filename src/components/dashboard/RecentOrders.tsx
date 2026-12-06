"use client";

import React, { useMemo, useState } from "react";
import { useStoreOwnerData } from "@/lib/useStoreOwnerData";
import { useDashboardModal } from "@/components/dashboard/DashboardModalContext";
import { useDash } from "@/lib/useDash";
import { OrderDetailsModal } from "./OrderDetailsModal";

type Stage = "Pending" | "Accepted" | "Shipped" | "Delivered" | "Cancelled";
type Tone = "amber" | "blue" | "purple" | "green" | "red";

const inStage = (status: string, stage: Stage) =>
  stage === "Delivered"
    ? status === "Delivered" || status === "Completed"
    : status === stage;

const PAGE_SIZE = 8;

const pillToneClasses: Record<Tone, string> = {
  amber:
    "text-[var(--color-status-amber)] bg-[var(--color-status-amber-bg)] border-[var(--color-status-amber-border)]",
  blue: "text-[var(--color-status-blue)] bg-[var(--color-status-blue-bg)] border-[var(--color-status-blue-border)]",
  purple:
    "text-[var(--color-status-purple)] bg-[var(--color-status-purple-bg)] border-[var(--color-status-purple-border)]",
  green:
    "text-[var(--color-status-green)] bg-[var(--color-status-green-bg)] border-[var(--color-status-green-border)]",
  red: "text-[var(--color-status-red)] bg-[var(--color-status-red-bg)] border-[var(--color-status-red-border)]",
};

const statLabelToneClasses: Record<Tone, string> = {
  amber: "text-[var(--color-status-amber)]",
  blue: "text-[var(--color-status-blue)]",
  purple: "text-[var(--color-status-purple)]",
  green: "text-[var(--color-status-green)]",
  red: "text-[var(--color-status-red)]",
};

const statusToVariant: Record<Stage, string> = {
  Pending: "amber",
  Accepted: "blue",
  Shipped: "purple",
  Delivered: "green",
  Cancelled: "danger",
};

const btnPrimaryClass =
  "inline-flex items-center justify-center gap-1.5 rounded-lg font-ui font-bold whitespace-nowrap select-none cursor-pointer transition-all duration-200 ease-out active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary-light)]/60 px-3.5 py-2 text-xs text-white bg-[var(--color-primary-light)] hover:bg-[var(--color-primary-dark)] shadow-sm hover:shadow-[0_4px_12px_rgba(0,82,255,0.25)]";

const btnGhostClass =
  "inline-flex items-center justify-center gap-1.5 rounded-lg font-ui font-bold whitespace-nowrap select-none cursor-pointer transition-all duration-200 ease-out active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary-light)]/60 px-3 py-1.5 text-[11px] text-[var(--color-text-primary)] bg-[var(--color-surface-elevated)] border border-[var(--color-border-subtle)] hover:border-[var(--color-border)]";

interface RecentOrdersProps {
  externalFilter?: string;
}

export const RecentOrders: React.FC<RecentOrdersProps> = ({
  externalFilter = "",
}) => {
  const { t, tr, isRtl } = useDash();
  const { orders, addOrder, editOrder, removeOrder } = useStoreOwnerData();
  const { openCrudModal, closeCrudModal } = useDashboardModal();

  const [query, setQuery] = useState("");
  const [stage, setStage] = useState<Stage | null>(null);
  const [visible, setVisible] = useState(PAGE_SIZE);

  const openCreate = () =>
    openCrudModal({
      mode: "create",
      entity: "order",
      title: tr("Create New Order", "إنشاء طلب جديد"),
      onSubmit: async (d) => {
        await addOrder({
          customer: d.customer,
          phone: d.phone,
          email: d.email,
          address: d.address,
          amount: Number(d.amount) || 0,
          status: d.status || "Pending",
          total: `EGP ${Number(d.amount || 0).toLocaleString()}`,
        });
      },
    });

  const openEdit = (ord: any) =>
    openCrudModal({
      mode: "edit",
      entity: "order",
      title: tr(`Edit Order ${ord.id}`, `تعديل الطلب ${ord.id}`),
      initialData: {
        customer: ord.customer,
        phone: ord.phone,
        email: ord.email,
        address: ord.address,
        amount: ord.amount,
        status: ord.status,
      },
      onSubmit: async (d) => {
        await editOrder(ord.id, {
          customer: d.customer,
          phone: d.phone,
          email: d.email,
          address: d.address,
          amount: Number(d.amount) || ord.amount,
          status: d.status,
          total: `EGP ${Number(d.amount || ord.amount).toLocaleString()}`,
        });
      },
    });

  const openDelete = (ord: any) =>
    openCrudModal({
      mode: "delete",
      entity: "order",
      title: tr(`Confirm Deleting Order ${ord.id}`, `تأكيد حذف الطلب ${ord.id}`),
      initialData: { id: ord.id, name: `${ord.customer} (${ord.total})` },
      onDelete: async () => {
        await removeOrder(ord.id);
      },
    });

  const cancelOrder = (ord: any) =>
    editOrder(ord.id, { status: "Cancelled", variant: "danger" as any });

  const updateOrderStatus = (ord: any, nextStatus: Stage) =>
    editOrder(ord.id, {
      status: nextStatus,
      variant: (statusToVariant[nextStatus] || "amber") as any,
    });

  const openDetails = (ord: any) =>
    openCrudModal({
      mode: "view",
      entity: "order",
      title: tr(`Order ${ord.id}`, `الطلب ${ord.id}`),
      description: ord.created_at
        ? new Date(ord.created_at).toLocaleString(isRtl ? "ar-EG" : "en-US", {
          dateStyle: "medium",
          timeStyle: "short",
        })
        : tr("Order details & fulfillment status.", "تفاصيل الطلب وحالة التنفيذ."),
      hideFooter: true,
      children: (
        <OrderDetailsModal
          order={ord}
          onClose={closeCrudModal}
          onEdit={openEdit}
          onCancel={cancelOrder}
          onDelete={openDelete}
          onStatusChange={updateOrderStatus}
        />
      ),
    });

  const stages: { id: Stage; label: string; tone: Tone }[] = [
    { id: "Pending", label: t.recentOrders.summary.pending, tone: "amber" },
    { id: "Accepted", label: t.recentOrders.summary.accepted, tone: "blue" },
    { id: "Shipped", label: t.recentOrders.summary.shipped, tone: "purple" },
    { id: "Delivered", label: t.recentOrders.summary.delivered, tone: "green" },
    { id: "Cancelled", label: t.recentOrders.summary.returned, tone: "red" },
  ];

  const counts = useMemo(
    () =>
      Object.fromEntries(
        stages.map((s) => [
          s.id,
          orders.filter((o) => inStage(o.status, s.id)).length,
        ])
      ) as Record<Stage, number>,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [orders]
  );

  const total = orders.length;
  const fulfillment =
    total > 0 ? `${Math.round((counts.Delivered / total) * 100)}%` : "0%";

  const filtered = useMemo(() => {
    const q = (s: string) => (s || "").toLowerCase();
    const matches = (o: any, needle: string) =>
      !needle ||
      q(o.customer).includes(q(needle)) ||
      q(o.id).includes(q(needle)) ||
      q(o.status).includes(q(needle));
    return orders.filter(
      (o) =>
        matches(o, externalFilter) &&
        matches(o, query) &&
        (!stage || inStage(o.status, stage))
    );
  }, [orders, externalFilter, query, stage]);

  const shown = filtered.slice(0, visible);
  const hasActiveFilters = Boolean(query.trim() || stage);

  const resetFilters = () => {
    setQuery("");
    setStage(null);
    setVisible(PAGE_SIZE);
  };

  return (
    <div className="space-y-3 sm:space-y-5 animate-in fade-in duration-200">
      <section className="glass-panel rounded-[20px] bg-[var(--color-glass-card-bg)] border border-[var(--color-glass-card-border)] shadow-[var(--shadow-glass-card)] transition-all duration-200 ease-out hover:shadow-[var(--shadow-card-hover)] overflow-hidden">
        {/* ── Header ── */}
        <header className="flex items-center gap-2 px-3 py-2.5 sm:px-4 sm:py-3">
          <div className="flex-1 min-w-0 flex items-center gap-2.5">
            <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl shrink-0 flex items-center justify-center bg-[var(--color-primary-light)]/10 text-[var(--color-primary-light)]">
              <i
                className="bi bi-bag-check text-sm sm:text-base"
                aria-hidden="true"
              />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-2 min-w-0">
                <span className="text-sm sm:text-base font-bold font-heading text-[var(--color-text-primary)] truncate">
                  {t.recentOrders.title}
                </span>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full shrink-0 bg-[var(--color-surface-elevated)] border border-[var(--color-border-subtle)] text-[var(--color-text-muted)]">
                  {total}
                </span>
                {total > 0 && (
                  <span
                    title={tr("Fulfillment rate", "نسبة الإتمام")}
                    className="hidden sm:inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded-full shrink-0 bg-[var(--color-status-green-bg)] border border-[var(--color-status-green-border)] text-[var(--color-status-green)]"
                  >
                    <i
                      className="bi bi-check2-circle text-[10px]"
                      aria-hidden="true"
                    />
                    {fulfillment}
                  </span>
                )}
              </span>
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={openCreate}
              aria-label={tr("New Order", "طلب جديد")}
              className={btnPrimaryClass}
            >
              <i className="bi bi-plus-lg" aria-hidden="true" />
              <span className="hidden sm:inline">
                {tr("New Order", "طلب جديد")}
              </span>
            </button>
          </div>
        </header>

        {/* ── Body ── */}
        <div className="border-t border-[var(--color-border-subtle)]">
          <div className="p-3 sm:p-4 space-y-3">
            {/* ── Pipeline ── */}
            <div className="flex sm:grid sm:grid-cols-5 overflow-x-auto rounded-[8px] border border-[var(--color-glass-card-border)] divide-x divide-[var(--color-border-subtle)] rtl:divide-x-reverse">
              {stages.map((s) => {
                const active = stage === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setStage((cur) => (cur === s.id ? null : s.id));
                      setVisible(PAGE_SIZE);
                    }}
                    className={`block min-w-[88px] sm:min-w-0 text-start px-2.5 py-2 snap-start cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary-light)]/60 active:scale-[0.98] ${active
                      ? "bg-[var(--color-primary-light)]/10 ring-1 ring-inset ring-[var(--color-primary-light)]/35"
                      : "bg-[var(--color-surface-elevated)] hover:bg-[var(--color-surface)]"
                      }`}
                  >
                    <span className="flex items-center justify-between gap-1">
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wide truncate font-subtitle ${statLabelToneClasses[s.tone]}`}
                      >
                        {s.label}
                      </span>
                    </span>
                    <span className="mt-1 flex items-center gap-1.5 text-base sm:text-lg font-bold font-heading leading-none text-[var(--color-text-primary)]">
                      <span className="truncate">{counts[s.id]}</span>
                    </span>
                  </button>
                );
              })}
            </div>

            {/* ── Search + active filter ── */}
            <div className="flex items-center gap-2">
              <div className="relative flex-1 sm:max-w-sm">
                <i
                  className="bi bi-search absolute start-3 top-1/2 -translate-y-1/2 text-xs text-[var(--color-text-muted)] pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  inputMode="search"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setVisible(PAGE_SIZE);
                  }}
                  placeholder={tr(
                    "Search by order ID, customer or status…",
                    "ابحث برقم الطلب أو العميل أو الحالة…"
                  )}
                  aria-label={tr(
                    "Search by order ID, customer or status…",
                    "ابحث برقم الطلب أو العميل أو الحالة…"
                  )}
                  className="w-full rounded-[8px] bg-[var(--color-surface-elevated)] border border-[var(--color-border)] px-3.5 py-2.5 text-[16px] sm:text-xs text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] font-ui transition-all focus:outline-none focus:border-[var(--color-primary-light)] focus:ring-2 focus:ring-[var(--color-primary-light)]/20 disabled:opacity-60 ps-8 pe-8"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery("");
                      setVisible(PAGE_SIZE);
                    }}
                    aria-label={tr("Clear search", "مسح البحث")}
                    className="absolute end-2.5 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] cursor-pointer p-0.5"
                  >
                    <i className="bi bi-x-lg text-[10px]" aria-hidden="true" />
                  </button>
                )}
              </div>
              {stage && (
                <button
                  type="button"
                  onClick={() => {
                    setStage(null);
                    setVisible(PAGE_SIZE);
                  }}
                  className={`${btnGhostClass} shrink-0`}
                >
                  {stages.find((s) => s.id === stage)?.label}
                  <i className="bi bi-x-lg text-[9px]" aria-hidden="true" />
                </button>
              )}
            </div>

            {/* ── Orders table ── */}
            <div className="rounded-[8px] border border-[var(--color-border-subtle)] overflow-hidden">
              <div className="hidden sm:grid grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[88px_minmax(0,1fr)_120px_100px_96px_16px] gap-x-3 px-4 py-2 bg-[var(--color-surface-elevated)] text-[10px] font-bold uppercase tracking-wider text-[var(--color-text-muted)] font-subtitle">
                <span>{t.recentOrders.originalTable.thOrderId}</span>
                <span>{t.recentOrders.originalTable.thCustomer}</span>
                <span>{tr("Date", "التاريخ")}</span>
                <span>{t.recentOrders.originalTable.thStatus}</span>
                <span className="text-end">
                  {t.recentOrders.originalTable.thTotal}
                </span>
                <span />
              </div>

              {shown.length === 0 ? (
                <div className="p-6 flex flex-col items-center justify-center text-center gap-2">
                  <i
                    className="bi bi-bag text-2xl text-[var(--color-text-muted)]"
                    aria-hidden="true"
                  />
                  <p className="text-sm font-bold text-[var(--color-text-primary)]">
                    {hasActiveFilters
                      ? tr("No matching orders", "لا توجد طلبات مطابقة")
                      : tr("No orders yet", "لا توجد طلبات بعد")}
                  </p>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    {hasActiveFilters
                      ? tr(
                        "Try clearing your search or status filter.",
                        "جرّب مسح البحث أو تصفية الحالة."
                      )
                      : tr(
                        "Orders placed by customers appear here in real time.",
                        "الطلبات الجديدة ستظهر هنا فور إتمام الشراء."
                      )}
                  </p>
                  {hasActiveFilters ? (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className={btnGhostClass}
                    >
                      <i
                        className="bi bi-arrow-counterclockwise"
                        aria-hidden="true"
                      />
                      {tr("Reset Filters", "إعادة ضبط التصفية")}
                    </button>
                  ) : total === 0 ? (
                    <button
                      type="button"
                      onClick={openCreate}
                      className={btnPrimaryClass}
                    >
                      <i className="bi bi-plus-circle" aria-hidden="true" />
                      {tr("Create Test Order", "إنشاء طلب تجريبي")}
                    </button>
                  ) : null}
                </div>
              ) : (
                <ul className="divide-y divide-[var(--color-border-subtle)]">
                  {shown.map((ord) => {
                    const variant = (ord.variant || "amber") as Tone;
                    const pillClass =
                      pillToneClasses[variant] ?? pillToneClasses.amber;
                    return (
                      <li
                        key={ord.id}
                        className="transition-colors duration-150 hover:bg-[var(--color-surface-elevated)]/50"
                      >
                        <button
                          type="button"
                          onClick={() => openDetails(ord)}
                          aria-haspopup="dialog"
                          aria-label={tr(
                            `View order ${ord.id}`,
                            `عرض تفاصيل الطلب ${ord.id}`
                          )}
                          className="w-full cursor-pointer grid grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[88px_minmax(0,1fr)_120px_100px_96px_16px] items-center gap-x-3 gap-y-1 px-3 sm:px-4 py-2.5 text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary-light)]/60"
                        >
                          <span className="min-w-0 sm:contents">
                            <span
                              dir="ltr"
                              className="block sm:inline text-[10px] sm:text-xs font-mono text-[var(--color-text-muted)] text-start truncate"
                            >
                              {ord.id}
                            </span>
                            <span className="block text-xs font-bold text-[var(--color-text-primary)] truncate">
                              {ord.customer}
                            </span>
                          </span>
                          <span className="flex flex-col-reverse items-end gap-1 sm:contents">
                            <span className="hidden sm:block text-[11px] text-[var(--color-text-muted)]">
                              {ord.created_at
                                ? new Date(ord.created_at).toLocaleDateString()
                                : "—"}
                            </span>
                            <span>
                              <span
                                className={`inline-flex items-center text-[8px] font-black uppercase tracking-wider px-2 py-0.5 rounded border leading-normal select-none ${pillClass}`}
                              >
                                {ord.status}
                              </span>
                            </span>
                            <span className="text-xs font-bold text-[var(--color-text-primary)] sm:text-end">
                              {ord.total}
                            </span>
                          </span>
                          <i
                            className="hidden sm:block bi bi-chevron-right rtl:rotate-180 text-[10px] text-[var(--color-text-muted)]"
                            aria-hidden="true"
                          />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {filtered.length > visible && (
              <button
                type="button"
                onClick={() => setVisible((v) => v + PAGE_SIZE)}
                className={`${btnGhostClass} w-full`}
              >
                {tr(
                  `Show more (${filtered.length - visible})`,
                  `عرض المزيد (${filtered.length - visible})`
                )}
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};