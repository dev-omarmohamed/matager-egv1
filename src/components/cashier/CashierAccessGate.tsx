"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
    KeyRound,
    BadgeCheck,
    UserPlus,
    Store,
    ShieldCheck,
    AlertTriangle,
    Eye,
    EyeOff,
    Loader2,
    LogIn,
} from "lucide-react";
import { buildDashboardUrl } from "@/config/routes";
import { auth } from "@/lib/firebase";
import { type PosNodeInfo } from "@/lib/firestore-service";
import {
    verifyCashierStoreAccess,
    registerCashierAccountForStore,
    fetchCashierStoreTeam,
    hasCashierViewPermission,
    type CashierAccessResult,
    type CashierTeamAccount,
} from "@/lib/cashier-service";

interface CashierAccessGateProps {
    isDark: boolean;
    storeUid: string;
    storeName: string;
    nodes: PosNodeInfo[];
    hasExplicitStoreParam: boolean;
    onStoreUidChange: (nextStoreUid: string) => void;
    onAccessGranted: (result: CashierAccessResult, openingFloat: number) => void;
}

type GateTab = "signin" | "create";
type SignInMethod = "email" | "pin";

export const CashierAccessGate: React.FC<CashierAccessGateProps> = ({
    isDark,
    storeUid,
    storeName,
    nodes,
    hasExplicitStoreParam,
    onStoreUidChange,
    onAccessGranted,
}) => {
    const [tab, setTab] = useState<GateTab>("signin");
    const [signInMethod, setSignInMethod] = useState<SignInMethod>("email");

    // Target Store ID field (pre-filled with current storeUid)
    const [storeIdField, setStoreIdField] = useState<string>(storeUid);
    useEffect(() => {
        setStoreIdField(storeUid);
    }, [storeUid]);

    // Store team preview & active auth detection
    const [teamCashiers, setTeamCashiers] = useState<CashierTeamAccount[]>([]);
    const [storeNodes, setStoreNodes] = useState<PosNodeInfo[]>(nodes);
    const [liveStoreName, setLiveStoreName] = useState<string>(storeName);
    const [loadingStoreInfo, setLoadingStoreInfo] = useState<boolean>(false);

    useEffect(() => {
        let alive = true;
        const clean = storeIdField.replace(/^store_/, "").trim();
        if (!clean || clean === "peacock_store") return;
        setLoadingStoreInfo(true);
        fetchCashierStoreTeam(clean)
            .then((info) => {
                if (!alive) return;
                setLiveStoreName(info.storeName);
                setTeamCashiers(info.members.filter((m) => hasCashierViewPermission(m)));
                if (info.posNodes.length > 0) setStoreNodes(info.posNodes);
            })
            .catch(() => null)
            .finally(() => {
                if (alive) setLoadingStoreInfo(false);
            });
        return () => {
            alive = false;
        };
    }, [storeIdField]);

    // Sign-In state
    const [emailInput, setEmailInput] = useState<string>("");
    const [passwordInput, setPasswordInput] = useState<string>("");
    const [showPassword, setShowPassword] = useState<boolean>(false);
    const [employeeIdInput, setEmployeeIdInput] = useState<string>("");
    const [pinInput, setPinInput] = useState<string>("");
    const [openingFloatInput, setOpeningFloatInput] = useState<string>("1000");

    // Create Cashier Account state
    const [regName, setRegName] = useState<string>("");
    const [regEmail, setRegEmail] = useState<string>("");
    const [regPassword, setRegPassword] = useState<string>("");
    const [showRegPassword, setShowRegPassword] = useState<boolean>(false);
    const [regPin, setRegPin] = useState<string>("");
    const [regPosScope, setRegPosScope] = useState<"all" | "dedicated">("all");
    const [regPosNodeId, setRegPosNodeId] = useState<string>(nodes[0]?.id || "pos_term_1");
    const [regShiftStart, setRegShiftStart] = useState<string>("09:00");
    const [regShiftEnd, setRegShiftEnd] = useState<string>("17:00");

    const [busy, setBusy] = useState<boolean>(false);
    const [error, setError] = useState<string>("");

    const activeUser = auth.currentUser && !auth.currentUser.isAnonymous ? auth.currentUser : null;

    const handleContinueSignedIn = async () => {
        setBusy(true);
        setError("");
        try {
            const res = await verifyCashierStoreAccess({
                storeUid: storeIdField,
                allowStoreAutoDetect: !hasExplicitStoreParam,
            });
            if (!res.granted) {
                setError(res.error || "Access denied to this store's Cashier View.");
                return;
            }
            if (res.storeUid !== storeUid) {
                onStoreUidChange(res.storeUid);
            }
            onAccessGranted(res, Number(openingFloatInput) || 0);
        } catch (err: any) {
            setError(err?.message || "Unable to verify store permission.");
        } finally {
            setBusy(false);
        }
    };

    const handleSignInSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        try {
            const res =
                signInMethod === "email"
                    ? await verifyCashierStoreAccess({
                          storeUid: storeIdField,
                          email: emailInput,
                          password: passwordInput,
                          pin: pinInput || undefined,
                          allowStoreAutoDetect: !hasExplicitStoreParam,
                      })
                    : await verifyCashierStoreAccess({
                          storeUid: storeIdField,
                          employeeIdOrEmail: employeeIdInput,
                          pin: pinInput,
                          allowStoreAutoDetect: false,
                      });

            if (!res.granted) {
                setError(res.error || "Permission denied.");
                return;
            }
            if (res.storeUid && res.storeUid !== storeUid) {
                onStoreUidChange(res.storeUid);
            }
            onAccessGranted(res, Number(openingFloatInput) || 0);
        } catch (err: any) {
            setError(err?.message || "Failed to enter Cashier View.");
        } finally {
            setBusy(false);
        }
    };

    const handleCreateAccountSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        try {
            const res = await registerCashierAccountForStore({
                storeIdInput: storeIdField,
                name: regName,
                email: regEmail,
                password: regPassword,
                pin: regPin,
                posNodeScope: regPosScope,
                posNodeId: regPosScope === "dedicated" ? regPosNodeId : "ALL",
                shiftStart: regShiftStart,
                shiftEnd: regShiftEnd,
            });
            if (!res.granted) {
                setError(res.error || "Unable to create cashier account.");
                return;
            }
            if (res.storeUid && res.storeUid !== storeUid) {
                onStoreUidChange(res.storeUid);
            }
            onAccessGranted(res, Number(openingFloatInput) || 0);
        } catch (err: any) {
            setError(err?.message || "Failed to register cashier account.");
        } finally {
            setBusy(false);
        }
    };

    const inputCls = `w-full border rounded-[10px] py-2 px-3 text-xs focus:outline-none focus:border-[#0083FE] focus:ring-1 focus:ring-[#0083FE] ${
        isDark
            ? "bg-white/[0.04] border-white/[0.1] text-white placeholder:text-white/30"
            : "bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-400"
    }`;

    return (
        <div
            className={`min-h-[100dvh] w-full overflow-y-auto flex items-center justify-center p-4 font-sans transition-colors duration-300 ${
                isDark ? "bg-[#030303] text-white" : "bg-slate-100 text-slate-900"
            }`}
        >
            <div
                className={`w-full max-w-md rounded-2xl border p-5 sm:p-6 shadow-2xl space-y-4 transition-colors duration-300 ${
                    isDark ? "bg-[#090b10] border-white/[0.1]" : "bg-white border-slate-200"
                }`}
            >
                {/* Header */}
                <div className="flex items-center justify-between border-b border-inherit pb-3.5 gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-[10px] bg-gradient-to-br from-[#0479E8] to-[#0083FE] flex items-center justify-center text-white shrink-0">
                            <KeyRound className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                            <h1 className="text-sm font-bold leading-none truncate">
                                POS Cashier Portal
                            </h1>
                            <p className="text-[10px] text-blue-400 mt-1 truncate">
                                {liveStoreName} · {storeIdField.replace(/^store_/, "")}
                            </p>
                        </div>
                    </div>
                    <Link
                        href={buildDashboardUrl(storeIdField.replace(/^store_/, ""))}
                        className="text-[11px] opacity-60 hover:opacity-100 shrink-0"
                    >
                        Dashboard
                    </Link>
                </div>

                {/* Mode Tabs: Sign In vs Create Cashier Account */}
                <div
                    className={`grid grid-cols-2 gap-1 p-1 rounded-xl border ${
                        isDark ? "bg-white/[0.03] border-white/[0.08]" : "bg-slate-100 border-slate-200"
                    }`}
                >
                    <button
                        type="button"
                        onClick={() => {
                            setTab("signin");
                            setError("");
                        }}
                        className={`py-2 px-3 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all ${
                            tab === "signin"
                                ? "bg-gradient-to-r from-[#0479E8] to-[#0083FE] text-white shadow-sm"
                                : "opacity-65 hover:opacity-100"
                        }`}
                    >
                        <LogIn className="w-3.5 h-3.5" />
                        <span>Enter Cashier View</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            setTab("create");
                            setError("");
                        }}
                        className={`py-2 px-3 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all ${
                            tab === "create"
                                ? "bg-gradient-to-r from-[#0479E8] to-[#0083FE] text-white shadow-sm"
                                : "opacity-65 hover:opacity-100"
                        }`}
                    >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>Create Cashier Account</span>
                    </button>
                </div>

                {/* Active Store ID Link Input */}
                <div>
                    <div className="flex items-center justify-between mb-1 text-[11px]">
                        <label className="opacity-70 font-medium flex items-center gap-1">
                            <Store className="w-3 h-3 text-blue-400" />
                            <span>Target Store ID</span>
                        </label>
                        <span className="text-[10px] opacity-60">
                            {loadingStoreInfo
                                ? "Checking team..."
                                : `${teamCashiers.length} permitted cashier(s)`}
                        </span>
                    </div>
                    <input
                        type="text"
                        value={storeIdField}
                        onChange={(e) => {
                            setStoreIdField(e.target.value);
                            setError("");
                        }}
                        onBlur={() => {
                            const clean = storeIdField.replace(/^store_/, "").trim();
                            if (clean && clean !== storeUid) onStoreUidChange(clean);
                        }}
                        placeholder="Store UID or store_<uid>"
                        className={inputCls}
                    />
                </div>

                {/* Quick entry card when an authorized user is already signed into Firebase */}
                {tab === "signin" && activeUser && (
                    <div
                        className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                            isDark
                                ? "bg-blue-500/10 border-blue-500/30"
                                : "bg-blue-50 border-blue-200"
                        }`}
                    >
                        <div className="min-w-0">
                            <p className="text-[11px] font-bold flex items-center gap-1 text-blue-400">
                                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                                <span className="truncate">
                                    Signed in: {activeUser.email || activeUser.displayName || activeUser.uid}
                                </span>
                            </p>
                            <p className="text-[10px] opacity-70 truncate mt-0.5">
                                Verify membership in store team & enter register
                            </p>
                        </div>
                        <button
                            type="button"
                            disabled={busy}
                            onClick={handleContinueSignedIn}
                            className="shrink-0 px-3 py-1.5 rounded-lg bg-[#0083FE] hover:bg-[#0479E8] text-white text-[11px] font-bold disabled:opacity-50"
                        >
                            {busy ? "Checking..." : "Enter POS"}
                        </button>
                    </div>
                )}

                {error && (
                    <div
                        role="alert"
                        className="p-2.5 rounded-[10px] bg-red-500/15 border border-red-500/30 text-red-400 text-[11px] font-medium flex items-start gap-2"
                    >
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{error}</span>
                    </div>
                )}

                {tab === "signin" ? (
                    <form onSubmit={handleSignInSubmit} className="space-y-3 text-xs">
                        {/* Credential method selector */}
                        <div className="flex items-center justify-between text-[11px]">
                            <span className="opacity-70 font-medium">Authentication Method</span>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSignInMethod("email");
                                        setError("");
                                    }}
                                    className={`font-bold ${
                                        signInMethod === "email"
                                            ? "text-blue-400 underline"
                                            : "opacity-55 hover:opacity-100"
                                    }`}
                                >
                                    Email & Password
                                </button>
                                <span className="opacity-30">|</span>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSignInMethod("pin");
                                        setError("");
                                    }}
                                    className={`font-bold ${
                                        signInMethod === "pin"
                                            ? "text-blue-400 underline"
                                            : "opacity-55 hover:opacity-100"
                                    }`}
                                >
                                    Employee ID & PIN
                                </button>
                            </div>
                        </div>

                        {signInMethod === "email" ? (
                            <>
                                <div>
                                    <label className="opacity-65 block mb-1 font-medium">
                                        Cashier Email
                                    </label>
                                    <input
                                        type="email"
                                        required
                                        value={emailInput}
                                        onChange={(e) => {
                                            setEmailInput(e.target.value);
                                            setError("");
                                        }}
                                        placeholder="cashier@store.com"
                                        className={inputCls}
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-2.5">
                                    <div>
                                        <label className="opacity-65 block mb-1 font-medium">
                                            Password
                                        </label>
                                        <div className="relative">
                                            <input
                                                type={showPassword ? "text" : "password"}
                                                required
                                                value={passwordInput}
                                                onChange={(e) => {
                                                    setPasswordInput(e.target.value);
                                                    setError("");
                                                }}
                                                placeholder="••••••"
                                                className={`${inputCls} pr-8`}
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowPassword((v) => !v)}
                                                className="absolute right-2.5 top-1/2 -translate-y-1/2 opacity-55 hover:opacity-100"
                                                aria-label="Toggle password"
                                            >
                                                {showPassword ? (
                                                    <EyeOff className="w-3.5 h-3.5" />
                                                ) : (
                                                    <Eye className="w-3.5 h-3.5" />
                                                )}
                                            </button>
                                        </div>
                                    </div>
                                    <div>
                                        <label className="opacity-65 block mb-1 font-medium">
                                            Shift PIN (Optional)
                                        </label>
                                        <input
                                            type="password"
                                            inputMode="numeric"
                                            maxLength={8}
                                            value={pinInput}
                                            onChange={(e) =>
                                                setPinInput(e.target.value.replace(/\D/g, ""))
                                            }
                                            placeholder="1234"
                                            className={`${inputCls} tracking-widest`}
                                        />
                                    </div>
                                </div>
                            </>
                        ) : (
                            <>
                                <div>
                                    <label className="opacity-65 block mb-1 font-medium">
                                        Employee ID or Cashier Email
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={employeeIdInput}
                                        onChange={(e) => {
                                            setEmployeeIdInput(e.target.value);
                                            setError("");
                                        }}
                                        placeholder={teamCashiers[0]?.employeeId || "EMP-1001 or cashier@store.com"}
                                        className={inputCls}
                                    />
                                </div>
                                <div>
                                    <label className="opacity-65 block mb-1 font-medium">
                                        Shift PIN
                                    </label>
                                    <input
                                        type="password"
                                        inputMode="numeric"
                                        required
                                        maxLength={8}
                                        value={pinInput}
                                        onChange={(e) => {
                                            setPinInput(e.target.value.replace(/\D/g, ""));
                                            setError("");
                                        }}
                                        placeholder="Enter 4–6 digit PIN"
                                        className={`${inputCls} tracking-widest`}
                                    />
                                </div>
                            </>
                        )}

                        <div>
                            <label className="opacity-65 block mb-1 font-medium">
                                Opening Cash Float (EGP)
                            </label>
                            <input
                                type="number"
                                min={0}
                                value={openingFloatInput}
                                onChange={(e) => setOpeningFloatInput(e.target.value)}
                                className={inputCls}
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={busy}
                            className="w-full py-3 rounded-[10px] bg-gradient-to-r from-[#0479E8] to-[#0083FE] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-blue-500/25 disabled:opacity-50"
                        >
                            {busy ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                                <BadgeCheck className="w-4 h-4" />
                            )}
                            <span>{busy ? "Verifying Store Team..." : "Verify Team Access & Enter POS"}</span>
                        </button>
                    </form>
                ) : (
                    <form onSubmit={handleCreateAccountSubmit} className="space-y-2.5 text-xs">
                        <div>
                            <label className="opacity-65 block mb-1 font-medium">Full Name *</label>
                            <input
                                type="text"
                                required
                                value={regName}
                                onChange={(e) => setRegName(e.target.value)}
                                placeholder="e.g. Sara Khaled"
                                className={inputCls}
                            />
                        </div>

                        <div>
                            <label className="opacity-65 block mb-1 font-medium">Cashier Email *</label>
                            <input
                                type="email"
                                required
                                value={regEmail}
                                onChange={(e) => setRegEmail(e.target.value)}
                                placeholder="cashier@store.com"
                                className={inputCls}
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                            <div>
                                <label className="opacity-65 block mb-1 font-medium">Password *</label>
                                <div className="relative">
                                    <input
                                        type={showRegPassword ? "text" : "password"}
                                        required
                                        minLength={6}
                                        value={regPassword}
                                        onChange={(e) => setRegPassword(e.target.value)}
                                        placeholder="Min 6 chars"
                                        className={`${inputCls} pr-8`}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowRegPassword((v) => !v)}
                                        className="absolute right-2.5 top-1/2 -translate-y-1/2 opacity-55 hover:opacity-100"
                                        aria-label="Toggle registration password"
                                    >
                                        {showRegPassword ? (
                                            <EyeOff className="w-3.5 h-3.5" />
                                        ) : (
                                            <Eye className="w-3.5 h-3.5" />
                                        )}
                                    </button>
                                </div>
                            </div>
                            <div>
                                <label className="opacity-65 block mb-1 font-medium">Shift PIN *</label>
                                <input
                                    type="text"
                                    inputMode="numeric"
                                    required
                                    maxLength={8}
                                    value={regPin}
                                    onChange={(e) => setRegPin(e.target.value.replace(/\D/g, ""))}
                                    placeholder="1234"
                                    className={`${inputCls} font-mono tracking-widest`}
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                            <button
                                type="button"
                                onClick={() => setRegPosScope("all")}
                                className={`py-2 px-2.5 rounded-lg border text-[11px] font-bold ${
                                    regPosScope === "all"
                                        ? "bg-[#0083FE] border-[#0083FE] text-white"
                                        : isDark
                                          ? "bg-white/[0.03] border-white/[0.08] opacity-75"
                                          : "bg-slate-50 border-slate-200"
                                }`}
                            >
                                All POS Nodes
                            </button>
                            <button
                                type="button"
                                onClick={() => setRegPosScope("dedicated")}
                                className={`py-2 px-2.5 rounded-lg border text-[11px] font-bold ${
                                    regPosScope === "dedicated"
                                        ? "bg-[#0083FE] border-[#0083FE] text-white"
                                        : isDark
                                          ? "bg-white/[0.03] border-white/[0.08] opacity-75"
                                          : "bg-slate-50 border-slate-200"
                                }`}
                            >
                                Dedicated POS Node
                            </button>
                        </div>

                        {regPosScope === "dedicated" && (
                            <div>
                                <label className="opacity-65 block mb-1 font-medium">
                                    Assigned POS Node
                                </label>
                                {storeNodes.length > 0 ? (
                                    <select
                                        value={regPosNodeId}
                                        onChange={(e) => setRegPosNodeId(e.target.value)}
                                        className={inputCls}
                                    >
                                        {storeNodes.map((n) => (
                                            <option key={n.id} value={n.id}>
                                                {n.name} ({n.id})
                                            </option>
                                        ))}
                                    </select>
                                ) : (
                                    <input
                                        type="text"
                                        value={regPosNodeId}
                                        onChange={(e) => setRegPosNodeId(e.target.value)}
                                        placeholder="TERM-01"
                                        className={inputCls}
                                    />
                                )}
                            </div>
                        )}

                        <div className="grid grid-cols-2 gap-2.5">
                            <div>
                                <label className="opacity-65 block mb-1 font-medium">Shift Start</label>
                                <input
                                    type="time"
                                    value={regShiftStart}
                                    onChange={(e) => setRegShiftStart(e.target.value)}
                                    className={inputCls}
                                />
                            </div>
                            <div>
                                <label className="opacity-65 block mb-1 font-medium">Shift End</label>
                                <input
                                    type="time"
                                    value={regShiftEnd}
                                    onChange={(e) => setRegShiftEnd(e.target.value)}
                                    className={inputCls}
                                />
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={busy}
                            className="w-full py-3 rounded-[10px] bg-gradient-to-r from-[#0479E8] to-[#0083FE] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-blue-500/25 disabled:opacity-50"
                        >
                            {busy ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                                <UserPlus className="w-4 h-4" />
                            )}
                            <span>
                                {busy ? "Creating Store Cashier..." : "Create Cashier Account & Enter POS"}
                            </span>
                        </button>
                    </form>
                )}
            </div>
        </div>
    );
};
