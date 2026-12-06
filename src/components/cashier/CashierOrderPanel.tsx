"use client";

import React from "react";
import {
    Trash2,
    X,
    ArrowLeft,
    ArrowRight,
    Receipt,
    Minus,
    Plus,
    UserPlus,
    Banknote,
    CreditCard,
    QrCode,
    Smartphone,
    CheckCircle2,
    Printer,
    Zap,
} from "lucide-react";
import type { CartLine, RightPanelStep, RightSubView } from "@/lib/cashier-service";

interface CashierOrderPanelProps {
    isDark: boolean;
    isDrawer?: boolean;
    onCloseDrawer?: () => void;
    rightStep: RightPanelStep;
    onChangeStep: (step: RightPanelStep) => void;
    rightSubView: RightSubView;
    onChangeSubView: (view: RightSubView) => void;
    orderNumber: string;
    cart: CartLine[];
    totalCartItems: number;
    subtotal: number;
    discountAmount: number;
    appliedDiscountRate: number;
    vatAmount: number;
    totalDue: number;
    tenderedAmount: number;
    changeDue: number;
    onSelectTendered: (amt: number) => void;
    paymentMethod: "Cash" | "Card" | "Wallet" | "Mada";
    onSelectPaymentMethod: (method: "Cash" | "Card" | "Wallet" | "Mada") => void;
    customerName: string;
    customerPhone: string;
    onCustomerNameChange: (v: string) => void;
    onCustomerPhoneChange: (v: string) => void;
    onClearCustomer: () => void;
    discountCode: string;
    discountFeedback: string;
    onDiscountCodeChange: (v: string) => void;
    onApplyDiscount: () => void;
    onUpdateQty: (productId: string, delta: number) => void;
    onRemoveLine: (productId: string) => void;
    onClearCart: () => void;
    onCompletePayment: () => void;
    isProcessing: boolean;
    completedOrder: any;
    storeName: string;
    terminalNodeId: string;
    cashierName: string;
    shiftOpenTime: string;
    onLockShift: () => void;
    onlineFastCartOrders: any[];
}

export function CashierOrderPanel({
    isDark,
    isDrawer = false,
    onCloseDrawer,
    rightStep,
    onChangeStep,
    rightSubView,
    onChangeSubView,
    orderNumber,
    cart,
    totalCartItems,
    subtotal,
    discountAmount,
    appliedDiscountRate,
    vatAmount,
    totalDue,
    tenderedAmount,
    changeDue,
    onSelectTendered,
    paymentMethod,
    onSelectPaymentMethod,
    customerName,
    customerPhone,
    onCustomerNameChange,
    onCustomerPhoneChange,
    onClearCustomer,
    discountCode,
    discountFeedback,
    onDiscountCodeChange,
    onApplyDiscount,
    onUpdateQty,
    onRemoveLine,
    onClearCart,
    onCompletePayment,
    isProcessing,
    completedOrder,
    storeName,
    terminalNodeId,
    cashierName,
    shiftOpenTime,
    onLockShift,
    onlineFastCartOrders,
}: CashierOrderPanelProps) {
    const surfaceClass = isDark
        ? "bg-[#07080c]/95 border-white/[0.08] text-white"
        : "bg-white/95 border-slate-200 text-slate-900";
    const cardClass = isDark
        ? "bg-white/[0.03] border-white/[0.08]"
        : "bg-slate-50 border-slate-200";
    const inputClass = isDark
        ? "bg-white/[0.04] border-white/[0.1] text-white placeholder:text-white/30"
        : "bg-white border-slate-300 text-slate-900 placeholder:text-slate-400";

    if (rightSubView === "customer") {
        return (
            <div className={`flex flex-col h-full min-h-0 backdrop-blur-xl ${surfaceClass}`}>
                <div className="shrink-0 px-3.5 py-3 border-b border-inherit flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => onChangeSubView("checkout")}
                            className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400 hover:bg-blue-500/20"
                        >
                            <ArrowLeft className="w-3.5 h-3.5" />
                        </button>
                        <div>
                            <span className="text-[9px] font-bold uppercase tracking-widest text-blue-400 block">
                                Customer Profile
                            </span>
                            <p className="text-xs font-bold">Attach Customer</p>
                        </div>
                    </div>
                    {isDrawer && onCloseDrawer && (
                        <button type="button" onClick={onCloseDrawer} className="p-1.5 rounded-lg opacity-70">
                            <X className="w-4 h-4" />
                        </button>
                    )}
                </div>

                <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-3 text-xs">
                    <div>
                        <label className="opacity-65 block mb-1">Customer Name</label>
                        <input
                            type="text"
                            value={customerName}
                            onChange={(e) => onCustomerNameChange(e.target.value)}
                            placeholder="e.g. Tamer Hosny"
                            className={`w-full border rounded-[10px] p-2.5 focus:outline-none focus:border-blue-500 ${inputClass}`}
                        />
                    </div>
                    <div>
                        <label className="opacity-65 block mb-1">Phone Number</label>
                        <input
                            type="tel"
                            value={customerPhone}
                            onChange={(e) => onCustomerPhoneChange(e.target.value)}
                            placeholder="e.g. +20 100 000 0000"
                            className={`w-full border rounded-[10px] p-2.5 focus:outline-none focus:border-blue-500 ${inputClass}`}
                        />
                    </div>
                </div>

                <div className="shrink-0 p-3 border-t border-inherit flex gap-2">
                    <button
                        type="button"
                        onClick={() => onChangeSubView("checkout")}
                        className={`flex-1 py-2.5 px-3 rounded-[10px] border text-xs font-semibold ${cardClass}`}
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={() => onChangeSubView("checkout")}
                        className="flex-1 py-2.5 px-3 rounded-[10px] bg-gradient-to-r from-[#0479E8] to-[#0083FE] text-xs font-bold text-white"
                    >
                        Save
                    </button>
                </div>
            </div>
        );
    }

    if (rightSubView === "receipt" && completedOrder) {
        return (
            <div className={`flex flex-col h-full min-h-0 backdrop-blur-xl ${surfaceClass}`}>
                <div className="shrink-0 px-3.5 py-3 border-b border-inherit flex items-center justify-between">
                    <div>
                        <span className="text-[9px] font-bold uppercase tracking-widest text-emerald-400 block">
                            Paid · {completedOrder.id}
                        </span>
                        <p className="text-xs font-bold">Receipt Summary</p>
                    </div>
                    <button
                        type="button"
                        onClick={() => {
                            onChangeSubView("checkout");
                            onChangeStep(1);
                        }}
                        className="p-1.5 rounded-lg opacity-70 hover:opacity-100"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-3">
                    <div className="p-3.5 rounded-[10px] bg-white text-neutral-900 space-y-3 text-xs border border-slate-200">
                        <div className="text-center border-b border-dashed border-neutral-300 pb-2.5">
                            <p className="text-sm font-black uppercase text-black">{storeName}</p>
                            <p className="text-[10px] text-neutral-500">
                                Node {terminalNodeId} · {completedOrder.timeString}
                            </p>
                        </div>
                        <div className="space-y-1.5 text-[11px]">
                            {completedOrder.items.map((line: CartLine, i: number) => (
                                <div key={i} className="flex justify-between">
                                    <span className="truncate pr-2 font-semibold">
                                        {line.quantity}× {line.product.name}
                                    </span>
                                    <span className="font-bold shrink-0">
                                        {(line.product.price * line.quantity).toLocaleString()} EGP
                                    </span>
                                </div>
                            ))}
                        </div>
                        <div className="border-t border-dashed border-neutral-300 pt-2 space-y-1 text-[11px]">
                            <div className="flex justify-between font-black text-sm border-t border-neutral-800 pt-1 text-black">
                                <span>TOTAL</span>
                                <span>{completedOrder.totalDue.toLocaleString()} EGP</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="shrink-0 p-3 border-t border-inherit flex gap-2">
                    <button
                        type="button"
                        onClick={() => window.print()}
                        className={`flex-1 py-2.5 px-3 rounded-[10px] border text-xs font-semibold flex items-center justify-center gap-1.5 ${cardClass}`}
                    >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Print</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            onChangeSubView("checkout");
                            onChangeStep(1);
                            onCloseDrawer?.();
                        }}
                        className="flex-1 py-2.5 px-3 rounded-[10px] bg-gradient-to-r from-[#0479E8] to-[#0083FE] text-xs font-bold text-white"
                    >
                        Next Order
                    </button>
                </div>
            </div>
        );
    }

    if (rightSubView === "close_shift") {
        return (
            <div className={`flex flex-col h-full min-h-0 backdrop-blur-xl ${surfaceClass}`}>
                <div className="shrink-0 px-3.5 py-3 border-b border-inherit flex items-center justify-between">
                    <div>
                        <span className="text-[9px] font-bold uppercase tracking-widest text-red-400 block">
                            Node {terminalNodeId}
                        </span>
                        <p className="text-xs font-bold">Close Register Shift</p>
                    </div>
                    <button type="button" onClick={() => onChangeSubView("checkout")} className="p-1.5">
                        <X className="w-4 h-4" />
                    </button>
                </div>

                <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-3 text-xs">
                    <div className={`p-3 rounded-[10px] border space-y-1.5 ${cardClass}`}>
                        <div className="flex justify-between">
                            <span className="opacity-60">Cashier</span>
                            <span className="font-semibold">{cashierName}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="opacity-60">Shift Opened</span>
                            <span>{shiftOpenTime}</span>
                        </div>
                    </div>
                </div>

                <div className="shrink-0 p-3 border-t border-inherit flex gap-2">
                    <button
                        type="button"
                        onClick={() => onChangeSubView("checkout")}
                        className={`flex-1 py-2.5 px-3 rounded-[10px] border text-xs font-semibold ${cardClass}`}
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={onLockShift}
                        className="flex-1 py-2.5 px-3 rounded-[10px] bg-red-600 hover:bg-red-500 text-xs font-bold text-white"
                    >
                        Lock Shift
                    </button>
                </div>
            </div>
        );
    }

    if (rightSubView === "online_orders") {
        return (
            <div className={`flex flex-col h-full min-h-0 backdrop-blur-xl ${surfaceClass}`}>
                <div className="shrink-0 px-3.5 py-3 border-b border-inherit flex items-center justify-between">
                    <div>
                        <span className="text-[9px] font-bold uppercase tracking-widest text-blue-400 block">
                            Live Storefront Sync
                        </span>
                        <p className="text-xs font-bold">FastCart Orders ({onlineFastCartOrders.length})</p>
                    </div>
                    <button type="button" onClick={() => onChangeSubView("checkout")} className="p-1.5">
                        <X className="w-4 h-4" />
                    </button>
                </div>

                <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-2.5 text-xs">
                    {onlineFastCartOrders.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center text-center p-6 opacity-50">
                            <Zap className="w-7 h-7 mb-2 text-blue-400" />
                            <p className="font-semibold">No incoming online orders</p>
                        </div>
                    ) : (
                        onlineFastCartOrders.map((ord, idx) => (
                            <div key={ord.id || idx} className={`p-3 rounded-[10px] border space-y-1 ${cardClass}`}>
                                <div className="flex justify-between">
                                    <span className="font-bold text-blue-400">{ord.id}</span>
                                    <span className="font-bold text-emerald-400">
                                        {Number(ord.amount || 0).toLocaleString()} EGP
                                    </span>
                                </div>
                                <p className="opacity-75">{ord.customer_name}</p>
                            </div>
                        ))
                    )}
                </div>
            </div>
        );
    }

    const stepTabs: Array<{ step: RightPanelStep; label: string }> = [
        { step: 1, label: `Items (${totalCartItems})` },
        { step: 2, label: "Details" },
        { step: 3, label: "Pay" },
    ];

    return (
        <div className={`flex flex-col h-full min-h-0 backdrop-blur-xl ${surfaceClass}`}>
            <div className="shrink-0 px-3.5 py-2.5 border-b border-inherit space-y-2">
                <div className="flex items-center justify-between gap-2">
                    <span className="text-[9px] font-bold uppercase tracking-widest opacity-50">
                        Step {rightStep} of 3 · {orderNumber}
                    </span>
                    <div className="flex items-center gap-1">
                        {cart.length > 0 && (
                            <button
                                type="button"
                                onClick={onClearCart}
                                className="p-1.5 rounded-lg opacity-50 hover:text-red-400 hover:bg-red-500/10"
                                title="Clear cart"
                            >
                                <Trash2 className="w-3.5 h-3.5" />
                            </button>
                        )}
                        {isDrawer && onCloseDrawer && (
                            <button type="button" onClick={onCloseDrawer} className="p-1.5 rounded-lg opacity-70">
                                <X className="w-4 h-4" />
                            </button>
                        )}
                    </div>
                </div>

                <div className={`grid grid-cols-3 gap-1 p-1 rounded-[10px] border ${cardClass}`}>
                    {stepTabs.map((tab) => {
                        const active = rightStep === tab.step;
                        return (
                            <button
                                key={tab.step}
                                type="button"
                                onClick={() => onChangeStep(tab.step)}
                                className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold transition-all truncate ${active
                                        ? "bg-gradient-to-r from-[#0479E8] to-[#0083FE] text-white shadow-sm"
                                        : "opacity-65 hover:opacity-100"
                                    }`}
                            >
                                {tab.label}
                            </button>
                        );
                    })}
                </div>
            </div>

            {rightStep === 1 && (
                <>
                    <div
                        data-lenis-prevent
                        className="flex-1 min-h-0 overflow-y-auto p-3 space-y-2 custom-scrollbar"
                    >
                        {cart.length === 0 ? (
                            <div className="h-full flex flex-col items-center justify-center text-center px-6 py-10 opacity-50">
                                <Receipt className="w-6 h-6 mb-2" />
                                <p className="text-xs font-semibold">Cart is empty</p>
                                <p className="text-[11px] mt-1">Tap any POS product to add</p>
                            </div>
                        ) : (
                            cart.map((line) => (
                                <div
                                    key={line.product.id}
                                    className={`p-2.5 rounded-[10px] border flex gap-2.5 ${cardClass}`}
                                >
                                    <img
                                        src={line.product.image}
                                        alt={line.product.name}
                                        className="w-11 h-11 rounded-lg object-cover shrink-0 bg-black/40"
                                    />
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-start justify-between gap-2">
                                            <p className="text-xs font-semibold truncate">{line.product.name}</p>
                                            <button
                                                type="button"
                                                onClick={() => onRemoveLine(line.product.id)}
                                                className="opacity-40 hover:text-red-400"
                                            >
                                                <X className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                        <p className="text-[10px] opacity-50 truncate">{line.product.sku}</p>
                                        <div className="flex items-center justify-between mt-2">
                                            <div className="inline-flex items-center gap-1 rounded-lg border border-inherit p-0.5">
                                                <button
                                                    type="button"
                                                    onClick={() => onUpdateQty(line.product.id, -1)}
                                                    className="w-5 h-5 rounded-md flex items-center justify-center"
                                                >
                                                    <Minus className="w-3 h-3" />
                                                </button>
                                                <span className="text-xs font-bold w-5 text-center tabular-nums">
                                                    {line.quantity}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => onUpdateQty(line.product.id, 1)}
                                                    className="w-5 h-5 rounded-md flex items-center justify-center"
                                                >
                                                    <Plus className="w-3 h-3" />
                                                </button>
                                            </div>
                                            <p className="text-xs font-bold tabular-nums">
                                                {(line.product.price * line.quantity).toLocaleString()} {line.product.currency}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>

                    <div className="shrink-0 p-3 border-t border-inherit space-y-2.5">
                        <div className="flex items-center justify-between text-xs px-1">
                            <span className="opacity-65">Total (incl. VAT)</span>
                            <span className="text-base font-black tabular-nums">
                                {totalDue.toLocaleString()} EGP
                            </span>
                        </div>
                        <button
                            type="button"
                            onClick={() => onChangeStep(2)}
                            disabled={cart.length === 0}
                            className="w-full py-2.5 px-4 bg-gradient-to-r from-[#0479E8] to-[#0083FE] text-white rounded-[10px] text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-35"
                        >
                            <span>Next: Details</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                    </div>
                </>
            )}

            {rightStep === 2 && (
                <>
                    <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-3 text-xs">
                        <div className={`p-3 rounded-[10px] border space-y-2 ${cardClass}`}>
                            <div className="flex items-center justify-between">
                                <span className="text-[11px] font-semibold">Customer (Optional)</span>
                                {customerName && (
                                    <button
                                        type="button"
                                        onClick={onClearCustomer}
                                        className="text-[10px] text-red-400 hover:underline"
                                    >
                                        Remove
                                    </button>
                                )}
                            </div>
                            <button
                                type="button"
                                onClick={() => onChangeSubView("customer")}
                                className="w-full p-2.5 rounded-[10px] border border-dashed border-blue-500/40 flex items-center justify-between text-left"
                            >
                                <span className="flex items-center gap-2 truncate">
                                    <UserPlus className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                                    <span className="truncate">
                                        {customerName
                                            ? `${customerName}${customerPhone ? ` · ${customerPhone}` : ""}`
                                            : "Attach Customer Name & Phone"}
                                    </span>
                                </span>
                                <ArrowRight className="w-3.5 h-3.5 opacity-50 shrink-0" />
                            </button>
                        </div>

                        <div className={`p-3 rounded-[10px] border space-y-2 ${cardClass}`}>
                            <label className="text-[11px] font-semibold block">Promo Code</label>
                            <div className="flex gap-1.5">
                                <input
                                    type="text"
                                    value={discountCode}
                                    onChange={(e) => onDiscountCodeChange(e.target.value)}
                                    placeholder="e.g. SAVE20"
                                    className={`flex-1 border rounded-[10px] py-2 px-2.5 text-xs uppercase ${inputClass}`}
                                />
                                <button
                                    type="button"
                                    onClick={onApplyDiscount}
                                    className={`px-3 border rounded-[10px] text-xs font-semibold ${cardClass}`}
                                >
                                    Apply
                                </button>
                            </div>
                            {discountFeedback && (
                                <p
                                    className={`text-[10px] font-medium ${appliedDiscountRate > 0 ? "text-emerald-400" : "text-red-400"
                                        }`}
                                >
                                    {discountFeedback}
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="shrink-0 p-3 border-t border-inherit flex gap-2">
                        <button
                            type="button"
                            onClick={() => onChangeStep(1)}
                            className={`py-2.5 px-3 border rounded-[10px] text-xs font-semibold flex items-center gap-1 ${cardClass}`}
                        >
                            <ArrowLeft className="w-3.5 h-3.5" />
                            <span>Items</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => onChangeStep(3)}
                            className="flex-1 py-2.5 px-4 bg-gradient-to-r from-[#0479E8] to-[#0083FE] text-white rounded-[10px] text-xs font-bold flex items-center justify-center gap-1.5"
                        >
                            <span>Next: Payment</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                    </div>
                </>
            )}

            {rightStep === 3 && (
                <>
                    <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-2.5 text-xs">
                        <div className={`p-2.5 rounded-[10px] border space-y-1 ${cardClass}`}>
                            <div className="flex justify-between opacity-65">
                                <span>Subtotal</span>
                                <span>{subtotal.toLocaleString()} EGP</span>
                            </div>
                            {discountAmount > 0 && (
                                <div className="flex justify-between text-emerald-400 font-semibold">
                                    <span>Discount ({appliedDiscountRate * 100}%)</span>
                                    <span>-{discountAmount.toLocaleString()} EGP</span>
                                </div>
                            )}
                            <div className="flex justify-between opacity-65">
                                <span>VAT (14%)</span>
                                <span>{vatAmount.toLocaleString()} EGP</span>
                            </div>
                            <div className="flex justify-between items-baseline pt-1.5 border-t border-inherit">
                                <span className="font-bold uppercase text-[11px]">Total Due</span>
                                <span className="text-xl font-black">
                                    {totalDue.toLocaleString()} <span className="text-[10px] opacity-50">EGP</span>
                                </span>
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <span className="text-[10px] font-bold uppercase tracking-wider opacity-60 block">
                                Payment Method
                            </span>
                            <div className="grid grid-cols-2 gap-1.5">
                                {[
                                    { id: "Cash", label: "Cash", icon: Banknote },
                                    { id: "Card", label: "Visa / MC", icon: CreditCard },
                                    { id: "Mada", label: "Mada / Meeza", icon: QrCode },
                                    { id: "Wallet", label: "Wallet", icon: Smartphone },
                                ].map((m) => {
                                    const Icon = m.icon;
                                    const isSelected = paymentMethod === m.id;
                                    return (
                                        <button
                                            key={m.id}
                                            type="button"
                                            onClick={() => onSelectPaymentMethod(m.id as any)}
                                            className={`py-2 px-2.5 rounded-[10px] flex items-center gap-2 border transition-all ${isSelected
                                                    ? "bg-gradient-to-r from-[#0479E8] to-[#0083FE] border-blue-400/60 text-white"
                                                    : `${cardClass} opacity-75 hover:opacity-100`
                                                }`}
                                        >
                                            <Icon className="w-3.5 h-3.5 shrink-0" />
                                            <span className="text-[11px] font-semibold truncate">{m.label}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {paymentMethod === "Cash" && totalDue > 0 && (
                            <div className="space-y-1">
                                <div className="flex items-center justify-between text-[10px] opacity-65">
                                    <span>Quick Cash</span>
                                    {tenderedAmount > 0 && (
                                        <span className="text-emerald-400">Change: {changeDue.toLocaleString()} EGP</span>
                                    )}
                                </div>
                                <div className="flex gap-1.5">
                                    {[totalDue, totalDue + 50, totalDue + 100, Math.ceil(totalDue / 100) * 100].map(
                                        (amt, idx) => (
                                            <button
                                                key={idx}
                                                type="button"
                                                onClick={() => onSelectTendered(amt)}
                                                className={`flex-1 py-1.5 rounded-lg border text-[10px] font-bold ${tenderedAmount === amt
                                                        ? "bg-emerald-500/20 border-emerald-500/60 text-emerald-300"
                                                        : cardClass
                                                    }`}
                                            >
                                                {amt}
                                            </button>
                                        )
                                    )}
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="shrink-0 p-3 border-t border-inherit flex gap-2">
                        <button
                            type="button"
                            onClick={() => onChangeStep(2)}
                            className={`py-2.5 px-3 border rounded-[10px] text-xs font-semibold flex items-center gap-1 ${cardClass}`}
                        >
                            <ArrowLeft className="w-3.5 h-3.5" />
                            <span>Back</span>
                        </button>
                        <button
                            type="button"
                            onClick={onCompletePayment}
                            disabled={cart.length === 0 || isProcessing}
                            className="flex-1 py-2.5 px-3 bg-gradient-to-r from-[#0479E8] to-[#0083FE] text-white rounded-[10px] text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-35"
                        >
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                            <span className="truncate">
                                {isProcessing ? "Processing..." : `Pay ${totalDue.toLocaleString()} EGP`}
                            </span>
                        </button>
                    </div>
                </>
            )}
        </div>
    );
}