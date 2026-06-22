import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { PageHeader, EmptyState } from "../_components";

export default async function CustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  await requireUser();
  const { q } = await searchParams;
  const query = q?.trim();

  const customers = await prisma.customer.findMany({
    where: query
      ? {
          OR: [
            { name: { contains: query, mode: "insensitive" } },
            { email: { contains: query, mode: "insensitive" } },
            { phone: { contains: query, mode: "insensitive" } },
          ],
        }
      : {},
    include: { _count: { select: { bikes: true, workOrders: true } } },
    orderBy: { name: "asc" },
  });

  return (
    <div>
      <PageHeader
        title="Customers"
        subtitle="Contacts, bikes, and service history."
        action={
          <Link href="/customers/new" className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700">
            + Add customer
          </Link>
        }
      />

      <form className="mb-4">
        <input name="q" defaultValue={query} placeholder="Search name, email, phone…" className="w-full max-w-md rounded-xl border border-slate-300 px-4 py-2.5 outline-none focus:border-slate-900" />
      </form>

      {customers.length === 0 ? (
        <EmptyState title="No customers found" hint={query ? "Try a different search." : "Add your first customer."} />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Contact</th>
                <th className="px-4 py-3 text-right font-medium">Bikes</th>
                <th className="px-4 py-3 text-right font-medium">Work orders</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {customers.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <Link href={`/customers/${c.id}`} className="font-medium text-blue-600 hover:underline">{c.name}</Link>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{c.email ?? c.phone ?? "—"}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{c._count.bikes}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{c._count.workOrders}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
