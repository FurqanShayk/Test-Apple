import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { formatMoney } from "@/lib/money";
import { formatDateTime, SALE_STATUS_LABELS } from "@/lib/format";
import { PageHeader, Badge, EmptyState } from "../_components";

const STATUS_TONE: Record<string, "green" | "amber" | "red" | "slate"> = {
  paid: "green",
  refunded: "red",
  partially_refunded: "amber",
  open: "slate",
  voided: "red",
};

export default async function SalesPage() {
  await requireUser();
  const sales = await prisma.sale.findMany({
    where: { status: { not: "voided" } },
    include: { customer: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return (
    <div>
      <PageHeader
        title="Sales"
        subtitle="Recent transactions."
        action={
          <Link href="/pos" className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700">
            + New sale
          </Link>
        }
      />

      {sales.length === 0 ? (
        <EmptyState title="No sales yet" hint="Ring up your first sale from the POS." />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Sale</th>
                <th className="px-4 py-3 font-medium">When</th>
                <th className="px-4 py-3 font-medium">Customer</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sales.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <Link href={`/sales/${s.id}`} className="font-medium text-blue-600 hover:underline">
                      #{s.id.slice(-8).toUpperCase()}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{formatDateTime(s.createdAt)}</td>
                  <td className="px-4 py-3 text-slate-600">{s.customer?.name ?? "Walk-in"}</td>
                  <td className="px-4 py-3">
                    <Badge tone={STATUS_TONE[s.status] ?? "slate"}>{SALE_STATUS_LABELS[s.status]}</Badge>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatMoney(s.totalMinor)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
