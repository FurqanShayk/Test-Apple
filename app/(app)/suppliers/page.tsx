import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { PageHeader, EmptyState } from "../_components";

export default async function SuppliersPage() {
  await requireUser();
  const suppliers = await prisma.supplier.findMany({
    include: { _count: { select: { products: true, purchaseOrders: true } } },
    orderBy: { name: "asc" },
  });

  return (
    <div>
      <PageHeader
        title="Suppliers"
        subtitle="Who you buy parts from."
        action={
          <Link href="/suppliers/new" className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700">
            + Add supplier
          </Link>
        }
      />

      {suppliers.length === 0 ? (
        <EmptyState title="No suppliers yet" hint="Add your first supplier." />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Contact</th>
                <th className="px-4 py-3 text-right font-medium">Lead time</th>
                <th className="px-4 py-3 text-right font-medium">Products</th>
                <th className="px-4 py-3 text-right font-medium">POs</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {suppliers.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <Link href={`/suppliers/${s.id}`} className="font-medium text-blue-600 hover:underline">{s.name}</Link>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{s.email ?? s.phone ?? "—"}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{s.leadTimeDays} days</td>
                  <td className="px-4 py-3 text-right tabular-nums">{s._count.products}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{s._count.purchaseOrders}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
