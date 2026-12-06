/**
 * Store Owner Live Data Service for Matager Platform
 *
 * Implements real-time synchronization with Firebase Realtime Database:
 * - Listens to `stores/${uid}`.
 * - Granular real-time listeners for orders, products, branches, POS terminals, discounts, team.
 * - Handles CRUD mutations directly in RTDB with automatic synchronization.
 * - Enforces zero-default normalization (all metrics default to 0, empty orders state to "No orders yet").
 */

import { initializeApp, getApps } from "firebase/app";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile,
  signOut,
} from "firebase/auth";
import {
  ref as rtdbRef,
  set as rtdbSet,
  update as rtdbUpdate,
  remove as rtdbRemove,
  push as rtdbPush,
  get as rtdbGet,
} from "firebase/database";
import { rtdb, auth, firebaseConfig } from "./firebase";

export interface LiveProduct {
  id: string;
  name: string;
  sku: string;
  category: string;
  stockText: string;
  stockQty: number;
  statusVariant: "success" | "pending" | "danger";
  price: number | string;
  currency: string;
  image?: string;
  created_at?: string;
  brand?: string;
  images?: string[];
  variants?: any[];
  baseCategory?: string;
  subCategory?: string;
  notes?: string;
  freeDelivery?: boolean;
  attachedManual?: string;
  bundlesEnabled?: boolean;
  bundles?: any[];
  promoCode?: string;
  promoDiscountPercent?: number;
  hidePrice?: boolean;
  askForPrice?: boolean;
  sellingChannel?: string;
  status?: string;
  [key: string]: any;
}

export interface LiveOrderItem {
  name: string;
  qty: number;
  price: string | number;
}

export interface LiveOrder {
  id: string;
  customer: string;
  email: string;
  phone: string;
  address: string;
  status: "Pending" | "Accepted" | "Shipped" | "Delivered" | "Cancelled" | "Completed";
  variant: "pending" | "info" | "success" | "danger";
  total: string;
  amount: number;
  items: LiveOrderItem[];
  created_at: string;
}

export interface LiveDiscount {
  id: string;
  code: string;
  discount: string;
  type: "percentage" | "fixed";
  value: number;
  usage: string;
  usageCount: number;
  maxUsage: number;
  expires: string;
  status: string;
  variant: "success" | "danger" | "pending";
}

export interface LivePosNode {
  id: string;
  name: string;
  branch: string;
  staffName: string;
  pin: string;
  status: "Active" | "Offline" | "Break";
  todaySales: number;
  todayOrders: number;
  device_serial?: string;
  terminal_number?: number;
  lastActive?: string;
}

export interface LiveTeamMember {
  id: string;
  name: string;
  email: string;
  initials: string;
  role: string;
  permissions: string[];
  employeeId?: string;
  authUid?: string;
  uid?: string;
  storeId?: string;
  storeUid?: string;
  pin?: string;
  posNodeScope?: "all" | "dedicated";
  posNodeId?: string;
  shiftStart?: string;
  shiftEnd?: string;
  status?: "Active" | "Suspended" | string;
  created_at?: string;
  password?: string;
}

export interface StoreOwnerState {
  uid: string;
  storeId: string;
  loading: boolean;
  error: string | null;
  storeConfig: {
    store_name: string;
    legal_name?: string;
    subdomain?: string;
    currency: string;
    phone?: string;
    email?: string;
    category?: string;
    plan?: string;
    status: string;
  };
  subscription: {
    plan_id: string;
    status: string;
    price: number;
    currency: string;
    end_date: string;
    volume_tier?: string;
  };
  orders: LiveOrder[];
  products: LiveProduct[];
  discounts: LiveDiscount[];
  posNodes: LivePosNode[];
  teamMembers: LiveTeamMember[];
  // Normalized metrics (defaulting strictly to 0)
  totalRevenue: number;
  totalOrders: number;
  totalProducts: number;
  totalCustomers: number;
  averageCartValue: number;
  totalPosRevenue: number;
  totalPosOrders: number;
}


const PLACEHOLDER_STORE_UIDS = new Set([
  "",
  "peacock_store",
  "default",
  "store_peacock_default",
]);

export function isPlaceholderStoreUid(uid?: string | null): boolean {
  const clean = String(uid || "").replace(/^store_/, "").trim();
  return PLACEHOLDER_STORE_UIDS.has(clean);
}

/**
 * Resolves the real active Store Owner UID for RTDB paths (`stores/<uid>/products`).
 * Priority:
 *   1. Explicit URL query params (?storeId= / ?store= / ?uid= / ?userId=)
 *   2. Signed-in non-anonymous Firebase Auth user UID (`auth.currentUser.uid`)
 *   3. Non-placeholder prop UID (e.g., from parent component / hook)
 *   4. Persisted localStorage UID (`matager_active_user_id` -> `matager_current_store_id` -> `matager_active_store_id`)
 *   5. Provided fallback UID
 */
export function resolveRealStoreOwnerUid(
  propUid?: string | null,
  fallbackUid = ""
): string {
  if (typeof window !== "undefined") {
    try {
      const params = new URLSearchParams(window.location.search);
      const urlRaw =
        params.get("storeId") ||
        params.get("store") ||
        params.get("uid") ||
        params.get("userId");
      if (urlRaw) {
        const cleanUrl = urlRaw.replace(/^store_/, "").trim();
        if (!isPlaceholderStoreUid(cleanUrl)) {
          return cleanUrl;
        }
      }
    } catch (_) { }
  }

  const firebaseUser = auth.currentUser;
  if (firebaseUser && !firebaseUser.isAnonymous && firebaseUser.uid) {
    return firebaseUser.uid;
  }

  const cleanProp = String(propUid || "").replace(/^store_/, "").trim();
  if (!isPlaceholderStoreUid(cleanProp)) {
    return cleanProp;
  }

  if (typeof window !== "undefined") {
    const candidates = [
      localStorage.getItem("matager_active_user_id"),
      localStorage.getItem("matager_current_store_id"),
      localStorage.getItem("matager_active_store_id"),
    ];
    for (const raw of candidates) {
      if (!raw) continue;
      const clean = raw.replace(/^store_/, "").trim();
      if (!isPlaceholderStoreUid(clean)) {
        return clean;
      }
    }
  }

  return String(fallbackUid || "").replace(/^store_/, "").trim();
}

/**
 * Resolves current active store owner UID.
 * Supports URL searchParams (?storeId=store_... or ?uid=...), Firebase Auth, and localStorage.
 */
export function getActiveStoreOwnerUid(): string {
  if (typeof window !== "undefined") {
    try {
      const params = new URLSearchParams(window.location.search);
      const urlStoreId = params.get("storeId") || params.get("store");
      const urlUid = params.get("uid") || params.get("userId");
      if (urlStoreId) {
        const cleanUid = urlStoreId.replace(/^store_/, "").trim();
        if (!isPlaceholderStoreUid(cleanUid)) {
          localStorage.setItem("matager_active_user_id", cleanUid);
          localStorage.setItem("matager_current_store_id", urlStoreId);
          localStorage.setItem("matager_active_store_id", urlStoreId);
          return cleanUid;
        }
      }
      if (urlUid) {
        const clean = urlUid.replace(/^store_/, "").trim();
        if (!isPlaceholderStoreUid(clean)) {
          localStorage.setItem("matager_active_user_id", clean);
          return clean;
        }
      }
    } catch (_) { }

    const firebaseUser = auth.currentUser;
    if (firebaseUser && !firebaseUser.isAnonymous && firebaseUser.uid) {
      const storeId = `store_${firebaseUser.uid}`;
      try {
        localStorage.setItem("matager_active_user_id", firebaseUser.uid);
        localStorage.setItem("matager_current_store_id", storeId);
        localStorage.setItem("matager_active_store_id", storeId);
      } catch (_) { }
      return firebaseUser.uid;
    }

    const candidates = [
      localStorage.getItem("matager_active_user_id"),
      localStorage.getItem("matager_current_store_id"),
      localStorage.getItem("matager_active_store_id"),
    ];
    for (const raw of candidates) {
      if (!raw) continue;
      const clean = raw.replace(/^store_/, "").trim();
      if (!isPlaceholderStoreUid(clean)) return clean;
    }
  }
  return "peacock_store";
}

function normalizeOwnerUid(uid: string): string {
  return String(uid || "").replace(/^store_/, "").trim();
}

function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (value && typeof value === "object") {
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(value)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return value;
}

/**
 * Creates a new Product in RTDB under `stores/${cleanUid}/products/${prodId}`
 */
export async function createLiveProduct(
  uid: string,
  product: Partial<LiveProduct>
): Promise<string> {
  const cleanUid = normalizeOwnerUid(uid);
  const prodId = product.id || `p_${Date.now()}`;
  const nowIso = new Date().toISOString();
  const qty = Number(product.stockQty) || 0;
  const firstImg = Array.isArray(product.images) ? product.images[0] : "";
  const resolvedCategory =
    product.category || product.subCategory || product.baseCategory || "General";

  const newProductRecord = stripUndefinedDeep({
    ...product,
    id: prodId,
    name: product.name || "Untitled Product",
    sku: product.sku || `SKU-${Date.now().toString().slice(-4)}`,
    category: resolvedCategory,
    price: Number(product.price) || 0,
    currency: product.currency || "EGP",
    stockQty: qty,
    stockText: product.stockText || `${qty} in Stock`,
    statusVariant: qty > 5 ? "success" : qty > 0 ? "pending" : "danger",
    image: product.image || firstImg || "",
    created_at: product.created_at || nowIso,
  });

  const updates: Record<string, any> = {
    [`stores/${cleanUid}/products/${prodId}`]: newProductRecord,
    [`stores/${cleanUid}/products/category/${prodId}`]: resolvedCategory,
  };

  await rtdbUpdate(rtdbRef(rtdb), updates);
  return prodId;
}

/**
 * Updates a Product in RTDB under `stores/${cleanUid}/products/${productId}`
 */
export async function updateLiveProduct(
  uid: string,
  productId: string,
  updates: Partial<LiveProduct>
): Promise<void> {
  const cleanUid = normalizeOwnerUid(uid);
  const cleanUpdates = stripUndefinedDeep(updates);
  const rtdbUpdates: Record<string, any> = {};

  for (const [key, val] of Object.entries(cleanUpdates)) {
    rtdbUpdates[`stores/${cleanUid}/products/${productId}/${key}`] = val;
  }

  const nextCategory =
    cleanUpdates.category || cleanUpdates.subCategory || cleanUpdates.baseCategory;
  if (nextCategory) {
    rtdbUpdates[`stores/${cleanUid}/products/category/${productId}`] = nextCategory;
  }

  await rtdbUpdate(rtdbRef(rtdb), rtdbUpdates);
}

/**
 * Deletes a Product from RTDB under `stores/${cleanUid}/products/${productId}`
 */
export async function deleteLiveProduct(uid: string, productId: string): Promise<void> {
  const cleanUid = normalizeOwnerUid(uid);
  const updates: Record<string, any> = {
    [`stores/${cleanUid}/products/${productId}`]: null,
    [`stores/${cleanUid}/products/category/${productId}`]: null,
  };
  await rtdbUpdate(rtdbRef(rtdb), updates);
}

/**
 * Creates an Order in RTDB under `stores/${uid}/orders`
 */
export async function createLiveOrder(
  uid: string,
  order: Partial<LiveOrder>
): Promise<string> {
  const orderId = order.id || `#ORD-${Math.floor(1000 + Math.random() * 9000)}`;
  const nowIso = new Date().toISOString();
  const newOrderRecord = {
    id: orderId,
    customer: order.customer || "Guest Customer",
    email: order.email || "guest@example.com",
    phone: order.phone || "+20 100 000 0000",
    address: order.address || "Cairo, Egypt",
    status: order.status || "Pending",
    variant: (order.status === "Delivered" ? "success" : order.status === "Cancelled" ? "danger" : "pending") as any,
    total: order.total || `EGP ${Number(order.amount || 0).toLocaleString()}`,
    amount: Number(order.amount) || 0,
    items: order.items || [{ name: "Order Item", qty: 1, price: order.amount || 0 }],
    created_at: nowIso,
  };

  const updates: Record<string, any> = {
    [`stores/${uid}/orders/${orderId.replace(/#/g, "")}`]: newOrderRecord,
  };

  await rtdbUpdate(rtdbRef(rtdb), updates);
  return orderId;
}

/**
 * Updates Order status in RTDB
 */
export async function updateLiveOrder(
  uid: string,
  orderId: string,
  updates: Partial<LiveOrder>
): Promise<void> {
  const cleanKey = orderId.replace(/#/g, "");
  const rtdbUpdates: Record<string, any> = {
    [`stores/${uid}/orders/${cleanKey}`]: updates,
  };
  await rtdbUpdate(rtdbRef(rtdb), rtdbUpdates);
}

/**
 * Deletes Order from RTDB
 */
export async function deleteLiveOrder(uid: string, orderId: string): Promise<void> {
  const cleanKey = orderId.replace(/#/g, "");
  const updates: Record<string, any> = {
    [`stores/${uid}/orders/${cleanKey}`]: null,
  };
  await rtdbUpdate(rtdbRef(rtdb), updates);
}

/**
 * Creates a Discount Code in RTDB under `stores/${uid}/discounts`
 */
export async function createLiveDiscount(
  uid: string,
  discount: Partial<LiveDiscount>
): Promise<string> {
  const discId = discount.id || `d_${Date.now()}`;
  const record = {
    id: discId,
    code: (discount.code || "SAVE10").toUpperCase(),
    discount: discount.discount || "10% Off",
    type: discount.type || "percentage",
    value: Number(discount.value) || 10,
    usage: discount.usage || "0/100",
    usageCount: 0,
    maxUsage: Number(discount.maxUsage) || 100,
    expires: discount.expires || "2026-12-31",
    status: discount.status || "Active",
    variant: "success",
  };

  const updates: Record<string, any> = {
    [`stores/${uid}/discounts/${discId}`]: record,
  };

  await rtdbUpdate(rtdbRef(rtdb), updates);
  return discId;
}

/**
 * Deletes Discount Code from RTDB
 */
export async function deleteLiveDiscount(uid: string, discountId: string): Promise<void> {
  const updates: Record<string, any> = {
    [`stores/${uid}/discounts/${discountId}`]: null,
  };
  await rtdbUpdate(rtdbRef(rtdb), updates);
}

/**
 * Creates POS Node in RTDB under `stores/${uid}/branches/.../pos_systems`
 */
export async function createLivePosNode(
  uid: string,
  node: Partial<LivePosNode>
): Promise<string> {
  const nodeId = node.id || `pos_term_${Date.now()}`;
  const nowIso = new Date().toISOString();
  const record = {
    id: nodeId,
    name: node.name || "Register Terminal",
    branch: node.branch || "Flagship Branch",
    staffName: node.staffName || "Staff Member",
    pin: node.pin || "1234",
    status: node.status || "Active",
    todaySales: 0,
    todayOrders: 0,
    device_serial: `POS-${Math.floor(1000 + Math.random() * 9000)}`,
    lastActive: "Just now",
    created_at: nowIso,
  };

  const updates: Record<string, any> = {
    [`stores/${uid}/branches/default/pos_systems/${nodeId}`]: record,
  };

  await rtdbUpdate(rtdbRef(rtdb), updates);
  return nodeId;
}

/**
 * Deletes POS Node from RTDB
 */
export async function deleteLivePosNode(uid: string, nodeId: string): Promise<void> {
  const updates: Record<string, any> = {
    [`stores/${uid}/branches/default/pos_systems/${nodeId}`]: null,
  };
  await rtdbUpdate(rtdbRef(rtdb), updates);
}

/**
 * Creates (or verifies) a Firebase Auth account on an isolated secondary app
 * so the store owner's primary browser session is never replaced.
 */
export async function provisionTeamAuthUser(
  email: string,
  password: string,
  displayName?: string
): Promise<string> {
  const cleanEmail = email.trim();
  if (!cleanEmail || !password) {
    throw new Error("Email and password are required to create a team login account.");
  }
  if (password.length < 6) {
    throw new Error("Password must be at least 6 characters for Firebase Authentication.");
  }

  const appName = "matager_team_provisioner";
  const secondaryApp =
    getApps().find((a) => a.name === appName) ||
    initializeApp(firebaseConfig, appName);
  const secondaryAuth = getAuth(secondaryApp);

  try {
    const cred = await createUserWithEmailAndPassword(
      secondaryAuth,
      cleanEmail,
      password
    );
    if (displayName) {
      await updateProfile(cred.user, { displayName: displayName.trim() }).catch(
        () => null
      );
    }
    const createdUid = cred.user.uid;
    await signOut(secondaryAuth).catch(() => null);
    return createdUid;
  } catch (err: any) {
    if (err?.code === "auth/email-already-in-use") {
      try {
        const existingCred = await signInWithEmailAndPassword(
          secondaryAuth,
          cleanEmail,
          password
        );
        const existingUid = existingCred.user.uid;
        await signOut(secondaryAuth).catch(() => null);
        return existingUid;
      } catch {
        throw new Error(
          "This email is already registered with a different password. Use the matching password or a different email."
        );
      }
    }
    if (err?.code === "auth/invalid-email") {
      throw new Error("Please enter a valid email address.");
    }
    if (err?.code === "auth/weak-password") {
      throw new Error("Password must be at least 6 characters.");
    }
    throw err;
  }
}

/**
 * Creates a Team Member (including Store-linked Cashier Account) in Firebase Auth + RTDB
 * under `stores/${cleanUid}/team/${memId}` and `client/${authUid}`.
 */
export async function createLiveTeamMember(
  uid: string,
  member: Partial<LiveTeamMember>
): Promise<string> {
  const cleanStoreUid = normalizeOwnerUid(uid);
  if (!cleanStoreUid) {
    throw new Error("Missing Store ID for team member.");
  }

  let authUid = member.authUid || member.uid || "";
  if (!authUid && member.email && member.password) {
    authUid = await provisionTeamAuthUser(
      member.email,
      member.password,
      member.name
    );
  }

  const nowIso = new Date().toISOString();
  const memId =
    member.id ||
    (authUid ? `mem_${authUid.slice(0, 10)}` : `m_${Date.now()}`);
  const employeeId =
    member.employeeId || `EMP-${String(Date.now()).slice(-4)}`;
  const role = member.role || "Manager";
  const isCashier = role.toLowerCase() === "cashier";
  const permissions =
    Array.isArray(member.permissions) && member.permissions.length > 0
      ? member.permissions
      : isCashier
        ? ["POS Register"]
        : ["Orders", "Products"];

  const initials = (member.name || "TM")
    .split(" ")
    .filter(Boolean)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "TM";

  const record = stripUndefinedDeep({
    id: memId,
    employeeId,
    authUid: authUid || undefined,
    uid: authUid || memId,
    storeId: `store_${cleanStoreUid}`,
    storeUid: cleanStoreUid,
    name: (member.name || "New Staff").trim(),
    email: (member.email || "staff@matager.com").trim(),
    initials,
    role,
    permissions,
    pin: member.pin ? String(member.pin).trim() : undefined,
    posNodeScope: isCashier ? member.posNodeScope || "all" : undefined,
    posNodeId: isCashier ? member.posNodeId || "ALL" : undefined,
    shiftStart: isCashier ? member.shiftStart || "09:00" : undefined,
    shiftEnd: isCashier ? member.shiftEnd || "17:00" : undefined,
    status: member.status || "Active",
    created_at: member.created_at || nowIso,
  });

  const updates: Record<string, any> = {
    [`stores/${cleanStoreUid}/team/${memId}`]: record,
  };

  if (authUid) {
    updates[`client/${authUid}`] = stripUndefinedDeep({
      uid: authUid,
      client_type: isCashier ? "cashier" : "team_member",
      role: isCashier ? "cashier" : role.toLowerCase().replace(/\s+/g, "_"),
      name: record.name,
      email: record.email,
      store_id: `store_${cleanStoreUid}`,
      store_uid: cleanStoreUid,
      team_member_id: memId,
      employee_id: employeeId,
      permissions,
      pos_node_scope: isCashier ? record.posNodeScope : undefined,
      pos_node_id: isCashier ? record.posNodeId : undefined,
      status: "Active",
      created_at: record.created_at,
    });
  }

  await rtdbUpdate(rtdbRef(rtdb), updates);
  return memId;
}

/**
 * Deletes Team Member from `stores/${cleanUid}/team/${memberId}` and revokes `client/${authUid}` access.
 */
export async function deleteLiveTeamMember(
  uid: string,
  memberId: string
): Promise<void> {
  const cleanStoreUid = normalizeOwnerUid(uid);
  const updates: Record<string, any> = {
    [`stores/${cleanStoreUid}/team/${memberId}`]: null,
  };

  try {
    const snap = await rtdbGet(
      rtdbRef(rtdb, `stores/${cleanStoreUid}/team/${memberId}`)
    );
    if (snap.exists()) {
      const val = snap.val();
      const linkedAuthUid = val?.authUid || val?.uid;
      if (linkedAuthUid && linkedAuthUid !== memberId && linkedAuthUid !== cleanStoreUid) {
        updates[`client/${linkedAuthUid}`] = null;
      }
    }
  } catch {
    // Proceed cleanly removing team node even if pre-read fails
  }

  await rtdbUpdate(rtdbRef(rtdb), updates);
}


export type AdPlatform =
  | "meta"
  | "google"
  | "tiktok"
  | "snapchat"
  | "pinterest"
  | "x"
  | "linkedin";

export interface LiveAdPixel {
  id: string;
  platform: AdPlatform;
  name: string;
  pixelId: string;
  enabled: boolean;
  serverSideEnabled: boolean;
  accessToken?: string;
  testEventCode?: string;
  events: string[];
  parameters: string[];
  advancedMatching: {
    email: boolean;
    phone: boolean;
    fullName: boolean;
    location: boolean;
  };
  created_at?: string;
  updated_at?: string;
}

export async function createLiveTrackingPixel(
  uid: string,
  pixel: Partial<LiveAdPixel>
): Promise<string> {
  const cleanUid = normalizeOwnerUid(uid);
  const pixelKey = pixel.id || `px_${pixel.platform || "meta"}_${Date.now()}`;
  const nowIso = new Date().toISOString();

  const record = stripUndefinedDeep({
    id: pixelKey,
    platform: pixel.platform || "meta",
    name: pixel.name || "Store Pixel",
    pixelId: pixel.pixelId || "",
    enabled: pixel.enabled ?? true,
    serverSideEnabled: pixel.serverSideEnabled ?? false,
    accessToken: pixel.accessToken || "",
    testEventCode: pixel.testEventCode || "",
    events: pixel.events || [
      "PageView",
      "ViewContent",
      "Search",
      "AddToCart",
      "InitiateCheckout",
      "AddPaymentInfo",
      "Purchase",
    ],
    parameters: pixel.parameters || [
      "value",
      "currency",
      "content_ids",
      "content_type",
      "num_items",
      "search_string",
    ],
    advancedMatching: pixel.advancedMatching || {
      email: true,
      phone: true,
      fullName: true,
      location: true,
    },
    created_at: pixel.created_at || nowIso,
    updated_at: nowIso,
  });

  await rtdbUpdate(rtdbRef(rtdb), {
    [`stores/${cleanUid}/tracking/${pixelKey}`]: record,
  });
  return pixelKey;
}

export async function updateLiveTrackingPixel(
  uid: string,
  pixelKey: string,
  updates: Partial<LiveAdPixel>
): Promise<void> {
  const cleanUid = normalizeOwnerUid(uid);
  const cleanUpdates = stripUndefinedDeep({
    ...updates,
    updated_at: new Date().toISOString(),
  });
  const rtdbUpdates: Record<string, any> = {};
  for (const [k, v] of Object.entries(cleanUpdates)) {
    rtdbUpdates[`stores/${cleanUid}/tracking/${pixelKey}/${k}`] = v;
  }
  await rtdbUpdate(rtdbRef(rtdb), rtdbUpdates);
}

export async function deleteLiveTrackingPixel(
  uid: string,
  pixelKey: string
): Promise<void> {
  const cleanUid = normalizeOwnerUid(uid);
  await rtdbUpdate(rtdbRef(rtdb), {
    [`stores/${cleanUid}/tracking/${pixelKey}`]: null,
  });
}