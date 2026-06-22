"use client";

import { useState, useRef, useEffect } from "react";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { formatMoney } from "@/lib/money";
import type { FormState } from "./actions";

type Product = { id: string; name: string; priceMinor: number; stockQty: number };

function Add() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-60">
      {pending ? "Adding…" : "Add line"}
    </button>
  );
}

export function LineForm({
  action,
  products,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  products: Product[];
}) {
  const [state, formAction] = useActionState<FormState, FormData>(action, {});
  const [type, setType] = useState<"part" | "labor">("part");
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state && !state.error) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="flex flex-wrap items-end gap-3">
      <input type="hidden" name="type" value={type} />
      <div className="flex overflow-hidden rounded-lg border border-slate-300">
        {(["part", "labor"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setType(t)}
            className={`px-3 py-2 text-sm font-medium capitalize ${type === t ? "bg-slate-900 text-white" : "bg-white"}`}
          >
            {t}
          </button>
        ))}
      </div>

      {type === "part" ? (
        <label className="flex flex-1 flex-col gap-1">
          <span className="text-xs font-medium text-slate-600">Part</span>
          <select name="productId" required className="min-w-56 rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-slate-900">
            <option value="">— Choose part —</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>{p.name} — {formatMoney(p.priceMinor)} ({p.stockQty} in stock)</option>
            ))}
          </select>
        </label>
      ) : (
        <>
          <label className="flex flex-1 flex-col gap-1">
            <span className="text-xs font-medium text-slate-600">Description</span>
            <input name="description" required placeholder="Drivetrain service" className="min-w-48 rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-slate-900" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-slate-600">Price (DKK)</span>
            <input name="priceDkk" type="number" step="0.01" placeholder="350" required className="w-28 rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-slate-900" />
          </label>
        </>
      )}

      <label className="flex flex-col gap-1">
        <span className="text-xs font-medium text-slate-600">Qty</span>
        <input name="qty" type="number" min={1} defaultValue={1} className="w-20 rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-slate-900" />
      </label>

      <Add />
      {state.error && <p className="w-full text-sm text-red-700">{state.error}</p>}
    </form>
  );
}
