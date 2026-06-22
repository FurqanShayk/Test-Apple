import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { formatMoney } from "@/lib/money";
import { formatDateTime, SALE_STATUS_LABELS, PAYMENT_METHOD_LABELS } from "@/lib/format";
import { Card, Badge } from "../../_components";
import { RefundButton } from "./refund-button";
import { PrintButton } from "./print-button";

const STATUS_TONE: Record<string, "green" | "amber" | "red" | "slate"> = {
  paid: "green",
  refunded: "red",
  partially_refunded: "amber",
  open: "slate",
  voided: "red",
};

export default async function ReceiptPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireUser();
  const { id } = await params;

  const sale = await prisma.sale.findUnique({
    where: { id },
    include: {
      lines: true,
      payments: true,
      customer: true,
      user: { select: { name: true } },
    },
  });
  if (!sale) notFound();

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-6 flex items-center justify-between print:hidden">
        <Link href="/pos" className="text-sm font-medium text-blue-600 hover:underline">
          ← New sale
        </Link>
        <div className="flex items-center gap-3">
          {sale.status === "paid" && <RefundButton saleId={sale.id} />}
          <PrintButton />
        </div>
      </div>

      <Card className="p-8 print:border-0 print:shadow-none">
        <div className="mb-6 flex items-start justify-between">
          <div>
            <h1 className="text-xl font-bold">WrenchOS</h1>
            <p className="text-sm text-slate-500">Bike shop receipt</p>
          </div>
          <Badge tone={STATUS_TONE[sale.status] ?? "slate"}>{SALE_STATUS_LABELS[sale.status]}</Badge>
        </div>

        <div className="mb-6 grid grid-cols-2 gap-2 text-sm text-slate-600">
          <div>Sale #{sale.id.slice(-8).toUpperCase()}</div>
          <div className="text-right">{formatDateTime(sale.createdAt)}</div>
          <div>Customer: {sale.customer?.name ?? "Walk-in"}</div>
          <div className="text-right">Served by {sale.user.name}</div>
        </div>

        <table className="w-full text-sm">
          <thead className="border-b border-slate-200 text-left text-slate-500">
            <tr>
              <th className="py-2 font-medium">Item</th>
              <th className="py-2 text-right font-medium">Qty</th>
              <th className="py-2 text-right font-medium">Price</th>
              <th className="py-2 text-right font-medium">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {sale.lines.map((l) => (
              <tr key={l.id}>
                <td className="py-2">
                  {l.description}
                  {l.type === "labor" && <span className="ml-2 text-xs text-slate-400">labor</span>}
                </td>
                <td className="py-2 text-right tabular-nums">{l.qty}</td>
                <td className="py-2 text-right tabular-nums">{formatMoney(l.unitPriceMinor)}</td>
                <td className="py-2 text-right tabular-nums">
                  {formatMoney(Math.max(0, l.unitPriceMinor * l.qty - l.lineDiscountMinor))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-4 ml-auto w-56 space-y-1 text-sm">
          <div className="flex justify-between text-slate-500">
            <span>Subtotal (ex. VAT)</span>
            <span className="tabular-nums">{formatMoney(sale.subtotalMinor)}</span>
          </div>
          {sale.discountMinor > 0 && (
            <div className="flex justify-between text-slate-500">
              <span>Order discount</span>
              <span className="tabular-nums">−{formatMoney(sale.discountMinor)}</span>
            </div>
          )}
          <div className="flex justify-between text-slate-500">
            <span>VAT (MOMS 25%)</span>
            <span className="tabular-nums">{formatMoney(sale.vatMinor)}</span>
          </div>
          <div className="flex justify-between border-t border-slate-200 pt-1 text-base font-bold">
            <span>Total</span>
            <span className="tabular-nums">{formatMoney(sale.totalMinor)}</span>
          </div>
        </div>

        <div className="mt-6 border-t border-slate-100 pt-4 text-sm text-slate-500">
          {sale.payments.map((p) => (
            <div key={p.id} className="flex justify-between">
              <span>
                {PAYMENT_METHOD_LABELS[p.method]} · {p.status}
                {p.providerIntentId && <span className="ml-2 text-xs text-slate-400">{p.providerIntentId}</span>}
              </span>
              <span className="tabular-nums">{formatMoney(p.amountMinor)}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
