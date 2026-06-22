"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { refundSale } from "@/app/(app)/pos/actions";

export function RefundButton({ saleId }: { saleId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  function doRefund() {
    setError(null);
    startTransition(async () => {
      const r = await refundSale(saleId);
      if (r.ok) router.refresh();
      else setError(r.error);
    });
  }

  if (!confirming) {
    return (
      <button
        onClick={() => setConfirming(true)}
        className="rounded-xl border border-red-300 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
      >
        Refund / return
      </button>
    );
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex items-center gap-2">
        <span className="text-sm text-slate-600">Refund the full amount and restock parts?</span>
        <button
          onClick={doRefund}
          disabled={pending}
          className="rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
        >
          {pending ? "Refunding…" : "Confirm refund"}
        </button>
        <button onClick={() => setConfirming(false)} className="text-sm text-slate-500 hover:underline">
          Cancel
        </button>
      </div>
      {error && <p className="text-sm text-red-700">{error}</p>}
    </div>
  );
}
