import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { formatMoney } from "@/lib/money";
import { formatDate, PO_STATUS_LABELS } from "@/lib/format";
import { PageHeader, Badge, EmptyState } from "../_components";

const TONE: Record<string, "slate" | "blue" | "green"> = {
  draft: "slate",
  sent: "blue",
  received: "green",
};

export default async function PurchasingPage() {
  await requireUser();
  const pos = await prisma.purchaseOrder.findMany({
    include: { supplier: { select: { name: true } }, lines: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div>
      <PageHeader
        title="Purchasing"
        subtitle="Purchase orders and receiving."
        action={
          <Link href="/purchasing/new" className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700">
            + New purchase order
          </Link>
        }
      />

      {pos.length === 0 ? (
        <EmptyState title="No purchase orders" hint="Create your first PO to restock." />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">PO</th>
                <th className="px-4 py-3 font-medium">Supplier</th>
                <th className="px-4 py-3 font-medium">Created</th>
                <th className="px-4 py-3 text-right font-medium">Lines</th>
                <th className="px-4 py-3 text-right font-medium">Total cost</th>
                <th className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pos.map((po) => {
                const total = po.lines.reduce((s, l) => s + l.qty * l.unitCostMinor, 0);
                return (
                  <tr key={po.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <Link href={`/purchasing/${po.id}`} className="font-medium text-blue-600 hover:underline">
                        #{po.id.slice(-8).toUpperCase()}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{po.supplier.name}</td>
                    <td className="px-4 py-3 text-slate-600">{formatDate(po.createdAt)}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{po.lines.length}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{formatMoney(total)}</td>
                    <td className="px-4 py-3"><Badge tone={TONE[po.status]}>{PO_STATUS_LABELS[po.status]}</Badge></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
