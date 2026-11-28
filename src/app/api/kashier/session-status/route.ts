import { NextResponse } from "next/server";
import { activateSubscription } from "@/lib/kashier-service";
import { buildStoreOwnerRTDBPayload } from "@/lib/rtdb-payload-builder";

const KASHIER_API_BASE =
  process.env.KASHIER_API_BASE_URL || "https://test-api.kashier.io";
const KASHIER_API_KEY =
  process.env.KASHIER_API_KEY || "7b4477ca-cb1b-4680-8620-c1b42dc0bd05";
const KASHIER_SECRET_KEY =
  process.env.KASHIER_SECRET_KEY || "ksk_test_VVcd9ndPVnA2vYCL8TZ473vkAeOP4lXrDWSIEUnWORo";
const RTDB_BASE =
  process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL ||
  "https://matager-egv01-default-rtdb.europe-west1.firebasedatabase.app";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const sessionId = searchParams.get("sessionId");
  const orderId = searchParams.get("orderId");
  const storeId = searchParams.get("storeId");

  return handleStatusCheck({ sessionId, orderId, storeId });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    return handleStatusCheck(body);
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || "Invalid JSON body" },
      { status: 400 }
    );
  }
}

async function handleStatusCheck({
  sessionId,
  orderId,
  storeId,
  pendingOnboarding,
}: {
  sessionId?: string | null;
  orderId?: string | null;
  storeId?: string | null;
  pendingOnboarding?: any;
}) {
  const uid = storeId ? storeId.replace(/^store_/, "") : pendingOnboarding?.uid;

  // 1. First check if store payment is already recorded in RTDB
  if (uid && orderId) {
    try {
      const rtdbPaymentRes = await fetch(
        `${RTDB_BASE}/stores/${encodeURIComponent(uid)}/payments/${encodeURIComponent(orderId)}.json`
      );
      if (rtdbPaymentRes.ok) {
        const paymentRecord = await rtdbPaymentRes.json();
        if (
          paymentRecord &&
          (paymentRecord.paymentStatus === "SUCCESS" ||
            paymentRecord.status === "completed" ||
            paymentRecord.status === "paid")
        ) {
          return NextResponse.json({
            success: true,
            isPaid: true,
            status: "SUCCESS",
            source: "rtdb",
            orderId,
            storeId: storeId || `store_${uid}`,
            transactionId: paymentRecord.transactionId || "",
          });
        }
      }
    } catch (e) {
      console.warn("RTDB payment check warning:", e);
    }
  }

  // 2. If not yet confirmed in RTDB, query Kashier v3 payment session
  if (!sessionId) {
    return NextResponse.json({
      success: true,
      isPaid: false,
      status: "PENDING_SESSION_ID",
      orderId,
      storeId,
    });
  }

  try {
    const kashierRes = await fetch(
      `${KASHIER_API_BASE}/v3/payment/sessions/${encodeURIComponent(sessionId)}`,
      {
        headers: {
          Authorization: KASHIER_SECRET_KEY,
          "api-key": KASHIER_API_KEY,
        },
      }
    );

    if (!kashierRes.ok) {
      return NextResponse.json({
        success: true,
        isPaid: false,
        status: "SESSION_NOT_FOUND",
        httpStatus: kashierRes.status,
      });
    }

    const sessionData = await kashierRes.json();
    const data = sessionData.data || sessionData;
    const sessionStatus = (data.status || "").toUpperCase();

    const isPaid =
      sessionStatus === "CAPTURED" ||
      sessionStatus === "SUCCESS" ||
      sessionStatus === "PAID" ||
      sessionStatus === "COMPLETED";

    const isFailed =
      sessionStatus === "FAILED" ||
      sessionStatus === "CANCELLED" ||
      sessionStatus === "CANCELED" ||
      sessionStatus === "EXPIRED";

    const resolvedTxn =
      data.transactionId ||
      data.apmTraceId ||
      data._id ||
      `TXN_${Date.now()}`;

    // 3. If paid, provision to RTDB immediately if pendingOnboarding was provided
    if (isPaid && pendingOnboarding && uid) {
      try {
        const paidAt = new Date().toISOString();
        const resolvedStoreId = storeId || pendingOnboarding.storeId || `store_${uid}`;

        const {
          storeNode,
          singleSubscriptionRecord,
          subRecordId,
          clientNode,
          shopperNode,
          multiPathPayload,
        } = buildStoreOwnerRTDBPayload({
          uid,
          store_id: resolvedStoreId,
          store_name: pendingOnboarding.storeName || pendingOnboarding.store_name,
          legal_name: pendingOnboarding.legalName || pendingOnboarding.legal_name,
          email: pendingOnboarding.email,
          phone: pendingOnboarding.phone,
          category: pendingOnboarding.category,
          country: pendingOnboarding.country,
          city: pendingOnboarding.city,
          address: pendingOnboarding.address,
          sales_channel: pendingOnboarding.salesChannel || pendingOnboarding.sales_channel,
          expected_volume: pendingOnboarding.expectedVolume || pendingOnboarding.expected_volume,
          tier_price: pendingOnboarding.tierPrice || pendingOnboarding.tier_price,
          currency: pendingOnboarding.currency || "EGP",
          pos_count: pendingOnboarding.posCount || pendingOnboarding.pos_count,
          payment_record: {
            id: orderId || `pay_${Date.now()}`,
            orderId: orderId || `pay_${Date.now()}`,
            amount: pendingOnboarding.tierPrice || 570,
            currency: pendingOnboarding.currency || "EGP",
            status: "completed",
            paymentStatus: "SUCCESS",
            transactionId: resolvedTxn,
            paidAt,
            plan: pendingOnboarding.selectedPlan || "pro",
          },
          subscription: {
            plan_id: pendingOnboarding.selectedPlan || pendingOnboarding.planId || "pro",
            volume_tier: pendingOnboarding.expectedVolume || "50-100 products",
            price: pendingOnboarding.tierPrice || 570,
            currency: pendingOnboarding.currency || "EGP",
            start_date: paidAt,
            end_date: new Date(Date.now() + 30 * 86400000).toISOString(),
            status: "Active",
          },
        });

        const authQuery = pendingOnboarding.token || pendingOnboarding.idToken ? `?auth=${encodeURIComponent(pendingOnboarding.token || pendingOnboarding.idToken)}` : "";

        // Multi-path write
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

        // Add payment directly to stores/[uid]/payments/[orderId].json
        const paymentRecord = {
          id: orderId || `pay_${Date.now()}`,
          orderId: orderId || `pay_${Date.now()}`,
          amount: pendingOnboarding.tierPrice || 570,
          currency: pendingOnboarding.currency || "EGP",
          status: "completed",
          paymentStatus: "SUCCESS",
          transactionId: resolvedTxn,
          paidAt,
          updatedAt: paidAt,
          plan: pendingOnboarding.selectedPlan || "pro",
        };

        await fetch(`${RTDB_BASE}/stores/${uid}/payments/${encodeURIComponent(orderId || paymentRecord.id)}.json${authQuery}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(paymentRecord),
        });

        // Activate subscription ledger
        await activateSubscription(resolvedStoreId, orderId || paymentRecord.id, {
          transactionId: resolvedTxn,
          paidAt,
          amount: pendingOnboarding.tierPrice,
          currency: pendingOnboarding.currency,
          planId: pendingOnboarding.selectedPlan,
          volumeTier: pendingOnboarding.expectedVolume,
        }).catch(console.warn);
      } catch (provErr) {
        console.warn("Auto-provisioning during status check failed:", provErr);
      }
    }

    return NextResponse.json({
      success: true,
      isPaid,
      isFailed,
      status: sessionStatus,
      transactionId: resolvedTxn,
      sessionData: data,
    });
  } catch (err: any) {
    console.error("Error in session-status check:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to check session status" },
      { status: 500 }
    );
  }
}
