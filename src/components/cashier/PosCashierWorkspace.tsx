"use client";

import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
    Store,
    RefreshCw,
    Lock,
    LogOut,
    PauseCircle,
    Sun,
    Moon,
    Zap,
    ShoppingCart,
    Cpu,
    AlertTriangle,
    X,
} from "lucide-react";
import { onAuthStateChanged } from "firebase/auth";
import { buildDashboardUrl } from "@/config/routes";
import { auth } from "@/lib/firebase";
import { useTheme } from "@/theme/useTheme";
import { type PosNodeInfo } from "@/lib/firestore-service";
import {
    resolveCashierStoreUid,
    getCashierStoreProfile,
    fetchCashierStoreProducts,
    fetchCashierStoreTeam,
    importStorefrontProductToPos,
    loadCashierNodes,
    submitCashierOrder,
    signOutCashierSession,
    type CashierProduct,
    type CashierTeamAccount,
    type CashierAccessResult,
    type CartLine,
    type CashierViewTab,
    type RightPanelStep,
    type RightSubView,
} from "@/lib/cashier-service";
import { CashierAccessGate } from "./CashierAccessGate";
import { CashierSidebar } from "./CashierSidebar";
import { CashierCatalogSection } from "./CashierCatalogSection";
import { CashierOrderPanel } from "./CashierOrderPanel";

export function PosCashierWorkspace() {
    const searchParams = useSearchParams();
    const rawStoreParam = searchParams.get("storeId") || searchParams.get("store");

    const [authUid, setAuthUid] = useState<string>("");
    const [overrideStoreUid, setOverrideStoreUid] = useState<string>("");

    useEffect(() => {
        const unsub = onAuthStateChanged(auth, (firebaseUser) => {
            setAuthUid(firebaseUser && !firebaseUser.isAnonymous ? firebaseUser.uid : "");
        });
        return () => unsub();
    }, []);

    const storeUid = useMemo(() => {
        if (overrideStoreUid) return overrideStoreUid;
        return resolveCashierStoreUid(rawStoreParam);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [overrideStoreUid, rawStoreParam, authUid]);

    const [liveStoreName, setLiveStoreName] = useState<string>("");
    const activeStore = useMemo(
        () => getCashierStoreProfile(storeUid, liveStoreName),
        [storeUid, liveStoreName]
    );

    const { theme, toggleTheme } = useTheme();
    const isDark = theme !== "light";

    // Live products from Firebase RTDB
    const [posProducts, setPosProducts] = useState<CashierProduct[]>([]);
    const [storefrontProducts, setStorefrontProducts] = useState<CashierProduct[]>([]);
    const [loadingProducts, setLoadingProducts] = useState<boolean>(true);
    const [productsError, setProductsError] = useState<string | null>(null);
    const [actionError, setActionError] = useState<string | null>(null);
    const [importingId, setImportingId] = useState<string | null>(null);

    // Aside view state
    const [activeView, setActiveView] = useState<CashierViewTab>("catalog");

    // Store-linked Cashier Access & Shift state
    const [isShiftOpen, setIsShiftOpen] = useState<boolean>(false);
    const [verifiedMember, setVerifiedMember] = useState<CashierTeamAccount | null>(null);

    // Terminal & Cashier state
    const [nodes, setNodes] = useState<PosNodeInfo[]>([]);
    const [terminalNodeId, setTerminalNodeId] = useState<string>("TERM-01");
    const [cashierName, setCashierName] = useState<string>("Cashier");
    const [shiftOpenTime, setShiftOpenTime] = useState<string>("");
    const [syncingStock, setSyncingStock] = useState<boolean>(false);

    // Right panel & mobile drawer state
    const [rightStep, setRightStep] = useState<RightPanelStep>(1);
    const [rightSubView, setRightSubView] = useState<RightSubView>("checkout");
    const [isCartDrawerOpen, setIsCartDrawerOpen] = useState<boolean>(false);

    // Filter & search state
    const [activeCategory, setActiveCategory] = useState<string>("All Products");
    const [quickFilter, setQuickFilter] = useState<string>("all");
    const [searchQuery, setSearchQuery] = useState<string>("");
    const searchInputRef = useRef<HTMLInputElement | null>(null);

    // Cart & order state
    const [cart, setCart] = useState<CartLine[]>([]);
    const [orderNumber, setOrderNumber] = useState<string>(
        `POS-2026-${Math.floor(10000 + Math.random() * 90000)}`
    );
    const [customerName, setCustomerName] = useState<string>("");
    const [customerPhone, setCustomerPhone] = useState<string>("");
    const [discountCode, setDiscountCode] = useState<string>("");
    const [appliedDiscountRate, setAppliedDiscountRate] = useState<number>(0);
    const [discountFeedback, setDiscountFeedback] = useState<string>("");
    const [paymentMethod, setPaymentMethod] = useState<"Cash" | "Card" | "Wallet" | "Mada">("Cash");
    const [tenderedAmount, setTenderedAmount] = useState<number>(0);

    const [completedOrder, setCompletedOrder] = useState<any>(null);
    const [heldOrders, setHeldOrders] = useState<Array<{ id: string; cart: CartLine[]; time: string }>>(
        []
    );
    const [isProcessing, setIsProcessing] = useState<boolean>(false);
    const [incomingOnlineOrder, setIncomingOnlineOrder] = useState<any>(null);
    const [onlineFastCartOrders, setOnlineFastCartOrders] = useState<any[]>([]);

    const loadProducts = useCallback(async () => {
        setLoadingProducts(true);
        setProductsError(null);
        try {
            const { posProducts: livePos, storefrontOnlyProducts } =
                await fetchCashierStoreProducts(storeUid);
            setPosProducts(livePos);
            setStorefrontProducts(storefrontOnlyProducts);
        } catch (err: any) {
            setProductsError(err?.message || "Unable to load store products.");
        } finally {
            setLoadingProducts(false);
        }
    }, [storeUid]);

    useEffect(() => {
        loadProducts();
    }, [loadProducts]);

    useEffect(() => {
        let alive = true;
        fetchCashierStoreTeam(storeUid)
            .then((info) => {
                if (!alive) return;
                if (info.storeName) setLiveStoreName(info.storeName);
            })
            .catch(() => null);

        loadCashierNodes(storeUid)
            .then((list) => {
                if (!alive) return;
                setNodes(list);
                if (
                    list.length > 0 &&
                    !(verifiedMember?.posNodeScope === "dedicated" && verifiedMember?.posNodeId)
                ) {
                    setTerminalNodeId((prev) =>
                        list.some((n) => n.id === prev) ? prev : list[0].id
                    );
                }
            })
            .catch(() => null);

        const handleStorefrontOrder = (e: any) => {
            const order = e.detail;
            if (order) {
                setIncomingOnlineOrder(order);
                setOnlineFastCartOrders((prev) => [order, ...prev]);
            }
        };

        window.addEventListener("matager:storefront_order", handleStorefrontOrder);
        window.addEventListener("matager:new_order", handleStorefrontOrder);

        let channel: BroadcastChannel | null = null;
        try {
            if (typeof window !== "undefined" && "BroadcastChannel" in window) {
                channel = new BroadcastChannel("matager_pos_sync");
                channel.onmessage = (msg) => {
                    if (msg.data?.type === "ONLINE_FASTCART_ORDER" && msg.data.order) {
                        setIncomingOnlineOrder(msg.data.order);
                        setOnlineFastCartOrders((prev) => [msg.data.order, ...prev]);
                    }
                };
            }
        } catch (_) { }

        return () => {
            alive = false;
            window.removeEventListener("matager:storefront_order", handleStorefrontOrder);
            window.removeEventListener("matager:new_order", handleStorefrontOrder);
            channel?.close();
        };
    }, [storeUid, verifiedMember]);

    const handleImportSingleProduct = async (product: CashierProduct) => {
        setImportingId(product.id);
        setActionError(null);
        try {
            await importStorefrontProductToPos(storeUid, product.id);
            await loadProducts();
        } catch (err: any) {
            setActionError(err?.message || "Failed to import product into POS.");
        } finally {
            setImportingId(null);
        }
    };

    const handleImportAllStorefront = async () => {
        setActionError(null);
        try {
            for (const prod of storefrontProducts) {
                setImportingId(prod.id);
                await importStorefrontProductToPos(storeUid, prod.id);
            }
            await loadProducts();
            setActiveView("catalog");
        } catch (err: any) {
            setActionError(err?.message || "Failed to import storefront products.");
        } finally {
            setImportingId(null);
        }
    };

    const filteredProducts = useMemo(() => {
        return posProducts.filter((item) => {
            if (activeCategory !== "All Products") {
                const catLower = item.category.toLowerCase();
                if (activeCategory === "Footwear" && !catLower.includes("foot")) return false;
                if (
                    activeCategory === "Apparel" &&
                    !catLower.includes("apparel") &&
                    !catLower.includes("clothing") &&
                    !catLower.includes("tops")
                ) {
                    return false;
                }
                if (activeCategory === "Accessories" && !catLower.includes("accessor")) return false;
                if (activeCategory === "Sale Items" && !item.discountPercent) return false;
            }

            if (quickFilter === "bestsellers" && !item.isBestSeller) return false;
            if (quickFilter === "instock" && item.stock <= 0) return false;
            if (quickFilter === "lowstock" && (item.stock <= 0 || item.stock > 10)) return false;

            if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase().trim();
                return (
                    item.name.toLowerCase().includes(q) ||
                    item.sku.toLowerCase().includes(q) ||
                    item.id.toLowerCase().includes(q)
                );
            }
            return true;
        });
    }, [posProducts, activeCategory, quickFilter, searchQuery]);

    const handleCashierAccessGranted = (result: CashierAccessResult) => {
        if (!result.granted || !result.member) return;
        setVerifiedMember(result.member);
        if (result.storeName) setLiveStoreName(result.storeName);
        if (result.storeUid && result.storeUid !== storeUid) {
            setOverrideStoreUid(result.storeUid);
        }
        setCashierName(
            result.member.employeeId
                ? `${result.member.name} (${result.member.employeeId})`
                : result.member.name
        );
        if (
            result.member.posNodeScope === "dedicated" &&
            result.member.posNodeId &&
            result.member.posNodeId !== "ALL"
        ) {
            setTerminalNodeId(result.member.posNodeId);
        }
        setShiftOpenTime(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
        setActionError(null);
        setRightSubView("checkout");
        setRightStep(1);
        setIsShiftOpen(true);
    };

    const handleAddToCart = (product: CashierProduct) => {
        if (product.stock <= 0) return;
        setCart((prev) => {
            const existing = prev.find((line) => line.product.id === product.id);
            if (existing) {
                if (existing.quantity >= product.stock) return prev;
                return prev.map((line) =>
                    line.product.id === product.id ? { ...line, quantity: line.quantity + 1 } : line
                );
            }
            return [...prev, { product, quantity: 1, selectedSize: product.size || "M" }];
        });
    };

    const handleUpdateQty = (productId: string, delta: number) => {
        setCart((prev) =>
            prev
                .map((line) => {
                    if (line.product.id === productId) {
                        const nextQty = Math.min(line.product.stock, line.quantity + delta);
                        return nextQty > 0 ? { ...line, quantity: nextQty } : null;
                    }
                    return line;
                })
                .filter(Boolean) as CartLine[]
        );
    };

    const handleRemoveLine = (productId: string) => {
        setCart((prev) => prev.filter((line) => line.product.id !== productId));
    };

    const handleClearCart = () => {
        setCart([]);
        setDiscountCode("");
        setAppliedDiscountRate(0);
        setDiscountFeedback("");
        setRightStep(1);
    };

    const totalCartItems = useMemo(() => cart.reduce((acc, l) => acc + l.quantity, 0), [cart]);
    const subtotal = useMemo(
        () => cart.reduce((acc, l) => acc + l.product.price * l.quantity, 0),
        [cart]
    );
    const discountAmount = useMemo(
        () => Math.round(subtotal * appliedDiscountRate),
        [subtotal, appliedDiscountRate]
    );
    const taxableAmount = Math.max(0, subtotal - discountAmount);
    const vatAmount = Math.round(taxableAmount * 0.14);
    const totalDue = taxableAmount + vatAmount;
    const changeDue = Math.max(0, (tenderedAmount || totalDue) - totalDue);

    const handleApplyDiscount = () => {
        const code = discountCode.trim().toUpperCase();
        if (code === "SAVE20" || code === "VIP20") {
            setAppliedDiscountRate(0.2);
            setDiscountFeedback("VIP 20% discount applied!");
        } else if (code === "STAFF" || code === "MATAGER10") {
            setAppliedDiscountRate(0.1);
            setDiscountFeedback("10% store discount applied!");
        } else if (code === "FF50") {
            setAppliedDiscountRate(0.1);
            setDiscountFeedback("Promo 10% discount applied!");
        } else {
            setAppliedDiscountRate(0);
            setDiscountFeedback("Invalid promo code");
        }
    };

    const handleResumeHeldOrder = (heldId: string) => {
        const target = heldOrders.find((h) => h.id === heldId);
        if (target) {
            setCart(target.cart);
            setOrderNumber(target.id);
            setRightStep(1);
            setRightSubView("checkout");
            setHeldOrders((prev) => prev.filter((h) => h.id !== heldId));
        }
    };

    const handleCompletePayment = async () => {
        if (cart.length === 0) return;
        setIsProcessing(true);
        setActionError(null);

        try {
            const currentTerminal = nodes.find((n) => n.id === terminalNodeId);
            const cartSnapshot = [...cart];
            const transaction = await submitCashierOrder({
                storeUid,
                terminalId: terminalNodeId,
                terminalName: currentTerminal?.name || terminalNodeId,
                cashierName,
                cashierId: verifiedMember?.id,
                customerName,
                customerPhone,
                cart: cartSnapshot,
                subtotal,
                discountAmount,
                vatAmount,
                totalDue,
                paymentMethod,
                tenderedAmount,
                changeDue,
            });

            setCompletedOrder({
                ...transaction,
                items: cartSnapshot,
                subtotal,
                discountAmount,
                vatAmount,
                totalDue,
                timeString: new Date().toLocaleTimeString(),
            });

            setRightSubView("receipt");
            setCart([]);
            setDiscountCode("");
            setAppliedDiscountRate(0);
            setDiscountFeedback("");
            setCustomerName("");
            setCustomerPhone("");
            setTenderedAmount(0);
            setRightStep(1);
            setOrderNumber(`POS-2026-${Math.floor(10000 + Math.random() * 90000)}`);
            await loadProducts();
        } catch (err: any) {
            setActionError(err?.message || "Failed to complete POS transaction.");
        } finally {
            setIsProcessing(false);
        }
    };

    const handleSyncStock = async () => {
        setSyncingStock(true);
        setActionError(null);
        await loadProducts();
        setSyncingStock(false);
    };

    const handleSignOutCashier = async () => {
        await signOutCashierSession();
        setVerifiedMember(null);
        setIsCartDrawerOpen(false);
        setIsShiftOpen(false);
    };

    if (!isShiftOpen) {
        return (
            <CashierAccessGate
                isDark={isDark}
                storeUid={storeUid}
                storeName={activeStore.name}
                nodes={nodes}
                hasExplicitStoreParam={Boolean(rawStoreParam)}
                onStoreUidChange={(nextUid) => setOverrideStoreUid(nextUid)}
                onAccessGranted={(result) => handleCashierAccessGranted(result)}
            />
        );
    }

    return (
        <div
            className={`h-[100dvh] w-full overflow-hidden flex flex-col font-sans transition-colors duration-300 ease-out ${isDark ? "bg-[#030303] text-white" : "bg-slate-100 text-slate-900"
                }`}
        >
            {incomingOnlineOrder && (
                <div className="shrink-0 bg-gradient-to-r from-blue-600 via-indigo-600 to-emerald-600 text-white px-4 py-2 flex items-center justify-between text-xs font-bold z-50">
                    <div className="flex items-center gap-2 truncate">
                        <span className="w-2 h-2 rounded-full bg-white animate-ping shrink-0" />
                        <span className="truncate">FASTCART ONLINE ORDER: {incomingOnlineOrder.id}</span>
                    </div>
                    <button type="button" onClick={() => setIncomingOnlineOrder(null)} className="p-1">
                        <X className="w-3.5 h-3.5" />
                    </button>
                </div>
            )}

            {actionError && (
                <div className="shrink-0 bg-red-500/15 border-b border-red-500/30 text-red-400 px-4 py-2 flex items-center justify-between text-xs font-semibold z-50">
                    <div className="flex items-center gap-2 truncate">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{actionError}</span>
                    </div>
                    <button type="button" onClick={() => setActionError(null)} className="p-1">
                        <X className="w-3.5 h-3.5" />
                    </button>
                </div>
            )}

            {/* Top Header */}
            <header
                className={`shrink-0 px-3 sm:px-4 py-2.5 border-b backdrop-blur-md flex items-center justify-between gap-2 z-30 transition-colors duration-300 ${isDark ? "bg-black/60 border-white/[0.08]" : "bg-white/85 border-slate-200"
                    }`}
            >
                <div className="flex items-center gap-2.5 min-w-0">
                    <Link
                        href={buildDashboardUrl(storeUid)}
                        className="w-9 h-9 rounded-[10px] bg-gradient-to-br from-[#0479E8] to-[#0083FE] flex items-center justify-center text-white shadow-md shadow-blue-500/20 shrink-0"
                    >
                        <Store className="w-4 h-4" />
                    </Link>
                    <div className="min-w-0">
                        <h1 className="text-xs sm:text-sm font-bold tracking-tight leading-none truncate">
                            {activeStore.name} · Ground POS
                        </h1>
                        <div className="flex items-center gap-1.5 mt-1 text-[10px] text-blue-400 truncate">
                            <Cpu className="w-3 h-3 shrink-0" />
                            <span className="truncate">
                                {terminalNodeId} · {cashierName}
                            </span>
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                    {heldOrders.length > 0 && (
                        <button
                            type="button"
                            onClick={() => handleResumeHeldOrder(heldOrders[0].id)}
                            className="flex items-center gap-1.5 px-2.5 py-1.5 bg-amber-500/15 border border-amber-500/30 rounded-lg text-amber-400 text-[10px] font-bold"
                        >
                            <PauseCircle className="w-3.5 h-3.5" />
                            <span>{heldOrders.length} Held</span>
                        </button>
                    )}

                    <button
                        type="button"
                        onClick={handleSyncStock}
                        disabled={syncingStock}
                        className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 bg-blue-600/15 border border-blue-500/30 rounded-lg hover:bg-blue-600/30 text-blue-400 text-[10px] font-bold uppercase tracking-wider transition-all"
                    >
                        <RefreshCw className={`w-3 h-3 ${syncingStock ? "animate-spin" : ""}`} />
                        <span className="hidden sm:inline">{syncingStock ? "Syncing..." : "Sync Stock"}</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => {
                            setRightSubView(rightSubView === "online_orders" ? "checkout" : "online_orders");
                            setIsCartDrawerOpen(true);
                        }}
                        className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 bg-blue-600/15 border border-blue-500/30 rounded-lg hover:bg-blue-600/30 text-blue-400 text-[10px] font-bold transition-all"
                    >
                        <Zap className="w-3 h-3" />
                        <span className="hidden md:inline">FastCart</span>
                    </button>

                    {/* Smooth Light / Dark Mode Switch */}
                    <button
                        type="button"
                        onClick={toggleTheme}
                        className={`w-8 h-8 rounded-lg border flex items-center justify-center transition-all duration-300 active:scale-90 ${isDark
                                ? "bg-white/[0.04] hover:bg-white/[0.1] border-white/[0.08]"
                                : "bg-slate-100 hover:bg-slate-200 border-slate-200"
                            }`}
                        title="Toggle Light / Dark Mode"
                        aria-label="Toggle Light / Dark Mode"
                    >
                        {isDark ? (
                            <Sun className="w-3.5 h-3.5 text-amber-400 transition-transform duration-300 rotate-0" />
                        ) : (
                            <Moon className="w-3.5 h-3.5 text-blue-600 transition-transform duration-300 rotate-12" />
                        )}
                    </button>

                    <button
                        type="button"
                        onClick={() => {
                            setRightSubView(rightSubView === "close_shift" ? "checkout" : "close_shift");
                            setIsCartDrawerOpen(true);
                        }}
                        className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 bg-red-500/10 border border-red-500/20 rounded-lg hover:bg-red-500/20 text-red-400 text-[10px] font-bold uppercase tracking-wider transition-all"
                    >
                        <Lock className="w-3 h-3" />
                        <span className="hidden sm:inline">Close Shift</span>
                    </button>

                    <button
                        type="button"
                        onClick={handleSignOutCashier}
                        title="Sign out & switch cashier account"
                        className={`w-8 h-8 rounded-lg border flex items-center justify-center transition-colors ${isDark
                            ? "bg-white/[0.04] hover:bg-white/[0.1] border-white/[0.08] text-white/70"
                            : "bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-700"
                            }`}
                    >
                        <LogOut className="w-3.5 h-3.5" />
                    </button>
                </div>
            </header>

            {/* 3-Column Workspace: Aside Views + Product Catalog + Order Panel */}
            <main className="flex-1 min-h-0 grid grid-cols-12 gap-0 overflow-hidden relative">
                <div className="hidden md:block md:col-span-3 xl:col-span-2 h-full min-h-0">
                    <CashierSidebar
                        isDark={isDark}
                        activeView={activeView}
                        onSelectView={setActiveView}
                        posProductCount={posProducts.length}
                        storefrontProducts={storefrontProducts}
                        heldOrdersCount={heldOrders.length}
                        onlineOrdersCount={onlineFastCartOrders.length}
                        importingId={importingId}
                        onImportProduct={handleImportSingleProduct}
                        onImportAllStorefront={handleImportAllStorefront}
                        storeUid={storeUid}
                        cashierMember={verifiedMember}
                        onSignOut={handleSignOutCashier}
                    />
                </div>

                <div className="col-span-12 md:col-span-6 xl:col-span-7 h-full min-h-0">
                    <CashierCatalogSection
                        isDark={isDark}
                        activeView={activeView}
                        onChangeView={setActiveView}
                        loadingProducts={loadingProducts}
                        productsError={productsError}
                        posProducts={posProducts}
                        filteredProducts={filteredProducts}
                        storefrontProducts={storefrontProducts}
                        importingId={importingId}
                        onImportProduct={handleImportSingleProduct}
                        onImportAllStorefront={handleImportAllStorefront}
                        activeCategory={activeCategory}
                        onSelectCategory={setActiveCategory}
                        quickFilter={quickFilter}
                        onToggleQuickFilter={(f) => setQuickFilter((prev) => (prev === f ? "all" : f))}
                        searchQuery={searchQuery}
                        onSearchChange={setSearchQuery}
                        searchInputRef={searchInputRef}
                        onResetFilters={() => {
                            setQuickFilter("all");
                            setActiveCategory("All Products");
                            setSearchQuery("");
                        }}
                        onAddToCart={handleAddToCart}
                        heldOrders={heldOrders}
                        onResumeHeldOrder={handleResumeHeldOrder}
                        onlineOrders={onlineFastCartOrders}
                    />
                </div>

                <aside
                    className={`hidden md:flex md:col-span-3 h-full min-h-0 flex-col border-l transition-colors duration-300 ${isDark ? "border-white/[0.08]" : "border-slate-200"
                        }`}
                >
                    <CashierOrderPanel
                        isDark={isDark}
                        rightStep={rightStep}
                        onChangeStep={setRightStep}
                        rightSubView={rightSubView}
                        onChangeSubView={setRightSubView}
                        orderNumber={orderNumber}
                        cart={cart}
                        totalCartItems={totalCartItems}
                        subtotal={subtotal}
                        discountAmount={discountAmount}
                        appliedDiscountRate={appliedDiscountRate}
                        vatAmount={vatAmount}
                        totalDue={totalDue}
                        tenderedAmount={tenderedAmount}
                        changeDue={changeDue}
                        onSelectTendered={setTenderedAmount}
                        paymentMethod={paymentMethod}
                        onSelectPaymentMethod={setPaymentMethod}
                        customerName={customerName}
                        customerPhone={customerPhone}
                        onCustomerNameChange={setCustomerName}
                        onCustomerPhoneChange={setCustomerPhone}
                        onClearCustomer={() => {
                            setCustomerName("");
                            setCustomerPhone("");
                        }}
                        discountCode={discountCode}
                        discountFeedback={discountFeedback}
                        onDiscountCodeChange={setDiscountCode}
                        onApplyDiscount={handleApplyDiscount}
                        onUpdateQty={handleUpdateQty}
                        onRemoveLine={handleRemoveLine}
                        onClearCart={handleClearCart}
                        onCompletePayment={handleCompletePayment}
                        isProcessing={isProcessing}
                        completedOrder={completedOrder}
                        storeName={activeStore.name}
                        terminalNodeId={terminalNodeId}
                        cashierName={cashierName}
                        shiftOpenTime={shiftOpenTime}
                        onLockShift={() => {
                            setRightSubView("checkout");
                            setIsCartDrawerOpen(false);
                            setIsShiftOpen(false);
                        }}
                        onlineFastCartOrders={onlineFastCartOrders}
                    />
                </aside>

                {/* Mobile Floating Order Button */}
                <div className="md:hidden fixed bottom-0 inset-x-0 z-30 p-3 bg-black/85 backdrop-blur-xl border-t border-white/[0.08]">
                    <button
                        type="button"
                        onClick={() => setIsCartDrawerOpen(true)}
                        className="w-full py-3 px-4 rounded-[10px] bg-gradient-to-r from-[#0479E8] to-[#0083FE] text-white text-xs font-black uppercase tracking-wider flex items-center justify-between"
                    >
                        <span className="flex items-center gap-2">
                            <ShoppingCart className="w-4 h-4" />
                            <span>Order ({totalCartItems})</span>
                        </span>
                        <span className="text-sm">{totalDue.toLocaleString()} EGP</span>
                    </button>
                </div>
            </main>

            {/* Mobile Slide-Over Order Drawer */}
            <div
                className={`md:hidden fixed inset-0 z-50 transition-opacity duration-300 ease-out ${isCartDrawerOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
                    }`}
            >
                <div
                    onClick={() => setIsCartDrawerOpen(false)}
                    className="absolute inset-0 bg-black/75 backdrop-blur-sm"
                />
                <aside
                    className={`absolute inset-y-0 right-0 w-full sm:w-[400px] shadow-2xl transition-transform duration-300 ease-out ${isCartDrawerOpen ? "translate-x-0" : "translate-x-full"
                        }`}
                >
                    <CashierOrderPanel
                        isDark={isDark}
                        isDrawer
                        onCloseDrawer={() => setIsCartDrawerOpen(false)}
                        rightStep={rightStep}
                        onChangeStep={setRightStep}
                        rightSubView={rightSubView}
                        onChangeSubView={setRightSubView}
                        orderNumber={orderNumber}
                        cart={cart}
                        totalCartItems={totalCartItems}
                        subtotal={subtotal}
                        discountAmount={discountAmount}
                        appliedDiscountRate={appliedDiscountRate}
                        vatAmount={vatAmount}
                        totalDue={totalDue}
                        tenderedAmount={tenderedAmount}
                        changeDue={changeDue}
                        onSelectTendered={setTenderedAmount}
                        paymentMethod={paymentMethod}
                        onSelectPaymentMethod={setPaymentMethod}
                        customerName={customerName}
                        customerPhone={customerPhone}
                        onCustomerNameChange={setCustomerName}
                        onCustomerPhoneChange={setCustomerPhone}
                        onClearCustomer={() => {
                            setCustomerName("");
                            setCustomerPhone("");
                        }}
                        discountCode={discountCode}
                        discountFeedback={discountFeedback}
                        onDiscountCodeChange={setDiscountCode}
                        onApplyDiscount={handleApplyDiscount}
                        onUpdateQty={handleUpdateQty}
                        onRemoveLine={handleRemoveLine}
                        onClearCart={handleClearCart}
                        onCompletePayment={handleCompletePayment}
                        isProcessing={isProcessing}
                        completedOrder={completedOrder}
                        storeName={activeStore.name}
                        terminalNodeId={terminalNodeId}
                        cashierName={cashierName}
                        shiftOpenTime={shiftOpenTime}
                        onLockShift={() => {
                            setRightSubView("checkout");
                            setIsCartDrawerOpen(false);
                            setIsShiftOpen(false);
                        }}
                        onlineFastCartOrders={onlineFastCartOrders}
                    />
                </aside>
            </div>
        </div>
    );
}