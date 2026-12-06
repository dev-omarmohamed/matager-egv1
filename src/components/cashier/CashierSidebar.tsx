"use client";

import React from "react";
import {
    LayoutGrid,
    DownloadCloud,
    PauseCircle,
    Zap,
    Store,
    CheckCircle2,
    Package,
    Sparkles,
} from "lucide-react";
import type {
    CashierProduct,
    CashierTeamAccount,
    CashierViewTab,
} from "@/lib/cashier-service";

interface CashierSidebarProps {
    isDark: boolean;
    activeView: CashierViewTab;
    onSelectView: (view: CashierViewTab) => void;
    posProductCount: number;
    storefrontProducts: CashierProduct[];
    heldOrdersCount: number;
    onlineOrdersCount: number;
    importingId: string | null;
    onImportProduct: (product: CashierProduct) => void;
    onImportAllStorefront: () => void;
    storeUid?: string;
    cashierMember?: CashierTeamAccount | null;
    onSignOut?: () => void;
}

export function CashierSidebar({
    isDark,
    activeView,
    onSelectView,
    posProductCount,
    storefrontProducts,
    heldOrdersCount,
    onlineOrdersCount,
    importingId,
    onImportProduct,
    onImportAllStorefront,
    storeUid,
    cashierMember,
    onSignOut,
}: CashierSidebarProps) {
    const navItems: Array<{
        id: CashierViewTab;
        label: string;
        sublabel: string;
        icon: React.ComponentType<{ className?: string }>;
        badge?: number;
        accent?: string;
    }> = [
            {
                id: "catalog",
                label: "POS Catalog",
                sublabel: "POS & Both channels",
                icon: LayoutGrid,
                badge: posProductCount,
            },
            {
                id: "import_storefront",
                label: "Storefront Import",
                sublabel: "Channel: storefront",
                icon: DownloadCloud,
                badge: storefrontProducts.length,
                accent: "amber",
            },
            {
                id: "held_orders",
                label: "Held Orders",
                sublabel: "Paused registers",
                icon: PauseCircle,
                badge: heldOrdersCount,
            },
            {
                id: "online_orders",
                label: "FastCart Queue",
                sublabel: "Live web orders",
                icon: Zap,
                badge: onlineOrdersCount,
            },
        ];

    return (
        <aside
            className={`h-full min-h-0 flex flex-col border-r transition-colors duration-300 ease-out ${isDark
                    ? "bg-[#06070b] border-white/[0.08] text-white"
                    : "bg-white border-slate-200 text-slate-900"
                }`}
        >
            {/* Aside Navigation Views */}
            <div
                className={`p-2.5 border-b space-y-1 transition-colors duration-300 ${isDark ? "border-white/[0.08]" : "border-slate-200"
                    }`}
            >
                <p
                    className={`px-2 py-1 text-[10px] font-bold uppercase tracking-widest ${isDark ? "text-white/40" : "text-slate-400"
                        }`}
                >
                    Workspace Views
                </p>

                {navItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeView === item.id;
                    return (
                        <button
                            key={item.id}
                            type="button"
                            onClick={() => onSelectView(item.id)}
                            className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-left transition-all duration-200 ease-out ${isActive
                                    ? "bg-gradient-to-r from-[#0479E8] to-[#0083FE] text-white shadow-md shadow-blue-500/20 scale-[1.01]"
                                    : isDark
                                        ? "text-white/70 hover:text-white hover:bg-white/[0.05]"
                                        : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                                }`}
                        >
                            <div className="flex items-center gap-2.5 min-w-0">
                                <Icon className="w-4 h-4 shrink-0" />
                                <div className="min-w-0">
                                    <p className="text-xs font-bold truncate leading-tight">{item.label}</p>
                                    <p
                                        className={`text-[10px] truncate transition-colors ${isActive
                                                ? "text-white/80"
                                                : isDark
                                                    ? "text-white/40"
                                                    : "text-slate-400"
                                            }`}
                                    >
                                        {item.sublabel}
                                    </p>
                                </div>
                            </div>

                            {typeof item.badge === "number" && (
                                <span
                                    className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold tabular-nums shrink-0 transition-colors ${isActive
                                            ? "bg-white/20 text-white"
                                            : item.accent === "amber" && item.badge > 0
                                                ? "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                                                : isDark
                                                    ? "bg-white/[0.06] text-white/70"
                                                    : "bg-slate-200/80 text-slate-700"
                                        }`}
                                >
                                    {item.badge}
                                </span>
                            )}
                        </button>
                    );
                })}
            </div>

            {/* Storefront-Only Products List in Aside */}
            <div
                data-lenis-prevent
                className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-2.5 space-y-2 custom-scrollbar"
            >
                <div className="flex items-center justify-between px-1">
                    <span
                        className={`text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 ${isDark ? "text-amber-400" : "text-amber-600"
                            }`}
                    >
                        <Store className="w-3 h-3" />
                        Storefront Channel ({storefrontProducts.length})
                    </span>

                    {storefrontProducts.length > 0 && (
                        <button
                            type="button"
                            onClick={onImportAllStorefront}
                            className="text-[10px] font-bold text-blue-400 hover:underline transition-opacity"
                        >
                            Import All
                        </button>
                    )}
                </div>

                {storefrontProducts.length === 0 ? (
                    <div
                        className={`p-3.5 rounded-xl border text-center space-y-1 transition-colors ${isDark
                                ? "bg-white/[0.02] border-white/[0.06] text-white/45"
                                : "bg-slate-50 border-slate-200 text-slate-500"
                            }`}
                    >
                        <CheckCircle2 className="w-4 h-4 mx-auto text-emerald-400" />
                        <p className="text-[11px] font-semibold">No storefront-only items</p>
                        <p className="text-[10px] opacity-75">
                            All synced items are available on POS.
                        </p>
                    </div>
                ) : (
                    storefrontProducts.map((prod) => {
                        const isImporting = importingId === prod.id;
                        return (
                            <div
                                key={prod.id}
                                className={`p-2 rounded-xl border transition-all duration-200 ${isDark
                                        ? "bg-white/[0.03] hover:bg-white/[0.06] border-white/[0.08]"
                                        : "bg-slate-50 hover:bg-slate-100 border-slate-200"
                                    }`}
                            >
                                <div className="flex items-center gap-2">
                                    <div className="w-9 h-9 rounded-lg overflow-hidden bg-black/40 shrink-0 border border-white/10">
                                        <img
                                            src={prod.image}
                                            alt={prod.name}
                                            className="w-full h-full object-cover"
                                        />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <p className="text-[11px] font-bold truncate">{prod.name}</p>
                                        <p
                                            className={`text-[10px] truncate ${isDark ? "text-white/45" : "text-slate-500"
                                                }`}
                                        >
                                            {prod.price.toLocaleString()} {prod.currency} · {prod.stock} left
                                        </p>
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    disabled={isImporting}
                                    onClick={() => onImportProduct(prod)}
                                    className="mt-2 w-full py-1.5 px-2 rounded-lg bg-gradient-to-r from-[#0479E8] to-[#0083FE] hover:brightness-110 text-white text-[10px] font-bold flex items-center justify-center gap-1 transition-all disabled:opacity-50"
                                >
                                    <Sparkles className="w-3 h-3" />
                                    <span>{isImporting ? "Importing..." : "Import to POS"}</span>
                                </button>
                            </div>
                        );
                    })
                )}
            </div>

            <div
                className={`p-2.5 border-t text-[10px] space-y-1.5 ${isDark
                        ? "border-white/[0.08] text-white/60 bg-black/30"
                        : "border-slate-200 text-slate-600 bg-slate-50"
                    }`}
            >
                {cashierMember && (
                    <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-inherit">
                        <div className="min-w-0">
                            <p className="font-bold truncate">{cashierMember.name}</p>
                            <p className="text-[9px] opacity-70 truncate">
                                {cashierMember.role} · {cashierMember.employeeId}
                                {storeUid ? ` · ${storeUid.slice(0, 8)}` : ""}
                            </p>
                        </div>
                        {onSignOut && (
                            <button
                                type="button"
                                onClick={onSignOut}
                                className="text-[9px] font-bold text-red-400 hover:underline shrink-0"
                            >
                                Switch
                            </button>
                        )}
                    </div>
                )}
                <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1">
                        <Package className="w-3 h-3 text-blue-400" />
                        Live RTDB Sync
                    </span>
                    <span className="font-semibold text-emerald-400">Connected</span>
                </div>
            </div>
        </aside>
    );
}