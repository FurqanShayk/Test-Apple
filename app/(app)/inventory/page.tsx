import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatMoney } from "@/lib/money";
import { PageHeader, Badge, EmptyState } from "../_components";

export default async function InventoryPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const query = q?.trim();

  const products = await prisma.product.findMany({
    where: {
      active: true,
      ...(query
        ? {
            OR: [
              { name: { contains: query, mode: "insensitive" } },
              { sku: { contains: query, mode: "insensitive" } },
              { barcode: { contains: query, mode: "insensitive" } },
              { category: { contains: query, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    include: { supplier: { select: { name: true } } },
    orderBy: { name: "asc" },
  });

  return (
    <div>
      <PageHeader
        title="Inventory"
        subtitle="Parts, stock levels, and reorder points."
        action={
          <Link href="/inventory/new" className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700">
            + Add product
          </Link>
        }
      />

      <form className="mb-4">
        <input
          name="q"
          defaultValue={query}
          placeholder="Search name, SKU, barcode, category…  (scanner-friendly)"
          className="w-full max-w-md rounded-xl border border-slate-300 px-4 py-2.5 outline-none focus:border-slate-900"
        />
      </form>

      {products.length === 0 ? (
        <EmptyState title="No products found" hint={query ? "Try a different search." : "Add your first product to get started."} />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Product</th>
                <th className="px-4 py-3 font-medium">Category</th>
                <th className="px-4 py-3 font-medium">Supplier</th>
                <th className="px-4 py-3 text-right font-medium">Price</th>
                <th className="px-4 py-3 text-right font-medium">Stock</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {products.map((p) => {
                const low = p.stockQty <= p.reorderPoint;
                return (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{p.name}</div>
                      <div className="text-xs text-slate-400">{p.sku}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{p.category ?? "—"}</td>
                    <td className="px-4 py-3 text-slate-600">{p.supplier?.name ?? "—"}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{formatMoney(p.priceMinor)}</td>
                    <td className="px-4 py-3 text-right">
                      {low ? (
                        <Badge tone="amber">{p.stockQty} / {p.reorderPoint}</Badge>
                      ) : (
                        <span className="tabular-nums text-slate-700">{p.stockQty}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link href={`/inventory/${p.id}`} className="text-sm font-medium text-blue-600 hover:underline">
                        Edit
                      </Link>
                    </td>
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
