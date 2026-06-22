"use client";

import { useMemo, useState, useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import { formatMoney } from "@/lib/money";
import { computeTotals, type CartLineInput } from "@/lib/cart";
import { checkout } from "./actions";

export type PosProduct = {
  id: string;
  sku: string;
  barcode: string | null;
  name: string;
  priceMinor: number;
  stockQty: number;
};

type Customer = { id: string; name: string };

export type InitialCart = {
  workOrderId?: string;
  customerId?: string;
  lines: CartLineInput[];
};

type Method = "cash" | "card_present" | "mobilepay";

const METHODS: { id: Method; label: string }[] = [
  { id: "cash", label: "Cash" },
  { id: "card_present", label: "Card" },
  { id: "mobilepay", label: "MobilePay" },
];

function kr(input: string): number {
  const v = Number(input.replace(",", "."));
  return Number.isFinite(v) ? Math.round(v * 100) : 0;
}

export function PosTerminal({
  products,
  customers,
  livePayments,
  initialCart,
}: {
  products: PosProduct[];
  customers: Customer[];
  livePayments: boolean;
  initialCart?: InitialCart;
}) {
  const router = useRouter();
  const [lines, setLines] = useState<CartLineInput[]>(initialCart?.lines ?? []);
  const [customerId, setCustomerId] = useState(initialCart?.customerId ?? "");
  const [orderDiscount, setOrderDiscount] = useState(0);
  const [method, setMethod] = useState<Method>("cash");
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const searchRef = useRef<HTMLInputElement>(null);

  const matches = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          (p.barcode ?? "").toLowerCase().includes(q),
      )
      .slice(0, 6);
  }, [search, products]);

  const totals = computeTotals(lines, orderDiscount);

  function addProduct(p: PosProduct) {
    setLines((prev) => {
      const idx = prev.findIndex((l) => l.type === "part" && l.productId === p.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + 1 };
        return next;
      }
      return [
        ...prev,
        { type: "part", productId: p.id, description: p.name, qty: 1, unitPriceMinor: p.priceMinor, lineDiscountMinor: 0 },
      ];
    });
    setSearch("");
    searchRef.current?.focus();
  }

  function addLabor() {
    setLines((prev) => [
      ...prev,
      { type: "labor", description: "Labor", qty: 1, unitPriceMinor: 0, lineDiscountMinor: 0 },
    ]);
  }

  function updateLine(i: number, patch: Partial<CartLineInput>) {
    setLines((prev) => prev.map((l, idx) => (idx === i ? { ...l, ...patch } : l)));
  }
  function removeLine(i: number) {
    setLines((prev) => prev.filter((_, idx) => idx !== i));
  }

  function onSearchKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter") {
      e.preventDefault();
      // Exact barcode/SKU match wins (scanner), else top fuzzy match.
      const q = search.trim().toLowerCase();
      const exact = products.find(
        (p) => p.barcode?.toLowerCase() === q || p.sku.toLowerCase() === q,
      );
      const pick = exact ?? matches[0];
      if (pick) addProduct(pick);
    }
  }

  function charge() {
    setError(null);
    startTransition(async () => {
      const result = await checkout({
        customerId: customerId || undefined,
        workOrderId: initialCart?.workOrderId,
        method,
        orderDiscountMinor: orderDiscount,
        lines,
      });
      if (result.ok) {
        router.push(`/sales/${result.saleId}`);
      } else {
        setError(result.error);
      }
    });
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
      {/* Catalog / search */}
      <div className="lg:col-span-3">
        <h1 className="mb-1 text-2xl font-bold tracking-tight">POS Checkout</h1>
        <p className="mb-4 text-sm text-slate-500">
          Scan or search to add parts. Press Enter to add the top match.
          {initialCart?.workOrderId && " · Picking up a work order."}
        </p>

        <input
          ref={searchRef}
          autoFocus
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={onSearchKeyDown}
          placeholder="Scan barcode or search products…"
          className="w-full rounded-xl border border-slate-300 px-4 py-3 text-base outline-none focus:border-slate-900"
        />

        {matches.length > 0 && (
          <div className="mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white">
            {matches.map((p) => (
              <button
                key={p.id}
                onClick={() => addProduct(p)}
                className="flex w-full items-center justify-between px-4 py-2.5 text-left hover:bg-slate-50"
              >
                <span>
                  <span className="font-medium">{p.name}</span>
                  <span className="ml-2 text-xs text-slate-400">{p.sku}</span>
                </span>
                <span className="flex items-center gap-3">
                  <span className={p.stockQty <= 0 ? "text-xs text-red-500" : "text-xs text-slate-400"}>
                    {p.stockQty} in stock
                  </span>
                  <span className="tabular-nums font-medium">{formatMoney(p.priceMinor)}</span>
                </span>
              </button>
            ))}
          </div>
        )}

        <button
          onClick={addLabor}
          className="mt-4 rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-100"
        >
          + Add labor line
        </button>
      </div>

      {/* Cart */}
      <div className="lg:col-span-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <h2 className="mb-3 font-semibold">Cart</h2>

          {lines.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-400">Cart is empty.</p>
          ) : (
            <div className="flex flex-col divide-y divide-slate-100">
              {lines.map((l, i) => (
                <div key={i} className="py-3">
                  <div className="flex items-start justify-between gap-2">
                    {l.type === "labor" ? (
                      <input
                        value={l.description}
                        onChange={(e) => updateLine(i, { description: e.target.value })}
                        className="w-full rounded-lg border border-slate-200 px-2 py-1 text-sm"
                      />
                    ) : (
                      <span className="text-sm font-medium">{l.description}</span>
                    )}
                    <button onClick={() => removeLine(i)} className="text-slate-300 hover:text-red-500" aria-label="Remove">
                      ✕
                    </button>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <label className="flex items-center gap-1">
                      Qty
                      <input
                        type="number"
                        min={1}
                        value={l.qty}
                        onChange={(e) => updateLine(i, { qty: Math.max(1, Number(e.target.value) || 1) })}
                        className="w-14 rounded-lg border border-slate-200 px-2 py-1 text-right"
                      />
                    </label>
                    {l.type === "labor" ? (
                      <label className="flex items-center gap-1">
                        Price
                        <input
                          type="number"
                          step="0.01"
                          value={(l.unitPriceMinor / 100).toString()}
                          onChange={(e) => updateLine(i, { unitPriceMinor: kr(e.target.value) })}
                          className="w-20 rounded-lg border border-slate-200 px-2 py-1 text-right"
                        />
                      </label>
                    ) : (
                      <span>@ {formatMoney(l.unitPriceMinor)}</span>
                    )}
                    <label className="flex items-center gap-1">
                      Disc.
                      <input
                        type="number"
                        step="0.01"
                        value={(l.lineDiscountMinor / 100).toString()}
                        onChange={(e) => updateLine(i, { lineDiscountMinor: kr(e.target.value) })}
                        className="w-20 rounded-lg border border-slate-200 px-2 py-1 text-right"
                      />
                    </label>
                    <span className="ml-auto tabular-nums font-medium text-slate-700">
                      {formatMoney(Math.max(0, l.unitPriceMinor * l.qty - l.lineDiscountMinor))}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Customer + order discount */}
          <div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-4">
            <label className="flex flex-col gap-1 text-sm">
              <span className="text-slate-600">Customer (optional)</span>
              <select
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
                className="rounded-lg border border-slate-300 px-2 py-2"
              >
                <option value="">Walk-in</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </label>
            <label className="flex items-center justify-between gap-2 text-sm">
              <span className="text-slate-600">Order discount (DKK)</span>
              <input
                type="number"
                step="0.01"
                value={(orderDiscount / 100).toString()}
                onChange={(e) => setOrderDiscount(kr(e.target.value))}
                className="w-24 rounded-lg border border-slate-300 px-2 py-1.5 text-right"
              />
            </label>
          </div>

          {/* Totals */}
          <div className="mt-4 space-y-1 border-t border-slate-100 pt-4 text-sm">
            <div className="flex justify-between text-slate-500">
              <span>Subtotal (ex. VAT)</span>
              <span className="tabular-nums">{formatMoney(totals.subtotalMinor)}</span>
            </div>
            <div className="flex justify-between text-slate-500">
              <span>VAT (MOMS 25%)</span>
              <span className="tabular-nums">{formatMoney(totals.vatMinor)}</span>
            </div>
            <div className="flex justify-between text-lg font-bold">
              <span>Total</span>
              <span className="tabular-nums">{formatMoney(totals.totalMinor)}</span>
            </div>
          </div>

          {/* Payment method */}
          <div className="mt-4 grid grid-cols-3 gap-2">
            {METHODS.map((m) => (
              <button
                key={m.id}
                onClick={() => setMethod(m.id)}
                className={`rounded-xl border px-3 py-2 text-sm font-medium ${
                  method === m.id ? "border-slate-900 bg-slate-900 text-white" : "border-slate-300 hover:bg-slate-100"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {!livePayments && method !== "cash" && (
            <p className="mt-2 rounded-lg bg-blue-50 px-3 py-2 text-xs text-blue-700">
              Demo mode: card &amp; MobilePay are simulated (no Stripe keys set). Add real test keys to charge through Stripe.
            </p>
          )}

          {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

          <button
            onClick={charge}
            disabled={pending || lines.length === 0}
            className="mt-4 w-full rounded-xl bg-green-600 px-4 py-3.5 text-lg font-bold text-white hover:bg-green-700 disabled:opacity-50"
          >
            {pending ? "Processing…" : `Charge ${formatMoney(totals.totalMinor)}`}
          </button>
        </div>
      </div>
    </div>
  );
}
