import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { formatMoney } from "@/lib/money";
import { PageHeader, Card, Badge } from "../../_components";
import { SupplierForm } from "../supplier-form";
import { updateSupplier } from "../actions";

export default async function SupplierDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireUser();
  const { id } = await params;
  const supplier = await prisma.supplier.findUnique({
    where: { id },
    include: { products: { orderBy: { name: "asc" } } },
  });
  if (!supplier) notFound();

  return (
    <div>
      <PageHeader
        title={supplier.name}
        subtitle={[supplier.email, supplier.phone].filter(Boolean).join(" · ") || "No contact details"}
        action={
          <Link href="/purchasing/new" className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700">
            New purchase order
          </Link>
        }
      />

      <Card className="mb-6 p-5">
        <h2 className="mb-3 font-semibold">Products supplied ({supplier.products.length})</h2>
        {supplier.products.length === 0 ? (
          <p className="text-sm text-slate-400">No products linked to this supplier.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {supplier.products.map((p) => {
              const low = p.stockQty <= p.reorderPoint;
              return (
                <li key={p.id} className="flex items-center justify-between py-2.5 text-sm">
                  <Link href={`/inventory/${p.id}`} className="text-blue-600 hover:underline">{p.name}</Link>
                  <span className="flex items-center gap-3">
                    {low && <Badge tone="amber">Low: {p.stockQty}/{p.reorderPoint}</Badge>}
                    <span className="tabular-nums text-slate-500">cost {formatMoney(p.costMinor)}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Card className="p-5">
        <h2 className="mb-4 font-semibold">Edit details</h2>
        <SupplierForm action={updateSupplier.bind(null, id)} supplier={supplier} />
      </Card>
    </div>
  );
}
