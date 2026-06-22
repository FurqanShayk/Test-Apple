import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { formatMoney } from "@/lib/money";
import { formatDate, formatDateTime, PO_STATUS_LABELS } from "@/lib/format";
import { PageHeader, Card, Badge } from "../../_components";
import { markSent, receivePurchaseOrder } from "../actions";

const TONE: Record<string, "slate" | "blue" | "green"> = { draft: "slate", sent: "blue", received: "green" };

export default async function PurchaseOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireUser();
  const { id } = await params;
  const po = await prisma.purchaseOrder.findUnique({
    where: { id },
    include: { supplier: true, lines: { include: { product: true } } },
  });
  if (!po) notFound();

  const total = po.lines.reduce((s, l) => s + l.qty * l.unitCostMinor, 0);

  return (
    <div>
      <PageHeader
        title={`PO #${po.id.slice(-8).toUpperCase()}`}
        subtitle={`${po.supplier.name} · created ${formatDate(po.createdAt)}`}
        action={<Badge tone={TONE[po.status]}>{PO_STATUS_LABELS[po.status]}</Badge>}
      />

      <Card className="mb-6 p-5">
        <table className="w-full text-sm">
          <thead className="border-b border-slate-200 text-left text-slate-500">
            <tr>
              <th className="py-2 font-medium">Product</th>
              <th className="py-2 text-right font-medium">Qty</th>
              <th className="py-2 text-right font-medium">Unit cost</th>
              <th className="py-2 text-right font-medium">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {po.lines.map((l) => (
              <tr key={l.id}>
                <td className="py-2">{l.product.name}</td>
                <td className="py-2 text-right tabular-nums">{l.qty}</td>
                <td className="py-2 text-right tabular-nums">{formatMoney(l.unitCostMinor)}</td>
                <td className="py-2 text-right tabular-nums font-medium">{formatMoney(l.qty * l.unitCostMinor)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t border-slate-200">
              <td colSpan={3} className="py-2 text-right font-semibold">Total cost</td>
              <td className="py-2 text-right font-bold tabular-nums">{formatMoney(total)}</td>
            </tr>
          </tfoot>
        </table>
      </Card>

      <Card className="p-5">
        <h2 className="mb-3 font-semibold">Actions</h2>
        {po.status === "received" ? (
          <p className="text-sm text-green-700">
            Received {po.receivedAt ? formatDateTime(po.receivedAt) : ""}. Stock and cost prices were updated.
          </p>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            {po.status === "draft" && (
              <form action={markSent.bind(null, po.id)}>
                <button className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-medium hover:bg-slate-100">
                  Mark as sent
                </button>
              </form>
            )}
            <form action={receivePurchaseOrder.bind(null, po.id)}>
              <button className="rounded-xl bg-green-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-700">
                Receive &amp; update stock
              </button>
            </form>
            <p className="text-xs text-slate-400">Receiving adds the quantities to stock and updates each product&apos;s cost price.</p>
          </div>
        )}
      </Card>

      <div className="mt-6">
        <Link href="/purchasing" className="text-sm font-medium text-slate-500 hover:underline">← All purchase orders</Link>
      </div>
    </div>
  );
}
