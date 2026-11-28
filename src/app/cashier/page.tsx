"use client";

import React, { useState, useEffect, useMemo, useRef, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Store,
  RefreshCw,
  Lock,
  LayoutGrid,
  ShoppingBag,
  User,
  Watch,
  Tag,
  Star,
  Package,
  AlertTriangle,
  ScanLine,
  Filter,
  Wifi,
  Trash2,
  UserPlus,
  Minus,
  Plus,
  PauseCircle,
  CheckCircle2,
  Receipt,
  X,
  CreditCard,
  Banknote,
  Smartphone,
  QrCode,
  Printer,
  Sun,
  Moon,
  Zap,
  ShoppingCart,
  Cpu,
  ArrowRight,
  ArrowLeft,
  KeyRound,
  BadgeCheck,
} from "lucide-react";
import { buildDashboardUrl } from "@/config/routes";
import { useTheme } from "@/theme/useTheme";
import {
  createPosTransaction,
  getStorePosNodes,
  type PosNodeInfo,
} from "@/lib/firestore-service";
import { getStoreProfile } from "@/lib/store-registry";

interface PosProductItem {
  id: string;
  name: string;
  sku: string;
  category: "Footwear" | "Apparel" | "Accessories" | "Sale Items";
  price: number;
  originalPrice?: number;
  discountPercent?: number;
  stock: number;
  image: string;
  size?: string;
  color?: string;
  isBestSeller?: boolean;
  isNew?: boolean;
}

interface CartLine {
  product: PosProductItem;
  quantity: number;
  selectedSize?: string;
}

type RightPanelStep = 1 | 2 | 3;
type RightSubView = "checkout" | "customer" | "receipt" | "close_shift" | "online_orders";

const POS_CATALOG: PosProductItem[] = [
  {
    id: "p1",
    name: "Nike Air Max 270",
    sku: "NK-270-BLK",
    category: "Footwear",
    price: 850,
    originalPrice: 1250,
    discountPercent: 32,
    stock: 84,
    image: "https://assets.adidas.com/images/w_940,f_auto,q_auto/6044dd9dea9948f49524adaa00b9338b_9366/GZ1561_01_00_standard.jpg",
    size: "42",
    color: "Black",
    isBestSeller: true,
  },
  {
    id: "p2",
    name: "Adidas Ultraboost 22",
    sku: "AD-UB22-WHT",
    category: "Footwear",
    price: 2200,
    stock: 42,
    image: "https://assets.adidas.com/images/w_1880,f_auto,q_auto/6f20fbc592f5410d83e7e3dd3e0926f0_9366/JS3268_01_00_standard.jpg",
    size: "44",
    color: "White",
    isBestSeller: true,
  },
  {
    id: "p3",
    name: "Adidas Classic Tee",
    sku: "AD-TEE-BLK",
    category: "Apparel",
    price: 890,
    stock: 4,
    image: "https://assets.adidas.com/images/w_940,f_auto,q_auto/1f0135cfef624e779735b6390f38c98b_9366/KC6611_HM1.jpg",
    size: "L",
    color: "Black",
  },
  {
    id: "p4",
    name: "Nike Air Max 270 React",
    sku: "NK-270R-WHT",
    category: "Footwear",
    price: 4200,
    stock: 28,
    image: "https://static.nike.com/a/images/t_web_pw_592_v2/f_auto/pysqd15onjaeugu8mh4l/AIR+MAX+270.png",
    size: "43",
    color: "White/Blue",
    isNew: true,
  },
  {
    id: "p5",
    name: "Performance Crew Socks (3-Pack)",
    sku: "PF-SOCK-GRY",
    category: "Accessories",
    price: 120,
    stock: 120,
    image: "https://resources.mandmdirect.com/Images/_default/a/d/3/ad30709_1_cloudzoom.jpg",
    size: "L",
    color: "Grey",
    isBestSeller: true,
  },
  {
    id: "p6",
    name: "Nike Air Force 1 '07",
    sku: "NK-AF1-WHT",
    category: "Footwear",
    price: 3800,
    stock: 0,
    image: "https://static.nike.com/a/images/t_web_pw_592_v2/f_auto/pysqd15onjaeugu8mh4l/AIR+MAX+270.png",
    size: "41",
    color: "White",
  },
  {
    id: "p7",
    name: "Tech Fleece Windrunner Hoodie",
    sku: "NK-TF-GRY",
    category: "Apparel",
    price: 1850,
    originalPrice: 2200,
    discountPercent: 15,
    stock: 18,
    image: "https://assets.adidas.com/images/w_940,f_auto,q_auto/1f0135cfef624e779735b6390f38c98b_9366/KC6611_HM1.jpg",
    size: "XL",
    color: "Heather Grey",
  },
  {
    id: "p8",
    name: "Matager RFID Smart Card Holder",
    sku: "MTG-WLT-CARB",
    category: "Accessories",
    price: 450,
    stock: 55,
    image: "https://resources.mandmdirect.com/Images/_default/a/d/3/ad30709_1_cloudzoom.jpg",
    size: "One Size",
    color: "Carbon Black",
    isNew: true,
  },
];

function PosCashierContent() {
  const searchParams = useSearchParams();
  const storeIdParam = searchParams.get("storeId") || searchParams.get("store") || "peacock_store";
  const activeStore = useMemo(() => getStoreProfile(storeIdParam), [storeIdParam]);

  const storePosCatalog = useMemo<PosProductItem[]>(() => {
    if (!activeStore.products || activeStore.products.length === 0) {
      return POS_CATALOG;
    }
    const storeMapped: PosProductItem[] = activeStore.products.map((p) => ({
      id: p.id,
      name: p.title,
      sku: `${activeStore.id.slice(0, 3).toUpperCase()}-${p.id.slice(-4)}`,
      category: (p.category as any) || "Apparel",
      price: p.price,
      originalPrice: p.originalPrice,
      discountPercent: p.discountPercent,
      stock: p.stock,
      image: p.image,
      size: "M",
      color: "Standard",
      isBestSeller: p.isBestSeller,
    }));
    return [...storeMapped, ...POS_CATALOG.slice(2)];
  }, [activeStore]);

  // Shift gate state (Employee ID + PIN required before opening POS)
  const [isShiftOpen, setIsShiftOpen] = useState<boolean>(false);
  const [employeeIdInput, setEmployeeIdInput] = useState<string>("EMP-104");
  const [pinInput, setPinInput] = useState<string>("");
  const [openingFloatInput, setOpeningFloatInput] = useState<string>("1000");
  const [shiftError, setShiftError] = useState<string>("");

  // Terminal node ID & cashier state
  const [nodes, setNodes] = useState<PosNodeInfo[]>([]);
  const [terminalNodeId, setTerminalNodeId] = useState<string>("TERM-01");
  const [cashierName, setCashierName] = useState<string>("Mohamed Ahmed");
  const [shiftOpenTime, setShiftOpenTime] = useState<string>("08:42 AM");
  const [syncingStock, setSyncingStock] = useState<boolean>(false);

  // Right area step & sub-view state (avoids cramming & keeps modals inside right panel)
  const [rightStep, setRightStep] = useState<RightPanelStep>(1);
  const [rightSubView, setRightSubView] = useState<RightSubView>("checkout");
  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState<boolean>(false);

  // Filter and catalog search state
  const [activeCategory, setActiveCategory] = useState<string>("All Products");
  const [quickFilter, setQuickFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Cart and Order state
  const [cart, setCart] = useState<CartLine[]>([
    { product: POS_CATALOG[0], quantity: 1, selectedSize: "42" },
    { product: POS_CATALOG[4], quantity: 2, selectedSize: "L" },
  ]);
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

  // Receipt / Held / Processing state
  const [completedOrder, setCompletedOrder] = useState<any>(null);
  const [heldOrders, setHeldOrders] = useState<Array<{ id: string; cart: CartLine[]; time: string }>>([]);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  // Online FastCart Orders & Live Synchronization
  const { theme, toggleTheme } = useTheme();
  const [incomingOnlineOrder, setIncomingOnlineOrder] = useState<any>(null);
  const [onlineFastCartOrders, setOnlineFastCartOrders] = useState<any[]>([]);

  useEffect(() => {
    const list = getStorePosNodes();
    setNodes(list);
    if (list.length > 0) {
      setTerminalNodeId(list[0].id);
      setCashierName(list[0].staffName);
    }

    const handleStorefrontOrder = (e: any) => {
      const order = e.detail;
      if (order) {
        playCashRegisterSound();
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
            playCashRegisterSound();
            setIncomingOnlineOrder(msg.data.order);
            setOnlineFastCartOrders((prev) => [msg.data.order, ...prev]);
          }
        };
      }
    } catch (_) { }

    return () => {
      window.removeEventListener("matager:storefront_order", handleStorefrontOrder);
      window.removeEventListener("matager:new_order", handleStorefrontOrder);
      channel?.close();
    };
  }, []);

  const filteredProducts = useMemo(() => {
    return storePosCatalog.filter((item) => {
      if (activeCategory !== "All Products" && item.category !== activeCategory) {
        return false;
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
  }, [storePosCatalog, activeCategory, quickFilter, searchQuery]);

  const playBeep = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(880, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.12);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.12);
    } catch {
      // fallback
    }
  };

  const playCashRegisterSound = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(523.25, audioCtx.currentTime);
      osc.frequency.setValueAtTime(659.25, audioCtx.currentTime + 0.08);
      osc.frequency.setValueAtTime(783.99, audioCtx.currentTime + 0.16);
      osc.frequency.setValueAtTime(1046.5, audioCtx.currentTime + 0.24);
      gain.gain.setValueAtTime(0.12, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.45);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.45);
    } catch {
      // fallback
    }
  };

  const handleOpenShiftSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanId = employeeIdInput.trim().toUpperCase();
    const cleanPin = pinInput.trim();

    if (!cleanId) {
      setShiftError("Enter a valid Employee ID to open shift.");
      return;
    }
    if (!/^\d{4,6}$/.test(cleanPin)) {
      setShiftError("Enter a 4 to 6 digit PIN code.");
      return;
    }

    setShiftError("");
    const formattedName = cleanId.includes("-")
      ? `${cashierName} (${cleanId})`
      : cleanId;
    setCashierName(formattedName);
    setShiftOpenTime(
      new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    );
    setRightSubView("checkout");
    setRightStep(1);
    setIsShiftOpen(true);
    playBeep();
  };

  const handleAddToCart = (product: PosProductItem) => {
    if (product.stock <= 0) return;
    playBeep();
    setCart((prev) => {
      const existing = prev.find((line) => line.product.id === product.id);
      if (existing) {
        return prev.map((line) =>
          line.product.id === product.id ? { ...line, quantity: line.quantity + 1 } : line
        );
      }
      return [...prev, { product, quantity: 1, selectedSize: product.size || "M" }];
    });
  };

  const handleUpdateQty = (productId: string, delta: number) => {
    playBeep();
    setCart((prev) =>
      prev
        .map((line) => {
          if (line.product.id === productId) {
            const nextQty = line.quantity + delta;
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

  const totalCartItems = useMemo(() => {
    return cart.reduce((acc, line) => acc + line.quantity, 0);
  }, [cart]);

  const subtotal = useMemo(() => {
    return cart.reduce((acc, line) => acc + line.product.price * line.quantity, 0);
  }, [cart]);

  const discountAmount = useMemo(() => {
    return Math.round(subtotal * appliedDiscountRate);
  }, [subtotal, appliedDiscountRate]);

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
    } else if (code === "PROMO30") {
      setAppliedDiscountRate(0.3);
      setDiscountFeedback("Flash Sale 30% discount applied!");
    } else {
      setAppliedDiscountRate(0);
      setDiscountFeedback("Invalid promo code");
    }
  };

  const handleHoldOrder = () => {
    if (cart.length === 0) return;
    setHeldOrders((prev) => [
      ...prev,
      {
        id: orderNumber,
        cart,
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      },
    ]);
    setCart([]);
    setRightStep(1);
    setOrderNumber(`POS-2026-${Math.floor(10000 + Math.random() * 90000)}`);
    setIsCartDrawerOpen(false);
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
    playCashRegisterSound();

    const currentTerminal = nodes.find((n) => n.id === terminalNodeId);

    const transaction = await createPosTransaction({
      storeId: activeStore.id,
      terminalId: terminalNodeId,
      terminalName: currentTerminal?.name || terminalNodeId,
      cashierName,
      customerName: customerName || "Walk-in Guest",
      customerPhone: customerPhone || "N/A",
      items: cart.map((line) => ({
        productId: line.product.id,
        title: line.product.name,
        sku: line.product.sku,
        price: line.product.price,
        quantity: line.quantity,
        size: line.selectedSize,
        color: line.product.color,
      })),
      subtotal,
      discountAmount,
      taxAmount: vatAmount,
      totalAmount: totalDue,
      paymentMethod,
      amountTendered: tenderedAmount || totalDue,
      changeDue,
    });

    setCompletedOrder({
      ...transaction,
      terminalName: currentTerminal?.name || terminalNodeId,
      cashierName,
      items: cart,
      subtotal,
      discountAmount,
      vatAmount,
      totalDue,
      paymentMethod,
      amountTendered: tenderedAmount || totalDue,
      changeDue,
      timeString: new Date().toLocaleTimeString(),
      dateString: new Date().toLocaleDateString(),
    });

    setIsProcessing(false);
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
  };

  const handleSyncStock = () => {
    setSyncingStock(true);
    setTimeout(() => {
      setSyncingStock(false);
      playBeep();
    }, 800);
  };

  const categoryOptions = [
    { name: "All Products", icon: LayoutGrid, count: storePosCatalog.length },
    {
      name: "Footwear",
      icon: ShoppingBag,
      count: storePosCatalog.filter((i) => i.category === "Footwear").length,
    },
    {
      name: "Apparel",
      icon: User,
      count: storePosCatalog.filter((i) => i.category === "Apparel").length,
    },
    {
      name: "Accessories",
      icon: Watch,
      count: storePosCatalog.filter((i) => i.category === "Accessories").length,
    },
    {
      name: "Sale Items",
      icon: Tag,
      count: storePosCatalog.filter((i) => Boolean(i.discountPercent)).length,
    },
  ];

  // Right-panel content: 3 steps for checkout + inline sub-views (customer, receipt, close shift, online orders)
  const renderRightAreaContent = (isDrawer = false) => {
    if (rightSubView === "customer") {
      return (
        <div className="flex flex-col h-full min-h-0 bg-[#07080c]/95 backdrop-blur-xl">
          <div className="shrink-0 px-3.5 py-3 border-b border-white/[0.08] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setRightSubView("checkout")}
                className="p-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-white/75 hover:text-white transition-colors"
                aria-label="Back to checkout"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
              <div>
                <span className="text-[9px] font-bold uppercase tracking-widest text-blue-400 block">
                  Customer Profile
                </span>
                <p className="text-xs font-bold text-white">Attach Customer</p>
              </div>
            </div>
            {isDrawer && (
              <button
                type="button"
                onClick={() => setIsCartDrawerOpen(false)}
                className="p-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-white/70 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3.5 space-y-3 custom-scrollbar text-xs">
            <div>
              <label className="text-white/55 block mb-1">Customer Name</label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g. Tamer Hosny"
                className="w-full bg-white/[0.04] border border-white/[0.1] rounded-[10px] p-2.5 text-white focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="text-white/55 block mb-1">Phone Number</label>
              <input
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="e.g. +20 100 000 0000"
                className="w-full bg-white/[0.04] border border-white/[0.1] rounded-[10px] p-2.5 text-white focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="shrink-0 p-3 border-t border-white/[0.08] bg-black/40 flex gap-2">
            <button
              type="button"
              onClick={() => setRightSubView("checkout")}
              className="flex-1 py-2.5 px-3 rounded-[10px] bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-xs font-semibold text-white/80"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => setRightSubView("checkout")}
              className="flex-1 py-2.5 px-3 rounded-[10px] bg-gradient-to-r from-[#0479E8] to-[#0083FE] text-xs font-bold text-white shadow-md shadow-blue-500/20"
            >
              Save
            </button>
          </div>
        </div>
      );
    }

    if (rightSubView === "receipt" && completedOrder) {
      return (
        <div className="flex flex-col h-full min-h-0 bg-[#07080c]/95 backdrop-blur-xl">
          <div className="shrink-0 px-3.5 py-3 border-b border-white/[0.08] flex items-center justify-between">
            <div>
              <span className="text-[9px] font-bold uppercase tracking-widest text-emerald-400 block">
                Paid · {completedOrder.id}
              </span>
              <p className="text-xs font-bold text-white">Receipt Summary</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setRightSubView("checkout");
                setRightStep(1);
              }}
              className="p-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-white/70 hover:text-white"
              aria-label="Close receipt"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3.5 space-y-3 custom-scrollbar">
            <div className="p-3.5 rounded-[10px] bg-white text-neutral-900 space-y-3 text-xs">
              <div className="text-center border-b border-dashed border-neutral-300 pb-2.5">
                <p className="text-sm font-black uppercase text-black">{activeStore.name}</p>
                <p className="text-[10px] text-neutral-500">
                  Node {terminalNodeId} · {completedOrder.timeString}
                </p>
                <p className="text-[10px] text-neutral-600 mt-0.5">
                  Cashier: {completedOrder.cashierName} · {completedOrder.customer_name}
                </p>
              </div>

              <div className="space-y-1.5 text-[11px]">
                {completedOrder.items.map((line: CartLine, i: number) => (
                  <div key={i} className="flex justify-between">
                    <span className="truncate pr-2 font-semibold">
                      {line.quantity}× {line.product.name}
                    </span>
                    <span className=" font-bold shrink-0">
                      {(line.product.price * line.quantity).toFixed(0)} EGP
                    </span>
                  </div>
                ))}
              </div>

              <div className="border-t border-dashed border-neutral-300 pt-2 space-y-1 text-[11px]">
                <div className="flex justify-between text-neutral-600">
                  <span>Subtotal</span>
                  <span className="">{completedOrder.subtotal} EGP</span>
                </div>
                {completedOrder.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-bold">
                    <span>Discount</span>
                    <span className="">-{completedOrder.discountAmount} EGP</span>
                  </div>
                )}
                <div className="flex justify-between text-neutral-600">
                  <span>VAT (14%)</span>
                  <span className="">{completedOrder.vatAmount} EGP</span>
                </div>
                <div className="flex justify-between font-black text-sm border-t border-neutral-800 pt-1 text-black">
                  <span>TOTAL</span>
                  <span className="">{completedOrder.totalDue} EGP</span>
                </div>
              </div>
            </div>
          </div>

          <div className="shrink-0 p-3 border-t border-white/[0.08] bg-black/40 flex gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="flex-1 py-2.5 px-3 rounded-[10px] bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-xs font-semibold text-white flex items-center justify-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setRightSubView("checkout");
                setRightStep(1);
                setIsCartDrawerOpen(false);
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
        <div className="flex flex-col h-full min-h-0 bg-[#07080c]/95 backdrop-blur-xl">
          <div className="shrink-0 px-3.5 py-3 border-b border-white/[0.08] flex items-center justify-between">
            <div>
              <span className="text-[9px] font-bold uppercase tracking-widest text-red-400 block">
                Node {terminalNodeId}
              </span>
              <p className="text-xs font-bold text-white">Close Register Shift</p>
            </div>
            <button
              type="button"
              onClick={() => setRightSubView("checkout")}
              className="p-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-white/70 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3.5 space-y-3 custom-scrollbar text-xs">
            <div className="p-3 rounded-[10px] bg-white/[0.03] border border-white/[0.08] space-y-1.5">
              <div className="flex justify-between text-white/55">
                <span>Cashier</span>
                <span className="text-white font-semibold">{cashierName}</span>
              </div>
              <div className="flex justify-between text-white/55">
                <span>Shift Opened</span>
                <span className="text-white ">{shiftOpenTime}</span>
              </div>
              <div className="flex justify-between text-white/55">
                <span>Expected Cash</span>
                <span className="text-emerald-400  font-bold">11,250 EGP</span>
              </div>
            </div>

            <div>
              <label className="text-white/55 block mb-1">Counted Cash (EGP)</label>
              <input
                type="number"
                defaultValue="11250"
                className="w-full bg-white/[0.04] border border-white/[0.1] rounded-[10px] p-2.5 text-white  focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="text-white/55 block mb-1">Handover Notes</label>
              <textarea
                rows={2}
                placeholder="Optional shift notes..."
                className="w-full bg-white/[0.04] border border-white/[0.1] rounded-[10px] p-2.5 text-white focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="shrink-0 p-3 border-t border-white/[0.08] bg-black/40 flex gap-2">
            <button
              type="button"
              onClick={() => setRightSubView("checkout")}
              className="flex-1 py-2.5 px-3 rounded-[10px] bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-xs font-semibold text-white/80"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                setRightSubView("checkout");
                setIsCartDrawerOpen(false);
                setPinInput("");
                setIsShiftOpen(false);
                playBeep();
              }}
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
        <div className="flex flex-col h-full min-h-0 bg-[#07080c]/95 backdrop-blur-xl">
          <div className="shrink-0 px-3.5 py-3 border-b border-white/[0.08] flex items-center justify-between">
            <div>
              <span className="text-[9px] font-bold uppercase tracking-widest text-blue-400 block">
                Live Storefront Sync
              </span>
              <p className="text-xs font-bold text-white">FastCart Orders ({onlineFastCartOrders.length})</p>
            </div>
            <button
              type="button"
              onClick={() => setRightSubView("checkout")}
              className="p-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-white/70 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 space-y-2.5 custom-scrollbar text-xs">
            {onlineFastCartOrders.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 text-white/40">
                <Zap className="w-7 h-7 mb-2 opacity-35 text-blue-400" />
                <p className="font-semibold text-white/75">No incoming online orders</p>
                <p className="text-[11px] text-white/45 mt-1">
                  New storefront orders appear here automatically.
                </p>
              </div>
            ) : (
              onlineFastCartOrders.map((ord, idx) => (
                <div
                  key={ord.id || idx}
                  className="p-3 rounded-[10px] bg-white/[0.03] border border-white/[0.08] space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className=" font-bold text-blue-400">{ord.id}</span>
                    <span className="text-[10px] text-emerald-400 font-semibold">
                      {ord.status || "Ready"}
                    </span>
                  </div>
                  <div className="flex justify-between text-white/75">
                    <span className="truncate">{ord.customer_name}</span>
                    <span className=" font-bold text-emerald-400">
                      {Number(ord.amount).toLocaleString()} EGP
                    </span>
                  </div>
                  <div className="pt-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        playBeep();
                        setRightSubView("checkout");
                      }}
                      className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold"
                    >
                      Mark Dispatched
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      );
    }

    // Default: 3-Step Order Flow inside the Right Area
    const stepTabs: Array<{ step: RightPanelStep; label: string }> = [
      { step: 1, label: `Items (${totalCartItems})` },
      { step: 2, label: "Details" },
      { step: 3, label: "Pay" },
    ];

    return (
      <div className="flex flex-col h-full min-h-0 bg-[#07080c]/95 backdrop-blur-xl">
        {/* Top Step Switcher Header */}
        <div className="shrink-0 px-3.5 py-2.5 border-b border-white/[0.08] space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <span className="text-[9px] font-bold uppercase tracking-widest text-white/40 block">
                Step {rightStep} of 3 · {orderNumber}
              </span>
            </div>
            <div className="flex items-center gap-1">
              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearCart}
                  className="p-1.5 rounded-lg text-white/40 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                  title="Clear cart"
                  aria-label="Clear cart"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
              {isDrawer && (
                <button
                  type="button"
                  onClick={() => setIsCartDrawerOpen(false)}
                  className="p-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-white/70 hover:text-white"
                  aria-label="Close order panel"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1 p-1 rounded-[10px] bg-white/[0.03] border border-white/[0.08]">
            {stepTabs.map((tab) => {
              const active = rightStep === tab.step;
              return (
                <button
                  key={tab.step}
                  type="button"
                  onClick={() => setRightStep(tab.step)}
                  className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold transition-all truncate ${active
                    ? "bg-gradient-to-r from-[#0479E8] to-[#0083FE] text-white shadow-sm"
                    : "text-white/55 hover:text-white"
                    }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* STEP 1: SCROLLABLE CART ITEMS */}
        {rightStep === 1 && (
          <>
            <div
              data-lenis-prevent
              className="flex-1 min-h-0 overflow-y-auto overscroll-contain scroll-smooth p-3 space-y-2 custom-scrollbar"
            >
              {cart.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center px-6 py-10 text-white/35">
                  <div className="w-11 h-11 rounded-2xl bg-white/[0.03] border border-white/[0.08] flex items-center justify-center mb-2.5">
                    <Receipt className="w-5 h-5 text-white/40" />
                  </div>
                  <p className="text-xs font-semibold text-white/75">Cart is empty</p>
                  <p className="text-[11px] text-white/40 mt-1">Tap any product or scan barcode</p>
                </div>
              ) : (
                cart.map((line) => (
                  <div
                    key={line.product.id}
                    className="p-2.5 rounded-[10px] bg-white/[0.03] hover:bg-white/[0.05] border border-white/[0.08] flex gap-2.5 transition-colors"
                  >
                    <div className="w-11 h-11 rounded-lg bg-black/60 overflow-hidden shrink-0 border border-white/[0.06]">
                      <img
                        src={line.product.image}
                        alt={line.product.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-semibold text-white truncate">{line.product.name}</p>
                        <button
                          type="button"
                          onClick={() => handleRemoveLine(line.product.id)}
                          className="text-white/30 hover:text-red-400 transition-colors shrink-0"
                          aria-label={`Remove ${line.product.name}`}
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <p className="text-[10px] text-white/40 truncate">
                        {line.product.sku} {line.selectedSize ? `· ${line.selectedSize}` : ""}
                      </p>

                      <div className="flex items-center justify-between mt-2">
                        <div className="inline-flex items-center gap-1 rounded-lg bg-black/40 border border-white/[0.08] p-0.5">
                          <button
                            type="button"
                            onClick={() => handleUpdateQty(line.product.id, -1)}
                            className="w-5 h-5 rounded-md hover:bg-white/10 flex items-center justify-center text-white/70 transition-colors"
                            aria-label="Decrease quantity"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="text-xs  font-bold text-white w-5 text-center tabular-nums">
                            {line.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleUpdateQty(line.product.id, 1)}
                            className="w-5 h-5 rounded-md hover:bg-white/10 flex items-center justify-center text-white/70 transition-colors"
                            aria-label="Increase quantity"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>

                        <p className="text-xs  font-bold text-white tabular-nums">
                          {(line.product.price * line.quantity).toLocaleString()} EGP
                        </p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="shrink-0 p-3 border-t border-white/[0.08] bg-black/40 space-y-2.5">
              <div className="flex items-center justify-between text-xs px-1">
                <span className="text-white/55">Total (incl. VAT)</span>
                <span className="text-base  font-black text-white tabular-nums">
                  {totalDue.toLocaleString()} EGP
                </span>
              </div>
              <div className="flex gap-2">

                <button
                  type="button"
                  onClick={() => setRightStep(2)}
                  disabled={cart.length === 0}
                  className="flex-1 py-2.5 px-4 bg-gradient-to-r from-[#0479E8] to-[#0083FE] hover:brightness-110 text-white rounded-[10px] text-xs font-bold flex items-center justify-center gap-1.5 shadow-lg shadow-blue-500/20 disabled:opacity-35 disabled:pointer-events-none"
                >
                  <span>Next: Details</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </>
        )}

        {/* STEP 2: CUSTOMER & DISCOUNT */}
        {rightStep === 2 && (
          <>
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3.5 space-y-3 custom-scrollbar text-xs">
              <div className="p-3 rounded-[10px] bg-white/[0.03] border border-white/[0.08] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-white">Customer (Optional)</span>
                  {customerName && (
                    <button
                      type="button"
                      onClick={() => {
                        setCustomerName("");
                        setCustomerPhone("");
                      }}
                      className="text-[10px] text-red-400 hover:underline"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setRightSubView("customer")}
                  className="w-full p-2.5 rounded-[10px] bg-white/[0.04] hover:bg-white/[0.08] border border-dashed border-white/[0.12] flex items-center justify-between text-left transition-colors"
                >
                  <span className="flex items-center gap-2 text-white/80 truncate">
                    <UserPlus className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                    <span className="truncate">
                      {customerName
                        ? `${customerName}${customerPhone ? ` · ${customerPhone}` : ""}`
                        : "Attach Customer Name & Phone"}
                    </span>
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-white/40 shrink-0" />
                </button>
              </div>

              <div className="p-3 rounded-[10px] bg-white/[0.03] border border-white/[0.08] space-y-2">
                <label className="text-[11px] font-semibold text-white block">Promo Code</label>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={discountCode}
                    onChange={(e) => setDiscountCode(e.target.value)}
                    placeholder="e.g. SAVE20"
                    className="flex-1 bg-white/[0.04] border border-white/[0.08] rounded-[10px] py-2 px-2.5 text-xs text-white placeholder:text-white/30 focus:outline-none focus:border-blue-500 uppercase"
                  />
                  <button
                    type="button"
                    onClick={handleApplyDiscount}
                    className="px-3 bg-white/[0.07] hover:bg-white/[0.12] border border-white/[0.08] rounded-[10px] text-xs font-semibold text-white"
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

            <div className="shrink-0 p-3 border-t border-white/[0.08] bg-black/40 flex gap-2">
              <button
                type="button"
                onClick={() => setRightStep(1)}
                className="py-2.5 px-3 bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] rounded-[10px] text-xs font-semibold text-white/80 flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Items</span>
              </button>
              <button
                type="button"
                onClick={() => setRightStep(3)}
                className="flex-1 py-2.5 px-4 bg-gradient-to-r from-[#0479E8] to-[#0083FE] hover:brightness-110 text-white rounded-[10px] text-xs font-bold flex items-center justify-center gap-1.5 shadow-lg shadow-blue-500/20"
              >
                <span>Next: Payment</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </>
        )}

        {/* STEP 3: SUMMARY, PAYMENT & COMPLETE */}
        {rightStep === 3 && (
          <>
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 space-y-2.5 custom-scrollbar text-xs">
              <div className="p-2.5 rounded-[10px] bg-white/[0.03] border border-white/[0.08] space-y-1">
                <div className="flex justify-between text-white/55">
                  <span>Subtotal</span>
                  <span className=" text-white/85">{subtotal.toLocaleString()} EGP</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-400 font-semibold">
                    <span>Discount ({appliedDiscountRate * 100}%)</span>
                    <span className="">-{discountAmount.toLocaleString()} EGP</span>
                  </div>
                )}
                <div className="flex justify-between text-white/55">
                  <span>VAT (14%)</span>
                  <span className=" text-white/85">{vatAmount.toLocaleString()} EGP</span>
                </div>
                <div className="flex justify-between items-baseline pt-1.5 border-t border-white/[0.08]">
                  <span className="font-bold uppercase text-white/85 text-[11px]">Total Due</span>
                  <span className="text-xl  font-black text-white">
                    {totalDue.toLocaleString()}{" "}
                    <span className="text-[10px] font-sans text-white/45">EGP</span>
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-white/45 block">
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
                        onClick={() => {
                          setPaymentMethod(m.id as any);
                          playBeep();
                        }}
                        className={`py-2 px-2.5 rounded-[10px] flex items-center gap-2 border transition-all ${isSelected
                          ? "bg-gradient-to-r from-[#0479E8] to-[#0083FE] border-blue-400/60 text-white shadow-sm"
                          : "bg-white/[0.03] border-white/[0.08] text-white/65 hover:text-white hover:bg-white/[0.07]"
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
                  <div className="flex items-center justify-between text-[10px] text-white/50">
                    <span>Quick Cash</span>
                    {tenderedAmount > 0 && (
                      <span className=" text-emerald-400">
                        Change: {changeDue.toLocaleString()} EGP
                      </span>
                    )}
                  </div>
                  <div className="flex gap-1.5">
                    {[totalDue, totalDue + 50, totalDue + 100, Math.ceil(totalDue / 100) * 100].map(
                      (amt, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setTenderedAmount(amt)}
                          className={`flex-1 py-1.5 rounded-lg border text-[10px]  font-bold transition-all ${tenderedAmount === amt
                            ? "bg-emerald-500/20 border-emerald-500/60 text-emerald-300"
                            : "bg-white/[0.03] border-white/[0.08] text-white/75 hover:bg-white/[0.07]"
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

            <div className="shrink-0 p-3 border-t border-white/[0.08] bg-black/40 flex gap-2">
              <button
                type="button"
                onClick={() => setRightStep(2)}
                className="py-2.5 px-3 bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] rounded-[10px] text-xs font-semibold text-white/80 flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
              <button
                type="button"
                onClick={handleCompletePayment}
                disabled={cart.length === 0 || isProcessing}
                className="flex-1 py-2.5 px-3 bg-gradient-to-r from-[#0479E8] to-[#0083FE] hover:brightness-110 text-white rounded-[10px] text-xs font-bold flex items-center justify-center gap-1.5 shadow-lg shadow-blue-500/20 disabled:opacity-35 disabled:pointer-events-none"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span className=" truncate">
                  {isProcessing ? "Processing..." : `Pay ${totalDue.toLocaleString()} EGP`}
                </span>
              </button>
            </div>
          </>
        )}
      </div>
    );
  };

  // Shift Gate Screen before opening POS terminal
  if (!isShiftOpen) {
    return (
      <div
        className={`h-[100dvh] w-full overflow-hidden flex items-center justify-center p-4 font-sans ${theme === "light" ? "bg-slate-100 text-slate-900" : "bg-[#030303] text-white"
          }`}
      >
        <div className="w-full max-w-sm rounded-2xl bg-[#090b10] border border-white/[0.1] p-6 shadow-2xl space-y-5">
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-3.5">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-[10px] bg-gradient-to-br from-[#0479E8] to-[#0083FE] flex items-center justify-center text-white shadow-md shadow-blue-500/20">
                <KeyRound className="w-4 h-4" />
              </div>
              <div>
                <h1 className="text-sm font-bold text-white leading-none">Open POS Shift</h1>
                <p className="text-[10px]  text-blue-400 mt-1">
                  {activeStore.name} · Node {terminalNodeId}
                </p>
              </div>
            </div>
            <Link
              href={buildDashboardUrl(activeStore.id)}
              className="text-[11px] text-white/50 hover:text-white transition-colors"
            >
              Admin
            </Link>
          </div>

          <form onSubmit={handleOpenShiftSubmit} className="space-y-3.5 text-xs">
            <div>
              <label className="text-white/60 block mb-1 font-medium">Employee ID</label>
              <input
                type="text"
                value={employeeIdInput}
                onChange={(e) => {
                  setEmployeeIdInput(e.target.value);
                  setShiftError("");
                }}
                placeholder="e.g. EMP-104"
                autoFocus
                className="w-full bg-white/[0.04] border border-white/[0.1] rounded-[10px] py-2.5 px-3 text-white  focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="text-white/60 block mb-1 font-medium">Shift PIN</label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={pinInput}
                onChange={(e) => {
                  setPinInput(e.target.value.replace(/\D/g, ""));
                  setShiftError("");
                }}
                placeholder="Enter 4–6 digit PIN"
                className="w-full bg-white/[0.04] border border-white/[0.1] rounded-[10px] py-2.5 px-3 text-white  tracking-widest focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="text-white/60 block mb-1 font-medium">Opening Cash Float (EGP)</label>
              <input
                type="number"
                min={0}
                value={openingFloatInput}
                onChange={(e) => setOpeningFloatInput(e.target.value)}
                className="w-full bg-white/[0.04] border border-white/[0.1] rounded-[10px] py-2.5 px-3 text-white  focus:outline-none focus:border-blue-500"
              />
            </div>

            {shiftError && (
              <div className="p-2.5 rounded-[10px] bg-red-500/15 border border-red-500/30 text-red-300 text-[11px] font-medium">
                {shiftError}
              </div>
            )}

            <button
              type="submit"
              className="w-full py-3 rounded-[10px] bg-gradient-to-r from-[#0479E8] to-[#0083FE] hover:brightness-110 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-blue-500/25 transition-all"
            >
              <BadgeCheck className="w-4 h-4" />
              <span>Open Shift & Enter POS</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`h-[100dvh] w-full overflow-hidden flex flex-col font-sans transition-colors duration-200 selection:bg-blue-600/30 selection:text-white ${theme === "light" ? "bg-slate-100 text-slate-900" : "bg-[#030303] text-white"
        }`}
    >
      {/* ══════════════════ INCOMING FASTCART ORDER BANNER ══════════════════ */}
      {incomingOnlineOrder && (
        <div className="shrink-0 bg-gradient-to-r from-blue-600 via-indigo-600 to-emerald-600 text-white px-4 py-2 flex items-center justify-between text-xs font-bold animate-in slide-in-from-top-2 duration-300 shadow-xl z-50">
          <div className="flex items-center gap-2 truncate">
            <span className="w-2 h-2 rounded-full bg-white animate-ping shrink-0" />
            <span className="truncate">FASTCART ONLINE ORDER: {incomingOnlineOrder.id}</span>
            <span className="text-white/80 hidden sm:inline">· {incomingOnlineOrder.customer_name}</span>
            <span className="text-emerald-200 shrink-0">
              EGP {Number(incomingOnlineOrder.amount).toLocaleString()}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => {
                setRightSubView("online_orders");
                setIsCartDrawerOpen(true);
              }}
              className="px-2.5 py-1 rounded-lg bg-white text-black text-[11px] font-bold hover:bg-white/90 shadow-sm"
            >
              View Order
            </button>
            <button onClick={() => setIncomingOnlineOrder(null)} className="p-1 hover:text-white/80">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* ══════════════════ TOP POS STATUS & TERMINAL NODE HEADER ══════════════════ */}
      <header className="shrink-0 px-3 sm:px-4 py-2.5 bg-black/60 border-b border-white/[0.08] backdrop-blur-md flex items-center justify-between gap-2 z-30">
        <div className="flex items-center gap-2.5 min-w-0">
          <Link
            href={buildDashboardUrl(activeStore.id)}
            className="w-9 h-9 rounded-[10px] bg-gradient-to-br from-[#0479E8] to-[#0083FE] flex items-center justify-center text-white shadow-md shadow-blue-500/20 hover:scale-105 transition-all shrink-0"
            title="Return to Merchant Admin Dashboard"
          >
            <Store className="w-4 h-4" />
          </Link>

          <div className="min-w-0">
            <h1 className="text-xs sm:text-sm font-bold text-white tracking-tight leading-none truncate">
              {activeStore.name} · Ground POS
            </h1>
            <div className="flex items-center gap-1.5 mt-1 text-[10px]  text-blue-400">
              <Cpu className="w-3 h-3 shrink-0" />
              <span className="text-white/45 font-sans">Node ID:</span>
              <span className="font-bold text-blue-300 truncate">{terminalNodeId}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {heldOrders.length > 0 && (
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-amber-500/15 border border-amber-500/30 rounded-lg text-amber-300 text-[10px] font-bold">
              <PauseCircle className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{heldOrders.length} Held</span>
              <button
                onClick={() => handleResumeHeldOrder(heldOrders[0].id)}
                className="underline hover:text-white"
              >
                Resume
              </button>
            </div>
          )}

          {/* Shift status */}
          <div className="hidden xl:flex items-center gap-2 px-3 py-1.5 bg-white/[0.04] border border-white/[0.08] rounded-lg">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-[10px] text-white/60">Shift Open:</span>
            <span className="text-[10px] text-white font-bold">{shiftOpenTime}</span>
          </div>

          {/* Cashier Badge */}
          <div className="hidden md:flex items-center gap-2 px-2.5 py-1.5 bg-white/[0.04] border border-white/[0.08] rounded-lg">
            <div className="w-5 h-5 rounded-full bg-gradient-to-tr from-purple-500 to-indigo-500 flex items-center justify-center text-[9px] font-black text-white">
              {cashierName.slice(0, 2).toUpperCase()}
            </div>
            <span className="text-[10px] text-white/60 hidden xl:inline">Cashier:</span>
            <span className="text-[10px] text-white font-bold">{cashierName}</span>
          </div>

          {/* Sync Stock */}
          <button
            onClick={handleSyncStock}
            disabled={syncingStock}
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 bg-blue-600/15 border border-blue-500/30 rounded-lg hover:bg-blue-600/30 text-blue-400 text-[10px] font-bold uppercase tracking-wider transition-all"
            title="Sync live inventory with online store"
          >
            <RefreshCw className={`w-3 h-3 ${syncingStock ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">{syncingStock ? "Syncing..." : "Sync Stock"}</span>
          </button>

          {/* Online FastCart Orders Queue */}
          <button
            onClick={() => {
              setRightSubView(rightSubView === "online_orders" ? "checkout" : "online_orders");
              setIsCartDrawerOpen(true);
            }}
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 bg-blue-600/15 border border-blue-500/30 rounded-lg hover:bg-blue-600/30 text-blue-400 text-[10px] font-bold transition-all"
            title="View incoming FastCart online orders"
          >
            <Zap className="w-3 h-3 text-blue-400" />
            <span className="hidden md:inline">FastCart Orders</span>
            {onlineFastCartOrders.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-blue-600 text-white text-[9px]">
                {onlineFastCartOrders.length}
              </span>
            )}
          </button>

          {/* Theme Toggle */}
          <button
            onClick={toggleTheme}
            className="w-8 h-8 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] flex items-center justify-center text-xs transition-colors"
            title="Toggle Light / Dark Mode"
          >
            {theme === "dark" ? (
              <Sun className="w-3.5 h-3.5 text-amber-400" />
            ) : (
              <Moon className="w-3.5 h-3.5 text-blue-400" />
            )}
          </button>

          {/* Close Shift */}
          <button
            onClick={() => {
              setRightSubView(rightSubView === "close_shift" ? "checkout" : "close_shift");
              setIsCartDrawerOpen(true);
            }}
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 bg-red-500/10 border border-red-500/20 rounded-lg hover:bg-red-500/20 text-red-400 text-[10px] font-bold uppercase tracking-wider transition-all"
          >
            <Lock className="w-3 h-3" />
            <span className="hidden sm:inline">Close Shift</span>
          </button>
        </div>
      </header>

      {/* ══════════════════ 2-COLUMN VIEWPORT-LOCKED POS WORKSPACE ══════════════════ */}
      <main className="flex-1 min-h-0 grid grid-cols-12 gap-0 overflow-hidden relative">
        {/* ─── CATALOG & FILTER STRIP (8 cols on lg) ─── */}
        <section className="col-span-12 lg:col-span-8 h-full min-h-0 flex flex-col border-r border-white/[0.08] bg-[#040404]">
          <div className="shrink-0 p-3 border-b border-white/[0.08] bg-black/30 space-y-2.5">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <ScanLine className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40 text-xs pointer-events-none w-3.5 h-3.5" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Scan barcode or search product by name, SKU (e.g. NK-270)..."
                  className="w-full bg-white/[0.04] border border-white/[0.08] rounded-[10px] py-2 pl-9 pr-8 text-xs text-white placeholder:text-white/30 focus:outline-none focus:border-[#0083FE] focus:ring-1 focus:ring-[#0083FE] transition-all"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <button
                onClick={() => {
                  setQuickFilter("all");
                  setActiveCategory("All Products");
                  setSearchQuery("");
                }}
                className="px-3 bg-white/[0.04] border border-white/[0.08] rounded-[10px] hover:bg-white/[0.08] text-white/60 hover:text-white text-xs transition-colors flex items-center gap-1 shrink-0"
                title="Reset filters"
              >
                <Filter className="w-3 h-3" />
                <span className="hidden sm:inline">Reset</span>
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 overflow-x-auto no-scrollbar pb-0.5">
              <div className="flex items-center gap-1.5 shrink-0">
                {categoryOptions.map((cat) => {
                  const Icon = cat.icon;
                  const isActive = activeCategory === cat.name;
                  return (
                    <button
                      key={cat.name}
                      onClick={() => {
                        setActiveCategory(cat.name);
                        playBeep();
                      }}
                      className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-all shrink-0 ${isActive
                        ? "bg-gradient-to-r from-[#0479E8] to-[#0083FE] text-white shadow-sm shadow-blue-500/20"
                        : "bg-white/[0.03] text-white/60 hover:text-white hover:bg-white/[0.08] border border-white/[0.08]"
                        }`}
                    >
                      <Icon className="w-3 h-3" />
                      <span>{cat.name}</span>
                      <span className={`text-[9px] ${isActive ? "text-white/90" : "text-white/35"}`}>
                        {cat.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() =>
                    setQuickFilter((prev) => (prev === "bestsellers" ? "all" : "bestsellers"))
                  }
                  className={`flex items-center gap-1 px-2 py-1.5 rounded-lg text-[10px] font-bold border transition-colors ${quickFilter === "bestsellers"
                    ? "bg-yellow-500/20 text-yellow-300 border-yellow-500/40"
                    : "bg-white/[0.03] text-white/60 border-white/[0.08] hover:text-white"
                    }`}
                >
                  <Star className="w-3 h-3 text-yellow-400" />
                  <span className="hidden xl:inline">Best</span>
                </button>
                <button
                  onClick={() => setQuickFilter((prev) => (prev === "instock" ? "all" : "instock"))}
                  className={`flex items-center gap-1 px-2 py-1.5 rounded-lg text-[10px] font-bold border transition-colors ${quickFilter === "instock"
                    ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                    : "bg-white/[0.03] text-white/60 border-white/[0.08] hover:text-white"
                    }`}
                >
                  <Package className="w-3 h-3 text-emerald-400" />
                  <span className="hidden xl:inline">In Stock</span>
                </button>
                <button
                  onClick={() =>
                    setQuickFilter((prev) => (prev === "lowstock" ? "all" : "lowstock"))
                  }
                  className={`flex items-center gap-1 px-2 py-1.5 rounded-lg text-[10px] font-bold border transition-colors ${quickFilter === "lowstock"
                    ? "bg-amber-500/20 text-amber-300 border-amber-500/40"
                    : "bg-white/[0.03] text-white/60 border-white/[0.08] hover:text-white"
                    }`}
                >
                  <AlertTriangle className="w-3 h-3 text-amber-400" />
                  <span className="hidden xl:inline">Low</span>
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] text-white/40 px-0.5">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span>Showing</span>
                <span className="text-white font-bold">{filteredProducts.length}</span>
                <span>products</span>
                <span className="hidden sm:inline text-white/20">·</span>
                <div className="hidden sm:flex items-center gap-1">
                  {[POS_CATALOG[0], POS_CATALOG[1], POS_CATALOG[4]].map((item) => (
                    <button
                      key={item.sku}
                      onClick={() => handleAddToCart(item)}
                      className="px-1.5 py-0.5 rounded bg-white/[0.04] hover:bg-blue-500/20 hover:text-blue-300 border border-white/[0.08] text-[9px]  text-white/60 transition-colors"
                      title={`Quick add ${item.name}`}
                    >
                      +{item.sku}
                    </button>
                  ))}
                </div>
              </div>
              <span className="text-emerald-400 font-bold flex items-center gap-1 text-[10px] shrink-0">
                <Wifi className="w-3 h-3" />
                <span className="hidden sm:inline">Barcode Scanner Active</span>
              </span>
            </div>
          </div>

          {/* Independent Scrollable Product Grid */}
          <div
            data-lenis-prevent
            className="flex-1 min-h-0 overflow-y-auto overscroll-contain scroll-smooth p-3 sm:p-4 pb-24 lg:pb-4 custom-scrollbar"
          >
            {filteredProducts.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-8 text-white/40">
                <Package className="w-10 h-10 mb-2 opacity-30" />
                <p className="text-sm font-bold text-white">No products found</p>
                <p className="text-xs mt-1">Try another search keyword or clear active filters.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
                {filteredProducts.map((prod) => {
                  const isOutOfStock = prod.stock <= 0;
                  return (
                    <div
                      key={prod.id}
                      onClick={() => !isOutOfStock && handleAddToCart(prod)}
                      className={`group relative bg-white/[0.03] border border-white/[0.08] rounded-2xl overflow-hidden transition-all duration-200 select-none ${isOutOfStock
                        ? "opacity-45 cursor-not-allowed"
                        : "hover:border-blue-500/50 hover:bg-white/[0.06] hover:shadow-xl hover:shadow-blue-500/10 cursor-pointer active:scale-[0.98]"
                        }`}
                    >
                      <div className="relative aspect-square bg-black/60 overflow-hidden">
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
                        {prod.isNew && (
                          <div className="absolute top-2 left-2 px-1.5 py-0.5 rounded-md bg-blue-500/90 text-white text-[9px] font-black uppercase tracking-wider">
                            New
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
                        <h4 className="text-xs font-bold text-white truncate leading-tight group-hover:text-blue-400 transition-colors">
                          {prod.name}
                        </h4>
                        <p className="text-[10px] text-white/40 mt-0.5 mb-2 truncate">
                          {prod.sku} {prod.size ? `· ${prod.size}` : ""}
                        </p>

                        <div className="flex items-baseline justify-between">
                          <div className="flex items-baseline gap-1.5">
                            <span className="text-sm font-black text-white">{prod.price}</span>
                            {prod.originalPrice && (
                              <span className="text-[10px] text-white/30 line-through">
                                {prod.originalPrice}
                              </span>
                            )}
                            <span className="text-[9px] text-white/40">EGP</span>
                          </div>

                          <span className="w-6 h-6 rounded-lg bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-white/50 group-hover:bg-[#0479E8] group-hover:text-white group-hover:border-transparent transition-all">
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

        {/* ─── DESKTOP RIGHT AREA: 3-STEP FLOW & INLINE SUB-VIEWS (4 cols on lg) ─── */}
        <aside className="hidden lg:flex lg:col-span-4 h-full min-h-0 flex-col bg-[#07080c] border-l border-white/[0.08]">
          {renderRightAreaContent(false)}
        </aside>

        {/* ══════════════════ MOBILE & TABLET FLOATING ORDER BAR ══════════════════ */}
        <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 p-3 bg-black/85 backdrop-blur-xl border-t border-white/[0.08]">
          <button
            type="button"
            onClick={() => setIsCartDrawerOpen(true)}
            className="w-full py-3 px-4 rounded-[10px] bg-gradient-to-r from-[#0479E8] to-[#0083FE] text-white text-xs font-black uppercase tracking-wider shadow-lg shadow-blue-500/25 flex items-center justify-between transition-transform active:scale-[0.99]"
          >
            <span className="flex items-center gap-2">
              <ShoppingCart className="w-4 h-4" />
              <span>Order ({totalCartItems})</span>
            </span>
            <span className=" text-sm">{totalDue.toLocaleString()} EGP</span>
          </button>
        </div>
      </main>

      {/* ══════════════════ MOBILE / TABLET SLIDE-OVER RIGHT PANEL ══════════════════ */}
      <div
        className={`lg:hidden fixed inset-0 z-50 transition-opacity duration-300 ease-out ${isCartDrawerOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
          }`}
        aria-hidden={!isCartDrawerOpen}
      >
        <div
          onClick={() => setIsCartDrawerOpen(false)}
          className="absolute inset-0 bg-black/75 backdrop-blur-sm"
        />
        <aside
          className={`absolute inset-y-0 right-0 w-full sm:w-[420px] bg-[#07080c] border-l border-white/[0.12] shadow-2xl transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${isCartDrawerOpen ? "translate-x-0" : "translate-x-full"
            }`}
        >
          {renderRightAreaContent(true)}
        </aside>
      </div>
    </div>
  );
}

export default function PosCashierPage() {
  return (
    <Suspense
      fallback={
        <div className="h-[100dvh] bg-[#030303] text-white flex items-center justify-center text-xs">
          Loading Matager POS Cashier Terminal...
        </div>
      }
    >
      <PosCashierContent />
    </Suspense>
  );
}
