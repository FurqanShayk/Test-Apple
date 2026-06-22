import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { formatMoney } from "@/lib/money";
import { PageHeader } from "../_components";

function StatCard({
  label,
  value,
  href,
  tone = "default",
}: {
  label: string;
  value: string;
  href: string;
  tone?: "default" | "warn";
}) {
  return (
    <Link
      href={href}
      className={`rounded-2xl border bg-white p-5 shadow-sm transition hover:shadow ${
        tone === "warn" ? "border-amber-300" : "border-slate-200"
      }`}
    >
      <p className="text-sm text-slate-500">{label}</p>
      <p
        className={`mt-2 text-3xl font-bold tracking-tight ${
          tone === "warn" ? "text-amber-600" : "text-slate-900"
        }`}
      >
        {value}
      </p>
    </Link>
  );
}

export default async function DashboardPage() {
  const user = await requireUser();

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const [todaySales, openWorkOrders, unread, lowStock, lowStockExamples] =
    await Promise.all([
      prisma.sale.aggregate({
        where: { status: { in: ["paid", "partially_refunded"] }, createdAt: { gte: startOfDay } },
        _sum: { totalMinor: true },
        _count: true,
      }),
      prisma.workOrder.count({ where: { status: { not: "closed" } } }),
      prisma.notification.count({ where: { read: false } }),
      prisma.product.count({
        where: { active: true, stockQty: { lte: prisma.product.fields.reorderPoint } },
      }),
      prisma.product.findMany({
        where: { active: true, stockQty: { lte: prisma.product.fields.reorderPoint } },
        orderBy: { stockQty: "asc" },
        take: 5,
        select: { id: true, name: true, stockQty: true, reorderPoint: true },
      }),
    ]);

  return (
    <div>
      <PageHeader
        title={`Welcome, ${user.name.split(" ")[0]}`}
        subtitle="Here's where the shop stands today."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Sales today"
          value={formatMoney(todaySales._sum.totalMinor ?? 0)}
          href="/reports"
        />
        <StatCard
          label="Open work orders"
          value={String(openWorkOrders)}
          href="/work-orders"
        />
        <StatCard
          label="Low-stock items"
          value={String(lowStock)}
          href="/inventory"
          tone={lowStock > 0 ? "warn" : "default"}
        />
        <StatCard
          label="Unread alerts"
          value={String(unread)}
          href="/notifications"
          tone={unread > 0 ? "warn" : "default"}
        />
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">Running low</h2>
            <Link href="/inventory" className="text-sm text-slate-500 hover:underline">
              View inventory
            </Link>
          </div>
          {lowStockExamples.length === 0 ? (
            <p className="text-sm text-slate-500">Everything is well stocked. 🎉</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {lowStockExamples.map((p) => (
                <li key={p.id} className="flex items-center justify-between py-2.5">
                  <span className="text-sm">{p.name}</span>
                  <span className="text-sm font-medium text-amber-600">
                    {p.stockQty} / {p.reorderPoint}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="mb-3 font-semibold">Quick actions</h2>
          <div className="grid grid-cols-2 gap-3">
            <Link href="/pos" className="rounded-xl bg-slate-900 px-4 py-6 text-center font-semibold text-white hover:bg-slate-700">
              New sale
            </Link>
            <Link href="/work-orders" className="rounded-xl border border-slate-200 px-4 py-6 text-center font-semibold hover:bg-slate-100">
              New work order
            </Link>
            <Link href="/inventory" className="rounded-xl border border-slate-200 px-4 py-6 text-center font-semibold hover:bg-slate-100">
              Add product
            </Link>
            <Link href="/purchasing" className="rounded-xl border border-slate-200 px-4 py-6 text-center font-semibold hover:bg-slate-100">
              New purchase order
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
