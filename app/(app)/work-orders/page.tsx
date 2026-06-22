import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { formatDate, WORK_ORDER_STATUS_LABELS } from "@/lib/format";
import { PageHeader, Badge, EmptyState } from "../_components";

const COLUMNS = ["received", "in_progress", "waiting_for_parts", "ready_for_pickup"] as const;

const TONE: Record<string, "slate" | "blue" | "amber" | "green"> = {
  received: "slate",
  in_progress: "blue",
  waiting_for_parts: "amber",
  ready_for_pickup: "green",
};

export default async function WorkOrdersPage() {
  await requireUser();
  const workOrders = await prisma.workOrder.findMany({
    where: { status: { not: "closed" } },
    include: { customer: { select: { name: true } }, bike: true },
    orderBy: { createdAt: "asc" },
  });

  const byStatus = (s: string) => workOrders.filter((w) => w.status === s);

  return (
    <div>
      <PageHeader
        title="Work Orders"
        subtitle="Repair tickets from intake to pickup."
        action={
          <Link href="/work-orders/new" className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700">
            + New work order
          </Link>
        }
      />

      {workOrders.length === 0 ? (
        <EmptyState title="No open work orders" hint="Open a repair ticket to get started." />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {COLUMNS.map((col) => (
            <div key={col} className="rounded-2xl bg-slate-100/60 p-3">
              <div className="mb-3 flex items-center justify-between px-1">
                <h2 className="text-sm font-semibold text-slate-700">{WORK_ORDER_STATUS_LABELS[col]}</h2>
                <Badge tone={TONE[col]}>{byStatus(col).length}</Badge>
              </div>
              <div className="flex flex-col gap-2">
                {byStatus(col).map((w) => (
                  <Link
                    key={w.id}
                    href={`/work-orders/${w.id}`}
                    className="block rounded-xl border border-slate-200 bg-white p-3 hover:shadow-sm"
                  >
                    <p className="text-sm font-medium">{w.customer.name}</p>
                    <p className="text-xs text-slate-500">{w.bike ? `${w.bike.make} ${w.bike.model}` : "No bike"}</p>
                    <p className="mt-1 line-clamp-2 text-xs text-slate-400">{w.problemDescription}</p>
                    <p className="mt-2 text-[10px] uppercase tracking-wide text-slate-400">{formatDate(w.createdAt)}</p>
                  </Link>
                ))}
                {byStatus(col).length === 0 && <p className="px-1 py-4 text-center text-xs text-slate-400">Empty</p>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
