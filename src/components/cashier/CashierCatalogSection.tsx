"use client";

import React from "react";
import {
  ScanLine,
  Filter,
  Wifi,
  Star,
  Package,
  AlertTriangle,
  Plus,
  X,
  LayoutGrid,
  ShoppingBag,
  User,
  Watch,
  Tag,
  DownloadCloud,
  ArrowRight,
  PauseCircle,
  Zap,
  Loader2,
} from "lucide-react";
import type { CashierProduct, CashierViewTab } from "@/lib/cashier-service";

interface CashierCatalogSectionProps {
  isDark: boolean;
  activeView: CashierViewTab;
  onChangeView: (view: CashierViewTab) => void;
  loadingProducts: boolean;
  productsError: string | null;
  posProducts: CashierProduct[];
  filteredProducts: CashierProduct[];
  storefrontProducts: CashierProduct[];
  importingId: string | null;
  onImportProduct: (product: CashierProduct) => void;
  onImportAllStorefront: () => void;
  activeCategory: string;
  onSelectCategory: (cat: string) => void;
  quickFilter: string;
  onToggleQuickFilter: (filter: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  searchInputRef: React.RefObject<HTMLInputElement>;
  onResetFilters: () => void;
  onAddToCart: (product: CashierProduct) => void;
  heldOrders: Array<{ id: string; cart: any[]; time: string }>;
  onResumeHeldOrder: (heldId: string) => void;
  onlineOrders: any[];
  onDismissOnlineOrder?: (orderId: string) => void;
}

export function CashierCatalogSection({
  isDark,
  activeView,
  onChangeView,
  loadingProducts,
  productsError,
  posProducts,
  filteredProducts,
  storefrontProducts,
  importingId,
  onImportProduct,
  onImportAllStorefront,
  activeCategory,
  onSelectCategory,
  quickFilter,
  onToggleQuickFilter,
  searchQuery,
  onSearchChange,
  searchInputRef,
  onResetFilters,
  onAddToCart,
  heldOrders,
  onResumeHeldOrder,
  onlineOrders,
}: CashierCatalogSectionProps) {
  const categoryOptions = [
    { name: "All Products", icon: LayoutGrid, count: posProducts.length },
    {
      name: "Footwear",
      icon: ShoppingBag,
      count: posProducts.filter((i) => i.category.toLowerCase().includes("foot")).length,
    },
    {
      name: "Apparel",
      icon: User,
      count: posProducts.filter(
        (i) =>
          i.category.toLowerCase().includes("apparel") ||
          i.category.toLowerCase().includes("clothing") ||
          i.category.toLowerCase().includes("tops")
      ).length,
    },
    {
      name: "Accessories",
      icon: Watch,
      count: posProducts.filter((i) => i.category.toLowerCase().includes("accessor")).length,
    },
    {
      name: "Sale Items",
      icon: Tag,
      count: posProducts.filter((i) => Boolean(i.discountPercent)).length,
    },
  ];

  return (
    <section
      className={`h-full min-h-0 flex flex-col transition-colors duration-300 ease-out ${isDark ? "bg-[#040404] text-white" : "bg-slate-50 text-slate-900"
        }`}
    >
      {/* Import Product Alert Banner when storefront-only products exist */}
      {storefrontProducts.length > 0 && (
        <div
          className={`shrink-0 mx-3 mt-2.5 px-3.5 py-2 rounded-xl border flex items-center justify-between gap-3 transition-all duration-300 ${isDark
            ? "bg-amber-500/10 border-amber-500/35 text-amber-200"
            : "bg-amber-50 border-amber-300 text-amber-900"
            }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <DownloadCloud className="w-4 h-4 text-amber-400 shrink-0" />
            <p className="text-xs font-semibold truncate">
              <span className="font-black">Import Product:</span>{" "}
              {storefrontProducts.length} storefront{" "}
              {storefrontProducts.length === 1 ? "product is" : "products are"} not yet in POS.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onChangeView("import_storefront")}
            className="shrink-0 px-3 py-1 rounded-lg bg-gradient-to-r from-[#0479E8] to-[#0083FE] hover:brightness-110 text-white text-[11px] font-bold flex items-center gap-1 shadow-sm transition-transform active:scale-95"
          >
            <span>Import Product</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* Search & Filters Header */}
      <div
        className={`shrink-0 p-3 border-b space-y-2.5 transition-colors duration-300 ${isDark ? "border-white/[0.08] bg-black/30" : "border-slate-200 bg-white/80"
          }`}
      >
        <div className="flex gap-2">
          <div className="relative flex-1">
            <ScanLine
              className={`absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 pointer-events-none ${isDark ? "text-white/40" : "text-slate-400"
                }`}
            />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Scan barcode or search product by name, SKU..."
              className={`w-full rounded-[10px] py-2 pl-9 pr-8 text-xs border focus:outline-none focus:border-[#0083FE] focus:ring-1 focus:ring-[#0083FE] transition-all ${isDark
                ? "bg-white/[0.04] border-white/[0.08] text-white placeholder:text-white/30"
                : "bg-slate-100 border-slate-200 text-slate-900 placeholder:text-slate-400"
                }`}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onResetFilters}
            className={`px-3 rounded-[10px] border text-xs transition-colors flex items-center gap-1 shrink-0 ${isDark
              ? "bg-white/[0.04] border-white/[0.08] hover:bg-white/[0.08] text-white/60 hover:text-white"
              : "bg-white border-slate-200 hover:bg-slate-100 text-slate-600"
              }`}
          >
            <Filter className="w-3 h-3" />
            <span className="hidden sm:inline">Reset</span>
          </button>
        </div>

        {/* Category Pills + Quick Filters */}
        <div className="flex items-center justify-between gap-2 overflow-x-auto no-scrollbar pb-0.5">
          <div className="flex items-center gap-1.5 shrink-0">
            {categoryOptions.map((cat) => {
              const Icon = cat.icon;
              const isActive = activeCategory === cat.name && activeView === "catalog";
              return (
                <button
                  key={cat.name}
                  type="button"
                  onClick={() => {
                    onChangeView("catalog");
                    onSelectCategory(cat.name);
                  }}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-all duration-200 shrink-0 ${isActive
                    ? "bg-gradient-to-r from-[#0479E8] to-[#0083FE] text-white shadow-sm shadow-blue-500/20"
                    : isDark
                      ? "bg-white/[0.03] text-white/60 hover:text-white hover:bg-white/[0.08] border border-white/[0.08]"
                      : "bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200"
                    }`}
                >
                  <Icon className="w-3 h-3" />
                  <span>{cat.name}</span>
                  <span className={`text-[9px] ${isActive ? "text-white/90" : "opacity-50"}`}>
                    {cat.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onToggleQuickFilter("bestsellers")}
              className={`flex items-center gap-1 px-2 py-1.5 rounded-lg text-[10px] font-bold border transition-colors ${quickFilter === "bestsellers"
                ? "bg-yellow-500/20 text-yellow-400 border-yellow-500/40"
                : isDark
                  ? "bg-white/[0.03] text-white/60 border-white/[0.08] hover:text-white"
                  : "bg-white text-slate-600 border-slate-200"
                }`}
            >
              <Star className="w-3 h-3 text-yellow-400" />
              <span className="hidden xl:inline">Best</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleQuickFilter("instock")}
              className={`flex items-center gap-1 px-2 py-1.5 rounded-lg text-[10px] font-bold border transition-colors ${quickFilter === "instock"
                ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/40"
                : isDark
                  ? "bg-white/[0.03] text-white/60 border-white/[0.08] hover:text-white"
                  : "bg-white text-slate-600 border-slate-200"
                }`}
            >
              <Package className="w-3 h-3 text-emerald-400" />
              <span className="hidden xl:inline">In Stock</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleQuickFilter("lowstock")}
              className={`flex items-center gap-1 px-2 py-1.5 rounded-lg text-[10px] font-bold border transition-colors ${quickFilter === "lowstock"
                ? "bg-amber-500/20 text-amber-400 border-amber-500/40"
                : isDark
                  ? "bg-white/[0.03] text-white/60 border-white/[0.08] hover:text-white"
                  : "bg-white text-slate-600 border-slate-200"
                }`}
            >
              <AlertTriangle className="w-3 h-3 text-amber-400" />
              <span className="hidden xl:inline">Low</span>
            </button>
          </div>
        </div>

        {/* Status Strip */}
        <div
          className={`flex items-center justify-between text-[11px] px-0.5 ${isDark ? "text-white/45" : "text-slate-500"
            }`}
        >
          <div>
            {activeView === "catalog" ? (
              <>
                Showing <span className="font-bold">{filteredProducts.length}</span> POS products
                <span className="opacity-60"> (channels: both / pos)</span>
              </>
            ) : activeView === "import_storefront" ? (
              <>
                Showing <span className="font-bold text-amber-400">{storefrontProducts.length}</span>{" "}
                storefront-only products
              </>
            ) : activeView === "held_orders" ? (
              <>
                <span className="font-bold">{heldOrders.length}</span> held orders
              </>
            ) : (
              <>
                <span className="font-bold">{onlineOrders.length}</span> FastCart orders
              </>
            )}
          </div>

          <span className="text-emerald-400 font-bold flex items-center gap-1 text-[10px]">
            <Wifi className="w-3 h-3" />
            <span className="hidden sm:inline">Firebase RTDB Live</span>
          </span>
        </div>
      </div>

      {/* Main Scrollable View Body with Smooth Transition */}
      <div
        key={activeView}
        data-lenis-prevent
        className="flex-1 min-h-0 overflow-y-auto overscroll-contain scroll-smooth p-3 sm:p-4 pb-24 lg:pb-4 custom-scrollbar animate-in fade-in duration-200"
      >
        {activeView === "import_storefront" ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold">Import Storefront Products to POS</h2>
                <p className={`text-xs ${isDark ? "text-white/50" : "text-slate-500"}`}>
                  Products below currently have <code className="text-amber-400">sellingChannel: "storefront"</code>.
                </p>
              </div>
              <div className="flex items-center gap-2">
                {storefrontProducts.length > 0 && (
                  <button
                    type="button"
                    onClick={onImportAllStorefront}
                    className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#0479E8] to-[#0083FE] text-white text-xs font-bold"
                  >
                    Import All ({storefrontProducts.length})
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onChangeView("catalog")}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-semibold ${isDark
                    ? "bg-white/[0.04] border-white/[0.1] text-white/80 hover:bg-white/[0.08]"
                    : "bg-white border-slate-200 text-slate-700"
                    }`}
                >
                  Back to POS Grid
                </button>
              </div>
            </div>

            {storefrontProducts.length === 0 ? (
              <div className="py-16 text-center opacity-60">
                <DownloadCloud className="w-9 h-9 mx-auto mb-2 opacity-50" />
                <p className="text-sm font-bold">No storefront-only products to import</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                {storefrontProducts.map((prod) => (
                  <div
                    key={prod.id}
                    className={`p-3 rounded-2xl border flex items-center gap-3 transition-all ${isDark
                      ? "bg-white/[0.03] border-white/[0.08]"
                      : "bg-white border-slate-200 shadow-sm"
                      }`}
                  >
                    <img
                      src={prod.image}
                      alt={prod.name}
                      className="w-16 h-16 rounded-xl object-cover shrink-0 bg-black/40"
                    />
                    <div className="min-w-0 flex-1">
                      <span className="inline-block px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-400 text-[9px] font-bold uppercase mb-1">
                        storefront
                      </span>
                      <p className="text-xs font-bold truncate">{prod.name}</p>
                      <p className="text-[11px] opacity-60 truncate">
                        {prod.price.toLocaleString()} {prod.currency} · {prod.stock} in stock
                      </p>
                      <button
                        type="button"
                        disabled={importingId === prod.id}
                        onClick={() => onImportProduct(prod)}
                        className="mt-2 px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#0479E8] to-[#0083FE] text-white text-[11px] font-bold hover:brightness-110 transition-all disabled:opacity-50"
                      >
                        {importingId === prod.id ? "Importing..." : "Import Product"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : activeView === "held_orders" ? (
          <div className="space-y-2.5">
            {heldOrders.length === 0 ? (
              <div className="py-16 text-center opacity-50">
                <PauseCircle className="w-9 h-9 mx-auto mb-2" />
                <p className="text-sm font-bold">No held orders</p>
              </div>
            ) : (
              heldOrders.map((h) => (
                <div
                  key={h.id}
                  className={`p-3.5 rounded-xl border flex items-center justify-between ${isDark ? "bg-white/[0.03] border-white/[0.08]" : "bg-white border-slate-200"
                    }`}
                >
                  <div>
                    <p className="text-xs font-bold text-blue-400">{h.id}</p>
                    <p className="text-[11px] opacity-60">
                      {h.cart.length} line items · Held at {h.time}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onResumeHeldOrder(h.id)}
                    className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-bold hover:bg-blue-500"
                  >
                    Resume
                  </button>
                </div>
              ))
            )}
          </div>
        ) : activeView === "online_orders" ? (
          <div className="space-y-2.5">
            {onlineOrders.length === 0 ? (
              <div className="py-16 text-center opacity-50">
                <Zap className="w-9 h-9 mx-auto mb-2 text-blue-400" />
                <p className="text-sm font-bold">No incoming FastCart orders</p>
              </div>
            ) : (
              onlineOrders.map((ord, idx) => (
                <div
                  key={ord.id || idx}
                  className={`p-3.5 rounded-xl border flex items-center justify-between ${isDark ? "bg-white/[0.03] border-white/[0.08]" : "bg-white border-slate-200"
                    }`}
                >
                  <div>
                    <p className="text-xs font-bold text-blue-400">{ord.id}</p>
                    <p className="text-xs font-semibold">{ord.customer_name || "Online Guest"}</p>
                  </div>
                  <span className="text-xs font-black text-emerald-400">
                    {Number(ord.amount || 0).toLocaleString()} EGP
                  </span>
                </div>
              ))
            )}
          </div>
        ) : loadingProducts ? (
          <div className="h-full flex flex-col items-center justify-center py-16 opacity-60">
            <Loader2 className="w-7 h-7 animate-spin text-blue-400 mb-2" />
            <p className="text-xs font-semibold">Loading live products from Firebase...</p>
          </div>
        ) : productsError ? (
          <div className="h-full flex flex-col items-center justify-center py-16 text-center">
            <AlertTriangle className="w-8 h-8 text-red-400 mb-2" />
            <p className="text-xs font-bold text-red-400">{productsError}</p>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-8 opacity-50">
            <Package className="w-10 h-10 mb-2" />
            <p className="text-sm font-bold">No POS products found</p>
            <p className="text-xs mt-1">
              Only products with channel <code className="text-blue-400">both</code> or{" "}
              <code className="text-blue-400">pos</code> appear here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
            {filteredProducts.map((prod) => {
              const isOutOfStock = prod.stock <= 0;
              return (
                <div
                  key={prod.id}
                  onClick={() => !isOutOfStock && onAddToCart(prod)}
                  className={`group relative rounded-2xl border overflow-hidden transition-all duration-200 select-none ${isDark
                    ? "bg-white/[0.03] border-white/[0.08]"
                    : "bg-white border-slate-200 shadow-sm"
                    } ${isOutOfStock
                      ? "opacity-45 cursor-not-allowed"
                      : "hover:border-blue-500/50 hover:shadow-xl hover:shadow-blue-500/10 cursor-pointer active:scale-[0.98]"
                    }`}
                >
                  <div className="relative aspect-square bg-black/50 overflow-hidden">
                    <img
                      src={prod.image}
                      alt={prod.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />

                    {prod.discountPercent && (
                      <div className="absolute top-2 left-2 px-1.5 py-0.5 rounded-md bg-red-500/90 text-white text-[9px] font-black uppercase tracking-wider">
                        -{prod.discountPercent}%
                      </div>
                    )}

                    <div
                      className={`absolute bottom-2 right-2 px-2 py-0.5 rounded-md backdrop-blur-md text-[9px] font-bold ${isOutOfStock
                        ? "bg-red-500/80 text-white"
                        : prod.stock <= 5
                          ? "bg-amber-500/90 text-black font-black"
                          : "bg-black/75 text-white/90 border border-white/10"
                        }`}
                    >
                      {isOutOfStock ? "Out of Stock" : `${prod.stock} in stock`}
                    </div>
                  </div>

                  <div className="p-3">
                    <h4 className="text-xs font-bold truncate leading-tight group-hover:text-blue-400 transition-colors">
                      {prod.name}
                    </h4>
                    <p
                      className={`text-[10px] mt-0.5 mb-2 truncate ${isDark ? "text-white/40" : "text-slate-500"
                        }`}
                    >
                      {prod.sku} · {prod.sellingChannel}
                    </p>

                    <div className="flex items-baseline justify-between">
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-sm font-black">
                          {prod.price.toLocaleString()}
                        </span>
                        {prod.originalPrice && (
                          <span className="text-[10px] opacity-40 line-through">
                            {prod.originalPrice.toLocaleString()}
                          </span>
                        )}
                        <span className="text-[9px] opacity-50">{prod.currency}</span>
                      </div>

                      <span className="w-6 h-6 rounded-lg bg-[#0479E8]/15 text-blue-400 flex items-center justify-center group-hover:bg-[#0479E8] group-hover:text-white transition-all">
                        <Plus className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}