import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { formatMoney } from "@/lib/money";
import { WORK_ORDER_STATUS_LABELS } from "@/lib/format";
import { PageHeader, Card, Badge } from "../../_components";
import { LineForm } from "../line-form";
import { setStatus, addLine, removeLine } from "../actions";

const PIPELINE = ["received", "in_progress", "waiting_for_parts", "ready_for_pickup", "closed"] as const;

export default async function WorkOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireUser();
  const { id } = await params;

  const [wo, products] = await Promise.all([
    prisma.workOrder.findUnique({
      where: { id },
      include: { customer: true, bike: true, lines: true, assignedUser: { select: { name: true } } },
    }),
    prisma.product.findMany({
      where: { active: true },
      select: { id: true, name: true, priceMinor: true, stockQty: true },
      orderBy: { name: "asc" },
    }),
  ]);
  if (!wo) notFound();

  const total = wo.lines.reduce((s, l) => s + l.unitPriceMinor * l.qty, 0);

  return (
    <div>
      <PageHeader
        title={`Work order · ${wo.customer.name}`}
        subtitle={wo.bike ? `${wo.bike.make} ${wo.bike.model} ${wo.bike.year ?? ""}` : "No bike specified"}
        action={
          wo.status !== "closed" ? (
            <Link href={`/pos?workOrderId=${wo.id}`} className="rounded-xl bg-green-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-700">
              Check out / pickup →
            </Link>
          ) : (
            <Badge tone="slate">Closed</Badge>
          )
        }
      />

      {/* Status pipeline */}
      <Card className="mb-6 p-5">
        <p className="mb-3 text-sm font-medium text-slate-600">Status</p>
        <div className="flex flex-wrap gap-2">
          {PIPELINE.map((s) => {
            const active = wo.status === s;
            return (
              <form key={s} action={setStatus.bind(null, wo.id, s)}>
                <button
                  type="submit"
                  className={`rounded-xl px-3 py-2 text-sm font-medium transition ${
                    active ? "bg-slate-900 text-white" : "border border-slate-300 hover:bg-slate-100"
                  }`}
                >
                  {WORK_ORDER_STATUS_LABELS[s]}
                </button>
              </form>
            );
          })}
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <h2 className="mb-3 font-semibold">Lines</h2>
          {wo.lines.length === 0 ? (
            <p className="mb-4 text-sm text-slate-400">No parts or labor yet.</p>
          ) : (
            <table className="mb-4 w-full text-sm">
              <tbody className="divide-y divide-slate-100">
                {wo.lines.map((l) => (
                  <tr key={l.id}>
                    <td className="py-2">
                      {l.description}
                      {l.type === "labor" && <span className="ml-2 text-xs text-slate-400">labor</span>}
                    </td>
                    <td className="py-2 text-right tabular-nums text-slate-500">{l.qty} ×</td>
                    <td className="py-2 text-right tabular-nums">{formatMoney(l.unitPriceMinor)}</td>
                    <td className="py-2 text-right tabular-nums font-medium">{formatMoney(l.unitPriceMinor * l.qty)}</td>
                    <td className="py-2 pl-3 text-right">
                      <form action={removeLine.bind(null, wo.id, l.id)}>
                        <button className="text-slate-300 hover:text-red-500" aria-label="Remove">✕</button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-slate-200">
                  <td colSpan={3} className="py-2 text-right font-semibold">Estimate total (incl. VAT)</td>
                  <td className="py-2 text-right font-bold tabular-nums">{formatMoney(total)}</td>
                  <td></td>
                </tr>
              </tfoot>
            </table>
          )}
          {wo.status !== "closed" && (
            <div className="border-t border-slate-100 pt-4">
              <LineForm action={addLine.bind(null, wo.id)} products={products} />
            </div>
          )}
        </Card>

        <Card className="p-5">
          <h2 className="mb-3 font-semibold">Details</h2>
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-slate-400">Problem</dt>
              <dd className="text-slate-700">{wo.problemDescription}</dd>
            </div>
            <div>
              <dt className="text-slate-400">Customer</dt>
              <dd><Link href={`/customers/${wo.customerId}`} className="text-blue-600 hover:underline">{wo.customer.name}</Link></dd>
            </div>
            <div>
              <dt className="text-slate-400">Assigned to</dt>
              <dd className="text-slate-700">{wo.assignedUser?.name ?? "Unassigned"}</dd>
            </div>
          </dl>
        </Card>
      </div>
    </div>
  );
}
