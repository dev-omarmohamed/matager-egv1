"use client";

import React, { useState } from "react";
import { useDash } from "@/lib/useDash";
import type { AdPlatform, LiveAdPixel } from "@/lib/storeowner-service";
import { inputCls, btnPrimary, btnGhost, eyebrow } from "./ui/styles";

export const AD_PLATFORMS: {
    id: AdPlatform;
    label: string;
    arLabel: string;
    icon: string;
    placeholderId: string;
    supportsCapi: boolean;
    noteEn: string;
    noteAr: string;
}[] = [
        {
            id: "meta",
            label: "Meta Pixel (FB & IG)",
            arLabel: "ميتا بيكسل (فيسبوك وإنستغرام)",
            icon: "bi-meta",
            placeholderId: "123456789012345",
            supportsCapi: true,
            noteEn: "Social commerce, retargeting & lookalike audiences (supports CAPI).",
            noteAr: "إعلانات السوشيال وإعادة الاستهداف وبناء الجماهير المشابهة (يدعم CAPI).",
        },
        {
            id: "google",
            label: "Google Tag (GA4 & Ads)",
            arLabel: "وسم جوجل (GA4 وإعلانات جوجل)",
            icon: "bi-google",
            placeholderId: "G-XXXXXXXXXX / AW-123456789",
            supportsCapi: true,
            noteEn: "High-intent Search, Shopping & YouTube ad conversions + GA4 analytics.",
            noteAr: "تحويلات البحث والتسوق ويوتيوب وتحليلات GA4.",
        },
        {
            id: "tiktok",
            label: "TikTok Pixel",
            arLabel: "تيك توك بيكسل",
            icon: "bi-tiktok",
            placeholderId: "CXXXXXXXXXXXXXXXXX",
            supportsCapi: true,
            noteEn: "Short-form video ad conversion tracking & Events API.",
            noteAr: "تتبع تحويلات إعلانات الفيديو القصيرة وواجهة الأحداث.",
        },
        {
            id: "snapchat",
            label: "Snapchat Pixel",
            arLabel: "سناب شات بيكسل",
            icon: "bi-snapchat",
            placeholderId: "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx",
            supportsCapi: true,
            noteEn: "Popular across Egypt & MENA for mobile-first e-commerce.",
            noteAr: "شائع في مصر والشرق الأوسط للمتاجر المعتمدة على الموبايل.",
        },
        {
            id: "pinterest",
            label: "Pinterest Tag",
            arLabel: "وسم بنترست",
            icon: "bi-pinterest",
            placeholderId: "2612345678901",
            supportsCapi: false,
            noteEn: "Ideal for home decor, fashion, and lifestyle niches.",
            noteAr: "مثالي لمتاجر الديكور والأزياء ومنتجات اللايف ستايل.",
        },
        {
            id: "x",
            label: "X (Twitter) Pixel",
            arLabel: "بيكسل إكس (تويتر)",
            icon: "bi-twitter-x",
            placeholderId: "o1abc",
            supportsCapi: false,
            noteEn: "Tracks web conversions from X ad campaigns.",
            noteAr: "يتتبع تحويلات الموقع من حملات إكس الإعلانية.",
        },
        {
            id: "linkedin",
            label: "LinkedIn Insight Tag",
            arLabel: "وسم لينكدإن",
            icon: "bi-linkedin",
            placeholderId: "1234567",
            supportsCapi: false,
            noteEn: "Best suited for B2B e-commerce and lead generation.",
            noteAr: "الأفضل لتجارة B2B واستهداف الشركات.",
        },
    ];

export const CORE_ECOMMERCE_EVENTS = [
    { id: "PageView", en: "PageView", ar: "زيارة صفحة" },
    { id: "ViewContent", en: "ViewContent", ar: "عرض منتج" },
    { id: "Search", en: "Search", ar: "بحث" },
    { id: "AddToCart", en: "AddToCart", ar: "إضافة للسلة" },
    { id: "InitiateCheckout", en: "InitiateCheckout", ar: "بدء الدفع" },
    { id: "AddPaymentInfo", en: "AddPaymentInfo", ar: "إضافة بيانات الدفع / COD" },
    { id: "Purchase", en: "Purchase", ar: "إتمام الشراء" },
];

export const DATA_LAYER_PARAMS = [
    { id: "value", hintEn: "Order/cart total for ROAS", hintAr: "إجمالي السعر لحساب العائد" },
    { id: "currency", hintEn: "3-letter code (EGP, USD)", hintAr: "العملة (EGP, USD)" },
    { id: "content_ids", hintEn: "Product IDs / SKUs", hintAr: "معرّفات المنتجات" },
    { id: "content_type", hintEn: "product / product_group", hintAr: "نوع المحتوى" },
    { id: "num_items", hintEn: "Total cart item qty", hintAr: "عدد القطع" },
    { id: "search_string", hintEn: "Search bar keyword", hintAr: "كلمة البحث" },
];

interface AdTrackingModalProps {
    initialData?: Partial<LiveAdPixel>;
    onCancel: () => void;
    onSave: (payload: Partial<LiveAdPixel>) => Promise<void>;
}

export const AdTrackingModal: React.FC<AdTrackingModalProps> = ({
    initialData,
    onCancel,
    onSave,
}) => {
    const { tr } = useDash();
    const isEdit = Boolean(initialData?.id);

    const [platform, setPlatform] = useState<AdPlatform>(
        initialData?.platform || "meta"
    );
    const [name, setName] = useState(initialData?.name || "");
    const [pixelId, setPixelId] = useState(initialData?.pixelId || "");
    const [enabled, setEnabled] = useState<boolean>(initialData?.enabled ?? true);

    const [serverSideEnabled, setServerSideEnabled] = useState<boolean>(
        initialData?.serverSideEnabled ?? false
    );
    const [accessToken, setAccessToken] = useState(
        initialData?.accessToken || ""
    );
    const [testEventCode, setTestEventCode] = useState(
        initialData?.testEventCode || ""
    );

    const [events, setEvents] = useState<string[]>(
        initialData?.events?.length
            ? initialData.events
            : CORE_ECOMMERCE_EVENTS.map((e) => e.id)
    );
    const [parameters, setParameters] = useState<string[]>(
        initialData?.parameters?.length
            ? initialData.parameters
            : DATA_LAYER_PARAMS.map((p) => p.id)
    );
    const [advancedMatching, setAdvancedMatching] = useState({
        email: initialData?.advancedMatching?.email ?? true,
        phone: initialData?.advancedMatching?.phone ?? true,
        fullName: initialData?.advancedMatching?.fullName ?? true,
        location: initialData?.advancedMatching?.location ?? true,
    });

    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const activePlatform =
        AD_PLATFORMS.find((p) => p.id === platform) || AD_PLATFORMS[0];

    const toggleList = (
        list: string[],
        setList: React.Dispatch<React.SetStateAction<string[]>>,
        item: string
    ) => {
        setList((prev) =>
            prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
        );
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!pixelId.trim()) {
            setError(
                tr(
                    "Please enter the Pixel ID or Measurement ID.",
                    "يرجى إدخال معرّف البيكسل أو القياس."
                )
            );
            return;
        }
        try {
            setBusy(true);
            setError(null);
            await onSave({
                id: initialData?.id,
                platform,
                name: name.trim() || activePlatform.label,
                pixelId: pixelId.trim(),
                enabled,
                serverSideEnabled,
                accessToken: serverSideEnabled ? accessToken.trim() : "",
                testEventCode: serverSideEnabled ? testEventCode.trim() : "",
                events,
                parameters,
                advancedMatching,
            });
            onCancel();
        } catch (err: any) {
            setError(
                err?.message ||
                tr("Failed to save tracking pixel.", "تعذّر حفظ بيانات التتبع.")
            );
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden h-full">
            <div className="flex-1 min-h-0 overflow-y-auto scroll-smooth overscroll-contain px-4 sm:px-5 py-4 space-y-4 custom-scrollbar">
                {error && (
                    <div
                        role="alert"
                        className="p-3 rounded-[10px] flex items-center gap-2 text-xs bg-[var(--color-status-red-bg)] border border-[var(--color-status-red-border)] text-[var(--color-status-red)]"
                    >
                        <i className="bi bi-exclamation-circle shrink-0" />
                        <span className="font-medium">{error}</span>
                    </div>
                )}

                {/* 1. Platform Selector */}
                <div className="p-3.5 rounded-[10px] bg-[var(--color-surface-elevated)] border border-[var(--color-border-subtle)] space-y-2.5">
                    <span className={eyebrow}>
                        {tr("Ad Channel / Pixel Platform", "منصة الإعلانات والبيكسل")}
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                        {AD_PLATFORMS.map((p) => {
                            const selected = platform === p.id;
                            return (
                                <button
                                    key={p.id}
                                    type="button"
                                    onClick={() => setPlatform(p.id)}
                                    className={`flex items-center gap-2 px-2.5 py-2 rounded-[8px] border text-[11px] font-bold text-start transition-all cursor-pointer ${selected
                                            ? "bg-[var(--color-primary-light)] text-white border-[var(--color-primary-light)] shadow-xs"
                                            : "bg-[var(--color-surface)] text-[var(--color-text-secondary)] border-[var(--color-border-subtle)] hover:border-[var(--color-border)]"
                                        }`}
                                >
                                    <i className={`bi ${p.icon} text-xs shrink-0`} />
                                    <span className="truncate">{tr(p.label, p.arLabel)}</span>
                                </button>
                            );
                        })}
                    </div>
                    <p className="text-[11px] text-[var(--color-text-muted)]">
                        {tr(activePlatform.noteEn, activePlatform.noteAr)}
                    </p>
                </div>

                {/* 2. Pixel Identity & Status */}
                <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs font-bold text-[var(--color-text-primary)] font-subtitle mb-1">
                                {tr("Label (Optional)", "اسم توضيحي (اختياري)")}
                            </label>
                            <input
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder={activePlatform.label}
                                className={`${inputCls} !rounded-[10px]`}
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-[var(--color-text-primary)] font-subtitle mb-1">
                                {tr("Pixel / Tag ID", "معرّف البيكسل (Pixel ID)")}{" "}
                                <span className="text-[var(--color-status-red)]">*</span>
                            </label>
                            <input
                                type="text"
                                dir="ltr"
                                required
                                value={pixelId}
                                onChange={(e) => setPixelId(e.target.value)}
                                placeholder={activePlatform.placeholderId}
                                className={`${inputCls} !rounded-[10px] font-mono text-start`}
                            />
                        </div>
                    </div>

                    <label className="p-3 rounded-[10px] bg-[var(--color-surface-elevated)] border border-[var(--color-border-subtle)] flex items-center justify-between gap-3 cursor-pointer">
                        <div>
                            <p className="text-xs font-bold text-[var(--color-text-primary)]">
                                {tr("Enable Pixel Tracking", "تفعيل تتبع البيكسل")}
                            </p>
                            <p className="text-[11px] text-[var(--color-text-muted)]">
                                {tr(
                                    "Fire storefront events automatically when active.",
                                    "إرسال أحداث المتجر تلقائياً أثناء التفعيل."
                                )}
                            </p>
                        </div>
                        <input
                            type="checkbox"
                            checked={enabled}
                            onChange={(e) => setEnabled(e.target.checked)}
                            className="w-5 h-5 rounded accent-[var(--color-primary-light)] cursor-pointer shrink-0"
                        />
                    </label>
                </div>

                {/* 3. Server-Side Tracking (CAPI) */}
                <div className="p-3.5 rounded-[10px] bg-[var(--color-surface-elevated)] border border-[var(--color-border-subtle)] space-y-3">
                    <label className="flex items-center justify-between gap-3 cursor-pointer">
                        <div>
                            <span className={eyebrow}>
                                {tr(
                                    "Server-Side Tracking (CAPI / Events API)",
                                    "التتبع عبر الخادم (Server-Side / CAPI)"
                                )}
                            </span>
                            <p className="text-[11px] text-[var(--color-text-muted)] mt-0.5">
                                {tr(
                                    "Bypasses browser ad-blockers & iOS privacy restrictions.",
                                    "يتجاوز مانعات الإعلانات وقيود الخصوصية لمنع فقدان البيانات."
                                )}
                            </p>
                        </div>
                        <input
                            type="checkbox"
                            checked={serverSideEnabled}
                            onChange={(e) => setServerSideEnabled(e.target.checked)}
                            className="w-5 h-5 rounded accent-[var(--color-primary-light)] cursor-pointer shrink-0"
                        />
                    </label>

                    {serverSideEnabled && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                            <div>
                                <label className="block text-[11px] font-bold text-[var(--color-text-primary)] mb-1">
                                    {tr("Access Token / API Key", "رمز الوصول (Access Token)")}
                                </label>
                                <input
                                    type="password"
                                    dir="ltr"
                                    value={accessToken}
                                    onChange={(e) => setAccessToken(e.target.value)}
                                    placeholder="EAAB..."
                                    className={`${inputCls} !rounded-[10px] font-mono text-start`}
                                />
                            </div>
                            <div>
                                <label className="block text-[11px] font-bold text-[var(--color-text-primary)] mb-1">
                                    {tr("Test Event Code (Optional)", "كود الاختبار (اختياري)")}
                                </label>
                                <input
                                    type="text"
                                    dir="ltr"
                                    value={testEventCode}
                                    onChange={(e) => setTestEventCode(e.target.value)}
                                    placeholder="TEST12345"
                                    className={`${inputCls} !rounded-[10px] font-mono text-start`}
                                />
                            </div>
                        </div>
                    )}
                </div>

                {/* 4. Core E-Commerce Events */}
                <div className="p-3.5 rounded-[10px] bg-[var(--color-surface-elevated)] border border-[var(--color-border-subtle)] space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                        <span className={eyebrow}>
                            {tr("Core E-Commerce Events", "أحداث المتجر الأساسية")}
                        </span>
                        <button
                            type="button"
                            onClick={() =>
                                setEvents(
                                    events.length === CORE_ECOMMERCE_EVENTS.length
                                        ? []
                                        : CORE_ECOMMERCE_EVENTS.map((e) => e.id)
                                )
                            }
                            className="text-[11px] font-bold text-[var(--color-primary-light)] hover:underline cursor-pointer"
                        >
                            {events.length === CORE_ECOMMERCE_EVENTS.length
                                ? tr("Clear All", "إلغاء الكل")
                                : tr("Select All", "تحديد الكل")}
                        </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                        {CORE_ECOMMERCE_EVENTS.map((ev) => {
                            const active = events.includes(ev.id);
                            return (
                                <button
                                    key={ev.id}
                                    type="button"
                                    onClick={() => toggleList(events, setEvents, ev.id)}
                                    className={`px-2.5 py-1.5 rounded-[8px] border text-[11px] font-bold transition-all cursor-pointer ${active
                                            ? "bg-[var(--color-primary-light)]/12 border-[var(--color-primary-light)] text-[var(--color-primary-light)]"
                                            : "bg-[var(--color-surface)] border-[var(--color-border-subtle)] text-[var(--color-text-muted)]"
                                        }`}
                                >
                                    {ev.id}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* 5. Data Layer Parameters */}
                <div className="p-3.5 rounded-[10px] bg-[var(--color-surface-elevated)] border border-[var(--color-border-subtle)] space-y-2.5">
                    <span className={eyebrow}>
                        {tr("Data Layer Parameters", "معاملات البيانات (Parameters)")}
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {DATA_LAYER_PARAMS.map((param) => {
                            const active = parameters.includes(param.id);
                            return (
                                <label
                                    key={param.id}
                                    className={`flex items-center justify-between gap-2 p-2 rounded-[8px] border cursor-pointer transition-colors ${active
                                            ? "bg-[var(--color-surface)] border-[var(--color-primary-light)]/45"
                                            : "bg-[var(--color-surface)] border-[var(--color-border-subtle)] opacity-70"
                                        }`}
                                >
                                    <div className="min-w-0">
                                        <span className="block text-[11px] font-mono font-bold text-[var(--color-text-primary)]">
                                            {param.id}
                                        </span>
                                        <span className="block text-[10px] text-[var(--color-text-muted)] truncate">
                                            {tr(param.hintEn, param.hintAr)}
                                        </span>
                                    </div>
                                    <input
                                        type="checkbox"
                                        checked={active}
                                        onChange={() =>
                                            toggleList(parameters, setParameters, param.id)
                                        }
                                        className="w-4 h-4 rounded accent-[var(--color-primary-light)] shrink-0"
                                    />
                                </label>
                            );
                        })}
                    </div>
                </div>

                {/* 6. Customer Information (Advanced Matching) */}
                <div className="p-3.5 rounded-[10px] bg-[var(--color-surface-elevated)] border border-[var(--color-border-subtle)] space-y-2.5">
                    <span className={eyebrow}>
                        {tr(
                            "Customer Info (Hashed Advanced Matching)",
                            "بيانات العميل المشفرة (Advanced Matching)"
                        )}
                    </span>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                        {(
                            [
                                ["email", tr("Email address", "البريد الإلكتروني")],
                                ["phone", tr("Phone number", "رقم الهاتف")],
                                ["fullName", tr("First & last name", "الاسم الأول والأخير")],
                                [
                                    "location",
                                    tr("City, governorate & postal", "المدينة والمحافظة والرمز البريدي"),
                                ],
                            ] as const
                        ).map(([key, label]) => (
                            <label
                                key={key}
                                className="flex items-center gap-2 p-2 rounded-[8px] bg-[var(--color-surface)] border border-[var(--color-border-subtle)] cursor-pointer"
                            >
                                <input
                                    type="checkbox"
                                    checked={advancedMatching[key]}
                                    onChange={(e) =>
                                        setAdvancedMatching((prev) => ({
                                            ...prev,
                                            [key]: e.target.checked,
                                        }))
                                    }
                                    className="w-4 h-4 rounded accent-[var(--color-primary-light)] shrink-0"
                                />
                                <span className="text-[11px] font-medium text-[var(--color-text-secondary)] truncate">
                                    {label}
                                </span>
                            </label>
                        ))}
                    </div>
                </div>
            </div>

            {/* ─── FOOTER ─── */}
            <div className="px-4 sm:px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-[var(--color-border-subtle)] bg-[var(--color-surface)] flex items-center justify-end gap-2 shrink-0 sticky bottom-0 z-10">
                <button
                    type="button"
                    onClick={onCancel}
                    disabled={busy}
                    className={`${btnGhost} !rounded-[10px] flex-1 sm:flex-none !px-4`}
                >
                    {tr("Cancel", "إلغاء")}
                </button>
                <button
                    type="button"
                    onClick={handleSave}
                    disabled={busy}
                    className={`${btnPrimary} !rounded-[10px] flex-1 sm:flex-none !px-5`}
                >
                    {busy ? (
                        <i className="bi bi-arrow-repeat animate-spin" />
                    ) : (
                        <i className="bi bi-check2-circle" />
                    )}
                    <span>
                        {isEdit
                            ? tr("Save Pixel", "حفظ التعديلات")
                            : tr("Add Tracking Pixel", "إضافة البيكسل")}
                    </span>
                </button>
            </div>
        </div>
    );
};