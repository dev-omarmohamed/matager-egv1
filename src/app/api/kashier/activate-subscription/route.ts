import { NextResponse } from "next/server";
import { activateSubscription } from "@/lib/kashier-service";
import { buildStoreOwnerRTDBPayload } from "@/lib/rtdb-payload-builder";

const RTDB_BASE =
  process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL ||
  "https://matager-egv01-default-rtdb.europe-west1.firebasedatabase.app";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { storeId, orderId, transactionId, callbackParams, pendingOnboarding } = body;

    if (!storeId && !orderId) {
      return NextResponse.json(
        { success: false, error: "Either storeId or orderId is required." },
        { status: 400 }
      );
    }

    const paidAt = new Date().toISOString();
    const resolvedTxn = transactionId || callbackParams?.transactionId || `TXN_${Date.now()}`;

    // 1. Retrieve staged onboarding data from request body or from RTDB pending_registrations
    let onboardingData = pendingOnboarding;
    if (!onboardingData && orderId) {
      try {
        const stageRes = await fetch(
          `${RTDB_BASE}/pending_registrations/${encodeURIComponent(orderId)}.json`
        );
        if (stageRes.ok) {
          onboardingData = await stageRes.json();
        }
      } catch (stageErr) {
        console.warn("Could not retrieve staged onboarding data:", stageErr);
      }
    }

    // 2. If onboarding data exists, provision the store into RTDB NOW (Post-Payment)
    if (onboardingData) {
      const uid =
        onboardingData.uid ||
        (storeId ? storeId.replace(/^store_/, "") : `owner_${Date.now()}`);
      const resolvedStoreId = storeId || onboardingData.storeId || `store_${uid}`;

      const {
        storeNode,
        subscriptionNode,
        singleSubscriptionRecord,
        subRecordId,
        clientNode,
        shopperNode,
        multiPathPayload,
      } = buildStoreOwnerRTDBPayload({
        uid,
        store_id: resolvedStoreId,
        store_name: onboardingData.storeName || onboardingData.store_name,
        legal_name: onboardingData.legalName || onboardingData.legal_name,
        email: onboardingData.email,
        phone: onboardingData.phone,
        category: onboardingData.category,
        country: onboardingData.country,
        city: onboardingData.city,
        address: onboardingData.address,
        sales_channel: onboardingData.salesChannel || onboardingData.sales_channel,
        expected_volume: onboardingData.expectedVolume || onboardingData.expected_volume,
        tier_price: onboardingData.tierPrice || onboardingData.tier_price,
        currency: onboardingData.currency,
        pos_count: onboardingData.posCount || onboardingData.pos_count,
        subscription: {
          plan_id: onboardingData.selectedPlan || onboardingData.planId,
          volume_tier: onboardingData.expectedVolume,
          price: onboardingData.tierPrice,
          currency: onboardingData.currency,
          start_date: paidAt,
          end_date: new Date(Date.now() + 30 * 86400000).toISOString(),
          status: "Active",
        },
      });

      // Write store to RTDB
      const authQuery = onboardingData.token || onboardingData.idToken ? `?auth=${encodeURIComponent(onboardingData.token || onboardingData.idToken)}` : "";
      try {
        const patchRes = await fetch(`${RTDB_BASE}/.json${authQuery}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(multiPathPayload),
        });

        if (!patchRes.ok) {
          await Promise.allSettled([
            fetch(`${RTDB_BASE}/stores/${uid}.json${authQuery}`, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(storeNode),
            }),
            fetch(`${RTDB_BASE}/subscriptions/${uid}/${subRecordId}.json${authQuery}`, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(singleSubscriptionRecord),
            }),
            fetch(`${RTDB_BASE}/client/${uid}.json${authQuery}`, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(clientNode),
            }),
            fetch(`${RTDB_BASE}/shopper.json${authQuery}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(shopperNode),
            }),
          ]);
        }

        // Add subscription payment data directly to stores/[hisuid]/payments.json
        if (orderId) {
          const cleanRef = orderId
            .replace(/^pay_/, "")
            .replace(/^sub_/, "")
            .replace(/[^a-zA-Z0-9_-]/g, "_");
          const paymentKey = `pay_${cleanRef || Date.now()}`;

          const paymentRecord = {
            amount: onboardingData.tierPrice || 570,
            created_at: paidAt,
            currency: onboardingData.currency || "EGP",
            customer_email: onboardingData.email || "",
            customer_name: onboardingData.ownerName || onboardingData.storeName || "",
            id: paymentKey,
            order_id: orderId,
            plan_id: onboardingData.selectedPlan || onboardingData.planId || "pro",
            provider: "kashier",
            purpose: "subscription",
            status: "Paid",
            store_id: resolvedStoreId,
            subscription_id: subRecordId || "sub_1",
            transaction_id: resolvedTxn,
            uid: uid,
          };

          await fetch(`${RTDB_BASE}/stores/${uid}/payments/${encodeURIComponent(paymentKey)}.json${authQuery}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(paymentRecord),
          });
          await fetch(`${RTDB_BASE}/stores/${uid}/payments.json${authQuery}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ _initialized: true, total: 1 }),
          });
        }
      } catch (pushErr) {
        console.warn("RTDB store provisioning push warning:", pushErr);
      }

      // Cleanup obsolete root nodes [payments], [pending_registrations], [subscriptions_by_order], [subscription]
      try {
        await Promise.allSettled([
          fetch(`${RTDB_BASE}/pending_registrations.json`, { method: "DELETE" }),
          fetch(`${RTDB_BASE}/payments.json`, { method: "DELETE" }),
          fetch(`${RTDB_BASE}/subscriptions_by_order.json`, { method: "DELETE" }),
          fetch(`${RTDB_BASE}/subscription.json`, { method: "DELETE" }),
        ]);
      } catch (_) {}
    }

    // 3. Mark subscription and payment tracking as active
    const result = await activateSubscription(storeId, orderId, {
      transactionId: resolvedTxn,
      callbackParams: callbackParams || {},
      paidAt,
      amount: onboardingData?.tierPrice,
      currency: onboardingData?.currency,
      planId: onboardingData?.selectedPlan || onboardingData?.planId,
      volumeTier: onboardingData?.expectedVolume,
    });

    return NextResponse.json({
      success: true,
      activatedAt: result.activatedAt,
    });
  } catch (error: any) {
    console.error("Error activating subscription:", error);
    return NextResponse.json(
      { success: false, error: error?.message || "Failed to activate subscription" },
      { status: 500 }
    );
  }
}
