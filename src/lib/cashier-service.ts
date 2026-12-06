"use client";

import { ref as rtdbRef, get as rtdbGet, update as rtdbUpdate } from "firebase/database";
import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    updateProfile,
    type User as FirebaseUser,
} from "firebase/auth";
import { auth, rtdb } from "@/lib/firebase";
import { createPosTransaction, getStorePosNodes, type PosNodeInfo } from "@/lib/firestore-service";
import { getStoreProfile, type StoreProfile } from "@/lib/store-registry";
import {
    createLiveTeamMember,
    isPlaceholderStoreUid,
    resolveRealStoreOwnerUid,
} from "@/lib/storeowner-service";
import {
    normalizeStoreUid,
    hasCashierViewPermission,
} from "@/lib/cashier-permissions";

export { normalizeStoreUid, hasCashierViewPermission };

export const DEFAULT_CASHIER_STORE_UID = "A3ireYsqqIMJ5ORmeRxuWeg1EqM2";
export const FIREBASE_RTDB_BASE_URL =
    "https://matager-egv01-default-rtdb.europe-west1.firebasedatabase.app";

export const DEFAULT_PRODUCT_PLACEHOLDER_IMAGE =
    "data:image/svg+xml;utf8," +
    encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400"><rect width="400" height="400" fill="#0f172a"/><g fill="none" stroke="#334155" stroke-width="6"><rect x="130" y="130" width="140" height="140" rx="18"/><path d="M155 235l34-38 26 28 24-28 31 38"/><circle cx="176" cy="172" r="10"/></g></svg>`
    );

export type SellingChannelType = "both" | "pos" | "storefront" | string;

export interface CashierProduct {
    id: string;
    name: string;
    sku: string;
    category: string;
    baseCategory?: string;
    subCategory?: string;
    brand?: string;
    price: number;
    originalPrice?: number;
    discountPercent?: number;
    promoCode?: string;
    promoDiscountPercent?: number;
    currency: string;
    stock: number;
    stockText?: string;
    image: string;
    images?: string[];
    size?: string;
    color?: string;
    sellingChannel: SellingChannelType;
    isBestSeller?: boolean;
    isNew?: boolean;
    variants?: any[];
    bundlesEnabled?: boolean;
    bundles?: any[];
}

export interface CartLine {
    product: CashierProduct;
    quantity: number;
    selectedSize?: string;
}

export interface CashierTeamAccount {
    id: string;
    employeeId: string;
    authUid?: string;
    uid?: string;
    storeId: string;
    storeUid: string;
    name: string;
    email: string;
    initials: string;
    role: string;
    permissions: string[];
    pin?: string;
    posNodeScope: "all" | "dedicated";
    posNodeId: string;
    shiftStart?: string;
    shiftEnd?: string;
    status: string;
}

export interface CashierAccessResult {
    granted: boolean;
    storeUid: string;
    storeName: string;
    member?: CashierTeamAccount;
    isOwner?: boolean;
    authUid?: string;
    error?: string;
}

export type CashierViewTab = "catalog" | "import_storefront" | "held_orders" | "online_orders";
export type RightPanelStep = 1 | 2 | 3;
export type RightSubView = "checkout" | "customer" | "receipt" | "close_shift" | "online_orders";

export function resolveCashierStoreUid(paramStoreId?: string | null): string {
    const cleanParam = normalizeStoreUid(paramStoreId);
    if (!isPlaceholderStoreUid(cleanParam)) {
        return cleanParam;
    }

    if (typeof window !== "undefined") {
        const cashierStore = normalizeStoreUid(localStorage.getItem("matager_cashier_store_id"));
        if (!isPlaceholderStoreUid(cashierStore)) {
            return cashierStore;
        }
    }

    const resolved = resolveRealStoreOwnerUid(undefined, DEFAULT_CASHIER_STORE_UID);
    return isPlaceholderStoreUid(resolved) ? DEFAULT_CASHIER_STORE_UID : resolved;
}

export function getCashierStoreProfile(storeUid: string, liveStoreName?: string): StoreProfile {
    const cleanUid = normalizeStoreUid(storeUid) || DEFAULT_CASHIER_STORE_UID;
    const profile = getStoreProfile(cleanUid);
    if (!profile.name || profile.id === "peacock_store" || liveStoreName) {
        return {
            ...profile,
            id: cleanUid,
            name: liveStoreName || (profile.id === "peacock_store" ? "Matager Store" : profile.name) || "Matager Store",
        };
    }
    return profile;
}

async function fetchStoreSubnode(cleanUid: string, subPath: string): Promise<any> {
    try {
        const snap = await rtdbGet(rtdbRef(rtdb, `stores/${cleanUid}/${subPath}`));
        if (snap.exists()) {
            return snap.val();
        }
    } catch {
        // Fallback to REST JSON endpoint
    }

    try {
        const endpoint = `${FIREBASE_RTDB_BASE_URL}/stores/${encodeURIComponent(cleanUid)}/${subPath}.json`;
        const res = await fetch(endpoint, { cache: "no-store" });
        if (!res.ok) return null;
        return await res.json();
    } catch {
        return null;
    }
}

async function fetchClientNode(uid: string): Promise<any> {
    if (!uid) return null;
    try {
        const snap = await rtdbGet(rtdbRef(rtdb, `client/${uid}`));
        if (snap.exists()) {
            return snap.val();
        }
    } catch {
        // Fallback to REST JSON endpoint
    }

    try {
        const endpoint = `${FIREBASE_RTDB_BASE_URL}/client/${encodeURIComponent(uid)}.json`;
        const res = await fetch(endpoint, { cache: "no-store" });
        if (!res.ok) return null;
        return await res.json();
    } catch {
        return null;
    }
}

function normalizeProductRecord(key: string, raw: any): CashierProduct | null {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
    if (
        key === "_initialized" ||
        key === "category" ||
        key === "categories" ||
        key === "total" ||
        key === "max-products" ||
        raw.isDraft === true
    ) {
        return null;
    }

    const images: string[] = Array.isArray(raw.images)
        ? raw.images.filter((u: any) => typeof u === "string" && u.trim().length > 0)
        : [];

    const firstVariant = Array.isArray(raw.variants) && raw.variants[0] ? raw.variants[0] : null;
    const primaryImage =
        (typeof raw.image === "string" && raw.image.trim()) ||
        images[0] ||
        (firstVariant && (firstVariant.mainImage || firstVariant.imageUrl)) ||
        DEFAULT_PRODUCT_PLACEHOLDER_IMAGE;

    const basePrice = Number(raw.price) || 0;
    const promoPercent = Number(raw.promoDiscountPercent) || 0;
    const discountedPrice =
        promoPercent > 0 ? Math.round(basePrice * (1 - promoPercent / 100)) : basePrice;

    const stockQty =
        typeof raw.stockQty === "number"
            ? raw.stockQty
            : Array.isArray(raw.variants) && raw.variants.length > 0
                ? raw.variants.reduce((acc: number, v: any) => acc + (Number(v?.stockQty) || 0), 0)
                : Number(raw.stock) || 0;

    const rawChannel = String(raw.sellingChannel || "both").toLowerCase().trim();
    const sellingChannel: SellingChannelType =
        rawChannel === "pos" || rawChannel === "storefront" || rawChannel === "both"
            ? rawChannel
            : "both";

    const sizeAttr =
        typeof firstVariant?.attribute === "string"
            ? firstVariant.attribute.split("-")[0].trim()
            : raw.size || "M";

    return {
        id: String(raw.id || key),
        name: String(raw.name || raw.title || "Untitled Product"),
        sku: String(raw.sku || `SKU-${String(key).slice(-6)}`),
        category: String(raw.category || raw.subCategory || raw.baseCategory || "General"),
        baseCategory: raw.baseCategory,
        subCategory: raw.subCategory,
        brand: raw.brand,
        price: discountedPrice,
        originalPrice: promoPercent > 0 ? basePrice : raw.originalPrice ? Number(raw.originalPrice) : undefined,
        discountPercent: promoPercent > 0 ? promoPercent : raw.discountPercent,
        promoCode: raw.promoCode,
        promoDiscountPercent: promoPercent,
        currency: String(raw.currency || "EGP"),
        stock: stockQty,
        stockText: raw.stockText || `${stockQty} in Stock`,
        image: primaryImage,
        images,
        size: sizeAttr,
        color: firstVariant?.color || raw.color,
        sellingChannel,
        isBestSeller: Boolean(raw.isBestSeller || raw.bundlesEnabled),
        isNew: Boolean(raw.isNew),
        variants: raw.variants,
        bundlesEnabled: Boolean(raw.bundlesEnabled),
        bundles: raw.bundles,
    };
}

function normalizeTeamMember(key: string, val: any, cleanUid: string): CashierTeamAccount {
    const name = String(val?.name || "Staff Member").trim();
    const initials =
        val?.initials ||
        name
            .split(" ")
            .filter(Boolean)
            .map((w: string) => w[0])
            .join("")
            .slice(0, 2)
            .toUpperCase() ||
        "SM";

    return {
        id: String(val?.id || key),
        employeeId: String(val?.employeeId || val?.employee_id || val?.id || key),
        authUid: val?.authUid || val?.uid || undefined,
        uid: val?.uid || val?.authUid || undefined,
        storeId: String(val?.storeId || val?.store_id || `store_${cleanUid}`),
        storeUid: normalizeStoreUid(val?.storeUid || val?.store_uid || cleanUid) || cleanUid,
        name,
        email: String(val?.email || "").trim(),
        initials,
        role: String(val?.role || "Manager"),
        permissions: Array.isArray(val?.permissions) ? val.permissions.map(String) : [],
        pin: val?.pin !== undefined && val?.pin !== null ? String(val.pin).trim() : "",
        posNodeScope: val?.posNodeScope === "dedicated" ? "dedicated" : "all",
        posNodeId: String(val?.posNodeId || "ALL"),
        shiftStart: val?.shiftStart ? String(val.shiftStart) : "09:00",
        shiftEnd: val?.shiftEnd ? String(val.shiftEnd) : "17:00",
        status: String(val?.status || "Active"),
    };
}

function parseBranchesPosNodes(branchesRaw: any): PosNodeInfo[] {
    if (!branchesRaw || typeof branchesRaw !== "object") return [];
    const list: PosNodeInfo[] = [];

    for (const [bKey, branch] of Object.entries(branchesRaw)) {
        if (bKey === "_initialized" || !branch || typeof branch !== "object") continue;
        const posSystems = (branch as any).pos_systems;
        if (!posSystems || typeof posSystems !== "object") continue;
        const branchName = String((branch as any).name || "Flagship Branch");

        for (const [pKey, node] of Object.entries(posSystems)) {
            if (pKey === "_initialized" || !node || typeof node !== "object") continue;
            const n = node as any;
            list.push({
                id: String(n.id || pKey),
                name: String(n.name || "POS Register"),
                branch: String(n.branch || branchName),
                staffName: String(n.staffName || "Cashier"),
                pin: String(n.pin || "1234"),
                status: (n.status as PosNodeInfo["status"]) || "Active",
                todaySales: Number(n.todaySales) || 0,
                todayOrders: Number(n.todayOrders) || 0,
                lastActive: String(n.lastActive || "Active"),
            });
        }
    }
    return list;
}

export async function fetchCashierStoreTeam(storeUid: string): Promise<{
    storeExists: boolean;
    storeUid: string;
    storeName: string;
    ownerUid: string;
    ownerEmail: string;
    members: CashierTeamAccount[];
    posNodes: PosNodeInfo[];
}> {
    const cleanUid = resolveCashierStoreUid(storeUid);
    const [storeConfig, teamRaw, branchesRaw, productsRaw] = await Promise.all([
        fetchStoreSubnode(cleanUid, "storeconfig"),
        fetchStoreSubnode(cleanUid, "team"),
        fetchStoreSubnode(cleanUid, "branches"),
        fetchStoreSubnode(cleanUid, "products"),
    ]);

    const storeExists = Boolean(storeConfig || teamRaw || branchesRaw || productsRaw);
    const storeName = String(
        storeConfig?.store_name || getStoreProfile(cleanUid).name || "Matager Store"
    );
    const ownerUid = String(storeConfig?.uid || cleanUid);
    const ownerEmail = String(storeConfig?.email || "").trim().toLowerCase();

    const members: CashierTeamAccount[] = [];
    if (teamRaw && typeof teamRaw === "object") {
        for (const [key, val] of Object.entries(teamRaw)) {
            if (key === "_initialized" || !val || typeof val !== "object") continue;
            members.push(normalizeTeamMember(key, val, cleanUid));
        }
    }

    const posNodes = parseBranchesPosNodes(branchesRaw);
    return { storeExists, storeUid: cleanUid, storeName, ownerUid, ownerEmail, members, posNodes };
}

function persistCashierSession(
    storeUid: string,
    member: CashierTeamAccount,
    isOwner: boolean,
    authUid?: string
) {
    if (typeof window === "undefined") return;
    const storeIdFull = `store_${storeUid}`;
    localStorage.setItem("matager_user_role", isOwner ? "merchant" : "cashier");
    localStorage.setItem("matager_cashier_store_id", storeUid);
    localStorage.setItem("matager_cashier_member_id", member.id);
    localStorage.setItem("matager_current_store_id", storeIdFull);
    localStorage.setItem("matager_active_store_id", storeIdFull);
    if (authUid) {
        localStorage.setItem("matager_active_user_id", authUid);
    }
    try {
        localStorage.setItem(
            "matager_cashier_session",
            JSON.stringify({
                storeUid,
                memberId: member.id,
                employeeId: member.employeeId,
                name: member.name,
                role: member.role,
                permissions: member.permissions,
                posNodeScope: member.posNodeScope,
                posNodeId: member.posNodeId,
                isOwner,
            })
        );
    } catch {
        // Ignore storage quota issues
    }
}

export function clearCashierSession(): void {
    if (typeof window === "undefined") return;
    localStorage.removeItem("matager_cashier_session");
    localStorage.removeItem("matager_cashier_member_id");
    localStorage.removeItem("matager_cashier_store_id");
}

/**
 * Verifies Cashier (or Store Owner) credentials and Store ID team permissions
 * before granting entry to the Cashier POS View.
 */
export async function verifyCashierStoreAccess(params: {
    storeUid: string;
    email?: string;
    password?: string;
    employeeIdOrEmail?: string;
    pin?: string;
    allowStoreAutoDetect?: boolean;
}): Promise<CashierAccessResult> {
    let targetStoreUid = normalizeStoreUid(params.storeUid);
    const cleanEmail = String(params.email || "").trim();
    const password = String(params.password || "");
    const cleanEmpOrEmail = String(params.employeeIdOrEmail || "").trim();
    const cleanPin = String(params.pin || "").trim();

    let activeAuthUser: FirebaseUser | null = auth.currentUser;

    // 1. Authenticate via Firebase Auth when email + password are supplied
    if (cleanEmail && password) {
        try {
            const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
            activeAuthUser = cred.user;
        } catch (err: any) {
            const code = err?.code || "";
            if (
                code === "auth/invalid-credential" ||
                code === "auth/wrong-password" ||
                code === "auth/user-not-found" ||
                code === "auth/invalid-email"
            ) {
                return {
                    granted: false,
                    storeUid: targetStoreUid,
                    storeName: "Matager Store",
                    error: "Invalid cashier email or password.",
                };
            }
            return {
                granted: false,
                storeUid: targetStoreUid,
                storeName: "Matager Store",
                error: err?.message || "Authentication failed.",
            };
        }
    }

    // 2. Check client/<uid> to link signed-in user's assigned store when auto-detecting
    let clientRecord: any = null;
    if (activeAuthUser && !activeAuthUser.isAnonymous) {
        clientRecord = await fetchClientNode(activeAuthUser.uid);
        if (params.allowStoreAutoDetect && clientRecord) {
            const clientStoreUid = normalizeStoreUid(
                clientRecord.store_uid || clientRecord.store_id
            );
            if (!isPlaceholderStoreUid(clientStoreUid)) {
                targetStoreUid = clientStoreUid;
            }
        }
    }

    if (!targetStoreUid || isPlaceholderStoreUid(targetStoreUid)) {
        return {
            granted: false,
            storeUid: "",
            storeName: "Matager Store",
            error: "Enter a valid Store ID associated with your store team.",
        };
    }

    // 3. Load target store & team roster from RTDB
    const storeInfo = await fetchCashierStoreTeam(targetStoreUid);
    if (!storeInfo.storeExists) {
        return {
            granted: false,
            storeUid: targetStoreUid,
            storeName: "Matager Store",
            error: `Store "${targetStoreUid}" was not found. Check the Store ID.`,
        };
    }

    // 4. Store Owner check
    const authEmailLower = String(activeAuthUser?.email || cleanEmail || "").toLowerCase();
    const isOwnerByUid =
        Boolean(activeAuthUser && !activeAuthUser.isAnonymous) &&
        (activeAuthUser?.uid === targetStoreUid || activeAuthUser?.uid === storeInfo.ownerUid);
    const isOwnerByEmail =
        Boolean(authEmailLower && storeInfo.ownerEmail && authEmailLower === storeInfo.ownerEmail) &&
        Boolean(activeAuthUser && !activeAuthUser.isAnonymous);

    if (isOwnerByUid || isOwnerByEmail) {
        const ownerMember: CashierTeamAccount = {
            id: "owner",
            employeeId: "OWNER",
            authUid: activeAuthUser?.uid || targetStoreUid,
            uid: activeAuthUser?.uid || targetStoreUid,
            storeId: `store_${targetStoreUid}`,
            storeUid: targetStoreUid,
            name: activeAuthUser?.displayName || storeInfo.storeName || "Store Owner",
            email: activeAuthUser?.email || storeInfo.ownerEmail || "",
            initials: "SO",
            role: "Store Owner",
            permissions: ["POS Register", "All"],
            posNodeScope: "all",
            posNodeId: "ALL",
            status: "Active",
        };
        persistCashierSession(targetStoreUid, ownerMember, true, activeAuthUser?.uid);
        return {
            granted: true,
            storeUid: targetStoreUid,
            storeName: storeInfo.storeName,
            member: ownerMember,
            isOwner: true,
            authUid: activeAuthUser?.uid,
        };
    }

    // 5. Look up team member under stores/<storeUid>/team
    const matchedMember = storeInfo.members.find((m) => {
        if (
            activeAuthUser &&
            !activeAuthUser.isAnonymous &&
            (m.authUid === activeAuthUser.uid || m.uid === activeAuthUser.uid)
        ) {
            return true;
        }
        const lookup = (cleanEmail || cleanEmpOrEmail).toLowerCase();
        if (!lookup) return false;
        return (
            m.email.toLowerCase() === lookup ||
            m.employeeId.toUpperCase() === lookup.toUpperCase() ||
            m.id.toUpperCase() === lookup.toUpperCase()
        );
    });

    if (!matchedMember) {
        if (clientRecord?.store_uid && normalizeStoreUid(clientRecord.store_uid) !== targetStoreUid) {
            return {
                granted: false,
                storeUid: targetStoreUid,
                storeName: storeInfo.storeName,
                error: `Access denied: your account is linked to store "${clientRecord.store_uid}", not "${targetStoreUid}".`,
            };
        }
        return {
            granted: false,
            storeUid: targetStoreUid,
            storeName: storeInfo.storeName,
            error: `Access denied: no cashier or team account found for store "${targetStoreUid}".`,
        };
    }

    // Verify member belongs strictly to this store
    if (matchedMember.storeUid !== targetStoreUid) {
        return {
            granted: false,
            storeUid: targetStoreUid,
            storeName: storeInfo.storeName,
            error: `Access denied: member belongs to store "${matchedMember.storeUid}".`,
        };
    }

    // Verify cashier/POS permission & active status
    if (!hasCashierViewPermission(matchedMember, targetStoreUid)) {
        return {
            granted: false,
            storeUid: targetStoreUid,
            storeName: storeInfo.storeName,
            error: `Permission denied: role "${matchedMember.role}" is not permitted to enter the Cashier View.`,
        };
    }

    // Verify shift PIN when using PIN sign-in or when member has a configured PIN and PIN is supplied
    const usingPinAuth = !password;
    if (usingPinAuth) {
        if (!cleanEmpOrEmail && !(activeAuthUser && !activeAuthUser.isAnonymous)) {
            return {
                granted: false,
                storeUid: targetStoreUid,
                storeName: storeInfo.storeName,
                error: "Enter your Employee ID or Cashier Email.",
            };
        }
        if (!/^\d{4,8}$/.test(cleanPin)) {
            return {
                granted: false,
                storeUid: targetStoreUid,
                storeName: storeInfo.storeName,
                error: "Enter your 4 to 6 digit Shift PIN.",
            };
        }
        if (matchedMember.pin && matchedMember.pin !== cleanPin) {
            return {
                granted: false,
                storeUid: targetStoreUid,
                storeName: storeInfo.storeName,
                error: "Incorrect Shift PIN for this cashier account.",
            };
        }
    } else if (cleanPin && matchedMember.pin && matchedMember.pin !== cleanPin) {
        return {
            granted: false,
            storeUid: targetStoreUid,
            storeName: storeInfo.storeName,
            error: "Incorrect Shift PIN for this cashier account.",
        };
    }

    persistCashierSession(
        targetStoreUid,
        matchedMember,
        false,
        matchedMember.authUid || activeAuthUser?.uid
    );

    return {
        granted: true,
        storeUid: targetStoreUid,
        storeName: storeInfo.storeName,
        member: matchedMember,
        isOwner: false,
        authUid: matchedMember.authUid || activeAuthUser?.uid,
    };
}

/**
 * Registers a Cashier account directly inside the target Store ID's team (`stores/<storeUid>/team`)
 * and `client/<cashierUid>` with `POS Register` permission to enter the Cashier View.
 */
export async function registerCashierAccountForStore(params: {
    storeIdInput: string;
    name: string;
    email: string;
    password: string;
    pin: string;
    posNodeScope: "all" | "dedicated";
    posNodeId?: string;
    shiftStart?: string;
    shiftEnd?: string;
}): Promise<CashierAccessResult> {
    const cleanStoreUid = normalizeStoreUid(params.storeIdInput);
    const cleanName = params.name.trim();
    const cleanEmail = params.email.trim();
    const cleanPin = params.pin.trim();

    if (!cleanStoreUid || isPlaceholderStoreUid(cleanStoreUid)) {
        return { granted: false, storeUid: "", storeName: "Matager Store", error: "Please enter a valid Store ID." };
    }
    if (!cleanName || !cleanEmail || params.password.length < 6) {
        return {
            granted: false,
            storeUid: cleanStoreUid,
            storeName: "Matager Store",
            error: "Enter full name, valid email, and password (min 6 characters).",
        };
    }
    if (!/^\d{4,8}$/.test(cleanPin)) {
        return {
            granted: false,
            storeUid: cleanStoreUid,
            storeName: "Matager Store",
            error: "Enter a 4 to 6 digit numeric PIN code.",
        };
    }

    const storeInfo = await fetchCashierStoreTeam(cleanStoreUid);
    if (!storeInfo.storeExists) {
        return {
            granted: false,
            storeUid: cleanStoreUid,
            storeName: "Matager Store",
            error: `Store "${cleanStoreUid}" does not exist in RTDB.`,
        };
    }

    // Create / sign in the Cashier's Firebase Auth account on primary auth so they hold a live session (`auth != null`)
    let cashierUid = "";
    try {
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, params.password);
        cashierUid = cred.user.uid;
        await updateProfile(cred.user, { displayName: cleanName }).catch(() => null);
    } catch (err: any) {
        if (err?.code === "auth/email-already-in-use") {
            try {
                const existing = await signInWithEmailAndPassword(auth, cleanEmail, params.password);
                cashierUid = existing.user.uid;
            } catch {
                return {
                    granted: false,
                    storeUid: cleanStoreUid,
                    storeName: storeInfo.storeName,
                    error: "This email is already registered with a different password.",
                };
            }
        } else {
            return {
                granted: false,
                storeUid: cleanStoreUid,
                storeName: storeInfo.storeName,
                error: err?.message || "Failed to create Firebase Auth cashier account.",
            };
        }
    }

    const employeeId = `EMP-${String(Date.now()).slice(-4)}`;
    const resolvedPosNodeId =
        params.posNodeScope === "dedicated"
            ? String(params.posNodeId || storeInfo.posNodes[0]?.id || "TERM-01").trim()
            : "ALL";

    try {
        const memId = await createLiveTeamMember(cleanStoreUid, {
            authUid: cashierUid,
            uid: cashierUid,
            employeeId,
            name: cleanName,
            email: cleanEmail,
            pin: cleanPin,
            role: "Cashier",
            permissions: ["POS Register"],
            posNodeScope: params.posNodeScope,
            posNodeId: resolvedPosNodeId,
            shiftStart: params.shiftStart || "09:00",
            shiftEnd: params.shiftEnd || "17:00",
        });

        const member: CashierTeamAccount = {
            id: memId,
            employeeId,
            authUid: cashierUid,
            uid: cashierUid,
            storeId: `store_${cleanStoreUid}`,
            storeUid: cleanStoreUid,
            name: cleanName,
            email: cleanEmail,
            initials:
                cleanName
                    .split(" ")
                    .filter(Boolean)
                    .map((w) => w[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase() || "CA",
            role: "Cashier",
            permissions: ["POS Register"],
            pin: cleanPin,
            posNodeScope: params.posNodeScope,
            posNodeId: resolvedPosNodeId,
            shiftStart: params.shiftStart || "09:00",
            shiftEnd: params.shiftEnd || "17:00",
            status: "Active",
        };

        persistCashierSession(cleanStoreUid, member, false, cashierUid);
        return {
            granted: true,
            storeUid: cleanStoreUid,
            storeName: storeInfo.storeName,
            member,
            isOwner: false,
            authUid: cashierUid,
        };
    } catch (err: any) {
        return {
            granted: false,
            storeUid: cleanStoreUid,
            storeName: storeInfo.storeName,
            error: err?.message || "Failed to save cashier account to store team.",
        };
    }
}

export async function signOutCashierSession(): Promise<void> {
    clearCashierSession();
    await signOut(auth).catch(() => null);
}

/**
 * Fetches live store products from Firebase RTDB:
 * `https://matager-egv01-default-rtdb.europe-west1.firebasedatabase.app/stores/<uid>/products.json`
 */
export async function fetchCashierStoreProducts(storeUid: string): Promise<{
    posProducts: CashierProduct[];
    storefrontOnlyProducts: CashierProduct[];
    allProducts: CashierProduct[];
}> {
    const cleanUid = resolveCashierStoreUid(storeUid);
    const rawData = await fetchStoreSubnode(cleanUid, "products");

    const allProducts: CashierProduct[] = [];
    if (rawData && typeof rawData === "object") {
        for (const [key, value] of Object.entries(rawData)) {
            const parsed = normalizeProductRecord(key, value);
            if (parsed) {
                allProducts.push(parsed);
            }
        }
    }

    const posProducts = allProducts.filter((p) => {
        const ch = String(p.sellingChannel || "both").toLowerCase();
        return ch === "both" || ch === "pos";
    });

    const storefrontOnlyProducts = allProducts.filter((p) => {
        const ch = String(p.sellingChannel || "").toLowerCase();
        return ch === "storefront";
    });

    return { posProducts, storefrontOnlyProducts, allProducts };
}

/**
 * Imports a storefront-only product into POS by updating `sellingChannel` to `"both"` in RTDB.
 */
export async function importStorefrontProductToPos(
    storeUid: string,
    productId: string
): Promise<void> {
    const cleanUid = resolveCashierStoreUid(storeUid);
    await rtdbUpdate(rtdbRef(rtdb), {
        [`stores/${cleanUid}/products/${productId}/sellingChannel`]: "both",
        [`stores/${cleanUid}/products/${productId}/updated_at`]: new Date().toISOString(),
    });
}

export async function loadCashierNodes(storeUid?: string): Promise<PosNodeInfo[]> {
    const cleanUid = resolveCashierStoreUid(storeUid);
    const branchesRaw = await fetchStoreSubnode(cleanUid, "branches");
    const liveNodes = parseBranchesPosNodes(branchesRaw);
    if (liveNodes.length > 0) {
        return liveNodes;
    }
    return getStorePosNodes(cleanUid);
}

export async function submitCashierOrder(payload: {
    storeUid: string;
    terminalId: string;
    terminalName: string;
    cashierName: string;
    cashierId?: string;
    customerName: string;
    customerPhone: string;
    cart: CartLine[];
    subtotal: number;
    discountAmount: number;
    vatAmount: number;
    totalDue: number;
    paymentMethod: "Cash" | "Card" | "Wallet" | "Mada";
    tenderedAmount: number;
    changeDue: number;
}) {
    const cleanUid = resolveCashierStoreUid(payload.storeUid);
    const transaction = await createPosTransaction({
        storeId: cleanUid,
        terminalId: payload.terminalId,
        terminalName: payload.terminalName,
        cashierName: payload.cashierName,
        customerName: payload.customerName || "Walk-in Guest",
        customerPhone: payload.customerPhone || "N/A",
        items: payload.cart.map((line) => ({
            productId: line.product.id,
            title: line.product.name,
            sku: line.product.sku,
            price: line.product.price,
            quantity: line.quantity,
            size: line.selectedSize,
            color: line.product.color,
        })),
        subtotal: payload.subtotal,
        discountAmount: payload.discountAmount,
        taxAmount: payload.vatAmount,
        totalAmount: payload.totalDue,
        paymentMethod: payload.paymentMethod,
        amountTendered: payload.tenderedAmount || payload.totalDue,
        changeDue: payload.changeDue,
    });

    // Also sync the POS order directly under `stores/<uid>/orders/<orderId>` so Store Owner Dashboard sees it live
    try {
        const orderKey = transaction.id.replace(/#/g, "");
        const storeOrderRecord = {
            id: transaction.id,
            customer: payload.customerName || "Walk-in Guest",
            customer_name: payload.customerName || "Walk-in Guest",
            phone: payload.customerPhone || "N/A",
            address: `In-Store POS · ${payload.terminalName || payload.terminalId}`,
            status: "Completed",
            channel: "POS",
            payment_method: payload.paymentMethod,
            terminal_id: payload.terminalId,
            cashier_name: payload.cashierName,
            cashier_id: payload.cashierId || "cashier",
            total: `EGP ${Number(payload.totalDue || 0).toLocaleString()}`,
            amount: Number(payload.totalDue) || 0,
            items: payload.cart.map((line) => ({
                name: line.product.name,
                qty: line.quantity,
                price: line.product.price,
            })),
            created_at: transaction.created_at,
        };

        const stockUpdates: Record<string, any> = {
            [`stores/${cleanUid}/orders/${orderKey}`]: storeOrderRecord,
        };

        for (const line of payload.cart) {
            const nextQty = Math.max(0, Number(line.product.stock || 0) - Number(line.quantity || 0));
            stockUpdates[`stores/${cleanUid}/products/${line.product.id}/stockQty`] = nextQty;
            stockUpdates[`stores/${cleanUid}/products/${line.product.id}/stockText`] = `${nextQty} in Stock`;
        }

        await rtdbUpdate(rtdbRef(rtdb), stockUpdates);
    } catch (rtdbSyncErr) {
        console.warn("Store RTDB POS order/stock sync warning:", rtdbSyncErr);
    }

    return transaction;
}
