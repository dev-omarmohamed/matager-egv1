import { test } from "node:test";
import assert from "node:assert/strict";
import {
    hasCashierViewPermission,
    normalizeStoreUid,
} from "../cashier-permissions";

test("normalizeStoreUid strips store_ prefix and trims whitespace", () => {
    assert.equal(normalizeStoreUid("store_GiYvnFPLvVTdG77zhxX01FGMkUk1"), "GiYvnFPLvVTdG77zhxX01FGMkUk1");
    assert.equal(normalizeStoreUid("  store_abc123  "), "abc123");
    assert.equal(normalizeStoreUid("abc123"), "abc123");
    assert.equal(normalizeStoreUid(null), "");
});

test("hasCashierViewPermission grants Cashier & POS Register members belonging to target storeId", () => {
    assert.equal(
        hasCashierViewPermission(
            {
                id: "mem_1",
                storeUid: "store_owner123",
                role: "Cashier",
                permissions: ["POS Register"],
                status: "Active",
            },
            "owner123"
        ),
        true
    );

    // Grants explicit POS permission even with custom role
    assert.equal(
        hasCashierViewPermission(
            {
                storeUid: "owner123",
                role: "Floor Lead",
                permissions: ["POS Register"],
                status: "Active",
            },
            "store_owner123"
        ),
        true
    );
});

test("hasCashierViewPermission denies suspended, cross-store, or non-POS team members", () => {
    // Wrong store team
    assert.equal(
        hasCashierViewPermission(
            {
                storeUid: "otherStore999",
                role: "Cashier",
                permissions: ["POS Register"],
                status: "Active",
            },
            "owner123"
        ),
        false
    );

    // Non-cashier role without POS permission
    assert.equal(
        hasCashierViewPermission(
            {
                storeUid: "owner123",
                role: "Media Buyer",
                permissions: ["Campaigns", "Analytics"],
                status: "Active",
            },
            "owner123"
        ),
        false
    );

    // Suspended cashier
    assert.equal(
        hasCashierViewPermission(
            {
                storeUid: "owner123",
                role: "Cashier",
                permissions: ["POS Register"],
                status: "Suspended",
            },
            "owner123"
        ),
        false
    );
});
