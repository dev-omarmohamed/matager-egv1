"use client";

import React, { Suspense } from "react";
import { PosCashierWorkspace } from "@/components/cashier/PosCashierWorkspace";

export default function PosCashierPage() {
  return (
    <Suspense
      fallback={
        <div className="h-[100dvh] bg-[#030303] text-white flex items-center justify-center text-xs">
          Loading Matager POS Cashier Terminal...
        </div>
      }
    >
      <PosCashierWorkspace />
    </Suspense>
  );
}