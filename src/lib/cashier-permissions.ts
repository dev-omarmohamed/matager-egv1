/**
 * Pure store-linked Cashier access permission helpers.
 * Kept runtime-agnostic for both Next.js client code and Node unit tests.
 */

export interface CashierPermissionCandidate {
    id?: string;
    employeeId?: string;
    storeUid?: string;
    role?: string;
    permissions?: string[];
    status?: string;
    posNodeScope?: "all" | "dedicated" | string;
    posNodeId?: string;
}

export function normalizeStoreUid(rawStoreId?: string | null): string {
    return String(rawStoreId || "")
        .trim()
        .replace(/^store_/, "")
        .trim();
}

export function hasCashierViewPermission(
    member?: CashierPermissionCandidate | null,
    requiredStoreUid?: string
): boolean {
    if (!member) return false;

    const statusLower = String(member.status || "Active").toLowerCase().trim();
    if (["suspended", "inactive", "removed", "terminated"].includes(statusLower)) {
        return false;
    }

    if (requiredStoreUid) {
        const cleanRequired = normalizeStoreUid(requiredStoreUid);
        const cleanMemberStore = normalizeStoreUid(member.storeUid);
        if (!cleanMemberStore || cleanMemberStore !== cleanRequired) {
            return false;
        }
    }

    const roleLower = String(member.role || "").toLowerCase().trim();
    if (["cashier", "store owner", "store_owner", "owner", "manager"].includes(roleLower)) {
        return true;
    }

    const perms = Array.isArray(member.permissions) ? member.permissions : [];
    return perms.some((p) => {
        const low = String(p || "").toLowerCase().trim();
        return low.includes("pos") || low.includes("cashier") || low === "all";
    });
}
