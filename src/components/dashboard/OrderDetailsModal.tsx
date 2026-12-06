"use client";

import React from "react";
import { useDash } from "@/lib/useDash";
import { useStoreOwnerData } from "@/lib/useStoreOwnerData";
import { btnPrimary, btnGhost, btnIconDanger, eyebrow } from "./ui/styles";

type OrderStage = "Pending" | "Accepted" | "Shipped" | "Delivered" | "Cancelled";
type Tone = "amber" | "blue" | "purple" | "green" | "red";

const STATUS_TONE: Record<string, Tone> = {
    Pending: "amber",
    Accepted: "blue",
    Shipped: "purple",
    Delivered: "green",
    Completed: "green",
    Cancelled: "red",
    danger: "red",
};

const PILL_TONE_CLASSES: Record<Tone, string> = {
    amber:
        "text-[var(--color-status-amber)] bg-[var(--color-status-amber-bg)] border-[var(--color-status-amber-border)]",
    blue: "text-[var(--color-status-blue)] bg-[var(--color-status-blue-bg)] border-[var(--color-status-blue-border)]",
    purple:
        "text-[var(--color-status-purple)] bg-[var(--color-status-purple-bg)] border-[var(--color-status-purple-border)]",
    green:
        "text-[var(--color-status-green)] bg-[var(--color-status-green-bg)] border-[var(--color-status-green-border)]",
    red: "text-[var(--color-status-red)] bg-[var(--color-status-red-bg)] border-[var(--color-status-red-border)]",
};

const PIPELINE_STEPS: { id: OrderStage; en: string; ar: string }[] = [
    { id: "Pending", en: "Pending", ar: "قيد الانتظار" },
    { id: "Accepted", en: "Accepted", ar: "مقبول" },
    { id: "Shipped", en: "Shipped", ar: "تم الشحن" },
    { id: "Delivered", en: "Delivered", ar: "تم التوصيل" },
];

export interface OrderDetailsModalProps {
    order: any;
    onClose: () => void;
    onEdit: (order: any) => void;
    onCancel: (order: any) => void;
    onDelete: (order: any) => void;
    onStatusChange?: (order: any, nextStatus: OrderStage) => Promise<void> | void;
}

export const OrderDetailsModal: React.FC<OrderDetailsModalProps> = ({
    order,
    onClose,
    onEdit,
    onCancel,
    onDelete,
    onStatusChange,
}) => {
    const { tr } = useDash();
    const { orders } = useStoreOwnerData();

    const liveOrder = orders.find((o) => o.id === order?.id) || order;
    if (!liveOrder) return null;

    const tone: Tone =
        STATUS_TONE[liveOrder.status] || STATUS_TONE[liveOrder.variant] || "amber";
    const pillClass = PILL_TONE_CLASSES[tone];
    const isCancelled = liveOrder.status === "Cancelled";
    const isDelivered =
        liveOrder.status === "Delivered" || liveOrder.status === "Completed";

    const activeStepIdx = PIPELINE_STEPS.findIndex(
        (s) =>
            s.id === liveOrder.status ||
            (s.id === "Delivered" && liveOrder.status === "Completed")
    );
    const progressPct =
        isCancelled || activeStepIdx < 0
            ? 0
            : (activeStepIdx / (PIPELINE_STEPS.length - 1)) * 100;

    const formatPrice = (p: any) =>
        typeof p === "number" ? `EGP ${p.toLocaleString()}` : p || "—";

    return (
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden h-full">
            {/* ─── PROGRESS BAR (matches ProductWizardModal) ─── */}
            <div className="px-5 sm:px-8 py-2.5 bg-[var(--color-surface)] shrink-0 sticky top-0 z-10 border-b border-[var(--color-border-subtle)]">
                <div className="flex items-center justify-between gap-2 mb-2">
                    <span
                        className={`inline-flex items-center text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded border leading-normal select-none ${pillClass}`}
                    >
                        {liveOrder.status}
                    </span>
                    <span className="text-xs font-black text-[var(--color-status-green)]">
                        {liveOrder.total}
                    </span>
                </div>

                <div className="relative flex items-center justify-between py-1">
                    <div className="absolute left-2 right-2 top-1/2 h-1 -translate-y-1/2 rounded-full bg-[var(--color-surface-elevated)] border border-[var(--color-border-subtle)] overflow-hidden">
                        <div
                            className={`h-full rounded-full transition-all duration-500 ease-out ${isCancelled
                                    ? "bg-[var(--color-status-red)]"
                                    : "bg-[var(--color-primary-light)]"
                                }`}
                            style={{ width: `${isCancelled ? 100 : progressPct}%` }}
                        />
                    </div>
                    {PIPELINE_STEPS.map((stepItem, idx) => {
                        const reached = !isCancelled && activeStepIdx >= idx;
                        return (
                            <button
                                key={stepItem.id}
                                type="button"
                                disabled={!onStatusChange}
                                onClick={() => onStatusChange?.(liveOrder, stepItem.id)}
                                title={tr(stepItem.en, stepItem.ar)}
                                aria-label={tr(stepItem.en, stepItem.ar)}
                                className={`relative z-10 w-3.5 h-3.5 rounded-full transition-all duration-300 ease-out ${isCancelled
                                        ? "bg-[var(--color-status-red)]"
                                        : reached
                                            ? "bg-[var(--color-primary-light)]"
                                            : "bg-[var(--color-surface)] border-2 border-[var(--color-border-subtle)]"
                                    } ${onStatusChange ? "cursor-pointer" : "cursor-default"}`}
                            />
                        );
                    })}
                </div>

                <div className="flex items-center justify-between mt-1">
                    {PIPELINE_STEPS.map((stepItem, idx) => {
                        const reached = !isCancelled && activeStepIdx >= idx;
                        return (
                            <span
                                key={stepItem.id}
                                className={`text-[9px] font-bold uppercase tracking-wide ${reached
                                        ? "text-[var(--color-primary-light)]"
                                        : "text-[var(--color-text-muted)]"
                                    }`}
                            >
                                {tr(stepItem.en, stepItem.ar)}
                            </span>
                        );
                    })}
                </div>
            </div>

            {/* ─── BODY ─── */}
            <div className="flex-1 min-h-0 overflow-y-auto scroll-smooth overscroll-contain px-4 sm:px-5 py-4 space-y-4 custom-scrollbar">
                {/* Customer Details */}
                <div className="p-3.5 sm:p-4 rounded-[10px] bg-[var(--color-surface-elevated)] border border-[var(--color-border-subtle)] space-y-3">
                    <div className="flex items-center justify-between gap-2">
                        <span className={eyebrow}>
                            {tr("Customer Details", "بيانات العميل")}
                        </span>
                        {liveOrder.phone && (
                            <a
                                href={`tel:${liveOrder.phone}`}
                                className={`${btnGhost} !rounded-[8px] !px-2.5 !py-1 text-[11px]`}
                            >
                                <i className="bi bi-telephone" aria-hidden="true" />
                                <span>{tr("Call", "اتصال")}</span>
                            </a>
                        )}
                    </div>

                    <div className="p-3 rounded-[10px] bg-[var(--color-surface)] border border-[var(--color-border-subtle)] space-y-2 text-xs">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-[var(--color-text-muted)]">
                                {tr("Name", "الاسم")}
                            </span>
                            <span className="font-bold text-[var(--color-text-primary)] text-end">
                                {liveOrder.customer || "—"}
                            </span>
                        </div>

                        {liveOrder.phone && (
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-[var(--color-text-muted)]">
                                    {tr("Phone", "الهاتف")}
                                </span>
                                <span
                                    dir="ltr"
                                    className="font-mono font-medium text-[var(--color-text-secondary)]"
                                >
                                    {liveOrder.phone}
                                </span>
                            </div>
                        )}

                        {liveOrder.email && (
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-[var(--color-text-muted)]">
                                    {tr("Email", "البريد الإلكتروني")}
                                </span>
                                <span
                                    dir="ltr"
                                    className="font-medium text-[var(--color-text-secondary)] break-all text-end"
                                >
                                    {liveOrder.email}
                                </span>
                            </div>
                        )}

                        {liveOrder.address && (
                            <div className="pt-2 border-t border-[var(--color-border-subtle)] space-y-1">
                                <span className="block text-[10px] font-bold uppercase tracking-wider text-[var(--color-text-muted)]">
                                    {tr("Shipping Address", "عنوان الشحن")}
                                </span>
                                <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                                    {liveOrder.address}
                                </p>
                            </div>
                        )}
                    </div>
                </div>

                {/* Order Manifest */}
                <div className="p-3.5 sm:p-4 rounded-[10px] bg-[var(--color-surface-elevated)] border border-[var(--color-border-subtle)] space-y-3">
                    <div className="flex items-center justify-between gap-2">
                        <span className={eyebrow}>
                            {tr("Order Manifest", "تفاصيل المنتجات")}
                        </span>
                        <span className="text-[11px] font-mono text-[var(--color-text-muted)]">
                            {liveOrder.items?.length || 0} {tr("item(s)", "منتج")}
                        </span>
                    </div>

                    {liveOrder.items?.length ? (
                        <ul className="space-y-2">
                            {liveOrder.items.map((item: any, idx: number) => (
                                <li
                                    key={idx}
                                    className="p-2.5 rounded-[10px] bg-[var(--color-surface)] border border-[var(--color-border-subtle)] flex items-center justify-between gap-3 text-xs"
                                >
                                    <div className="min-w-0 flex-1">
                                        <p className="font-bold text-[var(--color-text-primary)] truncate">
                                            {item.name}
                                        </p>
                                        <p className="text-[11px] text-[var(--color-text-muted)]">
                                            {tr("Qty", "الكمية")}: × {item.qty}
                                        </p>
                                    </div>
                                    <span className="font-bold text-[var(--color-text-primary)] shrink-0">
                                        {formatPrice(item.price)}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="text-xs text-[var(--color-text-muted)] p-3 rounded-[10px] bg-[var(--color-surface)] border border-[var(--color-border-subtle)] text-center">
                            {tr("No line items recorded.", "لا توجد منتجات مسجلة.")}
                        </p>
                    )}

                    <div className="p-3 rounded-[10px] bg-[var(--color-surface)] border border-[var(--color-border-subtle)] flex items-center justify-between">
                        <span className="text-xs font-bold text-[var(--color-text-muted)]">
                            {tr("Order Total", "إجمالي الطلب")}
                        </span>
                        <span className="text-base font-black text-[var(--color-status-green)]">
                            {liveOrder.total}
                        </span>
                    </div>
                </div>

                {/* Quick Status Switcher */}
                {onStatusChange && (
                    <div className="p-3.5 sm:p-4 rounded-[10px] bg-[var(--color-surface-elevated)] border border-[var(--color-border-subtle)] space-y-2.5">
                        <span className={eyebrow}>
                            {tr("Update Status", "تحديث الحالة")}
                        </span>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                            {PIPELINE_STEPS.map((s) => {
                                const active = liveOrder.status === s.id;
                                return (
                                    <button
                                        key={s.id}
                                        type="button"
                                        onClick={() => onStatusChange(liveOrder, s.id)}
                                        className={`py-1.5 px-2.5 rounded-[8px] text-[11px] font-bold border transition-all duration-200 ease-out cursor-pointer ${active
                                                ? "bg-[var(--color-primary-light)] text-white border-[var(--color-primary-light)] shadow-xs"
                                                : "bg-[var(--color-surface)] text-[var(--color-text-secondary)] border-[var(--color-border-subtle)] hover:border-[var(--color-border)]"
                                            }`}
                                    >
                                        {tr(s.en, s.ar)}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                )}
            </div>

            {/* ─── FOOTER ─── */}
            <div className="px-4 sm:px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-[var(--color-border-subtle)] bg-[var(--color-surface)] flex flex-wrap items-center justify-between gap-2 shrink-0 sticky bottom-0 z-10">
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => onDelete(liveOrder)}
                        className={btnIconDanger}
                        aria-label={tr("Delete Order", "حذف الطلب")}
                        title={tr("Delete Order", "حذف الطلب")}
                    >
                        <i className="bi bi-trash3 text-xs" aria-hidden="true" />
                    </button>
                    <button
                        type="button"
                        onClick={() => onCancel(liveOrder)}
                        disabled={isCancelled || isDelivered}
                        className={`${btnGhost} !rounded-[10px] !text-[var(--color-status-amber)]`}
                    >
                        <i className="bi bi-x-circle" aria-hidden="true" />
                        <span>{tr("Cancel Order", "إلغاء الطلب")}</span>
                    </button>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={onClose}
                        className={`${btnGhost} !rounded-[10px]`}
                    >
                        {tr("Close", "إغلاق")}
                    </button>
                    <button
                        type="button"
                        onClick={() => onEdit(liveOrder)}
                        className={`${btnPrimary} !rounded-[10px]`}
                    >
                        <i className="bi bi-pencil" aria-hidden="true" />
                        <span>{tr("Edit Order", "تعديل الطلب")}</span>
                    </button>
                </div>
            </div>
        </div>
    );
};