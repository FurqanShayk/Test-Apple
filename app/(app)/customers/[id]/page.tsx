import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { formatMoney } from "@/lib/money";
import { formatDate, WORK_ORDER_STATUS_LABELS, SALE_STATUS_LABELS } from "@/lib/format";
import { PageHeader, Card, Badge } from "../../_components";
import { CustomerForm } from "../customer-form";
import { BikeForm } from "../bike-form";
import { updateCustomer, addBike } from "../actions";

export default async function CustomerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireUser();
  const { id } = await params;

  const customer = await prisma.customer.findUnique({
    where: { id },
    include: {
      bikes: { orderBy: { createdAt: "desc" } },
      workOrders: { orderBy: { createdAt: "desc" }, include: { bike: true } },
      sales: { where: { status: { not: "voided" } }, orderBy: { createdAt: "desc" } },
    },
  });
  if (!customer) notFound();

  return (
    <div>
      <PageHeader
        title={customer.name}
        subtitle={[customer.email, customer.phone].filter(Boolean).join(" · ") || "No contact details"}
        action={
          <Link href={`/pos?`} className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700">
            New sale
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Bikes */}
        <Card className="p-5">
          <h2 className="mb-3 font-semibold">Bikes</h2>
          {customer.bikes.length === 0 ? (
            <p className="mb-4 text-sm text-slate-400">No bikes on file.</p>
          ) : (
            <ul className="mb-4 divide-y divide-slate-100">
              {customer.bikes.map((b) => (
                <li key={b.id} className="py-2.5">
                  <p className="font-medium">{b.make} {b.model} {b.year ? `(${b.year})` : ""}</p>
                  {b.notes && <p className="text-xs text-slate-500">{b.notes}</p>}
                </li>
              ))}
            </ul>
          )}
          <div className="border-t border-slate-100 pt-4">
            <BikeForm action={addBike.bind(null, id)} />
          </div>
        </Card>

        {/* History */}
        <Card className="p-5">
          <h2 className="mb-3 font-semibold">History</h2>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Work orders</h3>
          {customer.workOrders.length === 0 ? (
            <p className="mb-4 text-sm text-slate-400">No work orders.</p>
          ) : (
            <ul className="mb-4 divide-y divide-slate-100">
              {customer.workOrders.map((w) => (
                <li key={w.id} className="flex items-center justify-between py-2">
                  <Link href={`/work-orders/${w.id}`} className="text-sm text-blue-600 hover:underline">
                    {w.bike ? `${w.bike.make} ${w.bike.model}` : "Work order"} · {formatDate(w.createdAt)}
                  </Link>
                  <Badge tone={w.status === "closed" ? "slate" : "blue"}>{WORK_ORDER_STATUS_LABELS[w.status]}</Badge>
                </li>
              ))}
            </ul>
          )}
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Purchases</h3>
          {customer.sales.length === 0 ? (
            <p className="text-sm text-slate-400">No purchases.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {customer.sales.map((s) => (
                <li key={s.id} className="flex items-center justify-between py-2">
                  <Link href={`/sales/${s.id}`} className="text-sm text-blue-600 hover:underline">
                    #{s.id.slice(-8).toUpperCase()} · {formatDate(s.createdAt)}
                  </Link>
                  <span className="flex items-center gap-2">
                    <Badge tone={s.status === "paid" ? "green" : "red"}>{SALE_STATUS_LABELS[s.status]}</Badge>
                    <span className="tabular-nums text-sm">{formatMoney(s.totalMinor)}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card className="mt-6 p-5">
        <h2 className="mb-4 font-semibold">Edit details</h2>
        <CustomerForm action={updateCustomer.bind(null, id)} customer={customer} />
      </Card>
    </div>
  );
}
