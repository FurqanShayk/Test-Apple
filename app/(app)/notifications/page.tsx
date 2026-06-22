import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { formatDateTime, NOTIFICATION_LABELS } from "@/lib/format";
import { PageHeader, Card, Badge, EmptyState } from "../_components";
import { markRead, markAllRead } from "./actions";

const TONE: Record<string, "amber" | "green" | "blue"> = {
  low_stock: "amber",
  po_received: "green",
  work_order_ready: "blue",
};

// Where each notification type points.
function linkFor(type: string, relatedEntityId: string | null): string | null {
  if (!relatedEntityId) return null;
  if (type === "low_stock") return `/inventory/${relatedEntityId}`;
  if (type === "po_received") return `/purchasing/${relatedEntityId}`;
  if (type === "work_order_ready") return `/work-orders/${relatedEntityId}`;
  return null;
}

export default async function NotificationsPage() {
  await requireUser();
  const notifications = await prisma.notification.findMany({
    orderBy: [{ read: "asc" }, { createdAt: "desc" }],
    take: 100,
  });
  const unread = notifications.filter((n) => !n.read).length;

  return (
    <div>
      <PageHeader
        title="Notifications"
        subtitle={unread > 0 ? `${unread} unread` : "All caught up."}
        action={
          unread > 0 ? (
            <form action={markAllRead}>
              <button className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-medium hover:bg-slate-100">
                Mark all read
              </button>
            </form>
          ) : undefined
        }
      />

      {notifications.length === 0 ? (
        <EmptyState title="No notifications" hint="Low stock, received POs, and ready work orders show up here." />
      ) : (
        <Card>
          <ul className="divide-y divide-slate-100">
            {notifications.map((n) => {
              const href = linkFor(n.type, n.relatedEntityId);
              return (
                <li key={n.id} className={`flex items-center gap-4 px-5 py-4 ${n.read ? "opacity-60" : ""}`}>
                  <Badge tone={TONE[n.type] ?? "blue"}>{NOTIFICATION_LABELS[n.type]}</Badge>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-slate-700">
                      {href ? (
                        <Link href={href} className="hover:underline">{n.message}</Link>
                      ) : (
                        n.message
                      )}
                    </p>
                    <p className="text-xs text-slate-400">{formatDateTime(n.createdAt)}</p>
                  </div>
                  {!n.read && (
                    <form action={markRead.bind(null, n.id)}>
                      <button className="text-sm font-medium text-blue-600 hover:underline">Mark read</button>
                    </form>
                  )}
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </div>
  );
}
