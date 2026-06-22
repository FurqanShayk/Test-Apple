import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "../../_components";
import { PoBuilder } from "../po-builder";

export default async function NewPurchaseOrderPage() {
  await requireUser();
  const [suppliers, products] = await Promise.all([
    prisma.supplier.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
    prisma.product.findMany({
      where: { active: true },
      select: { id: true, name: true, costMinor: true, supplierId: true, reorderPoint: true, stockQty: true },
      orderBy: { name: "asc" },
    }),
  ]);

  return (
    <div>
      <PageHeader title="New purchase order" subtitle="Order stock from a supplier." />
      <PoBuilder suppliers={suppliers} products={products} />
    </div>
  );
}
