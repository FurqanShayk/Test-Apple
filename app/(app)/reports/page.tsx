import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { formatMoney } from "@/lib/money";
import { formatDate, PAYMENT_METHOD_LABELS } from "@/lib/format";
import { PageHeader, Card, Badge } from "../_components";

function startOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>;
}) {
  await requireUser();
  const { range } = await searchParams;
  const days = range === "30" ? 30 : range === "7" ? 7 : 1;

  const to = new Date();
  const from = startOfDay(new Date(to.getTime() - (days - 1) * 24 * 60 * 60 * 1000));

  const [paidSales, lowStock, openWorkOrders, payments] = await Promise.all([
    prisma.sale.findMany({
      where: { status: { in: ["paid", "partially_refunded"] }, createdAt: { gte: from, lte: to } },
      include: { lines: { include: { product: { select: { costMinor: true } } } } },
    }),
    prisma.product.findMany({
      where: { active: true, stockQty: { lte: prisma.product.fields.reorderPoint } },
      orderBy: { stockQty: "asc" },
    }),
    prisma.workOrder.count({ where: { status: { not: "closed" } } }),
    prisma.payment.findMany({
      where: { status: "succeeded", createdAt: { gte: from, lte: to } },
    }),
  ]);

  // Financial roll-up.
  const grossRevenue = paidSales.reduce((s, x) => s + x.totalMinor, 0);
  const netRevenue = paidSales.reduce((s, x) => s + x.subtotalMinor, 0);
  const vatCollected = paidSales.reduce((s, x) => s + x.vatMinor, 0);
  const cost = paidSales.reduce(
    (s, x) => s + x.lines.reduce((ls, l) => ls + (l.type === "part" && l.product ? l.product.costMinor * l.qty : 0), 0),
    0,
  );
  const margin = netRevenue - cost;
  const marginPct = netRevenue > 0 ? Math.round((margin / netRevenue) * 100) : 0;

  // End-of-day reconciliation: recorded sales vs. captured payments.
  const paymentsByMethod = new Map<string, number>();
  for (const p of payments) {
    paymentsByMethod.set(p.method, (paymentsByMethod.get(p.method) ?? 0) + p.amountMinor);
  }
  const paymentsTotal = payments.reduce((s, p) => s + p.amountMinor, 0);
  const reconDiff = grossRevenue - paymentsTotal;

  const ranges = [
    { id: "1", label: "Today" },
    { id: "7", label: "7 days" },
    { id: "30", label: "30 days" },
  ];

  return (
    <div>
      <PageHeader
        title="Reports"
        subtitle={`${formatDate(from)} – ${formatDate(to)}`}
        action={
          <div className="flex gap-2">
            {ranges.map((r) => (
              <Link
                key={r.id}
                href={`/reports?range=${r.id}`}
                className={`rounded-xl px-3 py-2 text-sm font-medium ${
                  String(days) === r.id ? "bg-slate-900 text-white" : "border border-slate-300 hover:bg-slate-100"
                }`}
              >
                {r.label}
              </Link>
            ))}
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card className="p-5">
          <p className="text-sm text-slate-500">Revenue (incl. VAT)</p>
          <p className="mt-1 text-2xl font-bold tabular-nums">{formatMoney(grossRevenue)}</p>
          <p className="mt-1 text-xs text-slate-400">{paidSales.length} sales</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-slate-500">VAT collected (MOMS)</p>
          <p className="mt-1 text-2xl font-bold tabular-nums">{formatMoney(vatCollected)}</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-slate-500">Gross margin</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-green-700">{formatMoney(margin)}</p>
          <p className="mt-1 text-xs text-slate-400">{marginPct}% of net</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-slate-500">Open work orders</p>
          <p className="mt-1 text-2xl font-bold tabular-nums">{openWorkOrders}</p>
        </Card>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* End-of-day reconciliation */}
        <Card className="p-5">
          <h2 className="mb-1 font-semibold">End-of-day reconciliation</h2>
          <p className="mb-4 text-xs text-slate-400">Recorded sales vs. captured payments.</p>
          <dl className="space-y-2 text-sm">
            {["cash", "card_present", "mobilepay"].map((m) => (
              <div key={m} className="flex justify-between">
                <dt className="text-slate-500">{PAYMENT_METHOD_LABELS[m]}</dt>
                <dd className="tabular-nums">{formatMoney(paymentsByMethod.get(m) ?? 0)}</dd>
              </div>
            ))}
            <div className="flex justify-between border-t border-slate-100 pt-2 font-medium">
              <dt>Captured total</dt>
              <dd className="tabular-nums">{formatMoney(paymentsTotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Recorded sales</dt>
              <dd className="tabular-nums">{formatMoney(grossRevenue)}</dd>
            </div>
            <div className="flex items-center justify-between border-t border-slate-100 pt-2">
              <dt className="font-medium">Difference</dt>
              <dd>
                {reconDiff === 0 ? (
                  <Badge tone="green">Balanced ✓</Badge>
                ) : (
                  <Badge tone="red">{formatMoney(reconDiff)}</Badge>
                )}
              </dd>
            </div>
          </dl>
        </Card>

        {/* Low stock */}
        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">Low stock ({lowStock.length})</h2>
            <Link href="/purchasing/new" className="text-sm text-blue-600 hover:underline">Create PO →</Link>
          </div>
          {lowStock.length === 0 ? (
            <p className="text-sm text-slate-400">Everything is well stocked. 🎉</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {lowStock.slice(0, 10).map((p) => (
                <li key={p.id} className="flex items-center justify-between py-2 text-sm">
                  <Link href={`/inventory/${p.id}`} className="text-blue-600 hover:underline">{p.name}</Link>
                  <Badge tone="amber">{p.stockQty} / {p.reorderPoint}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
