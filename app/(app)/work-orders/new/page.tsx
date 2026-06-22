import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "../../_components";
import { WorkOrderForm } from "../work-order-form";

export default async function NewWorkOrderPage() {
  await requireUser();
  const customers = await prisma.customer.findMany({
    select: { id: true, name: true, bikes: { select: { id: true, make: true, model: true } } },
    orderBy: { name: "asc" },
  });
  return (
    <div>
      <PageHeader title="New work order" subtitle="Open a repair ticket." />
      <WorkOrderForm customers={customers} />
    </div>
  );
}
