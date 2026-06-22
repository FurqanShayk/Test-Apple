"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { formatMoney } from "@/lib/money";
import { createPurchaseOrder } from "./actions";

type Product = { id: string; name: string; costMinor: number; supplierId: string | null; reorderPoint: number; stockQty: number };
type Supplier = { id: string; name: string };

type Line = { productId: string; qty: number; unitCostMinor: number };

export function PoBuilder({
  suppliers,
  products,
}: {
  suppliers: Supplier[];
  products: Product[];
}) {
  const router = useRouter();
  const [supplierId, setSupplierId] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // Products for the chosen supplier (fall back to all if none linked).
  const supplierProducts = supplierId
    ? products.filter((p) => p.supplierId === supplierId)
    : [];

  function addProduct(productId: string) {
    if (!productId) return;
    const p = products.find((x) => x.id === productId);
    if (!p) return;
    setLines((prev) => {
      if (prev.some((l) => l.productId === productId)) return prev;
      // Suggested qty to get back above reorder point (at least 1).
      const suggested = Math.max(1, p.reorderPoint - p.stockQty + 1);
      return [...prev, { productId, qty: suggested, unitCostMinor: p.costMinor }];
    });
  }

  function update(i: number, patch: Partial<Line>) {
    setLines((prev) => prev.map((l, idx) => (idx === i ? { ...l, ...patch } : l)));
  }
  function remove(i: number) {
    setLines((prev) => prev.filter((_, idx) => idx !== i));
  }

  const total = lines.reduce((s, l) => s + l.qty * l.unitCostMinor, 0);
  const nameOf = (id: string) => products.find((p) => p.id === id)?.name ?? id;

  function save() {
    setError(null);
    startTransition(async () => {
      const r = await createPurchaseOrder({ supplierId, lines });
      if (r.ok) router.push(`/purchasing/${r.id}`);
      else setError(r.error);
    });
  }

  return (
    <div className="max-w-2xl">
      <label className="mb-4 flex flex-col gap-1">
        <span className="text-sm font-medium text-slate-700">Supplier</span>
        <select
          value={supplierId}
          onChange={(e) => { setSupplierId(e.target.value); setLines([]); }}
          className="max-w-sm rounded-xl border border-slate-300 px-3 py-2.5 outline-none focus:border-slate-900"
        >
          <option value="">— Choose supplier —</option>
          {suppliers.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
      </label>

      {supplierId && (
        <label className="mb-4 flex flex-col gap-1">
          <span className="text-sm font-medium text-slate-700">Add product</span>
          <select
            value=""
            onChange={(e) => addProduct(e.target.value)}
            className="max-w-sm rounded-xl border border-slate-300 px-3 py-2.5 outline-none focus:border-slate-900"
          >
            <option value="">— Add a product to the order —</option>
            {supplierProducts.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} {p.stockQty <= p.reorderPoint ? "· LOW" : ""}
              </option>
            ))}
          </select>
        </label>
      )}

      {lines.length > 0 && (
        <div className="mb-4 overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-slate-500">
              <tr>
                <th className="px-4 py-2 font-medium">Product</th>
                <th className="px-4 py-2 text-right font-medium">Qty</th>
                <th className="px-4 py-2 text-right font-medium">Unit cost</th>
                <th className="px-4 py-2 text-right font-medium">Total</th>
                <th></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {lines.map((l, i) => (
                <tr key={l.productId}>
                  <td className="px-4 py-2">{nameOf(l.productId)}</td>
                  <td className="px-4 py-2 text-right">
                    <input type="number" min={1} value={l.qty} onChange={(e) => update(i, { qty: Math.max(1, Number(e.target.value) || 1) })} className="w-16 rounded-lg border border-slate-200 px-2 py-1 text-right" />
                  </td>
                  <td className="px-4 py-2 text-right">
                    <input type="number" step="0.01" value={(l.unitCostMinor / 100).toString()} onChange={(e) => update(i, { unitCostMinor: Math.round((Number(e.target.value) || 0) * 100) })} className="w-24 rounded-lg border border-slate-200 px-2 py-1 text-right" />
                  </td>
                  <td className="px-4 py-2 text-right tabular-nums">{formatMoney(l.qty * l.unitCostMinor)}</td>
                  <td className="px-4 py-2 text-right">
                    <button onClick={() => remove(i)} className="text-slate-300 hover:text-red-500">✕</button>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-slate-200">
                <td colSpan={3} className="px-4 py-2 text-right font-semibold">Total cost</td>
                <td className="px-4 py-2 text-right font-bold tabular-nums">{formatMoney(total)}</td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}

      {error && <p className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      <button
        onClick={save}
        disabled={pending || !supplierId || lines.length === 0}
        className="rounded-xl bg-slate-900 px-5 py-2.5 font-semibold text-white hover:bg-slate-700 disabled:opacity-50"
      >
        {pending ? "Creating…" : "Create purchase order"}
      </button>
    </div>
  );
}
